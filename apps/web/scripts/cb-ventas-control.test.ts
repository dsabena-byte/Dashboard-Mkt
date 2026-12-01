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
