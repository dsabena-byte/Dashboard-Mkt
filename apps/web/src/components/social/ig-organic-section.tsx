"use client";

import { useRef, useState } from "react";
import { KpiCard } from "@/components/kpi-card";
import { MetaKpiCard } from "@/components/metas/meta-kpi-card";
import { IgAlcanceChart } from "@/components/social/ig-alcance-chart";
import { SocialEngagementChart, ENG_COLORS } from "@/components/social/social-engagement-chart";

const IG_ENG_COMPONENTS = [
  { key: "likes", name: "Likes", color: ENG_COLORS[0]! },
  { key: "comentarios", name: "Comentarios", color: ENG_COLORS[1]! },
  { key: "guardados", name: "Guardados", color: ENG_COLORS[2]! },
];
import { ClasifBadge } from "@/components/social/clasif-badge";
import { PostSentimentBlock } from "@/components/social/post-sentiment";
import type { IgOrganicSummary, IgDemoBreakdown } from "@/lib/meta-ig-queries";
import type { MetaKpiData } from "@/lib/metas-server";

function fmtK(n: number | null | undefined): string {
  if (n == null) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.round(n));
}

function HorizontalBars({
  rows,
  emptyText,
  accent = "bg-pink-500",
}: {
  rows: IgDemoBreakdown[];
  emptyText: string;
  accent?: string;
}) {
  if (rows.length === 0) {
    return <div className="text-xs text-muted-foreground">{emptyText}</div>;
  }
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.category} className="text-xs">
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <span className="max-w-[180px] truncate font-medium" title={r.category}>
              {r.category}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {fmtK(r.value)} ({r.pct.toFixed(1)}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className={`${accent} h-full rounded-full`}
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

const fmtSeg = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n));

export function IgOrganicSection({
  data,
  metaAlc,
  metaEng,
  cuenta = "dreanargentina",
  seguidores,
}: {
  data: IgOrganicSummary;
  cuenta?: string;
  /** Sin dato = la cifra fija de Drean de siempre. */
  seguidores?: number | null;
  metaAlc?: MetaKpiData; // valores + config de la meta de Alcance
  metaEng?: MetaKpiData; // valores + config de la meta de Engagement rate (%)
}) {
  // De a 12 posts (pedido del user, 20-nov-2026: «no los 200 de una»).
  const [cantPosts, setCantPosts] = useState(12);
  const showAllPosts = cantPosts > 12;
  // "Mostrar menos" también arriba (pedido del user: había que bajar hasta el final para colapsar); al colapsar
  // se vuelve al encabezado de la lista para no quedar perdido más abajo.
  const postsTopRef = useRef<HTMLDivElement>(null);
  const togglePosts = () => {
    setCantPosts(12);
    postsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const [sortBy, setSortBy] = useState<"engagement" | "fecha">("fecha");
  const [filterType, setFilterType] = useState<"all" | "feed" | "reels" | "stories">("all");

  function matchesType(p: { media_type: string | null }, t: typeof filterType): boolean {
    if (t === "all") return true;
    const mt = (p.media_type ?? "").toUpperCase();
    if (t === "feed") return mt === "FEED" || mt === "IMAGE" || mt === "CAROUSEL_ALBUM";
    if (t === "reels") return mt === "REELS" || mt === "REEL" || mt === "VIDEO";
    if (t === "stories") return mt === "STORY";
    return true;
  }

  const filteredPosts = data.topPosts.filter((p) => matchesType(p, filterType));
  const sortedPosts =
    sortBy === "fecha"
      ? [...filteredPosts].sort((a, b) => (b.fecha_post ?? "").localeCompare(a.fecha_post ?? ""))
      : [...filteredPosts].sort(
          (a, b) => (b.reach + b.engagement + b.video_views) - (a.reach + a.engagement + a.video_views),
        );
  const visiblePosts = sortedPosts.slice(0, cantPosts);

  if (data.postCount === 0 && data.demoAge.length === 0) {
    return (
      <section className="rounded-lg border bg-card p-6">
        <h3 className="text-base font-semibold tracking-tight">Instagram org&aacute;nico &mdash; @{cuenta}</h3>
        <div className="mt-3 rounded-lg border bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Sin datos de Instagram.</strong> Ejecut&aacute; <code>/api/cron/ig-sync?days=148</code> para cargar datos.
        </div>
      </section>
    );
  }

  const alcVals = metaAlc?.valores;
  const engVals = metaEng?.valores;

  // Engagement % por mes (interacciones / alcance).
  const engPctMensual = data.monthlyData.map((d) =>
    d.alcance && d.engagement != null && d.alcance > 0 ? (d.engagement / d.alcance) * 100 : null,
  );

  // Mes de REFERENCIA para los cards = último mes CERRADO con dato real (el mes en
  // curso es parcial → no se toma, si no el desvío sale falso).
  const igCurrentMonth = new Date().getUTCMonth() + 1;
  let refIdx = -1;
  for (let i = data.monthlyData.length - 1; i >= 0; i--) {
    if (data.monthlyData[i]?.alcance != null && i + 1 < igCurrentMonth) { refIdx = i; break; }
  }
  const refMes = refIdx >= 0 ? (data.monthlyData[refIdx]?.mes ?? "") : "";
  const alcRef = refIdx >= 0 ? (data.monthlyData[refIdx]?.alcance ?? null) : null;
  const engRef = refIdx >= 0 ? (engPctMensual[refIdx] ?? null) : null;
  const metaAlcRef = refIdx >= 0 ? (alcVals?.[refIdx] ?? null) : null;
  const metaEngRef = refIdx >= 0 ? (engVals?.[refIdx] ?? null) : null;

  // ===== Acumulado ANUAL (YTD): meses [0..refIdx] =====
  const sum = (xs: (number | null | undefined)[]) => xs.reduce((a: number, x) => a + (x ?? 0), 0);
  const upto = refIdx >= 0 ? refIdx : 11;
  const alcYtd = sum(data.monthlyData.slice(0, upto + 1).map((d) => d.alcance));
  const metaAlcYtd = sum((alcVals ?? []).slice(0, upto + 1));
  // Engagement % acumulado = interacciones YTD / alcance YTD (rate ponderado).
  const engAbsYtd = sum(data.monthlyData.slice(0, upto + 1).map((d) => d.engagement));
  const engPctYtd = alcYtd > 0 ? (engAbsYtd / alcYtd) * 100 : null;
  // Meta eng% acumulada = promedio de las metas mensuales definidas hasta el mes ref.
  const engMetasYtd = (engVals ?? []).slice(0, upto + 1).filter((v): v is number => v != null);
  const metaEngYtd = engMetasYtd.length ? engMetasYtd.reduce((a, b) => a + b, 0) / engMetasYtd.length : null;

  const alcChartData = data.monthlyData.map((d, i) => ({
    mes: d.mes,
    alcance: d.alcance,
    metaAlcance: alcVals?.[i] ?? null,
  }));
  const engChartData = data.monthlyData.map((d, i) => ({
    mes: d.mes,
    likes: d.likes,
    comentarios: d.comentarios,
    guardados: d.guardados,
    engPct: engPctMensual[i] ?? null,
    metaEngPct: engVals?.[i] ?? null,
  }));

  return (
    <section className="space-y-4 rounded-lg border bg-card p-6">
      <header className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg text-white text-xs font-bold" style={{ background: "linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)" }}>IG</div>
        <div>
        <h3 className="text-base font-semibold tracking-tight">
          Instagram organico &mdash; @{cuenta}
        </h3>
        <p className="text-xs text-muted-foreground">
          KPIs del periodo <span className="text-muted-foreground/70">({data.rangeLabel})</span>
        </p>
        </div>
      </header>

      {/* KPIs estratégicos con meta (mes de referencia = último con dato) */}
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-3">
        <MetaKpiCard
          learnKey="alcance"
          title="Alcance (personas)"
          medida="Suma del reach de los posts del mes"
          headlineActual={alcRef}
          headlineLabel={refMes}
          direccion={metaAlc?.direccion}
          umbralVerde={metaAlc?.umbralVerde}
          umbralAmarillo={metaAlc?.umbralAmarillo}
          rows={[
            { label: `Mes ${refMes}`, actual: alcRef, meta: metaAlcRef },
            { label: "Acum. YTD", actual: alcYtd, meta: metaAlcYtd },
          ]}
        />
        <MetaKpiCard
          learnKey="engagement"
          title="Engagement %"
          medida="Interacciones ÷ alcance"
          headlineActual={engRef}
          headlineLabel={refMes}
          unidad="%"
          direccion={metaEng?.direccion}
          umbralVerde={metaEng?.umbralVerde}
          umbralAmarillo={metaEng?.umbralAmarillo}
          rows={[
            { label: `Mes ${refMes}`, actual: engRef, meta: metaEngRef },
            { label: "Acum. YTD", actual: engPctYtd, meta: metaEngYtd },
          ]}
        />
        <div className="flex flex-col justify-center rounded-xl border bg-card p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Followers</div>
          <div className="mt-2 text-3xl font-bold tracking-tight tabular-nums">{seguidores != null ? fmtSeg(seguidores) : "145.7K"}</div>
          <div className="mt-1 text-[10px] text-muted-foreground/70">@{cuenta}</div>
        </div>
      </div>

      {/* Gráfico 1 — Alcance (real vs meta) */}
      {data.monthlyData.length > 0 && (
        <div className="rounded-lg border bg-background p-4">
          <h4 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Alcance mensual &mdash; real vs meta
          </h4>
          <IgAlcanceChart data={alcChartData} />
        </div>
      )}

      {/* Gráfico 2 — Engagement % (líneas real/meta) + interacciones absolutas (barras apiladas) */}
      {data.monthlyData.length > 0 && (
        <div className="rounded-lg border bg-background p-4">
          <h4 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Engagement % (real vs meta) e interacciones mensuales por tipo
          </h4>
          <SocialEngagementChart data={engChartData} components={IG_ENG_COMPONENTS} />
        </div>
      )}

      {/* Engagement resaltado + sub-cards */}
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-lg border-2 border-blue-200 bg-blue-50/50 p-4">
          <div className="text-xs font-medium text-blue-600">Engagement total</div>
          <div className="mt-1 text-2xl font-bold text-blue-700">
            {fmtK(data.totalEngagement)}
          </div>
          <div className="mt-1 text-[10px] text-blue-500">{data.postCount} posts</div>
        </div>
        <KpiCard
          title="Likes"
          value={fmtK(data.totalReactions)}
          hint={`${"❤️"} ${fmtK(data.totalReactions)}`}
        />
        <KpiCard
          title="Comentarios"
          value={fmtK(data.totalComments)}
        />
        <KpiCard
          title="Guardados"
          value={fmtK(data.totalSaves)}
        />
        <KpiCard
          title="Video views"
          value={fmtK(data.totalVideoViews)}
        />
      </div>

      {/* Demografia */}
      {(data.demoAge.length > 0 || data.demoGender.length > 0) && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-lg border bg-background p-4">
            <h4 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Edad
            </h4>
            <HorizontalBars rows={data.demoAge} emptyText="Sin datos." accent="bg-pink-500" />
          </div>
          <div className="rounded-lg border bg-background p-4">
            <h4 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Genero
            </h4>
            <HorizontalBars rows={data.demoGender} emptyText="Sin datos." accent="bg-purple-500" />
          </div>
          <div className="rounded-lg border bg-background p-4">
            <h4 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Top Provincias
            </h4>
            <HorizontalBars rows={data.demoProvince} emptyText="Sin datos." accent="bg-blue-500" />
          </div>
        </div>
      )}

      {/* Top posts */}
      {data.topPosts.length > 0 && (
        <div ref={postsTopRef} className="scroll-mt-4 rounded-lg border bg-background p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Top posts del per&iacute;odo
            </h4>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              {(["all", "feed", "reels", "stories"] as const).map((t) => {
                const count = data.topPosts.filter((p) => matchesType(p, t)).length;
                return (
                  <button
                    key={t}
                    onClick={() => { setFilterType(t); setCantPosts(12); }}
                    className={`rounded-full px-2 py-0.5 transition-colors ${
                      filterType === t ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    {t === "all" ? "Todos" : t === "feed" ? "Feed" : t === "reels" ? "Reels" : "Stories"} ({count})
                  </button>
                );
              })}
              <span className="mx-1 h-3 w-px bg-border" aria-hidden />
              {(["engagement", "fecha"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSortBy(s)}
                  className={`rounded-full px-2 py-0.5 transition-colors ${
                    sortBy === s ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  {s === "engagement" ? "Por engagement" : "Por fecha"}
                </button>
              ))}
              {showAllPosts && (
                <>
                  <span className="mx-1 h-3 w-px bg-border" aria-hidden />
                  <button onClick={togglePosts} className="rounded-full border px-2 py-0.5 font-medium text-muted-foreground hover:bg-muted">
                    Mostrar menos
                  </button>
                </>
              )}
            </div>
          </div>
          {sortedPosts.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">Sin posts de tipo &quot;{filterType}&quot; en el per&iacute;odo.</div>
          ) : (
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {visiblePosts.map((p) => (
              <a
                key={p.post_id}
                href={p.permalink ?? "#"}
                target="_blank"
                rel="noreferrer noopener"
                className="group flex flex-col rounded-md border bg-card p-2 transition-colors hover:bg-muted/50"
              >
                {p.thumbnail_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.thumbnail_url}
                    alt=""
                    className="mb-1.5 aspect-square w-full rounded object-cover"
                    loading="lazy"
                    onError={(e) => {
                      const t = e.currentTarget;
                      t.style.display = "none";
                      if (t.nextElementSibling instanceof HTMLElement) {
                        t.nextElementSibling.style.display = "flex";
                      }
                    }}
                  />
                ) : null}
                <div
                  className="mb-1.5 flex aspect-square w-full items-center justify-center rounded bg-muted text-[10px] text-muted-foreground"
                  style={{ display: p.thumbnail_url ? "none" : "flex" }}
                >
                  Sin img
                </div>
                {/* Badge de tipo (Story / Reel / Feed) */}
                {p.media_type && (
                  <span className="mb-1 inline-block self-start rounded-full bg-muted px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {(p.media_type ?? "").toUpperCase() === "STORY" ? "Story" :
                      (p.media_type ?? "").toUpperCase().includes("REEL") || (p.media_type ?? "").toUpperCase() === "VIDEO" ? "Reel" :
                      "Feed"}
                  </span>
                )}
                {/* Clasificación: categoría + pilar */}
                <ClasifBadge categoria={p.categoria} pilar={p.pilar_contenido} />
                <p className="line-clamp-2 text-[10px] text-foreground" title={p.message ?? ""}>
                  {p.message || <span className="italic text-muted-foreground">
                    {(p.media_type ?? "").toUpperCase() === "STORY" ? "Story (sin caption)" : "Sin texto"}
                  </span>}
                </p>
                <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[9px] tabular-nums text-muted-foreground">
                  {(p.media_type ?? "").toUpperCase() === "STORY" ? (
                    <>
                      {p.reach > 0 && <span>{"👁"} {fmtK(p.reach)}</span>}
                      {p.video_views > 0 && <span>{"▶"} {fmtK(p.video_views)}</span>}
                      {p.engagement > 0 && <span>{"💬"} {fmtK(p.engagement)}</span>}
                      {p.clicks > 0 && <span>{"👤"} {fmtK(p.clicks)}</span>}
                      {p.reach === 0 && p.video_views === 0 && p.engagement === 0 && (
                        <span className="italic">Sin métricas</span>
                      )}
                    </>
                  ) : (
                    <>
                      {p.reach > 0 && <span>{"👁"} {fmtK(p.reach)}</span>}
                      <span>{"❤"} {fmtK(p.reactions)}</span>
                      <span>{"💬"} {fmtK(p.engagement)}</span>
                      {p.clicks > 0 && <span>{"🔖"} {fmtK(p.clicks)}</span>}
                      {p.video_views > 0 && <span>{"▶"} {fmtK(p.video_views)}</span>}
                    </>
                  )}
                </div>
                <PostSentimentBlock sentiment={p.sentiment} />
              </a>
            ))}
          </div>
          )}
          {sortedPosts.length > 12 && (
            <div className="mt-3 flex items-center justify-center gap-2">
              {cantPosts < sortedPosts.length && (
                <button onClick={() => setCantPosts((c) => c + 12)} className="rounded border px-4 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary">
                  Ver {Math.min(12, sortedPosts.length - cantPosts)} más · {Math.min(cantPosts, sortedPosts.length)} de {sortedPosts.length}
                </button>
              )}
              {showAllPosts && <button onClick={togglePosts} className="rounded border px-4 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary">Mostrar menos</button>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
