import "server-only";
import { cache } from "react";
import { MODULOS, type Modulo } from "@/lib/guia";
import { aplicarEdicion } from "@/lib/guia/edicion";
import { sbAdmin } from "@/lib/supabase-admin";

// Proceso Estratégico con las ediciones hechas desde la plataforma (tabla guia_modulos, migración 0160).
// Fail-safe: sin la tabla o ante un error, el texto del código.
export const getEdiciones = cache(async (): Promise<Map<string, { data: unknown; updated_at: string; updated_by: string | null }>> => {
  try {
    const r = await sbAdmin("guia_modulos?select=id,data,updated_at,updated_by", { method: "GET" });
    if (!r.ok) return new Map();
    const rows = (await r.json()) as { id: string; data: unknown; updated_at: string; updated_by: string | null }[];
    return new Map(rows.map((x) => [x.id, x]));
  } catch { return new Map(); }
});

export async function getModulosVivos(): Promise<Modulo[]> {
  const ed = await getEdiciones();
  return MODULOS.map((m) => (ed.has(m.id) ? aplicarEdicion(m, ed.get(m.id)!.data) : m));
}

export async function getModuloVivo(id: string): Promise<Modulo | undefined> {
  return (await getModulosVivos()).find((m) => m.id === id);
}
