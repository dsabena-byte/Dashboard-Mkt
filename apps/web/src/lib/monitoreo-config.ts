// Registro de procesos de alimentación de datos y utilidades de estado.
// Fuente única de verdad, usada por el tab /monitoreo, el endpoint
// /api/cron/health y (vía ese endpoint) el watchdog de GitHub Actions.

export type Conn = "GitHub Action" | "Apps Script" | "n8n" | "Carga manual";
export type Estado = "ok" | "atrasado" | "critico" | "sindato";

export interface Proc {
  id: string;
  proceso: string;
  fuente: string;
  conexion: Conn;
  detalle: string; // endpoint / mecanismo
  cadenciaH: number; // periodicidad esperada, en horas
  tabla: string;
  db?: "principal" | "cb";
  col?: string;
  filter?: { col: string; val: string }; // frescura de un subconjunto (ej. categoría UGC)
  workflow?: string; // archivo del GitHub Action (para el watchdog)
  nota?: string;
}

export const PROCS: Proc[] = [
  { id: "ga4", proceso: "Tráfico Web (GA4)", fuente: "Google Analytics 4", conexion: "GitHub Action", detalle: "/api/cron/ga4-web-traffic · cada 12h", cadenciaH: 24, tabla: "web_traffic", col: "created_at", workflow: "ga4-sync.yml", nota: "Corre cada 12 h, pero GA4 llega hasta ayer: created_at solo avanza 1 vez por día (día nuevo) → frescura medida a 24 h (falsa alarma del 15-nov con 12 h)." },
  { id: "ga4_monthly", proceso: "Usuarios/Sesiones mensuales (GA4)", fuente: "Google Analytics 4", conexion: "GitHub Action", detalle: "/api/cron/ga4-web-traffic (REPORT 4) · con ga4-sync", cadenciaH: 24, tabla: "ga4_monthly_users", col: "updated_at", workflow: "ga4-sync.yml", nota: "Alimenta los KPIs y la tendencia mensual del dashboard Web. El upsert mensual va en try/catch (traga su error); esto lo detecta por frescura de updated_at." },
  { id: "meta_paid", proceso: "Meta Ads (paid)", fuente: "Meta Ads API", conexion: "GitHub Action", detalle: "/api/cron/meta-paid-sync · 1x/día", cadenciaH: 24, tabla: "meta_paid_creatives", col: "fetched_at", workflow: "meta-paid-sync.yml" },
  { id: "influencia", proceso: "Mkt de Influencia (UGC)", fuente: "Meta Ads API (ads UGC)", conexion: "GitHub Action", detalle: "/api/cron/meta-paid-sync (categoría UGC) · 1x/día", cadenciaH: 24, tabla: "meta_paid_creatives", col: "fetched_at", workflow: "meta-paid-sync.yml", nota: "Piezas UGC = ads de Meta clasificados 'UGC' por el nombre del ad. La frescura mira el sync de Meta Ads, no solo los ads UGC: un mes sin campañas UGC no es una falla (7-nov-2026, desde sep-2026 no hay ads UGC)." },
  { id: "insights", proceso: "Insights orgánicos", fuente: "OpenAI / redes", conexion: "GitHub Action", detalle: "/api/cron/organic-insights · 1x/día", cadenciaH: 24, tabla: "insights_log", workflow: "organic-insights.yml" },
  { id: "ugc", proceso: "UGC comentarios", fuente: "Meta Graph API", conexion: "GitHub Action", detalle: "/api/cron/ugc-comments-* · 1x/día", cadenciaH: 24, tabla: "ugc_comments", col: "fetched_at", workflow: "ugc-comments-graph.yml" },
  { id: "dv360", proceso: "DV360 piezas", fuente: "DV360 Bid Manager API", conexion: "GitHub Action", detalle: "/api/cron/dv360-sync · 1x/día (meses completos)", cadenciaH: 24, tabla: "dv360_creatives", workflow: "dv360-sync.yml", nota: "Alimenta la tabla 'Por Medio'. Reemplaza al Apps Script syncDv360 (mail). Un mes con menos datos que lo guardado (>2%) no se pisa: queda en 'bloqueados' del log." },
  { id: "dv360_reach", proceso: "DV360 reach", fuente: "DV360 Bid Manager API", conexion: "GitHub Action", detalle: "/api/cron/dv360-sync · 1x/día (meses completos)", cadenciaH: 24, tabla: "dv360_reach", workflow: "dv360-sync.yml" },
  { id: "floor", proceso: "Floor Share", fuente: "Relevamiento góndola", conexion: "Carga manual", detalle: "/cuadros-basicos → Cargar datos · semanal (tabla tr_floor_share)", cadenciaH: 168, tabla: "floor_share", db: "cb" },
  { id: "cb", proceso: "Cuadros Básicos", fuente: "Cuadro Básico (Drive)", conexion: "Carga manual", detalle: "/cuadros-basicos → Cargar datos · semanal (tabla tr_cb_semanal)", cadenciaH: 168, tabla: "cuadro_basico_semanal", db: "cb" },
  { id: "cb_ventas", proceso: "CB Sell In (ventas FC + BO)", fuente: "Excel «FC + BO 2026 - Hanna» (SharePoint) + Office Script", conexion: "Carga manual", detalle: "/api/cb-ventas/ingesta · diaria (hoy la corre una persona desde el Excel)", cadenciaH: 24, tabla: "vt_ingestas", col: "at", nota: "Cada envío del Office Script deja una fila (también si no hubo cambios). Una carga parcial (<70% de las filas de la última) o sin FC NO reemplaza las ventas: responde 409 y no deja fila." },
  { id: "mercado", proceso: "Mercado (GFK)", fuente: "GFK (export manual)", conexion: "Carga manual", detalle: "Seed SQL · trimestral", cadenciaH: 2160, tabla: "mercado_share" },
  { id: "seo_demanda", proceso: "SEO · Demanda & Share of Search", fuente: "DataForSEO", conexion: "GitHub Action", detalle: "/api/cron/trends-sync · mensual (día 20)", cadenciaH: 720, tabla: "search_volume", col: "fetched_at", workflow: "trends-sync.yml" },
  // Trends y provincias corren el día 20: entre dos corridas pasan hasta 31 días + demora del cron → 768 h (720 daba alarmas falsas, 16-dic-2026).
  { id: "seo_trends", proceso: "SEO · Interés (Google Trends)", fuente: "DataForSEO", conexion: "GitHub Action", detalle: "/api/cron/trends-sync · mensual (día 20)", cadenciaH: 768, tabla: "trends_interest", col: "fetched_at", workflow: "trends-sync.yml" },
  { id: "seo_serp", proceso: "SEO · Posición (SERP matrix)", fuente: "DataForSEO", conexion: "GitHub Action", detalle: "/api/cron/seo-sync · mensual", cadenciaH: 720, tabla: "seo_rankings", col: "fetched_at", workflow: "seo-sync.yml" },
  { id: "seo_indice", proceso: "SEO · Índice de posición (histórico)", fuente: "Cálculo interno (SERP)", conexion: "GitHub Action", detalle: "/api/cron/seo-index-snapshot · con seo-sync", cadenciaH: 720, tabla: "seo_index_history", col: "updated_at", workflow: "seo-sync.yml", nota: "Snapshot mensual del índice; lo dispara el workflow de seo-sync al terminar." },
  { id: "seo_region", proceso: "SEO · Interés por provincia", fuente: "DataForSEO Trends (subregion)", conexion: "GitHub Action", detalle: "/api/cron/trends-sync?only=region · mensual (día 20)", cadenciaH: 768, tabla: "search_region", col: "fetched_at", workflow: "trends-sync.yml" },
  { id: "llmo", proceso: "SEO · Visibilidad en IA (LLMO)", fuente: "OpenAI (Responses API + búsqueda web)", conexion: "GitHub Action", detalle: "/api/cron/llmo-sync · semanal (lunes)", cadenciaH: 168, tabla: "seo_llmo", col: "updated_at", workflow: "llmo-sync.yml" },
  { id: "search_console", proceso: "SEO · Search Console (drean.com.ar)", fuente: "Google Search Console API", conexion: "GitHub Action", detalle: "/api/cron/search-console · semanal", cadenciaH: 168, tabla: "search_console_snapshot", col: "updated_at", workflow: "search-console-sync.yml", nota: "Snapshot único (id=1, migración 0107). Si el estado guardado es no_scope/api_disabled/no_site la frescura sale OK pero la sección de /seo-search explica qué falta (scope webmasters.readonly en GOOGLE_REFRESH_TOKEN)." },
  { id: "seo_audit", proceso: "SEO · Auditoría técnica + Core Web Vitals", fuente: "drean.com.ar + CrUX / PageSpeed Insights", conexion: "GitHub Action", detalle: "/api/cron/seo-audit · semanal (lunes)", cadenciaH: 168, tabla: "seo_audit_snapshot", col: "updated_at", workflow: "seo-audit.yml", nota: "Snapshot único (id=1, migración 0117). GOOGLE_PSI_KEY opcional: sin ella PageSpeed usa la cuota compartida y la UI avisa." },
  { id: "web_calidad", proceso: "Web · Calidad del dato (embudo, IA, consent)", fuente: "GA4 Data API + web_traffic", conexion: "GitHub Action", detalle: "/api/cron/web-calidad · 1x/día (con web-cat-agg)", cadenciaH: 24, tabla: "web_calidad_snapshot", col: "updated_at", workflow: "web-cat-agg.yml", nota: "Snapshot único (id=1, migración 0117)." },
  { id: "ad_library", proceso: "Pauta de la competencia (Ad Library)", fuente: "Biblioteca de anuncios de Meta (Apify)", conexion: "GitHub Action", detalle: "/api/cron/ad-library · semanal (lunes, fan-out por marca)", cadenciaH: 168, tabla: "competitor_ads_snapshot", col: "updated_at", workflow: "ad-library.yml", nota: "Requiere APIFY_API_TOKEN en Vercel + migración 0108. Una fila por marca; una marca caída queda 'sin actualizar' con su snapshot anterior." },
  { id: "tc", proceso: "Tipo de cambio REAL (finanzas)", fuente: "Finanzas (carga en /funnel → Cargar datos → Tipos de cambio)", conexion: "Carga manual", detalle: "tabla bgt_tc · versión REAL <año> · 1x/mes", cadenciaH: 840, tabla: "bgt_tc", col: "updated_at", nota: "ÚNICA fuente de dólar de todos los tableros: DV360 USD→$ y el selector $/USD. Un mes sin TC usa el último cargado y lo avisa." },
  { id: "inflacion_indec", proceso: "Inflación REAL (INDEC)", fuente: "INDEC (CSV oficial del IPC)", conexion: "GitHub Action", detalle: "/api/cron/inflacion-indec · días 8–20 · tabla bgt_inflacion versión REAL <año>", cadenciaH: 840, tabla: "bgt_inflacion", col: "updated_at", filter: { col: "fuente", val: "INDEC" }, workflow: "inflacion-indec.yml", nota: "Solo escribe cuando INDEC publica un mes nuevo (~1x/mes). La usa el Plan de Medios anual (ajuste de OOH e impactos)." },
  { id: "competencia_ig", proceso: "Competencia IG (Business Discovery + fotos por edad)", fuente: "Meta Graph API (Business Discovery) + social_posts", conexion: "GitHub Action", detalle: "/api/cron/competencia-ig · 1x/día", cadenciaH: 24, tabla: "social_post_snapshots", col: "observed_at", workflow: "competencia-ig.yml", nota: "Requiere migraciones 0115 (fotos por edad) y 0116 (temas). Frescura = última foto guardada. Si Business Discovery no tiene permiso o limita, los posts siguen llegando por el scraper (n8n + Apify hasta el corte; después competencia-social)." },
  { id: "competencia_fb", proceso: "Competencia FB (posts de las 5 marcas)", fuente: "Apify facebook-posts-scraper + OpenAI (pilar)", conexion: "GitHub Action", detalle: "/api/cron/competencia-social?part=fb · lun y jue 07:05 UTC (10 posts por Página)", cadenciaH: 96, tabla: "social_posts", col: "updated_at", filter: { col: "red_social", val: "FACEBOOK" }, workflow: "competencia-social.yml", nota: "Reemplaza al n8n (docs/n8n-migracion.md). Solo escribe con COMPETENCIA_SCRAPER_CODE=1; mientras tanto la frescura la da n8n. Apify sin cupo → la corrida se corta y el workflow avisa." },
  { id: "competencia_web", proceso: "Competencia web (SimilarWeb)", fuente: "Apify radeance/similarweb-scraper", conexion: "GitHub Action", detalle: "/api/cron/competencia-social?part=web · mensual (día 15, 00:20 UTC; SimilarWeb publica por mes)", cadenciaH: 768, tabla: "competitor_web", col: "created_at", workflow: "competencia-social.yml", nota: "Reemplaza al n8n 'Competitor Web Traffic Sync'. Solo escribe con COMPETENCIA_SCRAPER_CODE=1." },
];

export function estadoDe(date: string | null, cadenciaH: number, nowMs: number): { estado: Estado; ageH: number | null } {
  if (!date) return { estado: "sindato", ageH: null };
  const ageH = (nowMs - new Date(date).getTime()) / 3_600_000;
  // Margen chico (≤48 h): con ×1,5 un proceso mensual podía estar 15 días atrasado sin que nadie se enterara (nov-2026).
  if (ageH <= cadenciaH + Math.min(Math.max(6, cadenciaH * 0.5), 48)) return { estado: "ok", ageH };
  if (ageH <= cadenciaH * 3) return { estado: "atrasado", ageH };
  return { estado: "critico", ageH };
}

export const BADGE: Record<Estado, { label: string; cls: string; dot: string }> = {
  ok: { label: "OK", cls: "text-emerald-700 bg-emerald-50", dot: "bg-emerald-500" },
  atrasado: { label: "Atrasado", cls: "text-amber-700 bg-amber-50", dot: "bg-amber-500" },
  critico: { label: "Crítico", cls: "text-red-700 bg-red-50", dot: "bg-red-500" },
  sindato: { label: "Sin dato", cls: "text-muted-foreground bg-muted", dot: "bg-muted-foreground/40" },
};

export function fmtDate(d: string | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
export function fmtAge(ageH: number | null): string {
  if (ageH == null) return "";
  if (ageH < 1) return "hace <1h";
  if (ageH < 48) return `hace ${Math.round(ageH)}h`;
  return `hace ${Math.round(ageH / 24)}d`;
}
export function fmtCadencia(h: number): string {
  if (h < 24) return `cada ${h}h`;
  if (h < 168) return `1x/día`;
  if (h < 336) return `semanal`;
  if (h < 720) return `quincenal`;
  return `trimestral`;
}
