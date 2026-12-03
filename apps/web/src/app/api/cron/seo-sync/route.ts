import { NextResponse } from "next/server";
import { TRACKED_DOMAINS, LOCATION_CODE_AR, LANGUAGE_CODE_ES } from "@/lib/competitive-config";
import { KEYWORD_UNIVERSE } from "@/lib/seo-keyword-universe";
import { dfsSerpStandard, isFatalDfsError } from "@/lib/dataforseo";

// Módulo B · SEO Competitivo (SERP-matrix). Para cada keyword del universo
// consulta la SERP de Google Argentina y guarda la POSICIÓN de cada dominio
// trackeado (marcas + retailers) → seo_rankings. De ahí sale el índice
// conglomerado + los buckets Faltantes/Débiles/Fuertes.
//
// Vercel corta a 300s, así que se procesa por CHUNKS: ?offset=N&limit=M. El
// workflow seo-sync.yml llama en loop hasta cubrir todo el universo.
// Trigger: .github/workflows/seo-sync.yml (Authorization: Bearer CRON_SECRET).
//
// COLA STANDARD (sep-2026, portado de BIP COST-10): cada chunk ENCOLA sus keywords con task_post
// (≈3,3× más barato que /live; task_get no se cobra), junta lo que esté listo hasta un deadline y
// completa por /live lo que no llegó o falló. DATAFORSEO_MODE=live vuelve a todo-/live sin deploy.
// Mismo depth (100) y mismas filas → el índice de posición no cambia de definición.

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const DFS_API = "https://api.dataforseo.com/v3";

function env(key: string): string {
  const v = process.env[key];
  if (!v) throw new Error(`Env var ${key} no configurada`);
  return v;
}

interface SerpTask {
  status_code?: number;
  status_message?: string;
  result?: Array<{ items?: Array<{ type?: string; domain?: string; url?: string; rank_group?: number }> }>;
}
type SerpItems = NonNullable<NonNullable<SerpTask["result"]>[number]["items"]>;
const DEPTH = 100;
// resolve_poisoned_results (nov-2026): desde ~sep-2026 Google devuelve SERPs "envenenadas" (ranking alterado) a los scrapers;
// con el flag DataForSEO detecta y recupera los orgánicos (marcados `from_web` en `checks`). Cuesta 1 página extra por tarea.
const serpTask = (keyword: string) => ({ keyword, location_code: LOCATION_CODE_AR, language_code: LANGUAGE_CODE_ES, depth: DEPTH, resolve_poisoned_results: true });
const usarColaStandard = () => (process.env.DATAFORSEO_MODE ?? "standard").toLowerCase() !== "live";

async function serp(keyword: string): Promise<SerpTask | undefined> {
  const res = await fetch(`${DFS_API}/serp/google/organic/live/advanced`, {
    method: "POST",
    headers: { Authorization: `Basic ${env("DATAFORSEO_AUTH")}`, "Content-Type": "application/json" },
    body: JSON.stringify([serpTask(keyword)]),
    signal: AbortSignal.timeout(45000), // que una keyword colgada no trabe el batch
  });
  const json = (await res.json()) as { status_code?: number; tasks?: SerpTask[] };
  const task = json.tasks?.[0];
  if (json.status_code === 40200 || task?.status_code === 40200) throw new Error("DataForSEO sin saldo (Payment Required) — cargá fondos");
  return task;
}

async function sbGet<T>(path: string): Promise<T> {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const res = await fetch(`${env("NEXT_PUBLIC_SUPABASE_URL")}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    cache: "no-store", // dic-2026: cacheada, la URL «foto de este mes» devolvía [] viejo y la reanudación compraba todo de nuevo
  });
  if (!res.ok) throw new Error(`Supabase seo_rankings (lectura): ${res.status} ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}

async function sbUpsert(rows: unknown[]): Promise<void> {
  if (rows.length === 0) return;
  const url = env("NEXT_PUBLIC_SUPABASE_URL");
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  for (let i = 0; i < rows.length; i += 500) {
    const res = await fetch(`${url}/rest/v1/seo_rankings?on_conflict=dominio,keyword,fecha`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(rows.slice(i, i + 500)),
    });
    if (!res.ok) throw new Error(`Supabase seo_rankings: ${res.status} ${(await res.text()).slice(0, 300)}`);
  }
}

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const offset = Math.max(Number(url.searchParams.get("offset") ?? 0), 0);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 20), 1), 200); // 20: con 50 la cola + /live pasaba los 300 s de Vercel (nov-2026)

  // Universo ordenado por volumen desc (lo más importante primero).
  const universo = [...KEYWORD_UNIVERSE].sort((a, b) => b.volume - a.volume);
  const chunk = universo.slice(offset, offset + limit);
  const force = url.searchParams.get("force") === "1";
  const now = new Date().toISOString();
  const t0 = Date.now();

  const out: Record<string, unknown> = { total: universo.length, offset, limit };
  try {
    // REANUDAR (oct-2026: 6 corridas fallidas re-pagaron las mismas keywords y vaciaron el saldo): si este mes
    // ya hay una foto (corrida cortada), se completa ESA fecha (los tableros leen la última foto) y no se
    // vuelven a comprar las keywords que ya tienen filas. ?force=1 re-consulta todo.
    // shortcut: una keyword sin ningún dominio trackeado en el top 100 no deja filas → se re-compra al reanudar.
    let fecha = now.slice(0, 10);
    let slice = chunk;
    if (!force && chunk.length) {
      const last = await sbGet<{ fecha: string }[]>(`seo_rankings?select=fecha&fecha=gte.${fecha.slice(0, 8)}01&order=fecha.desc&limit=1`);
      if (last[0]?.fecha) {
        fecha = last[0].fecha;
        const kws = chunk.map((k) => `"${k.keyword.replace(/"/g, '\\"')}"`).join(",");
        const hechas = await sbGet<{ keyword: string }[]>(`seo_rankings?select=keyword&fecha=eq.${fecha}&keyword=in.(${encodeURIComponent(kws)})`);
        const ya = new Set(hechas.map((h) => h.keyword));
        slice = chunk.filter((k) => !ya.has(k.keyword));
      }
    }
    out.fecha = fecha;
    out.yaHechas = chunk.length - slice.length;
    out.procesadas = slice.length;
    const rows: Record<string, unknown>[] = [];
    const pushRows = (kw: (typeof slice)[number], items: SerpItems) => {
      const seen = new Set<string>();
      for (const it of items) {
        if (it.type !== "organic") continue;
        // Desde nov-2026 DataForSEO devuelve muchos orgánicos con domain "google.com" y url "google.com/goto?url=…": el sitio real va en breadcrumb.
        const redir = /\/goto\?url=/.test(String(it.url ?? ""));
        const dom = (redir ? (String((it as { breadcrumb?: string }).breadcrumb ?? "").match(/^https?:\/\/([^\s/›]+)/i)?.[1] ?? "") : (it.domain ?? "")).toLowerCase();
        const urlReal = redir ? (String((it as { breadcrumb?: string }).breadcrumb ?? "").split(/\s*›\s*/)[0] || null) : (it.url ?? null);
        for (const td of TRACKED_DOMAINS) {
          if (dom.includes(td.dominio) && !seen.has(td.display)) {
            seen.add(td.display);
            rows.push({ dominio: td.dominio, marca: td.display, keyword: kw.keyword, categoria: kw.categoria, posicion: it.rank_group ?? null, search_volume: kw.volume, url: urlReal, fecha, fetched_at: now });
          }
        }
      }
    };
    // 1) Cola Standard (deadline ~180s para dejar margen al /live de lo que falte dentro de los 300s de Vercel).
    let viaStandard = 0;
    let pendientes = slice;
    if (usarColaStandard() && slice.length) {
      try {
        const got = await dfsSerpStandard<SerpItems[number]>(slice.map((k) => serpTask(k.keyword)), t0 + 150_000);
        for (const kw of slice) { const items = got.get(kw.keyword); if (items) { pushRows(kw, items); viaStandard++; } }
        pendientes = slice.filter((kw) => !got.has(kw.keyword));
      } catch (e) {
        if (isFatalDfsError(e)) throw new Error("DataForSEO sin saldo o credenciales inválidas (cola Standard) — revisá la cuenta");
      }
    }
    // 2) /live para lo que no llegó por la cola (o todo, con DATAFORSEO_MODE=live).
    // Las llamadas SERP live (depth 100) tardan ~6s c/u → batches CONCURRENTES.
    const CONCURRENCY = 8;
    let sinSaldo = false;
    // shortcut: lo que no entra antes de 230 s queda sin filas (cada lote tarda ≤45 s; Vercel corta a 300 s) y lo completa la reanudación.
    let saltadas = 0;
    for (let i = 0; i < pendientes.length && !sinSaldo; i += CONCURRENCY) {
      if (Date.now() - t0 > 230_000) { saltadas = pendientes.length - i; break; }
      const batch = pendientes.slice(i, i + CONCURRENCY);
      const tasks = await Promise.all(
        batch.map(async (kw) => {
          try {
            return { kw, task: await serp(kw.keyword) };
          } catch (e) {
            if (String(e).includes("sin saldo")) sinSaldo = true;
            return { kw, task: undefined }; // falla puntual (timeout/red): se saltea
          }
        }),
      );
      for (const { kw, task } of tasks) pushRows(kw, task?.result?.[0]?.items ?? []);
    }
    out.viaStandard = viaStandard;
    out.viaLive = pendientes.length - saltadas;
    out.saltadas = saltadas;
    if (sinSaldo) throw new Error("DataForSEO sin saldo (Payment Required) — cargá fondos");
    await sbUpsert(rows);
    out.filas = rows.length;
    out.resto = Math.max(0, universo.length - (offset + chunk.length));
    out.ok = true;
    return NextResponse.json(out);
  } catch (e) {
    out.ok = false;
    out.error = e instanceof Error ? e.message : String(e);
    return NextResponse.json(out, { status: 500 });
  }
}
