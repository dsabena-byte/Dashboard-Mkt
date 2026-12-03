// Plan de Comunicación (pedido del user, 3-dic-2026): acciones (lanzamientos, campañas de marca, contenidos, promos,
// eventos) y las piezas a producir para cada una, con responsable, fechas, estado y prioridad. Puro / client-safe.

export const TIPOS = [
  { id: "lanzamiento", label: "Campaña Lanzamientos", color: "#2563eb" },
  { id: "consideracion", label: "Contenidos UGC/Influencers", color: "#0d9488" },
  { id: "marca", label: "Campaña Branding", color: "#0f172a" },
  { id: "ecommerce", label: "Campaña Ecommerce", color: "#d97706" },
  { id: "evento", label: "Eventos", color: "#0ea5e9" },
] as const;
export type TipoAccion = (typeof TIPOS)[number]["id"];

export const CANALES = ["TV", "Radio", "OOH / DOOH", "Pauta digital", "RRSS orgánico", "Gráfica", "Web / Ecommerce", "Retail / Punto de venta"] as const;

export const ESTADOS = [
  { id: "brief", label: "Brief", color: "#94a3b8" },
  { id: "produccion", label: "En producción", color: "#3b82f6" },
  { id: "revision", label: "En revisión", color: "#f59e0b" },
  { id: "aprobada", label: "Aprobada", color: "#10b981" },
  { id: "al_aire", label: "Al aire", color: "#1e3a8a" },
] as const;
export type EstadoPieza = (typeof ESTADOS)[number]["id"];

/** Canales pagos: una acción con alguna pieza en estos lleva pauta. */
export const CANALES_PAGOS = ["TV", "Radio", "OOH / DOOH", "Pauta digital"];
export function difusion(piezas: Pick<Pieza, "canal">[]): { organico: boolean; pauta: boolean } {
  return { organico: piezas.some((p) => p.canal === "RRSS orgánico"), pauta: piezas.some((p) => CANALES_PAGOS.includes(p.canal)) };
}

export const PRIORIDADES = ["alta", "media", "baja"] as const;
export type Prioridad = (typeof PRIORIDADES)[number];
export const CATEGORIAS = ["Brand", "Lavado", "Refrigeración", "Cocción", "Retail"] as const;

export interface Pieza {
  id: string;
  accion_id: string;
  nombre: string;
  canal: string;
  formato: string | null;
  entrega: string | null; // YYYY-MM-DD: cuándo tiene que estar lista
  salida: string | null; // YYYY-MM-DD: cuándo sale al aire / se publica
  responsable: string | null;
  estado: EstadoPieza;
  prioridad: Prioridad;
  link: string | null;
  notas: string | null;
}

export interface Accion {
  id: string;
  nombre: string;
  tipo: TipoAccion;
  categoria: string | null;
  producto: string | null; // en contenidos: el producto del lanzamiento al que se conecta
  imagen: string | null; // foto chiquita (bucket público contenido-uploads)
  inicio: string; // YYYY-MM-DD
  fin: string;
  prioridad: Prioridad;
  responsable: string | null;
  medios: string[]; // medios del Plan de Medios anual que la acción usa
  notas: string | null;
  piezas: Pieza[];
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const txt = (v: unknown, max = 300) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const fecha = (v: unknown) => (typeof v === "string" && FECHA.test(v) && !Number.isNaN(Date.parse(v)) ? v : null);
const de = <T extends string>(v: unknown, ok: readonly T[], def: T): T => (ok.includes(v as T) ? (v as T) : def);

/** Valida lo que llega del navegador. Devuelve el error o los campos limpios (sin id ni piezas). */
export function sanearAccion(b: Record<string, unknown>): { error: string } | { value: Omit<Accion, "id" | "piezas"> } {
  const nombre = txt(b.nombre, 120);
  if (!nombre) return { error: "Falta el nombre de la acción." };
  const inicio = fecha(b.inicio), fin = fecha(b.fin);
  if (!inicio || !fin) return { error: "Fechas de inicio y fin inválidas." };
  if (fin < inicio) return { error: "La fecha de fin es anterior al inicio." };
  const imagen = txt(b.imagen, 600);
  if (imagen && !/^https:\/\/[^/]+\/storage\/v1\/object\/public\/contenido-uploads\//i.test(imagen)) return { error: "La foto tiene que subirse desde el formulario." };
  return {
    value: {
      nombre,
      tipo: de(b.tipo, TIPOS.map((t) => t.id), "consideracion"),
      categoria: txt(b.categoria, 40),
      producto: txt(b.producto, 80),
      imagen,
      inicio, fin,
      prioridad: de(b.prioridad, PRIORIDADES, "media"),
      responsable: txt(b.responsable, 80),
      medios: Array.isArray(b.medios) ? b.medios.map((m) => txt(m, 60)).filter((m): m is string => !!m).slice(0, 20) : [],
      notas: txt(b.notas, 2000),
    },
  };
}

export function sanearPieza(b: Record<string, unknown>): { error: string } | { value: Omit<Pieza, "id"> } {
  const nombre = txt(b.nombre, 120);
  if (!nombre) return { error: "Falta el nombre de la pieza." };
  const accion_id = typeof b.accion_id === "string" && /^[0-9a-f-]{36}$/i.test(b.accion_id) ? b.accion_id : null;
  if (!accion_id) return { error: "Falta la acción de la pieza." };
  const link = txt(b.link, 600);
  if (link && !/^https:\/\//i.test(link)) return { error: "El link tiene que empezar con https://" };
  const entrega = b.entrega ? fecha(b.entrega) : null, salida = b.salida ? fecha(b.salida) : null;
  if ((b.entrega && !entrega) || (b.salida && !salida)) return { error: "Fecha inválida." };
  return {
    value: {
      accion_id, nombre,
      canal: txt(b.canal, 40) ?? "RRSS orgánico",
      formato: txt(b.formato, 80),
      entrega, salida,
      responsable: txt(b.responsable, 80),
      estado: de(b.estado, ESTADOS.map((e) => e.id), "brief"),
      prioridad: de(b.prioridad, PRIORIDADES, "media"),
      link,
      notas: txt(b.notas, 2000),
    },
  };
}

/** Pieza vencida: tenía que estar lista y todavía no está aprobada ni al aire. */
export const vencida = (p: Pick<Pieza, "entrega" | "estado">, hoy: string) =>
  !!p.entrega && p.entrega < hoy && p.estado !== "aprobada" && p.estado !== "al_aire";

/** Días hasta la entrega (negativo = vencida). */
export const diasA = (f: string, hoy: string) => Math.round((Date.parse(f) - Date.parse(hoy)) / 86400000);

/** Posición de una fecha en la línea de tiempo [desde, hasta] como fracción 0–1 (recortada). */
export function pos(f: string, desde: string, hasta: string): number {
  const a = Date.parse(desde), b = Date.parse(hasta) + 86400000;
  return Math.min(1, Math.max(0, (Date.parse(f) - a) / (b - a)));
}

/** Lunes de la semana de una fecha (YYYY-MM-DD, UTC). */
export function lunes(f: string): string {
  const d = new Date(`${f}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** Lanzamiento al que se conecta un contenido: mismo producto (o nombre) que el lanzamiento. */
export function lanzamientoDe<T extends Pick<Accion, "tipo" | "producto" | "nombre">>(a: T, acciones: T[]): T | null {
  if (a.tipo === "lanzamiento" || !a.producto) return null;
  const k = a.producto.trim().toLowerCase();
  return acciones.find((l) => l.tipo === "lanzamiento" && (l.producto ?? l.nombre).trim().toLowerCase() === k) ?? null;
}
