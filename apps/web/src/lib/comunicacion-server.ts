import "server-only";
import { sbAdmin } from "@/lib/supabase-admin";
import type { Accion, Pieza } from "@/lib/comunicacion-core";

// Plan de Comunicación: lectura/escritura por REST con service role (tablas com_acciones / com_piezas, migración 0157).
export const MIGRACION_COM = "Falta correr la migración 0157_comunicacion.sql.";

async function json<T>(r: Response): Promise<T> {
  if (r.ok) return (await r.json()) as T;
  const body = await r.text();
  if (r.status === 404 || /PGRST205|42P01/.test(body)) throw new Error(MIGRACION_COM);
  throw new Error(`Supabase ${r.status}: ${body.slice(0, 200)}`);
}

export async function getPlanComunicacion(): Promise<{ acciones: Accion[]; error: string | null }> {
  try {
    const [acc, pzs] = await Promise.all([
      sbAdmin("com_acciones?select=*&order=inicio,nombre&limit=2000", { method: "GET" }).then((r) => json<Omit<Accion, "piezas">[]>(r)),
      sbAdmin("com_piezas?select=*&order=salida.nullslast,entrega.nullslast&limit=10000", { method: "GET" }).then((r) => json<Pieza[]>(r)),
    ]);
    const porAccion = new Map<string, Pieza[]>();
    for (const p of pzs) porAccion.set(p.accion_id, [...(porAccion.get(p.accion_id) ?? []), p]);
    return { acciones: acc.map((a) => ({ ...a, medios: a.medios ?? [], piezas: porAccion.get(a.id) ?? [] })), error: null };
  } catch (e) {
    return { acciones: [], error: e instanceof Error ? e.message : "Error" };
  }
}

const TABLA = { accion: "com_acciones", pieza: "com_piezas" } as const;
type Entidad = keyof typeof TABLA;

export async function crear(ent: Entidad, row: Record<string, unknown>, email: string | null) {
  const r = await sbAdmin(TABLA[ent], { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify({ ...row, updated_by: email }) });
  return (await json<Record<string, unknown>[]>(r))[0];
}

export async function editar(ent: Entidad, id: string, row: Record<string, unknown>, email: string | null) {
  const r = await sbAdmin(`${TABLA[ent]}?id=eq.${id}`, {
    method: "PATCH", headers: { Prefer: "return=representation" },
    body: JSON.stringify({ ...row, updated_by: email, updated_at: new Date().toISOString() }),
  });
  return (await json<Record<string, unknown>[]>(r))[0] ?? null;
}

export async function borrar(ent: Entidad, id: string) {
  const r = await sbAdmin(`${TABLA[ent]}?id=eq.${id}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
  if (!r.ok) await json(r);
}
