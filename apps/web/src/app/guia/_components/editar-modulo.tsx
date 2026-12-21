"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { EdicionModulo } from "@/lib/guia/edicion";

// Editor del texto de un módulo (solo quien edita Marketing). Guarda en la base: se ve al instante, sin deploy.
const IN = "w-full rounded-[9px] border border-slate-300 px-[11px] py-[9px] text-[13.5px]";
const LBL = "mb-1 block text-[10.5px] font-semibold uppercase tracking-wider text-slate-400";

export function EditarModulo({ id, inicial, editado }: { id: string; inicial: EdicionModulo; editado: { at: string; by: string | null } | null }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [d, setD] = useState<EdicionModulo>(inicial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function enviar(method: "PUT" | "DELETE") {
    if (method === "DELETE" && !confirm("¿Volver al texto original? Se pierden los cambios guardados.")) return;
    setBusy(true); setErr(null);
    const r = await fetch("/api/guia", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, data: d }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error ?? "No se pudo guardar."); return; }
    setAbierto(false); router.refresh();
  }

  const sec = (i: number, k: "titulo" | "cuerpo", v: string) => setD({ ...d, secciones: d.secciones.map((s, j) => (j === i ? { ...s, [k]: v } : s)) });

  if (!abierto) return (
    <div className="mt-3 flex flex-wrap items-center gap-3 text-[12.5px] text-slate-500">
      <button className="rounded-[9px] border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50" onClick={() => setAbierto(true)}>✎ Editar texto</button>
      {editado && <span>Editado {new Date(editado.at).toLocaleDateString("es-AR")}{editado.by ? ` por ${editado.by}` : ""}</span>}
    </div>
  );

  return (
    <div className="mt-4 max-w-[780px] rounded-2xl border bg-card px-5 py-4">
      <label className={LBL}>Título</label>
      <input className={IN} value={d.titulo} onChange={(e) => setD({ ...d, titulo: e.target.value })} />
      <label className={`${LBL} mt-3`}>Resumen</label>
      <textarea className={IN} rows={2} value={d.resumen} onChange={(e) => setD({ ...d, resumen: e.target.value })} />
      {d.secciones.map((s, i) => (
        <div key={i} className="mt-4 border-t pt-3">
          <label className={LBL}>Sección {i + 1}</label>
          <input className={IN} value={s.titulo} onChange={(e) => sec(i, "titulo", e.target.value)} />
          <textarea className={`${IN} mt-2`} rows={8} value={s.cuerpo} onChange={(e) => sec(i, "cuerpo", e.target.value)} />
          <button className="mt-1 text-[12px] text-red-700 hover:underline" onClick={() => setD({ ...d, secciones: d.secciones.filter((_, j) => j !== i) })}>Quitar sección</button>
        </div>
      ))}
      <button className="mt-3 text-[12.5px] font-semibold text-[#1e40af] hover:underline" onClick={() => setD({ ...d, secciones: [...d.secciones, { titulo: "", cuerpo: "" }] })}>+ Sumar sección</button>
      <label className={`${LBL} mt-4`}>Checklist (una por renglón)</label>
      <textarea className={IN} rows={4} value={(d.checklist ?? []).join("\n")} onChange={(e) => setD({ ...d, checklist: e.target.value.split("\n") })} />
      <label className={`${LBL} mt-3`}>En la plataforma</label>
      <textarea className={IN} rows={3} value={d.enBip} onChange={(e) => setD({ ...d, enBip: e.target.value })} />
      <p className="mt-2 text-[12px] text-slate-400">Texto con párrafos separados por una línea en blanco, «- » para viñetas, «1. » para numeradas y **negrita**. El paso a paso no se edita acá.</p>
      {err && <p className="mt-2 text-[13px] text-red-700">{err}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button disabled={busy} className="rounded-[9px] bg-[#1e40af] px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-50" onClick={() => enviar("PUT")}>Guardar</button>
        <button disabled={busy} className="rounded-[9px] border border-slate-300 px-4 py-2 text-[13px]" onClick={() => { setD(inicial); setAbierto(false); }}>Cancelar</button>
        {editado && <button disabled={busy} className="rounded-[9px] border border-slate-300 px-4 py-2 text-[13px] text-red-700" onClick={() => enviar("DELETE")}>Volver al texto original</button>}
      </div>
    </div>
  );
}
