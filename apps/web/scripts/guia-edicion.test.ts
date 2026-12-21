import assert from "node:assert";
import { sanearEdicion, aplicarEdicion } from "../src/lib/guia/edicion";
import { MODULOS } from "../src/lib/guia";

const m = MODULOS[0]!;
assert.equal(sanearEdicion({ titulo: "x", resumen: "", secciones: [{ titulo: "a", cuerpo: "b" }] }), null);
assert.equal(sanearEdicion({ titulo: "x", resumen: "r", secciones: [{ titulo: "a", cuerpo: "" }] }), null);
const e = sanearEdicion({ titulo: " Nuevo ", resumen: "r", secciones: [{ titulo: "a", cuerpo: "b" }, { titulo: "", cuerpo: "c" }], enBip: "x", checklist: ["uno", "", "dos"], nivel: "tactico" });
assert.deepEqual(e, { titulo: "Nuevo", resumen: "r", secciones: [{ titulo: "a", cuerpo: "b" }], enBip: "x", checklist: ["uno", "dos"] });
const v = aplicarEdicion(m, e);
assert.equal(v.titulo, "Nuevo"); assert.equal(v.nivel, m.nivel); assert.equal(v.id, m.id); assert.equal(v.pasos, undefined);
assert.equal(aplicarEdicion(m, { basura: 1 }), m);
console.log("guia-edicion: OK");
