import type { ProyeccionSM } from "@/lib/salud-marca-proyeccion-server";
import { BENCH, TIERS } from "@/lib/salud-marca-proyeccion";

const f1 = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const fpp = (v: number) => `${v > 0 ? "+" : ""}${f1(v)}`;
const fk = (v: number | null) => (v == null ? "—" : `${(v / 1e6).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M`);
const color = (v: number) => (v > 0.05 ? "text-emerald-700" : v < -0.05 ? "text-red-700" : "text-slate-500");
const CATS = [["lav", "Lavado"], ["ref", "Refrigeración"], ["coc", "Cocción"]] as const;
const CONF = { alta: "alta", media: "media", baja: "baja" } as const;

export function ProyeccionSaludMarca({ p }: { p: ProyeccionSM }) {
  const g = p.global;
  return (
    <div className="space-y-5">
      <section className="rounded-xl border bg-white p-4">
        <h3 className="text-base font-semibold">Salud de Marca de Drean · proyección a nov-27</h3>
        <p className="mt-1 max-w-3xl text-[13px] text-slate-600">
          Parte del nivel medido en el Brand Tracking 2026 ({p.ultimaOla}) y le suma tres efectos: lo que mueve el share de mercado
          (inercia comercial), el impacto real del marketing propio y cómo estamos contra la competencia.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-5">
          <Kpi label={`Medido ${p.ultimaOla}`} v={f1(g.base)} />
          <Kpi label="Proyección nov-27" v={f1(g.proy)} sub={`rango ${f1(g.bajo)} a ${f1(g.alto)}`} strong />
          <Kpi label="1 · Inercia comercial" v={fpp(g.inercia)} cls={color(g.inercia)} sub="calibrado con 6 olas" />
          <Kpi label="2 · Marketing propio" v={fpp(g.marketing)} cls={color(g.marketing)} sub="coeficiente = benchmark" />
          <Kpi label="3 · Competencia" v={fpp(g.competencia)} cls={color(g.competencia)} sub="coeficiente = benchmark" />
        </div>
        <p className="mt-2 text-[11px] text-slate-500">Global = Lavado 62% · Refrigeración 35% · Cocción 3% (ponderación 2026). Puntos de Salud de Marca = promedio de TOM, SOM, Intención y Poder.</p>
      </section>

      <section className="rounded-xl border bg-white p-4">
        <h3 className="text-sm font-semibold">Por categoría</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-[12px]" data-noexcel>
            <thead className="text-slate-500">
              <tr className="border-b text-left">
                <th className="py-1.5">Categoría</th><th className="text-right">Medido {p.ultimaOla}</th><th className="text-right">Inercia</th>
                <th className="text-right">Marketing</th><th className="text-right">Competencia</th><th className="text-right">Proyección nov-27</th><th className="text-right">Rango</th><th className="text-right">Confianza inercia</th>
              </tr>
            </thead>
            <tbody>
              {CATS.map(([k, l]) => { const c = p.cats[k]; return (
                <tr key={k} className="border-b last:border-0">
                  <td className="py-1.5 font-medium">{l}</td><td className="text-right">{f1(c.smBase)}</td>
                  <td className={`text-right ${color(c.inercia.delta)}`}>{fpp(c.inercia.delta)}</td>
                  <td className={`text-right ${color(c.marketing.delta)}`}>{fpp(c.marketing.delta)}</td>
                  <td className={`text-right ${color(c.competencia.delta)}`}>{fpp(c.competencia.delta)}</td>
                  <td className="text-right font-semibold">{f1(c.proy)}</td><td className="text-right text-slate-500">{f1(c.bajo)}–{f1(c.alto)}</td>
                  <td className="text-right">{CONF[c.inercia.confianza]} (R² {f1(c.inercia.r2 * 100)}%, n {c.inercia.n})</td>
                </tr>); })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border bg-white p-4">
        <h3 className="text-sm font-semibold">1 · Inercia comercial: qué tier construye equity</h3>
        <p className="mt-1 max-w-3xl text-[12px] text-slate-600">
          <b>Peso en el volumen</b>: cuánto pesa cada tier en las unidades del mercado (GfK no trae las unidades del mercado; se estima con
          share total = Σ peso × share del tier, entre marcas y meses). <b>Construye equity</b>: cuánto sube la Salud de Marca de una
          marca cuando gana share en ese tier (dentro de cada marca, 6 olas Kantar; 100% = el tier que más construye).
        </p>
        <div className="mt-2 grid gap-3 lg:grid-cols-3">
          {CATS.map(([k, l]) => { const c = p.cats[k]; return (
            <div key={k} className="rounded-lg border p-3">
              <div className="text-[12px] font-semibold">{l}</div>
              <table className="mt-1 w-full text-[12px]" data-noexcel>
                <thead className="text-slate-500"><tr className="text-left"><th>Tier</th><th className="text-right">Peso volumen</th><th className="text-right">Construye equity</th><th className="text-right">Share Drean (12 m)</th></tr></thead>
                <tbody>{TIERS.map((t) => { const x = c.tiers[t]; const d = x.dreanAhora != null && x.dreanHace12 != null ? x.dreanAhora - x.dreanHace12 : null; return (
                  <tr key={t}><td>{t}</td><td className="text-right">{Math.round(x.peso * 100)}%</td><td className="text-right">{Math.round(x.fuerza * 100)}%</td>
                    <td className="text-right">{f1(x.dreanAhora)}% {d != null && <span className={color(d)}>({fpp(d)})</span>}</td></tr>); })}</tbody>
              </table>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Share que construye equity: {f1(c.inercia.sHace12)}% → {f1(c.inercia.sAhora)}%. Cada punto vale {f1(c.inercia.beta)} pts de Salud de
                Marca. Ajuste de pesos R² {f1(c.ajustePesos.r2 * 100)}%.
              </p>
            </div>); })}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">Supuesto: el share sigue la tendencia de los últimos 12 meses (nov-26 de GfK estimado hasta que se publique).</p>
      </section>

      <section className="rounded-xl border bg-white p-4">
        <h3 className="text-sm font-semibold">2 · Impacto real del marketing propio</h3>
        <p className="mt-1 max-w-3xl text-[12px] text-slate-600">
          Índice de impacto por mes = interacciones de calidad de la pauta (reacciones y comentarios, compartidos y guardados x2) + videos
          vistos al 100% + medio punto por video visto al 50% que no terminó. Meta, TikTok y DV360 (YouTube y programática); lo de marca
          suma a las 3 categorías. Efecto = elasticidad × cambio del ritmo de los últimos 3 meses vs el promedio medido
          ({BENCH.elasticidad.base}; rango {BENCH.elasticidad.min}–{BENCH.elasticidad.max}, {BENCH.elasticidad.fuente}).
        </p>
        <table className="mt-2 w-full text-[12px]" data-noexcel>
          <thead className="text-slate-500"><tr className="border-b text-left"><th className="py-1">Categoría</th><th className="text-right">Meses con dato</th><th className="text-right">Impacto promedio / mes</th><th className="text-right">Últimos 3 meses</th><th className="text-right">Efecto (rango)</th></tr></thead>
          <tbody>{CATS.map(([k, l]) => { const m = p.cats[k].marketing; return (
            <tr key={k} className="border-b last:border-0"><td className="py-1">{l}</td><td className="text-right">{m.meses}</td><td className="text-right">{fk(m.base)}</td><td className="text-right">{fk(m.reciente)}</td>
              <td className={`text-right ${color(m.delta)}`}>{fpp(m.delta)} ({fpp(m.min)} a {fpp(m.max)})</td></tr>); })}</tbody>
        </table>
        <p className="mt-2 text-[11px] text-slate-500">La pauta con estas métricas existe desde abr-2026: todavía no hay dos olas con marketing medido para calibrar el coeficiente con datos propios. Se recalibra con la ola nov-27.</p>
      </section>

      <section className="rounded-xl border bg-white p-4">
        <h3 className="text-sm font-semibold">3 · Competencia</h3>
        <p className="mt-1 max-w-3xl text-[12px] text-slate-600">
          ESOV = Share of Search de Drean (promedio 12 meses) − share de mercado en unidades. Con ESOV positivo el share tiende a crecer
          ({BENCH.esov.fuente}); ese share extra se pasa a Salud de Marca con el coeficiente de la inercia.
        </p>
        <table className="mt-2 w-full text-[12px]" data-noexcel>
          <thead className="text-slate-500"><tr className="border-b text-left"><th className="py-1">Categoría</th><th className="text-right">Share of Search</th><th className="text-right">Share de mercado</th><th className="text-right">ESOV</th><th className="text-right">Share / año</th><th className="text-right">Efecto (rango)</th></tr></thead>
          <tbody>{CATS.map(([k, l]) => { const c = p.cats[k].competencia; return (
            <tr key={k} className="border-b last:border-0"><td className="py-1">{l}</td><td className="text-right">{f1(c.sos)}%</td><td className="text-right">{f1(c.share)}%</td>
              <td className={`text-right ${color(c.esov ?? 0)}`}>{c.esov == null ? "—" : `${fpp(c.esov)} pts`}</td><td className="text-right">{fpp(c.deltaShare)} pts</td>
              <td className={`text-right ${color(c.delta)}`}>{fpp(c.delta)} ({fpp(c.min)} a {fpp(c.max)})</td></tr>); })}</tbody>
        </table>
        <div className="mt-3 grid gap-3 md:grid-cols-2 text-[12px]">
          <div>
            <div className="font-medium">Share of engagement orgánico (12 meses, me gusta + comentarios)</div>
            <ul className="mt-1 space-y-0.5">{p.soe.map((s) => <li key={s.marca} className="flex justify-between"><span>{s.marca}</span><span>{f1(s.pct)}%</span></li>)}</ul>
            <p className="mt-1 text-[11px] text-slate-500">Solo contexto: no entra al número porque los sorteos inflan las interacciones de algunas marcas.</p>
          </div>
          <div>
            <div className="font-medium">Avisos activos en Meta (Biblioteca de anuncios, última foto)</div>
            <ul className="mt-1 space-y-0.5">{p.ads.map((a) => <li key={a.marca} className="flex justify-between"><span>{a.marca}{a.own ? " (propia)" : ""}</span><span>{a.activos}</span></li>)}</ul>
          </div>
        </div>
      </section>
    </div>
  );
}

function Kpi({ label, v, sub, cls, strong }: { label: string; v: string; sub?: string; cls?: string; strong?: boolean }) {
  return (
    <div className={`rounded-lg border p-3 ${strong ? "border-blue-200 bg-blue-50" : ""}`}>
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className={`text-xl font-semibold ${cls ?? ""}`}>{v}</div>
      {sub && <div className="text-[11px] text-slate-500">{sub}</div>}
    </div>
  );
}
