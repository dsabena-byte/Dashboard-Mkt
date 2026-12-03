import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";
import { exigirEdicion } from "@/lib/usuarios-server";
import { sanearAccion, sanearPieza } from "@/lib/comunicacion-core";
import { borrar, crear, editar } from "@/lib/comunicacion-server";

// Plan de Comunicación. Escribe solo quien edita Marketing.
//  POST   {entidad: "accion"|"pieza", ...campos}      → alta
//  PATCH  {entidad, id, ...campos}                    → cambio (manda todos los campos, ya validados)
//  DELETE {entidad, id}                               → baja (borrar una acción borra sus piezas)
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ID = /^[0-9a-f-]{36}$/i;

async function preparar(req: Request) {
  const { data: { user } } = await getServerSupabase().auth.getUser();
  if (!user) return { res: NextResponse.json({ error: "no autenticado" }, { status: 401 }) };
  const sinPermiso = await exigirEdicion("marketing");
  if (sinPermiso) return { res: sinPermiso };
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const ent = b.entidad === "accion" || b.entidad === "pieza" ? (b.entidad as "accion" | "pieza") : null;
  if (!ent) return { res: NextResponse.json({ error: "entidad inválida" }, { status: 400 }) };
  return { b, ent, email: user.email ?? null };
}

function campos(ent: "accion" | "pieza", b: Record<string, unknown>) {
  return ent === "accion" ? sanearAccion(b) : sanearPieza(b);
}

const falla = (e: unknown) => NextResponse.json({ error: e instanceof Error ? e.message : "Error" }, { status: 500 });

export async function POST(req: Request) {
  const p = await preparar(req);
  if ("res" in p) return p.res;
  const c = campos(p.ent, p.b);
  if ("error" in c) return NextResponse.json({ error: c.error }, { status: 400 });
  try { return NextResponse.json({ row: await crear(p.ent, c.value, p.email) }); } catch (e) { return falla(e); }
}

export async function PATCH(req: Request) {
  const p = await preparar(req);
  if ("res" in p) return p.res;
  if (typeof p.b.id !== "string" || !ID.test(p.b.id)) return NextResponse.json({ error: "id inválido" }, { status: 400 });
  const c = campos(p.ent, p.b);
  if ("error" in c) return NextResponse.json({ error: c.error }, { status: 400 });
  try { return NextResponse.json({ row: await editar(p.ent, p.b.id, c.value, p.email) }); } catch (e) { return falla(e); }
}

export async function DELETE(req: Request) {
  const p = await preparar(req);
  if ("res" in p) return p.res;
  if (typeof p.b.id !== "string" || !ID.test(p.b.id)) return NextResponse.json({ error: "id inválido" }, { status: 400 });
  try { await borrar(p.ent, p.b.id); return NextResponse.json({ ok: true }); } catch (e) { return falla(e); }
}
