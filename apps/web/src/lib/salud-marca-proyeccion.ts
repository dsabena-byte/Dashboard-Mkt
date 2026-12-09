// Proyección de Salud de Marca (equity) de Drean a la próxima ola (nov-27). Puro y client-safe.
// Tres capas que se suman al nivel medido en la última ola:
//  1. Inercia comercial (calibrada con datos): share de GfK por tier (High/Mid/Low) ponderado por el peso de cada tier en el
//     volumen del mercado y por cuánto construye equity cada tier (regresión dentro de cada marca, 6 olas Kantar × marcas).
//  2. Impacto de marketing propio (dato medido; coeficiente = benchmark): interacciones de calidad de la pauta + videos vistos
//     (100% y 50%), ritmo reciente vs promedio del período medido. Elasticidad 0,12 (Sethuraman, Tellis & Briesch 2011).
//  3. Competencia (dato medido; coeficiente = benchmark): Share of Search vs share de mercado (ESOV). 10 pts de ESOV ≈ +0,5 pts
//     de share por año (Binet & Field, IPA), que se pasan a equity con el coeficiente de la capa 1.
// Los coeficientes de las capas 2 y 3 son supuestos hasta recalibrar con la ola nov-27.

export type Tier = "High" | "Mid" | "Low";
export const TIERS: Tier[] = ["High", "Mid", "Low"];
export interface TierShares { us: Record<Tier, number | null>; usTotal: number | null }
export interface KDims { tom: number | null; som: number | null; int: number | null; poder: number | null }

export interface ImpactoMes { mes: string; iq: number; v100: number; v50: number }
export interface CatInput {
  marcas: Record<string, { kantar: Record<string, KDims>; gfk: Map<string, TierShares> }>;
  olaMes: Record<string, string>; // ola → mes YYYY-MM-01 del dato GfK que la acompaña
  ultimaOla: string; // ola base (ej. "nov-26")
  mesBase: string; // mes GfK de la ola base (ej. "2026-11-01")
  sosDrean: number[]; // share of search de Drean en la categoría, últimos 12 meses cerrados (%)
  impacto: ImpactoMes[]; // marketing propio por mes (categoría + Brand), meses cerrados
}

export const BENCH = {
  elasticidad: { base: 0.12, min: 0.05, max: 0.24, fuente: "Sethuraman, Tellis & Briesch (2011), meta-análisis de elasticidad publicitaria" },
  esov: { base: 0.05, min: 0.03, max: 0.1, fuente: "Binet & Field (IPA): 10 pts de ESOV ≈ +0,5 pts de share por año" },
} as const;

export const smDe = (k?: KDims): number | null =>
  k && k.tom != null && k.som != null && k.int != null && k.poder != null ? 0.25 * (k.tom + k.som + k.int + k.poder) : null;

const mesMenos12 = (mes: string) => `${Number(mes.slice(0, 4)) - 1}${mes.slice(4)}`;

/** Peso de cada tier en el volumen: minimiza Σ(share total − Σ peso·share tier)² entre marcas y meses (pesos ≥ 0 que suman 1). */
export function pesosTier(filas: TierShares[]): { w: Record<Tier, number>; r2: number; n: number } {
  const ok = filas.filter((f) => f.usTotal != null && TIERS.every((t) => f.us[t] != null));
  let best = { w: { High: 1 / 3, Mid: 1 / 3, Low: 1 / 3 } as Record<Tier, number>, sse: Infinity };
  for (let a = 0; a <= 100; a++) for (let b = 0; a + b <= 100; b++) {
    const w = { High: a / 100, Mid: b / 100, Low: (100 - a - b) / 100 };
    let sse = 0;
    for (const f of ok) { const e = f.usTotal! - TIERS.reduce((s, t) => s + w[t] * f.us[t]!, 0); sse += e * e; }
    if (sse < best.sse) best = { w, sse };
  }
  const m = ok.reduce((s, f) => s + f.usTotal!, 0) / (ok.length || 1);
  const sst = ok.reduce((s, f) => s + (f.usTotal! - m) ** 2, 0);
  return { w: best.w, r2: sst > 0 ? 1 - best.sse / sst : 0, n: ok.length };
}

/** Pendiente dentro de cada marca (efecto fijo por marca): y = β·x sobre datos centrados por marca. */
function within(grupos: Array<Array<[number, number]>>): { b: number; se: number; r2: number; sigma: number; n: number } {
  const xs: number[] = [], ys: number[] = [];
  for (const g of grupos) {
    if (g.length < 3) continue;
    const mx = g.reduce((s, p) => s + p[0], 0) / g.length, my = g.reduce((s, p) => s + p[1], 0) / g.length;
    for (const [x, y] of g) { xs.push(x - mx); ys.push(y - my); }
  }
  const sxx = xs.reduce((s, x) => s + x * x, 0), sxy = xs.reduce((s, x, i) => s + x * ys[i]!, 0), syy = ys.reduce((s, y) => s + y * y, 0);
  const b = sxx > 0 ? sxy / sxx : 0;
  const sse = ys.reduce((s, y, i) => s + (y - b * xs[i]!) ** 2, 0);
  const gl = Math.max(1, xs.length - grupos.filter((g) => g.length >= 3).length - 1);
  const sigma = Math.sqrt(sse / gl);
  return { b, se: sxx > 0 ? sigma / Math.sqrt(sxx) : Infinity, r2: syy > 0 ? 1 - sse / syy : 0, sigma, n: xs.length };
}

export interface ProyCat {
  smBase: number | null;
  tiers: Record<Tier, { peso: number; fuerza: number; dreanAhora: number | null; dreanHace12: number | null }>;
  ajustePesos: { r2: number; n: number };
  inercia: { beta: number; se: number; r2: number; n: number; sAhora: number | null; sHace12: number | null; delta: number; confianza: "alta" | "media" | "baja" };
  marketing: { base: number | null; reciente: number | null; meses: number; delta: number; min: number; max: number };
  competencia: { sos: number | null; share: number | null; esov: number | null; deltaShare: number; delta: number; min: number; max: number };
  proy: number | null; bajo: number | null; alto: number | null; sigma: number;
}

export function proyectarCategoria(c: CatInput): ProyCat {
  const marcas = Object.values(c.marcas);
  const { w, r2: r2w, n: nw } = pesosTier(marcas.flatMap((m) => [...m.gfk.values()]));

  // Fuerza de cada tier: pendiente dentro de marca del equity sobre el share del tier (≥ 0).
  const obs = (fx: (g: TierShares) => number | null) => marcas.map((m) =>
    Object.entries(c.olaMes).flatMap(([ola, mes]) => {
      const y = smDe(m.kantar[ola]); const g = m.gfk.get(mes); const x = g ? fx(g) : null;
      return y != null && x != null ? [[x, y] as [number, number]] : [];
    }));
  const fuerzaRaw = Object.fromEntries(TIERS.map((t) => [t, Math.max(0, within(obs((g) => g.us[t])).b)])) as Record<Tier, number>;
  const maxF = Math.max(...TIERS.map((t) => fuerzaRaw[t]));
  const fuerza = Object.fromEntries(TIERS.map((t) => [t, maxF > 0 ? fuerzaRaw[t] / maxF : 1])) as Record<Tier, number>;
  const den = TIERS.reduce((s, t) => s + w[t] * fuerza[t], 0) || 1;
  // Share que construye equity: share por tier ponderado por volumen × fuerza (en % como un share).
  const sEq = (g?: TierShares): number | null =>
    !g || TIERS.some((t) => g.us[t] == null) ? null : TIERS.reduce((s, t) => s + w[t] * fuerza[t] * g.us[t]!, 0) / den;
  const reg = within(obs((g) => sEq(g)));

  const drean = c.marcas["Drean"];
  const smBase = smDe(drean?.kantar[c.ultimaOla]);
  const gAhora = drean?.gfk.get(c.mesBase), gHace = drean?.gfk.get(mesMenos12(c.mesBase));
  const sAhora = sEq(gAhora), sHace12 = sEq(gHace);
  // shortcut: supone que el share sigue el ritmo de los últimos 12 meses; cambiar por un pronóstico de share si se carga uno.
  const dInercia = sAhora != null && sHace12 != null ? reg.b * (sAhora - sHace12) : 0;
  const t = reg.se > 0 ? Math.abs(reg.b) / reg.se : 0;
  const confianza = reg.n >= 15 && t >= 2 && reg.r2 >= 0.3 ? "alta" : t >= 1 ? "media" : "baja";

  // Marketing: índice de impacto = interacciones de calidad + videos al 100% + medio punto por video al 50% sin terminar.
  const idx = (m: ImpactoMes) => m.iq + m.v100 + 0.5 * Math.max(0, m.v50 - m.v100);
  const imp = [...c.impacto].sort((a, b) => a.mes.localeCompare(b.mes)).filter((m) => idx(m) > 0);
  const prom = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
  const base = prom(imp.map(idx)), reciente = prom(imp.slice(-3).map(idx));
  const mkt = (e: number) => (smBase != null && base && reciente ? smBase * e * Math.log(reciente / base) : 0);
  const marketing = {
    base, reciente, meses: imp.length, delta: mkt(BENCH.elasticidad.base),
    min: Math.min(mkt(BENCH.elasticidad.min), mkt(BENCH.elasticidad.max)), max: Math.max(mkt(BENCH.elasticidad.min), mkt(BENCH.elasticidad.max)),
  };

  // Competencia: ESOV = Share of Search − share de mercado en unidades.
  const sos = prom(c.sosDrean), share = gAhora?.usTotal ?? null;
  const esov = sos != null && share != null ? sos - share : null;
  const comp = (k: number) => (esov == null ? 0 : reg.b * k * esov);
  const competencia = {
    sos, share, esov, deltaShare: esov == null ? 0 : BENCH.esov.base * esov, delta: comp(BENCH.esov.base),
    min: Math.min(comp(BENCH.esov.min), comp(BENCH.esov.max)), max: Math.max(comp(BENCH.esov.min), comp(BENCH.esov.max)),
  };

  // Banda: ruido de una ola a otra (σ del ajuste) + error del coeficiente de inercia + rango de los benchmarks.
  const hwInercia = sAhora != null && sHace12 != null && Number.isFinite(reg.se) ? 1.96 * reg.se * Math.abs(sAhora - sHace12) : 0;
  const hw = Math.sqrt((1.96 * reg.sigma) ** 2 + hwInercia ** 2 + ((marketing.max - marketing.min) / 2) ** 2 + ((competencia.max - competencia.min) / 2) ** 2);
  const proy = smBase == null ? null : smBase + dInercia + marketing.delta + competencia.delta;
  return {
    smBase,
    tiers: Object.fromEntries(TIERS.map((t) => [t, { peso: w[t], fuerza: fuerza[t], dreanAhora: gAhora?.us[t] ?? null, dreanHace12: gHace?.us[t] ?? null }])) as ProyCat["tiers"],
    ajustePesos: { r2: r2w, n: nw },
    inercia: { beta: reg.b, se: reg.se, r2: reg.r2, n: reg.n, sAhora, sHace12, delta: dInercia, confianza },
    marketing, competencia,
    proy, bajo: proy == null ? null : proy - hw, alto: proy == null ? null : proy + hw, sigma: reg.sigma,
  };
}

/** Global = Σ SM categoría × peso (los pesos de la última ola). */
export function proyectarGlobal(cats: Record<"lav" | "ref" | "coc", ProyCat>, peso: { lav: number; ref: number; coc: number }) {
  const ks = ["lav", "ref", "coc"] as const;
  const sum = (f: (p: ProyCat) => number | null) => {
    let s = 0; for (const k of ks) { const v = f(cats[k]); if (v == null) return null; s += v * peso[k]; } return s;
  };
  const base = sum((p) => p.smBase), proy = sum((p) => p.proy);
  // Banda: las categorías se suman en cuadratura (errores independientes).
  const hw = Math.sqrt(ks.reduce((s, k) => s + (peso[k] * ((cats[k].alto ?? 0) - (cats[k].proy ?? 0))) ** 2, 0));
  const capa = (f: (p: ProyCat) => number) => ks.reduce((s, k) => s + f(cats[k]) * peso[k], 0);
  return {
    base, proy, bajo: proy == null ? null : proy - hw, alto: proy == null ? null : proy + hw,
    inercia: capa((p) => p.inercia.delta), marketing: capa((p) => p.marketing.delta), competencia: capa((p) => p.competencia.delta),
  };
}
