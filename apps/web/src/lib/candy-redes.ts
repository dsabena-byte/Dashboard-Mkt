import "server-only";
import type { IgOrganicSummary, IgPostRow, IgMonthlyDatum } from "@/lib/meta-ig-queries";
import type { FbOrganicSummary, FbPostRow, FbMonthlyDatum, FbKpiTotals } from "@/lib/meta-fb-queries";
import { META_GRAPH } from "@/lib/meta-version";

// Redes orgánicas de Candy (AR / PY) leídas EN VIVO de Graph con el mismo token del sync de Drean.
// No se guardan en meta_posts: esa tabla la leen ~10 lectores de Drean sin filtrar por cuenta.
// shortcut: lectura en cada visita (1 llamada por post); si Candy pasa a tener metas/historia, pasar a cron + tabla propia.

const GRAPH = META_GRAPH;
const MES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const MAX_POSTS = 150;

export interface CandyCuenta {
  pagina: string;
  igUsuario: string | null;
  igSeguidores: number | null;
  ig: IgOrganicSummary | null;
  fb: FbOrganicSummary;
  avisos: string[];
}
export type CandyResultado =
  | { ok: true; cuentas: CandyCuenta[] }
  | { ok: false; motivo: "sin_token" | "sin_acceso" | "error"; detalle?: string; paginasVistas?: number };

async function get<T>(url: string): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const r = await fetch(url, { cache: "no-store" });
    const j = (await r.json()) as T & { error?: { message?: string } };
    if (!r.ok || j.error) return { ok: false, error: j.error?.message ?? `HTTP ${r.status}` };
    return { ok: true, data: j };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

async function pages<T>(first: string, max: number): Promise<{ items: T[]; error?: string }> {
  const items: T[] = [];
  let url: string | undefined = first;
  while (url && items.length < max) {
    const r: Awaited<ReturnType<typeof get<{ data: T[]; paging?: { next?: string } }>>> = await get(url);
    if (!r.ok) return { items, error: r.error };
    items.push(...r.data.data);
    url = r.data.paging?.next;
  }
  return { items: items.slice(0, max) };
}

async function enLotes<T, R>(xs: T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < xs.length; i += n) out.push(...(await Promise.all(xs.slice(i, i + n).map(fn))));
  return out;
}

interface IgMedia {
  id: string; timestamp: string; caption?: string; permalink?: string; media_type?: string; media_product_type?: string;
  media_url?: string; thumbnail_url?: string; like_count?: number; comments_count?: number;
}

async function leerIg(igId: string, pt: string, from: string, to: string, avisos: string[]): Promise<IgOrganicSummary> {
  const fields = "id,timestamp,caption,permalink,media_type,media_product_type,media_url,thumbnail_url,like_count,comments_count";
  // Paginación por cursor (como el ig-sync de Drean), del más nuevo al más viejo, cortando al pasar `from`:
  // con since/until el edge /media devolvía meses salteados.
  const desde = `${from}T00:00:00`, hasta = `${to}T23:59:59`;
  const items: IgMedia[] = [];
  let error: string | undefined;
  let url: string | undefined = `${GRAPH}/${igId}/media?fields=${fields}&limit=100&access_token=${pt}`;
  for (let vueltas = 0; url && vueltas < 20 && items.length < MAX_POSTS; vueltas++) {
    const r: Awaited<ReturnType<typeof get<{ data: IgMedia[]; paging?: { next?: string } }>>> = await get(url);
    if (!r.ok) { error = r.error; break; }
    for (const m of r.data.data) if (m.timestamp >= desde && m.timestamp <= hasta) items.push(m);
    const ultimo: string | undefined = r.data.data.at(-1)?.timestamp;
    url = ultimo && ultimo >= desde ? r.data.paging?.next : undefined;
  }
  if (error) avisos.push(`Instagram: ${error}`);
  if (items.length >= MAX_POSTS) avisos.push(`Instagram: se muestran los ${MAX_POSTS} posteos más recientes del período.`);
  let fallas = 0;
  const posts: IgPostRow[] = await enLotes(items, 8, async (m) => {
    const reel = m.media_product_type === "REELS";
    const r = await get<{ data: Array<{ name: string; values?: Array<{ value: number }> }> }>(
      `${GRAPH}/${m.id}/insights?metric=reach,saved,shares,total_interactions${reel ? ",views" : ""}&access_token=${pt}`,
    );
    const v: Record<string, number> = {};
    if (r.ok) for (const x of r.data.data) v[x.name] = x.values?.[0]?.value ?? 0;
    else fallas++;
    const saved = v.saved ?? 0;
    return {
      post_id: m.id,
      fecha_post: m.timestamp,
      permalink: m.permalink ?? null,
      message: m.caption ?? null,
      media_type: m.media_product_type ?? m.media_type ?? "IMAGE",
      thumbnail_url: m.thumbnail_url ?? m.media_url ?? null,
      reach: v.reach ?? 0,
      engagement: v.total_interactions || (m.like_count ?? 0) + (m.comments_count ?? 0) + saved + (v.shares ?? 0),
      reactions: m.like_count ?? 0,
      video_views: v.views ?? 0,
      clicks: saved, // mismo mapeo que Drean: clicks = guardados
      categoria: null,
      pilar_contenido: null,
    };
  });
  if (fallas) avisos.push(`Instagram: ${fallas} posteos sin métricas de alcance (Meta no las devolvió).`);
  posts.sort((a, b) => b.engagement - a.engagement);

  const tot = { reach: 0, eng: 0, likes: 0, saves: 0, views: 0 };
  const porMes = new Map<string, { alcance: number; engagement: number; likes: number; guardados: number }>();
  for (const p of posts) {
    tot.reach += p.reach; tot.eng += p.engagement; tot.likes += p.reactions; tot.saves += p.clicks; tot.views += p.video_views;
    const k = p.fecha_post.slice(0, 7);
    const m = porMes.get(k) ?? { alcance: 0, engagement: 0, likes: 0, guardados: 0 };
    m.alcance += p.reach; m.engagement += p.engagement; m.likes += p.reactions; m.guardados += p.clicks;
    porMes.set(k, m);
  }
  const anio = to.slice(0, 4);
  const monthlyData: IgMonthlyDatum[] = MES.map((mes, i) => {
    const v = porMes.get(`${anio}-${String(i + 1).padStart(2, "0")}`);
    return {
      mes: `${mes} ${anio.slice(2)}`,
      alcance: v ? v.alcance : null,
      engagement: v ? v.engagement : null,
      likes: v ? v.likes : null,
      comentarios: v ? Math.max(0, v.engagement - v.likes - v.guardados) : null,
      guardados: v ? v.guardados : null,
    };
  });
  return {
    totalReach: tot.reach, totalEngagement: tot.eng, totalReactions: tot.likes,
    totalComments: Math.max(0, tot.eng - tot.likes - tot.saves), totalSaves: tot.saves, totalVideoViews: tot.views,
    reachFollowers: 0, reachNonFollowers: 0, postCount: posts.length, topPosts: posts, monthlyData,
    demoAge: [], demoGender: [], demoProvince: [], rangeLabel: `${from} → ${to}`,
  };
}

interface FbPost {
  id: string; created_time: string; message?: string; permalink_url?: string; shares?: { count?: number };
  attachments?: { data?: Array<{ media_type?: string; media?: { image?: { src?: string } } }> };
  reactions?: { summary?: { total_count?: number } }; comments?: { summary?: { total_count?: number } };
}

// Mismo armado que el FB de Drean (lib/meta-fb-queries): alcance = vistas únicas lifetime por post
// (post_total_media_view_unique), interacciones = reacciones + comentarios + compartidos. Sin datos diarios de la Página.
async function leerFb(pageId: string, pt: string, from: string, to: string, avisos: string[]): Promise<FbOrganicSummary> {
  const since = Math.floor(Date.parse(`${from}T00:00:00Z`) / 1000);
  const until = Math.floor(Date.parse(`${to}T23:59:59Z`) / 1000);
  const fields = "id,created_time,message,permalink_url,shares,attachments{media_type,media{image{src}}},reactions.summary(true).limit(0),comments.summary(true).limit(0)";
  const [{ items, error }, page] = await Promise.all([
    pages<FbPost>(`${GRAPH}/${pageId}/published_posts?fields=${fields}&since=${since}&until=${until}&limit=100&access_token=${pt}`, MAX_POSTS),
    get<{ followers_count?: number }>(`${GRAPH}/${pageId}?fields=followers_count&access_token=${pt}`),
  ]);
  if (error) avisos.push(`Facebook: ${error}`);
  let fallas = 0;
  const posts: FbPostRow[] = await enLotes(items, 8, async (p) => {
    const r = await get<{ data: Array<{ name: string; period?: string; values?: Array<{ value: number }> }> }>(
      `${GRAPH}/${p.id}/insights?metric=post_total_media_view_unique&period=lifetime&access_token=${pt}`,
    );
    let reach = 0;
    if (r.ok) reach = r.data.data.find((d) => d.period === "lifetime")?.values?.[0]?.value ?? r.data.data[0]?.values?.[0]?.value ?? 0;
    else fallas++;
    const coment = p.comments?.summary?.total_count ?? 0;
    const shares = p.shares?.count ?? 0;
    return {
      post_id: p.id, fecha_post: p.created_time, permalink: p.permalink_url ?? null, message: p.message ?? null,
      media_type: p.attachments?.data?.[0]?.media_type ?? null,
      thumbnail_url: p.attachments?.data?.[0]?.media?.image?.src ?? null,
      impressions: 0, reach, engagement: coment + shares, reactions: p.reactions?.summary?.total_count ?? 0,
      video_views: 0, clicks: 0, categoria: null, pilar_contenido: null,
    };
  });
  if (fallas) avisos.push(`Facebook: ${fallas} posteos sin alcance (Meta no lo devolvió).`);
  posts.sort((a, b) => b.reactions + b.engagement - (a.reactions + a.engagement));
  const anio = to.slice(0, 4);
  const monthlyData: FbMonthlyDatum[] = MES.map((mes, i) => {
    const k = `${anio}-${String(i + 1).padStart(2, "0")}`;
    const ps = posts.filter((p) => p.fecha_post.startsWith(k));
    if (!ps.length) return { mes: `${mes} ${anio.slice(2)}`, alcance: null, engagement: null, reacciones: null, commentsShares: null, clicks: null };
    const reac = ps.reduce((s, p) => s + p.reactions, 0);
    const cs = ps.reduce((s, p) => s + p.engagement, 0);
    return { mes: `${mes} ${anio.slice(2)}`, alcance: ps.reduce((s, p) => s + p.reach, 0), engagement: reac + cs, reacciones: reac, commentsShares: cs, clicks: 0 };
  });
  const reac = posts.reduce((s, p) => s + p.reactions, 0);
  const totals: FbKpiTotals = {
    impressions: 0, impressions_unique: 0, impressions_organic: 0, reach_organic: posts.reduce((s, p) => s + p.reach, 0),
    engaged_users: 0, post_engagements: reac + posts.reduce((s, p) => s + p.engagement, 0), page_views: 0, video_views: 0,
    fan_adds: 0, fan_removes: 0, fan_delta: 0, fans_total: page.ok ? page.data.followers_count ?? null : null,
    reactions_total: reac, reactions_like: 0, reactions_love: 0, reactions_wow: 0, reactions_haha: 0, reactions_sorry: 0, reactions_anger: 0,
    clicks: 0, diasConData: 0,
  };
  return { totals, topPosts: posts, fansByAgeGender: [], fansByCountry: [], fansByCity: [], reachedByAgeGender: [], monthlyData, rangeLabel: `${from} → ${to}` };
}

// La Página se llama «Candy» en los dos países: el país sale del usuario de IG (@candyparaguay / @candy.arg).
const esPy = (nombre: string) => /paraguay|\bpy\b/i.test(nombre);

export async function getCandyRedes(range: { from: string; to: string }, pais?: "ar" | "py"): Promise<CandyResultado> {
  const token = process.env.META_SYSTEM_USER_TOKEN;
  if (!token) return { ok: false, motivo: "sin_token" };
  const r = await pages<{ id: string; name: string; access_token?: string; instagram_business_account?: { id: string; username?: string; followers_count?: number } }>(
    `${GRAPH}/me/accounts?fields=id,name,access_token,instagram_business_account{id,username,followers_count}&limit=100&access_token=${token}`, 500,
  );
  if (r.error && r.items.length === 0) return { ok: false, motivo: "error", detalle: r.error };
  const candy = r.items.filter((p) => /candy/i.test(p.name) && p.access_token && (!pais || esPy(`${p.name} ${p.instagram_business_account?.username ?? ""}`) === (pais === "py")));
  if (candy.length === 0) return { ok: false, motivo: "sin_acceso", paginasVistas: r.items.length };
  const cuentas = await Promise.all(candy.map(async (p): Promise<CandyCuenta> => {
    const avisos: string[] = [];
    const ig = p.instagram_business_account;
    const [igSum, fb] = await Promise.all([
      ig ? leerIg(ig.id, p.access_token!, range.from, range.to, avisos) : Promise.resolve(null),
      leerFb(p.id, p.access_token!, range.from, range.to, avisos),
    ]);
    if (!ig) avisos.push("La Página no tiene una cuenta de Instagram vinculada (o el token no la ve).");
    return { pagina: p.name, igUsuario: ig?.username ?? null, igSeguidores: ig?.followers_count ?? null, ig: igSum, fb, avisos };
  }));
  return { ok: true, cuentas };
}
