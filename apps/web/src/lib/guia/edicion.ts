import type { Modulo } from "./types";

// Edición de un módulo de la guía sin deploy (client-safe, puro). Solo el TEXTO se edita; la clasificación
// (nivel, etapa, funnel, tableros, KPIs) sigue en el código. `sanearEdicion` es la única validación: la usan la API y el lector.
export type EdicionModulo = Pick<Modulo, "titulo" | "resumen" | "secciones" | "enBip"> & Partial<Pick<Modulo, "pasos" | "checklist">>;

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function sanearEdicion(v: unknown): EdicionModulo | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const titulo = txt(o.titulo, 160), resumen = txt(o.resumen, 600), enBip = txt(o.enBip, 2000);
  const secciones = (Array.isArray(o.secciones) ? o.secciones : []).slice(0, 30)
    .map((s) => ({ titulo: txt((s as Record<string, unknown>)?.titulo, 160), cuerpo: txt((s as Record<string, unknown>)?.cuerpo, 8000) }))
    .filter((s) => s.titulo && s.cuerpo);
  if (!titulo || !resumen || !secciones.length) return null;
  const pasos = (Array.isArray(o.pasos) ? o.pasos : []).slice(0, 30)
    .map((p) => ({ titulo: txt((p as Record<string, unknown>)?.titulo, 160), detalle: txt((p as Record<string, unknown>)?.detalle, 2000) }))
    .filter((p) => p.titulo);
  const checklist = (Array.isArray(o.checklist) ? o.checklist : []).slice(0, 40).map((c) => txt(c, 400)).filter(Boolean);
  return { titulo, resumen, secciones, enBip, ...(pasos.length ? { pasos } : {}), ...(checklist.length ? { checklist } : {}) };
}

/** El módulo del código con la edición guardada encima (si es válida). */
export function aplicarEdicion(m: Modulo, data: unknown): Modulo {
  const e = sanearEdicion(data);
  return e ? { ...m, ...e, pasos: e.pasos, checklist: e.checklist } : m;
}
