"use client";
// Pestaña «Claves» de /cb-ventas (solo admin): lo que tenía la app vieja arriba del tablero.
// Las claves se guardan cifradas (no se pueden ver); sí se ve la clave inicial y se puede volver a ella.
import { useEffect, useMemo, useState } from "react";

type U = { email: string; nombre: string | null; grupos: string[]; vendedor: string | null; gerencia: string | null; activo: boolean; cuenta?: boolean; ultimo_acceso: string | null; gestion_clave?: { accion: string; at: string } | null };

async function post(body: Record<string, unknown>) {
  const r = await fetch("/api/usuarios", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = (await r.json().catch(() => ({}))) as { error?: string; clave?: string };
  if (!r.ok) throw new Error(j.error ?? `Error ${r.status}`);
  return j;
}

export function ClavesCbVentas() {
  const [users, setUsers] = useState<U[] | null>(null);
  const [q, setQ] = useState("");
  const [clave, setClave] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/usuarios").then((r) => r.json()).then((j: { usuarios?: U[]; error?: string }) => {
      if (!j.usuarios) { setMsg({ ok: false, text: j.error ?? "No se pudo leer la lista." }); setUsers([]); return; }
      setUsers(j.usuarios.filter((u) => u.grupos.includes("ventas") || u.vendedor || u.gerencia));
    }).catch(() => { setMsg({ ok: false, text: "No se pudo leer la lista." }); setUsers([]); });
  }, []);

  const GESTION: Record<string, string> = { resetear_clave: "Link por mail", invitar: "Invitación por mail", clave_inicial: "Volvió a la inicial" };
  const fecha = (iso: string) => new Date(iso).toLocaleString("es-AR", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (users ?? []).filter((u) => !t || [u.email, u.nombre, u.vendedor, u.gerencia].some((x) => x?.toLowerCase().includes(t)));
  }, [users, q]);

  const accion = async (u: U, tipo: "clave_inicial" | "resetear") => {
    if (tipo === "clave_inicial" && !confirm(`¿Volver la clave de ${u.email} a la clave inicial?`)) return;
    setOcupado(u.email + tipo); setMsg(null);
    try {
      await post({ accion: tipo, email: u.email });
      const g = { accion: tipo === "resetear" ? "resetear_clave" : "clave_inicial", at: new Date().toISOString() };
      setUsers((prev) => prev?.map((x) => (x.email === u.email ? { ...x, gestion_clave: g } : x)) ?? null);
      setMsg({ ok: true, text: tipo === "clave_inicial"
        ? `Listo: ${u.email} entra con la clave inicial y la cambia desde «Cambiar contraseña».`
        : `Listo: le mandamos a ${u.email} un mail para elegir su clave.` });
    } catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Error" }); }
    finally { setOcupado(null); }
  };

  const verClave = async () => {
    if (clave) { setClave(null); return; }
    try { setClave((await post({ accion: "ver_clave_inicial" })).clave ?? ""); }
    catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Error" }); }
  };

  return (
    <div className="space-y-3 rounded-lg border bg-white p-4 text-sm">
      <p className="text-slate-600">
        Las claves de cada persona se guardan cifradas: nadie las puede ver. Podés volverla a la <b>clave inicial</b> (la persona entra con
        ella y la cambia desde «Cambiar contraseña») o mandarle un mail para que elija una nueva.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <span>Clave inicial: <code className="rounded bg-slate-100 px-2 py-0.5">{clave ?? "••••••••"}</code></span>
        <button onClick={verClave} className="rounded border px-2 py-1 hover:bg-slate-50">{clave ? "Ocultar" : "Mostrar"}</button>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar persona, vendedor o gerencia"
          className="ml-auto w-72 rounded border px-2 py-1" />
      </div>
      {msg && <div className={msg.ok ? "text-emerald-700" : "text-red-700"}>{msg.text}</div>}
      {users === null ? <div className="text-slate-500">Cargando…</div> : (
        <table className="w-full" data-noexcel>
          <thead><tr className="border-b text-left text-xs uppercase text-slate-500">
            <th className="py-2">Persona</th><th>Vendedor / gerencia</th><th>Último ingreso</th><th>Última gestión de clave</th><th className="text-right">Clave</th>
          </tr></thead>
          <tbody>
            {lista.map((u) => (
              <tr key={u.email} className="border-b last:border-0">
                <td className="py-2"><div>{u.nombre ?? u.email}</div><div className="text-xs text-slate-500">{u.email}{!u.activo ? " · desactivado" : ""}</div></td>
                <td>{[u.vendedor, u.gerencia].filter(Boolean).join(" · ") || "—"}</td>
                <td>{u.ultimo_acceso ? new Date(u.ultimo_acceso).toLocaleDateString("es-AR") : (u.cuenta === false ? "Sin cuenta" : "Nunca entró")}</td>
                <td>{u.gestion_clave ? `${GESTION[u.gestion_clave.accion] ?? u.gestion_clave.accion} · ${fecha(u.gestion_clave.at)}` : "—"}</td>
                <td className="space-x-2 whitespace-nowrap text-right">
                  <button disabled={!!ocupado || u.cuenta === false} onClick={() => accion(u, "clave_inicial")}
                    className="rounded border px-2 py-1 hover:bg-slate-50 disabled:opacity-40">{ocupado === u.email + "clave_inicial" ? "…" : "Volver a la inicial"}</button>
                  <button disabled={!!ocupado} onClick={() => accion(u, "resetear")}
                    className="rounded border px-2 py-1 hover:bg-slate-50 disabled:opacity-40">{ocupado === u.email + "resetear" ? "…" : "Mandar link por mail"}</button>
                </td>
              </tr>
            ))}
            {!lista.length && <tr><td colSpan={5} className="py-3 text-slate-500">No hay personas con ese filtro.</td></tr>}
          </tbody>
        </table>
      )}
    </div>
  );
}
