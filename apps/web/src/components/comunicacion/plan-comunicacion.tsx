"use client";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CANALES, CATEGORIAS, ESTADOS, PRIORIDADES, TIPOS, diasA, difusion, lanzamientoDe, lunes, pos, vencida,
  type Accion, type Pieza, type Prioridad, type TipoAccion,
} from "@/lib/comunicacion-core";

export type Vista = "gantt" | "calendario" | "produccion";

const MES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const hoyISO = () => new Date().toISOString().slice(0, 10);
const tipoDe = (t: string) => TIPOS.find((x) => x.id === t) ?? TIPOS[2];
const estadoDe = (e: string) => ESTADOS.find((x) => x.id === e) ?? ESTADOS[0];
const fmtF = (f: string | null) => (f ? `${f.slice(8, 10)}/${f.slice(5, 7)}` : "—");
const M = (v: number) => (v ? `$${(v / 1e6).toLocaleString("es-AR", { maximumFractionDigits: 0 })} M` : "—");
const PRIO_CLS: Record<Prioridad, string> = { alta: "bg-red-100 text-red-800", media: "bg-slate-100 text-slate-700", baja: "bg-slate-50 text-slate-500" };
const input = "w-full rounded border bg-background px-2 py-1 text-sm";

async function api(method: "POST" | "PATCH" | "DELETE", body: Record<string, unknown>) {
  const r = await fetch("/api/comunicacion", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = (await r.json().catch(() => ({}))) as { error?: string };
  if (!r.ok) throw new Error(j.error ?? `Error ${r.status}`);
}

export function PlanComunicacion({ vista, anio, acciones, editor, bgt, offPct, mediosPlan }: {
  vista: Vista; anio: number; acciones: Accion[]; editor: boolean; bgt: number[]; offPct: number[]; mediosPlan: string[];
}) {
  const router = useRouter();
  const [fTipo, setFTipo] = useState("");
  const [fCat, setFCat] = useState("");
  const [fResp, setFResp] = useState("");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [form, setForm] = useState<{ ent: "accion"; v: Partial<Accion> } | { ent: "pieza"; v: Partial<Pieza> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const responsables = useMemo(() => {
    const s = new Set<string>(["OMD", "Agencia creativa"]);
    acciones.forEach((a) => { if (a.responsable) s.add(a.responsable); a.piezas.forEach((p) => p.responsable && s.add(p.responsable)); });
    return [...s].sort((a, b) => a.localeCompare(b, "es"));
  }, [acciones]);

  const filtradas = acciones.filter((a) =>
    (!fTipo || a.tipo === fTipo) && (!fCat || a.categoria === fCat) &&
    (!fResp || a.responsable === fResp || a.piezas.some((p) => p.responsable === fResp)));
  const piezas = filtradas.flatMap((a) => a.piezas.filter((p) => !fResp || p.responsable === fResp || a.responsable === fResp).map((p) => ({ ...p, accion: a })));

  async function guardar(method: "POST" | "PATCH" | "DELETE", body: Record<string, unknown>) {
    setGuardando(true); setError(null);
    try { await api(method, body); setForm(null); router.refresh(); return true; }
    catch (e) { setError(e instanceof Error ? e.message : "Error"); return false; }
    finally { setGuardando(false); }
  }

  const sel = acciones.find((a) => a.id === abierta) ?? null;
  const hoy = hoyISO();
  const vencidas = piezas.filter((p) => vencida(p, hoy)).length;
  const proximas = piezas.filter((p) => p.entrega && !vencida(p, hoy) && p.estado !== "al_aire" && p.estado !== "aprobada" && diasA(p.entrega, hoy) <= 7).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select className="rounded border bg-background px-2 py-1" value={fTipo} onChange={(e) => setFTipo(e.target.value)}>
          <option value="">Todos los tipos</option>{TIPOS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
        <select className="rounded border bg-background px-2 py-1" value={fCat} onChange={(e) => setFCat(e.target.value)}>
          <option value="">Todas las categorías</option>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="rounded border bg-background px-2 py-1" value={fResp} onChange={(e) => setFResp(e.target.value)}>
          <option value="">Todos los responsables</option>{responsables.map((r) => <option key={r}>{r}</option>)}
        </select>
        <span className="ml-auto flex gap-3 text-xs">
          <span><b>{filtradas.length}</b> acciones · <b>{piezas.length}</b> piezas</span>
          {vencidas > 0 && <span className="font-semibold text-red-700">{vencidas} vencidas</span>}
          {proximas > 0 && <span className="font-semibold text-amber-700">{proximas} se entregan esta semana</span>}
        </span>
        {editor && (
          <button type="button" className="rounded-md bg-slate-900 px-3 py-1 text-white"
            onClick={() => setForm({ ent: "accion", v: { tipo: "consideracion", prioridad: "media", inicio: `${anio}-01-01`, fin: `${anio}-01-31`, medios: [] } })}>
            + Nueva acción
          </button>
        )}
      </div>

      {vista === "gantt" && <Gantt anio={anio} acciones={filtradas} bgt={bgt} offPct={offPct} onAbrir={setAbierta} />}
      {vista === "calendario" && <Calendario anio={anio} acciones={filtradas} piezas={piezas} onAbrir={setAbierta} />}
      {vista === "produccion" && (
        <Produccion piezas={piezas} editor={editor} onAbrir={setAbierta}
          onEstado={(p, estado) => guardar("PATCH", { entidad: "pieza", ...p, estado })} />
      )}

      {sel && !form && (
        <Modal titulo={sel.nombre} onCerrar={() => setAbierta(null)}>
          <AccionDetalle a={sel} editor={editor}
            onEditar={() => setForm({ ent: "accion", v: sel })}
            onNuevaPieza={() => setForm({ ent: "pieza", v: { accion_id: sel.id, canal: "RRSS orgánico", estado: "brief", prioridad: sel.prioridad, salida: sel.inicio, responsable: sel.responsable } })}
            onPieza={(p) => setForm({ ent: "pieza", v: p })} />
        </Modal>
      )}

      {form && (
        <Modal titulo={form.v.id ? "Editar" : form.ent === "accion" ? "Nueva acción" : "Nueva pieza"} onCerrar={() => { setForm(null); setError(null); }}>
          {form.ent === "accion"
            ? <AccionForm v={form.v} acciones={acciones} mediosPlan={mediosPlan} responsables={responsables} guardando={guardando} error={error}
                onGuardar={(v) => guardar(v.id ? "PATCH" : "POST", { entidad: "accion", ...v })}
                onBorrar={form.v.id ? async () => { if (confirm("¿Borrar la acción y todas sus piezas?") && await guardar("DELETE", { entidad: "accion", id: form.v.id })) setAbierta(null); } : undefined} />
            : <PiezaForm v={form.v} responsables={responsables} guardando={guardando} error={error}
                onGuardar={(v) => guardar(v.id ? "PATCH" : "POST", { entidad: "pieza", ...v })}
                onBorrar={form.v.id ? () => { if (confirm("¿Borrar la pieza?")) void guardar("DELETE", { entidad: "pieza", id: form.v.id }); } : undefined} />}
        </Modal>
      )}
    </div>
  );
}

// ───────────────────────── Plan anual (Gantt) ─────────────────────────
/** Foto chiquita de un lanzamiento; sin foto, la inicial. También marca a los contenidos conectados. */
function Miniatura({ a, color }: { a: Pick<Accion, "nombre" | "imagen">; color: string }) {
  return a.imagen
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={a.imagen} alt="" className="h-6 w-6 shrink-0 rounded object-cover ring-1 ring-slate-200" />
    : <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-[10px] font-bold text-white" style={{ background: color }}>{a.nombre.slice(0, 2).toUpperCase()}</span>;
}

function Gantt({ anio, acciones, bgt, offPct, onAbrir }: { anio: number; acciones: Accion[]; bgt: number[]; offPct: number[]; onAbrir: (id: string) => void }) {
  const desde = `${anio}-01-01`, hasta = `${anio}-12-31`;
  const meses = MES.map((_, i) => `${anio}-${String(i + 1).padStart(2, "0")}-01`);
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set());
  const caja = useRef<HTMLDivElement>(null);
  const [lineas, setLineas] = useState<{ d: string; color: string }[]>([]);
  const hoy = hoyISO();
  const xHoy = hoy >= desde && hoy <= hasta ? pos(hoy, desde, hasta) : null;
  const colorLanz = tipoDe("lanzamiento").color;
  const pares = acciones.flatMap((a) => { const l = lanzamientoDe(a, acciones); return l ? [[l.id, a.id] as const] : []; });

  // Línea de cada lanzamiento (arriba) a sus contenidos (abajo), cuando las dos filas están abiertas.
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => {
      const base = el.getBoundingClientRect();
      const r = (id: string) => el.querySelector(`[data-bar="${id}"]`)?.getBoundingClientRect();
      setLineas(pares.flatMap(([lid, cid]) => {
        const l = r(lid), c = r(cid);
        if (!l || !c) return [];
        const x1 = l.left - base.left + 3, y1 = l.bottom - base.top, x2 = c.left - base.left + 3, y2 = c.top - base.top, m = (y1 + y2) / 2;
        return [{ d: `M${x1},${y1} C${x1},${m} ${x2},${m} ${x2},${y2}`, color: colorLanz }];
      }));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abiertos, acciones]);

  const rejilla = (
    <div className="pointer-events-none absolute inset-0">
      {meses.map((m) => <div key={m} className="absolute inset-y-0 border-l border-slate-100" style={{ left: `${pos(m, desde, hasta) * 100}%` }} />)}
      {xHoy != null && <div className="absolute inset-y-0 border-l-2 border-red-400" style={{ left: `${xHoy * 100}%` }} />}
    </div>
  );
  const barra = (a: Accion, color: string, opacidad: number, marcar = false) => {
    const x0 = pos(a.inicio, desde, hasta), x1 = pos(a.fin, desde, hasta);
    return <div key={a.id} data-bar={marcar ? a.id : undefined} className="absolute top-2 h-5 rounded" style={{ left: `${x0 * 100}%`, width: `max(${(x1 - x0) * 100}%, 6px)`, background: color, opacity: opacidad }} />;
  };
  const col = "grid grid-cols-[230px_1fr]";
  const toggle = (id: string) => setAbiertos((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  return (
    <div ref={caja} className="relative rounded-lg border text-xs">
      <div className={`${col} border-b bg-muted/60 font-medium text-muted-foreground`}>
        <div className="px-2 py-1.5">{anio}</div>
        <div className="relative h-7">
          {meses.map((m, i) => <div key={m} className="absolute top-1.5 pl-1" style={{ left: `${pos(m, desde, hasta) * 100}%` }}>{MES[i]}</div>)}
        </div>
      </div>
      {TIPOS.map((t) => {
        const filas = acciones.filter((a) => a.tipo === t.id);
        if (!filas.length) return null;
        const abierto = abiertos.has(t.id);
        return (
          <div key={t.id}>
            <button type="button" onClick={() => toggle(t.id)} className={`${col} w-full border-b text-left hover:bg-slate-50`} aria-expanded={abierto}>
              <div className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: t.color }}>{abierto ? "▾" : "▸"} {t.label}</div>
              <div className="relative h-9">{rejilla}{filas.map((a) => barra(a, t.color, abierto ? 0.25 : 0.85))}</div>
            </button>
            {abierto && filas.map((a) => {
              const d = difusion(a.piezas);
              const ref = a.tipo === "lanzamiento" ? a : lanzamientoDe(a, acciones);
              const cat = a.categoria ?? ref?.categoria;
              return (
                <button key={a.id} type="button" onClick={() => onAbrir(a.id)} className={`${col} w-full border-b text-left hover:bg-slate-50`}>
                  <div className="flex items-center gap-1.5 truncate py-1 pl-5 pr-2 text-muted-foreground" title={a.nombre}>
                    {ref ? <Miniatura a={ref} color={colorLanz} /> : <span className="mx-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: t.color }} />}
                    <span className="truncate uppercase text-slate-700">{a.nombre}</span>
                    {cat && <span className="shrink-0 rounded border border-slate-200 px-1 text-[10px] text-slate-600">{cat === "Refrigeración" ? "Refri" : cat}</span>}
                    {d.organico && <span className="shrink-0 rounded bg-slate-100 px-1 text-[10px]">Orgánico</span>}
                    {d.pauta && <span className="shrink-0 rounded bg-slate-100 px-1 text-[10px]">Pauta</span>}
                  </div>
                  <div className="relative h-9">
                    {rejilla}
                    {barra(a, t.color, a.prioridad === "baja" ? 0.55 : 0.9, true)}
                    {t.id !== "consideracion" && a.piezas.filter((p) => p.salida).map((p) => (
                      <span key={p.id} title={`${p.nombre} · ${estadoDe(p.estado).label} · sale ${fmtF(p.salida)}`}
                        className="absolute top-3 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-white"
                        style={{ left: `${pos(p.salida!, desde, hasta) * 100}%`, background: estadoDe(p.estado).color }} />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        );
      })}
      {!acciones.length && <p className="p-4 text-sm text-muted-foreground">No hay acciones cargadas con estos filtros.</p>}
      <div className={`${col} border-t-2 bg-muted/40`}>
        <div className="px-2 py-1.5 font-semibold">Inversión Plan de Medios<div className="font-normal text-muted-foreground">Digital</div><div className="font-normal text-muted-foreground">Offline</div></div>
        <div className="relative h-14">
          {meses.map((m, i) => {
            const off = ((bgt[i] ?? 0) * (offPct[i] ?? 0)) / 100;
            return (
              <div key={m} className="absolute top-[22px] pl-1 tabular-nums leading-4" style={{ left: `${pos(m, desde, hasta) * 100}%` }}>
                <div className="font-semibold">{M((bgt[i] ?? 0) - off)}</div>
                <div className="font-semibold text-slate-500">{M(off)}</div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap gap-3 border-t px-2 py-1.5 text-[11px] text-muted-foreground">
        <span>Tocá un título para ver sus acciones · la misma foto y la línea punteada unen cada lanzamiento con sus contenidos · puntos = salida de cada pieza</span>
        <span className="flex items-center gap-1"><span className="h-3 border-l-2 border-red-400" />Hoy</span>
      </div>
      <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        {lineas.map((l, i) => <path key={i} d={l.d} fill="none" stroke={l.color} strokeWidth={1.5} strokeDasharray="4 3" opacity={0.7} />)}
      </svg>
    </div>
  );
}

// ───────────────────────── Calendario del mes ─────────────────────────
type PiezaCon = Pieza & { accion: Accion };

function Calendario({ anio, acciones, piezas, onAbrir }: { anio: number; acciones: Accion[]; piezas: PiezaCon[]; onAbrir: (id: string) => void }) {
  const opciones = [...MES.map((_, i) => `${anio}-${String(i + 1).padStart(2, "0")}`)];
  const actual = hoyISO().slice(0, 7);
  const [mes, setMes] = useState(opciones.includes(actual) ? actual : opciones[0]!);
  const ini = `${mes}-01`;
  const finD = new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5, 7), 0)).toISOString().slice(0, 10);
  const semanas: string[] = [];
  for (let s = lunes(ini); s <= finD; s = new Date(Date.parse(s) + 7 * 86400000).toISOString().slice(0, 10)) semanas.push(s);
  const semDe = (f: string) => lunes(f);
  const activas = acciones.filter((a) => a.inicio <= finD && a.fin >= ini);
  const enMes = piezas.filter((p) => p.salida && p.salida >= semanas[0]! && semDe(p.salida) <= semanas[semanas.length - 1]!);
  const canales = [...CANALES, ...new Set(enMes.map((p) => p.canal).filter((c) => !(CANALES as readonly string[]).includes(c)))];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <select className="rounded border bg-background px-2 py-1 text-sm" value={mes} onChange={(e) => setMes(e.target.value)}>
          {opciones.map((o) => <option key={o} value={o}>{MES[+o.slice(5, 7) - 1]} {o.slice(0, 4)}</option>)}
        </select>
        <span className="text-xs text-muted-foreground">En curso este mes:</span>
        {activas.map((a) => (
          <button key={a.id} type="button" onClick={() => onAbrir(a.id)} className="rounded-full px-2 py-0.5 text-xs text-white" style={{ background: tipoDe(a.tipo).color }}>{a.nombre}</button>
        ))}
      </div>
      <div className="rounded-lg border">
        <table className="w-full table-fixed text-xs" data-noexcel>
          <thead className="bg-muted/60 text-muted-foreground">
            <tr><th className="w-36 px-2 py-1.5 text-left font-medium">Canal</th>{semanas.map((s) => <th key={s} className="px-2 py-1.5 text-left font-medium">Semana del {fmtF(s)}</th>)}</tr>
          </thead>
          <tbody>
            {canales.map((c) => (
              <tr key={c} className="border-t align-top">
                <td className="px-2 py-1.5 font-medium">{c}</td>
                {semanas.map((s) => (
                  <td key={s} className="space-y-1 px-1 py-1">
                    {enMes.filter((p) => p.canal === c && semDe(p.salida!) === s).map((p) => (
                      <button key={p.id} type="button" onClick={() => onAbrir(p.accion.id)} className="block w-full rounded border-l-4 bg-white px-1.5 py-1 text-left shadow-sm hover:bg-slate-50" style={{ borderLeftColor: tipoDe(p.accion.tipo).color }}>
                        <div className="truncate font-medium" title={p.nombre}>{p.nombre}</div>
                        <div className="truncate text-[11px] text-muted-foreground">{p.accion.nombre} · {fmtF(p.salida)}</div>
                        <div className="mt-0.5 flex items-center gap-1 text-[11px]"><span className="h-2 w-2 rounded-full" style={{ background: estadoDe(p.estado).color }} />{estadoDe(p.estado).label}{p.responsable ? ` · ${p.responsable}` : ""}</div>
                      </button>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ───────────────────────── Producción (por estado) ─────────────────────────
function Produccion({ piezas, editor, onAbrir, onEstado }: { piezas: PiezaCon[]; editor: boolean; onAbrir: (id: string) => void; onEstado: (p: Pieza, e: string) => void }) {
  const hoy = hoyISO();
  const orden = (a: PiezaCon, b: PiezaCon) => (a.entrega ?? a.salida ?? "9999").localeCompare(b.entrega ?? b.salida ?? "9999");
  return (
    <div className="grid gap-3 lg:grid-cols-5">
      {ESTADOS.map((e) => {
        const lista = piezas.filter((p) => p.estado === e.id).sort(orden);
        return (
          <div key={e.id} className="rounded-lg border bg-muted/30">
            <div className="flex items-center gap-2 border-b px-2 py-1.5 text-sm font-semibold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: e.color }} />{e.label}<span className="ml-auto text-xs font-normal text-muted-foreground">{lista.length}</span></div>
            <div className="max-h-[70vh] space-y-2 overflow-y-auto p-2">
              {lista.map((p) => {
                const venc = vencida(p, hoy);
                const pronto = !venc && p.entrega && e.id !== "aprobada" && e.id !== "al_aire" && diasA(p.entrega, hoy) <= 7;
                return (
                  <div key={p.id} className={`rounded border bg-white p-2 text-xs shadow-sm ${venc ? "border-red-300" : ""}`}>
                    <button type="button" onClick={() => onAbrir(p.accion.id)} className="block w-full text-left">
                      <div className="font-medium">{p.nombre}</div>
                      <div className="text-muted-foreground">{p.accion.nombre} · {p.canal}{p.formato ? ` · ${p.formato}` : ""}</div>
                    </button>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      <span className={`rounded px-1.5 py-0.5 ${PRIO_CLS[p.prioridad]}`}>{p.prioridad}</span>
                      <span className={venc ? "font-semibold text-red-700" : pronto ? "font-semibold text-amber-700" : "text-muted-foreground"}>
                        entrega {fmtF(p.entrega)}{venc ? " · vencida" : ""}
                      </span>
                      <span className="text-muted-foreground">· sale {fmtF(p.salida)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-1">
                      <span className="truncate text-muted-foreground">{p.responsable ?? "Sin responsable"}</span>
                      {editor && (
                        <select className="ml-auto rounded border bg-background px-1 py-0.5" value={p.estado} onChange={(ev) => onEstado(p, ev.target.value)}>
                          {ESTADOS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                        </select>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ───────────────────────── Detalle y formularios ─────────────────────────
function Modal({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onCerrar}>
      <div className="h-full w-full max-w-2xl overflow-y-auto bg-background p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start gap-2"><h3 className="text-lg font-semibold">{titulo}</h3><button type="button" onClick={onCerrar} className="ml-auto text-muted-foreground">✕</button></div>
        {children}
      </div>
    </div>
  );
}

function AccionDetalle({ a, editor, onEditar, onNuevaPieza, onPieza }: { a: Accion; editor: boolean; onEditar: () => void; onNuevaPieza: () => void; onPieza: (p: Pieza) => void }) {
  const hoy = hoyISO();
  return (
    <div className="space-y-3 text-sm">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded px-2 py-0.5 text-white" style={{ background: tipoDe(a.tipo).color }}>{tipoDe(a.tipo).label}</span>
        <span className={`rounded px-2 py-0.5 ${PRIO_CLS[a.prioridad]}`}>Prioridad {a.prioridad}</span>
        <span>{fmtF(a.inicio)}/{a.inicio.slice(2, 4)} → {fmtF(a.fin)}/{a.fin.slice(2, 4)}</span>
        {a.categoria && <span>· {a.categoria}</span>}{a.producto && <span>· {a.producto}</span>}{a.responsable && <span>· {a.responsable}</span>}
      </div>
      {a.medios.length > 0 && <p className="text-xs text-muted-foreground">Medios del plan: {a.medios.join(", ")}</p>}
      {a.notas && <p className="whitespace-pre-wrap text-xs">{a.notas}</p>}
      {editor && <div className="flex gap-2"><button type="button" onClick={onEditar} className="rounded border px-3 py-1 text-xs">Editar acción</button><button type="button" onClick={onNuevaPieza} className="rounded bg-slate-900 px-3 py-1 text-xs text-white">+ Pieza</button></div>}
      <table className="w-full text-xs" data-noexcel>
        <thead className="text-muted-foreground"><tr className="border-b"><th className="py-1 text-left font-medium">Pieza</th><th className="text-left font-medium">Canal</th><th className="text-left font-medium">Entrega</th><th className="text-left font-medium">Sale</th><th className="text-left font-medium">Responsable</th><th className="text-left font-medium">Estado</th></tr></thead>
        <tbody>
          {a.piezas.map((p) => (
            <tr key={p.id} className={`border-b ${editor ? "cursor-pointer hover:bg-slate-50" : ""}`} onClick={() => editor && onPieza(p)}>
              <td className="py-1">{p.nombre}{p.link && <> · <a href={p.link} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-blue-700 underline">archivo</a></>}</td>
              <td>{p.canal}{p.formato ? ` · ${p.formato}` : ""}</td>
              <td className={vencida(p, hoy) ? "font-semibold text-red-700" : ""}>{fmtF(p.entrega)}</td>
              <td>{fmtF(p.salida)}</td>
              <td>{p.responsable ?? "—"}</td>
              <td><span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: estadoDe(p.estado).color }} />{estadoDe(p.estado).label}</span></td>
            </tr>
          ))}
          {!a.piezas.length && <tr><td colSpan={6} className="py-2 text-muted-foreground">Todavía no tiene piezas.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-0.5"><span className="text-xs text-muted-foreground">{label}</span>{children}</label>;
}

function Acciones({ guardando, error, onBorrar }: { guardando: boolean; error: string | null; onBorrar?: () => void }) {
  return (
    <div className="flex items-center gap-2 pt-2">
      <button type="submit" disabled={guardando} className="rounded bg-slate-900 px-4 py-1.5 text-sm text-white disabled:opacity-50">{guardando ? "Guardando…" : "Guardar"}</button>
      {onBorrar && <button type="button" onClick={onBorrar} className="text-sm text-red-700">Borrar</button>}
      {error && <span className="text-sm text-red-700">{error}</span>}
    </div>
  );
}

function AccionForm({ v: v0, acciones, mediosPlan, responsables, guardando, error, onGuardar, onBorrar }: {
  v: Partial<Accion>; acciones: Accion[]; mediosPlan: string[]; responsables: string[]; guardando: boolean; error: string | null; onGuardar: (v: Partial<Accion>) => void; onBorrar?: () => void;
}) {
  const [v, setV] = useState(v0);
  const set = (p: Partial<Accion>) => setV((x) => ({ ...x, ...p }));
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); onGuardar(v); }}>
      <Campo label="Nombre"><input className={input} value={v.nombre ?? ""} onChange={(e) => set({ nombre: e.target.value })} required /></Campo>
      <div className="grid grid-cols-2 gap-2">
        <Campo label="Tipo"><select className={input} value={v.tipo} onChange={(e) => set({ tipo: e.target.value as TipoAccion })}>{TIPOS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></Campo>
        <Campo label="Prioridad"><select className={input} value={v.prioridad} onChange={(e) => set({ prioridad: e.target.value as Prioridad })}>{PRIORIDADES.map((p) => <option key={p}>{p}</option>)}</select></Campo>
        <Campo label="Inicio"><input type="date" className={input} value={v.inicio ?? ""} onChange={(e) => set({ inicio: e.target.value })} required /></Campo>
        <Campo label="Fin"><input type="date" className={input} value={v.fin ?? ""} onChange={(e) => set({ fin: e.target.value })} required /></Campo>
        <Campo label="Categoría"><select className={input} value={v.categoria ?? ""} onChange={(e) => set({ categoria: e.target.value || null })}><option value="">—</option>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select></Campo>
        {v.tipo === "lanzamiento"
          ? <Campo label="Producto / modelo"><input className={input} value={v.producto ?? ""} onChange={(e) => set({ producto: e.target.value })} /></Campo>
          : <Campo label="Lanzamiento relacionado">
              <select className={input} value={v.producto ?? ""} onChange={(e) => set({ producto: e.target.value || null })}>
                <option value="">—</option>
                {acciones.filter((l) => l.tipo === "lanzamiento").map((l) => <option key={l.id} value={l.producto ?? l.nombre}>{l.nombre}</option>)}
              </select>
            </Campo>}
      </div>
      {v.tipo === "lanzamiento" && <Foto v={v} onChange={(imagen) => set({ imagen })} />}
      <Campo label="Responsable"><Responsable value={v.responsable ?? ""} opciones={responsables} onChange={(r) => set({ responsable: r })} /></Campo>
      {mediosPlan.length > 0 && (
        <Campo label="Medios del Plan de Medios que usa">
          <div className="flex flex-wrap gap-1">
            {mediosPlan.map((m) => {
              const on = (v.medios ?? []).includes(m);
              return <button key={m} type="button" onClick={() => set({ medios: on ? (v.medios ?? []).filter((x) => x !== m) : [...(v.medios ?? []), m] })} className={`rounded-full border px-2 py-0.5 text-xs ${on ? "border-slate-900 bg-slate-900 text-white" : ""}`}>{m}</button>;
            })}
          </div>
        </Campo>
      )}
      <Campo label="Notas"><textarea className={input} rows={3} value={v.notas ?? ""} onChange={(e) => set({ notas: e.target.value })} /></Campo>
      <Acciones guardando={guardando} error={error} onBorrar={onBorrar} />
    </form>
  );
}

function Foto({ v, onChange }: { v: Partial<Accion>; onChange: (url: string | null) => void }) {
  const [subiendo, setSubiendo] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function subir(f: File) {
    setSubiendo(true); setErr(null);
    try {
      const r = await fetch("/api/contenido/calendario/upload-url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: v.id ?? "comunicacion", kind: "imagen", filename: f.name }) });
      const j = (await r.json()) as { ok?: boolean; uploadUrl?: string; publicUrl?: string; error?: string };
      if (!j.ok || !j.uploadUrl || !j.publicUrl) throw new Error(j.error ?? "No se pudo subir");
      const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
      const put = await fetch(j.uploadUrl, { method: "PUT", headers: { apikey: anon, Authorization: `Bearer ${anon}`, "Content-Type": f.type || "image/jpeg", "x-upsert": "true" }, body: f });
      if (!put.ok) throw new Error(`Error ${put.status} al subir`);
      onChange(j.publicUrl);
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); }
    finally { setSubiendo(false); }
  }
  return (
    <Campo label="Foto del producto">
      <div className="flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {v.imagen && <img src={v.imagen} alt="" className="h-12 w-12 rounded object-cover ring-1 ring-slate-200" />}
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={subiendo} className="text-xs" onChange={(e) => { const f = e.target.files?.[0]; if (f) void subir(f); }} />
        {v.imagen && <button type="button" className="text-xs text-red-700" onClick={() => onChange(null)}>Quitar</button>}
        {subiendo && <span className="text-xs text-muted-foreground">Subiendo…</span>}
      </div>
      {err && <p className="text-xs text-red-700">{err}</p>}
    </Campo>
  );
}

function PiezaForm({ v: v0, responsables, guardando, error, onGuardar, onBorrar }: {
  v: Partial<Pieza>; responsables: string[]; guardando: boolean; error: string | null; onGuardar: (v: Partial<Pieza>) => void; onBorrar?: () => void;
}) {
  const [v, setV] = useState(v0);
  const set = (p: Partial<Pieza>) => setV((x) => ({ ...x, ...p }));
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); onGuardar(v); }}>
      <Campo label="Nombre de la pieza"><input className={input} value={v.nombre ?? ""} onChange={(e) => set({ nombre: e.target.value })} placeholder="Ej.: Spot TV 20″, Reel Marcelino 1, Placa OOH" required /></Campo>
      <div className="grid grid-cols-2 gap-2">
        <Campo label="Canal"><select className={input} value={v.canal} onChange={(e) => set({ canal: e.target.value })}>{CANALES.map((c) => <option key={c}>{c}</option>)}</select></Campo>
        <Campo label="Formato"><input className={input} value={v.formato ?? ""} onChange={(e) => set({ formato: e.target.value })} placeholder="Video 9:16, 20″, 1080×1080…" /></Campo>
        <Campo label="Entrega (lista para aprobar)"><input type="date" className={input} value={v.entrega ?? ""} onChange={(e) => set({ entrega: e.target.value || null })} /></Campo>
        <Campo label="Salida (al aire / publicación)"><input type="date" className={input} value={v.salida ?? ""} onChange={(e) => set({ salida: e.target.value || null })} /></Campo>
        <Campo label="Estado"><select className={input} value={v.estado} onChange={(e) => set({ estado: e.target.value as Pieza["estado"] })}>{ESTADOS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></Campo>
        <Campo label="Prioridad"><select className={input} value={v.prioridad} onChange={(e) => set({ prioridad: e.target.value as Prioridad })}>{PRIORIDADES.map((p) => <option key={p}>{p}</option>)}</select></Campo>
      </div>
      <Campo label="Responsable"><Responsable value={v.responsable ?? ""} opciones={responsables} onChange={(r) => set({ responsable: r })} /></Campo>
      <Campo label="Link al archivo (SharePoint, Drive…)"><input className={input} value={v.link ?? ""} onChange={(e) => set({ link: e.target.value })} placeholder="https://…" /></Campo>
      <Campo label="Notas"><textarea className={input} rows={3} value={v.notas ?? ""} onChange={(e) => set({ notas: e.target.value })} /></Campo>
      <Acciones guardando={guardando} error={error} onBorrar={onBorrar} />
    </form>
  );
}

function Responsable({ value, opciones, onChange }: { value: string; opciones: string[]; onChange: (v: string) => void }) {
  return (
    <>
      <input className={input} list="com-responsables" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Persona o agencia" />
      <datalist id="com-responsables">{opciones.map((o) => <option key={o} value={o} />)}</datalist>
    </>
  );
}
