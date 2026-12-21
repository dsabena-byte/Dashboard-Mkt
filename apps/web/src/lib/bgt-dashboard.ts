// Helpers del dash "Inversión de Marketing" (/funnel): clasificación de cuentas,
// lógica de cuatrimestres (comparación fija Real vs BGT vigente) y agregaciones.
// Portado del HTML estático bgt-mkt (ya borrado) para reconstruirlo nativo en React.

// OJO: este módulo lo importan un client component (inversion-comparador) Y el
// server (funnel/page). NO importar nada runtime de módulos `server-only`
// (bgt-queries). Solo tipos (se borran en compilación) + constantes/funciones puras.
import type { BgtRow } from "./bgt-queries";

// Meses en MAYÚSCULA (igual que bgt-queries, duplicado acá para ser client-safe).
export const MESES_UP = [
  "ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO",
  "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE",
];

// Suma pura de una versión de presupuesto para un set de meses (UPPER). Pura →
// client-safe (la de bgt-queries es igual pero vive en un módulo server-only).
function sumVersion(rows: BgtRow[], version: string, meses: string[], field: "usd" | "ars" = "usd"): number {
  const set = new Set(meses);
  return rows.filter((r) => r.presupuesto === version && set.has(r.mes)).reduce((s, r) => s + r[field], 0);
}

// Número de cuenta por nombre (del plan de cuentas de Marketing).
export const CUENTA_NUM: Record<string, string> = {
  "PUBLICIDAD.PRODUCCION Y AGENCIAS": "6202010034",
  "PUBLICIDAD.MATERIALES GRAFICOS": "6202010036",
  "PUBLICIDAD TV": "6202010069",
  "PUBLICIDAD PROMOCIONES AL CONSUMIDOR": "6202010071",
  "PUBLICIDAD EXHIBICIONES": "6202010072",
  INTEGRALES: "6202010077",
  "PUBLICIDAD ESTUDIOS DE MERCADO": "6202010078",
  "PUBLICIDAD EVENTOS": "6202010082",
  "PUBLICIDAD COMPARTIDA": "6202010084",
  "GASTOS VAR- PAUTA DIGITAL": "6202010033",
};

// Clasificación estratégica de cada cuenta (por número). Orden de visualización.
export const CLASIF_ORDER = ["EQUITY", "VISIBILITY", "INTEGRALES", "DESARROLLO DE PDV", "TRADE MARKETING", "OTROS"] as const;
export type Clasif = (typeof CLASIF_ORDER)[number];

const CUENTA_CLASIF: Record<string, Clasif> = {
  "6202010034": "EQUITY", "6202010069": "EQUITY", "6202010078": "EQUITY",
  "6202010036": "VISIBILITY", "6202010072": "VISIBILITY",
  "6202010077": "INTEGRALES",
  "6202010082": "TRADE MARKETING", "6202010071": "TRADE MARKETING",
};

export function clasifDe(cuentaNombre: string): Clasif {
  const num = CUENTA_NUM[cuentaNombre] ?? "";
  return CUENTA_CLASIF[num] ?? "OTROS";
}

export function yearOf(ppto: string): number | null {
  const m = String(ppto).match(/20\d{2}/);
  return m ? parseInt(m[0], 10) : null;
}

export const MESES_CAP = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export type Moneda = "ars" | "usd";
export type Periodo = "anual" | "c1" | "c2" | "c3" | "rango";

/** Meses del período. "rango" = desde..hasta (índices 0-11, inclusive; un solo mes si son iguales). */
export function mesesDePeriodo(periodo: Periodo, desde = 0, hasta = 11): string[] {
  if (periodo === "rango") {
    const a = Math.max(0, Math.min(11, Math.min(desde, hasta))), b = Math.max(0, Math.min(11, Math.max(desde, hasta)));
    return MESES_UP.slice(a, b + 1);
  }
  if (periodo === "c1") return MESES_UP.slice(0, 4);
  if (periodo === "c2") return MESES_UP.slice(4, 8);
  if (periodo === "c3") return MESES_UP.slice(8, 12);
  return MESES_UP;
}

// ===== Cuatrimestres: comparación FIJA Real 2026 vs BGT vigente del cuatrimestre =====
// C1 (Ene–Abr) → Real 2026 vs BGT 2026
// C2 (May–Ago) → Real 2026 vs 4+8 2026
// C3 (Sep–Dic) → Real 2026 vs 8+4 2026
export const MAX_DESVIO = 5; // % — sobre-ejecución máxima permitida vs BGT vigente
export const MAX_INV_FACT = 1.3; // % — Inversión Mkt real / Facturación
// Cuentas fuera del alcance de los objetivos de los cuatrimestres (pedido del user 4-dic-2026):
// AACC no estaba en la inversión cuando se definieron las metas → no cuenta ni en Real ni en BGT.
// Cuentas que no se muestran en ningún lado del tablero de Inversión (pedido del user 10-dic-2026: AACC).
export const CUENTAS_FUERA = new Set(["6202010084"]);
export const cuentaFuera = (cuenta: string) => CUENTAS_FUERA.has(CUENTA_NUM[cuenta] ?? cuenta);

export interface CuatriDef {
  id: "T1" | "T2" | "T3" | "Año";
  label: string;
  meses: number[]; // 1-12
  bgtVersion: string;
  bgtLabel: string;
}

export function cuatrisDef(year: number): CuatriDef[] {
  return [
    { id: "T1", label: "Ene–Abr", meses: [1, 2, 3, 4], bgtVersion: `BGT ${year}`, bgtLabel: "BGT" },
    { id: "T2", label: "May–Ago", meses: [5, 6, 7, 8], bgtVersion: `4+8 ${year}`, bgtLabel: "BGT 4+8" },
    { id: "T3", label: "Sep–Dic", meses: [9, 10, 11, 12], bgtVersion: `8+4 ${year}`, bgtLabel: "BGT 8+4" },
  ];
}

export type EstadoCuatri = "cerrado" | "en curso" | "futuro";
export function estadoCuatri(meses: number[], curYear: number, year: number, curMonth: number): EstadoCuatri {
  if (curYear > year) return "cerrado";
  if (curYear < year) return "futuro";
  const last = Math.max(...meses), first = Math.min(...meses);
  if (curMonth > last) return "cerrado";
  if (curMonth < first) return "futuro";
  return "en curso";
}

export interface CuatriResult extends CuatriDef {
  estado: EstadoCuatri;
  bgtAvailable: boolean;
  partial: boolean;
  coverage: string | null;
  bgtVal: number; // USD
  realVal: number; // USD
  fact: number | null; // USD
  desvio: number | null; // %
  invFact: number | null; // %
  evaluable: boolean;
  desvioOk: boolean | null;
  invFactOk: boolean | null;
  /** Mes a mes del cuatrimestre (USD), para ver en qué mes estuvo el desvío. abierto = mes en curso o futuro. */
  porMes: { mes: number; etiqueta?: string; real: number; bgt: number; fact: number | null; desvio: number | null; invFact: number | null; abierto: boolean }[];
}

// Calcula los 3 cuatrimestres (todo en USD). rows = filas BGT; sumFact = suma de
// facturación (USD) para un set de meses "YYYY-MM-01".
export function computeCuatris(
  rows: BgtRow[],
  year: number,
  curYear: number,
  curMonth: number,
  hasVersion: (v: string) => boolean,
  sumFact: (mesesYm: string[]) => number | null,
): CuatriResult[] {
  const REAL = `REAL ${year}`;
  return cuatrisDef(year).map((c) => {
    const bgtAvailable = hasVersion(c.bgtVersion);
    // Mes cerrado = ya pasó o finanzas ya cargó su facturación (pedido del user 10-dic-2026: dic con facturación = dato real).
    const factCargada = (m: number) => sumFact([`${year}-${String(m).padStart(2, "0")}-01`]) != null;
    const closedMonths = c.meses.filter((m) => (curYear > year ? true : curYear < year ? false : m < curMonth || factCargada(m)));
    const est0 = estadoCuatri(c.meses, curYear, year, curMonth);
    const estado: EstadoCuatri = closedMonths.length === c.meses.length ? "cerrado" : est0 === "futuro" && closedMonths.length ? "en curso" : est0;
    const partial = estado === "en curso" && closedMonths.length > 0;
    const useMonths = partial ? closedMonths : c.meses;
    const mesesUp = useMonths.map((m) => MESES_UP[m - 1]!);
    const mesesYm = useMonths.map((m) => `${year}-${String(m).padStart(2, "0")}-01`);

    const bgtVal = sumVersion(rows, c.bgtVersion, mesesUp, "usd");
    const realVal = sumVersion(rows, REAL, mesesUp, "usd");
    const fact = sumFact(mesesYm);

    const desvio = bgtAvailable && bgtVal > 0 ? ((realVal - bgtVal) / bgtVal) * 100 : null;
    const invFact = fact && fact > 0 ? (realVal / fact) * 100 : null;
    const evaluable = estado === "cerrado" || partial;
    const desvioOk = desvio != null ? desvio < MAX_DESVIO : null;
    const invFactOk = invFact != null ? invFact <= MAX_INV_FACT : null;
    const coverage = partial ? coverageLabel(useMonths) : null;

    const porMes = c.meses.map((m) => {
      const up = [MESES_UP[m - 1]!];
      const real = sumVersion(rows, REAL, up, "usd"), bgt = sumVersion(rows, c.bgtVersion, up, "usd");
      const f = sumFact([`${year}-${String(m).padStart(2, "0")}-01`]);
      return {
        mes: m, real, bgt, fact: f,
        desvio: bgtAvailable && bgt > 0 ? ((real - bgt) / bgt) * 100 : null,
        invFact: f && f > 0 ? (real / f) * 100 : null,
        abierto: !closedMonths.includes(m),
      };
    });
    return { ...c, estado, bgtAvailable, partial, coverage, bgtVal, realVal, fact, desvio, invFact, evaluable, desvioOk, invFactOk, porMes };
  });
}

// Consolidado anual = suma de los 3 cuatrimestres (cada uno contra su BGT vigente).
export function computeAnual(cuatris: CuatriResult[], year: number): CuatriResult {
  const sum = (f: (c: CuatriResult) => number) => cuatris.reduce((a, c) => a + f(c), 0);
  const conFact = cuatris.filter((c) => c.realVal > 0 || c.fact != null);
  const factOk = conFact.length > 0 && conFact.every((c) => c.fact != null);
  const realVal = sum((c) => c.realVal), bgtVal = sum((c) => c.bgtVal), fact = factOk ? sum((c) => c.fact ?? 0) : null;
  const bgtAvailable = cuatris.every((c) => c.bgtAvailable);
  const cerrados = cuatris.flatMap((c) => c.porMes).filter((m) => !m.abierto).map((m) => m.mes);
  // En el anual la tabla va por cuatrimestre (pedido del user 10-dic-2026), no por mes.
  const porMes = cuatris.map((c, i) => ({
    mes: i + 1, etiqueta: c.id, real: c.realVal, bgt: c.bgtVal, fact: c.fact, desvio: c.desvio, invFact: c.invFact, abierto: !c.evaluable,
  }));
  const estado: EstadoCuatri = cuatris.every((c) => c.estado === "cerrado") ? "cerrado" : cuatris.every((c) => c.estado === "futuro") ? "futuro" : "en curso";
  const partial = estado === "en curso" && cerrados.length > 0;
  const desvio = bgtAvailable && bgtVal > 0 ? ((realVal - bgtVal) / bgtVal) * 100 : null;
  const invFact = fact && fact > 0 ? (realVal / fact) * 100 : null;
  const evaluable = cuatris.some((c) => c.evaluable);
  return {
    id: "Año", label: `Ene–Dic ${year}`, meses: cerrados, bgtVersion: "", bgtLabel: "BGT vig.",
    estado, bgtAvailable, partial, coverage: partial ? coverageLabel(cerrados) : null,
    bgtVal, realVal, fact, desvio, invFact, evaluable,
    desvioOk: desvio != null ? desvio < MAX_DESVIO : null, invFactOk: invFact != null ? invFact <= MAX_INV_FACT : null, porMes,
  };
}

function coverageLabel(meses: number[]): string {
  if (meses.length === 0) return "";
  if (meses.length === 1) return MESES_CAP[meses[0]! - 1]!;
  return `${MESES_CAP[meses[0]! - 1]}–${MESES_CAP[meses[meses.length - 1]! - 1]}`;
}
