"use client";
import { perdidaEtapa } from "@/lib/embudo-perdida";
import { DashDiagnostico } from "@/components/diagnostico/dash-diagnostico";
import Link from "next/link";

import { useMemo, useState } from "react";
import { LastUpdated } from "@/components/last-updated";
import {
  type PautaRow,
  PAUTA_INSIGHTS,
  MEDIO_COLORS,
  CATEGORIA_COLORS,
  computeByMedio,
  extractMeses,
  defaultMes,
} from "@/lib/pauta-data";
import { InvestmentDonut, HBarChart } from "@/components/pauta/pauta-charts";
import { KpiCard } from "@/components/kpi-card";
import { MultiDropdown } from "@/components/multi-dropdown";
import { MetaPaidGrid } from "@/components/pauta/meta-paid-grid";
import { PiezaGrid, type PiezaCard } from "@/components/pauta/pieza-grid";
import { tiktokCards, type TikTokPiezaMes } from "@/lib/tiktok-piezas";
import type { Dv360Thumb } from "@/lib/dv360-thumbs-shared";
import type { MetaPaidCreativeRow } from "@/lib/meta-paid-queries";
import {
  type Dv360CreativeRow,
  type Dv360ReachRow,
  type Dv360Channel,
  aggregateDv360Channels,
  aggregateDv360Funnels,
  aggregateDv360Pieces,
  aggregateDv360LineItems,
  aggregateDv360VideoQuality,
} from "@/lib/dv360-data";
import type { GoogleAdsOmdRow } from "@/lib/google-ads-omd-queries";
import { GoogleAdsCreativesGrid } from "@/components/pauta/google-ads-creatives-grid";
import type { GoogleAdsCreativeRow } from "@/lib/google-ads-creatives-queries";
import { MetaKpiCard } from "@/components/metas/meta-kpi-card";
import { MetaPanel } from "@/components/metas/meta-panel";
import { MetaEvolChart, type MetaEvolUnidad } from "@/components/pauta/meta-evol-chart";
import { InversionToggleChart } from "@/components/pauta/inversion-toggle-chart";
import type { MetaKpiData } from "@/lib/metas-server";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { esMedioApi } from "@/lib/pauta-medios";
import { HowToRead } from "@/components/knowledge/how-to-read";
import { MarcaActivacionSection } from "@/components/pauta/marca-activacion";
import { splitMarcaActivacion } from "@/lib/marca-activacion";
import { fatigaPiezas } from "@/lib/pauta-fatiga";
import { InversionDiariaSection } from "@/components/pauta/inversion-diaria-section";
import type { PautaDiariaData } from "@/lib/pauta-diaria";
import { FatigaSection } from "@/components/pauta/fatiga-section";
import { EscalarCortarSection } from "@/components/pauta/escalar-cortar";
import { EdadMedioSection } from "@/components/pauta/edad-medio";
import type { FilaEdad } from "@/lib/pauta-edad";
import { piezasVideo } from "@/lib/pauta-escalar";

const fmtUSD = (n: number): string =>
  `US$${n.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;


function fmtNum(n: number): string {
  return formatNumber(Math.round(n));
}
const fmtARS = formatCurrency;

const TABS = ["Impacto Campaña", "Eficiencia Medios", "Plan de Mejora"] as const;
// Pestañas que son rutas propias de Plan de Medios (mismo renglón de tabs).
const TAB_LINKS = [
  { label: "Pauta Competencia", href: "/performance/competencia" },
  { label: `Plan anual ${new Date().getFullYear() + 1}`, href: "/performance/plan" },
] as const;
const TAB_PARAM: Record<string, Tab> = { impacto: "Impacto Campaña", eficiencia: "Eficiencia Medios", diagnostico: "Plan de Mejora" };
type Tab = (typeof TABS)[number];

// Vista por categoría del Impacto Campaña (label "Cocinas" = categoría "Cocción").
const IMPACTO_CATS: Array<{ key: string; label: string }> = [
  { key: "General", label: "General" },
  { key: "Lavado", label: "Lavado" },
  { key: "Refrigeración", label: "Refrigeración" },
  { key: "Cocción", label: "Cocinas" },
];
// Mix de meta por categoría (mismo del Mapa): Lav 35 / Refri 20 / Cocc 15. Brand 30 solo en General.
const CAT_META_MIX: Record<string, number> = { Lavado: 35, "Refrigeración": 20, "Cocción": 15 };

// Los 6 KPIs estratégicos de Impacto Campaña (claves = MetaPanel plan "Pauta Mkt").
type MetasPauta = Record<string, MetaKpiData>;
const META_FALLBACK: MetaKpiData = { valores: Array.from({ length: 12 }, () => null), direccion: "up", umbralVerde: 100, umbralAmarillo: 90, unidad: null };

type TipoMedio = "Digital" | "TV Cable" | "TV" | "Radio" | "DOOH" | "OOH";
// Medios OFFLINE (sin medición digital). Todo lo demás = Digital (ON). TV y Radio (PNT) son
// offline, cada uno su propio bucket. Este set define qué NO es digital en TODAS las vistas.
const OFFLINE_MEDIOS = new Set<string>(["TV Cable", "TV", "Radio", "DOOH", "OOH"]);
const OFFLINE_COLORS: Record<string, string> = { "TV Cable": "#e63946", "TV": "#ef4444", "Radio": "#a855f7", "DOOH": "#ec4899", "OOH": "#f59e0b" };
function tipoMedio(m: string): TipoMedio {
  return (OFFLINE_MEDIOS.has(m) ? m : "Digital") as TipoMedio;
}

// Orden cronológico de un mes "Mayo 2026" → 202605 (para detectar el último mes cerrado).
const MES_IDX: Record<string, number> = {
  Enero: 1, Febrero: 2, Marzo: 3, Abril: 4, Mayo: 5, Junio: 6,
  Julio: 7, Agosto: 8, Septiembre: 9, Octubre: 10, Noviembre: 11, Diciembre: 12,
};
// "Junio 2026" → "2026-06-01" (formato del mes en DV360, para filtrar por los selectores de arriba).
function mesLabelToISO(label: string): string {
  const [n, y] = label.split(" ");
  return `${y}-${String(MES_IDX[n ?? ""] ?? 0).padStart(2, "0")}-01`;
}
// tipo de compra (Meta/TikTok) → rol de comunicación (para responder al filtro Rol).
function tipoCompraToRol(tc: string | null): string | null {
  if (tc === "CPC") return "Consideración";
  if (tc === "CPM" || tc === "CPV") return "Awareness";
  if (tc === "CPA") return "Conversión"; // ecommerce / rol Conversión
  return null;
}

// Visibilidad de video de una fila de metaPaid según su fuente:
// - Meta (API): cuartiles video_p25/50/75/100 → base = impresiones, completions = p100.
// - TikTok/otros (Looker): views_total (Reprs Total) + views_completed (Reprs 100%)
//   → base = views_total (reproducciones), completions = views_completed.
function metaRowVideo(r: MetaPaidCreativeRow): { vbase: number; comp: number } {
  const hasQuartiles = (r.video_p25 ?? 0) + (r.video_p50 ?? 0) + (r.video_p75 ?? 0) > 0;
  if (hasQuartiles) return { vbase: r.impresiones, comp: r.video_p100 ?? 0 }; // Meta API (cantidades)
  if ((r.vtr_p100 ?? 0) > 0) return { vbase: r.impresiones, comp: r.impresiones * (r.vtr_p100 ?? 0) / 100 }; // TikTok/Looker: VTR% al 100% → cantidad
  const comp = r.views_completed ?? 0;
  const total = r.views_total ?? 0;
  return comp > 0 && total > 0 ? { vbase: total, comp } : { vbase: 0, comp: 0 };
}

// VTR y CPM efectivo son métricas de VIDEO: solo tienen sentido si el video es una
// parte real del medio. Si el video es residual (ej. Programmatic que pasó a display en
// julio: 0,03% de las impresiones), calcularlas da VTR >100% o CPM efectivo absurdo
// (divide la inversión TOTAL por unos pocos views completos → $9M "por view"). Guard:
// el video tiene que ser ≥30% de las impresiones y las completions ≤ video-impresiones.
function videoMetrics(comp: number, vimpr: number, impr: number, inv: number): { vtr: number; cpmEf: number } {
  const esVideo = vimpr > 0 && impr > 0 && vimpr >= impr * 0.3 && comp <= vimpr;
  return { vtr: esVideo ? (comp / vimpr) * 100 : 0, cpmEf: esVideo && comp > 0 ? (inv / comp) * 1000 : 0 };
}

// Medios con API propia conectada: su volumen (inversión, impresiones, alcance,
// clicks, VTR) es FUENTE DE VERDAD desde la API, NO desde la carga manual de OMD
// (pauta_performance). OMD queda solo para medios sin API (OOH, TV Cable, DOOH,
// TikTok, Mercado Ads, Geo). Meta es el único medio-API que además tenía fila en
// OMD y subcontaba: ej ago-26 OMD $13,4M (solo awareness+tráfico) vs API $62,7M
// (dejaba afuera $49,3M de video-views). Se excluye Meta de las agregaciones OMD →
// entra por el gap-fill de la API en todos los modelos (medio/categoría/rol/impacto/
// ejecución de presupuesto). YouTube/Programmatic/Google ya venían por API (no
// están en OMD). Meta SIGUE siendo opción de filtro (data cruda intacta).

// Agrega por dimensión (categoría o rol) con la MISMA estructura/fuentes que la tabla
// maestra: VOLUMEN (inversión, impresiones, alcance, clicks) desde OMD; EFECTIVO
// (VTR, completions) desde DV360 + Meta/TikTok automáticos.
function buildDimModel(omd: PautaRow[], dv: Dv360CreativeRow[], meta: MetaPaidCreativeRow[], gads: GoogleAdsOmdRow[], dim: "categoria" | "rol", gapMedios: Set<string>) {
  type Acc = { inv: number; impr: number; clicks: number; comp: number; vimpr: number; reach: number };
  const agg = new Map<string, Acc>();
  const get = (k: string) => { let e = agg.get(k); if (!e) { e = { inv: 0, impr: 0, clicks: 0, comp: 0, vimpr: 0, reach: 0 }; agg.set(k, e); } return e; };
  const DVMED: Record<string, string> = { YouTube: "YouTube", Programmatic: "Programmatic", "Demand Gen": "Google Demand Gen", Marketplace: "Mercado Ads" };
  for (const r of omd) { // volumen oficial OMD
    const e = get((dim === "categoria" ? r.categoria : r.objetivo) || "—");
    e.inv += r.inversion ?? 0; e.impr += r.impresiones ?? 0; e.clicks += r.clics ?? 0; e.reach += r.alcance ?? 0;
  }
  for (const r of dv) {
    const e = get((dim === "categoria" ? r.categoria : r.rol) || "—");
    // Volumen real: solo para medios DV360 SIN plan OMD en el período (gap-fill,
    // igual que la tabla maestra) → así los totales del detalle cuadran con la maestra.
    if (gapMedios.has(DVMED[r.canal] ?? r.canal)) {
      e.inv += r.revenue_usd; e.impr += r.impresiones; e.clicks += r.clicks;
    }
    if (r.starts > 0) { e.vimpr += r.impresiones; e.comp += r.q100; } // efectivo de video
  }
  for (const r of meta) {
    if (r.plataforma !== "meta" && r.plataforma !== "tiktok") continue;
    const k = dim === "categoria" ? (r.categoria ?? "—") : (tipoCompraToRol(r.tipo_compra) ?? "—");
    const e = get(k);
    if (gapMedios.has(r.plataforma === "meta" ? "Meta" : "TikTok")) {
      e.inv += r.spend ?? 0; e.impr += r.impresiones ?? 0; e.clicks += r.clicks ?? 0; e.reach += r.alcance ?? 0;
    }
    const v = metaRowVideo(r);
    e.vimpr += v.vbase; e.comp += v.comp;
  }
  // Google Ads de OMD (Demand Gen + Search) desde GA4 — gap-fill (solo canales sin
  // plan OMD; Demand Gen/Search son Consideración/mid funnel).
  for (const r of gads) {
    if (!gapMedios.has(r.canal)) continue;
    const e = get((dim === "categoria" ? r.categoria : "Consideración") || "—");
    e.inv += r.costo; e.impr += r.impresiones; e.clicks += r.clicks;
  }
  const items = [...agg.entries()]
    .map(([nombre, e]) => ({
      nombre, inversion: e.inv, impresiones: e.impr, alcance: e.reach, clics: e.clicks, comp: e.comp, vimpr: e.vimpr,
      cpm: e.impr > 0 ? (e.inv / e.impr) * 1000 : 0,
      ctr: e.impr > 0 ? (e.clicks / e.impr) * 100 : 0,
      vtr: e.vimpr > 0 ? (e.comp / e.vimpr) * 100 : 0,
      cpmEf: e.comp > 0 ? (e.inv / e.comp) * 1000 : 0,
    }))
    .filter((i) => i.impresiones > 0 || i.inversion > 0)
    .sort((a, b) => b.inversion - a.inversion);
  const posMin = (xs: number[]) => { const f = xs.filter((x) => x > 0); return f.length ? Math.min(...f) : 0; };
  const posMax = (xs: number[]) => { const f = xs.filter((x) => x > 0); return f.length ? Math.max(...f) : 0; };
  const total = items.reduce((t, i) => ({ inv: t.inv + i.inversion, impr: t.impr + i.impresiones, reach: t.reach + i.alcance, clics: t.clics + i.clics, comp: t.comp + i.comp, vimpr: t.vimpr + i.vimpr }), { inv: 0, impr: 0, reach: 0, clics: 0, comp: 0, vimpr: 0 });
  return { items, total, bestVtr: posMax(items.map((i) => i.vtr)), bestCtr: posMax(items.map((i) => i.ctr)), bestCpmEf: posMin(items.map((i) => i.cpmEf)) };
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <div className="mb-3 mt-6 text-sm font-medium text-muted-foreground">{children}</div>;
}

// Anchos de columna compartidos entre la tabla maestra por medio y las tablas
// por dimensión (categoría / rol), para que TODAS las columnas queden alineadas
// verticalmente (misma grilla de 10 columnas + table-fixed).
function ColGroup10() {
  return (
    <colgroup>
      <col style={{ width: "19%" }} />
      {Array.from({ length: 9 }).map((_, i) => (
        <col key={i} style={{ width: "9%" }} />
      ))}
    </colgroup>
  );
}

// Tabla por dimensión (categoría o rol) con la MISMA estructura que la tabla maestra
// por medio: general (gris) + efectivo (semáforo).
function DimTable({ titulo, col1, model, money }: { titulo: string; col1: string; model: ReturnType<typeof buildDimModel>; money: (n: number) => string }) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <div className="border-b px-3 py-2 text-xs font-semibold">{titulo}</div>
      <table className="w-full table-fixed text-xs">
        <ColGroup10 />
        <thead className="border-b">
          <tr className="text-left text-[10px] uppercase tracking-wide text-muted-foreground">
            <th className="px-3 py-2">{col1}</th>
            <th className="px-3 py-2 text-right">Inversión</th>
            <th className="px-3 py-2 text-right font-normal">Impr. <span className="normal-case opacity-60">(gral)</span></th>
            <th className="px-3 py-2 text-right">Alcance</th>
            <th className="px-3 py-2 text-right">Frec.</th>
            <th className="px-3 py-2 text-right">VTR real</th>
            <th className="px-3 py-2 text-right font-normal">CPM <span className="normal-case opacity-60">(gral)</span></th>
            <th className="px-3 py-2 text-right">CPM efect.</th>
            <th className="px-3 py-2 text-right">CPC</th>
            <th className="px-3 py-2 text-right">CTR</th>
          </tr>
        </thead>
        <tbody>
          {model.items.map((b) => {
            const cpc = b.clics > 0 ? b.inversion / b.clics : 0;
            const frec = b.alcance > 0 ? b.impresiones / b.alcance : 0;
            return (
              <tr key={b.nombre} className="border-b last:border-0">
                <td className="px-3 py-2 font-medium">{b.nombre}</td>
                <td className="px-3 py-2 text-right tabular-nums">{money(b.inversion)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{fmtNum(b.impresiones)}</td>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{b.alcance > 0 ? fmtNum(b.alcance) : "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{frec > 0 ? frec.toFixed(1) : "—"}</td>
                <td className={`px-3 py-2 text-right font-semibold tabular-nums ${b.vtr > 0 ? bicColor(b.vtr, model.bestVtr, "higher") : "text-muted-foreground"}`}>{b.vtr > 0 ? `${b.vtr.toFixed(0)}%` : "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{b.cpm > 0 ? money(b.cpm) : "—"}</td>
                <td className={`px-3 py-2 text-right font-semibold tabular-nums ${b.cpmEf > 0 ? bicColor(b.cpmEf, model.bestCpmEf, "lower") : "text-muted-foreground"}`}>{b.cpmEf > 0 ? money(b.cpmEf) : "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{cpc > 0 ? money(cpc) : "—"}</td>
                <td className={`px-3 py-2 text-right font-semibold tabular-nums ${b.ctr > 0 ? bicColor(b.ctr, model.bestCtr, "higher") : "text-muted-foreground"}`}>{b.ctr.toFixed(2)}%</td>
              </tr>
            );
          })}
          {(() => {
            const t = model.total;
            const cpm = t.impr > 0 ? (t.inv / t.impr) * 1000 : 0;
            const ctr = t.impr > 0 ? (t.clics / t.impr) * 100 : 0;
            const cpc = t.clics > 0 ? t.inv / t.clics : 0;
            const frec = t.reach > 0 ? t.impr / t.reach : 0;
            const vtr = t.vimpr > 0 ? (t.comp / t.vimpr) * 100 : 0;
            const cpmEf = t.comp > 0 ? (t.inv / t.comp) * 1000 : 0;
            return (
              <tr className="border-t-2 bg-muted/40 font-semibold">
                <td className="px-3 py-2">Total</td>
                <td className="px-3 py-2 text-right tabular-nums">{money(t.inv)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{fmtNum(t.impr)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{t.reach > 0 ? fmtNum(t.reach) : "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums">{frec > 0 ? frec.toFixed(1) : "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums">{vtr > 0 ? `${vtr.toFixed(0)}%` : "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums">{cpm > 0 ? money(cpm) : "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums">{cpmEf > 0 ? money(cpmEf) : "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums">{cpc > 0 ? money(cpc) : "—"}</td>
                <td className="px-3 py-2 text-right tabular-nums">{ctr.toFixed(2)}%</td>
              </tr>
            );
          })()}
        </tbody>
      </table>
    </div>
  );
}

const INSIGHT_STYLES: Record<string, string> = {
  good: "border-emerald-500 bg-emerald-50",
  warn: "border-amber-500 bg-amber-50",
  alert: "border-rose-500 bg-rose-50",
  info: "border-blue-500 bg-blue-50",
};

function Insight({ type, title, text }: { type: "good" | "warn" | "alert" | "info"; title: string; text: string }) {
  return (
    <div className={`rounded-lg border-l-4 p-3 text-xs leading-relaxed ${INSIGHT_STYLES[type]}`}>
      <div className="mb-1 font-semibold text-foreground">{title}</div>
      <div className="text-foreground/80">{text}</div>
    </div>
  );
}

// ===== Resumen ejecutivo: helpers =====
const pctDelta = (curr: number, prev: number | null): number | null =>
  prev == null || prev === 0 ? null : ((curr - prev) / prev) * 100;

// KPI con variación vs mes anterior (Δ% MoM). Color según si "más es mejor"
// (higherBetter), peor (false) o neutral (sin juicio de valor → gris).
function MoMStat({ label, value, delta, dir = "neutral", sub }: {
  label: string; value: string; delta: number | null; dir?: "up-good" | "down-good" | "neutral"; sub?: string;
}) {
  let color = "text-muted-foreground";
  if (delta != null && dir !== "neutral" && delta !== 0) {
    const good = dir === "up-good" ? delta > 0 : delta < 0;
    color = good ? "text-emerald-600" : "text-rose-500";
  }
  const arrow = delta == null || delta === 0 ? "▬" : delta > 0 ? "▲" : "▼";
  return (
    <div className="rounded-xl border bg-card p-3">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-lg font-bold tabular-nums">{value}</div>
      <div className={`text-[11px] tabular-nums ${color}`}>
        {delta == null ? <span className="text-muted-foreground">— sin mes previo</span> : <>{arrow} {delta > 0 ? "+" : ""}{delta.toFixed(1)}% vs mes ant.</>}
      </div>
      {sub && <div className="text-[10px] text-muted-foreground/70">{sub}</div>}
    </div>
  );
}

// Semáforo de una métrica vs el mejor medio comparable (best-in-class interno).
// kind "lower" = menos es mejor (CPM); "higher" = más es mejor (CTR/VTR).
function bicColor(value: number, best: number, kind: "lower" | "higher"): string {
  if (best <= 0 || value <= 0) return "text-muted-foreground";
  const ratio = kind === "lower" ? value / best : value / best;
  if (kind === "lower") return ratio <= 1.1 ? "text-emerald-600" : ratio <= 1.4 ? "text-amber-600" : "text-rose-600";
  return ratio >= 0.9 ? "text-emerald-600" : ratio >= 0.6 ? "text-amber-600" : "text-rose-600";
}


export function PerformanceClient({ data: rawData, metaPaid = [], dv360 = [], dv360Reach = [], fxRates = {}, planningMonthly = {}, googleAdsOmd = [], googleAdsCreatives = [], freshness, metas = {}, metasCat = {}, ecommerceInv = [], pautaDiaria = null, pautaEdad = null, dv360Thumbs = {}, tiktokPiezas = [], initialTab, headerExtra, monedaSlot }: { /** Piezas de TikTok por anuncio × mes (API vía app de BIP, manifiesto del cron tiktok-sync). */ tiktokPiezas?: TikTokPiezaMes[]; /** Selector de moneda (server): va en la fila de pestañas, a la derecha. */ monedaSlot?: React.ReactNode; /** Miniaturas DV360 por nombre de creative (API DV360, cron dv360-thumbs). */ dv360Thumbs?: Record<string, Dv360Thumb>; /** Server: salud de los datos (a la derecha del título). */ headerExtra?: React.ReactNode; /** Inversión diaria por medio con API (Eficiencia Medios). */ pautaDiaria?: PautaDiariaData | null; /** Edad × medio (pauta_edad). */ pautaEdad?: { filas: FilaEdad[]; meses: string[] } | null; initialTab?: string; data: PautaRow[]; metaPaid?: MetaPaidCreativeRow[]; dv360?: Dv360CreativeRow[]; dv360Reach?: Dv360ReachRow[]; fxRates?: Record<string, number>; planningMonthly?: Record<string, { digital: number; tvCable: number; dooh: number; ooh: number }>; googleAdsOmd?: GoogleAdsOmdRow[]; googleAdsCreatives?: GoogleAdsCreativeRow[]; freshness?: { dv360: string | null; meta: string | null; omd: string | null; gads?: string | null }; metas?: MetasPauta; /** Metas propias por categoría (Lavado/Refrigeración/Cocción). */ metasCat?: Record<string, MetasPauta>; ecommerceInv?: (number | null)[] }) {
  // Ecommerce (rol Conversión, Google Ads inhouse) = un componente más de inversión del funnel.
  // No tiene desglose por medio/impresiones, así que entra como FILAS SINTÉTICAS (medio y
  // categoría "Ecommerce", rol Conversión) mergeadas a `data` → fluye por TODAS las vistas y
  // filtros (por medio, categoría, rol, evolución, metas) y todo suma el mismo total del funnel.
  const data = useMemo(() => {
    const M = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    const ecom: PautaRow[] = [];
    ecommerceInv.forEach((v, i) => {
      if (v && v > 0) ecom.push({ mes: `${M[i]} 2026`, categoria: "Ecommerce", medio: "Ecommerce", objetivo: "Conversión", tipo_compra: "CPA", alcance_plan: null, alcance: null, frecuencia_plan: null, frecuencia: null, impresiones_plan: null, impresiones: null, clics_plan: null, clics: null, views_plan: null, views: null, inversion_plan: null, inversion: v, costo_plan: null, costo: null, ctr_plan: null, ctr: null });
    });
    return ecom.length ? [...rawData, ...ecom] : rawData;
  }, [rawData, ecommerceInv]);
  const meses = useMemo(() => extractMeses(data), [data]);
  const [selMeses, setSelMeses] = useState<string[]>(() => {
    const d = defaultMes(meses);
    return d ? [d] : [];
  });
  const [selMedios, setSelMedios] = useState<string[]>([]);
  const [selCats, setSelCats] = useState<string[]>([]);
  const [selRoles, setSelRoles] = useState<string[]>([]);
  const [selPlats, setSelPlats] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>(TAB_PARAM[initialTab ?? ""] ?? "Impacto Campaña");
  // Vista por categoría del tab Impacto Campaña (General o una categoría core).
  const [catImp, setCatImp] = useState<string>("General");

  const opMedios: TipoMedio[] = ["Digital", "TV Cable", "TV", "Radio", "DOOH", "OOH"];
  const opCats = useMemo(() => [...new Set(data.map((r) => r.categoria))].sort(), [data]);
  const opRoles = ["Awareness", "Consideración", "Conversión"];
  const opPlats = useMemo(() => [...new Set(data.map((r) => r.medio))].sort(), [data]);

  const rows = useMemo(
    () =>
      data.filter(
        (r) =>
          !esMedioApi(r.medio) && // Meta sale de la API, no de OMD
          (selMeses.length === 0 || selMeses.includes(r.mes)) &&
          (selMedios.length === 0 || selMedios.includes(tipoMedio(r.medio))) &&
          (selCats.length === 0 || selCats.includes(r.categoria)) &&
          (selRoles.length === 0 || selRoles.includes(r.objetivo)) &&
          (selPlats.length === 0 || selPlats.includes(r.medio)),
      ),
    [data, selMeses, selMedios, selCats, selRoles, selPlats],
  );

  // ===== Datos de los procesos AUTOMÁTICOS (Meta API + DV360), conectados a los
  // filtros de arriba. DV360/Meta son digitales: si se filtra solo TV/OOH, quedan vacíos.
  const digitalOk = selMedios.length === 0 || selMedios.includes("Digital");
  // Filtro PLATAFORMA (medio granular): debe aplicarse TAMBIÉN a las fuentes API
  // (Meta/DV360/Google), no solo a OMD, para que la tabla maestra, las tablas de
  // detalle y los gráficos respeten el filtro. Mapea cada fuente a su nombre de medio.
  const DVMED_PLAT: Record<string, string> = { YouTube: "YouTube", Programmatic: "Programmatic", "Demand Gen": "Google Demand Gen", Marketplace: "Mercado Ads" };
  const metaPlatMedio = (p: string): string | null => (p === "meta" ? "Meta" : p === "tiktok" ? "TikTok" : p === "youtube" ? "YouTube" : p === "programmatic" ? "Programmatic" : null);
  const platOk = (m: string | null): boolean => selPlats.length === 0 || (m != null && selPlats.includes(m));
  const selMesesISO = useMemo(() => new Set(selMeses.map(mesLabelToISO)), [selMeses]);
  const metaPaidF = useMemo(
    () =>
      !digitalOk ? [] : metaPaid.filter(
        (r) =>
          (selMeses.length === 0 || selMeses.includes(r.mes)) &&
          (selCats.length === 0 || (r.categoria != null && selCats.includes(r.categoria))) &&
          (selRoles.length === 0 || selRoles.includes(tipoCompraToRol(r.tipo_compra) ?? "")) &&
          platOk(metaPlatMedio(r.plataforma)),
      ),
    [metaPaid, digitalOk, selMeses, selCats, selRoles, selPlats],
  );
  const dv360F = useMemo(
    () =>
      !digitalOk ? [] : dv360.filter(
        (r) =>
          (selMesesISO.size === 0 || selMesesISO.has(r.mes)) &&
          (selCats.length === 0 || selCats.includes(r.categoria)) &&
          (selRoles.length === 0 || selRoles.includes(r.rol)) &&
          platOk(DVMED_PLAT[r.canal] ?? r.canal),
      ),
    [dv360, digitalOk, selMesesISO, selCats, selRoles, selPlats],
  );

  // Piezas de TikTok (API): se suman los meses filtrados por anuncio. Mismos filtros que DV360.
  const tiktokPieceCards = useMemo<PiezaCard[]>(() => {
    if (!digitalOk || !platOk("TikTok")) return [];
    // El filtro usa "YYYY-MM-01"; el manifiesto guarda "YYYY-MM".
    return tiktokCards(tiktokPiezas, { meses: new Set([...selMesesISO].map((m) => m.slice(0, 7))), cats: selCats, roles: selRoles });
  }, [tiktokPiezas, digitalOk, selMesesISO, selCats, selRoles, selPlats]);

  // ¿Hay piezas de esta plataforma bajo los filtros activos? Se usa para no
  // renderizar secciones "Piezas pautadas" vacías.
  const metaHas = (plataforma: string): boolean => metaPaidF.some((r) => r.plataforma === plataforma);

  const byMedio = useMemo(() => computeByMedio(rows), [rows]);

  // Google Ads de OMD Marketing (Demand Gen + Search) desde GA4 — respeta el
  // filtro de mes/categoría, y solo si el filtro de medio incluye Digital.
  const gadsOmdF = useMemo(
    () =>
      !digitalOk ? [] : googleAdsOmd.filter(
        (r) =>
          (selMeses.length === 0 || selMeses.includes(r.mes)) &&
          (selCats.length === 0 || selCats.includes(r.categoria)) &&
          platOk(r.canal),
      ),
    [googleAdsOmd, digitalOk, selMeses, selCats, selPlats],
  );
  // Embudo de visibilidad real de video (Meta Marketing API): cuántas impresiones
  // llegan a cada % del video. Solo Meta (el cron meta-paid-sync trae los cuartiles).
  const metaVideoFunnel = useMemo(() => {
    const vids = metaPaidF.filter((r) => r.plataforma === "meta" && (r.video_plays ?? 0) > 0);
    const a = vids.reduce(
      (acc, r) => ({
        impresiones: acc.impresiones + r.impresiones,
        plays: acc.plays + (r.video_plays ?? 0),
        p25: acc.p25 + (r.video_p25 ?? 0),
        p50: acc.p50 + (r.video_p50 ?? 0),
        p75: acc.p75 + (r.video_p75 ?? 0),
        p100: acc.p100 + (r.video_p100 ?? 0),
        thruplay: acc.thruplay + (r.video_thruplay ?? 0),
        spend: acc.spend + r.spend,
      }),
      { impresiones: 0, plays: 0, p25: 0, p50: 0, p75: 0, p100: 0, thruplay: 0, spend: 0 },
    );
    return { ...a, count: vids.length };
  }, [metaPaidF]);
  // DV360: si hay TC REAL de finanzas (bgt_tc) mostramos en pesos,
  // convirtiendo el costo USD por el rate del mes de cada fila. Si no, en USD.
  const arsMode = Object.keys(fxRates).length > 0;
  const fxVals = Object.values(fxRates);
  const fxFallback = fxVals.length ? fxVals[fxVals.length - 1]! : 1;
  const dvMoney = arsMode ? fmtARS : fmtUSD;
  const monedaLbl = arsMode ? "ARS" : "USD";
  const dv360Conv = useMemo(
    () => (arsMode ? dv360F.map((r) => ({ ...r, revenue_usd: r.revenue_usd * (fxRates[r.mes] ?? fxFallback) })) : dv360F),
    [dv360F, fxRates, arsMode, fxFallback],
  );
  const dv360Funnels = useMemo(() => aggregateDv360Funnels(dv360Conv), [dv360Conv]);
  const dv360Pieces = useMemo(() => aggregateDv360Pieces(dv360Conv), [dv360Conv]);
  // Piezas DV360 como tarjetas (mismo formato que Meta). La miniatura sale de la API de
  // DV360 (manifiesto del cron dv360-thumbs, matcheo por nombre); sin match → placeholder
  // con el tamaño. Alcance/frecuencia/engagement no vienen por pieza.
  const dv360PieceCards = useMemo<PiezaCard[]>(
    () =>
      dv360Pieces.map((p) => ({
        id: `${p.canal}-${p.categoria}-${p.rol}-${p.creative}`,
        titulo: p.creative,
        categoria: p.categoria,
        badges: [p.canal, p.rol].filter(Boolean),
        img: dv360Thumbs[p.creative]?.url ?? null,
        imgFit: "contain",
        inv: p.revenueUsd,
        impr: p.impresiones,
        clicks: p.clicks,
        ctr: p.ctr,
        cpm: p.cpm,
        vtr: p.vtr > 0 ? p.vtr : null,
        activa: p.activa,
      })),
    [dv360Pieces, dv360Thumbs],
  );
  // Reach de DV360 filtrado por mes (dv360_reach es a nivel line_item/canal, no
  // trae categoría/rol → solo se puede filtrar por mes). Alimenta el resumen por
  // canal (alcance + frecuencia), que la lib ya calculaba pero el dash no mostraba.
  const dv360ReachF = useMemo(
    () => (!digitalOk ? [] : dv360Reach.filter((r) => selMesesISO.size === 0 || selMesesISO.has(r.mes))),
    [dv360Reach, digitalOk, selMesesISO],
  );
  const dv360Channels = useMemo<Dv360Channel[]>(
    () => aggregateDv360Channels(dv360Conv, dv360ReachF).canales,
    [dv360Conv, dv360ReachF],
  );
  // Line items nombrados de DV360 (de dv360_reach): la única vista donde el
  // YouTube figura por nombre (ej. "Marcelino - YouTube - CPM - Shorts"). Se
  // convierte a ARS igual que el resto de DV360 cuando hay cotización.
  const dv360LineItems = useMemo(() => {
    const conv = arsMode ? dv360ReachF.map((r) => ({ ...r, revenue_usd: r.revenue_usd * (fxRates[r.mes] ?? fxFallback) })) : dv360ReachF;
    return aggregateDv360LineItems(conv);
  }, [dv360ReachF, arsMode, fxRates, fxFallback]);
  const dv360VideoQ = useMemo(() => aggregateDv360VideoQuality(dv360Conv), [dv360Conv]);
  // Embudo de video de TikTok (desde metaPaid, solo filas de video).
  const tiktokVideoFunnel = useMemo(() => {
    const t = metaPaidF.filter((r) => r.plataforma === "tiktok" && ((r.video_plays ?? 0) > 0 || (r.views_total ?? 0) > 0 || (r.video_p100 ?? 0) > 0 || (r.views_completed ?? 0) > 0 || (r.vtr_p100 ?? 0) > 0));
    // TikTok (Looker) trae VTR% por cuartil → convertir a cantidad = impresiones × %/100.
    const qty = (r: typeof t[number], count: number | null, pct: number | null) => (count ?? 0) || (r.impresiones * (pct ?? 0)) / 100;
    const a = t.reduce(
      (acc, r) => ({
        impresiones: acc.impresiones + r.impresiones,
        plays: acc.plays + (r.video_plays ?? 0),
        p25: acc.p25 + qty(r, r.video_p25, r.vtr_p25),
        p50: acc.p50 + qty(r, r.video_p50, r.vtr_p50),
        p75: acc.p75 + qty(r, r.video_p75, r.vtr_p75),
        p100: acc.p100 + ((r.video_p100 ?? 0) || qty(r, null, r.vtr_p100) || (r.views_completed ?? 0)),
        spend: acc.spend + r.spend,
      }),
      { impresiones: 0, plays: 0, p25: 0, p50: 0, p75: 0, p100: 0, spend: 0 },
    );
    return { ...a, count: t.length };
  }, [metaPaidF]);
  // Calidad de video unificada (DV360 cuartiles + Meta p25-100). Las cuentas
  // (impresiones, vistas a cada %) son moneda-agnósticas; el costo (CPCV) solo se
  // combina si DV360 ya está en ARS (arsMode), porque Meta spend es ARS.
  const videoQuality = useMemo(() => {
    const m = metaVideoFunnel, tk = tiktokVideoFunnel;
    const imprVideo = dv360VideoQ.imprVideo + m.impresiones + tk.impresiones;
    const v25 = dv360VideoQ.q25 + m.p25 + tk.p25;
    const v50 = dv360VideoQ.q50 + m.p50 + tk.p50;
    const v75 = dv360VideoQ.q75 + m.p75 + tk.p75;
    const v100 = dv360VideoQ.q100 + m.p100 + tk.p100;
    const plays = dv360VideoQ.starts + m.plays + tk.plays; // reproducciones reales (arranque del video)
    const spend = arsMode ? dv360VideoQ.revenueVideo + m.spend + tk.spend : 0; // ARS solo si DV360 convertido
    const imprTotal = imprVideo + dv360VideoQ.imprDisplay; // total con formato conocido (DV360+Meta+TikTok)
    return {
      imprVideo, imprDisplay: dv360VideoQ.imprDisplay, imprTotal,
      v25, v50, v75, v100, plays, spend,
      pct50: imprVideo > 0 ? (v50 / imprVideo) * 100 : 0,
      pct100: imprVideo > 0 ? (v100 / imprVideo) * 100 : 0,
      cpcv: v100 > 0 && spend > 0 ? spend / v100 : 0,
      pctVideoMix: imprTotal > 0 ? (imprVideo / imprTotal) * 100 : 0,
      hasData: imprVideo > 0,
    };
  }, [dv360VideoQ, metaVideoFunnel, tiktokVideoFunnel, arsMode]);
  // Embudos de video SEPARADOS por fuente (cada canal DV360 + Meta + TikTok), no mezclados.
  // Google Ads (Demand Gen video): embudo desde google_ads_creatives (cuartiles
  // reales por anuncio), filtrado por mes/categoría igual que el resto. Solo
  // anuncios de video (los que tienen cuartiles).
  const gadsCreativesF = useMemo(() => googleAdsCreatives.filter((r) =>
    (selMeses.length === 0 || selMeses.includes(r.mes)) &&
    (selCats.length === 0 || (r.account_label != null && selCats.includes(r.account_label))) &&
    platOk("Google Demand Gen"),
  ), [googleAdsCreatives, selMeses, selCats, selPlats]);
  const gadsVideoFunnel = useMemo(() => {
    let impr = 0, v25 = 0, v50 = 0, v75 = 0, v100 = 0, spend = 0, count = 0;
    for (const r of gadsCreativesF) {
      if (r.vtr_p25 == null || r.impressions <= 0) continue;
      impr += r.impressions;
      v25 += r.impressions * (r.vtr_p25 ?? 0);
      v50 += r.impressions * (r.vtr_p50 ?? 0);
      v75 += r.impressions * (r.vtr_p75 ?? 0);
      v100 += r.impressions * (r.vtr_p100 ?? 0);
      spend += r.cost;
      count++;
    }
    return { impr, v25, v50, v75, v100, spend, count };
  }, [gadsCreativesF]);

  // Un embudo es COHERENTE si sus cuartiles decrecen (25≥50≥75≥100) y no superan
  // la base. Si no (data rota de DV360 en slices chicos: cuartiles no monótonos o
  // > starts), lo omitimos — mostrarlo daría >100% o todo 100%, ambos sin sentido.
  const coherentFunnel = (s: { impr: number; v25: number; v50: number; v75: number; v100: number }): boolean => {
    const t = 1.01; // tolerancia de redondeo
    return s.impr > 0 && s.v25 <= s.impr * t && s.v50 <= s.v25 * t && s.v75 <= s.v50 * t && s.v100 <= s.v75 * t;
  };

  const videoSources = useMemo(() => {
    const arr: Array<{ name: string; impr: number; v25: number; v50: number; v75: number; v100: number; spend: number }> = [];
    const MED: Record<string, string> = { "Demand Gen": "Google Demand Gen" }; // DV360 = plataforma; el medio es el canal
    // DV360: los cuartiles se cuentan sobre STARTS (reproducciones), no sobre
    // impresiones (starts ≥ impresiones en programmatic) → la base es starts.
    for (const f of dv360Funnels) arr.push({ name: MED[f.canal] ?? f.canal, impr: f.starts > 0 ? f.starts : f.impresiones, v25: f.q25, v50: f.q50, v75: f.q75, v100: f.q100, spend: arsMode ? f.revenueUsd : 0 });
    if (metaVideoFunnel.count > 0) arr.push({ name: "Meta", impr: metaVideoFunnel.impresiones, v25: metaVideoFunnel.p25, v50: metaVideoFunnel.p50, v75: metaVideoFunnel.p75, v100: metaVideoFunnel.p100, spend: metaVideoFunnel.spend });
    if (tiktokVideoFunnel.count > 0) arr.push({ name: "TikTok", impr: tiktokVideoFunnel.impresiones, v25: tiktokVideoFunnel.p25, v50: tiktokVideoFunnel.p50, v75: tiktokVideoFunnel.p75, v100: tiktokVideoFunnel.p100, spend: tiktokVideoFunnel.spend });
    if (gadsVideoFunnel.count > 0) arr.push({ name: "Google Demand Gen", impr: gadsVideoFunnel.impr, v25: gadsVideoFunnel.v25, v50: gadsVideoFunnel.v50, v75: gadsVideoFunnel.v75, v100: gadsVideoFunnel.v100, spend: gadsVideoFunnel.spend });
    return arr.filter(coherentFunnel).sort((a, b) => b.impr - a.impr);
  }, [dv360Funnels, metaVideoFunnel, tiktokVideoFunnel, gadsVideoFunnel, arsMode]);
  // Embudo desglosado por FORMATO dentro de cada fuente: YouTube → TrueView
  // (Consideración) / Bumper (Awareness); Meta → 6s/10s/15s/Video (del ad_name);
  // el resto de DV360 (Programmatic, etc.) queda con su único formato.
  const [embudoFmt, setEmbudoFmt] = useState(false); // false = general por fuente; true = por formato
  const videoSourcesByFormat = useMemo(() => {
    const arr: Array<{ name: string; impr: number; v25: number; v50: number; v75: number; v100: number; spend: number }> = [];
    const MED: Record<string, string> = { "Demand Gen": "Google Demand Gen" };
    // DV360: por canal + rol (rol mapea el formato del line item).
    const dvMap = new Map<string, { canal: string; rol: string; impr: number; starts: number; v25: number; v50: number; v75: number; v100: number; spend: number }>();
    for (const r of dv360Conv) {
      if ((r.starts ?? 0) <= 0) continue; // solo video
      const key = `${r.canal}|${r.rol}`;
      const e = dvMap.get(key) ?? { canal: r.canal, rol: r.rol, impr: 0, starts: 0, v25: 0, v50: 0, v75: 0, v100: 0, spend: 0 };
      e.impr += r.impresiones; e.starts += r.starts; e.v25 += r.q25; e.v50 += r.q50; e.v75 += r.q75; e.v100 += r.q100;
      e.spend += arsMode ? r.revenue_usd : 0;
      dvMap.set(key, e);
    }
    for (const e of dvMap.values()) {
      const label = e.canal === "YouTube"
        ? `YouTube · ${e.rol === "Consideración" ? "TrueView" : "Bumper"}`
        : (MED[e.canal] ?? e.canal);
      // Base = starts (los cuartiles de DV360 se cuentan sobre reproducciones).
      arr.push({ name: label, impr: e.starts > 0 ? e.starts : e.impr, v25: e.v25, v50: e.v50, v75: e.v75, v100: e.v100, spend: e.spend });
    }
    // Meta: por formato del ad_name (duración del video).
    const metaFmt = (name: string | null): string => {
      const n = (name ?? "").toLowerCase();
      if (/(^|[^0-9])6s/.test(n)) return "6s";
      if (/(^|[^0-9])10s/.test(n)) return "10s";
      if (/(^|[^0-9])15s/.test(n)) return "15s";
      return "Video";
    };
    const metaMap = new Map<string, { impr: number; v25: number; v50: number; v75: number; v100: number; spend: number }>();
    for (const r of metaPaidF) {
      if (r.plataforma !== "meta" || (r.video_plays ?? 0) <= 0) continue;
      const f = metaFmt(r.ad_name);
      const e = metaMap.get(f) ?? { impr: 0, v25: 0, v50: 0, v75: 0, v100: 0, spend: 0 };
      e.impr += r.impresiones; e.v25 += r.video_p25 ?? 0; e.v50 += r.video_p50 ?? 0; e.v75 += r.video_p75 ?? 0; e.v100 += r.video_p100 ?? 0; e.spend += r.spend;
      metaMap.set(f, e);
    }
    for (const [f, e] of metaMap) arr.push({ name: `Meta · ${f}`, ...e });
    // TikTok: un solo formato (reutiliza el embudo ya calculado).
    if (tiktokVideoFunnel.count > 0) arr.push({ name: "TikTok", impr: tiktokVideoFunnel.impresiones, v25: tiktokVideoFunnel.p25, v50: tiktokVideoFunnel.p50, v75: tiktokVideoFunnel.p75, v100: tiktokVideoFunnel.p100, spend: tiktokVideoFunnel.spend });
    // Google Ads Demand Gen: un solo formato (video).
    if (gadsVideoFunnel.count > 0) arr.push({ name: "Google Demand Gen", impr: gadsVideoFunnel.impr, v25: gadsVideoFunnel.v25, v50: gadsVideoFunnel.v50, v75: gadsVideoFunnel.v75, v100: gadsVideoFunnel.v100, spend: gadsVideoFunnel.spend });
    return arr.filter(coherentFunnel).sort((a, b) => b.impr - a.impr);
  }, [dv360Conv, metaPaidF, tiktokVideoFunnel, gadsVideoFunnel, arsMode]);
  // Categoría/rol: TODOS los medios (digital + offline). Volumen OMD + gap-fill de ejecución
  // real (mismos medios que la tabla maestra) para que TODAS las vistas sumen el mismo total.
  // Medios que se ejecutan pero NO tienen plan OMD en el período → su volumen real
  // se suma (igual que el gap-fill de la tabla maestra).
  const dvGapMedios = useMemo(() => {
    const omdMedios = new Set(byMedio.map((m) => m.medio));
    const DVMED: Record<string, string> = { YouTube: "YouTube", Programmatic: "Programmatic", "Demand Gen": "Google Demand Gen", Marketplace: "Mercado Ads" };
    const s = new Set<string>();
    for (const r of dv360Conv) { const m = DVMED[r.canal] ?? r.canal; if (!omdMedios.has(m)) s.add(m); }
    for (const r of metaPaidF) { const m = r.plataforma === "meta" ? "Meta" : r.plataforma === "tiktok" ? "TikTok" : null; if (m && !omdMedios.has(m)) s.add(m); }
    // Google Ads de OMD (Demand Gen / Search) desde GA4 — gap-fill si no están en el plan OMD del período.
    for (const r of gadsOmdF) { if (!omdMedios.has(r.canal)) s.add(r.canal); }
    return s;
  }, [byMedio, dv360Conv, metaPaidF, gadsOmdF]);
  const catModel = useMemo(() => buildDimModel(rows, dv360Conv, metaPaidF, gadsOmdF, "categoria", dvGapMedios), [rows, dv360Conv, metaPaidF, gadsOmdF, dvGapMedios]);
  const rolModel = useMemo(() => buildDimModel(rows, dv360Conv, metaPaidF, gadsOmdF, "rol", dvGapMedios), [rows, dv360Conv, metaPaidF, gadsOmdF, dvGapMedios]);
  // Marca vs activación (IPA 60:40) sobre la inversión por rol (mismo modelo y filtros que la tabla).
  const marcaAct = useMemo(() => splitMarcaActivacion(rolModel.items.map((i) => ({ nombre: i.nombre, inversion: i.inversion }))), [rolModel]);
  // Mejores valores por columna (para semáforos best-in-class en las tablas de detalle).
  const minPos = (xs: number[]) => { const f = xs.filter((x) => x > 0); return f.length ? Math.min(...f) : 0; };
  const maxPos = (xs: number[]) => { const f = xs.filter((x) => x > 0); return f.length ? Math.max(...f) : 0; };
  const dvPieceBest = useMemo(() => ({
    ctr: maxPos(dv360Pieces.map((p) => p.ctr)),
    cpm: minPos(dv360Pieces.map((p) => p.cpm)),
    vtr: maxPos(dv360Pieces.map((p) => p.vtr)),
  }), [dv360Pieces]);

  // Inversión: total y desglose por tipo de medio (sin doble conteo)
  // totalInv / invDigital / invTv / invDooh / invOoh se derivan de medioModel
  // (gap-filleado con la ejecución real) más abajo, para que el Overview cuadre
  // con la tabla maestra de Por Medio.
  // Volumetría

  // Volumetría mensual (año completo 2026): NO se filtra, siempre muestra el histórico.
  // Alcance e impresiones se suman sobre filas Awareness (upper funnel), igual que la KPI.
  // Meses sin data quedan en 0 hasta que se carguen.
  const HISTORICO_MESES_FIJOS: Array<{ full: string; short: string }> = [
    { full: "Enero", short: "Ene" }, { full: "Febrero", short: "Feb" },
    { full: "Marzo", short: "Mar" }, { full: "Abril", short: "Abr" },
    { full: "Mayo", short: "May" }, { full: "Junio", short: "Jun" },
    { full: "Julio", short: "Jul" }, { full: "Agosto", short: "Ago" },
    { full: "Septiembre", short: "Sep" }, { full: "Octubre", short: "Oct" },
    { full: "Noviembre", short: "Nov" }, { full: "Diciembre", short: "Dic" },
  ];

  // Mes corriente (1..12) para 2026: el mes en curso y los futuros se muestran
  // como PLANIFICADO (el ejecutado del mes en curso queda muy bajo a mitad de
  // mes); solo los meses ya cerrados muestran ejecutado.
  const currentMonth = useMemo(() => {
    const now = new Date();
    const y = now.getUTCFullYear();
    if (y > 2026) return 13;
    if (y < 2026) return 1;
    return now.getUTCMonth() + 1;
  }, []);

  // Inversión mensual ON/OFF (año completo, sin filtros).
  // Meses cerrados (< mes corriente): ejecutado de pauta_performance.
  // Mes corriente y futuros: planificado de planning_media (isPlanned=true → tonos grises).
  const inversionMensual = useMemo(() => {
    type Row = {
      mes: string;
      digital: number | null;
      tvCable: number | null;
      dooh: number | null;
      ooh: number | null;
      isPlanned: boolean;
      mes_pct: number | null;
      pct_marker: number;
    };
    const rows: Row[] = HISTORICO_MESES_FIJOS.map(({ full, short }, i) => {
      const mes = `${full} 2026`;
      const usePlan = i + 1 >= currentMonth;
      if (usePlan) {
        const plan = planningMonthly[mes];
        if (!plan) {
          return { mes: short, digital: null, tvCable: null, dooh: null, ooh: null, isPlanned: true, mes_pct: null, pct_marker: 0 };
        }
        return { mes: short, digital: plan.digital, tvCable: plan.tvCable, dooh: plan.dooh, ooh: plan.ooh, isPlanned: true, mes_pct: null, pct_marker: 1 };
      }
      const row = { mes: short, digital: 0, tvCable: 0, dooh: 0, ooh: 0, isPlanned: false, mes_pct: null as number | null, pct_marker: 1 };
      const present = new Set<string>(); // medios que YA tiene el plan OMD de ese mes
      for (const r of data) {
        if (r.mes !== mes || esMedioApi(r.medio)) continue; // Meta gap-fillea desde la API
        const v = r.inversion ?? 0;
        if (v > 0 || (r.impresiones ?? 0) > 0) present.add(r.medio);
        const k = tipoMedio(r.medio);
        if (k === "DOOH") row.dooh += v;
        else if (k === "OOH") row.ooh += v;
        else if (k === "Digital") row.digital += v;
        else row.tvCable += v; // TV Cable / TV / Radio → línea offline (no OOH/DOOH)
      }
      // Gap-fill del DIGITAL con la ejecución REAL (Meta/DV360/Google) de los
      // medios que NO están en el plan OMD de ese mes — mismo criterio que
      // medioModel (los KPIs), para que el gráfico cuadre con el total ejecutado.
      // Meta/Google/OMD ya vienen en ARS; DV360 (USD) se convierte con el fx del mes.
      const DVMED: Record<string, string> = { YouTube: "YouTube", Programmatic: "Programmatic", "Demand Gen": "Google Demand Gen", Marketplace: "Mercado Ads" };
      const mesISO = mesLabelToISO(mes);
      const fx = fxRates[mesISO] ?? fxFallback;
      for (const r of dv360) {
        if (r.mes !== mesISO) continue;
        const medio = DVMED[r.canal] ?? r.canal;
        if (!present.has(medio)) row.digital += (r.revenue_usd ?? 0) * (arsMode ? fx : 1);
      }
      for (const r of metaPaid) {
        if (r.mes !== mes) continue;
        const medio = r.plataforma === "meta" ? "Meta" : r.plataforma === "tiktok" ? "TikTok" : null;
        if (medio && !present.has(medio)) row.digital += r.spend ?? 0;
      }
      for (const r of googleAdsOmd) {
        if (r.mes !== mes) continue;
        if (!present.has(r.canal)) row.digital += r.costo ?? 0;
      }
      return row;
    });
    const total = rows.reduce((s, r) => s + (r.digital ?? 0) + (r.tvCable ?? 0) + (r.dooh ?? 0) + (r.ooh ?? 0), 0);
    return rows.map((r) => {
      const monthTotal = (r.digital ?? 0) + (r.tvCable ?? 0) + (r.dooh ?? 0) + (r.ooh ?? 0);
      return { ...r, total: monthTotal > 0 ? monthTotal : null, mes_pct: total > 0 && monthTotal > 0 ? (monthTotal / total) * 100 : null };
    });
  }, [data, currentMonth, planningMonthly, metaPaid, dv360, googleAdsOmd, fxRates, arsMode, fxFallback]);

  // ===== Resumen ejecutivo: scorecard mes vs mes anterior (MoM) =====
  // Mes de referencia = el seleccionado (si es uno) o el último con data.
  // Respeta los filtros de medio/categoría/rol/plataforma, pero NO el de mes.
  const rowsNoMes = useMemo(
    () =>
      data.filter(
        (r) =>
          !esMedioApi(r.medio) && // Meta sale de la API, no de OMD
          (selMedios.length === 0 || selMedios.includes(tipoMedio(r.medio))) &&
          (selCats.length === 0 || selCats.includes(r.categoria)) &&
          (selRoles.length === 0 || selRoles.includes(r.objetivo)) &&
          (selPlats.length === 0 || selPlats.includes(r.medio)),
      ),
    [data, selMedios, selCats, selRoles, selPlats],
  );
  // Período de análisis = el del filtro de arriba (mismos meses que el resto de los
  // tabs). MoM "vs mes anterior" solo cuando se elige UN mes; con varios, agrega el período.
  const refMeses = useMemo(() => (selMeses.length > 0 ? selMeses : meses), [selMeses, meses]);
  const refLabel = selMeses.length === 1 ? selMeses[0]! : selMeses.length > 1 ? `${selMeses.length} meses` : "todo el período";
  const prevMes = useMemo(() => {
    if (selMeses.length !== 1) return null;
    const i = meses.indexOf(selMeses[0]!);
    return i > 0 ? meses[i - 1]! : null;
  }, [selMeses, meses]);
  const monthTotals = useMemo(() => {
    // Mismo modelo que el Embudo de conversión (medioModel): OMD de TODOS los
    // objetivos + gap-fill de la ejecución real (Meta+DV360) para los medios sin
    // plan OMD. Alcance = todos los objetivos (no solo Awareness); Video Views =
    // reproducciones reales de ejecución (no el planificado de OMD). Así los cards
    // cuadran con el embudo.
    const DVMED: Record<string, string> = { YouTube: "YouTube", Programmatic: "Programmatic", "Demand Gen": "Google Demand Gen", Marketplace: "Mercado Ads" };
    const calc = (mesesSet: string[]) => {
      if (mesesSet.length === 0) return null;
      const set = new Set(mesesSet);
      const setISO = new Set(mesesSet.map(mesLabelToISO));
      // OMD (todos los objetivos), por medio.
      const omd = new Map<string, { impr: number; alc: number; clic: number; inv: number }>();
      for (const r of rowsNoMes) {
        if (!set.has(r.mes)) continue;
        const e = omd.get(r.medio) ?? { impr: 0, alc: 0, clic: 0, inv: 0 };
        e.impr += r.impresiones ?? 0; e.alc += r.alcance ?? 0; e.clic += r.clics ?? 0; e.inv += r.inversion ?? 0;
        omd.set(r.medio, e);
      }
      let inv = 0, impr = 0, clic = 0, alc = 0, view = 0;
      for (const e of omd.values()) { inv += e.inv; impr += e.impr; clic += e.clic; alc += e.alc; }
      const present = new Set([...omd].filter(([, e]) => e.impr > 0).map(([m]) => m));
      // Ejecución real (Meta + DV360): gap-fill por medio + video views reales.
      const auto = new Map<string, { impr: number; alc: number; clic: number; inv: number }>();
      const addAuto = (medio: string, im: number, al: number, cl: number, iv: number) => {
        const e = auto.get(medio) ?? { impr: 0, alc: 0, clic: 0, inv: 0 };
        e.impr += im; e.alc += al; e.clic += cl; e.inv += iv; auto.set(medio, e);
      };
      if (digitalOk) {
        for (const r of dv360) {
          if (!setISO.has(r.mes)) continue;
          if (!(selCats.length === 0 || selCats.includes(r.categoria))) continue;
          if (!(selRoles.length === 0 || selRoles.includes(r.rol))) continue;
          addAuto(DVMED[r.canal] ?? r.canal, r.impresiones, 0, r.clicks, r.revenue_usd);
          view += r.starts ?? 0;
        }
        for (const r of dv360Reach) { if (setISO.has(r.mes)) { const e = auto.get(DVMED[r.canal] ?? r.canal); if (e) e.alc += r.reach ?? 0; } }
        for (const r of metaPaid) {
          if (!set.has(r.mes)) continue;
          const medio = r.plataforma === "meta" ? "Meta" : r.plataforma === "tiktok" ? "TikTok" : null;
          if (!medio) continue;
          if (!(selCats.length === 0 || (r.categoria != null && selCats.includes(r.categoria)))) continue;
          if (!(selRoles.length === 0 || selRoles.includes(tipoCompraToRol(r.tipo_compra) ?? ""))) continue;
          addAuto(medio, r.impresiones ?? 0, r.alcance ?? 0, r.clicks ?? 0, r.spend ?? 0);
          view += r.video_plays ?? 0;
        }
      }
      for (const [medio, e] of auto) { if (!present.has(medio) && e.impr > 0) { impr += e.impr; alc += e.alc; clic += e.clic; inv += e.inv; } }
      return {
        inv, impr, clic, view, alc,
        cpm: impr > 0 ? (inv / impr) * 1000 : 0,
        ctr: impr > 0 ? (clic / impr) * 100 : 0,
        cpc: clic > 0 ? inv / clic : 0,
        frec: alc > 0 ? impr / alc : 0,
        vtr: impr > 0 ? (view / impr) * 100 : 0,
      };
    };
    return { ref: calc(refMeses), prev: prevMes ? calc([prevMes]) : null };
  }, [rowsNoMes, refMeses, prevMes, metaPaid, dv360, dv360Reach, selCats, selRoles, digitalOk]);

  // ===== Impacto de campaña · serie mensual para metas (año completo, SIN filtros) =====
  // Mismo modelo gap-fill que el Embudo/Volumetría: VOLUMEN oficial de OMD +
  // ejecución real (Meta/DV360/Google Ads) SOLO para los medios sin plan OMD ese
  // mes (no duplica). Inversión: DV360 (USD) → ARS por el fx del mes. VTR ≥50% =
  // vistas al 50% ÷ impresiones de video (Meta p50 + DV360 q50; sin gap-fill, es
  // una tasa de calidad). Meses cerrados + el en curso (parcial); los futuros = null.
  const impactoMensual = useMemo(() => {
    const DVMED: Record<string, string> = { YouTube: "YouTube", Programmatic: "Programmatic", "Demand Gen": "Google Demand Gen", Marketplace: "Mercado Ads" };
    return HISTORICO_MESES_FIJOS.map(({ full, short }, i) => {
      // Meses cerrados + el mes EN CURSO (ejecutado hasta hoy, parcial). Las cards usan el último cerrado.
      const cerrado = i + 1 <= currentMonth;
      const nulo = { mes: short, inv: null as number | null, alc: null as number | null, impr: null as number | null, clic: null as number | null, v50: 0, vbase: 0, manual: { inv: 0, impr: 0, alc: 0, clic: 0 } };
      if (!cerrado) return nulo;
      const mesLabel = `${full} 2026`;
      const iso = `2026-${String(i + 1).padStart(2, "0")}-01`;
      const fx = fxRates[iso] ?? fxFallback;
      // Vista por categoría: filtra cada fuente por categoría (General = todas).
      const catOk = (c: string | null | undefined) => catImp === "General" || c === catImp;
      // OMD (todos los objetivos/medios), por medio.
      const omd = new Map<string, { impr: number; alc: number; clic: number; inv: number }>();
      for (const r of data) {
        if (r.mes !== mesLabel || !catOk(r.categoria) || esMedioApi(r.medio)) continue; // Meta gap-fillea desde la API
        const e = omd.get(r.medio) ?? { impr: 0, alc: 0, clic: 0, inv: 0 };
        e.impr += r.impresiones ?? 0; e.alc += r.alcance ?? 0; e.clic += r.clics ?? 0; e.inv += r.inversion ?? 0;
        omd.set(r.medio, e);
      }
      let inv = 0, impr = 0, alc = 0, clic = 0;
      for (const e of omd.values()) { inv += e.inv; impr += e.impr; alc += e.alc; clic += e.clic; }
      // Parte cargada a mano (planilla OMD = mes completo): la proyección del mes en curso no la escala.
      const manual = { inv, impr, alc, clic };
      const present = new Set([...omd].filter(([, e]) => e.impr > 0).map(([m]) => m));
      // Ejecución real por medio (gap-fill).
      const auto = new Map<string, { impr: number; alc: number; clic: number; inv: number }>();
      const addAuto = (medio: string, im: number, al: number, cl: number, iv: number) => {
        const e = auto.get(medio) ?? { impr: 0, alc: 0, clic: 0, inv: 0 };
        e.impr += im; e.alc += al; e.clic += cl; e.inv += iv; auto.set(medio, e);
      };
      for (const r of dv360) { if (r.mes === iso && catOk(r.categoria)) addAuto(DVMED[r.canal] ?? r.canal, r.impresiones, 0, r.clicks, (r.revenue_usd ?? 0) * (arsMode ? fx : 1)); }
      // Reach de DV360: la categoría se parsea del line_item (getDv360Reach) → se filtra por categoría.
      for (const r of dv360Reach) { if (r.mes === iso && catOk(r.categoria)) { const e = auto.get(DVMED[r.canal] ?? r.canal); if (e) e.alc += r.reach ?? 0; } }
      for (const r of metaPaid) {
        if (r.mes !== mesLabel || !catOk(r.categoria)) continue;
        const medio = r.plataforma === "meta" ? "Meta" : r.plataforma === "tiktok" ? "TikTok" : null;
        if (!medio) continue;
        addAuto(medio, r.impresiones ?? 0, r.alcance ?? 0, r.clicks ?? 0, r.spend ?? 0);
      }
      for (const r of googleAdsOmd) { if (r.mes === mesLabel && catOk(r.categoria)) addAuto(r.canal, r.impresiones, 0, r.clicks, r.costo); }
      for (const [medio, e] of auto) { if (!present.has(medio) && e.impr > 0) { impr += e.impr; alc += e.alc; clic += e.clic; inv += e.inv; } }
      // NOTA: el ecommerce (rol Conversión) ya entra por `data` (filas sintéticas medio/categoría
      // "Ecommerce") → se suma acá vía el loop OMD, igual que en el resto de las vistas. Así el
      // total del funnel (Awareness+Consideración+Conversión) cuadra en TODAS las tablas.
      // VTR ≥50% (tasa de calidad de video; sin gap-fill).
      let v50 = 0, vbase = 0;
      for (const r of metaPaid) {
        if (r.mes !== mesLabel || !catOk(r.categoria)) continue;
        if ((r.video_p25 ?? 0) + (r.video_p50 ?? 0) + (r.video_p75 ?? 0) > 0) { vbase += r.impresiones ?? 0; v50 += r.video_p50 ?? 0; }
      }
      for (const r of dv360) { if (r.mes === iso && catOk(r.categoria) && (r.starts ?? 0) > 0) { vbase += r.impresiones; v50 += r.q50 ?? 0; } }
      // Mes cerrado sin ejecución alguna → null (gap en el gráfico, ej. Ene-Mar).
      if (impr === 0 && inv === 0) return nulo;
      return { mes: short, inv, alc, impr, clic, v50, vbase, manual };
    });
  }, [data, metaPaid, dv360, dv360Reach, googleAdsOmd, fxRates, arsMode, fxFallback, currentMonth, catImp]);

  // Fatiga creativa por pieza (serie mensual Meta + DV360). Año completo, sin filtros.
  const piezasEsc = useMemo(() => {
    try { return piezasVideo({ anio: new Date().getFullYear(), metaPaid, dv360, tiktok: tiktokPiezas, fxRates }); } catch { return null; }
  }, [metaPaid, dv360, tiktokPiezas, fxRates]);
  const fatiga = useMemo(() => {
    try { return fatigaPiezas({ metaPaid, dv360, dv360Reach, fxRates, mesEnCurso: new Date().toISOString().slice(0, 7) }); } catch { return null; }
  }, [metaPaid, dv360, dv360Reach, fxRates]);

  // Mes de REFERENCIA para las cards = último mes CERRADO con ejecución real (el en curso solo va al gráfico).
  const refIdxImp = useMemo(() => {
    for (let i = Math.min(impactoMensual.length, currentMonth - 1) - 1; i >= 0; i--) { if (impactoMensual[i]?.impr != null) return i; }
    return -1;
  }, [impactoMensual, currentMonth]);
  const refMesImp = refIdxImp >= 0 ? (impactoMensual[refIdxImp]?.mes ?? "") : "";

  // Mes en curso (hora AR): el dato llega hasta AYER → días con dato = día de hoy − 1.
  const cursoMes = useMemo(() => {
    const hoy = new Date(Date.now() - 3 * 3600 * 1000); // UTC-3
    const idx = currentMonth <= 12 ? currentMonth - 1 : -1;
    const diasMes = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() + 1, 0)).getUTCDate();
    const dias = hoy.getUTCDate() - 1;
    const short = idx >= 0 ? HISTORICO_MESES_FIJOS[idx]?.short ?? "" : "";
    return { idx, dias, diasMes, label: `${short} ${String(hoy.getUTCFullYear()).slice(2)} · ${dias} de ${diasMes} días` };
  }, [currentMonth]);

  // Descriptores de los 6 KPIs de Impacto Campaña (real + meta + tipo de agregación YTD).
  type ImpactoMes = (typeof impactoMensual)[number];
  const IMPACTO_KPIS: Array<{
    key: string; title: string; medida: string; unidad: "%" | "x" | "$" | ""; mode: "bar" | "line"; color: string;
    tipo: "sum" | "rate"; scale?: number; serie?: (m: ImpactoMes) => number | null; num?: (m: ImpactoMes) => number; den?: (m: ImpactoMes) => number;
    /** Parte del mes cargada a mano (OMD = mes completo), para no escalarla en la proyección. */ manual?: (m: ImpactoMes) => number;
  }> = [
    { key: "Inversión", title: "Inversión", medida: "Inversión total ejecutada (ARS)", unidad: "$", mode: "bar", color: "#1e40af", tipo: "sum", serie: (m) => m.inv, manual: (m) => m.manual.inv },
    { key: "Alcance único", title: "Alcance único", medida: "Personas alcanzadas (dato de reportes)", unidad: "", mode: "bar", color: "#1e40af", tipo: "sum", serie: (m) => m.alc, manual: (m) => m.manual.alc },
    { key: "Frecuencia", title: "Frecuencia", medida: "Impresiones ÷ alcance (dato de reportes)", unidad: "x", mode: "line", color: "#0f172a", tipo: "rate", num: (m) => m.impr ?? 0, den: (m) => m.alc ?? 0 },
    { key: "Impresiones", title: "Impresiones", medida: "Impresiones totales del período", unidad: "", mode: "bar", color: "#1e40af", tipo: "sum", serie: (m) => m.impr, manual: (m) => m.manual.impr },
    { key: "VTR (≥50%)", title: "VTR ≥50%", medida: "Vistas al 50% ÷ impresiones de video", unidad: "%", mode: "line", color: "#0f172a", tipo: "rate", scale: 100, num: (m) => m.v50, den: (m) => m.vbase },
    { key: "Clicks", title: "Clicks", medida: "Clicks totales del período", unidad: "", mode: "bar", color: "#1e40af", tipo: "sum", serie: (m) => m.clic, manual: (m) => m.manual.clic },
  ];

  // Arma card + chart de un KPI: headline (mes ref), filas Mes + Acum. YTD, serie real vs meta.
  const impactoCards = useMemo(() => {
    const sum = (xs: (number | null | undefined)[]) => xs.reduce((a: number, x) => a + (x ?? 0), 0);
    const upto = refIdxImp >= 0 ? refIdxImp : impactoMensual.length - 1;
    // Vista por categoría: la meta de los KPIs de SUMA se parte por el mix (Lav 35/Refri 20/
    // Cocc 15). Las tasas (Frecuencia, VTR) usan la misma meta en todas las categorías.
    const metaMult = (k: { tipo: "sum" | "rate" }) =>
      catImp !== "General" && k.tipo === "sum" ? (CAT_META_MIX[catImp] ?? 0) / 100 : 1;
    return IMPACTO_KPIS.map((k) => {
      // Meta propia de la categoría si se cargó; si no, la general × mix.
      const propia = catImp !== "General" ? metasCat[catImp]?.[k.key as keyof MetasPauta] : undefined;
      const usaPropia = !!propia?.valores.some((v) => v != null);
      const md = usaPropia ? propia! : metas[k.key as keyof MetasPauta] ?? META_FALLBACK;
      const mult = usaPropia ? 1 : metaMult(k);
      const vals = mult === 1 ? md.valores : md.valores.map((v) => (v == null ? null : v * mult));
      const scale = k.scale ?? 1;
      // Serie real mensual.
      const realSerie: (number | null)[] = impactoMensual.map((m) => {
        if (m.impr == null) return null; // mes sin ejecución
        if (k.tipo === "sum") return k.serie!(m);
        const d = k.den!(m); return d > 0 ? (k.num!(m) / d) * scale : null;
      });
      const headlineActual = refIdxImp >= 0 ? realSerie[refIdxImp] ?? null : null;
      const metaRef = refIdxImp >= 0 ? vals[refIdxImp] ?? null : null;
      // Acumulado YTD.
      let realYtd: number | null, metaYtd: number | null;
      if (k.tipo === "sum") {
        realYtd = sum(realSerie.slice(0, upto + 1));
        metaYtd = sum(vals.slice(0, upto + 1));
      } else {
        const numYtd = sum(impactoMensual.slice(0, upto + 1).map((m) => (m.impr == null ? 0 : k.num!(m))));
        const denYtd = sum(impactoMensual.slice(0, upto + 1).map((m) => (m.impr == null ? 0 : k.den!(m))));
        realYtd = denYtd > 0 ? (numYtd / denYtd) * scale : null;
        const metasDef = vals.slice(0, upto + 1).filter((v): v is number => v != null);
        metaYtd = metasDef.length ? metasDef.reduce((a, b) => a + b, 0) / metasDef.length : null;
      }
      const chartData = impactoMensual.map((m, i) => ({ mes: m.mes, real: realSerie[i] ?? null, meta: vals[i] ?? null }));
      // Mes en curso (como BIP): acumulado hasta ayer + proyección lineal (volúmenes) o el valor actual (tasas).
      const cursoValor = cursoMes.idx >= 0 ? realSerie[cursoMes.idx] ?? null : null;
      // Lo de API se escala por los días que faltan; lo cargado a mano (OMD, mes completo) queda igual.
      const proyectar = (v: number, man: number) => man + ((v - man) / cursoMes.dias) * cursoMes.diasMes;
      const curso = cursoValor == null ? null : {
        valor: cursoValor, label: cursoMes.label, tipo: k.tipo,
        proyeccion: k.tipo === "rate" ? cursoValor : cursoMes.dias >= 3 ? proyectar(cursoValor, k.manual?.(impactoMensual[cursoMes.idx]!) ?? 0) : null,
      };
      return { ...k, md, headlineActual, metaRef, realYtd, metaYtd, chartData, curso };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [impactoMensual, refIdxImp, metas, metasCat, catImp, cursoMes]);

  // Evolución ON/OFF para el toggle de la card de Inversión: el año COMPLETO
  // (Ene–Dic) en el eje, aunque no haya info. Solo se dibujan barras en los meses
  // ejecutados (cerrados); los meses plan/futuros se vacían (sin barra), y los
  // meses aún sin ejecución quedan vacíos también.
  const inversionEjecutada = useMemo(
    () =>
      inversionMensual.map((r) =>
        r.isPlanned ? { ...r, digital: null, tvCable: null, dooh: null, ooh: null, total: null } : r,
      ),
    [inversionMensual],
  );

  // ===== Modelo de medios =====
  // VOLUMEN (inversión, impresiones, alcance, clicks) desde OMD = la fuente oficial
  // del plan, misma que el Overview → todo cuadra. EFECTIVO (VTR, completions, CPM
  // efectivo) desde Meta+DV360 automáticos, mapeado al medio de OMD.
  const vtrByMedio = useMemo(() => {
    const agg = new Map<string, { comp: number; vimpr: number }>();
    const add = (medio: string, vimpr: number, comp: number) => {
      if (vimpr <= 0 && comp <= 0) return;
      const e = agg.get(medio) ?? { comp: 0, vimpr: 0 };
      e.comp += comp; e.vimpr += vimpr; agg.set(medio, e);
    };
    const DVMED: Record<string, string> = { YouTube: "YouTube", Programmatic: "Programmatic", "Demand Gen": "Google Demand Gen", Marketplace: "Mercado Ads" };
    for (const r of dv360Conv) { if (r.starts > 0) add(DVMED[r.canal] ?? r.canal, r.impresiones, r.q100); }
    for (const r of metaPaidF) {
      const medio = r.plataforma === "meta" ? "Meta" : r.plataforma === "tiktok" ? "TikTok" : null;
      if (!medio) continue;
      const v = metaRowVideo(r);
      add(medio, v.vbase, v.comp);
    }
    // Google Demand Gen: VTR EFECTIVA real desde google_ads_creatives (cuartiles
    // por anuncio). Volumen sigue viniendo de OMD/GA4; acá solo el % efectivo.
    for (const r of gadsCreativesF) {
      if (r.vtr_p25 == null || r.impressions <= 0) continue;
      add("Google Demand Gen", r.impressions, r.impressions * (r.vtr_p100 ?? 0));
    }
    return agg;
  }, [dv360Conv, metaPaidF, gadsCreativesF]);
  // VOLUMEN REAL ejecutado (no el plan), desde los procesos automáticos. Sirve
  // para los medios que todavía NO tienen plan de OMD cargado en el período
  // (ej. el mes en curso): así se ve la pauta en tiempo real, no solo Meta.
  const autoVolByMedio = useMemo(() => {
    const m = new Map<string, { inversion: number; impresiones: number; clics: number; alcance: number }>();
    const add = (medio: string, inv: number, impr: number, clic: number, reach: number) => {
      if (impr <= 0 && inv <= 0) return;
      const e = m.get(medio) ?? { inversion: 0, impresiones: 0, clics: 0, alcance: 0 };
      e.inversion += inv; e.impresiones += impr; e.clics += clic; e.alcance += reach;
      m.set(medio, e);
    };
    const DVMED: Record<string, string> = { YouTube: "YouTube", Programmatic: "Programmatic", "Demand Gen": "Google Demand Gen", Marketplace: "Mercado Ads" };
    for (const r of dv360Conv) add(DVMED[r.canal] ?? r.canal, r.revenue_usd, r.impresiones, r.clicks, 0);
    // Reach de DV360 desde dv360_reach (suma por canal). Categoría parseada del line_item
    // → respeta el filtro de categoría (antes sumaba todo, sobrecontando el alcance al filtrar).
    for (const r of dv360Reach) {
      if (selMesesISO.size > 0 && !selMesesISO.has(r.mes)) continue;
      if (selCats.length > 0 && !selCats.includes(r.categoria ?? "")) continue;
      const e = m.get(DVMED[r.canal] ?? r.canal);
      if (e) e.alcance += r.reach ?? 0;
    }
    for (const r of metaPaidF) {
      const medio = r.plataforma === "meta" ? "Meta" : r.plataforma === "tiktok" ? "TikTok" : null;
      if (!medio) continue;
      add(medio, r.spend ?? 0, r.impresiones ?? 0, r.clicks ?? 0, r.alcance ?? 0);
    }
    // Google Ads de OMD (Demand Gen + Search) desde GA4 — el medio es el canal.
    for (const r of gadsOmdF) add(r.canal, r.costo, r.impresiones, r.clicks, 0);
    return m;
  }, [dv360Conv, dv360Reach, selMesesISO, selCats, metaPaidF, gadsOmdF]);
  const medioModel = useMemo(() => {
    const mk = (m: typeof byMedio[number]) => {
      const v = vtrByMedio.get(m.medio);
      const comp = v?.comp ?? 0, vimpr = v?.vimpr ?? 0;
      return {
        medio: m.medio,
        isDigital: tipoMedio(m.medio) === "Digital",
        inversion: m.inversion,
        impresiones: m.impresiones,
        alcance: m.alcance,
        clics: m.clics,
        viewsReales: comp,
        vimpr,
        cpm: m.cpm, // GENERAL
        ctr: m.impresiones > 0 ? (m.clics / m.impresiones) * 100 : 0,
        ...videoMetrics(comp, vimpr, m.impresiones, m.inversion), // vtr + cpmEf (solo si es video real)
      };
    };
    const fromOmd = byMedio.filter((m) => m.impresiones > 0 || m.inversion > 0).map(mk);
    // Gap-fill: medios que se están ejecutando (data automática) pero NO tienen
    // plan de OMD en el período → se agregan con el volumen real. No duplica:
    // si el medio ya vino por OMD, se respeta el plan.
    const present = new Set(fromOmd.map((i) => i.medio));
    const autoItems = [...autoVolByMedio.entries()]
      .filter(([medio, vol]) => !present.has(medio) && (vol.impresiones > 0 || vol.inversion > 0))
      .map(([medio, vol]) => {
        const v = vtrByMedio.get(medio);
        const comp = v?.comp ?? 0, vimpr = v?.vimpr ?? 0;
        return {
          medio,
          isDigital: tipoMedio(medio) === "Digital",
          inversion: vol.inversion,
          impresiones: vol.impresiones,
          alcance: vol.alcance,
          clics: vol.clics,
          viewsReales: comp,
          vimpr,
          cpm: vol.impresiones > 0 ? (vol.inversion / vol.impresiones) * 1000 : 0,
          ctr: vol.impresiones > 0 ? (vol.clics / vol.impresiones) * 100 : 0,
          ...videoMetrics(comp, vimpr, vol.impresiones, vol.inversion), // vtr + cpmEf (solo si es video real)
        };
      });
    const all = [...fromOmd, ...autoItems].sort((a, b) => b.inversion - a.inversion);
    const digital = all.filter((i) => i.isDigital);
    const offline = all.filter((i) => !i.isDigital);
    const totalize = (arr: typeof all) => arr.reduce((t, i) => ({ inv: t.inv + i.inversion, impr: t.impr + i.impresiones, reach: t.reach + i.alcance, clics: t.clics + i.clics, comp: t.comp + i.viewsReales, vimpr: t.vimpr + i.vimpr }), { inv: 0, impr: 0, reach: 0, clics: 0, comp: 0, vimpr: 0 });
    return {
      items: all, digital, offline,
      total: totalize(all), totalDigital: totalize(digital), totalOffline: totalize(offline),
      bestCtr: maxPos(digital.map((i) => i.ctr)),
      bestVtr: maxPos(digital.map((i) => i.vtr)),
      bestCpmEf: minPos(digital.map((i) => i.cpmEf)),
    };
  }, [byMedio, vtrByMedio, autoVolByMedio]);

  // Inversión del Overview, derivada de medioModel (OMD + ejecución real) para que
  // cuadre con la tabla maestra de Por Medio.
  const totalInv = medioModel.total.inv;
  // Digital (ON) + buckets OFFLINE dinámicos (TV Cable / TV / Radio / DOOH / OOH — los que
  // haya). Todo sale de medioModel → la suma Digital + offline = totalInv (mismo total en
  // todas las vistas).
  const { invDigital, offlineBuckets } = useMemo(() => {
    let d = 0;
    const g = new Map<string, number>();
    for (const m of medioModel.items) {
      const k = tipoMedio(m.medio);
      if (k === "Digital") d += m.inversion;
      else g.set(k, (g.get(k) ?? 0) + m.inversion);
    }
    return { invDigital: d, offlineBuckets: [...g.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value) };
  }, [medioModel]);


  // Insights: solo si hay una sola categoría seleccionada
  const insight = selCats.length === 1 ? PAUTA_INSIGHTS[selCats[0]!] : null;

  const donutData = medioModel.items.map((m) => ({ name: m.medio, value: m.inversion, color: MEDIO_COLORS[m.medio] ?? "#94a3b8" }));
  // Donut por categoría: MISMA fuente que la tabla "Detalle por categoría" (catModel) para
  // que sumen igual (todos los medios, digital + offline + API).
  const catDonutData = catModel.items
    .map((i) => ({ name: i.nombre, value: i.inversion, color: CATEGORIA_COLORS[i.nombre] ?? "#94a3b8" }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);
  const mixData = [
    { name: "Digital", value: invDigital, color: "#2b4dff" },
    ...offlineBuckets.map((b) => ({ name: b.name, value: b.value, color: OFFLINE_COLORS[b.name] ?? "#94a3b8" })),
  ].filter((d) => d.value > 0);
  // Todo desde los datos AUTOMÁTICOS (Meta + DV360) vía medioModel.
  const autoTot = medioModel.items.reduce(
    (a, i) => ({ impr: a.impr + i.impresiones, reach: a.reach + i.alcance, clics: a.clics + i.clics, views: a.views + i.viewsReales }),
    { impr: 0, reach: 0, clics: 0, views: 0 },
  );
  const reachData = medioModel.items.filter((i) => i.alcance > 0).map((i) => ({ name: i.medio, value: i.alcance })).sort((a, b) => b.value - a.value);
  const clicksData = medioModel.items.filter((i) => i.clics > 0).map((i) => ({ name: i.medio, value: i.clics })).sort((a, b) => b.value - a.value);
  // Impacto EFECTIVO por medio: views completos reales (cuartil 100%), desde DV360+Meta.
  const viewsRealData = medioModel.items.filter((i) => i.viewsReales > 0).map((i) => ({ name: i.medio, value: i.viewsReales })).sort((a, b) => b.value - a.value);

  // Embudo 100% automático (Meta+DV360): de impresiones a la visibilidad REAL del video
  // (cuartiles), no el número inflado de "video views".
  const funnelStages = [
    { label: "Impresiones", value: autoTot.impr, w: 100, bg: "#0a1849", real: false },
    { label: "Alcance (usuarios únicos)", value: autoTot.reach, w: 88, bg: "#142b6f", real: false },
    { label: "Video Views (reproducciones)", value: videoQuality.plays, w: 76, bg: "#1e3a8a", real: false },
    { label: "Vieron 25% del video", value: videoQuality.v25, w: 66, bg: "#15803d", real: true },
    { label: "Vieron 50% del video", value: videoQuality.v50, w: 56, bg: "#15803d", real: true },
    { label: "Vieron 100% (completo)", value: videoQuality.v100, w: 46, bg: "#15803d", real: true },
    { label: "Clicks", value: autoTot.clics, w: 36, bg: "#2b4dff", real: false },
  ];

  const totalHint =
    selMeses.length === 0
      ? "Todos los meses"
      : selMeses.length === 1
        ? selMeses[0]!
        : `${selMeses.length} meses`;

  // Filtros (Mes/Medio/Categoría/Rol/Plataforma). NO afectan el bloque de metas
  // (año completo) — solo los indicadores analíticos de abajo → se muestran debajo
  // del configurador de metas (Impacto Campaña) y arriba de Eficiencia Medios.
  const filtros = (
    <div className="rounded-xl border bg-card p-3">
      <div className="flex flex-wrap gap-3">
        <MultiDropdown
          label="Mes"
          placeholder="Todos"
          selected={selMeses}
          options={meses.map((m) => ({ value: m, label: m }))}
          onChange={setSelMeses}
        />
        <MultiDropdown
          label="Medio"
          placeholder="Todos"
          selected={selMedios}
          options={opMedios.map((m) => ({ value: m, label: m }))}
          onChange={setSelMedios}
        />
        <MultiDropdown
          label="Categoría"
          placeholder="Todas"
          selected={selCats}
          options={opCats.map((c) => ({ value: c, label: c }))}
          onChange={setSelCats}
        />
        <MultiDropdown
          label="Rol"
          placeholder="Todos"
          selected={selRoles}
          options={opRoles.map((r) => ({ value: r, label: r }))}
          onChange={setSelRoles}
        />
        <MultiDropdown
          label="Plataforma"
          placeholder="Todas"
          selected={selPlats}
          options={opPlats.map((p) => ({ value: p, label: p }))}
          onChange={setSelPlats}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Plan de Medios</h2>
          <p className="text-sm text-muted-foreground">
            Resultados ejecutados (Digital ON + TV + OOH) · Fuente: OMD
          </p>
          {freshness && (
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              <LastUpdated date={freshness.dv360} prefix="DV360 al" />
              <LastUpdated date={freshness.meta} prefix="Meta al" />
              <LastUpdated date={freshness.omd} prefix="Plan/OMD al" />
              {freshness.gads && <LastUpdated date={freshness.gads} prefix="Google Ads al" />}
            </div>
          )}
        </div>
        {headerExtra}
      </header>
      <HowToRead slug="performance" />

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              tab === t ? "border-amber-500 text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t}
          </button>
        ))}
        {TAB_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="border-b-2 border-transparent px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            {l.label}
          </Link>
        ))}
        {monedaSlot && <div className="ml-auto shrink-0 self-center py-1">{monedaSlot}</div>}
      </div>

      {/* ===== IMPACTO CAMPAÑA ===== */}
      {tab === "Impacto Campaña" && (
        <div>
          {/* Selector de categoría: recalcula cards + gráficos para la categoría elegida. */}
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Categoría</span>
            <div className="flex rounded-lg border p-0.5 text-sm font-medium">
              {IMPACTO_CATS.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setCatImp(c.key)}
                  className={`rounded-md px-3 py-1 transition-colors ${catImp === c.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            {catImp !== "General" && (
              <span className="text-[11px] text-muted-foreground">metas de volumen × {CAT_META_MIX[catImp]}% (mix) · tasas (Frecuencia/VTR) sin cambio</span>
            )}
          </div>
          {/* ===== 0. KPIs ESTRATÉGICOS · metas del plan (año completo, sin filtros) ===== */}
          <SectionTitle>
            Impacto de campaña · metas del plan
            {catImp !== "General" && <span className="ml-1 font-normal normal-case text-primary">· {IMPACTO_CATS.find((c) => c.key === catImp)?.label}</span>}
            {refMesImp && <span className="ml-1 font-normal normal-case text-muted-foreground/70">(mes ref: {refMesImp} 2026)</span>}
          </SectionTitle>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {impactoCards.map((c) => (
              <MetaKpiCard
                key={c.key}
                learnKey={c.key}
                title={c.title}
                medida={c.medida}
                headlineActual={c.headlineActual}
                headlineLabel={refMesImp}
                unidad={c.unidad}
                direccion={c.md.direccion}
                umbralVerde={c.md.umbralVerde}
                umbralAmarillo={c.md.umbralAmarillo}
                curso={c.curso}
                rows={[
                  { label: `Mes ${refMesImp}`, actual: c.headlineActual, meta: c.metaRef },
                  { label: "Acum. YTD", actual: c.realYtd, meta: c.metaYtd },
                ]}
              />
            ))}
          </section>

          <SectionTitle>Evolución mensual · real vs meta</SectionTitle>
          <p className="mb-3 text-[10px] text-muted-foreground">
            Año completo 2026 (no responde a los filtros). Real en azul, meta en celeste.
            El mes en curso muestra lo ejecutado hasta hoy (parcial); las cards comparan el último mes cerrado. Cargá las metas en el configurador de abajo.
          </p>
          {/* Un gráfico por renglón (pedido del user, 20-nov-2026: más anchos, menos apretados). */}
          <section className="grid gap-4">
            {impactoCards.map((c) =>
              c.key === "Inversión" ? (
                // La Inversión alterna real-vs-meta ↔ Evolución ON/OFF (ejecutada) con un botón.
                <InversionToggleChart key={c.key} metaData={c.chartData} onOffData={inversionEjecutada} />
              ) : (
                <div key={c.key} className="rounded-lg border bg-background p-4">
                  <h4 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">{c.title} &mdash; real vs meta</h4>
                  <MetaEvolChart data={c.chartData} mode={c.mode} unidad={c.unidad as MetaEvolUnidad} color={c.color} realName={c.title} metaName={`Meta ${c.title.toLowerCase()}`} />
                </div>
              ),
            )}
          </section>

          <div className="mt-4">
            <MetaPanel
              plan="Pauta Mkt"
              anio={2026}
              categoria={catImp !== "General" ? catImp : undefined}
              mes={refIdxImp >= 0 ? refIdxImp + 1 : undefined}
              titulo={catImp !== "General" ? `Configuración de metas de Pauta Mkt · ${IMPACTO_CATS.find((c) => c.key === catImp)?.label}` : "Configuración de metas de Pauta Mkt"}
              subtitulo={catImp !== "General" ? `Estás cargando la meta propia de esta categoría. Mientras no la cargues, se usa la meta General × ${CAT_META_MIX[catImp]}% (mix) para Inversión, Alcance, Impresiones y Clicks, y la General para Frecuencia y VTR.` : `Cargá la meta mensual de cada KPI de impacto. El semáforo compara el real de ${refMesImp || "el último mes cerrado"} vs la meta del mes. El gráfico se actualiza al guardar.`}
              kpis={impactoCards.map((c) => ({ nombre: c.key, unidad: c.unidad === "" ? "u" : c.unidad, actual: c.headlineActual }))}
            />
          </div>

          {/* Filtros — de acá para abajo los indicadores responden a la selección. */}
          <div className="mt-4">{filtros}</div>

          {/* ===== 1. GENERAL · Distribución de inversión ===== */}
          <SectionTitle>Inversión del período</SectionTitle>
          <section className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            <KpiCard title="Inversión total" value={fmtARS(totalInv)} hint={totalHint} />
            <KpiCard title="Digital (ON)" value={fmtARS(invDigital)} hint={totalInv > 0 ? `${((invDigital / totalInv) * 100).toFixed(1)}% del total` : ""} />
            {offlineBuckets.map((b) => (
              <KpiCard key={b.name} title={b.name} value={fmtARS(b.value)} hint={totalInv > 0 ? `${((b.value / totalInv) * 100).toFixed(1)}% del total` : ""} />
            ))}
          </section>

          <SectionTitle>Distribución de inversión</SectionTitle>
          {/* Mix angosto con leyenda abajo; los otros dos más anchos para que se lean sus leyendas (20-nov-2026). */}
          <div className="grid gap-4 lg:grid-cols-[1fr_1.7fr_1.7fr]">
            <div className="rounded-xl border bg-card p-4">
              <h3 className="mb-2 text-sm font-bold">Mix ON / OFF</h3>
              <InvestmentDonut data={mixData} apilado />
            </div>
            <div className="rounded-xl border bg-card p-4">
              <h3 className="mb-2 text-sm font-bold">Inversión ejecutada por medio</h3>
              <InvestmentDonut data={donutData} />
            </div>
            <div className="rounded-xl border bg-card p-4">
              <h3 className="mb-2 text-sm font-bold">Inversión por categoría</h3>
              <InvestmentDonut data={catDonutData} />
            </div>
          </div>

          {/* ===== 2. DESEMPEÑO · volumen + impacto real ===== */}
          <SectionTitle>
            Desempeño · {refLabel}
            {prevMes && <span className="ml-1 font-normal normal-case text-muted-foreground/70">(vs {prevMes})</span>}
          </SectionTitle>
          {monthTotals.ref && (
            <section className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <MoMStat label="Alcance" value={fmtNum(monthTotals.ref.alc)} delta={monthTotals.prev ? pctDelta(monthTotals.ref.alc, monthTotals.prev.alc) : null} dir="up-good" />
              <MoMStat label="Impresiones" value={fmtNum(monthTotals.ref.impr)} delta={monthTotals.prev ? pctDelta(monthTotals.ref.impr, monthTotals.prev.impr) : null} dir="up-good" />
              <MoMStat label="Frecuencia" value={monthTotals.ref.frec.toFixed(1)} delta={monthTotals.prev ? pctDelta(monthTotals.ref.frec, monthTotals.prev.frec) : null} dir="neutral" sub="impr / alcance" />
              <MoMStat label="Clicks" value={fmtNum(monthTotals.ref.clic)} delta={monthTotals.prev ? pctDelta(monthTotals.ref.clic, monthTotals.prev.clic) : null} dir="up-good" />
              <MoMStat label="Video Views" value={fmtNum(monthTotals.ref.view)} delta={monthTotals.prev ? pctDelta(monthTotals.ref.view, monthTotals.prev.view) : null} dir="up-good" />
            </section>
          )}

          {/* Impacto real (transversal): visibilidad efectiva del video */}
          {videoQuality.hasData && (
            <>
              <p className="mb-2 mt-4 text-xs font-medium text-muted-foreground">Impacto real · ¿se vio el mensaje? (video DV360 + Meta)</p>
              <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">Vieron ≥50% del video</div>
                  <div className={`mt-0.5 text-lg font-bold tabular-nums ${videoQuality.pct50 >= 50 ? "text-emerald-600" : videoQuality.pct50 >= 30 ? "text-amber-600" : "text-rose-600"}`}>{videoQuality.pct50.toFixed(1)}%</div>
                  <div className="text-[10px] text-muted-foreground/70">visibilidad real efectiva</div>
                </div>
                <div className="rounded-xl border bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">VTR real (vieron 100%)</div>
                  <div className={`mt-0.5 text-lg font-bold tabular-nums ${videoQuality.pct100 >= 30 ? "text-emerald-600" : videoQuality.pct100 >= 15 ? "text-amber-600" : "text-rose-600"}`}>{videoQuality.pct100.toFixed(1)}%</div>
                  <div className="text-[10px] text-muted-foreground/70">completaron el mensaje</div>
                </div>
                <div className="rounded-xl border bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">CPCV (costo/view completo)</div>
                  <div className="mt-0.5 text-lg font-bold tabular-nums">{videoQuality.cpcv > 0 ? dvMoney(videoQuality.cpcv) : "—"}</div>
                  <div className="text-[10px] text-muted-foreground/70">{videoQuality.cpcv > 0 ? "costo real por mensaje visto" : "requiere el TC REAL de finanzas"}</div>
                </div>
                <div className="rounded-xl border bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">Impresiones desperdiciadas</div>
                  <div className="mt-0.5 text-lg font-bold tabular-nums text-rose-600">{(100 - videoQuality.pct50).toFixed(0)}%</div>
                  <div className="text-[10px] text-muted-foreground/70">{fmtNum(videoQuality.imprVideo - videoQuality.v50)} no llegaron al 50%</div>
                </div>
              </section>
              <p className="mt-1.5 text-[10px] text-muted-foreground/70">El detalle por medio/canal y el embudo de atención están en <strong>Por Medio</strong>.</p>
            </>
          )}

          <SectionTitle>Embudo de conversión del período</SectionTitle>
          <div className="rounded-xl border bg-card p-6">
            <div className="flex flex-col items-center gap-1.5">
              {funnelStages.map((s, i) => {
                const p = perdidaEtapa(funnelStages.map((f) => f.value), i);
                return (
                  <div key={s.label} className="flex items-center justify-between rounded-lg px-6 py-3.5 text-white" style={{ width: `${s.w}%`, backgroundColor: s.bg }}>
                    <span className="text-[11px] font-medium uppercase tracking-wide opacity-90">{s.label}{s.real && <span className="ml-1.5 rounded bg-white/20 px-1 py-0.5 text-[8px]">EFECTIVO</span>}</span>
                    <span className="flex items-center gap-3">
                      {p && <span title={`Se pierde el ${(p.pct * 100).toFixed(1)}% respecto de ${funnelStages[p.ref]!.label.toLowerCase()}`} className="whitespace-nowrap rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium tabular-nums">▼ {(p.pct * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%</span>}
                      <span className="text-xl font-bold">{fmtNum(s.value)}</span>
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
              Los <strong>Video Views (general)</strong> cuentan reproducciones superficiales; el hito{" "}
              <span className="font-semibold text-green-700">Views completos reales (100%)</span> es el que el consumidor realmente vio
              hasta el final (cuartil 100% de DV360 + Meta). La caída entre ambos es video que se pagó pero no se vio.{" "}
              <strong>▼ %</strong> = lo que se pierde respecto de la etapa anterior (las reproducciones se comparan con las impresiones, porque son vistas y no personas).
            </p>
          </div>

          <SectionTitle>Aporte de cada medio al funnel</SectionTitle>
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-xl border bg-card p-4">
              <h3 className="text-sm font-bold">Alcance por medio <span className="text-[10px] font-normal text-muted-foreground">(general)</span></h3>
              <p className="mb-2 text-[10px] text-muted-foreground">Usuarios únicos — incluye solapamiento entre medios.</p>
              <HBarChart data={reachData} color="#94a3b8" />
            </div>
            <div className="rounded-xl border bg-card p-4">
              <h3 className="text-sm font-bold">Impacto efectivo — <span className="text-green-700">views completos</span> por medio</h3>
              <p className="mb-2 text-[10px] text-muted-foreground">Videos vistos al 100% (cuartil real, DV360+Meta). Acá Meta/TikTok se ven chicos: muchas impresiones, pocos lo vieron entero.</p>
              {viewsRealData.length > 0 ? <HBarChart data={viewsRealData} color="#15803d" /> : <p className="text-xs text-muted-foreground">Sin datos de completion en la selección.</p>}
            </div>
            <div className="rounded-xl border bg-card p-4">
              <h3 className="mb-2 text-sm font-bold">Clicks por medio <span className="text-[10px] font-normal text-muted-foreground">(acción real)</span></h3>
              <HBarChart data={clicksData} color="#c9a227" />
            </div>
          </div>


          {insight && (
            <>
              <SectionTitle>Highlights de ejecución · {selCats[0]}</SectionTitle>
              <p className="mb-3 text-sm leading-relaxed text-foreground/90">{insight.conclusion}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {insight.positivos.map((p, i) => (
                  <Insight key={`p${i}`} type="good" title="✓ Positivo" text={p} />
                ))}
                {insight.alertas.map((a, i) => (
                  <Insight key={`a${i}`} type="warn" title="⚠ Alerta" text={a} />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* ===== POR MEDIO · arranca con el marco transversal de Calidad/Impacto ===== */}
      {tab === "Eficiencia Medios" && (
        <div>
          {pautaDiaria && (
            <>
              <SectionTitle>Inversión diaria · medios con API · detección de gasto fuera de lo normal</SectionTitle>
              <InversionDiariaSection d={pautaDiaria} />
            </>
          )}
          <div className="mb-4">{filtros}</div>
          <SectionTitle>Tabla maestra · medios digitales · general + efectivo</SectionTitle>
          <p className="mb-3 text-[10px] text-muted-foreground">
            <strong>Fuente: procesos automáticos de DV360 + Meta API + Google Ads (OMD, vía GA4)</strong> (responde a los filtros de arriba).
            Incluye <strong>Google Demand Gen</strong> y <strong>Google Search</strong> de OMD (Google Ads sin reach/VTR → esas columnas van en “—”).
            Volumen + impacto real, todo junto:{" "}
            <strong>Impresiones ↔ VTR</strong> (% que completó el video) · <strong>CPM ↔ CPM efectivo</strong> (costo por view completo).
            El semáforo vive solo en lo efectivo (CPM efectivo, CTR, VTR vs el mejor medio). Un CPM barato con VTR bajo no es barato de verdad.
          </p>
          <div className="mb-3 overflow-x-auto rounded-lg border bg-card">
            <table className="w-full table-fixed text-xs">
              <ColGroup10 />
              <thead className="border-b">
                <tr className="text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2">Medio</th>
                  <th className="px-3 py-2 text-right">Inversión</th>
                  <th className="px-3 py-2 text-right font-normal">Impres. <span className="normal-case opacity-60">(gral)</span></th>
                  <th className="px-3 py-2 text-right">Alcance</th>
                  <th className="px-3 py-2 text-right">Frec.</th>
                  <th className="px-3 py-2 text-right">VTR real</th>
                  <th className="px-3 py-2 text-right font-normal">CPM <span className="normal-case opacity-60">(gral)</span></th>
                  <th className="px-3 py-2 text-right">CPM efectivo</th>
                  <th className="px-3 py-2 text-right">CPC</th>
                  <th className="px-3 py-2 text-right">CTR</th>
                </tr>
              </thead>
              <tbody>
                {medioModel.digital.map((p) => {
                  const cpc = p.clics > 0 ? p.inversion / p.clics : 0;
                  const frec = p.alcance > 0 ? p.impresiones / p.alcance : 0;
                  return (
                  <tr key={p.medio} className="border-b last:border-0">
                    <td className="px-3 py-2 font-medium">
                      <span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ backgroundColor: MEDIO_COLORS[p.medio] ?? "#94a3b8" }} />
                      {p.medio}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtARS(p.inversion)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{fmtNum(p.impresiones)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{p.alcance > 0 ? fmtNum(p.alcance) : "—"}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{frec > 0 ? frec.toFixed(1) : "—"}</td>
                    <td className={`px-3 py-2 text-right font-semibold tabular-nums ${p.isDigital && p.vtr > 0 ? bicColor(p.vtr, medioModel.bestVtr, "higher") : "text-muted-foreground"}`}>{p.vtr > 0 ? `${p.vtr.toFixed(0)}%` : "—"}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{p.cpm > 0 ? fmtARS(p.cpm) : "—"}</td>
                    <td className={`px-3 py-2 text-right font-semibold tabular-nums ${p.isDigital && p.cpmEf > 0 ? bicColor(p.cpmEf, medioModel.bestCpmEf, "lower") : "text-muted-foreground"}`}>{p.cpmEf > 0 ? fmtARS(p.cpmEf) : "—"}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{cpc > 0 ? fmtARS(cpc) : "—"}</td>
                    <td className={`px-3 py-2 text-right font-semibold tabular-nums ${p.isDigital && p.ctr > 0 ? bicColor(p.ctr, medioModel.bestCtr, "higher") : "text-muted-foreground"}`}>{p.ctr > 0 ? `${p.ctr.toFixed(2)}%` : "—"}</td>
                  </tr>
                  );
                })}
                {(() => {
                  const t = medioModel.totalDigital;
                  const cpm = t.impr > 0 ? (t.inv / t.impr) * 1000 : 0;
                  const ctr = t.impr > 0 ? (t.clics / t.impr) * 100 : 0;
                  const cpc = t.clics > 0 ? t.inv / t.clics : 0;
                  const frec = t.reach > 0 ? t.impr / t.reach : 0;
                  const vtr = t.vimpr > 0 ? (t.comp / t.vimpr) * 100 : 0;
                  const cpmEf = t.comp > 0 ? (t.inv / t.comp) * 1000 : 0;
                  return (
                    <tr className="border-t-2 bg-muted/40 font-semibold">
                      <td className="px-3 py-2">Total</td>
                      <td className="px-3 py-2 text-right tabular-nums">{fmtARS(t.inv)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{fmtNum(t.impr)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{t.reach > 0 ? fmtNum(t.reach) : "—"}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{frec > 0 ? frec.toFixed(1) : "—"}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{vtr > 0 ? `${vtr.toFixed(0)}%` : "—"}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{cpm > 0 ? fmtARS(cpm) : "—"}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{cpmEf > 0 ? fmtARS(cpmEf) : "—"}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{cpc > 0 ? fmtARS(cpc) : "—"}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{ctr.toFixed(2)}%</td>
                    </tr>
                  );
                })()}
              </tbody>
            </table>
          </div>

          {medioModel.offline.length > 0 && (
            <>
              <SectionTitle>Medios offline · TV / Radio / TV Cable / DOOH / OOH</SectionTitle>
              <p className="mb-3 text-[10px] text-muted-foreground">
                Fuente: <strong>OMD</strong> (no tienen medición de visibilidad de video como el digital). Se evalúan por inversión,
                impresiones y alcance.
              </p>
              {/* Ancho 64% del contenedor = las primeras 6 columnas de la tabla digital
                  (Medio 19% + 5×9%). Con table-fixed + este colgroup, Inversión /
                  Impresiones / Alcance / Frec. quedan alineadas con las de arriba. */}
              <div className="mb-3 overflow-x-auto rounded-lg border bg-card" style={{ width: "64%", minWidth: "560px" }}>
                <table className="w-full table-fixed text-xs">
                  <colgroup>
                    <col style={{ width: "29.7%" }} />
                    <col style={{ width: "14.06%" }} />
                    <col style={{ width: "14.06%" }} />
                    <col style={{ width: "14.06%" }} />
                    <col style={{ width: "14.06%" }} />
                    <col style={{ width: "14.06%" }} />
                  </colgroup>
                  <thead className="border-b">
                    <tr className="text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                      <th className="px-3 py-2">Medio</th>
                      <th className="px-3 py-2 text-right">Inversión</th>
                      <th className="px-3 py-2 text-right">Impresiones</th>
                      <th className="px-3 py-2 text-right">Alcance</th>
                      <th className="px-3 py-2 text-right">Frec.</th>
                      <th className="px-3 py-2 text-right">CPM</th>
                    </tr>
                  </thead>
                  <tbody>
                    {medioModel.offline.map((p) => {
                      const frec = p.alcance > 0 ? p.impresiones / p.alcance : 0;
                      return (
                        <tr key={p.medio} className="border-b last:border-0">
                          <td className="px-3 py-2 font-medium">
                            <span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ backgroundColor: MEDIO_COLORS[p.medio] ?? "#94a3b8" }} />
                            {p.medio}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">{fmtARS(p.inversion)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{fmtNum(p.impresiones)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{p.alcance > 0 ? fmtNum(p.alcance) : "—"}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{frec > 0 ? frec.toFixed(1) : "—"}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{p.cpm > 0 ? fmtARS(p.cpm) : "—"}</td>
                        </tr>
                      );
                    })}
                    {(() => {
                      const t = medioModel.totalOffline;
                      const cpm = t.impr > 0 ? (t.inv / t.impr) * 1000 : 0;
                      const frec = t.reach > 0 ? t.impr / t.reach : 0;
                      return (
                        <tr className="border-t-2 bg-muted/40 font-semibold">
                          <td className="px-3 py-2">Total</td>
                          <td className="px-3 py-2 text-right tabular-nums">{fmtARS(t.inv)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{fmtNum(t.impr)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{t.reach > 0 ? fmtNum(t.reach) : "—"}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{frec > 0 ? frec.toFixed(1) : "—"}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{cpm > 0 ? fmtARS(cpm) : "—"}</td>
                        </tr>
                      );
                    })()}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <SectionTitle>Detalle por categoría y rol</SectionTitle>
          {catModel.items.length === 0 ? (
            <p className="mb-3 text-[10px] text-muted-foreground">Sin datos automáticos (DV360 + Meta) en la selección.</p>
          ) : (
            <>
              <div className="space-y-3">
                <DimTable titulo="Por categoría" col1="Categoría" model={catModel} money={dvMoney} />
                <DimTable titulo="Por rol de comunicación" col1="Rol" model={rolModel} money={dvMoney} />
              </div>
              {marcaAct && <div className="mt-3"><MarcaActivacionSection s={marcaAct} money={dvMoney} /></div>}
              <p className="mb-3 mt-1 text-[10px] text-muted-foreground/70">
                Misma estructura que la tabla maestra (general + efectivo). Fuente: DV360 + Meta automáticos. Categoría/rol se derivan del
                Line Item (DV360) y del tipo de compra (Meta/TikTok). Alcance es aproximado (solapamiento + reach por canal no disponible por
                categoría en DV360).
              </p>
            </>
          )}

          <SectionTitle>Calidad de video — ¿el consumidor realmente vio el mensaje?</SectionTitle>
          <p className="mb-3 text-[11px] leading-relaxed text-muted-foreground">
            Las impresiones no dicen si el video <strong>se vio</strong>. Acá medimos <strong>visibilidad real</strong> con los cuartiles
            (25/50/75/100%) de DV360 + Meta: cuánto de lo que pautamos se convirtió en atención efectiva, y el <strong>costo real</strong>{" "}
            por view completo (CPCV) — no el CPM sobre impresiones infladas.
          </p>

          {!videoQuality.hasData ? (
            <p className="text-xs text-muted-foreground">
              Sin cuartiles de video en la selección. Se completa con la sincronización de Meta (cuartiles) y el reporte de DV360.
            </p>
          ) : (
            <>
              {/* Scorecard de calidad */}
              <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-xl border bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">Impresiones de video</div>
                  <div className="mt-0.5 text-lg font-bold tabular-nums">{fmtNum(videoQuality.imprVideo)}</div>
                  <div className="text-[10px] text-muted-foreground/70">{videoQuality.pctVideoMix.toFixed(0)}% del total con formato conocido</div>
                </div>
                <div className="rounded-xl border bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">Vieron ≥50% del video</div>
                  <div className={`mt-0.5 text-lg font-bold tabular-nums ${videoQuality.pct50 >= 50 ? "text-emerald-600" : videoQuality.pct50 >= 30 ? "text-amber-600" : "text-rose-600"}`}>{videoQuality.pct50.toFixed(1)}%</div>
                  <div className="text-[10px] text-muted-foreground/70">visibilidad real efectiva</div>
                </div>
                <div className="rounded-xl border bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">VTR real (vieron 100%)</div>
                  <div className={`mt-0.5 text-lg font-bold tabular-nums ${videoQuality.pct100 >= 30 ? "text-emerald-600" : videoQuality.pct100 >= 15 ? "text-amber-600" : "text-rose-600"}`}>{videoQuality.pct100.toFixed(1)}%</div>
                  <div className="text-[10px] text-muted-foreground/70">completaron el mensaje</div>
                </div>
                <div className="rounded-xl border bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">CPCV (costo/view completo)</div>
                  <div className="mt-0.5 text-lg font-bold tabular-nums">{videoQuality.cpcv > 0 ? dvMoney(videoQuality.cpcv) : "—"}</div>
                  <div className="text-[10px] text-muted-foreground/70">{videoQuality.cpcv > 0 ? "costo real por mensaje visto" : "requiere el TC REAL de finanzas (DV360 en ARS)"}</div>
                </div>
                <div className="rounded-xl border bg-card p-3">
                  <div className="text-[11px] text-muted-foreground">Impresiones desperdiciadas</div>
                  <div className="mt-0.5 text-lg font-bold tabular-nums text-rose-600">{(100 - videoQuality.pct50).toFixed(0)}%</div>
                  <div className="text-[10px] text-muted-foreground/70">{fmtNum(videoQuality.imprVideo - videoQuality.v50)} no llegaron al 50%</div>
                </div>
              </section>

              {/* Embudo de atención SEPARADO por fuente (no mezclar lo comparable) */}
              <SectionTitle>Embudo de atención · separado por fuente</SectionTitle>
              <p className="mb-2 text-[10px] text-muted-foreground">
                Cada fuente por separado para poder diagnosticarla: <strong>YouTube TrueView es skippable</strong> y no es comparable con
                video no-skippable (programmatic/Meta). El % es la retención sobre las impresiones de video de esa fuente; el salto de
                impresiones a <strong>vieron 25%</strong> es la caída de atención inicial (ahí se desperdicia la inversión).
              </p>
              <div className="mb-2 flex gap-1">
                {[{ k: false, label: "General · por fuente" }, { k: true, label: "Desglosado por formato" }].map((o) => (
                  <button
                    key={String(o.k)}
                    type="button"
                    onClick={() => setEmbudoFmt(o.k)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${embudoFmt === o.k ? "border-foreground bg-foreground text-background" : "border-border bg-card text-muted-foreground hover:bg-muted"}`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                {(embudoFmt ? videoSourcesByFormat : videoSources).map((src) => {
                  const noQ = src.v25 + src.v50 + src.v75 === 0; // sin cuartiles (ej. TikTok: hueco del sync)
                  const stages: Array<[string, number]> = [
                    ["Impresiones", src.impr], ["Vieron 25%", src.v25], ["Vieron 50%", src.v50], ["Vieron 75%", src.v75], ["Vieron 100%", src.v100],
                  ];
                  const vtr = src.impr > 0 ? (src.v100 / src.impr) * 100 : 0;
                  const cpcv = src.spend > 0 && src.v100 > 0 ? (src.spend / src.v100) * 1000 : 0;
                  return (
                    <div key={src.name} className="rounded-xl border bg-card p-4">
                      <div className="mb-2 flex items-baseline justify-between">
                        <span className="text-xs font-bold">{src.name}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {noQ ? <span className="font-semibold text-muted-foreground">s/d cuartiles</span> : <>VTR <span className={`font-semibold ${vtr >= 30 ? "text-emerald-600" : vtr >= 15 ? "text-amber-600" : "text-rose-600"}`}>{vtr.toFixed(0)}%</span>{cpcv > 0 && <> · CPCV {dvMoney(cpcv)}</>}</>}
                        </span>
                      </div>
                      {noQ && <p className="mb-1 text-[9px] text-amber-600">Sin datos de cuartiles en el feed automático (revisar sync de la fuente). Solo impresiones.</p>}
                      <div className="space-y-1">
                        {stages.map(([label, n], i) => {
                          const pct = src.impr > 0 ? (n / src.impr) * 100 : 0;
                          return (
                            <div key={label} className="flex items-center gap-2">
                              <div className="w-24 shrink-0 text-[10px] text-foreground/70">{label}</div>
                              <div className="relative h-5 flex-1 overflow-hidden rounded bg-muted">
                                <div className="flex h-full items-center rounded px-1.5 text-[9px] font-semibold text-white" style={{ width: `${Math.max(pct, 8)}%`, backgroundColor: i === 0 ? "#0a1849" : i === 4 ? "#2b4dff" : "#1e3a8a" }}>{fmtNum(n)}</div>
                              </div>
                              <div className="w-9 shrink-0 text-right text-[10px] font-semibold tabular-nums">{pct.toFixed(0)}%</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mb-3 mt-2 text-[10px] text-muted-foreground/70">
                YouTube TrueView es <strong>skippable</strong>: su completion no es comparable con video no-skippable (programmatic/Meta).
                Viewability real (impresiones MRC ≥50% en pantalla) no está en el reporte actual; usamos completion de video como proxy de
                visibilidad efectiva.
              </p>
            </>
          )}
        </div>
      )}

      {/* ===== POR MEDIO ===== */}
      {tab === "Eficiencia Medios" && (
        <div>
              {dv360Channels.length > 0 && (
                <>
                  <SectionTitle>DV360 · Resumen por canal</SectionTitle>
                  <p className="mb-3 text-[10px] text-muted-foreground">
                    Alcance y frecuencia <strong>a nivel canal</strong> (de <code>dv360_reach</code>) — no vienen por pieza, pero sí por
                    canal. Frecuencia = impresiones / alcance. VTR = completions de video / impresiones de video del canal.
                  </p>
                  <div className="mb-6 overflow-x-auto rounded-lg border bg-card">
                    <table className="w-full text-xs">
                      <thead className="border-b bg-muted/40">
                        <tr className="text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                          <th className="px-3 py-2">Canal</th>
                          <th className="px-3 py-2 text-right">Inversión</th>
                          <th className="px-3 py-2 text-right">Impresiones</th>
                          <th className="px-3 py-2 text-right">Alcance</th>
                          <th className="px-3 py-2 text-right">Frecuencia</th>
                          <th className="px-3 py-2 text-right">Clicks</th>
                          <th className="px-3 py-2 text-right">CTR</th>
                          <th className="px-3 py-2 text-right">CPM</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dv360Channels.map((c) => (
                          <tr key={c.canal} className="border-b last:border-0">
                            <td className="px-3 py-2 font-medium">{c.canal}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{dvMoney(c.revenueUsd)}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{Math.round(c.impresiones).toLocaleString("es-AR")}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{c.reach > 0 ? Math.round(c.reach).toLocaleString("es-AR") : "—"}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{c.frequency > 0 ? c.frequency.toFixed(2) : "—"}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{Math.round(c.clicks).toLocaleString("es-AR")}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{c.ctr.toFixed(2)}%</td>
                            <td className="px-3 py-2 text-right tabular-nums">{dvMoney(c.cpm)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
              {dv360Pieces.length > 0 && (
                <>
                  <SectionTitle>Piezas pautadas · Programmatic + Marketplace</SectionTitle>
                  <p className="mb-3 text-[10px] text-muted-foreground">
                    Top piezas por inversión. <strong>Números</strong> = reporte de DV360 que manda OMD (sin cambios);{" "}
                    <strong>miniaturas</strong> = API de DV360 (solo lectura, se actualizan 1 vez por día y se cruzan por el nombre
                    del creative). Si un creative no aparece en la API se muestra el <strong>formato del banner</strong> (tamaño) o un
                    indicador de video. <strong>El YouTube por nombre está en la tabla de line items del final</strong> (acá el reporte
                    de creatives lo colapsa a &quot;Unknown&quot;). Alcance/frecuencia por canal está en el resumen de arriba.
                  </p>
                  <PiezaGrid pieces={dv360PieceCards} money={dvMoney} />
                </>
              )}
          {metaHas("meta") && (
            <>
              <SectionTitle>Piezas pautadas · Meta (IG + FB)</SectionTitle>
              <p className="mb-3 text-[10px] text-muted-foreground">
                Ordenadas por inversión del mes. Filtra por mes, categoría y rol (Awareness/Consideración).
              </p>
              <MetaPaidGrid
                data={metaPaid.filter((r) => r.plataforma === "meta")}
                selMeses={selMeses}
                selCats={selCats}
                selRoles={selRoles}
              />
            </>
          )}

          {tiktokPieceCards.length > 0 && (
            <>
              <SectionTitle>Piezas pautadas · TikTok</SectionTitle>
              <p className="mb-3 text-[10px] text-muted-foreground">
                Ordenadas por inversión de los meses filtrados. <strong>Datos y portadas</strong> = API de TikTok Ads (app de BIP), se
                actualizan 1 vez por día. VTR = vistas completas ÷ reproducciones. Filtra por mes, categoría y rol.
              </p>
              <PiezaGrid pieces={tiktokPieceCards} money={(n) => `$${formatNumber(Math.round(n))}`} />
            </>
          )}

          {tiktokPieceCards.length === 0 && metaHas("tiktok") && (
            <>
              <SectionTitle>Piezas pautadas · TikTok</SectionTitle>
              <p className="mb-3 text-[10px] text-muted-foreground">
                Ordenadas por inversión del mes. Filtra por mes, categoría y rol (Awareness/Consideración).
              </p>
              <MetaPaidGrid
                data={metaPaid.filter((r) => r.plataforma === "tiktok")}
                selMeses={selMeses}
                selCats={selCats}
                selRoles={selRoles}
              />
            </>
          )}

          {metaHas("programmatic") && (
            <>
              <SectionTitle>Piezas pautadas · Programmatic</SectionTitle>
              <p className="mb-3 text-[10px] text-muted-foreground">
                Display + video CTV. Trae alcance y frecuencia. Ordenadas por inversión del mes.
              </p>
              <MetaPaidGrid
                data={metaPaid
                  .filter((r) => r.plataforma === "programmatic")
                  // Programmatic no trae imagen: la miniatura sale de la API de DV360 (cruce por nombre).
                  .map((r) => (r.image_url || !r.ad_name ? r : { ...r, image_url: dv360Thumbs[r.ad_name]?.url ?? null }))}
                selMeses={selMeses}
                selCats={selCats}
                selRoles={selRoles}
              />
            </>
          )}

          {metaHas("youtube") && (
            <>
              <SectionTitle>Piezas pautadas · YouTube</SectionTitle>
              <p className="mb-3 text-[10px] text-muted-foreground">
                TrueView (CPV), Bumper (CPM) y Demand Gen (CPC). El export de Looker no trae inversión por anuncio.
              </p>
              <MetaPaidGrid
                data={metaPaid.filter((r) => r.plataforma === "youtube")}
                selMeses={selMeses}
                selCats={selCats}
                selRoles={selRoles}
              />
            </>
          )}

          <SectionTitle>Piezas pautadas · Google Ads (nivel anuncio)</SectionTitle>
          <p className="mb-3 text-[10px] text-muted-foreground">
            Directo de la Google Ads API (Demand Gen / Search / Video): embudo de video (VTR por cuartiles) e interacciones por anuncio — la profundidad que GA4 no da.
          </p>
          <GoogleAdsCreativesGrid data={googleAdsCreatives} selMeses={selMeses} selCats={selCats} />

          {dv360LineItems.length > 0 && (
            <>
              <SectionTitle>DV360 · Line items (reporte de reach)</SectionTitle>
              <p className="mb-3 text-[10px] text-muted-foreground">
                Cada línea pautada <strong>por nombre</strong> (de <code>dv360_reach</code>) — es la única vista donde el
                <strong> YouTube aparece identificado</strong> (el reporte de creatives lo colapsa a &quot;Unknown&quot;). Incluye el
                line item de <strong>Marcelino</strong>. Trae alcance y frecuencia reales; no trae clicks ni thumbnail. Frecuencia =
                impresiones / alcance.
              </p>
              <div className="mb-6 overflow-x-auto rounded-lg border bg-card">
                <table className="w-full text-xs">
                  <thead className="border-b bg-muted/40">
                    <tr className="text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                      <th className="px-3 py-2">Line item</th>
                      <th className="px-3 py-2">Canal</th>
                      <th className="px-3 py-2">Categoría</th>
                      <th className="px-3 py-2 text-right">Inversión</th>
                      <th className="px-3 py-2 text-right">Impresiones</th>
                      <th className="px-3 py-2 text-right">Alcance</th>
                      <th className="px-3 py-2 text-right">Frecuencia</th>
                      <th className="px-3 py-2 text-right">CPM</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dv360LineItems.map((li) => (
                      <tr key={`${li.canal}-${li.lineItem}`} className="border-b last:border-0">
                        <td className="px-3 py-2 font-medium">{li.lineItem}</td>
                        <td className="px-3 py-2">{li.canal}</td>
                        <td className="px-3 py-2">
                          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium">{li.categoria}</span>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{dvMoney(li.revenueUsd)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{Math.round(li.impresiones).toLocaleString("es-AR")}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{li.reach > 0 ? Math.round(li.reach).toLocaleString("es-AR") : "—"}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{li.frequency > 0 ? li.frequency.toFixed(2) : "—"}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{dvMoney(li.cpm)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {dv360Pieces.length > 0 && (
            <>
              <SectionTitle>Detalle de piezas · Programmatic + Marketplace (tabla)</SectionTitle>
              <p className="mb-3 text-[10px] text-muted-foreground">
                Mismo dato que las tarjetas de arriba, en tabla ordenable por inversión. Semáforo en CTR/VTR vs la mejor pieza.
              </p>
              <div className="mb-3 max-h-[520px] overflow-auto rounded-lg border bg-card">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 z-10 border-b bg-card">
                    <tr className="text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                      <th className="px-3 py-2">Pieza</th>
                      <th className="px-3 py-2">Canal</th>
                      <th className="px-3 py-2">Categoría</th>
                      <th className="px-3 py-2">Rol</th>
                      <th className="px-3 py-2 text-right">Costo {monedaLbl}</th>
                      <th className="px-3 py-2 text-right">Impresiones</th>
                      <th className="px-3 py-2 text-right">Clicks</th>
                      <th className="px-3 py-2 text-right">CTR</th>
                      <th className="px-3 py-2 text-right">CPM</th>
                      <th className="px-3 py-2 text-right">VTR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dv360Pieces.map((p) => (
                      <tr key={`${p.canal}-${p.categoria}-${p.rol}-${p.creative}`} className="border-b last:border-0">
                        <td className="px-3 py-2 font-medium">{p.creative}</td>
                        <td className="px-3 py-2 text-muted-foreground">{p.canal}</td>
                        <td className="px-3 py-2 text-muted-foreground">{p.categoria}</td>
                        <td className="px-3 py-2 text-muted-foreground">{p.rol}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{dvMoney(p.revenueUsd)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{fmtNum(p.impresiones)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{fmtNum(p.clicks)}</td>
                        <td className={`px-3 py-2 text-right font-semibold tabular-nums ${bicColor(p.ctr, dvPieceBest.ctr, "higher")}`}>{p.ctr.toFixed(2)}%</td>
                        <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{dvMoney(p.cpm)}</td>
                        <td className={`px-3 py-2 text-right font-semibold tabular-nums ${p.vtr > 0 ? bicColor(p.vtr, dvPieceBest.vtr, "higher") : "text-muted-foreground"}`}>{p.vtr > 0 ? `${p.vtr.toFixed(0)}%` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* ===== ESCALAR / PROBAR / CORTAR (piezas de video, año en curso) ===== */}
      {tab === "Eficiencia Medios" && piezasEsc && (
        <div>
          <SectionTitle>Escalar, mantener o cortar · piezas de video</SectionTitle>
          <EscalarCortarSection porMedio={piezasEsc} anio={new Date().getFullYear()} />
        </div>
      )}

      {/* ===== FATIGA CREATIVA (serie mensual por pieza) ===== */}
      {tab === "Eficiencia Medios" && fatiga && (
        <div>
          <SectionTitle>Fatiga creativa · piezas que se desgastan</SectionTitle>
          <FatigaSection f={fatiga} />
        </div>
      )}

      {/* ===== EDAD × MEDIO (pauta_edad) ===== */}
      {tab === "Eficiencia Medios" && pautaEdad && (
        <div>
          <SectionTitle>Mejores formatos por edad · video e imagen</SectionTitle>
          <EdadMedioSection filas={pautaEdad.filas} meses={pautaEdad.meses} />
        </div>
      )}

      {/* ===== DIAGNÓSTICO E INTELIGENCIA (reemplazó a "Insights Pauta") ===== */}
      {tab === "Plan de Mejora" && <DashDiagnostico dash="performance" embedded />}
    </div>
  );
}
