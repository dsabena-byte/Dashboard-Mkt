import assert from "node:assert/strict";
import { controlCarga, datosHasta } from "../src/lib/cb-ventas/core";

const ult = { filas: 8000, hash: "a" };
assert.equal(controlCarga({ filas: 8100, fc: 7800, hash: "b" }, ult).estado, "ok");
assert.equal(controlCarga({ filas: 8000, fc: 7800, hash: "a" }, ult).estado, "sin_cambios");
assert.equal(controlCarga({ filas: 8000, fc: 7800, hash: "a" }, ult, true).estado, "ok");
assert.equal(controlCarga({ filas: 3000, fc: 2900, hash: "c" }, ult).estado, "parcial");
assert.equal(controlCarga({ filas: 3000, fc: 2900, hash: "c" }, ult, true).estado, "ok");
assert.equal(controlCarga({ filas: 300, fc: 0, hash: "d" }, ult, true).estado, "vacia");
assert.equal(controlCarga({ filas: 10, fc: 10, hash: "e" }, null).estado, "ok");
assert.equal(datosHasta([{ tipo: "FC", fecha: "2026-11-01", fechaFactura: "2026-11-28" }, { tipo: "BO", fecha: "2026-12-05" }, { tipo: "FC", fecha: "2026-11-30" }]), "2026-11-30");
console.log("cb-ventas-control OK");
import { normalizeFecha } from "../src/lib/cb-ventas/core";
assert.throws(() => normalizeFecha("00000000"));
assert.throws(() => normalizeFecha("0000-00-00"));
assert.throws(() => normalizeFecha("20261332"));
assert.equal(normalizeFecha("20261130"), "2026-11-30");
assert.equal(normalizeFecha("2026011"), "2026-11-01");
assert.equal(normalizeFecha("30/11/2026"), "2026-11-30");
console.log("normalizeFecha OK");
import { procesarPayload } from "../src/lib/cb-ventas/core";
assert.equal(normalizeFecha(46358), "2026-12-02");
assert.equal(normalizeFecha("46356"), "2026-11-30");
{
  const cb = [{ cliente: "X", sku: "A", tipo: "INFALTABLE", categoria: "LAVADO", tipologia: "TOP 10" }] as never;
  const base = { documentoVentas: 1, cliente: "X", sku: "A", unidades: 2, fecha: "2026-11-10", vendedor: "V" };
  const r = procesarPayload({ fc: [], bo: [
    { ...base, turnoStatus: "Turnado", turnoFecha: 46358, turnoGestion: "Pend.ConfRev" },
    { ...base, turnoStatus: "Sin Stock", turnoFecha: "(en blanco)" },
    { ...base, turnoStatus: " ", turnoFecha: " sin fecha", turnoGestion: "Revisar" },
  ] } as never, cb);
  assert.deepEqual(r.rows.map((x) => [x.turnoStatus, x.turnoFecha, x.turnoGestion]), [["Turnado", "2026-12-02", "Pend.ConfRev"], ["Sin Stock", undefined, undefined], [undefined, undefined, "Revisar"]]);
}
console.log("turnado OK");
