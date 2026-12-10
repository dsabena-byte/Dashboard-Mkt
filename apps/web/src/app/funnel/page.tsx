import { CuatrisGrid } from "@/components/inversion/cuatris-grid";
import { getBgtData, hasVersion } from "@/lib/bgt-queries";
import { getFacturacionMensual, sumFacturacion } from "@/lib/facturacion-queries";
import { computeAnual, computeCuatris, MAX_DESVIO, MAX_INV_FACT, MESES_CAP } from "@/lib/bgt-dashboard";
import { InversionComparador } from "@/components/inversion/inversion-comparador";
import { DashTabBar } from "@/components/diagnostico/dash-tabs";
import { HowToRead } from "@/components/knowledge/how-to-read";
import { DataHealth } from "@/components/data-health";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const maxDuration = 60;

const YEAR = 2026;
const invFactLabel = MAX_INV_FACT.toString().replace(".", ","); // "1,3"

// El link "anyone with the link" de SharePoint que alimenta el BGT vence ~30 días
// (política de Mabe). Al renovarlo (nuevo secret SHAREPOINT_URL en Dashboard-BGT),
// actualizar esta fecha = día en que se generó el link nuevo. El dash muestra el
// vencimiento estimado (+30 días) al lado de la última sincronización.
const SHAREPOINT_LINK_RENOVADO = "2026-09-07";
const SHAREPOINT_LINK_DIAS = 30;

async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try { return await p; } catch { return fallback; }
}

function fmtUSD(n: number): string {
  const a = Math.abs(n), sign = n < 0 ? "-" : "";
  if (a >= 1e9) return `${sign}US$ ${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${sign}US$ ${(a / 1e6).toFixed(1)}M`;
  if (a >= 1e3) return `${sign}US$ ${(a / 1e3).toFixed(0)}K`;
  return `${sign}US$ ${Math.round(a)}`;
}
function StatusBadge({ kind, children }: { kind: "ok" | "bad" | "neutral"; children: React.ReactNode }) {
  const cls =
    kind === "ok" ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : kind === "bad" ? "bg-red-50 text-red-700 border-red-200"
    : "bg-muted text-muted-foreground border-transparent";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${cls}`}>
      {children}
    </span>
  );
}

// Semáforo (mismo sistema visual que MetaKpiCard).
type Sem = "verde" | "rojo" | "sin-meta";
const SEM_COLOR: Record<Sem, string> = { verde: "#16a34a", rojo: "#dc2626", "sin-meta": "#94a3b8" };
const SEM_BG: Record<Sem, string> = { verde: "rgba(22,163,74,.12)", rojo: "rgba(220,38,38,.12)", "sin-meta": "rgba(100,116,139,.10)" };

// Fila de comparación estilo MetaKpiCard: puntito + label + meta, chip a la derecha, barra abajo.
function CompRow({ label, metaTxt, sem, chip, barPct }: {
  label: string; metaTxt: string; sem: Sem; chip: React.ReactNode; barPct: number;
}) {
  const color = SEM_COLOR[sem];
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-1.5 whitespace-nowrap text-xs">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
          <span className="text-muted-foreground">{label}</span>
          <span className="text-muted-foreground/60">·</span>
          <span className="text-muted-foreground">meta</span>
          <span className="font-semibold tabular-nums">{metaTxt}</span>
        </div>
        <span className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums" style={{ color, background: SEM_BG[sem] }}>
          {chip}
        </span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(0, Math.min(barPct, 100))}%`, background: color }} />
      </div>
    </div>
  );
}

// Mes a mes del cuatrimestre: dónde estuvo el desvío (rojo = fuera de meta). Meses abiertos en gris.
const fmtCorto = (n: number) => (Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1e3)}K`);
function MesAMes({ c }: { c: ReturnType<typeof computeCuatris>[number] }) {
  const rojo = (malo: boolean, abierto: boolean) => (abierto ? "" : malo ? "font-semibold text-red-600" : "text-emerald-700");
  return (
    <table data-noexcel className="mt-3 w-full table-fixed border-t pt-2 text-[11px] tabular-nums">
      <thead className="text-[10px] uppercase tracking-wide text-muted-foreground">
        <tr>
          <th className="w-[14%] py-1.5 text-left font-medium">{c.id === "Año" ? "Cuatr." : "Mes"}</th>
          <th className="py-1.5 text-right font-medium" title="Inversión">Inv.</th>
          <th className="py-1.5 text-right font-medium">{c.bgtLabel}</th>
          <th className="py-1.5 text-right font-medium">Desvío</th>
          <th className="py-1.5 text-right font-medium" title="Facturación">Fact.</th>
          <th className="py-1.5 text-right font-medium">Inv/Fact</th>
        </tr>
      </thead>
      <tbody>
        {c.porMes.map((m) => (
          <tr key={m.mes} className={`border-t ${m.abierto ? "text-muted-foreground/60" : ""}`}>
            <td className="py-1">{m.etiqueta ?? MESES_CAP[m.mes - 1]!.slice(0, 3)}</td>
            <td className="py-1 text-right">{m.real ? fmtCorto(m.real) : "—"}</td>
            <td className="py-1 text-right">{m.bgt ? fmtCorto(m.bgt) : "—"}</td>
            <td className={`py-1 text-right ${m.desvio == null ? "" : rojo(m.desvio >= MAX_DESVIO, m.abierto)}`}>{m.desvio == null || (m.abierto && !m.real) ? "—" : `${m.desvio >= 0 ? "+" : ""}${m.desvio.toFixed(1)}%`}</td>
            <td className="py-1 text-right">{m.fact ? fmtCorto(m.fact) : "—"}</td>
            <td className={`py-1 text-right ${m.invFact == null ? "" : rojo(m.invFact > MAX_INV_FACT, m.abierto)}`}>{m.invFact == null ? "—" : `${m.invFact.toFixed(2)}%`}</td>
          </tr>
        ))}
        <tr className="border-t-2 font-semibold [&>td]:align-top">
          <td className="py-1">Total{c.coverage ? <span className="block text-[9px] font-normal text-muted-foreground">a {c.coverage}</span> : null}</td>
          <td className="py-1 text-right">{c.realVal ? fmtCorto(c.realVal) : "—"}</td>
          <td className="py-1 text-right">{c.bgtVal ? fmtCorto(c.bgtVal) : "—"}</td>
          <td className={`py-1 text-right ${c.desvio == null ? "" : rojo(c.desvio >= MAX_DESVIO, !c.evaluable)}`}>{c.desvio == null ? "—" : `${c.desvio >= 0 ? "+" : ""}${c.desvio.toFixed(1)}%`}</td>
          <td className="py-1 text-right">{c.fact ? fmtCorto(c.fact) : "—"}</td>
          <td className={`py-1 text-right ${c.invFact == null ? "" : rojo(c.invFact > MAX_INV_FACT, !c.evaluable)}`}>{c.invFact == null ? "—" : `${c.invFact.toFixed(2)}%`}</td>
        </tr>
      </tbody>
    </table>
  );
}

// Card de un cuatrimestre — estilo MetaKpiCard (headline + filas con chip y barra).
function CuatriCard({ c }: { c: ReturnType<typeof computeCuatris>[number] }) {
  const invFactLabel = MAX_INV_FACT.toString().replace(".", ","); // "1,3"
  const desvioSem: Sem = !c.evaluable || c.desvio == null ? "sin-meta" : c.desvioOk ? "verde" : "rojo";
  const invSem: Sem = !c.evaluable || c.invFact == null ? "sin-meta" : c.invFactOk ? "verde" : "rojo";
  const exec = c.bgtVal > 0 ? (c.realVal / c.bgtVal) * 100 : 0;
  return (
    <div className="flex flex-col rounded-xl border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{c.id} · {c.label}</div>
          <div className="mt-0.5 text-[10px] text-muted-foreground/70">Real vs {c.bgtLabel}{c.coverage ? ` · acum. a ${c.coverage}` : ""}</div>
        </div>
        <StatusBadge kind={c.estado === "en curso" ? "ok" : "neutral"}>{c.estado}</StatusBadge>
      </div>

      {!c.bgtAvailable ? (
        <div className="mt-3 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
          Versión <b>{c.bgtLabel}</b> aún no cargada en el BGT.
        </div>
      ) : (
        <>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="whitespace-nowrap text-3xl font-bold tracking-tight tabular-nums">{fmtUSD(c.realVal)}</span>
            <span className="text-[11px] font-medium text-muted-foreground">Real ejecutado{c.partial ? " (a la fecha)" : ""}</span>
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            BGT vigente {fmtUSD(c.bgtVal)} · Facturación {c.fact != null ? fmtUSD(c.fact) : "—"}
          </div>

          <div className="mt-3 space-y-2.5 border-t pt-2.5">
            <CompRow
              label="Desvío vs BGT" metaTxt={`< ${MAX_DESVIO}%`} sem={desvioSem} barPct={exec}
              chip={c.desvio == null ? "—" : <><span>{c.desvio >= 0 ? "▲" : "▼"}</span><span>{Math.abs(c.desvio).toFixed(1)}%</span></>}
            />
            <CompRow
              label="Inv / Facturación" metaTxt={`≤ ${invFactLabel}%`} sem={invSem}
              barPct={c.invFact != null ? (c.invFact / MAX_INV_FACT) * 100 : 0}
              chip={c.invFact == null ? "s/ fact" : <span>{c.invFact.toFixed(2)}%</span>}
            />
          </div>
          <MesAMes c={c} />
        </>
      )}
    </div>
  );
}

export default async function InversionMarketingPage() {
  const now = new Date();
  const curYear = now.getUTCFullYear();
  const curMonth = now.getUTCMonth() + 1;

  const [bgt, factRows] = await Promise.all([
    safe(getBgtData(), { rows: [], syncedAt: null }),
    safe(getFacturacionMensual(), [] as Awaited<ReturnType<typeof getFacturacionMensual>>),
  ]);

  const cuatris = computeCuatris(
    bgt.rows, YEAR, curYear, curMonth,
    (v) => hasVersion(bgt.rows, v),
    (mesesYm) => sumFacturacion(factRows, mesesYm),
  );

  const syncLabel = bgt.syncedAt
    ? new Date(bgt.syncedAt).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";
  const dataLoaded = bgt.rows.length > 0;
  // Última carga de gasto real: fecha y días sin cargar (en vez de "desactualizado").
  const ultimoRealTxt = bgt.ultimoReal ? (() => {
    const d = new Date(bgt.ultimoReal);
    const dias = Math.floor((Date.now() - d.getTime()) / 86_400_000);
    return `Último gasto real cargado: ${d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" })} (${dias === 0 ? "hoy" : dias === 1 ? "hace 1 día" : `hace ${dias} días`})`;
  })() : null;
  // Tipos de cambio faltantes, agrupados por presupuesto: "4+8 2026: Oct, Nov".
  const faltanTc = [...(bgt.faltaTc ?? []).reduce((m, f) => m.set(f.version, [...(m.get(f.version) ?? []), f.mes]), new Map<string, number[]>())]
    .map(([v, ms]) => [v, ms.sort((a, b) => a - b).map((x) => MESES_CAP[x - 1]).join(", ")] as const);

  // Vencimiento estimado del link de SharePoint (renovado + 30 días).
  const venceLink = new Date(SHAREPOINT_LINK_RENOVADO + "T00:00:00");
  venceLink.setDate(venceLink.getDate() + SHAREPOINT_LINK_DIAS);
  const venceLabel = venceLink.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const diasRestantes = Math.ceil((venceLink.getTime() - Date.now()) / 86_400_000);
  const linkColor = diasRestantes <= 0 ? "text-red-600 font-medium" : diasRestantes <= 5 ? "text-amber-600 font-medium" : "text-muted-foreground";
  const linkTexto = diasRestantes <= 0 ? `Link SharePoint VENCIDO (${venceLabel}) — renovar` : `Renovar link SharePoint antes del ${venceLabel} (faltan ${diasRestantes} días)`;

  return (
    <div className="space-y-5">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight">Inversión de Marketing</h2>
        <p className="text-sm text-muted-foreground">
          Ejecución del presupuesto de Marketing vs el BGT vigente por cuatrimestre, y comparador libre entre versiones de presupuesto.
        </p>
      </header>
      <p className="-mt-2 text-xs text-muted-foreground">
        {bgt.fuente === "tablero" ? (
          <>Fuente: carga en el tablero (pestaña Cargar datos){ultimoRealTxt ? <> · {ultimoRealTxt}</> : null}</>
        ) : (
          <>
            {bgt.fuente === "mixta" ? "Fuente: carga en el tablero + versiones del Excel todavía no importadas" : "Fuente BGT: SharePoint → Supabase"} · Última {bgt.fuente === "mixta" ? "modificación" : "sincronización"}: {syncLabel}
            {ultimoRealTxt ? <> · {ultimoRealTxt}</> : null}
            <span className="mx-1">·</span>
            <span className={linkColor}>{linkTexto}</span>
          </>
        )}
      </p>
      {faltanTc.length > 0 && (
        <div className="-mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Faltan tipos de cambio (esos meses salen en US$ 0): {faltanTc.map(([v, ms], i) => <span key={v}>{i ? " · " : ""}<b>{v}</b>: {ms}</span>)}.
          Cargalos en <a href="/funnel/carga" className="font-semibold underline">Cargar datos → Tipos de cambio</a>.
        </div>
      )}
      {/* La salud de la sincronización con SharePoint solo aplica mientras el BGT sale del Excel. */}
      {bgt.fuente === "sharepoint" && <DataHealth dash="funnel" className="-mt-2" />}
      <HowToRead slug="funnel" />
      <DashTabBar after={[{ key: "carga", label: "Cargar datos", href: "/funnel/carga" }]} />

      {/* ===== Ejecución del Presupuesto (por cuatrimestre) ===== */}
      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-bold tracking-tight">Ejecución del Presupuesto</h3>
          <p className="text-[11px] text-muted-foreground">
            Real {YEAR} vs BGT vigente por cuatrimestre (T1 · BGT, T2 · 4+8, T3 · 8+4) · meta: desvío &lt; {MAX_DESVIO}% y Inv / Facturación ≤ {invFactLabel}%.
          </p>
        </div>

        {!dataLoaded && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            No se pudo cargar la data de BGT. Verificá la conectividad o la variable <code>BGT_DATA_JSON_URL</code>.
          </div>
        )}
        <CuatrisGrid anual={<CuatriCard c={computeAnual(cuatris, YEAR)} />}>
          {cuatris.map((c) => <CuatriCard key={c.id} c={c} />)}
        </CuatrisGrid>
      </section>

      {/* ===== Comparador libre A vs B ===== */}
      <InversionComparador rows={bgt.rows} facturacion={factRows} year={YEAR} />
    </div>
  );
}
