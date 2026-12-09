import assert from "node:assert/strict";
import { pesosTier, proyectarCategoria, proyectarGlobal, type TierShares } from "../src/lib/salud-marca-proyeccion";

const ts = (h: number, m: number, l: number, w = { h: 0.2, m: 0.5, l: 0.3 }): TierShares =>
  ({ us: { High: h, Mid: m, Low: l }, usTotal: w.h * h + w.m * m + w.l * l });

// 1) Los pesos de tier se recuperan de la identidad share total = Σ peso × share del tier.
const filas = [ts(10, 20, 30), ts(40, 10, 5), ts(5, 35, 20), ts(25, 25, 25), ts(60, 5, 2)];
const pw = pesosTier(filas);
assert.deepEqual(pw.w, { High: 0.2, Mid: 0.5, Low: 0.3 });
assert.ok(pw.r2 > 0.999);

// 2) Equity = 20 + 0,5 × share (sin ruido) en 3 marcas × 4 olas → inercia = 0,5 × cambio del share de Drean.
const olas = ["nov-23", "nov-24", "nov-25", "nov-26"], meses = ["2023-11-01", "2024-11-01", "2025-11-01", "2026-11-01"];
const marca = (shares: number[], off: number) => ({
  kantar: Object.fromEntries(olas.map((o, i) => { const v = off + 0.5 * shares[i]!; return [o, { tom: v, som: v, int: v, poder: v }]; })),
  gfk: new Map(meses.map((m, i) => [m, ts(shares[i]!, shares[i]!, shares[i]!)])),
});
const base = {
  marcas: { Drean: marca([10, 14, 18, 22], 20), A: marca([30, 25, 28, 20], 10), B: marca([5, 9, 6, 12], 15) },
  olaMes: Object.fromEntries(olas.map((o, i) => [o, meses[i]!])), ultimaOla: "nov-26", mesBase: "2026-11-01",
  sosDrean: [32, 32], impacto: [{ mes: "2026-04-01", iq: 100, v100: 0, v50: 0 }, { mes: "2026-05-01", iq: 100, v100: 0, v50: 0 }],
};
const p = proyectarCategoria(base);
assert.equal(p.smBase, 31);
assert.ok(Math.abs(p.inercia.beta - 0.5) < 1e-9);
assert.ok(Math.abs(p.inercia.delta - 0.5 * 4) < 1e-9); // share 18 → 22 en 12 meses
assert.equal(p.marketing.delta, 0); // ritmo reciente = promedio → sin cambio
// ESOV = 32 − 22 = 10 → +0,5 pts de share → +0,25 de equity
assert.ok(Math.abs(p.competencia.delta - 0.25) < 1e-9);
assert.ok(Math.abs(p.proy! - (31 + 2 + 0.25)) < 1e-9);
assert.ok(p.bajo! < p.proy! && p.alto! > p.proy!);

// 3) Más intensidad reciente de marketing → efecto positivo y dentro del rango del benchmark.
const pm = proyectarCategoria({ ...base, impacto: [{ mes: "2026-04-01", iq: 50, v100: 0, v50: 0 }, { mes: "2026-05-01", iq: 50, v100: 0, v50: 0 }, { mes: "2026-06-01", iq: 50, v100: 0, v50: 0 }, { mes: "2026-07-01", iq: 200, v100: 0, v50: 0 }] });
assert.ok(pm.marketing.delta > 0 && pm.marketing.min <= pm.marketing.delta && pm.marketing.delta <= pm.marketing.max);

// 4) Global = Σ categoría × peso.
const g = proyectarGlobal({ lav: p, ref: p, coc: p }, { lav: 0.62, ref: 0.35, coc: 0.03 });
assert.ok(Math.abs(g.proy! - p.proy!) < 1e-9 && Math.abs(g.base! - 31) < 1e-9);
console.log("salud-marca-proyeccion OK");
