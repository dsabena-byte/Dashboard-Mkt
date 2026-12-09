"use client";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ETAPAS, MESES, conceptosDeCuenta, etapaDe, normTxt, parseMonto, plantillaPresupuesto, tipoDeVersion, type Etapa,
  type ItemCatalogo, type Linea, type LineaIn, type Tc, type Version,
} from "@/lib/presupuesto-core";

// Carga del presupuesto desde el tablero (/funnel/carga). Secciones: Seguimiento de Gastos (gasto real, renglón por renglón) ·
// Cargar presupuesto (BGT/4+8/8+4 entero por planilla, solo editores) · Tipos de cambio · Historial. Todo pasa por
// /api/presupuesto y queda en el historial.

type Seccion = "real" | "presupuesto" | "tc" | "facturacion" | "inflacion" | "historial";
interface Datos { usuario: { email: string; editor: boolean; puedeReal: boolean }; versiones: Version[]; tcs: Tc[]; catalogo: ItemCatalogo[]; lineas: Linea[]; facturacion?: { mes: string; facturacion: number }[]; inflacion?: { version: string; mes: number; pct: number; fuente: string | null }[] }
interface Movimiento { id: number; at: string; usuario: string | null; entidad: string; accion: string; version: string | null; clave: string | null; antes: Record<string, unknown> | null; despues: Record<string, unknown> | null }

const selectCls = "rounded-lg border bg-card px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30";
const inputCls = "w-full rounded-md border bg-card px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30";
const btnPri = "rounded bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50";
const btn = "rounded border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-50";
const MES_CAP = MESES.map((m) => m.charAt(0) + m.slice(1).toLowerCase());
const ars = (n: number) => `$ ${Math.round(n).toLocaleString("es-AR")}`;
const zebra = (i: number) => (i % 2 ? "bg-sky-50" : "bg-slate-50"); // filas alternadas: gris suave / celeste suave
const usdTxt = (n: number | null) => (n == null ? "falta TC" : `US$ ${Math.round(n).toLocaleString("es-AR")}`);

async function api<T>(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 45_000);
  try {
    const res = await fetch(url, { cache: "no-store", ...init, signal: ctl.signal, headers: init?.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : undefined });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok && !data.error) data.error = `El servidor respondió ${res.status}. Probá de nuevo en un rato.`;
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    const msg = e instanceof Error && e.name === "AbortError" ? "Tardó demasiado en responder. Recargá la página." : "No hay conexión con el servidor. Recargá la página.";
    return { ok: false, status: 0, data: { error: msg } as T & { error?: string } };
  } finally { clearTimeout(t); }
}

export function CargaPresupuesto() {
  const router = useRouter();
  const [seccion, setSeccion] = useState<Seccion>("real");
  const [version, setVersion] = useState("");
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async (v: string) => {
    setCargando(true);
    const r = await api<Datos>(`/api/presupuesto?version=${encodeURIComponent(v)}`);
    setCargando(false);
    if (!r.ok) { setError(r.data.error ?? "No se pudo cargar."); return; }
    setError(null);
    setDatos(r.data);
    if (!v) {
      const real = r.data.versiones.filter((x) => x.tipo === "REAL").sort((a, b) => b.anio - a.anio)[0];
      if (real) { setVersion(real.nombre); void cargar(real.nombre); } else setVersion(`REAL ${new Date().getFullYear()}`);
    }
  }, []);
  useEffect(() => { void cargar(""); }, [cargar]);

  const recargar = useCallback(async () => { await cargar(version); router.refresh(); }, [cargar, version, router]);

  if (error) return <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{error}</div>;
  if (!datos) return <div className="text-sm text-muted-foreground">Cargando…</div>;

  const editor = datos.usuario.editor;
  // Sin nada cargado todavía: el gasto real del año en curso se crea con el primer renglón.
  const anioHoy = new Date().getFullYear();
  const versiones: Version[] = datos.versiones.some((v) => v.nombre === `REAL ${anioHoy}`)
    ? datos.versiones : [{ nombre: `REAL ${anioHoy}`, tipo: "REAL", anio: anioHoy, cerrada: false }, ...datos.versiones];
  const datosUI = { ...datos, versiones };
  const secciones: { key: Seccion; label: string }[] = [
    { key: "real", label: "Seguimiento de Gastos" },
    ...(editor ? [{ key: "presupuesto" as const, label: "Cargar presupuesto" }] : []),
    { key: "tc", label: "Tipos de cambio" },
    { key: "facturacion", label: "Facturación" },
    { key: "inflacion", label: "Inflación" },
    { key: "historial", label: "Historial de cambios" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {secciones.map((s) => (
          <button key={s.key} type="button" onClick={() => setSeccion(s.key)}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${seccion === s.key ? "border-foreground bg-foreground text-background" : "border-border bg-card text-muted-foreground hover:bg-muted"}`}>
            {s.label}
          </button>
        ))}
        <span className="ml-auto self-center text-[11px] text-muted-foreground">
          {datos.usuario.email} · {editor ? "puede cargar gastos reales, presupuestos y tipos de cambio" : "puede cargar gastos reales"}
        </span>
      </div>

      {seccion === "real" && version && (
        <Gastos datos={datosUI} version={version} cargando={cargando}
          onVersion={(v) => { setVersion(v); void cargar(v); }} onCambio={recargar} />
      )}
      {seccion === "presupuesto" && editor && <CargarPresupuesto datos={datosUI} onCambio={recargar} />}
      {seccion === "tc" && (
        <PorVersion datos={datosUI} onCambio={recargar} endpoint="/api/presupuesto/tc" campo="tc" tipos={["BGT", "4+8", "8+4"]}
          valores={datosUI.tcs.map((t) => ({ version: t.version, mes: t.mes, v: t.tc }))}
          fmt={(n) => n.toLocaleString("es-AR", { maximumFractionDigits: 2 })} parse={parseMonto} valido={(v) => v > 0} ejemplo="1.522,50"
          resumen={{ label: "Prom.", calc: (v) => v.reduce((a, b) => a + b, 0) / v.length }}
          intro="Pesos por dólar de cada presupuesto y mes (los pasa finanzas). Los dólares = pesos ÷ este valor." />
      )}
      {seccion === "facturacion" && (
        <GrillaMensual editor={datosUI.usuario.editor} onCambio={recargar} endpoint="/api/presupuesto/facturacion" campo="facturacion"
          valores={(datosUI.facturacion ?? []).map((f) => ({ mes: f.mes, v: f.facturacion }))} etiquetaAnio="Año (USD)" vacio="Todavía no hay facturación cargada."
          fmt={(n) => Math.round(n).toLocaleString("es-AR")} parse={parseMonto} valido={(v) => v > 0} ejemplo="17.603.000"
          intro={<>Facturación real de la empresa por mes, en <b>dólares</b>. La usa el indicador Inversión / Facturación del tablero.</>} />
      )}
      {seccion === "inflacion" && (
        <PorVersion datos={datosUI} onCambio={recargar} endpoint="/api/presupuesto/inflacion" campo="pct" tipos={["BGT", "4+8", "8+4", "REAL"]}
          valores={(datosUI.inflacion ?? []).map((f) => ({ version: f.version, mes: f.mes, v: f.pct }))}
          fmt={(n) => `${n.toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}%`} parse={parsePct} valido={(v) => v > -50 && v < 100} ejemplo="2,0"
          resumen={{ label: "Acum.", calc: (v) => (v.reduce((f, x) => f * (1 + x / 100), 1) - 1) * 100 }}
          intro="Inflación mensual en % de cada presupuesto (BGT, 4+8, 8+4) y la REAL, para compararlas. La REAL la carga sola el INDEC cuando publica (IPC nivel general nacional). Sirve para planificar (ej. ajustes de OOH en el Plan de Medios anual); no corrige montos de los tableros." />
      )}
      {seccion === "historial" && <Historial versiones={datos.versiones} />}
    </div>
  );
}

// ======================================================================= Gastos
const VACIA = (version: string): LineaIn => ({
  version, mes: new Date().getMonth() + 1, ceco: "W014402001", cuenta: "", nombre_cta: "", concepto: "", nro_proveedor: null, proveedor: null,
  detalle: null, solped: null, oc: null, nro_recepcion: null, nro_doc_contable: null, fecha_contabilizacion: null, factura: null, provision: null, ars: 0,
});

function Gastos({ datos, version, cargando, onVersion, onCambio }: {
  datos: Datos; version: string; cargando: boolean; onVersion: (v: string) => void; onCambio: () => Promise<void>;
}) {
  const v = datos.versiones.find((x) => x.nombre === version);
  const puede = !!v && !v.cerrada && (v.tipo === "REAL" ? datos.usuario.puedeReal : datos.usuario.editor);
  const formRef = useRef<HTMLDivElement>(null);
  const editar = (l: Linea) => { setEditando(l); requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })); };
  const tcMes = useMemo(() => new Map(datos.tcs.filter((t) => t.version === version).map((t) => [t.mes, t.tc])), [datos.tcs, version]);
  const [filtros, setFiltros] = useState<Record<string, Filtro>>({});
  const [ocultas, setOcultas] = useState<string[]>([]);
  useEffect(() => { try { setOcultas(JSON.parse(localStorage.getItem(OCULTAS_KEY) ?? "[]")); } catch { /* sin preferencia guardada */ } }, []);
  const cambiarOcultas = (o: string[]) => { setOcultas(o); try { localStorage.setItem(OCULTAS_KEY, JSON.stringify(o)); } catch { /* navegador sin storage */ } };
  const cols = COLS.filter((c) => !ocultas.includes(c.key));
  // El importe ($ / USD) va justo después de Detalle (o de la última columna visible antes de Solped si Detalle está oculta).
  const iDet = COLS.findIndex((c) => c.key === "detalle");
  const anclaMonto = [...cols].reverse().find((c) => COLS.indexOf(c) <= iDet)?.key ?? null;
  const [editando, setEditando] = useState<Linea | "nueva" | null>("nueva");
  const [nuevaN, setNuevaN] = useState(0);

  // Edición en la tabla (como Excel): cada celda se guarda sola al salir de ella; el renglón guardado reemplaza al de `datos`.
  const [locales, setLocales] = useState<Record<string, Linea>>({});
  useEffect(() => setLocales({}), [datos.lineas]);
  // Más nuevas primero: el servidor las da por mes y alta ascendentes → orden inverso (diciembre arriba, lo último cargado primero).
  const lineas = useMemo(() => datos.lineas.map((l) => locales[l.id] ?? l).reverse(), [datos.lineas, locales]);
  const [resaltada, setResaltada] = useState<string | null>(null);
  const filtradas = useMemo(() => lineas.filter((l) => COLS.every((c) => pasaFiltro(filtros[c.key], c.get(l)))), [lineas, filtros]);
  const hayFiltros = Object.values(filtros).some((f) => f.txt || f.sel);
  const usdDe = (l: Pick<Linea, "mes" | "ars">) => { const t = tcMes.get(l.mes); return t ? l.ars / t : null; };

  /** Guarda un cambio de celda. Devuelve el error (o null) para que la celda lo muestre y vuelva al valor anterior. */
  async function guardarCelda(l: Linea, patch: Partial<LineaIn>): Promise<string | null> {
    const r = await api<{ linea: Linea }>("/api/presupuesto/lineas", { method: "PATCH", body: JSON.stringify({ id: l.id, patch }) });
    if (!r.ok) return r.data.error ?? "No se pudo guardar.";
    setLocales((p) => ({ ...p, [l.id]: r.data.linea }));
    return null;
  }

  /** Copia un renglón (mismo presupuesto, cuenta, concepto, proveedor, detalle, Solped, OC, monto). La factura, la recepción y la
   *  contabilización quedan vacías: son de cada documento (y con la misma factura sería un duplicado). */
  async function copiar(l: Linea) {
    const { id: _id, origen: _o, created_at: _c, created_by: _cb, updated_at: _u, updated_by: _ub, ...campos } = l;
    const nueva = { ...campos, factura: null, nro_recepcion: null, fecha_contabilizacion: null, nro_doc_contable: null };
    const r = await api<{ creadas: Linea[] }>("/api/presupuesto/lineas", { method: "POST", body: JSON.stringify({ lineas: [nueva], force: true }) });
    if (!r.ok) { alert(r.data.error ?? "No se pudo copiar."); return; }
    setResaltada(r.data.creadas?.[0]?.id ?? null);
    await onCambio();
  }
  useEffect(() => {
    if (resaltada) document.getElementById(`linea-${resaltada}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [resaltada, lineas]);

  async function borrar(l: Linea) {
    if (!confirm(`¿Borrar el renglón de ${ars(l.ars)} (${l.proveedor ?? l.concepto})? Queda registrado en el historial.`)) return;
    const r = await api("/api/presupuesto/lineas", { method: "DELETE", body: JSON.stringify({ id: l.id }) });
    if (!r.ok) { alert(r.data.error ?? "No se pudo borrar."); return; }
    await onCambio();
  }

  async function exportar() {
    const XLSX = await import("xlsx");
    const aoa: unknown[][] = [["PRESUPUESTO", "CECO", "CUENTA", "NOMBRE CTA", "AÑO", "MES", "CONCEPTO", "NRO PROVEEDOR", "PROVEEDOR", "DETALLE", "SOLPED", "OC", "NRO RECEPCIÓN", "FECHA CONTABILIZACIÓN", "NRO DOC. CONTABLE", "FACTURA", "$", "USD", "PROVISIÓN", "CARGADO POR", "MODIFICADO"]];
    for (const l of filtradas) aoa.push([l.version, l.ceco, l.cuenta, l.nombre_cta, v?.anio, MESES[l.mes - 1], l.concepto, l.nro_proveedor, l.proveedor, l.detalle, l.solped, l.oc, l.nro_recepcion, l.fecha_contabilizacion, l.nro_doc_contable, l.factura, l.ars, usdDe(l), l.provision, l.created_by, l.updated_at?.slice(0, 10)]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), "Gastos");
    XLSX.writeFile(wb, `${version.replace(/[^a-z0-9+]+/gi, "-")}.xlsx`);
  }

  const thMonto = <th className="whitespace-nowrap px-1.5 py-2 text-right font-semibold">Importe $ / USD</th>;
  const tdMonto = (l: Linea) => (
    <td className="whitespace-nowrap px-1.5 py-1.5 text-right font-medium tabular-nums">
      <Celda col="ars" linea={l} catalogo={datos.catalogo} editable={puede} texto={ars(l.ars)} onGuardar={(p) => guardarCelda(l, p)} />
      <div className="text-[10px] text-muted-foreground">{usdTxt(usdDe(l))}</div>
    </td>
  );

  return (
    <section className="space-y-6">
      {v?.cerrada && <p className="text-xs text-muted-foreground">{v.nombre} está cerrada: se puede ver pero no modificar.</p>}
      {v && !v.cerrada && !puede && <p className="text-xs text-muted-foreground">Solo los editores del presupuesto pueden modificar {v.nombre}.</p>}

      {v && v.tipo !== "REAL" && <p className="text-xs text-muted-foreground">Los presupuestos (BGT, 4+8, 8+4) se cargan enteros desde <b>Cargar presupuesto</b>. Acá se puede corregir un renglón con ✎.</p>}
      {editando && puede && (editando !== "nueva" || v?.tipo === "REAL") && (
        <div ref={formRef}><FormLinea key={editando === "nueva" ? `nueva-${nuevaN}` : editando.id} datos={datos}
          inicial={editando === "nueva" ? VACIA(version) : editando} id={editando === "nueva" ? null : editando.id}
          onCerrar={() => setEditando(null)} onGuardado={async () => { if (editando === "nueva") setNuevaN((n) => n + 1); else setEditando("nueva"); await onCambio(); }} />
          {editando !== "nueva" && <button type="button" className="mt-1 text-[11px] text-red-600 hover:underline" onClick={async () => { await borrar(editando); setEditando("nueva"); }}>Borrar este renglón</button>}</div>
      )}
      {puede && v?.tipo === "REAL" && editando !== "nueva" && <button type="button" className={btnPri} onClick={() => setEditando("nueva")}>+ Cargar un gasto nuevo</button>}

      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2 border-t pt-4">
          <div>
            <h3 className="text-sm font-semibold">Seguimiento de Gastos</h3>
            <p className="text-xs text-muted-foreground">Todo lo cargado. Tocá cualquier celda para cambiarla: se guarda sola al salir (Enter o clic afuera; Esc deshace). ⧉ copia el renglón, 🗑 lo borra. Cada cambio queda en el historial.</p>
          </div>
          <button type="button" className="text-xs text-primary hover:underline disabled:opacity-50" onClick={exportar} disabled={!filtradas.length}>Descargar esta lista en Excel</button>
        </div>
<div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-muted-foreground">Ver<br />
          <select className={selectCls} value={version} onChange={(e) => { onVersion(e.target.value); setFiltros({}); }}>
            {["REAL", "BGT", "4+8", "8+4", "OTRO"].map((tipo) => {
              const vs = datos.versiones.filter((x) => x.tipo === tipo);
              return vs.length ? <optgroup key={tipo} label={tipo === "REAL" ? "Gasto real" : tipo === "OTRO" ? "Otros" : tipo}>{vs.map((x) => <option key={x.nombre} value={x.nombre}>{x.nombre}{x.cerrada ? " (cerrada)" : ""}</option>)}</optgroup> : null;
            })}
          </select>
        </label>
        <span className="pb-2 text-[11px] text-muted-foreground">Para filtrar, tocá ▾ en el título de cada columna (como en Excel).</span>
        <ColumnasMenu ocultas={ocultas} onChange={cambiarOcultas} />
        {hayFiltros && <button type="button" className="pb-2 text-xs text-primary hover:underline" onClick={() => setFiltros({})}>Quitar todos los filtros</button>}
        {cargando && <span className="pb-2 text-xs text-muted-foreground">actualizando…</span>}
      </div>

      <div className="rounded-lg border">
        {/* Ancho fijo: números con su ancho justo en una línea, los textos se reparten el resto y bajan de renglón → sin barra horizontal. */}
        <table className="w-full table-fixed text-[11px]">
          <colgroup>
            {!anclaMonto && <col style={{ width: "100px" }} />}
            {cols.map((c) => <Fragment key={c.key}><col style={c.w ? { width: c.w } : undefined} />{c.key === anclaMonto && <col style={{ width: "100px" }} />}</Fragment>)}
            <col style={{ width: "64px" }} />
          </colgroup>
          <thead className="bg-muted/50 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
            <tr>
              {!anclaMonto && thMonto}
              {cols.map((c) => (
                <Fragment key={c.key}>
                  <th className={`px-1.5 py-2 font-semibold ${c.num ? "whitespace-nowrap" : ""}`}>
                    <ColFiltro label={c.label} valores={lineas.map(c.get)} orden={c.orden} filtro={filtros[c.key]}
                      onChange={(f) => setFiltros((p) => ({ ...p, [c.key]: f }))} />
                  </th>
                  {c.key === anclaMonto && thMonto}
                </Fragment>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {filtradas.map((l, i) => (
              <tr key={l.id} id={`linea-${l.id}`}
                className={`border-t align-top hover:bg-amber-50/50 ${resaltada === l.id || (editando !== "nueva" && editando?.id === l.id) ? "bg-amber-50" : zebra(i)}`}>
                {!anclaMonto && tdMonto(l)}
                {cols.map((c) => (
                  <Fragment key={c.key}>
                    <td className={`px-1.5 py-1.5 ${c.num ? "overflow-hidden text-ellipsis whitespace-nowrap tabular-nums" : "break-words"}`} title={c.num ? c.get(l) : undefined}>
                      <Celda col={c.key} linea={l} catalogo={datos.catalogo} editable={puede} texto={c.get(l)} onGuardar={(p) => guardarCelda(l, p)} />
                    </td>
                    {c.key === anclaMonto && tdMonto(l)}
                  </Fragment>
                ))}
                <td className="whitespace-nowrap px-1 py-1.5 text-right">
                  {puede && <>
                    <button type="button" title="Copiar renglón" aria-label="Copiar renglón" className="px-0.5 text-sm text-primary hover:opacity-70" onClick={() => copiar(l)}>⧉</button>
                    <button type="button" title="Abrir el formulario completo (presupuesto, CECO…)" aria-label="Editar renglón en el formulario" className="px-0.5 text-sm text-primary hover:opacity-70" onClick={() => editar(l)}>✎</button>
                    <button type="button" title="Borrar renglón" aria-label="Borrar renglón" className="px-0.5 text-sm hover:opacity-70" onClick={() => borrar(l)}>🗑</button>
                  </>}
                </td>
              </tr>
            ))}
            {!filtradas.length && <tr><td colSpan={cols.length + 2} className="px-2 py-6 text-center text-muted-foreground">No hay renglones con estos filtros.</td></tr>}
          </tbody>
        </table>
      </div>
      </div>
    </section>
  );
}

// Columnas de la lista (orden de la planilla). get = texto que se ve y que se filtra.
// orden = cómo se ordenan los valores en el filtro (por defecto alfabético).
const COLS: { key: string; label: string; w: string; get: (l: Linea) => string; orden?: (v: string) => number; num?: boolean }[] = [
  { key: "mes", label: "Mes", w: "74px", get: (l) => MES_CAP[l.mes - 1] ?? "", orden: (v) => MES_CAP.indexOf(v) },
  { key: "cuenta", label: "Cuenta", w: "", get: (l) => l.nombre_cta },
  { key: "concepto", label: "Concepto", w: "", get: (l) => l.concepto },
  { key: "proveedor", label: "Proveedor", w: "", get: (l) => l.proveedor ?? l.nro_proveedor ?? "" },
  { key: "detalle", label: "Detalle", w: "", get: (l) => l.detalle ?? "" },
  { key: "solped", label: "Solped", w: "84px", get: (l) => l.solped ?? "", num: true },
  { key: "oc", label: "OC", w: "84px", get: (l) => l.oc ?? "", num: true },
  { key: "recepcion", label: "Recepción", w: "84px", get: (l) => l.nro_recepcion ?? "", num: true },
  { key: "contab", label: "Contabiliz.", w: "84px", get: (l) => (l.fecha_contabilizacion ? l.fecha_contabilizacion.split("-").reverse().join("/") : l.nro_doc_contable ? `doc ${l.nro_doc_contable}` : ""), num: true },
  { key: "factura", label: "Factura", w: "114px", get: (l) => l.factura ?? "", num: true },
  { key: "provision", label: "Prov.", w: "40px", get: (l) => l.provision ?? "", num: true },
];

interface Filtro { txt: string; sel: string[] | null }

/** Celda editable como en Excel: clic → editor; Enter o salir de la celda → guarda; Esc → deshace. Los selects guardan al elegir. */
function Celda({ col, linea, catalogo, editable, texto, onGuardar }: {
  col: string; linea: Linea; catalogo: ItemCatalogo[]; editable: boolean; texto: string; onGuardar: (p: Partial<LineaIn>) => Promise<string | null>;
}) {
  const [editando, setEditando0] = useState(false);
  const listo = useRef(false); // Enter guarda y desmonta el input; el blur que llega después no tiene que guardar otra vez
  const setEditando = (v: boolean) => { if (v) listo.current = false; setEditando0(v); };
  const [estado, setEstado] = useState<"" | "guardando" | "ok" | "error">("");
  const [error, setError] = useState<string | null>(null);
  async function guardar(p: Partial<LineaIn> | null) {
    if (listo.current) return;
    listo.current = true;
    setEditando(false);
    if (!p) return;
    setEstado("guardando"); setError(null);
    const e = await onGuardar(p);
    if (e) { setEstado("error"); setError(e); alert(e); return; }
    setEstado("ok"); setTimeout(() => setEstado(""), 1200);
  }
  const ver = <span className={estado === "guardando" ? "opacity-50" : estado === "ok" ? "rounded bg-emerald-100 px-0.5" : estado === "error" ? "text-red-600" : ""} title={error ?? undefined}>{texto || "—"}</span>;
  if (!editable) return ver;
  if (!editando) return <div className="-m-1 min-h-[1.4em] cursor-text rounded p-1 hover:bg-white hover:ring-1 hover:ring-primary/40" onClick={() => setEditando(true)}>{ver}</div>;

  const cls = "w-full min-w-[4rem] rounded border border-primary bg-white px-1 py-0.5 text-[11px] text-foreground outline-none";
  const teclas = (e: React.KeyboardEvent<HTMLInputElement>, alSalir: () => void) => {
    if (e.key === "Enter") { e.preventDefault(); alSalir(); }
    if (e.key === "Escape") { listo.current = true; setEditando(false); }
  };
  const sel = (valor: string, opciones: [string, string][], aPatch: (v: string) => Partial<LineaIn> | null) => (
    <select autoFocus className={cls} defaultValue={valor} onBlur={() => setEditando(false)} onKeyDown={(e) => { if (e.key === "Escape") setEditando(false); }}
      onChange={(e) => guardar(e.target.value === valor ? null : aPatch(e.target.value))}>
      {opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );
  const txt = (campo: keyof LineaIn, valor: string, extra?: (v: string) => Partial<LineaIn>) => {
    let ref: HTMLInputElement | null = null;
    const salir = () => { const v = (ref?.value ?? "").trim(); guardar(v === valor ? null : extra ? extra(v) : { [campo]: v || null }); };
    return <input autoFocus ref={(el) => { ref = el; }} className={cls} defaultValue={valor} onBlur={salir} onKeyDown={(e) => teclas(e, salir)} />;
  };

  switch (col) {
    case "mes": return sel(String(linea.mes), MES_CAP.map((m, i) => [String(i + 1), m]), (v) => ({ mes: Number(v) }));
    case "cuenta": {
      const cuentas = catalogo.filter((c) => c.tipo === "cuenta" && conceptosDeCuenta(c.clave));
      return sel(linea.cuenta, cuentas.map((c) => [c.clave, `${c.clave} · ${c.nombre}`]), (v) => {
        const c = cuentas.find((x) => x.clave === v);
        const validos = conceptosDeCuenta(v) ?? [];
        return { cuenta: v, nombre_cta: c?.nombre ?? "", concepto: validos.includes(linea.concepto) ? linea.concepto : validos[0] ?? "" };
      });
    }
    case "concepto": {
      const validos = conceptosDeCuenta(linea.cuenta) ?? [linea.concepto];
      return sel(linea.concepto, validos.map((c) => [c, c]), (v) => ({ concepto: v }));
    }
    case "provision": return sel(linea.provision ?? "", [["", "—"], ["SI", "SI"], ["NO", "NO"]], (v) => ({ provision: (v || null) as LineaIn["provision"] }));
    case "contab": {
      const valor = linea.fecha_contabilizacion ?? "";
      let ref: HTMLInputElement | null = null;
      const salir = () => { const v = ref?.value ?? ""; guardar(v === valor ? null : { fecha_contabilizacion: v || null }); };
      return <input type="date" autoFocus ref={(el) => { ref = el; }} className={cls} defaultValue={valor} onBlur={salir} onKeyDown={(e) => teclas(e, salir)} />;
    }
    case "proveedor": {
      const provs = catalogo.filter((c) => c.tipo === "proveedor");
      return txt("proveedor", linea.proveedor ?? "", (v) => {
        const hit = provs.find((p) => normTxt(p.nombre) === normTxt(v) || p.clave === v);
        return hit ? { proveedor: hit.nombre, nro_proveedor: hit.clave } : { proveedor: v || null };
      });
    }
    case "detalle": return txt("detalle", linea.detalle ?? "");
    case "solped": return txt("solped", linea.solped ?? "");
    case "oc": return txt("oc", linea.oc ?? "");
    case "recepcion": return txt("nro_recepcion", linea.nro_recepcion ?? "");
    case "factura": return txt("factura", linea.factura ?? "");
    case "ars": {
      const valor = String(linea.ars).replace(".", ",");
      let ref: HTMLInputElement | null = null;
      const salir = () => {
        const v = (ref?.value ?? "").trim();
        if (v === valor) return guardar(null);
        const m = parseMonto(v);
        if (m == null || m === 0) { listo.current = true; setEditando(false); alert("Cargá el monto en pesos (distinto de 0)."); return; }
        guardar({ ars: m });
      };
      return <input autoFocus inputMode="decimal" ref={(el) => { ref = el; }} className={`${cls} text-right tabular-nums`} defaultValue={valor} onBlur={salir} onKeyDown={(e) => teclas(e, salir)} />;
    }
    default: return ver;
  }
}
const OCULTAS_KEY = "inversion-gastos-columnas-ocultas";
const FORM_ABIERTO_KEY = "inversion-gastos-form-abierto";

/** Mostrar / ocultar columnas, como en Excel. Se recuerda en este navegador. */
function ColumnasMenu({ ocultas, onChange }: { ocultas: string[]; onChange: (o: string[]) => void }) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setAbierto(false); };
    document.addEventListener("mousedown", cerrar);
    return () => document.removeEventListener("mousedown", cerrar);
  }, [abierto]);
  return (
    <div ref={ref} className="relative pb-2">
      <button type="button" className="text-xs text-primary hover:underline" onClick={() => setAbierto((a) => !a)}>
        Columnas{ocultas.length ? ` (${ocultas.length} ocultas)` : ""} ▾
      </button>
      {abierto && (
        <div className="absolute left-0 top-full z-30 mt-1 w-56 space-y-1 rounded-lg border bg-card p-2 text-xs shadow-lg">
          {COLS.map((c) => (
            <label key={c.key} className="flex cursor-pointer items-center gap-1.5 rounded px-1 py-0.5 hover:bg-muted">
              <input type="checkbox" checked={!ocultas.includes(c.key)}
                onChange={() => onChange(ocultas.includes(c.key) ? ocultas.filter((k) => k !== c.key) : [...ocultas, c.key])} />
              {c.label}
            </label>
          ))}
          {ocultas.length > 0 && <button type="button" className="px-1 pt-1 text-primary hover:underline" onClick={() => onChange([])}>Mostrar todas</button>}
        </div>
      )}
    </div>
  );
}
const VACIO = "(vacías)";
function pasaFiltro(f: Filtro | undefined, valor: string): boolean {
  if (!f) return true;
  if (f.txt && !normTxt(valor).includes(normTxt(f.txt))) return false;
  return !f.sel || f.sel.includes(valor || VACIO);
}

/** Encabezado con filtro tipo Excel: buscar por texto + tildar valores. */
function ColFiltro({ label, valores, orden, filtro, onChange }: { label: string; valores: string[]; orden?: (v: string) => number; filtro?: Filtro; onChange: (f: Filtro) => void }) {
  const [abierto, setAbierto] = useState(false);
  const [busca, setBusca] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setAbierto(false); };
    document.addEventListener("mousedown", cerrar);
    return () => document.removeEventListener("mousedown", cerrar);
  }, [abierto]);
  const unicos = useMemo(() => [...new Set(valores.map((v) => v || VACIO))].sort((a, b) => (orden ? orden(a) - orden(b) : a.localeCompare(b, "es", { numeric: true }))), [valores, orden]);
  const visibles = unicos.filter((v) => !busca || normTxt(v).includes(normTxt(busca)));
  const f = filtro ?? { txt: "", sel: null };
  const activo = !!(f.txt || f.sel);
  const marcado = (v: string) => !f.sel || f.sel.includes(v);
  const toggle = (v: string) => {
    const base = f.sel ?? unicos;
    const sel = base.includes(v) ? base.filter((x) => x !== v) : [...base, v];
    onChange({ ...f, sel: sel.length === unicos.length ? null : sel });
  };
  // "Seleccionar todo" como en Excel: tilda o destilda los valores visibles (todos, o los que coinciden con la búsqueda).
  const todosVis = visibles.length > 0 && visibles.every(marcado);
  const algunoVis = visibles.some(marcado);
  // «Seleccionar todo» SIEMPRE tilda (los visibles); «Quitar filtro» destilda todo para elegir de cero (pedido del user, 9-dic).
  const marcarVisibles = (tildar: boolean) => {
    const base = f.sel ?? unicos;
    const sel = tildar ? [...new Set([...base, ...visibles])] : base.filter((v) => !visibles.includes(v));
    onChange({ ...f, sel: sel.length === unicos.length ? null : sel });
  };
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setAbierto((a) => !a)} className={`flex w-full items-center gap-1 text-left uppercase ${activo ? "text-primary" : ""}`}>
        <span className="truncate">{label}</span><span aria-hidden>{activo ? "▼" : "▾"}</span>
      </button>
      {abierto && (
        <div className="absolute left-0 top-full z-30 mt-1 w-64 space-y-2 rounded-lg border bg-card p-2 text-xs normal-case tracking-normal text-foreground shadow-lg">
          <input autoFocus className={inputCls} placeholder="Buscar…" value={busca}
            onChange={(e) => { setBusca(e.target.value); onChange({ ...f, txt: e.target.value }); }} />
          <div className="flex justify-between text-[11px]">
            <label className="flex cursor-pointer items-center gap-1.5 font-medium">
              <input type="checkbox" checked={todosVis} ref={(el) => { if (el) el.indeterminate = algunoVis && !todosVis; }} onChange={() => marcarVisibles(true)} />
              Seleccionar todo
            </label>
            <button type="button" className="text-primary hover:underline" onClick={() => marcarVisibles(false)}>Quitar filtro</button>
          </div>
          <div className="max-h-56 space-y-0.5 overflow-y-auto">
            {visibles.map((v) => (
              <label key={v} className="flex cursor-pointer items-start gap-1.5 rounded px-1 py-0.5 hover:bg-muted">
                <input type="checkbox" className="mt-0.5" checked={marcado(v)} onChange={() => toggle(v)} />
                <span className="break-words">{v}</span>
              </label>
            ))}
            {!visibles.length && <div className="px-1 text-muted-foreground">Sin coincidencias</div>}
          </div>
        </div>
      )}
    </div>
  );
}

const ETAPA_CLS: Record<Etapa, string> = { sin_datos: "bg-muted text-muted-foreground", solped: "bg-slate-100 text-slate-700", oc: "bg-blue-50 text-blue-800", factura: "bg-amber-50 text-amber-800", contabilizado: "bg-emerald-50 text-emerald-800" };
function EtapaChip({ e }: { e: Etapa }) {
  const label = e === "sin_datos" ? "—" : ETAPAS.find((x) => x.key === e)!.label;
  return <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold ${ETAPA_CLS[e]}`}>{label}</span>;
}

// ======================================================================= Formulario de un renglón
// Afuera del formulario: definido adentro se re-crea en cada render y los inputs pierden el foco al tipear.
function L({ t, children, w = "" }: { t: string; children: React.ReactNode; w?: string }) {
  return <label className={`text-[11px] font-medium text-muted-foreground ${w}`}>{t}<div className="mt-0.5">{children}</div></label>;
}
function FormLinea({ datos, inicial, id, onCerrar, onGuardado }: {
  datos: Datos; inicial: LineaIn; id: string | null; onCerrar: () => void; onGuardado: () => Promise<void>;
}) {
  const [f, setF] = useState<LineaIn>(inicial);
  const [montoTxt, setMontoTxt] = useState(inicial.ars ? String(inicial.ars).replace(".", ",") : "");
  const [guardando, setGuardando] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  // Plegable para ver mejor la tabla: editando un renglón arranca abierto; el de alta, como lo dejó la última vez (cerrado por defecto).
  const [abierto, setAbierto0] = useState(!!id);
  useEffect(() => { if (!id) try { setAbierto0(localStorage.getItem(FORM_ABIERTO_KEY) === "1"); } catch { /* sin storage */ } }, [id]);
  const setAbierto = (fn: (a: boolean) => boolean) => setAbierto0((a) => {
    const n = fn(a);
    if (!id) try { localStorage.setItem(FORM_ABIERTO_KEY, n ? "1" : "0"); } catch { /* sin storage */ }
    return n;
  });
  const set = <K extends keyof LineaIn>(k: K, val: LineaIn[K]) => setF((p) => ({ ...p, [k]: val }));
  const cat = (tipo: ItemCatalogo["tipo"]) => datos.catalogo.filter((c) => c.tipo === tipo);
  const cuentas = cat("cuenta"), conceptos = cat("concepto"), proveedores = cat("proveedor"), cecos = cat("ceco");
  // Cada cuenta tiene sus conceptos (CUENTA_CONCEPTOS); sin cuenta elegida, no se ofrece ninguno.
  const deCuenta = conceptosDeCuenta(f.cuenta);
  const conceptosOrd = !f.cuenta ? [] : deCuenta ? deCuenta.map((c) => ({ tipo: "concepto" as const, clave: c, nombre: c })) : conceptos;
  const provTxt = f.proveedor ?? "";
  const etapa = etapaDe(f);
  const tv = tipoDeVersion(f.version) ?? { tipo: "REAL" as const, anio: new Date().getFullYear() };
  const tipos = datos.usuario.editor ? (["REAL", "BGT", "4+8", "8+4"] as const) : (["REAL"] as const);
  const hoy = new Date().getFullYear();
  const anios = [...new Set([hoy - 1, hoy, hoy + 1, ...datos.versiones.map((v) => v.anio)])].sort((a, b) => b - a);
  const setVersion = (tipo: string, anio: number) => set("version", `${tipo} ${anio}`);

  function elegirProveedor(txt: string) {
    const t = normTxt(txt);
    const hit = proveedores.find((p) => normTxt(`${p.nombre} · ${p.clave}`) === t || normTxt(p.nombre) === t || p.clave === txt.trim());
    if (hit) setF((p) => ({ ...p, proveedor: hit.nombre, nro_proveedor: hit.clave }));
    else set("proveedor", txt || null);
  }

  async function guardar(force = false) {
    const monto = parseMonto(montoTxt);
    if (monto == null || monto === 0) { setMsg("Cargá el monto en pesos."); return; }
    setGuardando(true); setMsg(null);
    const linea = { ...f, ars: monto };
    const r = id
      ? await api<{ linea: Linea }>("/api/presupuesto/lineas", { method: "PATCH", body: JSON.stringify({ id, patch: linea }) })
      : await api<{ duplicados?: unknown[]; errores?: { error: string }[] }>("/api/presupuesto/lineas", { method: "POST", body: JSON.stringify({ lineas: [linea], force }) });
    setGuardando(false);
    if (r.status === 409 && !id && !force) {
      if (confirm("Ya hay un gasto con la misma factura, proveedor y monto. ¿Lo guardo igual?")) return guardar(true);
      return;
    }
    if (!r.ok) { setMsg((r.data as { errores?: { error: string }[] }).errores?.[0]?.error ?? r.data.error ?? "No se pudo guardar."); return; }
    await onGuardado();
  }

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
      <button type="button" className="flex w-full items-center justify-between text-left text-sm font-semibold" onClick={() => setAbierto((a) => !a)} aria-expanded={abierto}>
        <span>{id ? `Editar renglón · ${f.version}` : "Cargar un gasto"}</span>
        <span className="text-xs font-normal text-primary">{abierto ? "Ocultar ▴" : "Desplegar ▾"}</span>
      </button>
      {abierto && <>
      {/* Mismo orden que la planilla de Seguimiento: presupuesto, CECO, cuenta, año, mes, concepto, proveedor, detalle,
          Solped, OC, recepción, contabilización, factura, $, provisión. */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {id && <L t="Presupuesto *">
          <select className={inputCls} value={tv.tipo === "OTRO" ? "REAL" : tv.tipo} onChange={(e) => setVersion(e.target.value, tv.anio)}>
            {tipos.map((t) => <option key={t} value={t}>{t === "REAL" ? "Real (gasto)" : t}</option>)}
          </select>
        </L>}
        <L t="CECO">
          <select className={inputCls} value={f.ceco} onChange={(e) => set("ceco", e.target.value)}>
            <option value="">—</option>
            {cecos.map((c) => <option key={c.clave} value={c.clave}>{c.clave}{c.nombre ? ` · ${c.nombre}` : ""}</option>)}
          </select>
        </L>
        <L t="Cuenta *" w="sm:col-span-2">
          <select className={inputCls} value={f.cuenta} onChange={(e) => {
            const c = cuentas.find((x) => x.clave === e.target.value);
            const validos = conceptosDeCuenta(e.target.value);
            setF((p) => ({ ...p, cuenta: e.target.value, nombre_cta: c?.nombre ?? p.nombre_cta,
              concepto: validos ? (validos.includes(p.concepto) ? p.concepto : validos.length === 1 ? validos[0]! : "") : p.concepto }));
          }}>
            <option value="">Elegí…</option>
            {cuentas.map((c) => <option key={c.clave} value={c.clave}>{c.clave} · {c.nombre}</option>)}
          </select>
        </L>
        <L t="Año *">
          <select className={inputCls} value={tv.anio} onChange={(e) => setVersion(tv.tipo === "OTRO" ? "REAL" : tv.tipo, Number(e.target.value))}>
            {anios.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </L>
        <L t="Mes *"><select className={inputCls} value={f.mes} onChange={(e) => set("mes", Number(e.target.value))}>{MES_CAP.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></L>
        <L t="Concepto *" w="sm:col-span-2">
          <select className={inputCls} value={f.concepto} onChange={(e) => set("concepto", e.target.value)} disabled={!f.cuenta}>
            <option value="">{f.cuenta ? "Elegí…" : "Primero elegí la cuenta"}</option>
            {conceptosOrd.map((c) => <option key={c.clave} value={c.clave}>{c.clave}</option>)}
          </select>
        </L>
        <L t="Nro proveedor"><input className={inputCls} value={f.nro_proveedor ?? ""} onChange={(e) => { const nro = e.target.value.trim(); const hit = proveedores.find((x) => x.clave === nro); setF((p) => ({ ...p, nro_proveedor: nro || null, proveedor: hit?.nombre ?? p.proveedor })); }} /></L>
        <L t="Proveedor" w="sm:col-span-1 lg:col-span-3">
          <input className={inputCls} list="ppto-proveedores" value={provTxt} onChange={(e) => elegirProveedor(e.target.value)} placeholder="Escribí y elegí de la lista; si es nuevo, escribilo" />
          <datalist id="ppto-proveedores">{proveedores.map((x) => <option key={x.clave} value={`${x.nombre} · ${x.clave}`} />)}</datalist>
        </L>
        <L t="Detalle" w="sm:col-span-2 lg:col-span-4"><input className={inputCls} value={f.detalle ?? ""} onChange={(e) => set("detalle", e.target.value || null)} /></L>
        {f.version.startsWith("REAL") && <>
          <L t="Solped"><input className={inputCls} value={f.solped ?? ""} onChange={(e) => set("solped", e.target.value || null)} /></L>
          <L t="OC"><input className={inputCls} value={f.oc ?? ""} onChange={(e) => set("oc", e.target.value || null)} /></L>
          <L t="Nro recepción"><input className={inputCls} value={f.nro_recepcion ?? ""} onChange={(e) => set("nro_recepcion", e.target.value || null)} /></L>
          <L t="Fecha contabilización"><input type="date" className={inputCls} value={f.fecha_contabilizacion ?? ""} onChange={(e) => set("fecha_contabilizacion", e.target.value || null)} /></L>
          <L t="Factura"><input className={inputCls} value={f.factura ?? ""} onChange={(e) => set("factura", e.target.value || null)} placeholder="00001-00000725" /></L>
        </>}
        <L t="$ (pesos) *"><input className={`${inputCls} text-right tabular-nums`} inputMode="decimal" value={montoTxt} onChange={(e) => setMontoTxt(e.target.value)} placeholder="1.810.000" /></L>
        {f.version.startsWith("REAL") && <L t="Provisión">
          <select className={inputCls} value={f.provision ?? ""} onChange={(e) => set("provision", (e.target.value || null) as LineaIn["provision"])}>
            <option value="">—</option><option value="SI">SI</option><option value="NO">NO</option>
          </select>
        </L>}
        {f.nro_doc_contable && <L t="Nro doc. contable (planilla vieja)"><input className={inputCls} value={f.nro_doc_contable} onChange={(e) => set("nro_doc_contable", e.target.value || null)} /></L>}
      </div>
      {f.version.startsWith("REAL") && <p className="text-[11px] text-muted-foreground">El gasto se carga con la Solped y se va completando: OC → recepción y factura → contabilización. Etapa actual: <EtapaChip e={etapa} /></p>}
      {msg && <p className="text-xs text-red-600">{msg}</p>}
      <div className="flex gap-2">
        <button type="button" className={btnPri} disabled={guardando} onClick={() => guardar()}>{guardando ? "Guardando…" : "Guardar"}</button>
        <button type="button" className={btn} onClick={onCerrar}>{id ? "Cancelar" : "Cerrar"}</button>
        <span className="self-center text-[11px] text-muted-foreground">{id ? "Cada cambio queda en el historial." : "Los dólares se calculan solos con el tipo de cambio del mes."}</span>
      </div>
      </>}
    </div>
  );
}

// ======================================================================= Cargar presupuesto
interface VistaPrevia { version: string; total: number; porMes: number[]; renglones: number; antes: { total: number; renglones: number }; errores: { fila: number; error: string }[]; otrasVersiones: number }

/** Presupuesto entero (BGT / 4+8 / 8+4) desde una planilla: plantilla → completar → subir → vista previa → reemplazar. */
function CargarPresupuesto({ datos, onCambio }: { datos: Datos; onCambio: () => Promise<void> }) {
  const hoy = new Date().getFullYear();
  const [tipo, setTipo] = useState<"BGT" | "4+8" | "8+4">("BGT");
  const [anio, setAnio] = useState(hoy + 1);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vista, setVista] = useState<VistaPrevia | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; txt: string } | null>(null);
  const version = `${tipo} ${anio}`;
  const existe = datos.versiones.find((v) => v.nombre === version);
  const anios = [...new Set([hoy + 1, hoy, hoy - 1, ...datos.versiones.map((v) => v.anio)])].sort((a, b) => b - a);
  const reset = () => { setVista(null); setMsg(null); };

  async function plantilla(conDatos: boolean) {
    setOcupado(true);
    let lineas: Linea[] = [];
    if (conDatos) {
      const r = await api<Datos>(`/api/presupuesto?version=${encodeURIComponent(version)}`);
      if (!r.ok) { setOcupado(false); setMsg({ ok: false, txt: r.data.error ?? "No se pudo leer el presupuesto." }); return; }
      lineas = r.data.lineas.filter((l) => l.version === version);
    }
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(plantillaPresupuesto(lineas));
    ws["!cols"] = [{ wch: 12 }, { wch: 46 }, { wch: 26 }, ...MESES.map(() => ({ wch: 13 }))];
    XLSX.utils.book_append_sheet(wb, ws, version);
    XLSX.writeFile(wb, `Presupuesto ${version.replace("+", "mas")}.xlsx`);
    setOcupado(false);
  }

  async function enviar(confirmar: boolean) {
    if (!archivo) return;
    const fd = new FormData();
    fd.set("archivo", archivo); fd.set("tipo", "presupuesto"); fd.set("version", version);
    if (confirmar) fd.set("confirmar", "1");
    setOcupado(true); setMsg(null);
    const r = await api<VistaPrevia & { ok?: boolean }>("/api/presupuesto/importar", { method: "POST", body: fd });
    setOcupado(false);
    if (!r.ok) { setMsg({ ok: false, txt: r.data.error ?? "No se pudo leer la planilla." }); return; }
    if (!confirmar) { setVista(r.data); return; }
    setVista(null); setArchivo(null);
    setMsg({ ok: true, txt: `${version} quedó cargado. El cambio quedó en el historial.` });
    await onCambio();
  }

  return (
    <section className="space-y-4 rounded-xl border bg-card p-4 shadow-sm">
      <div>
        <div className="text-sm font-semibold">Cargar un presupuesto entero</div>
        <p className="text-xs text-muted-foreground">Para BGT, 4+8 y 8+4 (sin Solped, OC ni factura): una fila por cuenta y concepto, un monto en pesos por mes. Lo que subas <b>reemplaza todo</b> ese presupuesto; el gasto real no se toca.</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs text-muted-foreground">Presupuesto<br />
          <select className={selectCls} value={tipo} onChange={(e) => { setTipo(e.target.value as typeof tipo); reset(); }}>
            {(["BGT", "4+8", "8+4"] as const).map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="text-xs text-muted-foreground">Año<br />
          <select className={selectCls} value={anio} onChange={(e) => { setAnio(Number(e.target.value)); reset(); }}>
            {anios.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <span className="pb-2 text-xs text-muted-foreground">{existe ? (existe.cerrada ? `${version} está cerrada: reabrila en Tipos de cambio para cambiarla.` : `${version} ya tiene datos: se van a reemplazar.`) : `${version} es nuevo.`}</span>
      </div>
      <ol className="list-decimal space-y-3 pl-5 text-xs">
        <li>
          Bajá la plantilla y completá los montos en pesos (podés copiar y pegar desde tu Excel; no cambies los títulos).
          <div className="mt-1 flex flex-wrap gap-2">
            <button type="button" className={btn} disabled={ocupado} onClick={() => plantilla(false)}>Plantilla vacía</button>
            {existe && <button type="button" className={btn} disabled={ocupado} onClick={() => plantilla(true)}>Plantilla con lo cargado en {version}</button>}
          </div>
        </li>
        <li>
          Subila:
          <input type="file" accept=".xlsx,.xls,.csv" className="ml-2 text-xs" onChange={(e) => { setArchivo(e.target.files?.[0] ?? null); reset(); }} />
          {archivo && !vista && <button type="button" className={`${btnPri} ml-2`} disabled={ocupado} onClick={() => enviar(false)}>{ocupado ? "Leyendo…" : "Revisar"}</button>}
        </li>
      </ol>

      {vista && (
        <div className="space-y-2 rounded-lg border p-3 text-xs">
          <div><b>{vista.version}</b>: {vista.renglones} montos · total <b>{ars(vista.total)}</b>
            {vista.antes.renglones > 0 && <span className="text-muted-foreground"> (hoy tiene {ars(vista.antes.total)} en {vista.antes.renglones} renglones, que se reemplazan)</span>}</div>
          <table className="w-full table-fixed tabular-nums">
            <thead className="text-[10px] uppercase text-muted-foreground"><tr>{MES_CAP.map((m) => <th key={m} className="px-1 text-right">{m.slice(0, 3)}</th>)}</tr></thead>
            <tbody><tr>{vista.porMes.map((n, i) => <td key={i} className="px-1 text-right">{n ? Math.round(n / 1e6).toLocaleString("es-AR") + " M" : "—"}</td>)}</tr></tbody>
          </table>
          {vista.otrasVersiones > 0 && <p className="text-muted-foreground">Se ignoraron {vista.otrasVersiones} renglones de otros presupuestos.</p>}
          {vista.errores.length > 0 ? (
            <div className="text-red-700">
              <p className="font-semibold">Hay {vista.errores.length} problemas; corregilos en el Excel y volvé a subirlo:</p>
              <ul className="list-disc pl-5">{vista.errores.slice(0, 15).map((e, i) => <li key={i}>{e.fila ? `Fila ${e.fila}: ` : ""}{e.error}</li>)}</ul>
            </div>
          ) : (
            <div className="flex gap-2">
              <button type="button" className={btnPri} disabled={ocupado || !vista.renglones || existe?.cerrada}
                onClick={() => { if (!vista.antes.renglones || confirm(`¿Reemplazar ${vista.version}? Lo cargado hoy (${ars(vista.antes.total)}) queda en el historial.`)) void enviar(true); }}>
                {ocupado ? "Guardando…" : vista.antes.renglones ? `Reemplazar ${vista.version}` : `Guardar ${vista.version}`}
              </button>
              <button type="button" className={btn} onClick={reset}>Cancelar</button>
            </div>
          )}
        </div>
      )}
      {msg && <p className={`text-xs ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.txt}</p>}
      <p className="text-[11px] text-muted-foreground">Los dólares salen del tipo de cambio de {version} (pestaña Tipos de cambio).</p>
    </section>
  );
}

// ======================================================================= Tipos de cambio
/** Grilla presupuesto × mes de un valor por versión (tipo de cambio, inflación). Solo editores, con historial. */
function PorVersion({ datos, onCambio, endpoint, campo, tipos, valores, fmt: fmtV, parse, valido, ejemplo, intro, resumen }: {
  datos: Datos; onCambio: () => Promise<void>; endpoint: string; campo: string; tipos: string[]; valores: { version: string; mes: number; v: number }[];
  fmt: (n: number) => string; parse: (t: string) => number | null; valido: (v: number) => boolean; ejemplo: string; intro: string;
  resumen: { label: string; calc: (v: number[]) => number }; // columna final del año (prom. del TC, inflación acumulada)
}) {
  const editor = datos.usuario.editor;
  const base = useMemo(() => new Map(valores.map((t) => [`${t.version}|${t.mes}`, t.v])), [valores]);
  const [fila, setFila] = useState<string | null>(null); // presupuesto en edición
  const [edit, setEdit] = useState<Record<number, string>>({});
  const [nuevas, setNuevas] = useState<string[]>([]);
  const hoy = new Date().getFullYear();
  const [nuevoTipo, setNuevoTipo] = useState(tipos[0]!);
  const [nuevoAnio, setNuevoAnio] = useState(hoy + 1);
  const [guardando, setGuardando] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const versiones = [...datos.versiones.map((v) => v.nombre), ...nuevas.filter((n) => !datos.versiones.some((v) => v.nombre === n))];
  const cerrada = (n: string) => datos.versiones.find((v) => v.nombre === n)?.cerrada ?? false;
  const fmt = (n: number | undefined) => (n == null ? "—" : fmtV(n));
  const nuevoNombre = `${nuevoTipo} ${nuevoAnio}`;
  const yaExiste = versiones.includes(nuevoNombre);

  function editar(n: string) {
    setFila(n); setMsg(null);
    setEdit(Object.fromEntries(MESES.map((_, i) => [i + 1, base.get(`${n}|${i + 1}`) != null ? String(base.get(`${n}|${i + 1}`)).replace(".", ",") : ""])));
  }
  async function guardar() {
    if (!fila) return;
    const cambios = Object.entries(edit).flatMap(([m, txt]) => {
      const v = txt.trim() ? parse(txt) : null;
      return v === (base.get(`${fila}|${m}`) ?? null) ? [] : [{ version: fila, mes: Number(m), [campo]: v, invalido: txt.trim() !== "" && (v == null || !valido(v)) }];
    });
    if (cambios.some((c) => c.invalido)) { setMsg(`Hay valores que no son números válidos (ej. ${ejemplo}).`); return; }
    if (!cambios.length) { setFila(null); return; }
    setGuardando(true); setMsg(null);
    const r = await api(endpoint, { method: "PUT", body: JSON.stringify({ cambios: cambios.map(({ invalido: _i, ...c }) => c) }) });
    setGuardando(false);
    if (!r.ok) { setMsg(r.data.error ?? "No se pudo guardar."); return; }
    setFila(null); setNuevas((p) => p.filter((x) => x !== fila));
    await onCambio();
  }
  async function toggleCerrada(n: string) {
    const c = cerrada(n);
    if (!confirm(c ? `¿Reabrir ${n}? Se va a poder modificar de nuevo.` : `¿Cerrar ${n}? Nadie va a poder modificar sus renglones ni sus tipos de cambio hasta reabrirla.`)) return;
    const r = await api("/api/presupuesto", { method: "POST", body: JSON.stringify({ accion: c ? "abrir" : "cerrar", version: n }) });
    if (!r.ok) { alert(r.data.error ?? "No se pudo."); return; }
    setFila(null);
    await onCambio();
  }

  return (
    <section className="space-y-3">
      <p className="text-xs text-muted-foreground">
        {intro}
        {editor ? " Para cargar o cambiar, tocá ✎ al final de la fila." : " Solo los editores del presupuesto pueden cambiarlos."}
      </p>
      {editor && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Agregar presupuesto:</span>
          <select className={selectCls} value={nuevoTipo} onChange={(e) => setNuevoTipo(e.target.value)}>
            {tipos.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className={selectCls} value={nuevoAnio} onChange={(e) => setNuevoAnio(Number(e.target.value))}>
            {[hoy + 1, hoy, hoy - 1].map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <button type="button" className={btn} disabled={yaExiste} onClick={() => { setNuevas((p) => [...p, nuevoNombre]); editar(nuevoNombre); }}>
            {yaExiste ? `${nuevoNombre} ya está` : "Agregar fila"}
          </button>
        </div>
      )}
      <div className="rounded-lg border">
        <table className="w-full table-fixed text-xs">
          <colgroup><col style={{ width: "12%" }} />{MESES.map((m) => <col key={m} />)}<col style={{ width: "7%" }} />{editor && <col style={{ width: "9%" }} />}</colgroup>
          <thead className="bg-muted/50 text-[11px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-2 py-2 text-left">Presupuesto</th>
              {MES_CAP.map((m) => <th key={m} className="px-1 py-2 text-center">{m.slice(0, 3)}</th>)}
              <th className="px-1 py-2 text-center">{resumen.label}</th>
              {editor && <th />}
            </tr>
          </thead>
          <tbody>
            {versiones.map((n, i) => {
              const enEdicion = fila === n;
              return (
                <tr key={n} className={`border-t ${enEdicion ? "bg-amber-50/60" : zebra(i)}`}>
                  <td className="px-2 py-1.5 font-medium">{n}{cerrada(n) && <span className="ml-1 text-[10px] font-normal text-muted-foreground">(cerrada)</span>}</td>
                  {MESES.map((_, i) => (
                    <td key={i} className="px-1 py-1.5 text-center tabular-nums">
                      {enEdicion
                        ? <input className="w-full rounded border bg-card px-1 py-0.5 text-center tabular-nums" inputMode="decimal" value={edit[i + 1] ?? ""} onChange={(e) => setEdit((p) => ({ ...p, [i + 1]: e.target.value }))} />
                        : <span className={base.get(`${n}|${i + 1}`) == null ? "text-muted-foreground/50" : ""}>{fmt(base.get(`${n}|${i + 1}`))}</span>}
                    </td>
                  ))}
                  <td className="px-1 py-1.5 text-center font-semibold tabular-nums">{(() => { const v = MESES.map((_, i) => base.get(`${n}|${i + 1}`)).filter((x): x is number => x != null); return v.length ? fmt(resumen.calc(v)) : "—"; })()}</td>
                  {editor && (
                    <td className="whitespace-nowrap px-1 py-1.5 text-right">
                      {enEdicion ? (
                        <>
                          <button type="button" className="font-semibold text-primary hover:underline disabled:opacity-50" disabled={guardando} onClick={guardar}>{guardando ? "…" : "Guardar"}</button>
                          <button type="button" title="Cancelar" className="ml-2 text-muted-foreground hover:underline" onClick={() => setFila(null)}>✕</button>
                        </>
                      ) : cerrada(n) ? (
                        <button type="button" title="Reabrir para editar" className="text-[11px] text-muted-foreground hover:underline" onClick={() => toggleCerrada(n)}>Reabrir</button>
                      ) : (
                        <button type="button" title="Editar" aria-label={`Editar ${n}`} className="text-base text-primary hover:opacity-70" onClick={() => editar(n)}>✎</button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {fila && editor && datos.versiones.some((v) => v.nombre === fila) && (
        <button type="button" className="text-[11px] text-muted-foreground hover:underline" onClick={() => toggleCerrada(fila)}>Cerrar {fila} (que nadie lo modifique)</button>
      )}
      {msg && <p className="text-xs text-red-600">{msg}</p>}
    </section>
  );
}

// ======================================================================= Facturación / Inflación
/** Grilla año × mes de un valor mensual (facturación USD, inflación %). Misma grilla que TC; solo editores, con historial. */
const parsePct = (t: string): number | null => { const v = Number(t.replace("%", "").trim().replace(",", ".")); return Number.isFinite(v) ? v : null; };
function GrillaMensual({ editor, onCambio, endpoint, campo, valores, etiquetaAnio, vacio, fmt: fmtV, parse, valido, ejemplo, intro }: {
  editor: boolean; onCambio: () => Promise<void>; endpoint: string; campo: string; valores: { mes: string; v: number }[];
  etiquetaAnio: string; vacio: string; fmt: (n: number) => string; parse: (t: string) => number | null; valido: (v: number) => boolean; ejemplo: string; intro: React.ReactNode;
}) {
  const base = useMemo(() => new Map(valores.map((f) => [f.mes.slice(0, 7), f.v])), [valores]);
  const hoy = new Date().getFullYear();
  const [extra, setExtra] = useState<number[]>([]);
  const [nuevoAnio, setNuevoAnio] = useState(hoy);
  const anios = [...new Set([...[...base.keys()].map((k) => Number(k.slice(0, 4))), ...extra])].sort((a, b) => b - a);
  const [fila, setFila] = useState<number | null>(null);
  const [edit, setEdit] = useState<Record<number, string>>({});
  const [guardando, setGuardando] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const k = (a: number, m: number) => `${a}-${String(m).padStart(2, "0")}`;
  const fmt = (n: number | undefined) => (n == null ? "—" : fmtV(n));

  function editar(a: number) {
    setFila(a); setMsg(null);
    setEdit(Object.fromEntries(MESES.map((_, i) => [i + 1, base.get(k(a, i + 1)) != null ? String(base.get(k(a, i + 1))) : ""])));
  }
  async function guardar() {
    if (fila == null) return;
    const cambios = MESES.map((_, i) => {
      const t = (edit[i + 1] ?? "").trim();
      const v = t ? parse(t) : null;
      return { mes: `${k(fila, i + 1)}-01`, [campo]: v, invalido: t !== "" && (v == null || !valido(v)) };
    });
    if (cambios.some((c) => c.invalido)) { setMsg(`Hay valores que no son números válidos (ej. ${ejemplo}).`); return; }
    setGuardando(true); setMsg(null);
    const r = await api(endpoint, { method: "PUT", body: JSON.stringify({ cambios: cambios.map(({ invalido: _i, ...c }) => c) }) });
    setGuardando(false);
    if (!r.ok) { setMsg(r.data.error ?? "No se pudo guardar."); return; }
    setFila(null);
    await onCambio();
  }

  return (
    <section className="space-y-3">
      <p className="text-xs text-muted-foreground">
        {intro}
        {editor ? " Para cargar o cambiar, tocá ✎ al final de la fila." : " Solo los editores del presupuesto pueden cambiarla."}
      </p>
      {editor && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Agregar año:</span>
          <select className={selectCls} value={nuevoAnio} onChange={(e) => setNuevoAnio(Number(e.target.value))}>
            {[hoy + 1, hoy, hoy - 1, hoy - 2, hoy - 3].map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <button type="button" className={btn} disabled={anios.includes(nuevoAnio)} onClick={() => { setExtra((p) => [...p, nuevoAnio]); editar(nuevoAnio); }}>
            {anios.includes(nuevoAnio) ? `${nuevoAnio} ya está` : "Agregar fila"}
          </button>
        </div>
      )}
      <div className="rounded-lg border">
        <table className="w-full table-fixed text-[11px]">
          <colgroup><col style={{ width: "8%" }} />{MESES.map((m) => <col key={m} />)}{editor && <col style={{ width: "7%" }} />}</colgroup>
          <thead className="bg-muted/50 text-[11px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-2 py-2 text-left">{etiquetaAnio}</th>
              {MES_CAP.map((m) => <th key={m} className="px-1 py-2 text-center">{m.slice(0, 3)}</th>)}
              {editor && <th />}
            </tr>
          </thead>
          <tbody>
            {anios.map((a, i) => {
              const enEdicion = fila === a;
              return (
                <tr key={a} className={`border-t ${enEdicion ? "bg-amber-50/60" : zebra(i)}`}>
                  <td className="px-2 py-1.5 font-medium">{a}</td>
                  {MESES.map((_, m) => (
                    <td key={m} className="px-0.5 py-1.5 text-center tabular-nums">
                      {enEdicion
                        ? <input className="w-full rounded border bg-card px-0.5 py-0.5 text-center tabular-nums" inputMode="decimal" value={edit[m + 1] ?? ""} onChange={(e) => setEdit((p) => ({ ...p, [m + 1]: e.target.value }))} />
                        : <span className={base.get(k(a, m + 1)) == null ? "text-muted-foreground/50" : ""}>{fmt(base.get(k(a, m + 1)))}</span>}
                    </td>
                  ))}
                  {editor && (
                    <td className="whitespace-nowrap px-1 py-1.5 text-right">
                      {enEdicion ? (
                        <>
                          <button type="button" className="font-semibold text-primary hover:underline disabled:opacity-50" disabled={guardando} onClick={guardar}>{guardando ? "…" : "Guardar"}</button>
                          <button type="button" title="Cancelar" className="ml-2 text-muted-foreground hover:underline" onClick={() => setFila(null)}>✕</button>
                        </>
                      ) : (
                        <button type="button" title="Editar" aria-label={`Editar ${a}`} className="text-base text-primary hover:opacity-70" onClick={() => editar(a)}>✎</button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
            {!anios.length && <tr><td colSpan={14} className="px-2 py-6 text-center text-muted-foreground">{vacio}</td></tr>}
          </tbody>
        </table>
      </div>
      {msg && <p className="text-xs text-red-600">{msg}</p>}
    </section>
  );
}

// ======================================================================= Historial
const CAMPO_TXT: Record<string, string> = {
  version: "presupuesto", mes: "mes", ceco: "CECO", cuenta: "cuenta", nombre_cta: "nombre cta", concepto: "concepto", nro_proveedor: "nro proveedor",
  proveedor: "proveedor", detalle: "detalle", solped: "Solped", oc: "OC", nro_recepcion: "recepción", nro_doc_contable: "doc. contable",
  fecha_contabilizacion: "fecha contab.", factura: "factura", provision: "provisión", ars: "$", tc: "tipo de cambio", facturacion: "facturación US$", inflacion: "inflación %", cerrada: "cerrada",
  total_ars: "total $", renglones: "renglones", tipo: "tipo", anio: "año",
};
const valTxt = (k: string, v: unknown) => (v == null || v === "" ? "—" : k === "ars" || k === "total_ars" ? ars(Number(v)) : k === "mes" ? MES_CAP[Number(v) - 1] ?? String(v) : String(v));

function describir(m: Movimiento): string {
  const que = m.entidad === "linea" ? "renglón" : m.entidad === "facturacion" ? `facturación ${MES_CAP[Number(m.clave) - 1] ?? ""}` : m.entidad === "inflacion" ? `inflación ${MES_CAP[Number(m.clave) - 1] ?? ""}` : m.entidad === "tc" ? `tipo de cambio ${MES_CAP[Number(m.clave) - 1] ?? ""}` : m.entidad === "importacion" ? "importación de la planilla" : m.entidad === "plan_medios" ? "plan de medios" : "presupuesto";
  const acc: Record<string, string> = { alta: "Alta de", cambio: "Cambio en", baja: "Baja de", importacion: "", cierre: "Cierre del", apertura: "Reapertura del", metas: "Metas Pauta Mkt desde el" };
  return `${acc[m.accion] ?? m.accion} ${que}`.trim();
}

function Historial({ versiones }: { versiones: Version[] }) {
  const [v, setV] = useState("");
  const [movs, setMovs] = useState<Movimiento[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setMovs(null);
    void api<{ movimientos: Movimiento[] }>(`/api/presupuesto?historial=1&version=${encodeURIComponent(v)}`).then((r) => {
      if (!r.ok) setError(r.data.error ?? "No se pudo leer el historial."); else { setError(null); setMovs(r.data.movimientos); }
    });
  }, [v]);
  return (
    <section className="space-y-3">
      <label className="text-xs text-muted-foreground">Presupuesto<br />
        <select className={selectCls} value={v} onChange={(e) => setV(e.target.value)}>
          <option value="">Todos</option>
          {versiones.map((x) => <option key={x.nombre} value={x.nombre}>{x.nombre}</option>)}
        </select>
      </label>
      {error && <p className="text-xs text-red-600">{error}</p>}
      {!movs && !error && <p className="text-xs text-muted-foreground">Cargando…</p>}
      {movs && (
        <div className="rounded-lg border">
          <table className="w-full min-w-[800px] text-xs">
            <thead className="bg-muted/50 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr><th className="px-2 py-2">Cuándo</th><th className="px-2 py-2">Quién</th><th className="px-2 py-2">Presupuesto</th><th className="px-2 py-2">Qué</th><th className="px-2 py-2">Detalle</th></tr>
            </thead>
            <tbody>
              {movs.map((m) => {
                const keys = [...new Set([...Object.keys(m.antes ?? {}), ...Object.keys(m.despues ?? {})])];
                const detalle = m.accion === "cambio" || m.entidad === "tc" || m.entidad === "importacion"
                  ? keys.map((k) => `${CAMPO_TXT[k] ?? k}: ${valTxt(k, m.antes?.[k])} → ${valTxt(k, m.despues?.[k])}`).join(" · ")
                  : (() => { const d = m.despues ?? m.antes ?? {}; return [d.proveedor ?? d.concepto, d.detalle, d.mes ? MES_CAP[Number(d.mes) - 1] : null, d.ars != null ? ars(Number(d.ars)) : null].filter(Boolean).join(" · "); })();
                return (
                  <tr key={m.id} className="border-t align-top">
                    <td className="whitespace-nowrap px-2 py-1.5 tabular-nums">{new Date(m.at).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="px-2 py-1.5">{m.usuario ?? "—"}</td>
                    <td className="px-2 py-1.5">{m.version ?? "—"}</td>
                    <td className="px-2 py-1.5">{describir(m)}</td>
                    <td className="px-2 py-1.5">{detalle}</td>
                  </tr>
                );
              })}
              {!movs.length && <tr><td colSpan={5} className="px-2 py-6 text-center text-muted-foreground">Todavía no hay cambios registrados.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
