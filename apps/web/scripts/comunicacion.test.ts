import assert from "node:assert/strict";
import { diasA, lunes, pos, sanearAccion, sanearPieza, vencida } from "../src/lib/comunicacion-core";

assert.equal(lunes("2027-01-06"), "2027-01-04");
assert.equal(lunes("2027-01-04"), "2027-01-04");
assert.equal(lunes("2027-01-10"), "2027-01-04");
assert.equal(pos("2026-12-01", "2026-12-01", "2027-12-31"), 0);
assert.equal(pos("2028-05-01", "2026-12-01", "2027-12-31"), 1);
assert.equal(diasA("2027-01-10", "2027-01-03"), 7);
assert.equal(vencida({ entrega: "2027-01-01", estado: "produccion" }, "2027-01-05"), true);
assert.equal(vencida({ entrega: "2027-01-01", estado: "aprobada" }, "2027-01-05"), false);
assert.equal(vencida({ entrega: null, estado: "brief" }, "2027-01-05"), false);

const ok = sanearAccion({ nombre: " Mickey ", tipo: "lanzamiento", inicio: "2026-12-07", fin: "2027-02-28", prioridad: "x", medios: ["TV", 3, ""] });
assert.ok("value" in ok && ok.value.nombre === "Mickey" && ok.value.prioridad === "media" && ok.value.medios.join() === "TV");
assert.ok("error" in sanearAccion({ nombre: "A", inicio: "2027-03-01", fin: "2027-02-01" }));
assert.ok("error" in sanearAccion({ nombre: "A", inicio: "2027-02-30x", fin: "2027-03-01" }));
const id = "123e4567-e89b-12d3-a456-426614174000";
assert.ok("error" in sanearPieza({ nombre: "Spot", accion_id: id, link: "javascript:alert(1)" }));
assert.ok("error" in sanearPieza({ nombre: "Spot", accion_id: "x" }));
const p = sanearPieza({ nombre: "Spot", accion_id: id, estado: "al_aire", salida: "", entrega: "2027-03-01" });
assert.ok("value" in p && p.value.estado === "al_aire" && p.value.salida === null && p.value.entrega === "2027-03-01");
console.log("comunicacion OK");
