import assert from "node:assert/strict";
import { perdidaEtapa } from "../src/lib/embudo-perdida";
const v = [60_392_182, 8_059_769, 23_025_265, 7_872_848, 6_093_298, 4_341_540, 473_715];
assert.equal(perdidaEtapa(v, 0), null);
assert.equal(perdidaEtapa(v, 1)!.ref, 0);
assert.ok(Math.abs(perdidaEtapa(v, 1)!.pct - 0.8665) < 0.001);
assert.equal(perdidaEtapa(v, 2)!.ref, 0); // reproducciones > alcance → contra impresiones
assert.equal(perdidaEtapa(v, 3)!.ref, 2);
assert.ok(Math.abs(perdidaEtapa(v, 6)!.pct - 0.8909) < 0.001);
assert.equal(perdidaEtapa([0, 5], 1), null);
console.log("embudo-perdida OK");
