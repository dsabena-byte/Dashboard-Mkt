import "server-only";
import { getServerSupabase } from "./supabase-server";
import { getSerieMatEstimada } from "./salud-marca-queries";
import { SM_WEIGHTS } from "./salud-marca-model";
import type { KantarData } from "./kantar-sheet";
import { proyectarCategoria, proyectarGlobal, type CatInput, type ImpactoMes, type ProyCat } from "./salud-marca-proyeccion";

const CATS = [
  { key: "lav", categoria: "Lavado", sos: "lavarropas" },
  { key: "ref", categoria: "Refrigeración", sos: "heladeras" },
  { key: "coc", categoria: "Cocción", sos: "cocinas" },
] as const;
const MES_OLA: Record<string, string> = { nov: "11", jun: "06" };
const olaAMes = (ola: string) => `20${ola.slice(4)}-${MES_OLA[ola.slice(0, 3)]}-01`;

interface Agg {
  paid: Array<{ mes: string; cat: string; iq: number; v100: number; v50: number }>;
  sos: Array<{ mes: string; cat: string; marca: string; share: number }>;
  soe: Array<{ mes: string; marca: string; i: number; n: number }>;
  ads: Array<{ marca: string; own: boolean; activos: number }>;
}

export async function getProyeccionSaludMarca(kantar: KantarData) {
  const sb = getServerSupabase() as unknown as { rpc: (fn: string) => Promise<{ data: unknown; error: { message: string } | null }> };
  const { data, error } = await sb.rpc("sm_impacto_marketing");
  if (error) throw new Error(error.message);
  const agg = data as Agg;
  const hoy = new Date();
  const mesActual = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-01`;
  const ultimaOla = "nov-26";

  const out = {} as Record<"lav" | "ref" | "coc", ProyCat & { impacto: ImpactoMes[] }>;
  await Promise.all(CATS.map(async (c) => {
    const tabla = kantar.tables[c.key];
    const marcas: CatInput["marcas"] = {};
    await Promise.all(Object.keys(tabla).map(async (m) => {
      marcas[m] = { kantar: tabla[m]!, gfk: await getSerieMatEstimada(c.categoria, m.toUpperCase()) };
    }));
    const olas = Object.keys(tabla["Drean"] ?? {});
    // Marketing propio de la categoría + lo de marca (Brand suma a las 3, como en el Seguimiento). Solo meses cerrados.
    const porMes = new Map<string, ImpactoMes>();
    for (const p of agg.paid) {
      if ((p.cat !== c.categoria && p.cat !== "Brand") || p.mes >= mesActual) continue;
      const e = porMes.get(p.mes) ?? { mes: p.mes, iq: 0, v100: 0, v50: 0 };
      e.iq += Number(p.iq); e.v100 += Number(p.v100); e.v50 += Number(p.v50);
      porMes.set(p.mes, e);
    }
    const sosDrean = agg.sos.filter((s) => s.cat === c.sos && s.marca === "Drean" && s.mes < mesActual)
      .sort((a, b) => a.mes.localeCompare(b.mes)).slice(-12).map((s) => Number(s.share));
    const impacto = [...porMes.values()];
    out[c.key] = {
      ...proyectarCategoria({
        marcas, olaMes: Object.fromEntries(olas.map((o) => [o, olaAMes(o)])), ultimaOla, mesBase: olaAMes(ultimaOla), sosDrean, impacto,
      }),
      impacto,
    };
  }));

  // Contexto (no entra al número): share of engagement orgánico de los últimos 12 meses y avisos activos de la competencia.
  const desde = `${hoy.getFullYear() - 1}-${String(hoy.getMonth() + 1).padStart(2, "0")}-01`;
  const soe = new Map<string, number>();
  for (const r of agg.soe) if (r.mes >= desde && r.mes < mesActual) soe.set(r.marca, (soe.get(r.marca) ?? 0) + Number(r.i));
  const totalSoe = [...soe.values()].reduce((s, x) => s + x, 0);
  return {
    cats: out,
    global: proyectarGlobal(out, SM_WEIGHTS[ultimaOla]!),
    ultimaOla,
    soe: [...soe.entries()].map(([marca, i]) => ({ marca, pct: totalSoe ? (100 * i) / totalSoe : 0 })).sort((a, b) => b.pct - a.pct),
    ads: agg.ads.sort((a, b) => b.activos - a.activos),
  };
}
export type ProyeccionSM = Awaited<ReturnType<typeof getProyeccionSaludMarca>>;
