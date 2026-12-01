import { NextResponse } from "next/server";
import { cors, noAutorizado, preflight, secretoOk } from "@/lib/cb-ventas/ingesta-auth";
import { leerCuadroBasico, svc } from "@/lib/cb-ventas/server";
import { createHash } from "node:crypto";
import { controlCarga, datosHasta, procesarFacturacion, procesarPayload } from "@/lib/cb-ventas/core";
import type { VentasPayload } from "@/lib/cb-ventas/types";

// POST → recibe el MISMO payload que /api/ventas de la app vieja ({ generatedAt?, fc: [...], bo: [...] }),
// filtra contra el cuadro básico, normaliza y REEMPLAZA todas las ventas (vt_ventas) en una transacción.
// GET → estado de la última carga. Auth: header x-refresh-secret = CB_VENTAS_INGESTA_SECRET.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const OPTIONS = () => preflight();

const json = (body: unknown, status = 200) => cors(NextResponse.json(body, { status }));

export async function GET(request: Request) {
  if (!secretoOk(request)) return noAutorizado();
  const { data, error } = await svc().from("vt_ingestas").select("at,generated_at,filas,detalle").order("id", { ascending: false }).limit(1).maybeSingle();
  if (error) return json({ ok: false, error: error.message }, 500);
  return json({ ok: true, ultima: data });
}

export async function POST(request: Request) {
  if (!secretoOk(request)) return noAutorizado();
  let payload: VentasPayload;
  try {
    payload = (await request.json()) as VentasPayload;
  } catch {
    return json({ error: "JSON inválido" }, 400);
  }
  if (!payload || !Array.isArray(payload.fc) || !Array.isArray(payload.bo)) {
    return json({ error: "El payload tiene que tener arrays `fc` y `bo`" }, 400);
  }
  try {
    const { cuadroBasico } = await leerCuadroBasico(undefined, { todos: true });
    if (cuadroBasico.length === 0) return json({ error: "El cuadro básico está vacío: cargalo antes de mandar ventas." }, 409);
    const r = procesarPayload(payload, cuadroBasico);
    if (r.rows.length === 0 && r.matchedCB.fc + r.matchedCB.bo > 0) {
      return json({ error: "Todas las filas (post-filtro CB) fallaron validación", details: r.errors.slice(0, 20), totalErrors: r.errors.length, received: r.received, matchedCB: r.matchedCB }, 422);
    }
    const generatedAt = payload.generatedAt && !Number.isNaN(Date.parse(payload.generatedAt)) ? payload.generatedAt : new Date().toISOString();
    const fcN = r.rows.filter((x) => x.tipo === "FC").length;
    const hash = createHash("sha256").update(JSON.stringify([r.rows.map((x) => JSON.stringify(x)).sort(), payload.facturacion ?? null])).digest("hex");
    const { data: ult } = await svc().from("vt_ingestas").select("filas,detalle").order("id", { ascending: false }).limit(1).maybeSingle();
    const ultima = ult ? { filas: Number(ult.filas), hash: (ult.detalle as { hash?: string } | null)?.hash } : null;
    const control = controlCarga({ filas: r.rows.length, fc: fcN, hash }, ultima, request.headers.get("x-forzar") === "1");
    const detalle = { received: r.received, matchedCB: r.matchedCB, skippedNoCB: r.skippedNoCB, skippedInvalid: r.errors.length, hash, datosHasta: datosHasta(r.rows) };
    if (control.estado === "vacia" || control.estado === "parcial") {
      console.error(`[cb-ventas/ingesta] ${control.estado}: ${control.motivo}`);
      return json({ ok: false, estado: control.estado, error: control.motivo, rows: r.rows.length, ultimaFilas: ultima?.filas ?? null }, 409);
    }
    if (control.estado === "sin_cambios") {
      // Mismo contenido: no se reescriben las ventas; queda registrado que la sincronización corrió y los datos siguen al día.
      await svc().from("vt_ingestas").insert({ generated_at: generatedAt, filas: r.rows.length, detalle: { ...detalle, sinCambios: true } });
      return json({ ok: true, estado: "sin_cambios", generatedAt, rows: r.rows.length, datosHasta: detalle.datosHasta });
    }
    const { error } = await svc().rpc("vt_reemplazar_ventas", { p_rows: r.rows, p_generated_at: generatedAt, p_detalle: detalle });
    if (error) {
      console.error("[cb-ventas/ingesta] rpc:", error.message);
      return json({ ok: false, error: "No se pudieron guardar las ventas (¿falta la migración 0139?)" }, 500);
    }
    // Facturación en $ sin filtro de CB (provisiones de AACC). Opcional: si no viene, queda la anterior.
    let facturacion: { filas: number; invalidos: number } | { error: string } | undefined;
    if (Array.isArray(payload.facturacion)) {
      const f = procesarFacturacion(payload.facturacion);
      const { data, error: e2 } = await svc().rpc("vt_reemplazar_facturacion", { p_rows: f.rows });
      facturacion = e2 ? { error: "No se pudo guardar la facturación (¿falta la migración 0147?)" } : { filas: Number(data ?? f.rows.length), invalidos: f.invalidos };
      if (e2) console.error("[cb-ventas/ingesta] facturacion:", e2.message);
    }
    return json({
      ok: true,
      estado: "actualizado",
      facturacion,
      generatedAt,
      rows: r.rows.length,
      fc: fcN,
      bo: r.rows.filter((x) => x.tipo === "BO").length,
      pedidos: new Set(r.rows.map((x) => x.documentoVentas)).size,
      ...detalle,
      invalidSample: r.errors.slice(0, 10),
    });
  } catch (e) {
    console.error("[cb-ventas/ingesta]", e instanceof Error ? e.message : e);
    return json({ ok: false, error: "Error procesando las ventas" }, 500);
  }
}
