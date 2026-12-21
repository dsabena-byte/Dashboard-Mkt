import { NextResponse } from "next/server";
import { getModulo } from "@/lib/guia";
import { sanearEdicion } from "@/lib/guia/edicion";
import { sbAdmin } from "@/lib/supabase-admin";
import { getServerSupabase } from "@/lib/supabase-server";
import { exigirEdicion } from "@/lib/usuarios-server";

// Editar el texto de un módulo del Proceso Estratégico sin deploy (tabla guia_modulos, migración 0160).
// PUT {id, data} guarda · DELETE {id} vuelve al texto del código. Solo quien edita Marketing.
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function base(req: Request): Promise<{ id: string; body: Record<string, unknown>; email: string } | NextResponse> {
  const { data: { user } } = await getServerSupabase().auth.getUser();
  if (!user) return NextResponse.json({ error: "no autenticado" }, { status: 401 });
  const no = await exigirEdicion("marketing");
  if (no) return no;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const id = typeof body?.id === "string" ? body.id : "";
  if (!getModulo(id)) return NextResponse.json({ error: "Módulo inexistente." }, { status: 404 });
  return { id, body: body!, email: user.email ?? "" };
}

export async function PUT(req: Request) {
  const b = await base(req);
  if (b instanceof NextResponse) return b;
  const data = sanearEdicion(b.body.data);
  if (!data) return NextResponse.json({ error: "Falta el título, el resumen o al menos una sección con texto." }, { status: 400 });
  const r = await sbAdmin("guia_modulos?on_conflict=id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ id: b.id, data, updated_at: new Date().toISOString(), updated_by: b.email }),
  });
  if (!r.ok) return NextResponse.json({ error: r.status === 404 ? "Falta correr la migración 0160_guia_modulos.sql." : "No se pudo guardar." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const b = await base(req);
  if (b instanceof NextResponse) return b;
  const r = await sbAdmin(`guia_modulos?id=eq.${encodeURIComponent(b.id)}`, { method: "DELETE" });
  if (!r.ok) return NextResponse.json({ error: "No se pudo volver al original." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
