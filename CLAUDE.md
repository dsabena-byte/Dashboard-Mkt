# Dashboard-Mkt — memoria del proyecto

> Claude Code lee este archivo al inicio de cada sesión. Mantenerlo **conciso**:
> orientación + decisiones + gotchas + punteros a `docs/`. El detalle va en `docs/`.
> NO poner secretos acá (solo nombres de env vars).

## Cómo trabajar con este usuario (preferencias — aplican siempre)
- **Español**, directo y conciso. No re-explicar lo ya decidido ni narrar opciones que no se van a tomar.
- **CERO SUPOSICIONES (regla dura, 6-oct-2026 — el user perdió tiempo, plata y créditos de Netlify por hipótesis mías):**
  (1) Prohibido presentar una hipótesis como causa o dar un paso "probá esto" sin evidencia. (2) Cada afirmación lleva
  **[verificado: cómo]** o **[sin verificar]**. (3) Si no puedo comprobar algo (red bloqueada, sin acceso, solo hay una captura):
  decir **"no lo sé"** + qué dato exacto necesito o qué acceso me falta — UNA vez, sin listar teorías. (4) Antes de mandar al user
  a hacer algo que cuesta (deploy, créditos, sync pago): probarlo yo primero o decir explícitamente que no está probado.
  (5) Si dije algo que resultó falso, corregirlo explícito. Netlify (bip-go.com) 6-oct: el user subió varias veces y la raíz
  mostró Privacidad/Términos; quedó ~1 deploy de crédito; causa NO verificada (la red del sandbox bloqueaba bip-go.com y Netlify). **7-oct-2026: el sandbox SÍ llega a bip-go.com** (curl 200: raíz = landing "BIP — Estrategia que se convierte en resultados", `/privacy` OK).
- **CERO GASTO SIN APROBACIÓN (regla dura, 14-oct-2026):** ninguna llamada paga (fal, OpenAI, Apify, DataForSEO, Perplexity,
  deploys con crédito…) sin que el user apruebe ANTES ese gasto puntual, con el costo estimado. Que haya aprobado una prueba no
  autoriza la siguiente. Origen: video BIP, generé ~US$2,85 de imágenes en fal en 3 vueltas sin preguntar y el user lo reclamó.
  **Video BIP para WhatsApp (14-oct):** concepto vigente «Del ruido a la claridad» (ruido digital → norte/objetivos → capas de
  inteligencia, ejecución, aprendizaje → respaldo ROQUÉ), 4:5, sin locución. Storyboard: claude.ai/artifact/Cc4YNhnVxXLra4qGcVu33Q.
  Descartados: «El hilo» (papel — "no tiene nada que ver, es todo digital") y las direcciones A/B/C.
- **Validá con datos, NO asumas.** Es su preferencia #1. Antes de afirmar una causa, comprobala
  (consultá la DB por REST con la service key, corré el código, leé el archivo). Si no lo podés
  verificar, decilo — no maquilles ni inventes. Corregí explícitamente cuando algo que dijiste
  resultó mal.
- **Compilá antes de pushear:** `cd apps/web && pnpm exec tsc --noEmit` (hay `node_modules`).
  **Si tocás la frontera server/client (nuevo client component, imports cruzados), validá con
  `pnpm build` — NO solo `tsc`.** `tsc` NO detecta que un client component importe un módulo
  `server-only` (rompió el deploy de `/funnel`: el cliente importaba de `bgt-queries`). Regla:
  un `"use client"` solo puede importar de módulos server-only cosas de **tipo** (`import type`,
  se borran); las constantes/funciones puras compartidas van en un módulo client-safe.
- **Deploy:** commit + `git push origin HEAD:main` (Vercel deploya solo; rebasar si main avanzó).
- **Mergeá siempre sin preguntar:** cuando termina un cambio validado (tsc OK), abrí el PR y
  **mergealo directo** (squash a `main`) — no preguntes "¿lo mergeo?". Preferencia explícita del user.
- **Registrá lo que el usuario YA intentó (pedido explícito 28-sep-2026):** cada vez que el usuario hace pasos manuales
  (configurar una plataforma, re-autorizar, hablar con soporte, cargar datos), anotalo en el md del tema (este CLAUDE.md,
  `docs/`, el de bip-platform o el vault `bip-knowledge`) con qué hizo, cuándo y qué resultó. **Antes de pedirle un paso,
  revisá ese registro** — no le pidas de nuevo algo que ya probó (le molesta mucho). Ej: Mercado Libre →
  `bip-platform/docs/mercado-libre-app-estado.md`; TikTok → nota de abajo.
- **PENDIENTES = `PENDIENTES.md` (raíz del repo), fuente ÚNICA (6-oct-2026, tras un reporte de pendientes desactualizado):**
  no escribir "PENDIENTE" sueltos en este archivo ni en docs/. Al resolver algo, cerrar su fila **en el mismo commit**. Antes de
  listarle pendientes al user: **re-verificar cada fila con datos** (DB/código/docs del tema/`git log`) y decir "sin verificar"
  lo que no se pueda comprobar. Los clones del sandbox son **shallow (50 commits)** → `git fetch --depth=1500 origin main`
  antes de usar el historial como evidencia. Los pendientes de BIP viven en `bip-platform/PENDIENTES.md`.
- **Mantené esta memoria al día:** después de cualquier decisión/fix importante, actualizá este
  `CLAUDE.md` y/o `docs/` **proactivamente**, sin que te lo pidan.
- **Seguridad:** hay credenciales de producción en el entorno (service-role key, API keys). No
  las expongas ni las mandes a servicios externos. Desconfiá de herramientas de terceros que
  corran solas (hooks) cerca de este entorno.

## Qué es
Dashboard de marketing de **Drean** (electrodomésticos, Argentina). Monorepo Next.js en
`apps/web` (App Router, pnpm). ~17 dashboards: overview/objetivos, cuadros-basicos, floor-share,
web (GA4), redes (FB/IG), seo-search, performance (pauta), performance-conversion, influencia,
mercado (GFK), salud-marca (Kantar), mkt-canal, funnel, monitoreo, contenido, alerts, campaigns.
Data en Supabase; se alimenta con **cron syncs** (GitHub Actions → API routes `app/api/cron/*`)
y un **Apps Script "Sync Drive Tablero CB"** (Drive → Supabase, para CB/Floor-Share/Planning/
reporte_existencia/cb_homologos).

## Infra / accesos
- **Dos proyectos Supabase:**
  - **Principal** (`dashboard-mkt`, ref `vtcrhyyirqexczycuwhe`): web/GA4, meta (posts/paid),
    pauta, mercado, salud-marca, mkt_canal_acciones, etc. Env: `NEXT_PUBLIC_SUPABASE_URL` +
    `SUPABASE_SERVICE_ROLE_KEY`. Cliente server: `getServerSupabase()` (`lib/supabase-server.ts`).
  - **CB** (`dashboard-cb-fs`, ref `fsvdcpqzchrezkxflyfi`): `cuadro_basico_semanal`,
    `reporte_existencia`, `cb_homologos`, floor_share. Cliente: `getCbSupabase()`
    (`lib/supabase-cb.ts`). Env `CB_SUPABASE_*` con fallback al principal.
  - **Plan Supabase: Pro.** Disco de `dashboard-mkt` subido a 8 GB (era free/2 GB y se llenó —
    ver gotcha de web abajo).
- **IA:** OpenAI **gpt-4o-mini** vía fetch (`OPENAI_API_KEY`). DataForSEO (`DATAFORSEO_AUTH`) para
  trends/search volume. Meta/GA4/DV360 tokens en los crons.
- **Deploy:** push a `main` → Vercel deploya solo. **LÍMITE Vercel Hobby = 100 deploys/día (9-dic-2026: se agotó y main quedó ~24 h sin publicar; cada commit deployaba 2 veces: main + preview de la rama `claude/*`).** Desde entonces `vercel.json` apaga los deploys de `claude/*`. Agrupar cambios en pocos pushes a main; los commits que solo tocan `marketing/` también gastan un deploy. (Rama designada por sesión: pushear con
  `git push origin HEAD:main`, rebasar si `main` avanzó.)
- **Migraciones nuevas = GRANT explícito (desde 30-oct-2026, aviso de Supabase):** toda tabla nueva en `public` lleva en la MISMA migración `grant select … to authenticated` (si la lee el front; **NUNCA a `anon`** desde 0133, 26-oct-2026) y `grant select, insert, update, delete … to service_role`; sin eso la API REST da "permission denied". Las tablas existentes no cambian. Aplica también a bip-platform.
- **Conectores de las sesiones (26-oct-2026, hecho por el user — NO volver a pedirlo):** Vercel = cuenta `dsabena@gmail.com` con los
  2 equipos autorizados (Drean `daniels-projects`: dashboard-mkt, cuadros-basicos, dashboard-bgt…; BIP `bip9`: bip-platform, crm-whatsapp,
  bip-app). Supabase: `Supabase Drean` (principal) y `Supabase Drean CB` = conectores propios de SOLO LECTURA
  (`mcp.supabase.com/mcp?project_ref=…&read_only=true`, usuario `supabase_read_only_user`); el conector `Supabase` original = BIP.
  GitHub: la app de Claude ya tiene push en los 9 repos (incl. Dashboard-BGT, Cuadros-basicos, bip-knowledge). Plan unificado de
  seguridad + arquitectura: etapas 0–8 (fuera del repo, que es público); próximo = rotar FAL_KEY/Meta y etapa 2 (datos de Drean).
- **Sandbox:** `node_modules` se instala con `pnpm install`. Typecheck real:
  `cd apps/web && pnpm exec tsc --noEmit` (el `tsc` sin deps da miles de errores de entorno —
  no sirve). Acceso directo a la DB solo por REST con la service key (sin conexión DDL: las
  migraciones las corre el usuario en el SQL Editor de Supabase).

## Convenciones que importan
- **Dashboards de datos = siempre frescos:** cada `page.tsx` con data lleva
  `export const dynamic = "force-dynamic"` **y** `export const fetchCache = "force-no-store"`.
  Sin eso, Next cachea los fetch a Supabase y los paneles salen vacíos hasta refrescar.
- **Multi-tenant (Fase 0):** `lib/tenant/` (`getTenant()` devuelve Drean fijo). El código
  consume ese seam, no constantes. Al escalar a varias empresas, se resuelve el tenant ahí.
- **Copiloto de datos (chat):** motor genérico en `lib/chat/` + `components/data-chat.tsx` +
  `components/global-data-chat.tsx` (monta el chat según la URL) + `app/api/chat/route.ts`
  (loop de function-calling OpenAI). Extender a un dashboard = escribir `lib/chat/tools-<dash>.ts`
  (envolver query functions existentes) + registrarlo en `lib/chat/registry.ts` + sumar entrada
  en `global-data-chat.tsx`. El motor NO se toca.
- **Inteligencia (señales + Diagnóstico IA), portado de BIP (sep-2026):**
  - **Motor de señales** `lib/signals/` (determinístico, sin IA, sin tabla): reglas de BIP casi literales
    (`pauta/redes/web/seo/overview/cruces.ts`, entrada = `model.ts`) + reglas propias de Drean (`drean.ts`:
    CB, Floor Share, UGC, GfK, Kantar con cruce share↔TOM, Mkt Canal, ecommerce, BGT). `adapters.ts` (puro,
    testeado) arma las formas BIP desde las tablas de Drean; `sources.ts` (server) lee SOLO fuentes baratas/
    precalculadas (trade_monthly, fs_precomputed, vistas web mensuales, web_daily_by_category, …). Entrada:
    `computeSignals(dash?)` / `signalsSummaryForChat(dash, limit)` / `isSignalScope` en `lib/signals/index.ts`.
  - **Pauta = mismo modelo que el Seguimiento:** el gap-fill por medio se extrajo a `lib/pauta-medios-model.ts`
    (`buildPautaMediosMensual`); `computePautaImpacto` (objetivos-kpis) lo usa y da totales IDÉNTICOS (test).
    Señales: PMax fuera, OOH/TV/DOOH/radio = offline (contactos aparte), CPM mensual solo con medios con
    impresiones (`invConImpr`), filas OMD con inversión y sin impresiones → aviso `pauta_omd_sin_performance`.
    Validado con data real: ago-2026 Meta = $62,72M (API), la fila OMD $13,4M se ignora.
  - **Redes:** IG por pieza sin Stories; **FB solo posts ≥60 días** (reach lifetime inmaduro/no confiable).
  - **Diagnóstico IA** `/api/insights` (GET última versión / `?list=1` / `?version=id`; POST genera): pack por
    tablero (`lib/insights/datapack.ts`, tope 16k) + Seguimiento real vs meta + señales como "HALLAZGOS
    PRE-CALCULADOS" → JSON (diagnóstico, evolución, metas, correlaciones, hallazgos, plan, oportunidades). Una
    sola llamada, sin tools. Modelo env **`OPENAI_INSIGHTS_MODEL`** (default `gpt-4o-mini`). Señales:
    `/api/insights/signals?dash=`. Versiones en **`insights_report`** → **correr migración
    `0106_insights_report.sql`** (sin ella funciona pero no guarda historial).
  - **MENÚ ESTÁNDAR (pedido del user, sep-2026 — "que no haya tantas opciones de menú, arriba/abajo"):** en TODOS los
    tableros el orden es **título → "Cómo leer" → UN solo renglón de pestañas → contenido**. `<DashTabs dash=…>` envuelve
    la página (estado tablero|diagnóstico, `?vista=diagnostico`) y `<DashTabBar items=… active=… after=… diagBadge=…/>`
    (`components/diagnostico/dash-tabs.tsx`) es el renglón: vistas propias + **"Diagnóstico e Inteligencia"** (absorbe
    los viejos "Insights": Redes pasa su TopContent+Insights por `diagExtra`; `?tab=insights` abre Diagnóstico). Estilo
    = subrayado ámbar (el de Plan de Medios). En Diagnóstico se oculta por CSS todo lo que está DESPUÉS del renglón
    (`[data-dash-bar] ~ …` en globals.css), sin desmontar. Plan de Medios: su renglón interno = Impacto Campaña ·
    Eficiencia Medios · Diagnóstico e Inteligencia (reemplazó "Insights Pauta", el motor viejo se borró) · Pauta
    Competencia · Simulador (`PlanMediosSubnav` en las sub-rutas, mismo renglón; `/performance?tab=impacto|eficiencia|
    diagnostico`). CB (Overview/Sugerencias) y Salud de Marca (Lavado/Refri/Cocción/Marca) usan el mismo renglón.
    Pauta Ecommerce y Mkt Canal (iframe en un recuadro) también tienen Tablero · Diagnóstico; Contenido = título →
    Cómo leer → RRSS · UGC · Biblioteca UGC · Adaptación (mismo estilo). Monitoreo = una sola vista, sin pestañas.
    NO volver a poner barras de tabs arriba del título ni un segundo nivel de pestañas.
    **5-nov-2026 (pedido del user): la pestaña se llama «Plan de Mejora» en TODOS los tableros** (antes «Diagnóstico e Inteligencia»; ids/`?vista=diagnostico`/`?tab=diagnostico` no cambian). `DashTabs` acepta `mejorasExtra` (va DENTRO de «Mejoras», después de la lista): /web pasa ahí el chequeo «Medición y consentimiento» (`ConsentCheckSection`), que salió del tablero.
  - **Pestaña Diagnóstico = UN bloque «Plan de mejoras» (5-oct-2026, pedidos del user: "me pierdo" + "primero el análisis"):** dentro,
    partes NUMERADAS 1, 2, 3… (según las que haya): Diagnóstico IA (texto + generar/historial) → Evolución → Metas → Correlaciones →
    Qué funcionó y qué no → parte propia del tablero (`analisisExtra = {titulo, desc, contenido}`, Redes = `TopContentPanel bare`) →
    Contexto (señales `info`) → **Mejoras** (señales + plan/oportunidades/hallazgos IA unificados, sin repetir) → Mis acciones. Afuera:
    Anotaciones. **Semáforo** en Evolución/Metas/Qué funcionó: `lib/insights/semaforo-item.ts` lee "(±X% vs meta)" del texto (mes y YTD;
    verde ≥100% cumpl., ámbar ≥90, rojo; CPM/CPC/costo/posición/rebote = menos es mejor) y si no hay brecha usa `estado` bueno|regular|malo
    que ahora devuelve la IA. Test `npx tsx scripts/insights-semaforo.test.ts`. **Foco de la IA por tablero:** `PLANES_DASH` en
    `app/api/insights/route.ts` → cada tablero recibe SOLO sus KPIs del Seguimiento (overview ve todo).
  - **Cada Diagnóstico = SOLO su tablero (5-oct-2026, pedido del user: "no se pueden cruzar dash", igual en BIP):** `mercadoPack`
    (`lib/insights/datapack.ts`) da a cada tablero solo lo que muestra (Web = tráfico de la competencia; Redes = share of engagement +
    formatos; SEO = share of search, índice, IA; Pauta = nada); `cruceDelTablero` (`lib/signals/cruces.ts`) deja los cruces que mezclan
    tableros (ESOV, SoE vs SoS, demanda, geo, web×SEO) SOLO en overview; el prompt de los tableros prohíbe métricas de otros tableros.
  - Test: `cd apps/web && npx tsx scripts/signals-drean.test.ts`.
  - **Señales rápidas y sin cuelgues (27-sep-2026, /seo-search quedaba "pensando"):** `LoadCtx` corta cada fuente a
    **12 s** (`SourceTimeoutError`; cruces 15 s; pack IA 25 s) y anota `skipped` → una fuente lenta solo se lleva sus
    señales. `computeSignalsDetailed` = caché en memoria por tablero **15 min** (parcial 2 min, pedidos simultáneos
    comparten cálculo; `?fresh=1` la saltea). La ruta devuelve `{signals, skipped, ms, cached, timings}`; el cliente
    aborta a los **30 s** con aviso + "Reintentar" y "Qué hacer ahora" muestra lo que llegó. Cuello medido: la vista
    **`vw_drean_web_monthly_by_channel` (4,7–5,9 s aislada, agrega `web_traffic` entera; el filtro por mes no baja)** →
    precalculada en **`web_monthly_by_channel` (migración 0121, correr en SQL Editor)** por `web-cat-agg` (historia
    completa); lectores vía `lib/web-monthly-channel.ts` (fallback a la vista). SERP de señales = última foto por
    categoría de `seo_rankings` (`getSeoCompetitivo({soloUltimaFecha})`; antes mezclaba 3 fotos → "keywords top-3" inflados).
    Medir loaders: harness con shims de `server-only`/`react.cache`/`getServerSupabase` (no commiteado).
- **Simulador, Pauta de la competencia, Alertas (portado de BIP, sep-2026):**
  - **Plan de Medios con sub-rutas** (`components/pauta/plan-medios-subnav.tsx`): `/performance` (Tablero, sin
    cambios) · `/performance/simulador` · `/performance/competencia`. El sidebar y `isPathAllowed` ya matchean
    por prefijo → quien ve `/performance` ve las sub-rutas.
  - **Simulador** (`lib/simulador.ts` puro + `lib/simulador-server.ts` + `components/simulador/`): curva
    `a·inversión^b` por MEDIO (log-log con ≥4 meses y R²≥0,3; si no, eficiencia promedio con b=0,8), calibrada al
    promedio de los últimos 3 meses cerrados; optimización greedy por retorno marginal con topes 50–200% (los
    medios sin la métrica quedan FIJOS). Meses por medio = `buildPautaMediosMensual` (año actual + anterior,
    PMax fuera, UGC dentro). Offline (TV/OOH/DOOH/radio, `OFFLINE_RE` de señales) = solo contactos. Alcance =
    suma por medio. "Geo Mobile" + "Medios directos" = un medio ("Geo Mobile (Tap Tap)"). Demanda: `search_volume`
    genérico → `forecastDemand`. Data real (sep-26): hay pauta solo desde abr-2026; ago trae muchas filas OMD con
    inversión y sin performance → esos medios se proyectan con su eficiencia de meses con dato (nota en la UI).
    Test: `npx tsx scripts/simulador.test.ts`.
  - **Pauta de la competencia** (`lib/ad-library{,-shared}.ts`, `lib/apify.ts`, `components/competencia-pauta/`):
    Biblioteca de anuncios de Meta vía Apify (`APIFY_API_TOKEN` + `APIFY_ACTOR_AD_LIBRARY`, default
    `apify~facebook-ads-scraper`). Marcas = propia + socialAccounts del tenant + `MARCAS` de competitive-config (sin
    emergentes, máx 10). Match por PALABRA completa del nombre de página ("LG" ≠ "algo"); Florencia/Orbis exigen
    contexto (cocinas/electro…). Tabla `competitor_ads_snapshot` = UNA FILA POR MARCA; cron
    `/api/cron/ad-library` (`?list=1` / `?marca=`) + workflow `ad-library.yml` (lunes 06:00 ART, fan-out por marca).
    Miniaturas espejadas con `mirrorMetaImage` (`adlib/<marca>/<id>.jpg`). **Primera corrida real (24-sep-2026): Apify 403
    "Monthly usage hard limit exceeded"** → la cuenta de Apify de Drean está al tope mensual; hay que subir el límite/plan
    en Apify y re-correr el workflow. La página muestra el motivo (`motivoError` en `lib/ad-library.ts`) en vez de "vacío".
    **Performance estimada (sep-2026, `lib/ad-intensity.ts` puro + `scripts/ad-intensity.test.ts`, MISMO archivo en BIP):** índice de
    intensidad por marca (activos 35% · mensajes distintos 20% · lanzados 30d 20% · sostenidos 30+ días 15% · plataformas 10%, 100 = máx del
    set), "avisos que más sostienen" (días al aire + versiones) y cruce aviso↔posteo orgánico (`social_posts` IG con `copy`, similitud de
    texto ≥0,5) → me gusta/comentarios/views reales (`getAdEngagement`). Validado 24-sep: 17 avisos cruzados. Meta NO publica alcance/
    inversión de anuncios comerciales en AR (verificado: el actor no trae métricas).
    **Filtro de relevancia (29-oct-2026, pedido del user: "hay pauta de Chile… LG que no tiene nada que ver con línea blanca"):** `motivoFuera`/`filtrarRelevantes` (`lib/ad-library-shared.ts`, test `scripts/ad-relevancia.test.ts`) saca avisos de otro país (link .cl/.uy/…, "llegó a Chile"), de Páginas con palabras extra al nombre (revendedores: LG GMCC, Electrogar…) y de otras categorías (TV, celulares, aspiradoras, café, calefones/termotanques…) SALVO que el texto nombre línea blanca. Se aplica al sincronizar y al LEER (limpia lo guardado sin pagar Apify). Snapshot 26-oct: Electrolux 31→12 (14 de Chile), Samsung 8→3, LG 7→1. Avisos institucionales sin categoría se conservan.
    Ambas pantallas (Simulador y Competencia) tienen un bloque **"Cómo funciona"** (`components/knowledge/como-funciona.tsx`).
  - **Mails automáticos APAGADOS (1-dic-2026, pedido del user: «no quiero que me lleguen más mensajes automáticos… no tiene sentido»):** `alertas.yml` sin horario (solo manual) → no salen alertas diarias/semanales, reporte ejecutivo ni envío programado de Mis tableros; se sacó «alertas» de `monitoreo-config.ts` para que el watchdog no lo dé por atrasado. Volver a prenderlo = devolver el `schedule` al workflow.
  - **Alertas y reportes** (`/alerts`, reemplazó el placeholder; sidebar "Alertas y reportes"): `lib/alerts.ts`
    (server) + `lib/alerts-shared.ts` (puro) + `lib/notify.ts` (Resend REST). Candidatas = `computeSignals()` +
    KPIs del Seguimiento bajo `umbralAmarillo` (solo meses CERRADOS) + anuncios nuevos 7d de la competencia.
    Frecuencia (`alert_prefs`): `auto` = resumen semanal los lunes + diario SOLO si hay algo nuevo de prioridad alta.
    Reporte ejecutivo el 1er día hábil (mes cerrado: objetivos, KPIs con brecha, share of search Drean promedio de
    categorías, top alertas, Diagnóstico IA de `overview` si tiene <40 días). Crons `/api/cron/alertas` +
    `/api/cron/reporte-ejecutivo` (`?dry=1`, `?force=1`) + workflow `alertas.yml` (08:00 ART). "Qué te avisaríamos
    hoy" se pide por API al abrir (no en el render). Latido de crons en `alert_log` canal `cron` → `/monitoreo`.
    Validado con data real (dry-run): 12 alertas en ~10s; reporte ago-26 con 4 objetivos, 13 KPIs, SoS 21,5%.
  - **Verificado 6-oct-2026 por REST:** migraciones 0106–0124 corridas (tablas/columnas existen); Apify ad-library OK
    (snapshots 5-oct sin error); WhatsApp sigue apagado (`whatsapp_on=false`, sin EVO_* ni número).
  - **Pendiente para activar (histórico):** (1) correr **`supabase/migrations/0108_alertas.sql`** (competitor_ads_snapshot,
    alert_log, alert_prefs) — sin ella: snapshot vacío con aviso, prefs no se guardan, el diario no se envía;
    (2) env vars en **Vercel, proyecto Dashboard-Mkt** (`dashboard-mkt-seven.vercel.app`): **`RESEND_API_KEY`**,
    **`NOTIFY_FROM`** (remitente con dominio verificado en Resend; default `onboarding@resend.dev` solo entrega a la
    casilla de la cuenta Resend), **`ALERT_RECIPIENTS`** (CSV, fallback si /alerts no tiene destinatarios),
    **`APIFY_ACTOR_AD_LIBRARY`** (opcional) + `APIFY_API_TOKEN` (ya existe) + `NEXT_PUBLIC_APP_URL` (opcional, links).
    Test puro: `npx tsx scripts/alertas-adlib.test.ts`.
  - **WhatsApp (28-sep-2026, fail-safe hasta vincular el número):** los mismos crons mandan también por WhatsApp
    (Evolution API en Railway, runbook `docs/whatsapp-evolution-railway.md`) si está prendido en `/alerts` y la
    instancia `drean-cron` está `open`; si no → saltea, latido `alert_log` canal `whatsapp` (estado `desconectado`/
    `sin_config`, visible en /alerts y /monitoreo) y el email sigue igual. `lib/whatsapp.ts` (server, nunca tira) +
    `lib/whatsapp-shared.ts` (puro: celulares AR → `549…`, mensajes ≤1500 con `*negrita*`; test `scripts/whatsapp.test.ts`)
    + `/api/alertas/whatsapp-test` (GET estado / POST prueba). Frecuencia = la del email; dedupe por canal. Migración 0123
    corrida; falta número + env (PENDIENTES D6).
- **"Guiame paso a paso" (sep-2026, pedido del user: las recomendaciones eran "chino básico"):** todo ítem accionable (Qué hacer ahora, señales, Diagnóstico IA oportunidades/plan/hallazgos a corregir, consent de /web; **el panel 🎓 NO** — 4-oct-2026, es teórico) lleva `<GuiameButton item=…>` (`components/copiloto/guiame-button.tsx`) → `pedirGuia(promptGuia(item))` (`lib/copiloto-guia.ts`, puro) dispara **`window` event `copiloto:ask` {prompt}** → `GlobalDataChat` abre el chat y envía la pregunta en una conversación nueva (en rutas sin copiloto lo monta con `GENERAL`). El prompt arranca con "Guiame paso a paso" → **"Modo guía"** del system prompt (`copiloto.ts`: pasos numerados sin jerga, término técnico entre paréntesis, quién lo hace, dónde hacer clic, mensaje listo para la agencia/dev, tiempo, cómo verificarlo en el tablero). **4-oct-2026: se SACÓ "Cómo hacerlo" de las tarjetas de "Qué hacer ahora" y "Qué hacer (n)" de las señales en TODOS los dash** (pedido del user: queda SOLO "Guiame paso a paso"). Prioridad/Confianza/Esfuerzo = palabras + tooltip (`explicarPrioridad`, `CONFIANZA_AYUDA`, `ESFUERZO_AYUDA` en `lib/recomendacion.ts`); la fórmula solo en el tooltip. Copy nuevo: primero lenguaje simple, técnico entre paréntesis. Test: `npx tsx scripts/copiloto-guia.test.ts`.
- **Lenguaje simple en TODAS las señales + "Mis acciones" (28-sep-2026):** títulos/detalle/pasos de `lib/signals/*` (pauta, redes,
  overview, cruces, drean, web, web-calidad, seo, seo-avanzado), `pauta-fatiga` (motivo), `sc-deep` (CAUSA_TXT), `stats/forecast`
  (METODO_TEXTO) y el 🎓 (KPI_KNOW + FUNC_KNOW) reescritos: primero en palabras, sigla entre paréntesis, acción concreta ("Pedile a la
  agencia…", "Pasá plata de X a Y"). Keys, números y umbrales intactos. **OJO — la copy alimenta lógica:** `estimarEsfuerzo` (regex de
  verbos; se sumaron "pasá plata/bajale/baje/subí/suba/escalá/pausala") y `metricaDeTextos` (términos del catálogo) leen el texto →
  al reescribir, verificar que no cambien (se validó regla por regla: 0 cambios de esfuerzo; donde el texto ya no nombra la métrica,
  la regla fija `Signal.metrica` = id del catálogo, `null` = ninguna). Prompt del Diagnóstico IA también pide lenguaje simple.
  **"Mis acciones":** cada tarjeta de "Qué hacer ahora" tiene La voy a hacer / Hecha / Descartar (id estable `senal:<dash>:<slugKey(key)>` |
  `ia:<dash>:<hash título>`), tabla `recomendacion_seguimiento` (**migración 0122**, RLS sin policies) vía `/api/recomendaciones/seguimiento`
  (sesión + `dashboard_access`, guarda email del autor); bloque arriba del tab con foto (`snapshot`) aunque la señal ya no salga ("ya no
  aparece en los datos"). Sin 0122: aviso, no rompe. **Guarda del Diagnóstico IA** (`lib/insights/guard.ts`): <12 h y sin `force` → devuelve
  el guardado sin llamar a OpenAI; el botón confirma en la página y reenvía `force`. `saveReport` ya no se traga el error (console.error
  status+body + aviso visible). Test: `npx tsx scripts/recomendacion-seguimiento.test.ts`. (27-sep: `insights_report` estaba VACÍA en prod.)
- **Copiloto v2 (motor de BIP) — sep-2026 ("Preguntale a tus datos"):** `app/api/chat/route.ts`
  responde **NDJSON** (`{"type":"step"}` en vivo "Consultando X…" + `{"type":"final",text,charts,
  tables,posts,steps}`), hasta **10 pasos**, tools **en paralelo**, rate limit 30/10min por usuario
  (`lib/chat/rate-limit.ts`, en memoria). Modelo por env **`OPENAI_CHAT_MODEL`** (default
  `gpt-4o-mini` por costo; se permite `gpt-4o`). **Cross-dashboard:** en cualquier dash el modelo ve
  TODOS los sets permitidos por `dashboard_access` (el de la página primero); `get_cruce_mensual`
  (series mensuales alineadas pauta/web/IG/SoS/demanda/trade/facturación/GfK/ecommerce) y
  `get_senales` solo para usuarios sin restricción. Piezas: `registry.ts` (sets por dash →
  `buildChatTools`), `copiloto.ts` (system prompt con método de cruce + `render_chart/table/posts`),
  `contexto.ts` (client-safe: ruta → label/foco/**sugerencias**; también define en qué rutas aparece
  el chat), `calc.ts` (copia pura de BIP: correlación/elasticidad/variación/participación/
  proyección a cierre/CPA/ROAS/reasignación), `pauta-model.ts` (mismo gap-fill del dash: Meta=API vía
  `lib/pauta-medios.ts` `esMedioApi`, OMD solo meses cerrados, PMax excluido), `tools-senales.ts`
  (contrato `signalsSummaryForChat`/`isSignalScope` de `@/lib/signals`; hoy `lib/signals/index.ts`
  es PLACEHOLDER vacío). UI: `components/data-chat.tsx` (lee NDJSON) + `components/chat/{mini-markdown,
  post-cards}.tsx`; `render_posts` recibe solo `ref`s (la tarjeta la arma el server). **No se perdió
  ninguna tool:** mismos nombres v1, ahora parametrizados (período/nivel/medio/categoría/top) y
  compactos; CB/FS leen mirror/`fs_precomputed`/`trade_monthly` (antes paginaban el proyecto CB). Se
  sumaron `get_seguimiento`, `get_mapa_estrategico`, `get_web_mensual/detalle`, `get_pauta_creativos`,
  `get_redes_competencia`, `get_ugc_piezas`, `get_inversion_mkt` (funnel) y chat en `/funnel` y
  `/mapa-estrategico`. Agregar un dash = `tools-<dash>.ts` + entrada en `registry.ts` + contexto en
  `contexto.ts`. **Gotchas de data vistos al validar:** `trade_monthly` trae un "Dic" del año en curso
  (semanas de dic del año anterior) y `mercado_share` tiene filas con mes futuro (2026-11) → las tools
  ignoran meses > hoy; `getIgOrganicSummary` corta en 200 posts (YTD subestimado).
- **Metas por KPI + sistema visual (SEGUIR SIEMPRE, valida ANTES de ejecutar — error recurrente):**
  Cuando se agregan metas a un dashboard NO alcanza con poner el `MetaPanel` (configurador):
  hay que **cablear la meta al gráfico y a los cards**, si no el usuario guarda y no cambia nada.
  Checklist obligatorio por dashboard:
  1. **Leer las metas server-side** en el `page.tsx` con `getMetaKpi(plan, kpi, anio)` de
     `lib/metas-server.ts` (trae valores mensuales `[12]` + config: dirección/umbrales/unidad).
     El `plan` = nombre del menú/catálogo (ej "Web / Ecommerce", "Facebook"). FB va con plan
     propio separado de IG.
  2. **Cards con `MetaKpiCard`** (`components/metas/meta-kpi-card.tsx`): headline = valor del
     **último mes con dato** (no el calendario) + dos filas de comparación **Mes** y **Acum. YTD**,
     cada una con semáforo + barra de avance. Alcance YTD = suma de meses; rate YTD =
     acumulado/acumulado vs promedio de metas.
  3. **Gráfico con meta — APARTE de las cards (estándar de TODOS los dash, pedido del user 28-sep-2026):** fila de
     MetaKpiCards SIN gráfico adentro y después "Evolución mensual · real vs meta" = grilla de 2 columnas con un gráfico
     por KPI, año completo (`MetaEvolChart`, como Plan de Medios; /seo-search ya lo sigue). Gráfico: barras reales + **barra de meta gris pizarra** (`IgAlcanceChart`) y/o
     líneas real+meta (`SocialEngagementChart`, componentes por prop). Etiquetas numéricas en las
     series reales. Ejes de ancho fijo (56px) para que los meses queden **alineados** entre
     gráficos apilados.
  4. **Paleta SOBRIA (respetar el sistema de IG):** datos reales en **azul** (`#1e40af`),
     meta en **gris pizarra** (`#cbd5e1`/`#64748b`), líneas en tinta (`#0f172a`); el
     **verde/amarillo/rojo (`SEMAFORO_COLOR`) es SOLO semáforo/estado**, nunca decorativo ni color
     de meta. Interacciones apiladas = rampa azul monocromática (`ENG_COLORS`).
  5. El guardado del `MetaPanel` ya hace **`router.refresh()`** → los server components toman la
     meta nueva sin recargar. El `MetaPanel` arranca **colapsable/cerrado**.
  6. **ORDEN FIJO EN TODOS LOS DASH (pedido del user 4-oct-2026):** 1º cards con meta → 2º sus gráficos de evolución real vs
     meta (+ MetaPanel) → 3º el resto del contenido (cards secundarias sin meta, cierre proyectado, tablas, etc.). Aplicado en
     /web (cierre + secundarias bajaron), IG/FB (sub-cards debajo de los gráficos) y /floor-share (evolución arriba de rankings).
  7. **Barra de META = celeste claro `#bae6fd`, sin borde (20-nov-2026, pedido del user: «el celeste de BIP»)**; reemplaza el gris pizarra
     en las barras de meta (`MetaEvolChart`, IG alcance, web usuarios/avg sesión). Las líneas de meta siguen grises punteadas. Plan de Medios ·
     Impacto: un gráfico de evolución por renglón (más ancho) y el ON/OFF con rampa azul (Digital→OOH), tipografía chica y solo el total arriba.
  Referencia canónica = `IgOrganicSection` + `FbOrganicSection`. Replicar SIEMPRE ese sistema
  (cards, gráficos, colores, método) en cada dashboard nuevo. **Validar este checklist antes de
  decir que las metas están "listas".**
- **Inversión de Marketing (`/funnel`) sin pestaña Plan de Mejora (20-nov-2026, pedido del user):** queda Tablero · Cargar datos (`DashTabBar` sin `DashTabs`); tablas de los cuatrimestres sin «⬇ Excel» (`data-noexcel`), montos de la tabla de cuentas en una línea.
- **Brand Tracking 2026 cargado (9-dic-2026, PDF «BT2026 Argentina Scorecard» de Mabe):** ola nov-26 MEDIDA en `KANTAR_LAVADO/REFRI/COCCION` (`lib/salud-marca-model.ts`) para todas las marcas del tablero: TOM, SOM, Intención (Top box = la misma que «primera opción»: nov-24/25 del PDF coinciden al número con lo cargado), Poder e índices de la hélice (Significativa / Saliente / Diferente). La proyección nov-26 solo se usa si falta el dato (`computeDreanConsolidado`). Verificado: Equity consolidado 62/35/3 = 33,9 · 34,2 · 33,6 · 33,3 (nov-23…nov-26) = gráfico «Equity» del PDF. Florencia: TOM/SOM nov-24/25 completados del PDF (antes vacíos); sin Poder nov-26 (no está en Predisposición). Electrolux Cocción nov-26: solo Poder/hélice (no está en la tabla de salud). Marcas nuevas del PDF (Gafa/BGH/Candy Lavado, Patrick/Electrolux Refri, Orbis/Philco Cocción) NO se cargaron (sin historia de Poder). La planilla Kantar ahora también puede pisar nov-26.
- **Proyección de Salud de Marca a nov-27 (9-dic-2026, pedido del user; pestaña «Proyección nov-27» de `/salud-marca`):** nivel medido nov-26 + 3 capas. (1) Inercia comercial CALIBRADA: peso de cada tier en el volumen estimado por la identidad share total = Σ peso × share tier (GfK NO trae unidades del mercado, verificado: `mercado_share` solo shares; R² 91–100%) × cuánto construye equity cada tier (pendiente dentro de marca, 6 olas) → «share que construye equity» × β (Lav 0,28 R² 56% n 24; Refri 0,36; Cocc 0,31, confianza media); supone que el share sigue su tendencia de 12 m. (2) Marketing propio: índice = interacciones de calidad de pauta (shares/saves ×2) + videos 100% + ½ video 50% (Meta, TikTok por nombre de campaña, DV360; Brand suma a las 3), ritmo últimos 3 meses vs promedio × elasticidad 0,12 (Sethuraman et al. 2011, rango 0,05–0,24) = SUPUESTO (pauta desde abr-26). (3) Competencia: ESOV = Share of Search − share unidades × 0,05 (Binet & Field) × β = SUPUESTO; share of engagement y avisos de la competencia solo como contexto (sorteos inflan Gafa/Philco). Agregados por la función `sm_impacto_marketing()` (migración 0159, APLICADA). Puro `lib/salud-marca-proyeccion.ts` (test `scripts/salud-marca-proyeccion.test.ts`), server `lib/salud-marca-proyeccion-server.ts`, UI `components/salud-marca/proyeccion.tsx`. Resultado 9-dic: global 33,3 → 34,0 (31,6–36,3); Lav 43,5→43,7 · Refri 17,1→18,5 · Cocc 12,3→14,0. Recalibrar capas 2 y 3 con la ola nov-27.
- **Salud de Marca sin pestaña Plan de Mejora y ponderación por año (20-nov-2026, pedido del user):** `/salud-marca` sin `<DashTabs>`; `SM_WEIGHTS` (`lib/salud-marca-model.ts`) = ponderación oficial que pasó el user 20-nov: 2023 60/30/10 · 2024 61/35/4 · 2025 62/35/3 · 2026 62/35/3 (Lav/Refri/Cocc; se probó 60/30/10 para 2026 y se volvió a 62/35/3). Lo usa también el Obj.4 de /overview.
- **Mercado (GfK) sin pestaña Plan de Mejora (20-nov-2026, pedido del user):** `/mercado` ya no usa `<DashTabs>`; gráficos sin scroll horizontal y con el alto del panel «Mayores variaciones».
- **Floor Share GENERAL = presencia en el piso (24-nov-2026, pedido del user: "no tiene nada que ver la facturación"):** el general (real y meta) pondera cada categoría por las UNIDADES exhibidas (`pesosPiso` en `lib/categorias.ts`), nunca por `CATEGORIA_PESOS` (62/35/3 de facturación). Aplica en `trade_monthly` (Seguimiento, chat, señales; columnas nuevas `fs_u_lavado/refri/coccion`, migración 0153 aplicada), meta general del Seguimiento (unidades del mes; mes sin relevamiento = último con dato), /floor-share (objetivo general + MetaPanel), Heat Map y Mapa visual. Real 2026: ene 21,3% → nov 25,5% (+4,2 pp; con los pesos viejos daba 22,9 → 26,3).
- **Seguimiento Objetivos sin pestaña Plan de Mejora y objetivos en verde desde 95% (18-nov-2026, pedido del user):** `/overview` no usa `<DashTabs>`; el semáforo del hero (`UMBRAL` en `objetivos-hero.tsx`) = verde ≥94,5 (lo que se ve como «95%»), ámbar ≥90.
- **Seguimiento Objetivos (`/overview`) — Mapa Estratégico → cumplimiento por categoría:**
  el índice se llama **"Seguimiento Objetivos"** y tiene 2 tabs: **"Estado de KPIs"** y **"OKR
  Mkt"** (los objetivos viejos). El tab "Estado de KPIs" trae un **selector interno General /
  Lavado / Refrigeración / Cocción** (`components/objetivos/seguimiento-view.tsx`, cliente): en
  cada vista muestra `ObjetivosHero` (hero-cards) + `KpiScorecard`. Las 4 vistas se precomputan
  server-side en UNA pasada (`objetivos-por-categoria.ts` → `getSeguimientoCompleto`, que junta
  `getSeguimientoObjetivos` (General) + `getSeguimientoPorCategoria` (las 3 cats); `getSeguimientoKpis`
  está memoizado por request con React `cache()` → la parte pesada corre una sola vez), y el selector
  cliente cambia al instante. `ObjetivosHero`/`KpiScorecard` son `"use client"`. **OJO perf:** NO
  envolver `getSeguimientoKpis` en `unstable_cache` — sus queries usan `getServerSupabase()` →
  `cookies()`, que explota fuera del scope del request (una vez rompió el dash: quedaba ~98% con
  cobertura 20%, calculado solo con CB/Floor Share que van por REST). Los `unstable_cache` OK son
  los REST service-key (sin cookies): `getWebIgCatRows`, `getWebMonthlySeguimiento`. **PERF (medido
  sep-2026 con instrumentación en el header del dash — `⏱ real` clic→pantalla + `server` por grupo):
  server bajó de ~50s a ~3s.** Lo dominaban DOS cosas:
  1. **Vistas web lentas** (agregan `web_landing_daily`, tabla enorme): `vw_drean_web_daily_kpis`
     (~6.7s) → reemplazada por `vw_drean_web_monthly` + `..._by_channel` (mensuales, ~10x); y
     `vw_drean_web_by_category` (~8.8s) → **precalculada** en `web_monthly_by_category` (migración
     0101) por el cron `web-cat-agg` (cada 6h); `getWebIgCatRows` la lee al instante (fallback a la
     vista si está vacía).
  2. **CB / Floor Share = EL CUELLO PRINCIPAL (~26s SOLO Floor Share).** `getCbRows({})` y
     `getFloorShareRows({})` **paginaban la tabla CB entera** (proyecto CB, lento, N round-trips
     seriales) **EN CADA render**. **OJO clave:** `unstable_cache` NO lo salvaba porque la página
     `/overview` tiene `fetchCache = "force-no-store"`, que **desactiva la Data Cache de todo lo que
     cuelga de ella** → la cache no persistía nunca (se medía el mismo tiempo en cada visita).
     **Solución (patrón correcto, = web):** el cron `trade-agg` (cada 6h, workflow_dispatch p/backfill)
     calcula el resultado mensual desde CB en background y lo guarda en la tabla `trade_monthly`
     (migración 0102, **proyecto PRINCIPAL**: cb_pct + fs_general/lavado/refri/coccion por mes). El
     render lee esas ~12 filas al instante (`getTradeMonthly` en `lib/trade-monthly.ts`, ~300ms). El
     cómputo lento (`computeTradeMonthlyFromCb`, mismo módulo) vive SOLO en el cron. NO volver a
     paginar CB/Floor Share desde el render del Seguimiento. (El `skipTrade` de `getSeguimientoKpis`
     quedó dormido — se probó un deferral cliente que movía los resultados al llegar; se descartó por
     el precálculo.)
  NO consultar esas vistas lentas ni las tablas CB directo desde el render del Seguimiento. Idea
  central: *si cumplís el 100% de las
  metas de los KPIs, cumplís el 100% de los objetivos estratégicos.* Piezas:
  - **Mapa** (`/mapa-estrategico`): modelo **aplanado** (`mapa-estrategico-config.ts`).
    Objetivo `{id,nombre,color,peso}` (peso estratégico, se normaliza a 100% entre objetivos).
    KPI `{nombre, vinculos:Record<objId,pesoInbound>, mix?:Record<cat,%>}`. Regla: **la suma de
    pesos inbound por objetivo se capa en 100%** (el editor lo fuerza). El **mix** (Brand/Lavado/
    Refrigeración/Cocción, suma 100) desglosa la meta total del KPI por categoría. **UI (4-oct-2026, pedido del user):** orden 1 Objetivos → 2 Metas
    de los objetivos → 3 Aporte de cada KPI → 4 Mix por categoría → 5 Composición; los 5 son desplegables y arrancan CERRADOS;
    % de la matriz en 13px. **Persistido en
    la tabla `mapa_estrategico`** (singleton id=1, jsonb `objetivos`+`planes`) — NO localStorage
    (había un draft localStorage de safety, pero la **fuente de verdad es la DB**; una vez se
    perdió toda la config por guardar solo en localStorage → NUNCA volver a eso). Lee SSR con
    `getMapaConfig()` (`mapa-server.ts`), se pasa como `initial` al editor (sin fetch cliente que
    tarda por cold start). Guardado vía `/api/mapa-estrategico`.
    **20-nov-2026 (pedido del user, para mostrarlo al directorio):** arriba de la página, el **mapa visual** (`components/mapa-estrategico/mapa-visual.tsx`, mismo diseño que el de BIP: objetivos con ponderación + meta del año por categoría → KPIs que lo mueven con ponderación + meta del año; Instagram lee metas de «Redes Sociales», Floor Share = Σ cat × peso) y abajo el editor 1–5. Se SACÓ «¿Tus pesos se sostienen en tus datos?» (componente borrado; la API `/api/mapa-estrategico/validacion` queda). **v2 (20-nov):** «Peso» (no «Ponderación»), «Refri», categorías en negrita; metas = valor de DICIEMBRE (objetivos y KPIs tasa; KPIs de volumen = total del año); en la raíz la meta de Salud de Marca a dic = Σ objetivo (general = Σ cat × peso) × peso; tarjetas de KPI en una línea por renglón (mismo alto).
  - **Rollup** (`objetivos-rollup.ts` → `getSeguimientoObjetivos`): `cumpl(KPI)=min(real/meta,100)`;
    `cumpl(objetivo)=Σ pesoInbound×cumpl(KPI)` (renormalizado sobre KPIs con dato → `cobertura`);
    **Salud de Marca** = Σ pesoEstratégico×cumpl(objetivo). Meta de negocio del objetivo =
    Σ (meta por categoría × peso categoría) con mix nov-25 (`categorias.ts`
    `CATEGORIA_PESOS`=Lav62/Ref35/Coc3). Metas de objetivos = plan **"Objetivos Estratégicos"** en
    `kpi_meta_valores` (por categoría Lavado/Refrigeración/Cocción).
  - **Desglose por categoría (reemplazó la capa Kantar):** cada KPI trae `realM` + **`realCatM`**
    (real por Brand/Lav/Refri/Cocc) desde `objetivos-kpis.ts`. SUM (alcance/impr/clicks/usuarios/
    alcance IG) = share de la fuente; Floor Share directo por góndola; **Avg Sesión/Frecuencia/
    VTR/CB/Tasa de conversión/Engagement = total** (mismo valor a las 3 — son KPIs "generales"
    por decisión del usuario). OJO: **Conversión queda total-only** porque
    `vw_drean_web_by_category` trae `conversiones=0` por categoría (el dato de conversión solo
    existe a nivel total en `vw_drean_web_daily_kpis`). El rollup usa el **mix del Mapa**: `meta_cat = metaTotal ×
    (mix[cat]+mix[Brand])` para SUM (meta igual en las 3 para tasas); **Brand suma a las 3
    categorías** (meta y real). `cumpl(objetivo,cat)=Σ peso×cumpl(KPI,cat)` y **`resultado =
    meta × cumpl/100`** → si los KPIs se cumplen al 100%, el resultado iguala la meta. Salud de
    Marca por cat = 0.25·Σ(TOM+SOM+IC+Poder). **Ya NO se usa `getDreanSerie`/Kantar en el rollup.**
    **Desglose por categoría del hero (4-oct-2026):** usa cumplimiento ACUMULADO YTD por categoría (`cumplKpiCatYtd`; antes era
    solo el mes ref → General 30,6 vs arriba 33,7) y la fila General = el MISMO "Resultado acum." de arriba (Σcat×peso no lo
    iguala: Brand cuenta en las 3 categorías y cada KPI se topa en 100% por categoría). Validado sep-26: cats 40,2/19,5/13,2.
  - **Mix cargado (sep-2026):** el usuario definió un mix **único** `Brand 30/Lavado 35/Refri 20/
    Cocción 15` aplicado a los 5 KPIs de suma (Alcance único, Impresiones, Clicks, Tráfico web
    usuarios, Alcance orgánico) — escrito en `mapa_estrategico`. Los demás (engagement, conversión,
    avg sesión, frecuencia, VTR, CB) son **generales** (total, sin mix). Estado DB validado: metas
    de objetivos completas (plan "Objetivos Estratégicos", 4 obj × 3 cat × 12 = 144 filas);
    objetivos = TOM/SOM/Intención/Poder (ids legacy `awareness/poder/impacto/o4` respectivamente,
    los 4 conectados). Shares reales OK (Pauta jul Brand 42/Refri 28/Cocc 22/Lav 7; Web usuarios
    Lav 38/Cocc 28/Refri 28/Brand 5; IG reach Lav 39/Refri 28/Cocc 17/Brand 16). **OJO:** como el
    mix se guarda en la config del Mapa, si el usuario re-guarda desde el editor debe conservarlo.
  - **Ojo:** Inversión (Pauta) NO va en el Mapa (no aporta a ningún objetivo) → se excluye del
    scorecard filtrado del hero. KPIs del scorecard: solo los mapeados en el Mapa. CB queda
    **total-only** (el proyecto CB no es alcanzable desde el sandbox; para CB por categoría hay que
    mapear la división de cada tienda). Componentes: `components/objetivos/{objetivos-hero,
    kpi-scorecard}.tsx`, `components/mapa-estrategico/mapa-editor.tsx`.
- **KPIs de mercado con metas + Search Console (sep-2026, portado de BIP):**
  - **Plan del Mapa "Mercado y competencia"** (`mapa-catalogo.ts`; claves exactas = `MERCADO_KPIS` en
    `lib/mercado-kpis.ts`, puro/client-safe): **Share of Search** (Σvol Drean ÷ Σvol set, `vw_share_of_search`;
    por cat lavarropas→Lavado/heladeras→Refri/cocinas→Cocción; meses cerrados), **Share of engagement**
    (likes+coment. de `dreanargentina` ÷ set en `social_posts` IG+FB, ventana común — `shareOfEngagement` de
    `lib/signals/model`, total-only), **Visibilidad en IA** (`seo_llmo`, ignora corridas con 0 prompts: **sep-2026
    vino todo en 0** → usa ago y la card lo avisa), **Índice de posición SEO** (`seo_index_history`, **dirección
    "down"**). IA e índice: total = Σcat × `CATEGORIA_PESOS` renormalizado; son fotos (cuentan en el mes del
    relevamiento, incluso el en curso). Unidad del índice = `KpiUnit "pts"`. Real cableado en `getSeguimientoKpis`
    (con `realCatM` salvo SoE) vía `lib/mercado-kpis-server.ts` (REST service key + React `cache()`, ~1s). Solo
    suman al rollup si el usuario los conecta en el Mapa (hoy NO están conectados ni tienen metas).
  - **UI:** `/seo-search` arriba = `MercadoMetasSection` (MetaKpiCard con gráfico real vs meta DENTRO — prop
    `children` nueva — + MetaPanel plan "Mercado y competencia"); `/redes` ya NO muestra el bloque Share of engagement (sacado 20-nov-2026,
    pedido del user; el KPI sigue en el Mapa/Seguimiento). `getMetaKpi(..., defaults)` y `MetaPanel` `KpiSpec.direccion` = dirección por defecto sin config.
    Valores reales (24-sep-2026): SoS ago 23,8% (Lav 41,8/Refri 9,7/Cocc 12,9); SoE ~1% (Gafa se lleva ~89%);
    IA ago 12,4%; índice ago 15,8 → sep 12,3.
  - **Search Console** (`lib/search-console.ts`): OAuth de env (`GOOGLE_CLIENT_ID/SECRET/REFRESH_TOKEN`, el de
    GA4), propiedad `sc-domain:drean.com.ar` o URL-prefix (`pickSite`). Snapshot en **`search_console_snapshot`**
    (id=1) → **correr migración `0107_search_console.sql`**. Cron `/api/cron/search-console` + workflow
    `search-console-sync.yml` (martes 06:40 UTC + manual), registrado en `PROCS` (monitoreo/watchdog). UI al final
    de `/seo-search` con estados `no_table / empty / no_creds / no_scope / api_disabled / no_site`. Señales
    `cruce_sc_*` ya leen el snapshot (`loadCruces`). Error transitorio NO pisa un snapshot bueno.
  - **HABILITADO 24-sep-2026:** refresh token regenerado con 4 scopes (analytics.readonly + adwords + webmasters.readonly + spreadsheets.readonly) y pegado en Vercel. Validado en prod: SC `estado ok` (site `https://www.drean.com.ar/`, 13 meses, 250 queries, 25 páginas); GA4 y Google Ads siguen `auth OK`. Alertas: tablas 0106-0109 corridas, destinatarios cargados en `/alerts` (dry-run 12 alertas → 1 destinatario). Pasos de referencia (por si hay que regenerar): (1) Google Cloud del
    cliente OAuth (proyecto `994976985`; el `GOOGLE_CLIENT_ID` de Vercel empieza con `994976985-`. = proyecto de Cloud
    **`cuadros-basicos`**. OJO: NO es `N8N-Analytics-Web` (515411851945)) → habilitar **Google Search Console API**. (2) OAuth Playground
    (developers.google.com/oauthplayground) → ⚙ "Use your own OAuth credentials" con `GOOGLE_CLIENT_ID/SECRET`
    (el cliente debe tener `https://developers.google.com/oauthplayground` como redirect URI) → scopes
    **los 3**: `https://www.googleapis.com/auth/analytics.readonly` + `https://www.googleapis.com/auth/adwords` +
    `https://www.googleapis.com/auth/webmasters.readonly` (si falta uno se rompe GA4 o Google Ads) → autorizar
    con la cuenta Google que ve GA4, las cuentas de Ads **y** la propiedad drean.com.ar en Search Console (si no,
    darle acceso en SC → Configuración → Usuarios y permisos) → "Exchange authorization code for tokens".
    (3) Pegar el refresh token en Vercel `GOOGLE_REFRESH_TOKEN` (Production) + redeploy (si también está en
    GitHub secrets, actualizarlo). (4) Actions → "Search Console sync" → Run workflow. Validar: `ga4-sync` y
    `google-ads-sync` siguen OK.

## Mejoras portadas de BIP (27-sep-2026, 5 frentes, PRs #739–#743)
> Migraciones **0110, 0115–0120** (bundle único idempotente; el user las corre en el SQL Editor). Todo es fail-safe sin ellas
> (aviso en la UI). Workflows nuevos: ~~`sync-macro.yml`~~ (borrado 21-oct, ver "Tipo de cambio"), `competencia-ig.yml` (diario),
> `seo-audit.yml` (lunes); `llmo-sync` pasa a semanal; `web-cat-agg` suma el paso web-calidad; `alertas.yml` suma tableros-envio.
- **Estadística + confianza (#742):** `lib/stats/*` (pronóstico, P(meta) 2.000 sims, Shapley, sugerir, validación; mmm/prng) +
  `lib/objetivos-pronostico.ts` → /overview: cierre proyectado + probabilidad por KPI/objetivo/Salud de Marca y "qué explica
  el resultado" (Shapley). `histM` solo pronostica con ≥10 meses (`histParaPronostico`; GA4 2025 tiene hueco jun–oct).
  "Sugerir metas" en MetaPanel (`/api/metas/historia`), "Validar con mis datos" en el Mapa (vs share GfK), marca vs activación
  60:40 en Eficiencia Medios. **Moneda = solo "$" y "USD" (TC REAL de finanzas, ver "Tipo de cambio"). REGLA: SIN inflación/IPC en NINGÚN lado** (28-sep-2026, user: "solo
  valores reales en $ y luego USD, nada más, inflación no suma") → no hay pesos constantes ni deflactor: "Validar con mis datos" y
  el MMM-lite usan $ nominales tal cual. `indices_macro` (0110) quedó SIN USO desde el 21-oct (no borrar la tabla). /performance convierte server-side (`?moneda=usd`; `constantes` de links viejos cae a "$"); /funnel tiene su propio $/USD
  (columnas de `bgt_marketing`). Guía 🎓 `moneda_montos`. "Qué hacer ahora" (`lib/recomendacion.ts`) arriba
  del Diagnóstico. `metricas.ts` = catálogo con nombres EXACTOS del Seguimiento. Salud de los datos (`components/data-health.tsx`)
  bajo el título de 6 tableros, misma regla que /monitoreo (cadencias deben coincidir: test `data-health`); NO usar `web_traffic`.
  Data real 27-sep: Salud de Marca YTD 92,5%, brecha −7,5 pts (VTR −2,7, Frecuencia −1,5, CB −0,9); Pauta con 5 meses → objetivos
  sin proyección hasta cerrar sep.
- **Inversión diaria por medio (28-sep, rama `claude/drean-inversion-diaria`, pedido del user "se gastaron el mes en 3 días"):**
  la tabla "Ritmo de inversión" (pacing) se SACÓ de Impacto Campaña (el user: "no tiene sentido"); `lib/pauta-pacing*` queda
  solo para las señales `pauta_pacing_*`. En **Eficiencia Medios** arriba: `components/pauta/inversion-diaria-section.tsx` +
  `lib/pauta-diaria.ts` (puro, test `scripts/pauta-diaria.test.ts`) + `lib/pauta-diaria-server.ts` (REST). **Granularidad
  validada:** Google Search/Demand Gen DIARIO (`google_ads_creatives`, desde 2026-04-08; PMax no está); **Meta era solo
  MENSUAL** → migración **`0124_meta_paid_daily.sql`** + `meta-paid-sync` ahora guarda gasto por día×campaña (misma llamada
  `time_increment=1` de días activos, + `spend`); sin la tabla Meta se evalúa por mes + concentración por campaña
  (`dias_activos`); **DV360 solo mensual** (se dice en la UI). Reglas: pico = día >3× mediana 14 d previos con gasto (≥5 días,
  >$150K); "mes normal" = MEDIANA de 3 meses cerrados escalada al plan de Inversión (meta Pauta Mkt) del mes; urgente = ≥50%
  de un mes normal en ≤5 días (inicio de mes o ráfaga >2× el nivel previo), ritmo >1,5× en los primeros 10 días, o un día
  ≥20% del mes. Señal **`gasto_diario_anomalo_*`** (`lib/signals/pauta-diaria.ts`, urgente→alta → aviso diario de /alerts;
  keys por medio+mes). Data real: Meta ago-26 = 4 campañas `_Diario` de 3 días se llevaron $41,6M (66% del mes) → urgente.
- **TikTok Ads vía la app de BIP (19-oct-2026):** cuenta "Mabe Argentina" (advertiser 7601141532934225927) conectada en BIP (tenant
  bip-test, Nango `tiktok-ads`; 28-oct renombrado «Drean TikTok» y marcado interno — NO borrarlo: corta la pauta TikTok de Drean). `api/cron/tiktok-sync` toma el token de Nango de BIP (o `TIKTOK_ACCESS_TOKEN`) y escribe el MES por
  categoría×objetivo en `pauta_performance` (upsert por la clave única + borra lo que sobra; meses sin inversión en la API = se deja la carga
  manual) → todo el dash lo lee sin cambios (TikTok NO va en `API_MEDIOS`). Validado: API = planilla OMD al peso salvo mayo (manual $6,23M vs
  API $10,54M) y agosto (manual sin impresiones). Categoría por nombre de campaña; REACH=Awareness, resto=Consideración. La API rechaza
  rangos >30 días con stat_time_day (se trocea). **Piezas (19-oct):** el mismo cron arma `meta-thumbs/tiktok/index.json` (anuncio × mes +
  portada espejada en `tiktok/<ad_id>.jpg`; Spark Ads → oEmbed del post) y /performance (Eficiencia Medios) lo muestra con PiezaGrid. Ojo al
  reconectar en BIP: si el navegador tiene sesión de TikTok con el usuario de BIP, autoriza la cuenta "BIP_2ikwy4" y NO Mabe (pasó el 19-oct). **26-oct-2026 (X-01): el token ya NO sale de Nango con la clave maestra: el cron lo pide a `BIP_PARTNER_URL`/api/partner/tiktok-token con `PARTNER_TIKTOK_SECRET` (BIP entrega solo esa conexión, `PARTNER_TIKTOK_CONNECTION_ID`); validado dry-run + log "entregado". El camino viejo queda de respaldo solo si faltan esas env.** **21-oct-2026: el cron diario fallaba desde ≥11-oct (faltaban env en Vercel) → el user cargó en Vercel Drean `BIP_NANGO_HOST`, `BIP_NANGO_SECRET_KEY`, `TIKTOK_NANGO_CONNECTION_ID` y `TIKTOK_ADVERTISER_ID` y corrió la migración 0074 (`tiktok_creatives`, con grants). Validado: dry-run OK y backfill days=203 → 5.874 filas desde 2026-04-06 con cuartiles (video completo abr–jul 0,5–0,7%, ago 3,7%, sep 5,4%; 6 s: 1% → 9,5%). NO volver a pedírselo.**
- **Mkt Canal · subir reporte (20-oct-2026, opción A del user):** arriba del iframe de `/mkt-canal`, "Subir el reporte de un retailer"
  (`components/mkt-canal/subir-reporte.tsx`): PDF/imagen/Excel → `/api/mkt-canal` POST (gpt-4o-mini con visión/PDF, env
  `OPENAI_MKT_CANAL_MODEL`; ~centavos por archivo; **PDF/imágenes = gpt-4o** (env `OPENAI_MKT_CANAL_VISION_MODEL`, ~US$0,05/PDF, 20-oct: mini se salteaba la tabla de Meta del PDF de Naldo); archivos >4 MB suben directo al bucket privado `mkt-canal-uploads`) devuelve filas SIN escribir → el user corrige en la tabla → PUT upsert en
  `mkt_canal_acciones` por cliente·acción·mes·plataforma (lo que el reporte no trae, ej. inversión, conserva lo guardado). Acceso =
  sesión + `dashboard_access` a /mkt-canal. **Sesiones (20-oct, pedido del user, para la tasa de conversión):** columna `sesiones` (**migración 0127, corrida por el user 20-oct, verificado REST**); el tablero muestra Sesiones + tasa = conv ÷ sesiones SOLO de filas con ambos datos. Núcleo puro `lib/mkt-canal-core.ts` (test `scripts/mkt-canal.test.ts`). **Inversión Oncity jun–sep (20-oct):** cargada desde el flow `Flow_Drean_Junio-Dic_Oncity.xlsm` = PLANIFICADA, sin IVA ni fee 5% (totales = fila MEDIOS al peso); regla del user: dos acciones en un mes → cada medio mitad y mitad; Catálogo Digital = plataforma `Catálogo`. Pendiente: el user pidió la inversión EJECUTADA (reemplaza a la planificada). **No probado contra
  OpenAI** (primera prueba real = el primer reporte de Oncity que suba el user).
- **Escalar / mantener / cortar piezas de video (31-oct-2026, pedido del user, método "Scale & Kill + CPMr vs CPA" de un posteo):** sección en
  **Eficiencia Medios** (`components/pauta/escalar-cortar.tsx` + puro `lib/pauta-escalar.ts`, test `scripts/pauta-escalar.test.ts`, 🎓 `escalar_cortar`).
  Drean no tiene ventas por anuncio → resultado = **video visto al 100%**; costo = inversión ÷ videos completos, año en curso, por medio (Meta por
  permalink, TikTok del manifiesto, DV360 Programmatic/Demand Gen/Marketplace en USD × TC REAL; YouTube sin nombre de pieza y Demand Gen de Google Ads
  sin videos vistos NO entran; piezas con <10 videos completos = imagen/clic, fuera). Meta = mediana del medio (piezas con ≥30 completos), editable en pantalla (no se guarda). Videos ~ Poisson → tasa
  Gamma(k+0,5, inv); escalar/cortar = 90% seguro de estar >20% mejor/peor que la meta (`MARGEN`; sin margen, con tanto volumen marcaba "cortar" a
  piezas 3% más caras). Gráfico 2 = costo por mil alcanzados (Meta/TikTok, alcance sumado por mes) o por mil impresiones (DV360) vs costo, cortado en
  mediana y meta (ambos ejes de inversión/costo por mil en escala log; v2 31-oct: «Cómo leer» + 🎓 por gráfico `escalar_grafico1/2`). Data real 31-oct: Meta 177 piezas, cortar 70 ($38,1M); TikTok 84, cortar 29 ($41,7M); Programmatic 42, cortar 2.
- **Edad × medio y formato (21-nov-2026, pedido del user, idea de un posteo «qué formato de IG convierte mejor por edad»):** última sección de **Eficiencia Medios** (`components/pauta/edad-medio.tsx`, puro `lib/pauta-edad.ts` + test `scripts/pauta-edad.test.ts`, server `lib/pauta-edad-server.ts` = `guardarEdad`/`getPautaEdad`). **«Formato» = ubicación de Meta (IG Feed / Reels / Stories / Explore, FB Feed…), que el user SÍ quiere; lo que NO quiere es ubicación geográfica** (malentendido del 21-nov: se sacó y se volvió a poner). En los demás medios formato = el medio. Vista «Por formato» / «Por medio», filtro video / imagen / texto, resultado (clics, videos completos, interacciones, impresiones) y mes. Tabla **`pauta_edad`** (migración 0150: medio, mes, pieza, edad, formato, estimado, tipo, impresiones, clics, videos completos, interacciones, inversión, moneda) que llenan los crons con `?edad=1`: Meta (por anuncio `breakdowns=age` y aparte `publisher_platform,platform_position` — **Meta NO permite edad + ubicación juntas** (doc oficial de breakdowns) → `cruzarMeta` reparte cada edad entre las ubicaciones del anuncio por el peso en esa métrica: exacto con una sola ubicación, `estimado` si no, % en pantalla; clics = link_click), TikTok (reporte AUDIENCE ad_id × age; si rechaza métricas de video reintenta con las básicas), DV360 (FILTER_AGE por line item, USD → $ con TC REAL al leer), Google Ads (`age_range_view` por grupo; Search = texto, Demand Gen video/imagen; PMax fuera). Paso «Edad…» en cada workflow después del sync normal. Tramos comunes 18-24…45-54, 55+ (TikTok no separa 55-64/65+); 13-17 se ignora. **Primera carga 21-nov (verificado en la base):** Meta abr–nov (= `meta_paid_creatives` al peso). **21-nov (pedido del user): se BORRARON las 174 filas `source=looker_export` de `meta_paid_creatives`** (carga manual vieja de abr/may-26 desde Looker: plataformas programmatic/tiktok/youtube, NO Meta, $43,3M; backup solo en el scratchpad de esa sesión). Esos medios ya vienen de DV360 y TikTok por API; no volver a cargarlas, Google Search y Demand Gen sep–nov (= reporte OMD al peso; Google Ads v25 rechaza `metrics.video_views` en age_range_view → videos completos = impresiones × p100), TikTok sep–nov (oct–nov sin inversión: OMD lo discontinuó). **Meta = 100% estimado:** todos los anuncios corren en varias ubicaciones (Advantage+). **DV360 con edad (21-nov, #1095):** `?edad=1` prueba `DV360_EDAD_CANDIDATOS` en orden y usa la primera que la API acepta (la respuesta trae `intentos`). Andan: YouTube = reporte **YOUTUBE + FILTER_TRUEVIEW_AGE** (edad real del público; abr–nov US$140.992 = `dv360_creatives` al dólar); resto (Programmatic + Marketplace + Demand Gen de DV360, todo bajo «Programmatic») = **STANDARD + FILTER_TARGETED_AGE** (US$77.310 = suma de esos canales al dólar; 51% «Sin dato»; qué mide exactamente «targeted age» vs el público real: sin verificar). FILTER_AGE («Adjusted») da «combination invalid» siempre. GA4 por edad (`ga4_demo_age_gender`) vacía desde may-26. **Backfill abr–nov hecho (#1097, input `edad_desde` en tiktok/google-ads-sync). Verificación 21-nov (SQL): los 6 medios × 8 meses = fuente al peso en inversión, impresiones y clics (YouTube jul clics −0,2%). «Sin dato» de edad: Programmatic 51%, Demand Gen 32%, Google Search 11%, YouTube 6%, Meta/TikTok <1%.** **24-nov-2026 (pedido del user: «no se entiende nada»): la sección pasó a «Mejores formatos por edad · video e imagen» = dos tablas (video: costo por reproducción vista al 50%+; imagen: costo por clic) con los 3 formatos más baratos por edad (`rankingFormatos`, ≥5% de la inversión de la edad y ≥10 resultados) + selector de mes; se sacaron burbujas, botones y la vista por medio. Columna nueva `video_p50` (migración 0154, aplicada): Meta video_p50_watched_actions, TikTok video_views_p50, Google Ads p50 rate × impresiones, DV360 YouTube «Midpoint Views» (candidato yt0, si la API lo rechaza cae a yt1 sin p50).**
- **Plan de Medios (#740, sin migración):** ritmo de inversión (`lib/pauta-pacing.ts`, ~~Impacto Campaña~~ sacado de la UI 28-sep; OMD sin cargar = rango;
  sep-26 $148M, cierre $163–385M vs meta $474M), fatiga creativa MENSUAL (`lib/pauta-fatiga.ts`, Eficiencia Medios; 2 banners DV360),
  MMM-lite en el Simulador ("dato insuficiente" hasta 12 meses), `adBelongsToBrand`. Sin conversiones de Google Ads en las tablas.
  LG: 8/16 avisos son de revendedores (sin exclusión todavía).
- **Redes (#739):** cron `/api/cron/competencia-ig` (`bd|snaps|temas`) = Business Discovery ANTES del scraper n8n+Apify (fallback),
  por SHORTCODE. Fotos por edad → `social_post_snapshots` (0115) → ER comparable (mediana madura; el promedio viejo lo inflaban
  sorteos: Gafa 4,9% vs 0,03%). FB orgánico vs pago = `is_from_ads` **O** `isPaidOutlier` (la heurística nunca se apaga). Stories IG
  acumuladas por máximo. Formatos/horarios propios (mar 12–18 h mejor), pauta probable, temas (`social_posts.tema`, 0116).
  No verificado contra la API real de Meta. Revisar: señal de sentimiento dice "74% negativo" para Drean (parece alto).
  **Paridad BD ↔ scraper (28-sep, rama `claude/drean-bd-paridad`):** en Drean BD es ADITIVO (el scraper n8n+Apify sigue
  corriendo 07:00 UTC y hace upsert merge por url). `bdMetricPatch` (`lib/bd-paridad.ts`): BD solo SUBE contadores
  (likes/coment./views), no reemplaza followers del post, nunca null; posts que solo trae BD reciben pilar (parte `pilar`,
  gpt-4o-mini, 5 pilares del scraper); las fotos "apify" no re-registran lo que BD ya fotografió. Lo que BD NO trae: texto
  de comentarios (sentimiento), alcance, FB, TikTok, Stories. Test `npx tsx scripts/bd-paridad.test.ts`.
  **Scraper sin n8n (28-sep, rama `claude/drean-scraper-sin-n8n`):** `/api/cron/competencia-social` (`part=fb|ig|web|fbfol`,
  `?dry=1`) + `competencia-social.yml` reemplazan los n8n "Social Scraper" (FB diario; IG por Apify solo comentarios,
  lunes) y "Competitor Web Traffic Sync" (SimilarWeb domingo). Ports literales del mapeo n8n + `mergeSocialRow` sin
  pérdida; NO escribe hasta `COMPETENCIA_SCRAPER_CODE=1` (con el flag, BD suma la cuenta propia). Mapa n8n reconstruido
  desde la data (el vivo ≠ export: FB = posts-scraper sin copy/miniatura, web = radeance + Samsung, sin TikTok) y plan
  de corte en **`docs/n8n-migracion.md`**. Paridad: `npx tsx scripts/n8n-paridad.ts fb.json ig.json web.json`.
  Test `scripts/competencia-scraper.test.ts`. **13-oct-2026: corte HECHO** (flag activo, verificado en el log del 12-oct; el user despublicó todos los flows de n8n). **`fbfol` (seguidores de Páginas FB → `social_followers`) escribe SIN el flag** (1-oct-2026: n8n nunca los cargó, FB quedó en may-2026 y el engagement FB se calculaba con seguidores viejos); domingo 00:05 UTC, validado en dry-run (Drean 129.767, Electrolux 5,30M). **Volumen "razonable" (decisión del user, NO paridad con n8n):** FB 10 posts
  por Página lun y jue (`COMPETENCIA_FB_DIAS`/`_LIMIT`), pilar con gpt-4o-mini; las marcas publican 8–18 posts/mes en FB. **SimilarWeb (web competencia) = mensual, día 15** (el
  dato es por mes; n8n lo bajaba cada domingo y repetía el mismo número 4 semanas).
- **Web / SEO (#743):** /web = cierre proyectado del mes (sep: ingresos $428M = 71% de meta), consent indirecto (GA4 ve 59–73% de
  clicks Search+PMax), calidad GA4/embudo/tráfico IA (ago 2.265 ses, 95% ChatGPT) desde `web_calidad_snapshot` (0117, cron
  web-calidad). /seo-search = salud digital (53, #3/13) + ESoS (Lav +16,6/Refri −9,4 pp), LLMO con IC de Wilson + fuentes
  (`seo_llmo_muestra`, 0118; semanal, ya no escribe ceros), evolución por keyword, SC a fondo, auditoría técnica + CWV
  (`seo_audit_snapshot`, `GOOGLE_PSI_KEY` en Vercel Drean). Curva de CTR única `lib/ctr-curve.ts`. seo-sync con cola Standard de
  DataForSEO (`DATAFORSEO_MODE=live` revierte; depth 100). **OJO: la propiedad SC `https://www.drean.com.ar/` ve ~835 impr/mes vs
  ~39k sesiones orgánicas GA4 → dar acceso a `sc-domain:drean.com.ar` y re-sync.** Paginación REST siempre con `order=id`.
- **Mis tableros v2 + copiloto (#741):** "Armame el tablero" NL (`lib/tableros-nl.ts`) + fuentes nativas `nat:*` (pauta/web/IG/
  seguimiento, por `dashboard_access`); anotaciones (0119, entran al Diagnóstico IA) y umbrales propios en /alerts (CPM/CPC sobre
  medios con impresiones); compartir por link firmado (`/compartido/[token]`) + envío programado (solo dominios del equipo +
  `SHARE_ALLOWED_DOMAINS`); copiloto 👍/👎 + respuestas verificadas (0120) + `/copiloto` "Calidad del copiloto" (**29-sep-2026: fuera del menú** — pedido del user: es interno, no va en un tablero comercial; la página sigue solo por URL directa; en BIP vive en el CRM de staff `/consultor/copiloto`); eval-set
  (sumar casos al agregar tools). Pendiente menor: la receta CPM de "Armame el tablero" usa inversión total.
- **Botón "⬇ Excel" en TODAS las tablas (21-oct-2026, pedido del user):** `components/table-excel-export.tsx` montado UNA vez en el layout: observa el DOM y pone el botón arriba de cada `<table>` dentro de `<main>` (≥2 filas). Exporta la tabla tal cual se ve (respeta filtros) con `xlsx` (import dinámico); los textos es-AR ("$ 1.234", "11%") pasan a números/porcentajes (`lib/table-excel.ts`, test `scripts/table-excel.test.ts`); el archivo toma el título anterior a la tabla. Excluir una tabla: `data-noexcel`. NO cubre `.bip-viz` (Mis tableros ya tiene su menú), iframes (Mkt Canal) ni grillas de divs.
- **Worktrees de agentes:** usar symlinks a los `node_modules` del checkout principal (con `cp -al` tsc da errores falsos); NO
  commitear el symlink `apps/web/node_modules` (se coló una vez).

## Tipo de cambio = UNA sola fuente: el TC REAL de finanzas (21-oct-2026, pedido del user: "todo tiene que usar la info del TC que cargo yo")
- **Fuente única:** `bgt_tc` versión **"REAL <año>"** (pesos por dólar por mes), que carga finanzas en `/funnel` → Cargar datos → Tipos de
  cambio. Lector único `lib/tc-finanzas.ts` (`getTcReal` → `IndiceMes[]`; `getFxRates` → `{"YYYY-MM-01": tc}`), parseo puro
  `indicesDesdeTc` en `lib/moneda.ts` (test `scripts/moneda.test.ts`). Los TC de BGT/4+8/8+4 son de cada presupuesto y solo los usa /funnel.
- **Dónde se usa:** (1) DV360 (YouTube + Programmatic) viene en USD de la API → $ con el TC REAL del mes, en Plan de Medios, Seguimiento,
  señales, simulador, copiloto, "Mis tableros" e inversión diaria; (2) selector **$ / USD** de Plan de Medios: USD = monto ÷ TC REAL del mes;
  (3) /funnel (cada presupuesto con su TC). Mes sin TC → se usa el último cargado y se avisa en pantalla.
- **Se borró:** cron/workflow `sync-macro` (dólar BCRA + MEP) y `lib/macro-sync.ts`; `fx_rates` e `indices_macro` quedan en la base SIN USO
  (no borrarlas). En /monitoreo el proceso "Tipo de cambio REAL (finanzas)" (`bgt_tc`, carga manual, ~1x/mes) reemplazó a "Índices macro".
- OMD factura DV360 con su propio cambio (sep-26 implícito ~1445) → DV360 en el tablero puede diferir ±5% del reporte OMD; es esperable.

## Presupuesto cargado desde el tablero (16-oct-2026, pedido del user: "dejar el Excel de SharePoint")
- **Reglas del user:** todo gasto es en **pesos**; los USD NO se cargan ni se toman de la planilla: **USD = $ ÷ tipo de cambio de
  ese presupuesto y ese mes** (uno por versión × mes, lo pasa finanzas, nunca se estima). Versiones BGT / 4+8 / 8+4 / REAL por año
  ("BGT 2024 CRISIS" = histórico, no se ofrece). **REAL lo carga cualquiera con acceso a /funnel; presupuestos y tipos de cambio solo
  `bgt_editores`** (hoy el user, Julieta y Valentina Alonso —responsable de Inversión, sumada 2-nov-2026—, con sus cuentas `@mabe.com.ar`; estar en `bgt_editores` alcanza para editar TODO /funnel/carga aunque no tenga «Edita Marketing»: las rutas `api/presupuesto/*` hacen `u.editor ? null : exigirEdicion("marketing")`). **Todo cambio es trazable** (`bgt_auditoria`: quién, cuándo,
  antes → después). Fecha de contabilización = campo nuevo (se empieza a cargar ahora); la columna vieja "FECHA CONTABILIZ" traía
  números de documento (→ `nro_doc_contable`) y notas (→ al detalle).
- **Piezas:** migración **`0125_presupuesto.sql`** (`bgt_versiones`, `bgt_tc`, `bgt_lineas`, `bgt_catalogo`, `bgt_auditoria`,
  `bgt_editores`; RLS sin policies) · núcleo puro `lib/presupuesto-core.ts` (parseo de la planilla / pegado TSV / plantilla de TC,
  montos es-AR, validación, duplicados factura+proveedor+monto, agregado al formato del tablero; test `scripts/presupuesto.test.ts`)
  · `lib/presupuesto-server.ts` (REST service key, auditoría en cada escritura; la importación inserta primero y borra después) ·
  API `/api/presupuesto` (GET datos/historial, POST cerrar/abrir) + `/lineas` (POST/PATCH/DELETE) + `/tc` (PUT) + `/importar`
  (vista previa → confirmar; reemplaza SOLO las versiones del archivo) · UI `/funnel/carga` (`components/inversion/carga-presupuesto.tsx`:
  Gastos y presupuestos · Tipos de cambio · Historial · Importar planilla) y pestaña "Cargar datos" en /funnel.
- **Lectura (16-oct, v2):** lo cargado a mano en el tablero se SUMA a lo del Excel viejo (`bgt_marketing`); una versión traída con
  "Traer histórico del Excel" (renglones `origen=import`) REEMPLAZA a la misma versión del Excel. "Traer histórico" reemplaza solo lo
  importado antes (lo cargado a mano queda). Sin la migración / sin datos → igual que antes. /funnel avisa la fuente y los meses sin TC.
- **UX (16-oct, user: "no quiero cargar planillas, quiero algo simple"):** /funnel/carga abre con el formulario "Cargar un gasto" a la
  vista (aunque la base esté vacía: el primer gasto crea `REAL <año>`); tocar un renglón lo edita. **Circuito del gasto (user):
  Solped → OC → recepción/factura → contabilización**: el formulario tiene esos 4 pasos y la etapa sale de los datos (`etapaDe`);
  columna y filtro "Etapa" en la tabla. Tipos de cambio: formulario de a uno (presupuesto + mes + valor) arriba de la grilla.
  **v3 (16-oct, user: "no se entiende… el orden es el de la planilla"):** el formulario va PRIMERO y sus campos siguen el ORDEN de la
  planilla (Presupuesto, CECO, Cuenta, Año, Mes, Concepto, Nro proveedor, Proveedor, Detalle, Solped, OC, Nro recepción, Fecha
  contabilización, Factura, $, Provisión); abajo "Gastos cargados" con filtros (solo cambian la lista) + "Descargar esta lista en
  Excel". Se SACÓ "Pegar desde Excel". Listas base (cuentas/conceptos/CECOs) en `CATALOGO_BASE` → nunca salen vacías. El cliente
  corta a los 45 s con mensaje (antes podía quedar en "Cargando…"); `getAll` pagina con limit/offset y tope de páginas.
  **v4 (16-oct):** conceptos por cuenta FIJOS (`CUENTA_CONCEPTOS`, estructura del BGT del user; el form solo ofrece los de la cuenta
  y el POST los valida; solo esas cuentas se pueden cargar — la 6202010033 se sacó el 16-oct por no tener gastos). Lista "Seguimiento de Gastos" con filtro tipo Excel en cada columna (buscar + tildar
  valores; «Seleccionar todo» siempre tilda y «Quitar filtro» destilda todo, 9-dic) y ✎ al final para editar; 9-dic (pedido del user): números (Solped, OC, recepción, contabiliz., factura, prov., $) en UNA línea y menú «Columnas ▾» para ocultar/mostrar columnas (se recuerda en el navegador, localStorage); edición directa en cada celda como Excel (clic → editar, se guarda solo al salir con PATCH; Esc deshace; ✎ abre el formulario completo para presupuesto/CECO), ⧉ copia el renglón (sin factura/recepción/contabilización) y 🗑 borra; orden = más nuevos primero (diciembre arriba); columna «Importe $ / USD» justo después de Detalle; tabla de ancho fijo SIN barra horizontal (números con ancho justo en px, textos se reparten el resto y bajan de renglón); el formulario «Cargar un gasto» se pliega («Ocultar ▴ / Desplegar ▾», recuerda la elección; editar con ✎ lo abre) (ya no se edita tocando la fila; "Borrar" dentro del form). Tipos de cambio: grilla de solo
  lectura con ✎ por fila; "Agregar presupuesto" = selects BGT/4+8/8+4 + año (no texto libre). Se SACÓ la pestaña "Traer histórico
  del Excel" (user: "así no pisamos datos"; la API `/api/presupuesto/importar` queda sin UI).
- **SharePoint vencido:** el link "anyone" se renovó el 7-sep (+30 días) → el `data.json` quedó en el sync del 6-oct; por eso /funnel
  no muestra el 8+4 2026 ni lo cargado en el Excel después del 6-oct hasta traer el histórico (o renovar el link).
  Chat (`get_inversion_mkt`) y señales leen lo mismo.
- **Planilla del 16-oct (`Seguimiento_BGT_2026.xlsx`, verificado parseándola):** 2.742 renglones, 13 versiones; los $ por versión
  dan igual al peso que el tablero viejo salvo BGT 2026 (+$420 M), REAL 2026 (+$753 M) y 8+4 2026 (nuevo, $6.100 M). 2 filas sin
  presupuesto ni mes (LOGISTICA $503.128, AJUSTE LAVASECA $399.799) no se importan. El USD de la planilla era `$ ÷ TC de "Menu
  Desplegable"` (UN TC por mes para todas las versiones). El user pidió NO usarlo: él completa la plantilla de TC por versión.
- **No probado contra la base real** (el sandbox no tiene la service key de Drean): falta correr 0125 e importar (PENDIENTES D15).

- **Presupuesto entero por planilla (16-oct, pedido del user):** el formulario "Cargar un gasto" es SOLO para el REAL (con Solped,
  OC, factura…). BGT/4+8/8+4 se cargan en la pestaña **Cargar presupuesto** (solo editores): plantilla CECO | CUENTA | CONCEPTO |
  ENERO…DICIEMBRE (vacía o con lo cargado) → subir → vista previa (total, por mes, antes) → **reemplaza TODO ese presupuesto**
  (`importarPlanilla(..., todo=true)`, auditado). `parsePresupuesto`/`plantillaPresupuesto` en presupuesto-core (también acepta el
  formato Seguimiento con MES y $, solo la versión elegida). API `importar` tipo=presupuesto (nunca REAL).
- **Facturación mensual en Cargar datos (16-oct):** pestaña **Facturación** = misma grilla que Tipos de cambio (fila = año, USD, ✎ por
  fila, solo editores, auditada entidad `facturacion`). Escribe `facturacion_mensual` (0049 + **0126**, que crea la tabla/columnas si faltan) vía `/api/presupuesto/facturacion`. La grilla
  muestra lo mismo que el tablero (tabla + `FACTURACION_FALLBACK` del código); guardar una fila pasa a la tabla los meses del fallback.
- **Inflación por versión (21-oct-2026, pedido del user: "existe la inflación BGT y luego la real", para compararlas; "también 4+8 y 8+4"):** igual que el tipo de cambio → tabla **`bgt_inflacion` (version, mes, pct, fuente; migración `0130_bgt_inflacion.sql`, con grants)**; pestaña **Inflación** de `/funnel/carga` = la MISMA grilla que Tipos de cambio (`PorVersion`, fila = presupuesto, ✎, solo editores, auditada entidad `inflacion`). **REAL = automática desde INDEC** (CSV oficial `serie_ipc_divisiones.csv`, nivel general Nacional, `lib/indec-ipc.ts` + test `scripts/indec-ipc.test.ts`) por el cron **`/api/cron/inflacion-indec`** + `inflacion-indec.yml` (días 8–20, solo escribe cambios, `?dry=1`; registrado en /monitoreo); las líneas BGT/4+8/8+4 nunca se pisan. La vieja `inflacion_mensual` (0128) queda SIN USO; 0130 copia lo cargado (INDEC → REAL, resto → BGT). **Cargado 21-oct:** REAL 2026 ene–sep de INDEC (2,9 · 2,9 · 3,4 · 2,6 · 2,1 · 1,9 · 2,1 · 1,7 · 1,9) y BGT 2027 = teórica del user (2,0 · 1,8 · 1,7 · 1,8 · 1,5 · 1,6 · 1,8 · 2,0 · 1,9 · 1,9 · 2,1 · 2,3), hoy en `inflacion_mensual` hasta correr 0130. Solo para planificar: la regla "sin inflación en los tableros" sigue.
- **Plan de Medios ANUAL (21-oct-2026, pedido del user: "que no quede en un Excel"):** pestaña **"Plan anual"** de Plan de Medios (`/performance/plan?anio=`, default año siguiente). Reemplaza el Excel BGT 2027: BGT mensual + medios con reparto **fijo** (OOH: costo de enero, ajuste abr/jul/oct por la inflación del trimestre anterior), **olas** (TV/Radio/DOOH: % del BGT anual × pesos de la ola) o **curva** (digital: remanente del mes por peso), rol A/C/Conv, categoría por mes (TV/Radio → Brand; OOH ene–mar → Lavado) y mix por categoría → medio × mes, objetivo, categoría, medio × categoría. **Impactos** por medio con la referencia real del Tablero (`buildPautaMediosMensual`, año en curso + anterior; Meta y TikTok = últimos 2 meses cerrados, el resto todos), plata llevada a pesos de la referencia con `bgt_inflacion` (por mes: REAL si salió, si no 8+4 → 4+8 → BGT) y curva del Simulador (`fitCurve`); OOH = contactos fijos; TV/Radio/DOOH sin medición; "Otros" = promedio digital. **"Usar como metas"** (POST `/api/plan-medios`, recalcula server-side desde el plan GUARDADO) escribe las metas mensuales de los 6 KPIs de "Pauta Mkt" de ese año; después se ajustan en el MetaPanel de la misma pestaña. Solo editores (`bgt_editores`); cambios auditados en `bgt_auditoria` entidad `plan_medios` (diff por campo). Puro `lib/plan-medios-anual.ts` (test `scripts/plan-medios-anual.test.ts`: reproduce el Excel al peso), server `lib/plan-medios-anual-server.ts`, UI `components/pauta/plan-anual.tsx`. **Migración `0129_plan_medios_anual.sql`** (sin ella: arranca con el Excel aprobado y no guarda). Mercado Ads = 35/45/20 (pedido del user: no es solo conversión). **% offline por mes (27-oct, pedido del user: olas de inversión para campañas masivas de TV):** fila «% offline» bajo el BGT (`PlanConfig.offPct`, mismo jsonb, sin migración); con algún mes > 0 el offline del mes = BGT × %, el OOH de costo fijo se respeta y el resto se reparte entre los medios «olas» por su peso (= parte dentro del offline); todo en 0 = olas por medio como el Excel (precargadas Abr 15 · May 20 · Sep 20 · Oct 25 · Nov 20, el resto 0). **Gráficos (22-oct, aprobados por el user):** `components/pauta/plan-anual-charts.tsx` (recharts): BGT digital vs offline, ranking de medios, mix 100% por mes, inversión por medio (top 6 + Otros), objetivo 100%, categoría, mapa de calor medio×categoría, impresiones/alcance/frecuencia, burbujas inversión vs CPM, y 6 mini gráficos plan vs meta (`MetaEvolChart`). **Sección 6 · metas de Web, Redes y SEO (22-oct, pedido del user: "proyectemos todos los KPIs"):** Gantt de campañas de Redes por mes (Marca/emocional, Lanzamiento, Promocional, Producto/Categoría/Marca, Evento/Cobranding, Influencers/Colaboraciones × intensidad baja/media/alta) + efecto por tipo editable (Evento calibrado con el sorteo Casa FOA sep-26: +44% alcance, +320% interacciones; el resto supuesto) + ambición Web (default +10%, user: "mejorar lo que ya hicimos")/FB/SEO (0 = continuidad). IG = mediana 6 meses + campañas; Web = mismo mes 2026 × ambición (oct–dic pronosticados); ROAS = ingresos ÷ (inversión del plan + conversión ecommerce); SoS mismo mes, SoE mediana, IA/índice último relevamiento. **22-oct (pedido del user): vive en una pestaña "Plan anual <año+1>" de cada tablero** (`/redes?tab=plan` = Gantt + IG + FB; `/web?tab=plan`; `/seo-search?tab=plan`), ya NO en el Plan de Medios. `PlanOtrosDash` (server) + `PlanOtrosTab` (guardar = PATCH `/api/plan-medios` {anio, otros}; el PUT del Plan de Medios conserva el `otros` guardado). Botón "Usar como metas" por tablero (POST `/api/plan-medios` con `plan`). Config en `PlanConfig.otros` (mismo jsonb, sin migración). **22-oct v2:** pestaña al FINAL del renglón (`after`, después de Diagnóstico); Redes muestra el combo engagement % vs meta + interacciones por tipo (mezcla típica = mediana de likes/coment./guardados 6 meses); un gráfico por KPI (plan vs meta) y por categoría; **categorías Lavado/Refri/Cocción/Brand**: IG alcance/interacciones y Web usuarios = participación de la fuente (últimos 6 meses cerrados, igual que el Seguimiento) y las campañas del Gantt pueden apuntar a una categoría (`ganttCat`, solo mueven esa); SoS/IA/índice = continuidad de su serie por categoría; "Usar como metas" escribe total + una fila por categoría (`kpi_meta_valores.categoria`). OJO: el Seguimiento por categoría sigue derivando la meta del mix del Mapa (no lee esas filas). Puro `lib/plan-otros-kpis.ts` (test `scripts/plan-otros-kpis.test.ts`), historia `lib/plan-otros-kpis-server.ts`, UI `components/pauta/plan-otros.tsx`.
- **Gráficos del Plan anual = real año anterior vs meta del plan (19-nov-2026, pedido del user):** los mini gráficos del Plan de Medios anual (`plan-anual.tsx`) y de Web/Redes/FB/SEO (`plan-otros.tsx`) muestran barra gris = **Real <año−1>** (Plan de Medios: `refMeses` del Tablero, meses cerrados; resto: `hist.series`) y azul = **Meta <año>** (meta guardada en `kpi_meta_valores`; sin meta guardada, la proyección del plan). Antes eran «Plan» vs «Meta actual» (iguales después de «Usar como metas»). Las tablas de abajo siguen con plan vs meta cargada.
- **Mkt Canal · Inversión = AACC (22-oct-2026, pedido del user: "toma solo los valores de AACC como inversión"):** arriba del iframe
  `/mkt-canal` una sección propia (KPIs, barras por cliente×mes, tabla cliente×mes) que lee **`mkt_canal_aacc`** (**migración 0131, corrida por el user 22-oct; verificado REST con la anon key: 62 filas, $726,3 M**, trae el
  seed ene–sep 2026 de la planilla del user, 62 filas, $726,3 M; anon select). Va APARTE de las acciones (`mkt_canal_acciones`, medios y
  performance) → no entra al CPC/CPM. Nombres (user 22-oct): EMSA = Oncity, INC = Carrefour, Dorinka = Changomás, S.A. Imp. y Exp. = La
  Anónima, Bazar Avenida = Bazar Avenida (user 22-oct), Bosan = Rodo. "Con trazabilidad" = % del AACC cuyo cliente·mes tiene acciones reportadas (EMSA cubre
  Oncity y Megatone; Cencosud (Jumbo) = Jumbo). Objetivo del user: que TODA esa inversión sea trazable por medio y performance (hoy ~36%).
  **Naldo (22-oct):** la inversión de los reportes de Naldo (su pauta por medio: ~$99 mil/mes ene–jun, ago $183 mil, sep $3,59 M) se
  borró y se VOLVIÓ A CARGAR el mismo día a pedido del user (Σ $4,37 M en `mkt_canal_acciones`); el AACC sigue aparte. AON = "Cobranding mensual"; stories orgánicas de Naldo = plataforma
  `Stories IG` (impresiones redondeadas, el reporte las da en "k"). Mayo y junio corregidos a mano (el lector cruzó columnas del email).
  Contraste 22-oct: la fila EMSA jun–sep = inversión de Oncity cargada × 1,05 exacto (la planilla incluye el fee 5%).
- **Mkt Canal · AACC provisiones (2-nov-2026, pedido del user; reemplaza su planilla «Tablero de AACC» + el mail a Finanzas):** pestaña
  «AACC · provisiones» de `/mkt-canal` (`?tab=aacc`, `components/mkt-canal/aacc.tsx`): **Acuerdos por cliente** (`aacc_acuerdos`: monto fijo por mes o
  % de la facturación de ciertas categorías; Cetrogar 1,5% de todo, Naldo 2% Lavado + Lavavajillas) → **Generar provisión** (foto en
  `aacc_provision_mensual`, mail para Finanzas con el formato del user: provisión del mes, falta liquidar de meses anteriores, grilla por mes
  y detalle por cliente; «Abrir en Outlook» baja un `.eml` con `X-Unsent: 1` = borrador que el user revisa y envía; destinatarios en
  `tr_config` clave `aacc_destinatarios`, solo `@mabe.com.ar`) → **Guardar provisión real** de un mes cerrado (reemplaza ese mes en
  `mkt_canal_aacc`, lo que usa la Solped/OC) → **Liquidado = Inversión de Marketing** (2-nov, pedido del user: «la AACC es un gasto más, no tiene que haber otro lugar
  para cargar»): gastos REAL de `bgt_lineas` cuenta **6202010084** (Acciones compartidas) CON Nº de FACTURA (regla del user 2-nov: «si tiene nro de factura se considera liquidada»), asignados al cliente por
  `aacc_acuerdos.proveedor` (nº o nombre) o la razón social (`liquidadoDeInversion`); Falta liquidar = real (o mensual si no cerró) − liquidado.
  `aacc_liquidado` se BORRÓ (0149). **2-nov (OK del user):** las 9 filas mensuales de ene–sep en Inversión (import de la planilla,
  sin proveedor) se reemplazaron por 62 renglones (`created_by = claude (Tablero AACC)`) copiados del «Tablero de AACC» del user con Solped, OC, Nº de factura y Nº de proveedor (Frávega ene–abr abierto por categoría, sep en 2 renglones; 2 renglones dan $1 más que `mkt_canal_aacc` por redondeo del Excel). Sin factura = pendiente: abr Changomás y may La Anónima («Seguir alta de proveedor»), ago Jumbo, sep Rodo + Frávega ×2. Octubre todavía no está en Inversión. Grilla «Liquidación por cliente» (cliente × mes, rojo = falta liquidar; columnas iguales, sin scroll) y acuerdos PLEGADOS (se cargan 1–2 veces al año) en 2 tablas: % (Cliente · Cliente en la facturación · % · chips con «Todas») y fijo. **Todas las tablas de la pestaña en $ miles («$ 43.997 k», pedido del user 2-nov: misma unidad); el mail a Finanzas sigue al peso.** Facturación = **`vt_facturacion`** (0147+0148): **Venta Neta** de la tabla FC agrupada por cliente ×
  «Fecha de Creación de Factura» × «Grupo de artículos» que manda el Office Script en el campo `facturacion` del POST de ingesta (vt_ventas
  solo guarda lo que matchea el CB) → mes CALENDARIO por fecha real de factura; categoría = Grupo de artículos (si falta, `tr_skus`). FC FOB
  NO entra (USD, exportación). Puro `lib/aacc-core.ts` (test `scripts/aacc.test.ts`: reproduce el mail de oct
  al peso), server `lib/aacc-server.ts`, API `/api/mkt-canal/aacc`. Editan «Edita Marketing» o `bgt_editores`. Migraciones **0146 y 0147
  APLICADAS** (2-nov) con seeds: acuerdos fijos = planilla ene–sep + oct del mail; provisión mensual ene–sep solo total, oct por cliente;
  liquidado ya no se siembra (sale de Inversión). **Pendiente del user:** pegar `leerFacturacion` en el Office
  Script (`docs/cb-ventas-office-script.md`); hasta entonces Naldo/Cetrogar salen «sin facturación en $».
  **Provisión real → gasto en Inversión (5-nov-2026, pedido del user):** al «Guardar provisión real» los acuerdos de MONTO FIJO pasan solos a `bgt_lineas` (REAL <año>, cuenta 6202010084, concepto ACCIONES COMPARTIDAS, detalle «AACC <MES> · <cliente>», proveedor = razón social, nº de proveedor si el acuerdo lo tiene) para cargarles ahí Solped/OC/factura; los de % quedan «Falta pasar» en el bloque «Pasar a Inversión de Marketing» de la provisión hasta que el user tilda «Facturación validada» (después de «Ver cálculo») y toca Pasar (POST `accion: inversion`). `planInversion` (aacc-core, test en `aacc.test.ts`): crea si no hay renglón del cliente·mes (match por detalle exacto o con sufijo « · …»), actualiza el monto si está cargado sin Solped/OC/factura y NO toca lo que ya avanzó. Altas y cambios por `crearLineas`/`editarLinea` (auditados, origen manual).
- **Mkt Canal · Plan anual (22-oct-2026, pedido del user):** pestaña "Plan anual <año+1>" al final del renglón de `/mkt-canal` (`?tab=plan`): publicidad por cliente (arranca con los clientes de `mkt_canal_acciones` + Frávega) y eventos (lista del user: Red Acero, Red Interior, Red Integrados, Red Futura Oct, Cetrogar, Casa FOA Rosario/Bs As, Para Ti, Deli&Wine, Premios Deco, Premios Puro Diseño, Otros eventos, Armados eventos grupo compra, Armados otros eventos; se agregan/quitan líneas), mes a mes en **$ M** (se guarda en pesos), totales y gráficos. **Dos bloques SEPARADOS, sin total combinado (user 22-oct):** "Publicidad por cliente" (cuenta contable propia) y "Eventos Canal + Consumidores", cada uno con sus gráficos. Se guarda en `PlanConfig.canal` (mismo jsonb `plan_medios_anual`, sin migración; PATCH `/api/plan-medios` {anio, canal}; solo editores; auditado). Puro `lib/plan-canal.ts` (test `scripts/plan-canal.test.ts`), UI `components/mkt-canal/plan-canal.tsx`.
- **Trade en Drean (26-oct-2026, migración `0138_trade.sql` CORRIDA + histórico migrado y verificado 26-oct):** CB de Trade, Floor Share y Existencias U3
  pasan del proyecto Supabase CB + Drive/Apps Script a tablas `tr_*` del PRINCIPAL. Maestros `tr_cadenas` (clave normalizada + `alias`
  + `cliente` SAP; absorbe `cb_cadena_alias`), `tr_tiendas` (identidad = cadena + número), `tr_personas` + `tr_tienda_asignacion`
  (desde/hasta), `tr_skus`, `tr_config` (la fila `fs_objetivos` quedó SIN USO desde 27-oct); cargas `tr_cb_semanal`/`tr_floor_share`/`tr_existencias` con log `tr_cargas`
  (+ staging `tr_carga_filas`), `tr_auditoria`, `tr_precalc`. **Reemplazo atómico** por RPC `tr_confirmar_carga` (backup en
  `tr_cargas.anterior` → delete semana(+cat) → insert) y `tr_deshacer_carga`. Lectores: `lib/trade-db.ts`; `lib/cb-mirror.ts` usa
  `tr_*` si tienen datos (`trEstado()`), si no el mirror / proyecto CB (fail-safe). **Velocidad:** vista default de /cuadros-basicos =
  1 fila `tr_precalc.cb_default` (24 KB; antes bajaba 24.820 filas/5 MB del mirror en cada visita, 1,9–4 s); con filtros =
  `vw_tr_cb_agg` (sin SKU, mismos totales, verificado con data real); FS default sigue en `fs_precomputed`. Todo se recalcula en `refrescarDerivados()` (`lib/trade-derivados.ts`) al confirmar/deshacer cargas.
  `trade_monthly` ya no mete las cargas mensuales viejas de FS (semana null) en "Dic". Pestañas de /cuadros-basicos (27-oct, pedido del user): Cuadro Básico Trade ·
  Sugerencias de tiendas | (editores `exigirEdicion("trade")`) Cargar datos · Tiendas · Cadenas · SKUs. SIN Diagnóstico, sin "CB × Floor Share"
  (borrado `trade-cruce`) ni "Objetivos FS"; /floor-share tampoco tiene Diagnóstico (no se envuelven en `<DashTabs>`). El CB de Trade sale
  de los archivos semanales: NO editar catálogo CB de Trade.
  **Objetivos de Floor Share = metas MENSUALES por categoría** (plan "Floor Share", `kpi_meta_valores`) = fuente única (`lib/fs-objetivos.ts`:
  `getFsObjetivosAnio`, mes sin meta → 32/25/23; `mesRefFs`). Se editan en /floor-share (MetaPanel, solo editores Trade). Cards/tablas usan la
  meta del mes de referencia (mes filtrado o el de la última semana); evolución, señales, Seguimiento y copiloto comparan cada mes contra SU meta.
  Cards de Trade (CB, FS, CB Ventas) = `KpiObjCard` (`obj={null}` = card informativa).
  Carga: el navegador parsea (`lib/trade-carga-core.ts`, mismas reglas que el Apps Script, test `scripts/trade-carga.test.ts`),
  detecta el tipo POR CONTENIDO (rechaza un CB subido como FS, caso 42-Coccion) y sube por partes a `/api/trade/carga`; maestros
  por `/api/trade/maestros` (auditado). Migración del histórico: `/api/cron/trade-migrar` + workflow `trade-migrar.yml` (manual,
  idempotente, `?parte=verificar` compara origen vs destino). `cb-mirror` = no-op con datos en `tr_*`. Sugerencias
  (`lib/trade-sugerencias*.ts`) = port de las vistas del proyecto CB; el catálogo/homólogos se sigue leyendo de `cb_homologos` (CB).
  Pasos y pendientes: PENDIENTES D24.
  **Pantallas = las de la app vieja (27-oct, pedido del user; validado al número contra el proyecto CB):** FS 22,1% · 566 tiendas · 91.932/416.822;
  CB 71,9% · 20.146/28.013 · 188 tiendas. **Tienda FS = número + nombre** (el número se repite entre cadenas: "1" = 5H, Ama Hogar, Audio
  Visión…; antes se mezclaban y salían 420). Cliente/promotor/supervisor con la lógica vieja en `lib/fs-enrich.ts` (cliente inferido del
  nombre + alias; promotor/supervisor de `tr_tienda_asignacion` vigente; SIN nombres de personas en el código, repo público) vía
  `enriquecerFs`/`enriquecerCb` (`lib/cb-mirror.ts`). FS: filtros Supervisor/Promotor, ranking top 10 (Drean rojo), evolución Drean + top 9
  (ignora mes/semana), tablas cliente · promotor · tienda con total y semáforo viejo (verde ≥ obj−2, amarillo ≥ obj−6). CB: mismas filtros,
  Cumplimiento por Promotor (TOTAL EQUIPO) y por Cliente (TOTAL CADENAS) — se ocultan si su filtro está activo —, Detalle por Tienda completo
  ordenable y Detalle de SKUs al elegir tienda/cliente (`tr_cb_semanal`). Tabla común `components/trade/agg-table.tsx`. Vista default FS =
  todas las semanas del año. Las 18 tiendas de `MANUAL_CONTACTOS` de la app vieja NO están en `tr_tiendas` (salen "Tienda sin mapeo").
  **Cargas en CSV o Excel** (`lib/leer-planilla.ts`, primera hoja; también "Importar usuarios").
  **Mapa (27-oct, pestaña "Mapa" de /cuadros-basicos y /floor-share, `components/trade/mapa-zonas.tsx`):** un PUNTO por tienda con
  dirección: master de tiendas del user (Excel, 1.626 filas) cruzado por número + nombre → 614/631 tiendas; columnas nuevas de `tr_tiendas`
  (migración **0141**, aplicada): `direccion, codigo_postal, municipio, estado` (= provincia real; `provincia` sigue = región) y `lat, lon,
  geo_precision` ('direccion' | 'localidad'). Geocodificado GRATIS: Georef (apis.datos.gob.ar, bulk POST) + Nominatim/OSM para lo que no
  encontró. VALIDACIÓN: Georef `/ubicacion` de cada punto debe caer en el municipio/departamento del master (CABA: en CABA); si no →
  centro del municipio. Resultado: 442 por dirección, 157 al centro del municipio, 15 sin ubicar (Georef "solo provincia" ubicaba mal:
  Cravero Río Cuarto caía en Córdoba capital; el master trae localidades erróneas en Tucumán: "Leales" con CP 4000). 17 tiendas del
  maestro sin match en el master (La Anónima, DGZ, Electro GV, etc.). Vía: `getTrContactos` → `geo` "lat|lon|provincia" → la clave del punto es "N - tienda@lat|lon|prov" (`byZona` de cb/fs-view);
  sin geo cae en la burbuja de su ZONA (`tr_tiendas.localidad`, `ZONAS` en el componente; proyección x=26.08·lon+1918.77,
  y=−33.34·lat−728.1). Panel = Σ cumplidos ÷ Σ objetivo de lo que entra en la vista. CB Ventas NO va en el mapa (es por cuenta).
  **Mapa cruzado (27-oct, `lib/trade-mapa.ts` `mapaTrade`):** la pestaña Mapa de CB y de FS muestra las 7 métricas (CB, Inf, Est, FS
  general/Lav/Refri/Cocc) en el mismo punto (clave = id de tr_tiendas: `geo` = "id|lat|lon|prov"); el tablero base manda sus filtros y
  el otro toma período + equipo; con filtro de cliente/tienda/categoría se recorta a las tiendas del base. Clic en un punto = ficha con
  todo. Validado: 186 tiendas con CB y FS, 316 solo FS. PRÓXIMO (pedido del user): exhibición especial/mobiliario con foto por tienda
  (el user manda los datos) y, por cliente, CB Ventas (`vt_clientes` ↔ `tr_cadenas.cliente`).
  **Exhibición especial (27-oct, migración 0142 aplicada, `tr_exhibiciones`):** planilla "Activaciones WOW - 2026" (345 activaciones
  2023–26, mueble + link a carpeta de fotos en Drive) cruzada con tr_tiendas: dirección (calle + altura ±100, MISMA cadena: un shopping
  tiene varias cadenas en la misma dirección) → nombre (palabras distintivas, misma provincia, sin chocar altura) → cadena+ciudad única;
  161 asignadas (96 por dirección), 184 fuera del relevamiento ubicadas por su dirección/ciudad (Georef). Alias de cadenas en el script
  (MUSIMUNDO (EMSA) → On City/Megatone, BLAS MARTINUCCI → Novogar, 5 H → Cravero…). El mapa suma la 8ª variable (sí/no por tienda +
  ficha con mueble y fotos) y muestra TODAS las variables a la vez (resumen de la vista + tabla con una columna por variable; pedido
  del user). Inactiva = RETIRADO / PDV CERRADO. **CB Sell In en el Heat Map (27-oct, pedido del user):** 9ª métrica «CB Sell In (ventas)» = CB Ventas del cliente de la tienda (tienda → `tr_cadenas.cliente` → % de `calcularPorcentajes` con el alcance de `getCbVentasDatos`; sin acceso a CB Ventas → vacío + nota); `porCuenta` = cada cliente cuenta UNA vez en los totales. Las de Trade se renombraron «CB Trade…». Pestaña «Mapa» → «Heat Map». **Orden y bloques (27-oct, pedido del user):** CB Sell In (general · Infaltables · Estratégicos, por cliente) → CB Trade (ídem) → Floor Share (general · Lavado · Refri · Cocción) → Exhibición especial; `MapaMetrica.grupo/corto` = bloques: la 1ª métrica de cada bloque (el general) se llama como el bloque («CB Sell In», «CB Trade», «Floor Share», «Exhibición especial») y va en gris, debajo sus aperturas (sin fila de título aparte); borde entre bloques en chips y tabla; todo en una línea (`whitespace-nowrap`, mismo alto de filas). Índices: 0–2 Sell In, 3–5 CB Trade, 6–9 FS, 10 exhibición (`inicial` 3 en CB, 6 en FS). **Tabla por cliente (27-oct, pedido del user):** primero una fila consolidada por cliente (`MapaPunto.cliente` = cliente SAP o, sin él, la cadena; mismas sumas que «En la vista»), clic = sus tiendas. Exhibición especial en la fila del cliente = «n/N» tiendas con exhibición; nombres largos truncados (título completo al pasar el mouse) para que entren todas las columnas (27-oct, el user no veía la columna). Cobertura: 27-oct 13 clientes → **27-oct (tarde, pedido del user: «los datos tienen que ser consistentes entre tableros»)** se cargó `tr_cadenas.cliente` de 18 cadenas más (Megatone SA→EMSA, La Anónima→S A Importadora y Exportadora, GCR y Small Retailers por nombre) y las exhibiciones fuera del relevamiento toman cliente por su cadena o por nombre único (`clienteDeNombre`) → 40/65 clientes en el mapa; el panel dice «x/65 cl.». Los 25 restantes (sin tienda ni exhibición) = un punto en su ciudad desde `tr_config` clave `cbv_ubicaciones` (listado ciudad/provincia del user 27-oct, geocodificado con Georef; MACER y TORCA sin ciudad → Rawson, MONTES → Salta capital (pedido del user)) → 65/65 clientes. Sugerencias de tiendas: un cliente sin catálogo propio en `cb_homologos` usa el de su tipología («GRANDES CUENTAS RESTO (46 CLIENTES)» / «SMALL RETAILERS») vía `vt_clientes`.
  **Fotos (27-oct, 0143 aplicada, `tr_exhibiciones.fotos`):** las carpetas de Drive de la planilla son públicas → se listan sin credenciales
  (`drive.google.com/embeddedfolderview?id=`) y cada foto se baja con `drive.google.com/thumbnail?id=<id>&sz=w1200` y se copia al bucket
  público `meta-thumbs/exhibiciones/<id>/<fileId>.jpg` (máx 6 por activación; script one-off en el scratchpad, no hay cron). Se ven SOLO en la
  pestaña Mapa (ficha del punto + sección debajo del mapa al filtrar una tienda; el user no las quiere en el tablero) (`ExhibicionesTienda`, `exhibicionesDeTiendas` en `lib/trade-mapa.ts`).
  **Sugerencias de SKUs (27-oct, pestaña `?tab=sku` de /cuadros-basicos, migración 0144 `tr_exhibicion_sku`):** archivo semanal
  "ReportExhibitions" (Exhibicion_Semana_Fiscal_NN; se carga en Cargar datos como tipo `exh`, detectado por la columna CÓDIGO EXHIBICIÓN —
  el U3 trae casi las mismas columnas—, reemplaza la semana, deshacer igual que CB/FS). Cálculo puro `lib/cb-sugerencias-sku.ts`: período
  mín. 4 semanas; SKU exhibido en la tienda = sin «Retirada» en ≥ la mitad de sus semanas relevadas; CB = última semana del período.
  Por grupo (cliente de tr_cb_semanal, o tipología vía tr_cadenas.cliente → vt_clientes, fallback razón social del reporte): SKUs fuera
  del CB exhibidos que se SUMAN al CB (27-oct, user: "no sugerencias de reemplazo, más SKUs que mejoren el indicador"; el CB de Trade
  no tiene homólogos): una posición más por tienda, cumplida donde ya está exhibido → sube el % solo si tiendas exhibidas ÷ tiendas > % actual;
  lista de mayor a menor exhibición mientras el % ACUMULADO siga subiendo. Sem 40–43: 20/29 clientes con sugerencias (ej. 30% → 69,6%). **SKU sin ceros a la izquierda (27-oct, pedido del user):** `normSku` (`trade-carga-core.ts`) en las cargas CB/U3/exh; los datos viejos se pasaron ya (tr_cb_semanal tenía 700200382 y 000000000700200382 como dos SKUs). Validado con sem 40–43 reales: 189 tiendas del CB en el reporte; 422 faltantes,
  137 con un SKU del mismo segmento exhibido. **SOLO CB de Trade (27-oct, user: "no mezcles CB de Trade con Ventas"):** la base de comparación es `tr_cb_semanal`; NO usar `cb_homologos` (= catálogo de CB Ventas, igual a `vt_cb_catalogo`). Se probó y se revirtió (#962). Trade no tiene lista de homólogos en la base. **Homólogos (27-oct, pedido posterior del user):** un SKU que es homólogo de uno del CB de Trade según `vt_cb_catalogo` vigente (CB Ventas, equivalencia GLOBAL — confirmado por el user 27-oct: "el homólogo es el mismo producto para cualquier cliente": cada renglón modelo+homólogos, clave `claveSku` sin ceros, · = .) NO se sugiere (`homologosExcluidos`, se lista en el detalle); el % CB sigue siendo el del CB de Trade. Sem 40–43: 96 SKUs sugeridos, 131 excluidos por homólogos. **Cocinas = regla propia del user (`familiaCocina`, manda sobre el catálogo):** CD55xx = reemplazadas por CD56xx; familias 02 (sin luz/encendido, B/I/N), 03 (con luz/encendido), 5614/5617 (las más especificadas de 56 cm), CD5505/CD5507 = familia 03; 60 cm y 76 cm DISTINTAS (el catálogo de Ventas las junta: no se tocó). Homólogos de lavado = por segmento (6–7 kg, 8–9 kg, +9 kg) — ya reflejado en el catálogo de Ventas. **Detalle por cliente (27-oct):** CB actual por categoría (Lavado/Refri/Cocción, posiciones cumplidas) + dónde entra cada SKU sugerido; «✕ Sacar» (editores Trade) guarda en `tr_config` clave `sku_sug_descartados` ({"cliente|grupo"|"tipologia|grupo": [sku]}) vía PATCH `/api/trade/maestros` entidad `sku_descarte` (auditado) → `router.refresh()` recalcula todo (el siguiente SKU puede entrar); «volver a sugerir» lo revierte. **Cargadas sem 40–43 (27-oct, 23.701 filas, cargas 7–10, usuario "carga inicial (Claude)").** GOTCHA: los archivos de las
  sem 40–42 guardan acentos como entidades (`C&#xD3;DIGO`, xml `us-ascii`) y SheetJS 0.18 los convierte en «�» → `xlsxSinEntidades`
  (`lib/leer-planilla.ts`) reescribe el XML a UTF-8 antes de leer (aplica a TODAS las cargas en Excel). Segmento = subcategoría sin color (`segmento`, `tipoProducto`), base para el FS por
  ancho/tipo que pidió el user después.
  `tr_tiendas` tiene ~19 tiendas DUPLICADAS (ids 576–594, nombre en mayúsculas y cadena equivocada; misma dirección que el original).
  FS sin "Evolución mensual real vs meta" (27-oct, user: no estaba en la app vieja); el editor de objetivos queda al pie (solo editores).
  **28-oct (#984, pedidos del user):** evolución Drean vs top con toggle **Semanal/Mensual** + «⬇ Imagen» (`fs-evolucion.tsx`, dep `html-to-image`);
  mes de una semana = el de su LUNES con su año (`lib/fs-mes.ts`: la sem 1 de 2026 es dic-2025; antes decía «Diciembre 2026»); con filtros, las
  ~200k filas enriquecidas quedan en memoria por instancia mientras no cambie `fs_precomputed.updated_at` (antes 35 MB/~10 s por cambio);
  cards FS = sistema de Redes (filas «Mes» vs su meta y «Período» vs promedio de metas, chip en pp). **`MetaKpiCard` muestra real + meta en cada
  fila (todos los tableros)** y `KpiObjCard` (CB, CB Ventas) usa MetaKpiCard. Regenerar precálculos sin migrar: `trade-migrar.yml` con
  `solo_derivados=1` (el workflow completo re-migra desde el proyecto CB y pisaría cargas nuevas).
  **Período de las cards y gráficos de FS (29-oct, pedido del user):** sin filtro de mes/semana el período se llama **«YTD <año>»**
  (antes «Dic 25–Oct 26»: la semana fiscal 1 arranca en diciembre del año anterior); con filtro, el rango arranca como mínimo en enero.
  Las 4 cards con la misma estructura (medida en una línea + «x / y en <período>»; las tiendas van en la medida de la general).
  **Regla general del user: todo gráfico que no sea una evolución mensual dice qué período muestra** (ej. «Ranking de marcas · YTD 2026»).
  Descarga de imagen = solo ícono ⬇ (sin texto).
  **Cards de CB Trade sin filtro de mes/semana = MES EN CURSO (29-oct, pedido del user):** `CbView.mesActual` (mes de la última semana
  relevada, en `computeCbView` → también en el precálculo `cb_default`); tablas y evolución siguen con todo el período. Pestañas
  «Análisis Tiendas» / «Análisis SKUs» (antes «Sugerencias de…»). Validado: oct-26 CB 78,1% (período 72,6%).
  **Tabla del Heat Map (29-oct, pedido del user):** arranca ordenada por CB Sell In de mayor a menor; encabezados «Inf»/«Estr»/«Refri»/«Wow» (= exhibición especial; nombre
  completo al pasar el mouse) para achicar columnas: con los nombres largos la columna «Exhibición especial» quedaba fuera de pantalla.
  **Zoom del Heat Map (28-oct, pedido del user: «al hacer zoom no lee nada»):** desde zoom ~7 se dibuja de fondo el mapa base Esri World Street Map (sin clave; CARTO pedía API key en el dominio real y tile.openstreetmap.org bloquea, ambos verificados 28-oct) como `<image>` en el mismo SVG ubicados por esquinas lat/lon, tope 80 tiles) y las provincias quedan al 25%; etiquetas sin encimarse (greedy por cantidad de tiendas, halo blanco). Atribución en el pie.
  **Zoom al nivel cuadra + ubicación correcta (29-oct):** zoom mínimo 0,2 unidades (~300 m, Esri z18 con calles, numeración y edificios; tiles por densidad de pantalla + capa z−3 de fondo para que no quede en blanco al cargar; verificado con un banco de prueba Playwright). `crearEnriquecedorFs` ya NO presta la ubicación (punto ni zona) de otra tienda con el mismo número: solo con coincidencia de nombre (`exacto`); el promotor/cliente sigue la regla vieja por número (0 cambios). Había 47 tiendas FS mal ubicadas (ej. «19 - Frávega Lanús» en On City Jofre, Córdoba); ahora quedan sin ubicar hasta cargarlas en el maestro con dirección. Test `scripts/fs-enrich.test.ts`. **Cargadas 29-oct (pedido del user):** `getTrContactos` suma las tiendas del maestro con lat/lon y sin asignación vigente (`soloUbicacion`: solo dan ubicación por nombre, nunca promotor/cliente); 35 filas de `tr_tiendas` escritas (24 nuevas + 11 PATCH, cadena nueva `HIPER LIBERTAD`) con el Master de tiendas + Georef/OSM → 45/47 ubicadas (12 al centro de su ciudad: La Anónima Tucumán/Lugones/Ricardo Rojas, Hiper Libertad Villa María, Nuevas Hogar Morón, Cetrogar Muñecas, Isern San Nicolás, Electro GV Lanús/Canning/Boedo). Faltan las 2 de DGZ (Av. Independencia 2121 y 1952: no se sabe la ciudad).
  **Filtros de tiempo rápidos (28-oct, #987, pedido del user):** `refrescarDerivados` guarda además una vista por MES (`fs_precomputed` id
  1000+mes) y por SEMANA (id 2000+semana), sin options/evolución (salen de la default id=1, `fsVistaConBase`): 54 vistas, ~4 s, máx 181 KB;
  un mes o una semana = 2 lecturas (~0,7 s c/u medidas) en vez de bajar ~200k filas (~11 s). Varios meses/semanas sin otros filtros = baja
  solo esas semanas (~1,4 s). Verificado idéntico al cálculo completo. Otros filtros (categoría/cliente/promotor/tienda) = camino completo + caché.
  Carga con varios archivos: "Confirmar todos" (27-oct: Vanesa subió CB + FS sem 43 y solo se confirmó el CB). La semana 37 de CB NO existía
  ni en el proyecto CB viejo (hueco de origen); se cargó el 27-oct.
- **Cuenta 6202010084 (Publicidad compartida · AACC) FUERA de TODO /funnel (10-dic-2026, pedido del user: «que no figure nada»; antes, 4-dic, solo de los cuatrimestres):** `getBgtData` la filtra (`cuentaFuera`/`CUENTAS_FUERA` en `lib/bgt-dashboard.ts`) → cards, gráficos, comparador, árbol, chat y señales. La pestaña Cargar datos (`bgt_lineas`) la sigue mostrando: ahí se cargan Solped/OC/factura de la AACC que usa Mkt Canal.
- **Cuatrimestres de /funnel: mes con facturación cargada = CERRADO y card «Consolidado anual» (10-dic-2026, pedido del user):** en `computeCuatris` un mes cuenta como dato real si ya pasó O finanzas cargó su facturación (dic-26 cerró el T3: ▼3,7% · 1,24%). `computeAnual` suma los 3 cuatrimestres (tabla por T1·T2·T3 + total, sin meses; cada uno vs su BGT vigente; año 2026: ▼13,0% · Inv/Fact 1,16%); el botón «Consolidado anual ›» a la derecha cambia la vista: solo esa card (336 px = la mitad del ancho anterior) + «‹ Ver cuatrimestres», con `CuatrisGrid` (`components/inversion/cuatris-grid.tsx`, cliente).
- **`bgt-sync` BORRADO (7-nov-2026, pedido del user: «no quiero que se actualice más el BGT Inversión»):** se borró `bgt-sync.yml` y el proceso «BGT Inversión» de `monitoreo-config.ts` (el watchdog lo marcaba crítico: `bgt_marketing` congelada desde el data.json viejo). La inversión se carga solo desde /funnel/carga. **Mkt de Influencia (UGC)** en el monitoreo ya no filtra `categoria = UGC`: desde sep-2026 no hay ads de Meta clasificados UGC (verificado 7-nov) y el watchdog lo daba por caído aunque `meta-paid-sync` corría bien.
- **Sync de SharePoint BORRADO (28-oct, pedido del user):** el workflow «Sync presupuestos desde SharePoint» de Dashboard-BGT (fallaba: link vencido) se eliminó (Dashboard-BGT#10). `data.json` queda congelado; el presupuesto se carga desde /funnel.
- **Sin 2023 (16-oct, user: "info muy vieja"):** `ANIO_MINIMO = 2024` (presupuesto-core) filtra años anteriores en `getBgtData` (tablero,
  chat, señales) y en `/api/presupuesto` (versiones, TC, facturación de la carga). Los datos NO se borran de la base.
## Plan de Comunicación (`/comunicacion`, 3-dic-2026, pedido del user: «calendario visual que ayude a gestionar piezas, responsables, fechas, prioridades y conectado a la inversión»)
- Etapa 1: tablas **`com_acciones`** (acción = lanzamiento / campaña de marca / contenido de consideración / promo / evento; fechas, categoría, producto, prioridad, responsable, medios del Plan de Medios) y **`com_piezas`** (canal, formato, entrega, salida, responsable, estado Brief→En producción→Revisión→Aprobada→Al aire, prioridad, link al archivo). Migración **0157 APLICADA** (conector admin). Vistas: Plan anual (Gantt dic año−1 → dic, puntos = salida de cada pieza, pie = BGT del Plan de Medios anual por mes y su parte offline = `offPct`), Calendario del mes (semanas × canal) y Producción (columnas por estado, vencidas en rojo, entrega ≤7 días en ámbar). Escribe quien edita Marketing (`exigirEdicion("marketing")`, API `/api/comunicacion`). Puro `lib/comunicacion-core.ts` (test `scripts/comunicacion.test.ts`), server `lib/comunicacion-server.ts`, UI `components/comunicacion/plan-comunicacion.tsx`; en el menú dentro de «Planes de Acción».
- **Carga inicial 3-dic** desde `Calendario_Comunicacion_2027.xlsx` del user (`updated_by = carga inicial (Excel Calendario 2027)`): 9 lanzamientos con sus semanas, 8 series de contenidos de consideración (Fede, actores Mickey, Marcelino, actores varios, Lavaseca, Shoe Washer, SBS 610, Air fryer; cada celda = una pieza RRSS en esa semana), «La de siempre como nunca» abr–jun (7 piezas genéricas: TV, video digital, gráficas digitales, RRSS, OOH, gráfica, radio) y «Contenidos nuevos campaña» abr–jun. Categoría solo donde se sabe (Mickey, cocinas, DSP630); responsables vacíos. La carpeta de SharePoint de la campaña NO se pudo leer (Microsoft 365 pide MFA: AADSTS50076); el user dijo «no importa».
- **v2 (3-dic, pedido del user):** Gantt solo ene–dic 2027 y SIN scroll horizontal (también el calendario del mes); 3 títulos plegables que arrancan cerrados («Campaña Lanzamientos», «Campaña Branding», «Contenidos UGC/Influencers»; cerrados muestran las barras de sus acciones), acciones con viñeta y solo el nombre + chips «Orgánico»/«Pauta» (`difusion()`: canal «RRSS orgánico» vs TV/Radio/OOH/Pauta digital); UGC/Influencers sin puntos de piezas. Canal «RRSS» → «RRSS orgánico». Datos: «Contenidos nuevos campaña» borrada, «La de siempre, como nunca», Fede = un contenido con 2 piezas (RRSS orgánico + Pauta digital).
- **v3 (3-dic, pedidos del user):** nombres en MAYÚSCULAS (CSS), chip de categoría (Lavado/Refri/Cocción/Brand; el contenido hereda la de su lanzamiento), foto chiquita por lanzamiento (`com_acciones.imagen`, migración **0158 APLICADA**; se sube en el formulario al bucket `contenido-uploads`, sin foto = iniciales) y CONEXIÓN contenido → lanzamiento = `producto` del contenido igual al del lanzamiento (`lanzamientoDe`; en el form «Lanzamiento relacionado»): el contenido lleva la misma miniatura y una línea punteada une las dos barras (con ambos grupos abiertos). Datos: sin «Contenidos»/«Actores» en los nombres, «Actores varios» = «Tienda», Mickey y Shoe Washer conectados. LVDR1106CG0 es LAVAVAJILLAS (tr_skus), NO Lavaseca: no se conectó. Sin categoría (sin verificar): SED100HGCI0, RZB348PXARX0, DTP483BKRSS0, LVDR1106CG0, Shoe Washer, Fede, Marcelino, Tienda. Fotos de producto: drean.com.ar bloqueado desde el sandbox → las sube el user.
- **v4 (3-dic):** orden Lanzamientos → Contenidos UGC/Influencers → Branding → **Campaña Ecommerce** (tipo `ecommerce`, reemplazó a `promo` que no tenía datos) → Eventos (celeste); títulos de grupo en 11px; pie de inversión en 2 filas Digital (= BGT − offline) y Offline; Branding hasta jul-27; cargados Hot Sale y CyberMonday (fechas ESTIMADAS: CACE no anunció 2027), Día del Padre, Día de la Madre, Black Friday, Navidad; eventos = mes del evento de la planilla del user (Casa FOA Rosario abr y Bs As oct, Deli & Wine nov, grupos de compra Red Hogarnet/Integrados abr, Red del Sol jun, Red Acero ago, Expo Red sep, Cetrogar oct); punto ámbar en el menú.
- **v5 (3-dic, pedidos del user):** SIN líneas de conexión ni iconos de iniciales (solo la foto real si se carga); nombres en letra capital (no mayúsculas); lanzamientos renombrados por el user (Secadora HP, Lavavajilla 11 C, SBS 630, DTP 483, NF BM 348, Cocina 76 cm; `producto` sigue siendo el SKU) y categorías que pasó el user (Secadora, Lavavajilla y Shoe Washer = Lavado; DTP y NF BM = Refri). Sin categoría: Marcelino, Tienda, Fede Ini.
- **v6 (3-dic):** sin chips Orgánico/Pauta (solo categoría, nombre completo); sin mayúsculas en ningún lado; líneas de meses más marcadas (slate-300); categoría nueva «Retail»; Eventos ordenados Brand primero (Casa FOA Rosario, Casa FOA Bs As, Deli & Wine) y después Retail (grupos de compra y Cetrogar), cada bloque por fecha.
- **v7 (3-dic):** meses centrados y en mayúscula; columna de nombres más ancha (270px); pie = Total (negrita), Digital, Offline y % del total anual; ecommerce = Hot Sale, CyberMonday (1–3 nov, estimado), Black Friday, Navidad (se sacaron Día del Padre/Madre); `difusion`/`CANALES_PAGOS` borrados.
- Próximas etapas (propuestas, sin hacer): inversión por acción con los medios del plan, real y resultados por acción cruzando nombres de campaña de Meta/DV360/TikTok/Google Ads, avisos de vencimientos.

## Menú lateral (29-oct-2026, pedido del user)
- Fuera del menú (las páginas siguen por URL): **Mis tableros** (`/tableros`) y **Generador de Contenido** (`/contenido`).
- Grupo **«Mi cuenta»** al final (después de Proceso Estratégico): Monitoreo conexiones · Alertas y reportes · Cambiar contraseña
  (`siempre`) · Usuarios (`soloAdmin`). El pie queda solo con «Salir» (texto blanco). `components/sidebar.tsx`.
## Proceso Estratégico (capa de aprendizaje, ex "Método BIP") — portado sep-2026
- **Marca: en Drean NO aparece "BIP"** (BIP es un proyecto aparte). La capa se llama **"Proceso Estratégico"** (sidebar, `/guia`, 🎓, copiloto). Ids de módulo sin `bip-`: `proceso-estrategico`, `conectar-fuentes`, `mapa-estrategico`, `insights-chat`, `tableros-planilla`. El test `guia-integridad` falla si un módulo dice "BIP". Solo quedan comentarios de código e identificadores internos (`.bip-viz`, evento `bip:learn`) y la landing `public/bip.html` (es de BIP, no del dash).
- `/guia` ("Proceso Estratégico", último ítem del sidebar) + `/guia/[id]`: 45 módulos estáticos en `lib/guia/*`
  (estratégico/táctico/operativo, atados a etapa Construir/Aprender/Optimizar/Acelerar, funnel, tableros y
  KPIs). Contenido de BIP **adaptado a Drean**: sin planes (Insight/Optimize/Accelerate), sin "Fuentes de
  datos"/Nango/planillas; "pestaña Insights" → **Diagnóstico IA**; los 4 módulos `bip-*` y `medios-offline`
  reescritos (Monitoreo conexiones, regla API vs OMD, Mapa TOM/SOM/Intención/Poder, BGT/GfK/CB). Ids
  heredados (`bip-*`, slugs `trade/inversion/resultados/conexiones`) se mapean en `DASH_HREF`/`dashLinks`
  (`lib/guia/index.ts`) a rutas reales de Drean. **`lib/guia/titulos.ts` es espejo manual** de títulos.
- `lib/knowledge.ts` (client-safe): `DASH_KNOW` por **slug de ruta de Drean** (16 tableros, incl. CB, Floor
  Share, Influencia, Mercado, Salud de Marca, Mkt Canal, Performance Conversión, Contenido, Monitoreo) +
  `KPI_KNOW` (54 KPIs; suma share valor/unidades, índice de precio, salud de marca, UGC credibilidad/
  intención/percepción) + `kpiKnowFor` por alias exacto.
- UI: `components/knowledge/` → `HowToRead` (franja `<details>` bajo el título de 14 dashboards; sin
  "use client", sirve en server y client), `LearnButton` (🎓; prop opcional **`learnKey`** en `MetaKpiCard`,
  cableado en Redes IG/FB, Plan de Medios y Web), `KnowledgePanel` (drawer, montado una vez en el layout,
  evento `bip:learn`). Todos los tableros tienen HowToRead (Mkt Canal y Contenido desde sep-2026).
- **🎓 en las funcionalidades nuevas (27-sep-2026):** `lib/knowledge-funciones.ts` (`FUNC_KNOW` + `FUNC_ALIASES`, 38 guías
  con fórmula/umbrales tal cual el código) se fusiona en `KPI_KNOW`; `tipo: "funcion"` = lectura/herramienta (el panel dice
  "Qué mide y cómo"; `metricas.test` no exige que esté en el catálogo). LearnButton hace preventDefault → sirve dentro de
  `<summary>`. Cableado en pronóstico/Shapley/salud de datos, Sugerir metas, Validar Mapa, pacing/fatiga/60:40/moneda/MMM/
  intensidad, Redes (Stories, formatos, ER comp., pauta probable, temas, FB org vs pago), Web (cierre, consent, calidad GA4,
  embudo, IA, landings), SEO (salud digital, ESoS, LLMO, keywords, SC a fondo, CTR, auditoría, CWV), "Qué hacer ahora",
  Mis tableros (Armame, anotaciones, compartir/envío), umbrales y /copiloto. Al sumar una sección nueva: entrada en
  FUNC_KNOW + alias + `<LearnButton k=…/>` junto al título (guia-integridad lo valida).
- Acceso: `/guia` está en `ALWAYS_ALLOWED_PATHS` (`lib/dashboard-access.ts`) → visible aunque el usuario
  tenga `dashboard_access` restringido (no expone datos).
- Copiloto: tool `get_guia` (`lib/chat/tools-guia.ts`, buscar por texto/KPI/tablero o traer por id) en
  TODOS los dashboards y usuarios (`buildChatTools`); el prompt la usa para citar `[Título](/guia/<id>)` y
  `mini-markdown` renderiza links internos `/guia/...`.
- **Mercado Libre para marcas (28-sep-2026, portado de la base original):** `lib/guia/mercado-libre.ts` = 10 módulos
  (`mercado-libre-para-marcas` índice + `meli-*`), plataforma `mercadolibre`, con **`fuentes`/`fuentesConsultadas`**
  (tipo `Fuente` en `types.ts`; caja "Fuentes" al pie de `/guia/[id]`; `get_guia` las devuelve). Drean NO tiene Góndola
  ML ni datos propios de ML: los "En la plataforma" dicen que en el dash solo está la inversión de **Mercado Ads** (Plan
  de Medios, carga OMD), share/índice de precio GfK (todos los canales) y la góndola física (Floor Share/CB); posición,
  catálogo, reputación, ROAS/ACOS → panel de vendedor ML / Mercado Ads. Enlazado en "Cómo leer" de `/performance` (+
  práctica Mercado Ads) y `/mercado`, palancas de `roas`/`indice_precio`/`share_unidades`, relacionados de
  `plan-de-medios`/`trade-marketing`. guia-integridad valida fuentes oficiales y que no se cuele "Góndola"/"Lo más buscado".
- **Editable sin deploy (21-dic-2026, D12):** quien edita Marketing toca «✎ Editar texto» en `/guia/<id>` (título, resumen, secciones, checklist, «En la plataforma»; la clasificación sigue en el código) → tabla `guia_modulos` (migración 0160, APLICADA) → `getModulosVivos` (`lib/guia-server.ts`) la aplica en /guia, /guia/[id] y `get_guia`; «Volver al texto original» borra la fila. Puro `lib/guia/edicion.ts` (test `scripts/guia-edicion.test.ts`). El 🎓 de KPIs (`lib/knowledge.ts`) sigue en el código.
- Test: `cd apps/web && npx tsx scripts/guia-integridad.test.ts` (ids, títulos espejo, KPIs, rutas, términos
  BIP-only). Pendiente (igual que BIP): pasar el contenido a tabla para editar sin deploy.

- **Mis tableros (motor de planillas) + Kantar por planilla — sep-2026 (portado de BIP, ADITIVO):**
  - **Qué es:** `/tableros` (lista + "Nuevo tablero" + Planillas + Kantar), `/tableros/[slug]` (vista: filtros de
    tablero, filtros cruzados, "Modo reporte" → imprimir/PDF, "Descargar datos" → Excel) y `/tableros/[slug]/editar`
    (builder 3 pasos: planilla → armar con **Tablero automático / Armalo con IA / + Gráfico** → guardar). Entrada
    "Mis tableros" en el sidebar (respeta `dashboard_access` vía `/tableros`). **No reemplaza** ningún dash nativo.
  - **Piezas:** motor PURO `lib/viz/*` (copia de BIP, client-safe; único cambio: `!` por `noUncheckedIndexedAccess`,
    solo tipos) · UI `components/viz/*` + `components/viz-builder/*` (recharts 2.12 OK; `ExportMenu` solo Excel, sin
    PNG porque Drean no tiene html-to-image) · persistencia `lib/tableros-server.ts` (REST service key) · API
    `app/api/tableros/{route,dataset,datasets,datasets/google-sheet,ai,kantar,kantar/plantilla}`. IA = OpenAI por
    fetch, modelo `OPENAI_INSIGHTS_MODEL` (default gpt-4o-mini), rate limit compartido del chat.
  - **CSS:** los componentes de BIP usan variables `--line/--ink/--navy/--muted…` → definidas SOLO bajo `.bip-viz`
    en `globals.css` (wrapper de las páginas; el portal del Modo reporte también lleva la clase). NO sacar el
    scope: `--muted`/`--card` de shadcn son HSL y se romperían en el resto del dash.
  - **DB:** migración **`0109_tableros.sql`** (principal): `tableros_datasets` (id uuid, name, columns/rows jsonb,
    row_count, source, updated_at) + `tableros` (slug pk, title, config jsonb v2). **Correrla en el SQL Editor**; sin
    ella las páginas muestran el aviso y todo lo demás sigue igual (validado: PostgREST da 404/PGRST205 →
    `TablerosMissingError`). Subida: 1ª hoja, fila 1 = encabezados, tope 20k filas / 4 MB. Dep nueva **`xlsx`**.
  - **Google Sheets:** usa el OAuth de GA4 (`GOOGLE_CLIENT_ID/SECRET/REFRESH_TOKEN`). Ese token se generó con
    `analytics.readonly` (+`adwords`) → la UI muestra **`no_scope`** y ofrece solo archivo. Habilitarlo: regenerar
    el refresh token en OAuth Playground con el client propio sumando `https://www.googleapis.com/auth/spreadsheets.readonly`
    (conservando los scopes actuales), pegarlo en `GOOGLE_REFRESH_TOKEN` de Vercel + redeploy, y compartir cada
    planilla con esa cuenta Google. No verificado desde el sandbox (no hay env de Google acá).
  - **Kantar por planilla (opcional):** config en la fila reservada `tableros.slug='cfg-kantar'` (mapeo de columnas
    con `lib/research-core.ts` de BIP + categorías). `lib/kantar-sheet.ts` → `getKantarData()`: sin config (o
    cualquier error) = **constantes de `salud-marca-model.ts` sin tocar**; con config = constantes + planilla **celda
    por celda** (solo pisa lo que la planilla trae). Solo olas medidas del eje actual (nov-23…nov-25 + jun);
    **nov-26 (proyección) y olas nuevas NO se aplican** (se informan) → para una ola nueva hay que extender el eje en
    el código. Aplica a `/salud-marca` (tabs por categoría + Marca vía `computeDreanConsolidado(series, true, kantar)`);
    **`/overview` Obj.4, el chat y las señales siguen con las constantes.** Plantilla: `/api/tableros/kantar/plantilla`.
  - **Copiloto:** `lib/chat/tools-archivos.ts` (`list_tableros_datasets` / `query_dataset`, como `list_archivos`/
    `query_archivo` de BIP), set `tableros` en `registry.ts` + contexto `/tableros` en `contexto.ts`.
  - **Tests:** `cd apps/web && npx tsx scripts/viz-engine.test.ts` (110 OK) · `npx tsx scripts/kantar-sheet.test.ts`
    (sin planilla = mismos números) · `npx tsx scripts/tableros-smoke.ts` (solo lectura contra la DB).

## Gotchas / decisiones (lo que costó tiempo — no re-litigar)
- **Recuperar / cambiar contraseña (sep-2026):** `/login/recuperar` (mensaje NEUTRO, rate limit por IP) →
  `resetPasswordForEmail` con `redirectTo=<origin>/auth/callback?next=/login/nueva-clave` → `/auth/callback`
  (route handler: `code` → exchangeCodeForSession, o `token_hash`+`type` → verifyOtp; `next` pasa por `safeNext`,
  error → `/login?error=link`) → `/login/nueva-clave` (sesión requerida, ≥10 caracteres, `updateUser`, cookie flash
  `clave_ok` → aviso en la app). Middleware: `/auth/callback` pasa siempre; `/login/nueva-clave` requiere sesión pero
  NO pasa por `dashboard_access`. "Cambiar contraseña" en el pie del sidebar. Helpers puros `lib/auth/safe-next.ts`
  (test `scripts/auth-safe-next.test.ts`), cliente con cookies `lib/auth/supabase-auth.ts`. **Config Supabase Auth
  (manual):** Redirect URLs debe incluir `https://dashboard-mkt-seven.vercel.app/auth/callback`; plantilla "Reset
  Password" recomendada con `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/login/nueva-clave`
  (el `code` PKCE solo funciona si el link se abre en el mismo navegador que lo pidió).
- **Inversión de Marketing (`/funnel`) — dash NATIVO (dic-2026, reemplazó el iframe).** Antes era
  un iframe a un HTML estático (`public/bgt-mkt/index.html`, Chart.js, cargaba `data.json` de
  GitHub). Ahora es React nativo con el sistema visual de la app: `app/funnel/page.tsx` (server) +
  `components/inversion/inversion-comparador.tsx` (client, Recharts) + `lib/bgt-dashboard.ts`
  (clasificación de cuentas EQUITY/VISIBILITY/… + lógica de cuatrimestres). Datos por `getBgtData()`
  (tabla `bgt_marketing`) + `getFacturacionMensual()`. Dos secciones: (1) **Ejecución del Presupuesto**
  = el ex-OKR Obj.1 (3 cuatrimestres con comparación FIJA Real 2026 vs BGT vigente: **T1·BGT, T2·4+8,
  T3·8+4**, desvío <5%, Inv/Fact ≤1,3%); (2) **Comparador libre A vs B** (selects de versión/período/
  cuenta/moneda, KPI cards, evolución + acumulado, distribución, árbol por concepto). Paleta: **A
  (REAL) azul `#1e40af`, B (comparación) gris pizarra `#94a3b8`**, verde/rojo solo desvíos. Nota:
  `8+4 2026` todavía NO está cargado en `bgt_marketing` → T3 sale "no cargada" (PENDIENTES D4). **16-oct-2026: el presupuesto
  pasa a cargarse DESDE EL TABLERO** (ver sección "Presupuesto cargado desde el tablero"). El tab
  "OKR Mkt" de `/overview` **se borró el 4-sep-2026** (`49830d9`). Iframe viejo `public/bgt-mkt/` sin uso (PENDIENTES D13).
- **Pauta Mkt (`/performance`) — inversión: fuente de verdad POR MEDIO (dic-2026).** El dash
  brand **no mezcla ecommerce** (conversión/PMax/shopping va aparte, en `/performance-conversion`
  vía `pauta-conversion-queries`; **Performance Max se EXCLUYE** de Pauta Mkt). Fuente por medio:
  - **API (plataforma = fuente de verdad):** Meta → `meta_paid_creatives`; YouTube + Programmatic
    → `dv360_creatives` (por `canal`: DV360 tiene canales **YouTube / Programmatic / Marketplace**);
    Google Search + Demand Gen → `google_ads_creatives` (campaign_type SEARCH/DEMAND_GEN).
    **Google Ads NO tiene YouTube** (solo Search/DemandGen/PMax) — el YouTube corre por DV360.
  - **Carga manual en `pauta_performance`** (de los reportes mensuales de **OMD**, PDF): medios
    **sin API** → **TikTok, Mercado Ads (=Mercado Libre), Geo Mobile (=TapTap, pauta geolocalizada)**.
    Y los **tradicionales/offline** (TV Cable, OOH, DOOH) = **plan de medios aparte**, también manual.
  - **OJO 1 — RESUELTO (dic-2026): Meta = fuente de verdad SIEMPRE la API, nunca OMD.** En
    `pauta_performance` OMD cargaba una fila de **Meta que subcontaba** (ej ago-26 OMD **$13,4M** =
    solo awareness+tráfico, vs API `meta_paid_creatives` **$62,7M** → dejaba afuera **$49,3M de
    video-views/ThruPlay**; ese hueco era el burst de 3 días de las campañas `_Diario`). El dash
    priorizaba OMD si el medio tenía fila OMD, así que el gap-fill de la API quedaba bloqueado
    **solo para Meta** (YouTube/Programmatic/Google ya venían por API porque OMD no los carga).
    **Fix (`performance-client.tsx`): `const API_MEDIOS = new Set(["Meta"])` + `esMedioApi()` →
    Meta se EXCLUYE de todas las agregaciones OMD** (`rows`, `rowsNoMes`, `impactoMensual`, modelo
    de ejecución de presupuesto, `catDonutData`) y entra por el gap-fill de la API en TODOS los
    modelos (medioModel/catModel/rolModel/monthTotals/impacto/cuatrimestres) → inversión,
    impresiones, alcance, clicks y VTR de Meta salen de la API. `data` cruda queda intacta (Meta
    sigue como opción de filtro). Regla general: **medio con API conectada → volumen de la API;
    OMD solo para medios SIN API** (OOH, TV, DOOH, TikTok, Mercado Ads, Geo). Si algún día OMD
    carga otro medio-API (ej Google), sumarlo al set `API_MEDIOS`.
  - **Regla compartida (sep-2026):** `API_MEDIOS`/`esMedioApi` viven en `lib/pauta-medios.ts` y los usan
    `performance-client.tsx` **y** `objetivos-kpis.ts` (Seguimiento). Antes el Seguimiento NO excluía la fila
    OMD de Meta → **ago-2026 subcontaba $49,3M** (OMD $13,4M vs API $62,7M, validado por REST). No duplicar la regla.
  - **OJO 2:** `pauta_performance.tipo_compra` es **NOT NULL** (usar "CPM"). Categorías válidas:
    Brand/Cocción/Lavado/Refrigeración/UGC/Promoción. Objetivos: Awareness/Consideración/Build.
  - **UGC:** el dash de Pauta Mkt **INCLUYE UGC** como una categoría más (`getPautaPerformance(true)`
    + `getMetaPaidCreatives(true)`, param `includeUgc`). UGC **también** sigue en `/influencia`
    (`getInfluenciaPerformance`/`getMetaUgcCreatives`) — se muestra en los dos. `brand-build-queries`
    NO incluye UGC (usa el default `includeUgc=false`) para no cambiar el overview estratégico.
  - Cargado **jun+jul 2026** desde los **reportes OMD mensuales** (PDF "Drean Report"): inversión +
    **performance** (impresiones/alcance/frecuencia/clics/views) por categoría. TikTok abre por
    categoría (Cocción/Lavado/UGC/Refri); Mercado Ads y Geo Mobile (="Medios directos"/Tap Tap)
    reparten impr/clics proporcional a la inversión ya cargada (el reporte da el total, no lo abre
    por categoría). Jul Medios directos (Tap Tap) = **$9.189.124,60** (valor oficial de la planilla
    OMD digital; NO el "MEDIA COST" $9,62M del PDF, que es bruto/con fee). Jun no tiene Tap Tap en el
    reporte. **OJO fuentes jun/jul:** `meta_paid_creatives` trae SOLO `meta` y `dv360_creatives` solo
    YouTube+Programmatic → TikTok/Mercado Ads/Geo NO tienen contraparte API, son 100% OMD-manual (sin
    riesgo de doble conteo en el gap-fill). El `views` de `pauta_performance` es **inerte para el VTR**
    (el VTR≥50% de las cards sale de `video_p50`/`q50` de Meta+DV360, no de esta columna). **OOH = dato
    fijo (gran formato), no cambia** ($10M jun / $35,5M jul) — no tocar.
  - **Reconciliación vs planilla OMD (solo digital, sep-2026): dash < OMD por DATA FALTANTE en JUNIO,
    no por cálculo.** OMD digital jun $44,17M / jul $109,86M. **Meta matchea al peso** (API) y los
    manuales también. El hueco es 100% API/DV360 de junio: (1) **DV360 YouTube jun cargó PARCIAL**
    (`dv360_creatives` jun = 6 creativos, US$3.475 ≈ $5,15M ARS vs OMD $16,5M → faltan ~$11,4M; jul
    está完整); (2) **Google jun SIN sincronizar** (`google_ads_creatives`/`ga4_google_ads_daily`
    vacíos en junio → $0 vs $4,02M); (3) Programmatic jun −$0,8M. Julio, al revés, queda **+$3,4M por
    ARRIBA**: DV360 se convierte `revenue_usd × fx` del mes y da ~5-8% más que el costo booked de OMD
    (approach aproximado). Google jun → re-disparar `google-ads-sync.yml` con `days≥120`
    (workflow_dispatch, aditivo). No cargar DV360/Google a mano en `pauta_performance` (rompe la regla
    "medio con API → volumen de la API").
  - **(6-oct-2026: junio volvió a estar COMPLETO, US$17.108; abril/mayo/ago siguen bajos → PENDIENTES D1–D3.)** Histórico — **DV360 junio VOLVIÓ a quedar truncado (validado REST 24-sep-2026):** `dv360_creatives` jun-26 = **US$4.514**
  (Programmatic 2.557 + YouTube 1.957) vs la recarga completa de US$17.108 → el `syncDv360` diario lo re-pisó con
  CSV parcial (el pendiente de "recurrencia" se materializó). Ago-26 también sospechoso (US$9.081 vs jul US$39.073).
  Fix de fondo = rango fijo/largo en el reporte "DV360 Video Drean" o que `syncDv360` no reescriba un mes con CSV parcial.
- **DV360 números por API (27-oct-2026, rama `claude/dv360-sync`):** `/api/cron/dv360-sync` + `dv360-sync.yml` (diario 08:10 ART)
  reemplazan a `syncDv360`/`syncDv360Reach` del Apps Script: Bid Manager API v2 con meses calendario completos, misma agregación
  (`lib/dv360-report.ts`, test de paridad `scripts/dv360-report.test.ts`), y NUNCA pisa un mes con >2% menos impresiones/inversión
  que lo guardado (salvo `?force=1`). Token: `DV360_REFRESH_TOKEN` o `GOOGLE_REFRESH_TOKEN` con scope `doubleclickbidmanager`
  (`lib/dv360-oauth.ts`, también lo usa dv360-thumbs). **No probado contra la API real:** primera corrida = `dry=1`; después apagar
  los triggers del Apps Script. Detalle en `docs/dv360-sync.md`.
- **DV360 miniaturas (28-sep-2026):** números = reporte OMD (sin cambios); imágenes = API DV360 solo lectura (scope
  `display-video`, anunciante 8003891470). Cron `/api/cron/dv360-thumbs` + `dv360-thumbs.yml` (diario, `dry`) espeja
  `/simgad/<n>` (tpc.googlesyndication.com, respaldo s0.2mdn.net) / YouTube a `meta-thumbs/dv360/<id>.jpg` + manifiesto
  `dv360/index.json` (sin migración). Match por nombre normalizado (fallback cat+WxH solo si único) en
  `lib/dv360-thumbs-shared.ts` (test `scripts/dv360-thumbs.test.ts`). YouTube del reporte = "Unknown" → sin miniatura. **Primera corrida real (28-sep): 133 creatives, 80 imágenes espejadas (0 fallas, todas de s0.2mdn.net), 65/102 nombres del reporte con miniatura (57 exactos + 8 por cat+tamaño); los 37 sin match son VIDEOS alojados en DV360 (la API no da miniatura).** **16-nov-2026, verificado: los 53 videos ALOJADOS en DV360 (`HOSTING_SOURCE_HOSTED`) NO tienen ninguna vía automática de imagen. La API da solo `assets[].content` = `/-<id firmado>/<archivo>.mp4` y `transcodes` (itags 18/22/37…, solo nombres); `gcdn.2mdn.net/videoplayback/id/<hex>/itag/18` da 403 (falta firma, también con el token OAuth); `media.download` de la API = 404; ningún host de 2mdn/googlesyndication lo sirve. Nunca tuvieron imagen en el tablero (manifiesto = 105 imágenes de banners). Vía automática real: que OMD cargue los videos en DV360 como creatives de YouTube (la API da `youtubeVideoId` y el cron ya los toma). El user rechazó subir videos a mano y usar la portada de Meta.** **Investigación completa 16-nov (pedido del user: «100% automático»), todo verificado por API con el discovery oficial de DV360 v4 y CM360 v5: (1) DV360 v4 no tiene ningún campo ni método de preview/miniatura/descarga para videos alojados (solo `VideoDiscoveryAd.thumbnail` y `adAssets` = YouTube). (2) `HOSTING_SOURCE_HOSTED` = «creado en DV360 y alojado por CM360»; la API de CM360 sí da `progressiveServingUrl`, PERO el anunciante 8003891470 tiene `adServerConfig.thirdPartyOnlyConfig` (sin `cmHybridConfig`) = no hay cuenta de CM360 vinculada; nuestro token no tiene scope `dfatrafficking` (403). Sumar el scope no alcanza sin una cuenta de CM360. (3) Los 172 `adGroupAds` (YouTube) de Drean son OTROS cortes con otros nombres: sin identificador común → descartado. Dependencia faltante = Google no expone el medio de un video alojado en DV360 sin cuenta de CM360.** En dry-run el cruce es solo contra 8 de muestra (0 matches es normal).
  Detalle en `docs/dv360-sync.md` "Thumbnails".
- **DV360 subcuenta meses viejos — CONFIRMADO con el CSV real (sep-2026).** DV360 NO se carga
    manual: el Apps Script "Sync Drive Tablero CB" (`syncDv360`) lee el CSV del reporte "DV360 Video
    Drean" desde Gmail (`.zip`) y hace `delete WHERE mes IN (meses del CSV) + insert` → solo toca los
    meses presentes en el CSV. **Validado bajando un export ad-hoc de junio COMPLETO (01→30) de DV360
    (Advertiser Drean Argentina):** junio real = **US$17.108 (YouTube US$11.722 + Programmatic
    US$5.386) = $25,35M ARS** (≈ OMD $23,8M). La base tenía solo **US$7.868 ($11,66M)** → subcontaba
    ~$13,7M (sobre todo YouTube: real US$11.722 vs base US$3.475). O sea el undercount es REAL, no
    diferencia de definición. **CORREGIDO:** se cargó junio en `dv360_creatives` desde ese CSV
    (agregando `mes|canal|categoría|rol|creative` como el Apps Script; delete jun + insert 46 filas) →
    junio quedó en US$17.108/$25,35M. Google junio también estaba vacío → se re-disparó
    `google-ads-sync` (days=150) y cargó ($4,02M = OMD). **Meta (API) siempre matcheó OMD al peso** —
    el bug es solo del pipeline DV360. **PENDIENTES:** (1) **abril ($578K) y mayo ($1,48M) siguen
    truncados** — mismo fix: bajar su CSV mensual completo de DV360 y recargar igual. (2) **Recurrencia:
    el reporte "DV360 Video Drean" (ID 1693465149) entrega junio PARCIAL en la corrida diaria** (por
    eso la base quedaba baja) → hay que **revisar/ampliar el Date Range del reporte** (fijo/largo) o
    endurecer `syncDv360` para no reescribir un mes con CSV parcial. El export ad-hoc de mes completo
    SÍ trae todo, así que el fix es el rango del reporte programado. **DV360 se ve en
    displayvideo.google.com → Insights → Reports.**
  - **Metas de Pauta Mkt (Impacto Campaña, dic-2026):** los tabs del dash se renombraron
    **Overview → "Impacto Campaña"** y **Por Medio → "Eficiencia Medios"** (las métricas de
    eficiencia se definen después). El tab Impacto Campaña arranca con **6 MetaKpiCards + 6 gráficos
    real vs meta + MetaPanel colapsable** (plan **"Pauta Mkt"**, sistema visual de IG). KPIs (claves
    exactas en `mapa-catalogo.ts` + `page.tsx` `PAUTA_KPIS` + MetaPanel): **Inversión** ($, suma),
    **Alcance único** (suma), **Frecuencia** (x, rate impr÷alc), **Impresiones** (suma), **VTR (≥50%)**
    (%, rate = video_p50/q50 ÷ impresiones de video), **Clicks** (suma). El "real" sale de
    `impactoMensual` en `performance-client.tsx` = **mismo modelo gap-fill que el Embudo/Volumetría**
    (OMD oficial + ejecución real de Meta/DV360/Google SOLO para medios sin plan OMD ese mes; DV360
    USD→ARS por fx del mes). **Año completo, SIN filtros**; solo meses **cerrados** (`i+1 < currentMonth`)
    → así se excluyen las filas plan de sep-nov (frec 7.0, clics 0) que hay cargadas en
    `pauta_performance`. Mes ref = último cerrado con ejecución. VTR≥50% NO se gap-fillea (es tasa de
    calidad). **OJO:** `Alcance único` es **suma de alcance por medio** (no dedup cross-media) — coincide
    con lo que el dash ya mostraba en las MoMStat; si algún día se quiere reach de-duplicado, hay que
    traerlo del consolidado del reporte OMD (hoy no está guardado por mes).
    **Metas por categoría (29-oct-2026, el user cambió la meta en la vista Lavado y "no actualizaba nada": el panel editaba la
    meta GENERAL y el gráfico de Lavado mostraba General × 35%):** en Lavado/Refri/Cocción el MetaPanel edita la meta PROPIA de la
    categoría (`kpi_meta_valores.categoria`, prop `categoria` de MetaPanel) y el tablero la usa si tiene algún mes cargado; si no,
    General × mix (suma) o General (tasas). El Seguimiento por categoría NO lee esas filas (sigue con el mix del Mapa).
- **ROAS de /web — meta YTD (30-oct-2026, el user: «está mal calculado»):** el YTD de la meta era el PROMEDIO de las metas
  mensuales (ene–mar 22/22/30 → 10,6x). Ahora = Σ meta de ingresos ÷ Σ (meta de ingresos ÷ meta de ROAS), la misma fórmula del real
  (Σ ingresos ÷ Σ inversión) → 3,5x a sep-26. Sin metas de ingresos cae al promedio. `app/web/page.tsx`.
- **Mercado (GfK) — carga mensual:** el share de `mercado_share` se actualiza a mano desde
  exports "Brands Timeseries" de GfK (por REST, es dato no DDL). Set completo = **3 segmentos +
  Total × 3 KPIs**, por agregación (mensual + MAT). **Verificar la matriz completa ANTES de
  escribir** (si falta un KPI de un segmento, el clean-replace deja esa métrica en null y pisa lo
  que había). Mapeos de segmento por categoría + parseo mensual/MAT + gotchas en
  `docs/mercado-gfk-carga.md`. Ago-2026: el High de Cocción estaba con otra definición y se
  corrigió a `Width from 57`.
- **UGC — análisis cualitativo enriquecido:** el cron `app/api/cron/ugc-comments-analysis`
  NO analiza solo el texto de los comentarios: cada pieza entra al prompt con sus señales de
  interacción reales de la pauta (guardados, compartidos, reacciones, VTR, impresiones) de
  `meta_paid_creatives` (join por `instagram_permalink_url`), como **tasas sobre impresiones**
  comparadas contra el **promedio pooled del universo UGC** (ARRIBA/en línea/ABAJO). Esas señales
  **calibran las 3 variables cualitativas que ya existen** (credibilidad, intención, percepción)
  — NO hay score de resonancia ni campo nuevo en `Analysis`/`ugc_piece_analysis`. Regla anti-sesgo
  en el prompt: no marcar percepción negativa por pocos comentarios si guardados/compartidos/VTR
  están sobre el promedio (y sí negativo si la resonancia es genuinamente baja). Reprocesar =
  workflow "UGC comments analysis (LLM)" con `force`.
- **Frecuencia de crons (GitHub Actions):** revisado y bajado lo sobredimensionado (ago-2026,
  validado con data de ejecución): `rehost-thumbs` 3h→12h (miniaturas del CDN caducan en 1-2 días,
  ~1-5 nuevas/día), `ga4-sync` 6h→12h (GA4 llega hasta ayer, no carga el día en curso), `bgt-sync`
  6h→12h (presupuesto, cambia lento). Se dejan en alta frecuencia a propósito: `ig-sync-6h` (Stories
  caducan en 24h) y `watchdog`.
- **Reach orgánico de Facebook:** Meta deprecó el reach viejo (15-jun-2026). Se usa la métrica
  nueva **`post_total_media_view_unique`** (singular, "Total Unique Media Views"). Ojo:
  devuelve `lifetime` Y `day` con el mismo name → **leer lifetime, no day**. Se **excluyen
  posts pagos/boosteados** del gráfico orgánico (firma: reach fuera de escala + engagement casi
  nulo; ver `isPaidOutlier` en `lib/meta-fb-queries.ts`). El mes en curso es acumulativo (arranca
  bajo). Detalle: `docs/meta-fb-reach-deprecation.md`.
- **Redes — el OBJETIVO estratégico se mide solo con Instagram (dic-2026):** el dashboard
  sigue mostrando **todo** (IG orgánico, FB orgánico, el combinado IG+FB y el competitivo), pero
  la **meta del plan Redes en el Mapa** usa **solo valores IG del mes en curso**
  (`igOrganic.monthlyData` + seguidores IG). Motivo: FB deprecó su reach orgánico (15-jun-2026)
  y el reemplazo **no separa pago de orgánico** → no sirve para fijar/medir una meta. El
  `MetaPanel` de `app/redes/page.tsx` recibe `alcanceMes`/`interaccionesMes`/`engRateMes` (IG) y
  `igFollowers`. **No se sacó ninguna sección** del dashboard (el user lo pidió explícito).
- **FB REACH = DATO NO CONFIABLE — dos fuentes de contaminación (LEER antes de tocar el
  gráfico de FB).** El alcance de FB en `lib/meta-fb-queries.ts` se ensucia por DOS lados y
  las dos ya están tapadas — **no las destapes**:
  1. **Posteos pagos/boosteados a nivel post:** Meta cuenta el pago dentro del reach del post
     y NO lo separa del orgánico. Firma: reach fuera de escala (techo orgánico de la Página
     ~8K) con engagement casi nulo. Ej real 11-ago-2026: reach **188.724**, **67.124** video
     views, 23 reacciones (0,01%). Lo filtra `isPaidOutlier` (reach>20k && reac/reach<1%) y
     `getFbOrganicSummary` expone **`topPosts: organicPosts`** (ya filtrado) → no contamina
     cards, totales ni "top posts".
  2. **Tabla `meta_fb_monthly_reach` (reach mensual de la Página) ESTÁ ROTA:** la métrica
     nueva de Meta devuelve valores absurdos — **millones** (jul-2026 10,4M, may 10,1M) o
     inflados por pauta (ago-2026 **144.014** vs suma orgánica real **5.204**). El corte
     `REACH_SANE_MAX=2M` tapa los de millones pero NO los inflados por pauta (144k pasa).
     **Regla definitiva:** el reach ÚNICO de la Página **no puede superar la suma de reach de
     los posts orgánicos** del mes (dedup: page ≤ Σ posts). Si `pageReach > organicSum*1.1`,
     está inflado/roto → se usa la **suma orgánica de posts** (que ya excluye el pago). Los
     meses recientes quedan subestimados por la maduración (ver punto 3). **NO vuelvas a
     confiar en `meta_fb_monthly_reach` sin esa cota.** Al arreglarse: comparar `pageReach` vs
     `organicSum` con data real primero.
  3. **VENTANA DEL SYNC — el reach de posts es LIFETIME y madura por semanas.** El workflow
     `meta-fb-sync.yml` corre 2x/día y refresca solo los posts de los últimos **N días**
     (`?days=N`). Estaba en **3** (el default que quedó al CREAR el workflow, `eeced02`; NO una
     decisión afinada) → cada post se congelaba con el reach inmaduro a los 3 días y los meses
     recientes salían subestimados (ago-2026 daba ~5K cuando lo real es ~30-35K, como jul / jun).
     **Curva de maduración MEDIDA** (posts de jul, reach al 3-ago vs a los ~30 días de vida):
     +25% a +114% por post; jul pasó de 28K→35K solo por madurar. O sea **NO se estabiliza a los
     30 días** (eso fue una suposición equivocada de una sesión previa) — sigue creciendo hasta
     ~50-60. **Ventana en 70 días** para captar la maduración completa. Costo bajo: ~40 posts ×
     (1 insights + 1 HEAD idempotente) por corrida. **OJO:** en runs por
     SCHEDULE `inputs.days` viene vacío → cae al fallback del shell (`${DAYS_INPUT:-50}`), NO al
     `default` del `workflow_dispatch` → hay que tocar **los dos**. Backfill puntual de un hueco:
     Actions → "Meta FB sync" → Run workflow → days=90/200. **Diagnóstico de "mes bajo":** mirar
     `updated_at` de los posts del mes; si están frozen a los ~3 días de `fecha_post`, es la
     ventana (no el contenido).
- **Sentimiento POR POST en /redes (sep-2026):** fuente = `social_posts` (positivo/neutro/negativo % +
  `resumen_sentimiento`; "Error…"/"Sin comentarios…" = sin resumen), cron `ig-sentiment-analysis`. Top posts propios
  (vienen de `meta_posts`) se cruzan por **shortcode** (`postKey`, /p/ = /reel/) en `lib/post-sentiment-server.ts`
  (`attachIgSentiment`, solo en `app/redes/page.tsx`; sin Stories). Competencia ya trae las columnas. UI compartida
  `components/social/post-sentiment.tsx` (barra + resumen 2 líneas, click expande). FB propio: sin análisis en
  `social_posts` → no se muestra. Match YTD 27-sep: 97/106 posts IG propios (9 no están en `social_posts`), 82 con dato.
- **ER de la competencia (23-nov-2026, #1101):** el `engagement` que guarda el scraper usa los contadores del día del scrape y NO se actualiza (subestimaba 20–700%) y los posts con followers=0 quedaban afuera → `enrichEngagement` lo recalcula SIEMPRE (likes+coment. actuales ÷ seguidores: foto ≤ fecha → los del scrape → primera foto; likes −1 = 0). Tendencia mensual con ≥3 posts por marca y mes (Philco nov-26 = 5 posts, 2 virales). `social_followers` IG diario recién desde fin de sep-26 (may = cifras redondas). ER por seguidor (~0,03–0,06%) NO es comparable con el ER propio de Drean (interacciones ÷ alcance, ~2–3%). Sentimiento NO comparable entre marcas: Drean = todos los comentarios por la API, competencia = muestra de Apify.
- **Comentarios guardados + sentimiento propio por la API (29-oct-2026, pedido del user):** may–jul 2026 tenían posts de Drean
  con resumen pero sin % (n8n pisaba el % con vacío; el texto de los comentarios nunca se guardó). Tabla **`social_post_comments`**
  (migración 0145, APLICADA; clave = id de Meta o `apify:<shortcode>:<hash>`) que llenan: el scraper `part=ig` (Apify, todas las
  marcas) y el cron **`/api/cron/ig-comentarios`** + `ig-comentarios.yml` (martes; manual `desde=2026-01-01`): comentarios de
  @dreanargentina por Graph (gratis, token de la Página) → % con el mismo prompt del scraper (gpt-4o-mini) y resumen en null
  (lo regenera `ig-sentiment-analysis`). `social_competitor` (planilla vieja de Google, feb–may) NO sirve: da 0% negativo en
  posts cuyo resumen dice «completamente negativos» (se probó y se revirtió).
- **Redes FB vs IG (histórico):** por post rinden parecido; IG usa `reach` (vivo), FB usa Media
  Views. Los gráficos de "total" engañan por volumen de posts (IG suma Stories que FB no expone).
- **CB — sugerencias de tiendas:** `reporte_existencia` (proyecto CB) alimenta `vw_cb_suggestions`.
  El sync del Apps Script hace **clean-replace** (borra e inserta) para que cada "Reporte U3"
  reemplace al anterior (no acumular fantasmas). Baseline = últimas 3 semanas de
  `cuadro_basico_semanal`. "Tiendas relevadas" del card global respeta el filtro (usa
  `totals.tiendas`, no el histórico).
- **CB / Floor Share (`/cuadros-basicos`, `/floor-share`) — PERF: MIRROR al principal (cron).**
  `getCbRows`/`getFloorShareRows` leen el **proyecto CB, que es lento POR QUERY** (throughput, no
  round-trips: paginar en paralelo NO alcanzó, 23s→21s). Floor Share tenía **~135k filas** → CB 5.9s,
  FS 21s EN CADA visita. Fix (patrón definitivo): el cron **`cb-mirror`** (1x/día, `workflow_dispatch`)
  copia `cuadro_basico_semanal` + `floor_share` (últimas 30 sem) + tienda→cliente a tablas **mirror
  del proyecto PRINCIPAL** (`cb_semanal_mirror`, `floor_share_mirror`, `cb_tienda_cliente_mirror` —
  migración 0104). Los dashboards leen el mirror por REST **paralelo con PAGE=10000** (`getCbRowsFast`/
  `getFloorShareRowsFast` en `lib/cb-mirror.ts`), fallback al proyecto CB si el mirror está vacío. CB
  quedó ~2.9s. **Floor Share (135k filas) además PRECALCULA la vista default** (agregar 135k en JS
  costaba ~6s): `computeFsView` (`lib/fs-view.ts`, función pura) se corre en el cron y se guarda como
  JSON en `fs_precomputed` (migración 0105); el dash lee esa fila al instante en la vista default
  (**12s→1.1s**), y con filtros activos computa sobre el mirror. **OJO cron:** derivar las semanas de
  los propios datos (getAvailableWeeks al CB daba vacío → vista vacía); y el DELETE del clean-replace
  debe matchear filas `semana` NULL (`or=(semana.gte.0,semana.is.null)`) o se acumulan. Ambos usan el
  card sobrio `KpiObjCard` (semáforo).
- **Web (GA4) — timeouts:** las vistas derivadas de `web_landing_daily` (~113k filas/mes) hacían
  regex por fila y **timeouteaban** (statement_timeout 8s) → paneles vacíos (`safe()` lo escondía).
  Fix: **columna generada `categoria`/`sku` precomputada** (migración `0087`, corrida en SQL
  Editor) + **chunk semanal** (`splitRangeByWeek` en `lib/web-queries.ts`, no mensual). Causa raíz
  original: disco lleno en free tier → se subió a Pro + 8 GB.
- **Web (`/web`) — PERF: de 27.9s a 3.3s (medido con `⏱ real` + instrumentación por query).**
  El dash disparaba ~25 queries en paralelo y el cuello NO era una query sola sino **CONTENCIÓN**:
  el YoY traía **24 meses de datos DIARIOS** → `getWebDailyKpis` partía en **~104 queries
  semanales concurrentes** contra las vistas pesadas de `web_landing_daily`, ahogando Postgres →
  `byCategory` saltaba a **26.8s** (vs 2.9s aislada) y `latestWebDate` a 18.8s. OJO: en el sandbox
  cada query va sola y es rápida → el problema SOLO se ve en Vercel con todo junto; medir con la
  instrumentación en el header, no desde el sandbox. Fixes (mismo patrón que Seguimiento): (1)
  **YoY desde vistas MENSUALES** (`getWebMonthlyKpis`: `vw_drean_web_monthly` + `..._by_channel`,
  2 queries) en vez de 24 meses diarios → mata las ~104 concurrentes; (2) **`getLatestWebDate` a la
  tabla base** `web_landing_daily` (indexada) en vez de la vista; (3) **`byCategory` PRECALCULADA**:
  el cron `web-cat-agg` ahora llena también `web_daily_by_category` (diario×categoría, año actual+
  anterior, con pageviews+bounce — migración 0103), y `getWebByCategory` lee esa tabla al instante
  (fallback a la vista si el rango no está). Al sacar byCategory + la contención, topProducts/
  demographics/ecom cayeron solos. Techo actual = `getWebMonthlyKpis` ~2.8s (se puede precalcular si
  hace falta). NO volver a traer 24 meses de datos diarios ni pegarle a las vistas `web_landing_daily`
  para agregados históricos.
- **/web lento otra vez (23-nov-2026, #1102–#1104):** EXPLAIN ANALYZE en prod: `vw_drean_web_monthly` 6,2 s (seq scan de web_traffic + sort a disco) y `top_products_in_range` 5,8 s por semana (×5 en paralelo). Precalculados por `web-cat-agg` (ahora maxDuration 300, en SERIE: en paralelo daba statement timeout) en `web_monthly_kpis` y `web_top_products_monthly` (0151/0152, aplicadas con el conector admin); lectores en `lib/web-queries.ts` caen a vista/RPC si falta. Top productos solo mes en curso + 2 anteriores (rango de meses completos); `web_top_products_monthly` ya existía (creada a mano 16-nov, 500/mes) y se le sumó `conversiones`.
- **DataForSEO sin saldo (oct-2026):** `seo-sync` falló 6 veces (1→7-oct; timeouts y re-disparos de la rutina "System health check")
  y cada re-disparo volvía a comprar las mismas keywords desde offset 0 → saldo en 0 (verificado en el log del run 37620554162:
  "Payment Required"). Fix: `seo-sync` REANUDA (si el mes ya tiene foto, completa esa fecha y saltea keywords con filas; `?force=1`
  re-consulta todo). La rutina NO debe re-disparar `seo-sync`/`trends-sync` (pagos) — el user tiene que editar su prompt (creada por
  http_api, un agente no la puede tocar). Gasto por proyecto: Drean y BIP usan DataForSEO; ver panel de la cuenta / `GET /v3/appendix/user_data`. **Reparto 1-sep→13-oct (US$34,57, gráfico "Expenses summary" del panel cruzado con las corridas de GitHub de los
  dos repos, montos leídos a ojo):** Drean seguro ~US$10,5 (seo-sync 1-sep ~6,8 + reintentos 1/3/4/7-oct + trends lunes); días
  con gasto y SIN corrida de Drean = BIP ~US$14,5 (16-17, 24-25, 30-sep, 2-oct; BIP también gasta al guardar la competencia de un
  tenant — `after()` en `api/profile/competencia` — y en `/api/mercado/sugerencias`, sin workflow); mezclados ~US$9,7 (21-sep,
  28-sep, 5-oct). Los "DataForSEO Labs" son solo de BIP (Drean no usa Labs). **Frecuencias ajustadas 13-oct-2026 (pedido del user: "no comprar lo mismo"):** Drean `trends-sync` semanal→MENSUAL
  día 5 (volumen de Google Ads es mensual) y `fbfol` domingo→MENSUAL día 1; `seo-sync` sigue mensual (con reanudación). BIP
  (bip-platform#257): SEO por plan (Accelerate 13 días, resto 27), fuentes pagas sin reintento <20 h tras una falla, un solo
  intento por tenant en sync-seo y social/web, y el agente del CRM no reintenta fuentes pagas. n8n apagado (13-oct).
- **SEO · Interés por provincia (10-nov-2026, OK del user):** ya no es carga manual: `trends-sync?only=region` (Google Trends explore live, 1 pedido por búsqueda con `item_types: google_trends_map`, 6 en paralelo; ~32 pedidos ≈ US$0,35) escribe `search_region` (provincias sin acentos, CABA = «Capital Federal», como la carga del 8-ago); MENSUAL (pedido del user 10-nov; cron `40 6 5 * *` del mismo `trends-sync.yml`, ~US$4/año). Si alguna búsqueda falla no borra lo anterior de esa. `seo-sync.yml` pasó a 180 min de límite (el 5-nov se cortó a los 60 con 300/489).
- **Mercado nov-26 ESTIMADO en código, no en la base (20-nov-2026, pedido del user):** `lib/mat-estimado.ts` (`estimarMat`, test `scripts/mat-estimado.test.ts`): MAT(m) = MAT(m−1) + (prom. mensual de los 3 meses previos − mensual m−12) ÷ 12 (sin mensuales, p.ej. Philco Mid Lavado: tendencia del MAT, mín. 0); solo completa campos vacíos (el dato real de GfK manda). Lo usan /salud-marca (todas las marcas), el consolidado y el copiloto vía `getSerieMatEstimada`. Se BORRARON de `mercado_share` las 11 filas nov-26 cargadas a mano en junio (proyección vieja: Lavado DREAN VS High 15,38/Mid 41,52/US Total 28,1; Cocción DREAN High 7,51/7,59 y Mid 19,66/16,74; PHILCO/SAMSUNG/ELECTROLUX parciales). Estimado nov-26 DREAN (VS High/Mid/Low · US Total · VS Total): Lav 15,1/42,0/28,1 · 26,0 · 26,0; Refri 3,1/9,1/37,4 · 20,1 · 17,5; Cocc 7,9/21,4/0,0 · 10,9 · 14,5.
- **Índice de posición SEO = SOLO la última foto (20-nov-2026):** `seo-index-snapshot` leía TODA `seo_rankings` (todas las fechas) y mezclaba fotos → sep y nov estaban mal (sep Drean Cocc 29,4 → real 71,5). Ahora filtra `fecha = última`. Sep recalculado en `seo_index_history`; **nov BORRADO**: la foto `seo_rankings` 2026-11-05 está rota (solo 197/480 keywords con alguna marca en posición 1 vs ~410 en ago/sep; posición media 22 vs 12) → probable pérdida de orgánicos en el parseo del 5/10-nov (`goto?url=`/breadcrumb). Octubre no existe (corridas cortadas sin saldo). Sin verificar la causa de nov: requiere 1 consulta paga a DataForSEO.
- **SEO histórico (25-nov-2026):** `/api/cron/seo-historico` + `seo-historico.yml` (manual, `modo=probe|fill`) completa un mes de `seo_rankings` con `historical_serps` de DataForSEO Labs (US$0,00012 por foto). Probe real (5 keywords, US$0,0012): Labs solo tiene fotos de **jul-26 y nov-26** (16–25 nov) para AR → **octubre NO se puede recuperar** (queda 196/486). Confirma que la foto propia del 5-nov está mal: «lavarropas automatico» Drean #30 propia vs #7 en Labs (16-nov) y #2 en sep.
- **Fotos SEO descartadas (25-nov-2026, pedido del user: «que la data sea consistente»):** oct-26 (parcial 196/486, 1.920 filas) y nov-26 (5-nov, 3.630 filas) se MOVIERON a `seo_rankings_descartadas` (migración 0155, con `motivo`; backup completo, se puede volver) → hoy la última foto válida de `seo_rankings` = **1-sep-2026** y todos los lectores (matriz, índice, señales, evolución por keyword) quedan consistentes. Causa nov [verificado con 3 SERP live, US$0,06]: desde nov Google pasa los orgánicos por `google.com/goto` y limita su resolución (DataForSEO, update 2-nov; `resolve_goto_urls` desde 16-nov; Standard los resuelve todos); la SERP devuelta trae otro ranking (todas las marcas caen: Frávega top-3 251→47) → NO es un bug de nuestro parseo. Cuál ranking ve el usuario real: sin verificar (la propiedad SC `www.drean.com.ar` casi no tiene datos; falta acceso a `sc-domain:drean.com.ar`). Ojo: SERP live depth 100 cuesta US$0,02 por keyword (no 0,002).
- **Noviembre re-medido OK (25-nov-2026):** `seo-sync` con `resolve_poisoned_results: true` (run 45606254622, 11:38→13:13 UTC, sin errores ni falta de saldo) → foto `2026-11-25` = 4.379 filas, 480/489 keywords, 408 con posición 1 (sep: 4.269 / 486 / 413). Drean top-3 155 (sep 157), posición media 7,4 (sep 8,1); lavarropas #2, lavarropas automático #3, secarropas #2. Cambios entre retailers: Frávega top-3 251→113, Casa del Audio 69→125, Cetrogar 8→30, Rodo aparece en 378 keywords (sep 41) — no verificado si es cambio real de Google o de parseo de dominios. Índice de posición nov (`seo_index_history`, menos es mejor): lavarropas 4,65 (sep 4,13) · heladeras 29,16 (26,59) · cocinas 70,71 (71,45).
- **Demanda / Share of Search corre el DÍA 20 (30-nov-2026):** la corrida del día 5 traía solo hasta el mes anterior al anterior (5-nov → último mes sep-26, verificado en `search_volume`: max(mes) de la carga del 5-nov = 2026-09) → el gráfico quedaba 2 meses atrás. `trends-sync.yml` (volumen + trends + provincias) pasó al día 20, mismo costo. Que octubre esté publicado el 20: sin verificar hasta la primera corrida.
- **Token de Google SIEMPRE con `cache: "no-store"` (10-nov-2026):** google-ads-sync fallaba con 401 casi todos los días desde el 1-nov: el token que entregaba el pedido a `oauth2.googleapis.com/token` era inválido incluso para GA4 (tokeninfo 400), aunque `auth: OK`. Con `cache: "no-store"` en ese fetch volvió a cargar al primer intento (882 filas). Causa probable [sin verificar en el código de Next]: la caché de fetch devolvía una respuesta vieja con un token vencido. Todo `fetch` de token (Google u otro) lleva `cache: "no-store"`. NO era el refresh token: no regenerarlo por un 401 así.
- **Modelo:** el proyecto usa OpenAI (no Anthropic) para las features de IA existentes.
- **Graph API de Meta = v27 (21-dic-2026):** una sola constante `META_GRAPH` en `src/lib/meta-version.ts` (antes v22 escrito en 8 archivos). Changelog v23–v27 revisado: sin cambios por versión en lo que usa Drean; cambiar la versión no obliga a reconectar.
- **Modelo de OpenAI = `gpt-6-luna` (21-dic-2026):** gpt-4o/4o-mini/4.1/4.1-mini se apagan el 14-ene-2027. Todo pasa por `src/lib/openai-modelo.ts` (`MODELO_IA`, `modeloIA(env)` ignora envs con modelos retirados, `sinRazonar`: sin razonamiento + temperature; usar `max_completion_tokens`, NUNCA `max_tokens`). Excepción: lectura de PDF/imagen de Mkt Canal sigue en gpt-4o hasta probarla (PENDIENTES D26).
- **LLMO (Visibilidad en IA) — modelo dado de baja:** `gpt-4o-search-preview` murió el 23-jul-2026 (404 en todas las llamadas → sep-2026 en 0). `llmo-sync` ahora usa la **Responses API** (`/v1/responses`) con la tool `web_search` forzada (`tool_choice`) y ubicación AR; modelo env **`OPENAI_LLMO_MODEL`** (default `gpt-4.1-mini`). Parseo en `lib/llmo-fuentes.ts` (`textoRespuesta`/`extraerCitas`, compat con el formato chat). Con 0 respuestas no escribe `seo_llmo` y devuelve `error` con el primer mensaje de OpenAI.
- **Monitoreo (Routine "System health check") — auto-fix POR GITHUB, no por Vercel/Supabase:**
  la tarea programada corre en un entorno cuya **política de red bloquea el egress a
  `dashboard-mkt-seven.vercel.app` (403 en el proxy/CONNECT)** y es poco confiable hacia Supabase;
  agregar el host al allowlist del environment **no surtió efecto** (probable policy server-managed
  de la org que lo pisa). **GitHub SÍ es alcanzable siempre** (proxy aparte). Por eso el Routine
  trabaja **solo por GitHub**: (A) `gh run list` por cada workflow de sync → re-disparar los
  fallados (`gh run rerun --failed` / `gh workflow run`); (B) leer el **Issue abierto del
  watchdog** ("🔴 Watchdog: procesos de datos con desvío") que `watchdog.yml` (cada 6h) arma con
  la frescura calculada server-side vía `/api/cron/health`. Auto-fix = re-disparar workflows o
  abrir+mergear PR (`claude/fix-monitoreo-*`, scope chico); Apps Script/manual (DV360, Planning,
  CB, Floor, GFK) no se pueden tocar desde ahí → anotar en `docs/monitoreo-fix-log.md` como
  pendiente humano. **No** hacer `curl` a Vercel ni Supabase desde el entorno programado.
  El `/api/cron/health` está gated por `CRON_SECRET` (solo si esa env var existe en prod);
  el valor vive en Vercel (proyecto Dashboard-Mkt) + GitHub Actions secrets + el entorno
  programado, y deben coincidir. Config del environment: claude.ai/code → environment del Routine.
  **9-nov-2026:** la tarea que corre es **«System health check»** (trig_01Xq2…, la ÚNICA con el repo adjunto; diaria 9:00 ART) con el texto
  nuevo «seguí docs/monitoreo-agente.md» (lo pegó el user). «Monitoreo Drean · corrige el watchdog» (trig_018q…, creada por un agente el
  5-nov) quedó PAUSADA: se creó sin repo y no puede trabajar. Un agente no puede editar tareas creadas por http_api: las cambia el user.

- **Monitoreo que CORRIGE solo (5-nov-2026, pedido del user: «la alerta la debe detectar, analizar la causa y corregir el agente, no que me entere yo»):** `watchdog.yml` (cada 6 h) → `.github/scripts/watchdog.sh`: revisa TODOS los workflows programados + frescura (`/api/cron/health` ahora cuenta «atrasado» = cadencia + ≤48 h; antes solo «crítico» = 3× → el SEO mensual estuvo un mes viejo sin alerta), lee el log del paso que falló y clasifica la causa (timeout/temporal/saldo/credencial/desconocido). Corrige solo lo seguro: reintenta syncs gratuitos (≤3), relanza `seo-sync` (reanuda) y un sync que corrió OK sin traer datos (1/20 h); los pagos que recompran NO se relanzan solos. Lo demás va a «Necesita corrección» del Issue del watchdog (etiqueta `watchdog-agente`) y lo resuelve el agente programado siguiendo **`docs/monitoreo-agente.md`** (instrucciones versionadas: editar ese archivo para cambiar su comportamiento). Causa del caso: seo-sync del 1-nov cortó por tiempo (exit 28) y además DataForSEO devolvía los orgánicos como redirección de Google (`google.com/goto?url=`, sitio real en `breadcrumb`) → 0 posiciones; arreglado (bloques de 20, dominio desde breadcrumb). **10-nov (#1030, pedido del user: «ni falsas alarmas ni cosas sin arreglar»):** lo que el watchdog NO relanzó en la vuelta (run cancelado, pago) va a «Necesita corrección», nunca a «relanzado»; un 401/403 con `auth: OK` se informa como acceso de la cuenta (NO regenerar el token).
- **Incidente de seguridad de Railway (21–23-oct-2026), revisión solo lectura 23-oct:** en Railway (cuenta bip-explore) NO hay claves de Drean;
  están Nango de BIP (`ravishing-flow`) y Evolution/WhatsApp (`reasonable-perception`, el user SÍ lo va a usar: no borrar). Postgres/Redis sin
  TCP proxy público; logs sin accesos raros (solo 16 pedidos sin credencial rechazados por Nango el 20-oct 21:28 UTC); Evolution: 1 instancia, 0
  mensajes. Vercel Drean (token de 1 día cargado en Network secrets para `api.vercel.com`): 100 deploys 19→23-oct todos por git del repo o
  redeploys del user; las 29 env las editó Daniel (últimas = TikTok/Nango 21-oct); no hay `EVO_*` en Vercel. Rotar claves = decisión del user (no hecho). **13-nov:** llegó el informe final de Railway (hasta 1,85% de workspaces con variables descifradas; compensación solo por gasto en claves de IA, plazo 18-nov). Verificado por la API: la cuenta NO tiene claves de IA → no hay reclamo. Riesgo si se filtraron: `NANGO_DASHBOARD_PASSWORD` (panel público de Nango) y `AUTHENTICATION_API_KEY` de Evolution (nada la usa: Drean sin `EVO_*`, crm-whatsapp usa la API oficial de Meta). Se ofreció rotarlas; el user decidió dejarlo así.
- **Auditoría de seguridad (23-oct-2026; informes fuera del repo porque es PÚBLICO):** el registro de Supabase Auth de Drean estaba
  ABIERTO; **el user lo cerró el 26-oct-2026** (verificado: `disable_signup:true`). Mitigación en código: `usuarioHabilitado` (`lib/auth/safe-next.ts`)
  en el middleware → solo emails confirmados `@mabe.com.ar` o cuentas creadas antes de `CORTE_ALTAS` (23-oct 20:00 UTC); el resto = 403 en
  `/api` y `/login?error=acceso`. Las 8 cuentas existentes son del equipo (la única no `@mabe.com.ar`, una Gmail del 19-ago, la confirmó el
  user el 23-oct; entra por ser previa al corte). Crons fail-closed (`if (!secret || …)`). **26-oct: 23 tablas SIN RLS aceptaban escritura anónima (metas, Mapa, facturación, mirrors CB) → migración `0132` (RLS + policy solo SELECT; la corrió el user en el SQL Editor porque la confirmación del conector admin no llega a la sesión cloud). Verificado: insert anónimo → 42501, lecturas iguales, `trade-agg` escribe OK.** **26-oct: lectura anónima CERRADA (0133, la corrió el user): `anon` sin privilegios en las 111 tablas/vistas (verificado: clave pública → 401 en todo; watchdog y crons OK). Sin sesión se lee con `comoSistema()` (`lib/supabase-server.ts`, AsyncLocalStorage → service role) SOLO en rutas ya autenticadas: 5 crons (alertas, health, inflacion-indec, reporte-ejecutivo, tableros-envio) y `/compartido`; el iframe de Mkt Canal lee por `GET /api/mkt-canal?tabla=acciones|aacc`. Ruta nueva sin sesión que lea con `getServerSupabase` = envolverla en `comoSistema` DESPUÉS de autenticar.** **26-oct (cont.):** D-09 envíos (alertas, reporte, tableros) SOLO a `mabe.com.ar` + `SHARE_ALLOWED_DOMAINS` (`dominiosEnvio`, también filtra lo ya guardado al enviar); D-14 `summarize-sentiment` pasó a POST con params validados; D-13 anotaciones y verificadas van al prompt como datos no confiables; #920 = permisos de workflows, `db-inspect` en transacción de solo lectura, headers de seguridad + CSP Report-Only. **`dashboard_access` (0065) NUNCA se corrió → hoy no hay restricción por tablero (todos ven todo).** **D-10 (26-oct, rama `claude/seguridad-drean-ai-quota`): cuota DIARIA persistida de IA paga** = `lib/ai-quota.ts` (`aiQuotaGate(feature)` en las 16 rutas que llaman a OpenAI/fal, justo antes del gasto; topes `AI_DAILY` por usuario) + migración **`0135_ai_usage.sql`** (tabla `ai_usage` + RPC `ai_usage_take`, solo service_role); sin 0135 cae al freno en memoria (verificado: hoy la RPC da 404 PGRST202). Ruta nueva que gaste en IA = sumarle `aiQuotaGate`. Abiertos: roles para escribir/gastar (decisión del user), correr 0135, Next 14.2.10, rotar token de Meta.
- **Alerta de seguridad del proyecto CB (`dashboard-cb-fs`, 4-nov-2026):** el security advisor marcaba RLS apagado en 7 tablas
  (contactos, cuadro_basico_semanal, floor_share, reporte_existencia, cb_homologos, cb_cadena_alias, sync_status), 3 vistas SECURITY
  DEFINER (vw_cb_suggestions, vw_cb_suggestions_detail, vw_cb_baseline_medidas) y `set_updated_at` con search_path mutable; además
  `anon`/`authenticated` tenían SELECT en TODO public (contactos incluidos) [verificado con `has_table_privilege`]. Quién usa el
  proyecto: el tablero solo por `getCbSupabase()` (`CB_SUPABASE_SERVICE_ROLE_KEY`) y el Apps Script con la service role del CB → no
  dependen de anon. Arreglo = **`supabase/cb/0001_cb_seguridad.sql`** (RLS sin políticas, `security_invoker = true`, revoke total a
  anon/authenticated + default privileges, `search_path = public`). **CORRIDO por el user el 4-nov; verificado: advisor sin
  ERROR ni WARN (solo 7 INFO «RLS sin políticas», esperado), anon/authenticated sin SELECT, las 3 vistas con security_invoker.** Lo corrió en el SQL Editor porque el conector
  «Supabase Drean admin» apunta al PRINCIPAL (vtcrhyyirqexczycuwhe) y «Supabase Drean CB» es de solo lectura; no hay conector admin
  del CB. El usuario del conector CB (`supabase_read_only_user`) tiene BYPASSRLS → sigue leyendo después del cambio.
- **Usuarios por persona y grupo (26-oct-2026, etapa 1, rama `claude/usuarios-grupos`):** tabla **`usuarios`** (migración **`0136_usuarios.sql`**, CORRIDA 26-oct; el admin es la cuenta del tablero del user (`@mabe.com.ar`), NO su Gmail de Vercel/GitHub, que no tiene cuenta en el tablero; no versionar emails: el repo es público) + `usuarios_auditoria`. Grupos → tableros en `lib/usuarios-core.ts` (`GRUPO_RUTAS`: marketing = todo, trade = /cuadros-basicos + /floor-share, ventas = /cb-ventas; admin = todo; sin grupo = nada). Restringidos: solo sus tableros + las APIs de `API_PERMITIDAS_RESTRINGIDOS` (chat, insights, anotaciones, recomendaciones, metas); el resto de /api = 403 en el middleware. Lectura única `getAllowedPaths()`/`getMiPerfil()` (`lib/usuarios-server.ts`) reemplazó TODAS las consultas a `dashboard_access` (0065 queda superada). **Legacy:** si la tabla no existe (PGRST205/42P01/404) se mantiene la regla vieja `usuarioHabilitado` + ve todo; cualquier otro error = sin acceso (fail closed). Admin en `/usuarios` (link al pie del menú, solo `es_admin`; sin 0136 solo `ADMIN_LEGACY_EMAIL`): alta/edición, invitar/resetear clave (link propio `token_hash` → `/login/nueva-clave`, mail por Resend), desactivar (= ban en Auth), importar CSV `email;nombre;rol;vendedor` (sin invitar). `ultimo_acceso` lo escriben login y cambio de clave. Test `npx tsx scripts/usuarios.test.ts`. Ruta nueva sin tabla de permisos = sumarla a `GRUPO_RUTAS` o a la lista de APIs.
- **Permisos de EDICIÓN por área (26-oct-2026, D-08, migración `0137_usuarios_edicion.sql` CORRIDA 26-oct; Edita Marketing marcado a la persona que pidió el user):** 3 niveles —
  **Admin** edita todo · **Edita Marketing** (`edita_marketing`) edita todo salvo CB / Floor Share / CB Ventas · **Edita CB, Floor Share y CB
  Ventas** (`es_editor`) solo esos; el resto SOLO VE (lee, usa el copiloto, da 👍/👎). `puedeEditar(perfil, area)` + `areaDeDash(dash)`
  (`usuarios-core.ts`, puro) y **`exigirEdicion(area)`** (`usuarios-server.ts`: null o 403 «No tenés permiso para editar esto. Pedíselo al
  administrador.»). **Toda ruta nueva que escribe o gasta = `const sinPermiso = await exigirEdicion(area); if (sinPermiso) return sinPermiso;`
  después de su auth.** Área por tablero en insights/anotaciones/recomendaciones (`areaDeDash`) y por plan en metas (Cuadros Básicos / Floor
  Share = trade). Presupuesto y plan anual suman esto ADEMÁS de `bgt_editores`. Abiertas a propósito: chat, chat/feedback, copiloto,
  summarize-sentiment, tableros/ai (no guarda; tiene cuota de IA), reframe-video/status (solo consulta el estado en fal), usuarios (admin propio).
  Legacy (sin 0136) = edita todo como antes; sin 0137 = `edita_marketing` false (selects con fallback `selectUsuarios`, avisa 1 vez en el log).
- **CB Ventas dentro de Drean (`/cb-ventas`, 26-oct-2026, EN PRODUCCIÓN: 0139 corrida, 45 cuentas creadas, Office Script re-apuntado, comparado contra la app vieja = idéntico; reemplaza `/ventas` de cuadros-basicos):** **Excel "FC + BO 2026 - Hanna": sus consultas Power Query leían el Excel fuente por ruta local `D:\OneDrive…` (se desconectaba); el 26-oct el user las pasó a `Web.Contents("https://mabe.sharepoint.com/…/FC + BO + stock - Hanna.xlsx")` y el script corrió OK.** Comparar contra la vieja: workflow «CB Ventas · migración» `ruta=comparar` (salida anonimizada). migración **`0139_cb_ventas.sql`** (`vt_clientes`, `vt_cb_catalogo` con `homologos text[]` POR RENGLÓN — NO tabla global: en el CSV real el mismo modelo tiene homólogos distintos según el renglón y una lista global cambiaría los números —, `vt_ventas`, `vt_ingestas`, `vt_auditoria`, RPC `vt_reemplazar_ventas` = reemplazo total atómico; RLS sin policies, todo por service role tras validar). Cálculo = COPIA LITERAL de la app vieja (`lib/cb-ventas/metrics.ts`, `match.ts`, `types.ts`; UI `components/cb-ventas/{dashboard,analisis}.tsx` = Dashboard/AnalisisCB sin el login propio); `lib/cb-ventas/core.ts` = CSV (Clasificación y `-hom.csv`), expansión tipología→clientes, ingesta y alcance. **Alcance server-side** (`aplicarAlcance` en `getCbVentasDatos`): `usuarios.vendedor` → solo sus clientes; `gerencia` → su gerencia; admin/marketing → todo. Pestañas: Tablero · Análisis · (editores trade) Clientes · Cuadro básico y homólogos (`/api/cb-ventas/editar`, `exigirEdicion("trade")`, auditado; **27-oct: SIN subida de CSV** (pedido del dueño), se edita todo en pantalla: selector tipología o cliente agrupado por tipología (TOP 10 e HIPERMERCADOS son 100% por cliente), por categoría, ⇄ Infaltable/Estratégico, chips de homólogos, clientes inline). Office Script → `POST /api/cb-ventas/ingesta` + `GET /api/cb-ventas/pares`, header `x-refresh-secret` = **`CB_VENTAS_INGESTA_SECRET`** (fail closed, sin query string; bypass EXACTO en el middleware) — pasos en `docs/cb-ventas-office-script.md`. Siembra: `/api/cron/cb-ventas-migrar` (Drive con `GOOGLE_SERVICE_ACCOUNT_JSON` + `DRIVE_CB_FOLDER_ID` de la app vieja, `?dry=1`); cuentas: `/api/cron/cb-ventas-cuentas` (misma clave: blob de claves cambiadas `CBV_OLD_BLOB_TOKEN` → hash del csv → `CBV_INITIAL_PASSWORD`; bcrypt va como `password_hash`), ambas por `cb-ventas-migrar.yml` (manual, dry primero). Copiloto: `get_cb_ventas` (mismo alcance). Test `npx tsx scripts/cb-ventas.test.ts` (si está el repo viejo al lado compara contra SUS funciones). "Copiar mes anterior" no existe: la app vieja no tenía meses. **Vigencia (27-oct, migración `0140_cb_ventas_vigencia.sql`, rama `claude/cb-ventas-catalogo`):** `vt_cb_catalogo.vigente_desde` (default 2026-01-01) / `vigente_hasta` (null = vigente). Editar NUNCA cambia meses pasados: un renglón que ya valió se CIERRA al fin del mes anterior y la versión nueva nace el 1º del mes (`planEdicion`, `lib/cb-ventas/vigencia.ts`); uno nacido este mes se edita en el lugar. El mes M de la evolución usa lo que valía en M; KPIs/tablas = lo vigente hoy (o el último mes del filtro). `leerCuadroBasico()` = vigente hoy (cron comparar, copiloto filtra hoy); `{todos:true}` = historia (tablero, ingesta, pares). Sin 0140: lectura sin fechas (= antes) y las ediciones del catálogo se BLOQUEAN (409) para no reescribir la historia. `vt_clientes` sin vigencia (cartera actual; cambiar tipología o sacar un cliente sí recalcula su pasado, la UI avisa). `cb-ventas-migrar` da 409 si el catálogo ya se editó desde el tablero (`?forzar=1`). Cards = `KpiObjCard` (mismo de Trade/FS). Test `npx tsx scripts/cb-ventas-vigencia.test.ts`. **Evolución mensual = ventana de la TIPOLOGÍA (13-nov-2026, el user: «el dato del mes cerrado se considera con ese mes y dos o tres meses según la tipología»):** el gráfico usaba 2 meses para todos (como la app vieja) y no coincidía con las cards (oct-26 gráfico 68% vs card 70%; los 17 SKUs de diferencia eran compras de Small Retailers de agosto). Ahora el punto M usa M-2..M para Small Retailers y M-1..M para el resto → oct = 70/73/64 = cards (verificado con data real). Ya no se compara la evolución contra la app vieja. **Filtro de mes (13-nov, mismo pedido):** al elegir un mes, las cards usan la misma ventana terminando en el último mes elegido (`ventanaFiltro`, `VentanaCtx.meses`; antes contaban solo el mes exacto: sep 38% vs gráfico 66%). Verificado con data real: ago/sep/oct card = gráfico (68/66/70).
- **CB Sell In · automatizar la carga diaria (1-dic-2026, pedido del user: 9:00 sin tocar el Excel):** auditoría y opciones en `docs/cb-ventas-automatizacion.md`. Verificado en docs de Microsoft: `fetch` falla si el Office Script corre desde Power Automate, la programación de scripts está deshabilitada y la acción HTTP es Premium → hace falta licencia Power Automate Premium (opción A) o una app de Entra con `Sites.Selected` aprobada por IT de Mabe (opción B). Ya hecho: la ingesta no reemplaza con cargas vacías/parciales (<70%), es idempotente (hash) y guarda `datosHasta`; /cb-ventas avisa «Atrasada»; proceso `cb_ventas` en el monitoreo. Última carga real: 2-nov. **1-dic: macro al abrir** (`docs/cb-ventas-macro/SyncVentas.bas` + README: port VBA del Office Script, `.xlsm`, Workbook_Open → RefreshAll → pares → ingesta; el .bas va en Windows-1252/CRLF para que el editor de VBA lea los acentos). Sin probar en Excel real.
- **CB Sell In · turnado del BO (1-dic-2026, pedido del user: solo MOSTRAR, sin cambiar los %):** columnas `turno_status/turno_fecha/turno_gestion` en `vt_ventas` (migración 0156 APLICADA) ← campos `turnoStatus/turnoFecha/turnoGestion` de las filas BO del Office Script (columnas del Excel «status turno», «fecha turno» = número de serie de Excel, «Gestion Turnos»). UI: «Detalle turnado de BO» debajo de «Detalle facturación por fecha» en la tabla de SKUs. `normalizeFecha` acepta números de serie de Excel (5 dígitos). Mismo día: la tabla de SKUs y el detalle por fecha pasaron a usar la ventana por tipología (`enVentana`), igual que las cards (#1134, #1135); una fecha «0000-00-00» rompía toda la carga (#1133). **Script del Excel actualizado por el user el 1-dic** (versión completa con `turnoStatus/turnoFecha/turnoGestion` en `COLUMN_MAPPING.bo` + `OPTIONAL_FIELDS`; el editor de Office Scripts NO acepta `[...map.values()]` → usar `Array.from(...)`). Verificado 1-dic 09:57: 382 BO, 152 con fecha de turno, 213 con estado, último turno 4-ene-2027. **Auditoría de consistencia de /cb-ventas (1-dic, pedido del user):** TODO % sale de `calcularPorcentajes` + `enVentana` (cards, barras, tablas por vendedor/cliente/gerencia/tipología, Análisis, tabla de SKUs, detalle por cliente y facturas por fecha); el punto «Dic» de la evolución = mes en curso (48 FC con período fiscal dic) y coincide con la card al filtrar diciembre. **Pestaña «Claves» de /cb-ventas (2-dic-2026, pedido del user: lo que tenía la app vieja arriba del tablero), solo admin:** lista de personas de ventas (grupo ventas o con vendedor/gerencia), «Mostrar» la clave inicial (`CBV_INITIAL_PASSWORD`), «Volver a la inicial» (`/api/usuarios` accion `clave_inicial` = `auth.admin.updateUserById`) y «Mandar link por mail» (accion `resetear`); todo auditado en `usuarios_auditoria`. Las claves propias NO se pueden ver (cifradas). **«Último uso» = el más reciente entre el último login y `usuarios.ultimo_acceso`, que ahora `getMiPerfil` actualiza al usar el tablero (máx. 1 escritura/hora; antes solo el login → Marcelo Pombo figuraba 20-nov aunque usó el tablero el 1/2-dic con la sesión abierta). Backfill 2-dic desde `auth.sessions`.** Columna «Última gestión de clave» (de `usuarios_auditoria`). 2-dic: de 45 cuentas de ventas solo 3 entraron alguna vez [verificado en auth.users + auth.sessions]; el user dice que otros vendedores la usan → sin verificar por dónde. `components/cb-ventas/claves.tsx`. **Copiloto oculto en `/cb-ventas?tab=catalogo|clientes|claves`** (tapaba «Sacar»/«+ homólogo», #1137; `GlobalDataChat` usa `useSearchParams` → va envuelto en `<Suspense>` en el layout).
- **Apagado de los tableros viejos (13-nov-2026, hecho por el user):** app vieja `cuadros-basicos` y `dashboard-bgt` PAUSADAS en Vercel (verificado: las dos URLs dan 503) y el Apps Script «Sync Drive Tablero CB» ya no tenía activadores (dicho por el user 13-nov; consistente con `sync_status` del proyecto CB, último sync 22-oct). El proyecto Supabase `dashboard-cb-fs` NO se puede pausar (organización en plan pago: «Projects on a paid plan will always be running») y sus backups no se descargan (solo «Restore»): se BORRA en unos días si nadie reclama; todo lo que tenía ya está en `tr_*` y `vt_cb_catalogo` (Análisis Tiendas pasó a leer `vt_cb_catalogo`, #1037, mismas 895 combinaciones). Repos `Cuadros-basicos` y `Dashboard-BGT` pasados a PRIVADOS por el user el 13-nov (verificado por API y raw = 404; eran públicos con el presupuesto y el % de facturación por cliente). /funnel no depende del data.json: lee `bgt_marketing` (1.358 filas). Después de borrar el proyecto CB: limpiar del código los fallbacks a `getCbSupabase()`, `cb-mirror` y los crons de migración.
- **Candy (marca nueva que gestiona Mabe, 30-nov-2026):** Haier Europe (contacto Yagmur) compartió como socio las Páginas de Facebook e Instagram de Candy AR y PY con el portafolio de Meta «Alladio - Negocio Drean» (ID 122350585916257, el mismo de Drean; ahí también están vinculadas las cuentas de anuncios «Mabe Argentina» y «MABE DREAN», que son de OMD). El user se asignó con todos los roles en las 4 cuentas. Pendiente del lado de Haier: el traspaso de la propiedad (hoy figuran «Pertenece a Haier Europe»). Adobe (DAM) no da acceso a externos: las fotos de producto se piden al equipo HQD (casa matriz). Candy todavía NO está en el tablero.
- **/redes · pestañas Drean y Candy (30-nov-2026, pedido del user):** renglón = «Drean» · «Plan de Mejora Drean» · «Plan Anual Drean <año>» · «Candy Argentina» · «Candy Paraguay» (`DashTabBar diagLabel`). Candy (`?tab=candy-ar|candy-py`, país por nombre de Página + usuario de IG: las dos Páginas se llaman «Candy» en Meta, PY = @candyparaguay, AR = @candy.arg; `components/social/candy-redes.tsx` + `lib/candy-redes.ts`) lee EN VIVO de Graph con `META_SYSTEM_USER_TOKEN` las Páginas cuyo nombre dice «Candy» (AR primero, PY) y su IG vinculado; NO escribe en `meta_posts` (sus lectores de Drean no filtran por cuenta). Usuario del sistema del tablero = `n8n-dashboard-drean` (portafolio Alladio); el user le asignó Candy (AR) y Candy (PY) el 30-nov-2026 (Contenido + Estadísticas) y funcionó. Sin metas, sin demografía, sin Stories. No probado contra Meta desde el sandbox (sin token).
## Assets de marketing
- **Deck «Resultado Brand Tracking 2026» (`marketing/brand-equity-2026/artifact.py`, artifact CfvgTxZyy19sQpB5ywz7a2; 9-dic-2026):** regla del user para comparar: SIEMPRE «2026 vs 2025» o «último año vs 2025» (y el general vs objetivo 34). NUNCA último año vs 2026 / muestra total ("no tiene sentido"). Desvíos con ▲▼ (nunca +/−), decimales fijos (Salud de Marca 2, indicadores 1), sin fuentes al pie.
- **PPT de indicadores de marketing (18-oct-2026, formato APROBADO por el user):** generador de referencia
  `marketing/ppt-indicadores/formato.js` (pptxgenjs, skill pptx) + `formato-preview.jpg`. Formato FIJO por slide: título
  arriba a la izquierda (32pt bold) + subtítulo gris (fuente · período · unidad) → gráfico nativo a la izquierda (barras
  reales azul `1E40AF` con su valor, meta = línea gris punteada `64748B` sin etiquetas) → **3 cards a la derecha** con los
  insights más relevantes (fondo `F1F5F9`, punto semáforo verde/ámbar/rojo o azul si es informativa, título bold + 1 línea,
  14pt) → pie "Drean · Marketing" + número. **OJO (19-oct, el user: "está roto el archivo"):** la línea de meta del combo necesita
  `dataLabelPosition: 't'` propio — si hereda `outEnd`/`inEnd` del gráfico, PowerPoint lo da por dañado (LibreOffice y validate.py lo pasan). Arial, 16:9 wide. Contenido pedido: principales indicadores + evolución de los
  planes de acción de marketing con datos REALES del dash (el preview usa números de ejemplo). Build: en un dir con
  `npm i pptxgenjs`, `NODE_PATH=<dir>/node_modules SKILL=<skill pptx> node formato.js`. Hace falta sesión con
  `SUPABASE_SERVICE_ROLE_KEY` de Drean. **19-oct-2026: el user YA cargó `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`
  (proyecto principal) en el entorno de las sesiones cloud — NO volver a pedírselo** (verificado: REST 200). Si una sesión no las
  ve, es que arrancó antes de cargarlas: abrir sesión nueva.
  **19-oct-2026: deck armado con data real** (`build.js` + snapshot `datos-2026-09.json`, 13 slides: Salud de Marca, objetivos,
  cumplimiento por KPI, inversión, alcance, impresiones, web, conversión, IG, CB, Floor Share, Share of Search). Datos = el código
  REAL del Seguimiento (`getSeguimientoKpis`/`getSeguimientoObjetivos`) corrido con tsx + shims (`server-only`, `react` cache,
  `next/headers`, `next/cache`, `@dashboard/db` → cliente service key; no commiteado). Sep-26: OMD solo cargó OOH → **19-oct cargados TikTok ($16,55M) + Mercado Ads ($25,40M) desde la planilla del user** (`pauta_performance` ids 3715–3723; productos Mickey/Casa FOA/Marcelino/Streaming → Brand) → Pauta sep $198M; siguen faltando offline (radio/TV/streaming/diarios) si los hubo. **21-oct: cargados los medios directos de sep desde `Drean_REPORTE_SEPTIEMBRE_1.xlsx` (hoja HISTORICOS, $126,98M, 11 filas,
  backup previo de las 19 filas de sep): Diarios Online (La Nación/Clarín/Infobae/iProfesional/El Cronista) $46,59M · Streaming (HBO/Seedtag/EXTE CTV+LG/
  Adsmovil CTV/PML banner) $49,69M · Medios directos (Artear/Adsmovil video/PML rich/EXTE ACE) $24,96M · Geo Mobile (Tap Tap) $5,75M. Reporte vs API sep:
  Meta $62,15M = API al peso; Google Search $9,27M + Demand Gen $9,71M = API al peso; TikTok $16,55M = cargado; DV360 impresiones/clics iguales,
  plata: API US$26.093 × fx → el dash usa el fx de ago (1512, `fx_rates` sin sep) = $39,45M vs OMD $37,71M (+4,6%; OMD implica ~1445). **21-oct (cont.): OOH abr–ago con la performance fija (7.529.150 impr · alcance 1.075.892 · frec 7; regla del user: no cambia nunca);
  mayo y agosto de medios manuales reemplazados con el reporte OMD (Excel `HISTORICOS TABLA ORIG`, agosto validado contra `Drean_Report_Agosto.pdf`: total
  digital $253.874.013 = Excel al peso; el PDF trae 2 typos: La Nación $12,285M → es $12,825M, Adsmovil $8,85M → es $8,55M). Mayo: Geo Mobile $8,34M + Mercado
  Ads $12,42M. Agosto: Mercado Ads $32,90M (incl. Streaming en MELI $19,23M, Brand), Streaming $47,55M (HBO/Seedtag/EXTE+LG/Adsmovil CTV/PML), Diarios Online
  $22,80M (La Nación/Clarín/Grupo Atlántida), Medios directos $18,05M (Artear/Adsmovil), Geo Mobile $1,90M; se borró la fila Streaming $80,16M sin performance
  (origen no verificado; backup en el scratchpad de la sesión). Sin tocar: Radio $17M (el PDF dice PNT radio $16M), TV $16M (= PNT TV), PNT YouTube $8M e Infobae
  PNT $6M (en el PDF, no cargados). Julio Tap Tap queda $9,19M (decisión previa). **21-oct (decisiones del user):** mayo Google = API (se borraron las 6 filas OMD de Google de mayo; API $10,93M = reporte al peso);
  mayo DV360 = detalle del reporte en `pauta_performance` (YouTube $43,52M + Programmatic $12,32M = $55,84M; la API de mayo está truncada en US$1.104);
  Radio ago = $16M (PDF). Agosto: sumados PNT YouTube $8M (medio TV, tipo_compra "PNT YouTube") e Infobae PNT $6M (Diarios Online Brand, "PNT"), del PDF de agosto. **21-oct (tarde): `Drean_Report_Septiembre.pdf` (testigos) + Excel sep cruzados por proveedor contra `pauta_performance`: TODO lo digital de sep ya estaba cargado (Diarios $46,59M/14,34M impr, medios directos, streaming, Tap Tap $5,75M/1,92M/13.613 clics = al peso; el PDF repite el typo La Nación $12,285M → Excel $12,825M). Lo único que no está: el OOH "Teaser Mickey" de sep (shoppings, YPF, camión, aeropuertos: el PDF trae solo fotos, sin montos). **27-oct: cargado desde `Drean_REPORTE_SEPTIEMBRE_V2.xlsx` (hoja HISTORICOS, filas OFF; ids 4177–4182, Brand · Awareness, el tipo_compra distingue la línea):** DOOH Táctico (kioscos/tótems/pantallas LED) $24,76M · 13,70M contactos · alcance 1,73M · frec 7,9; OOH YPF $1,57M · 5,75M · 1,70M · 3,38; DOOH Outdoor $0 (el reporte no trae monto) · 2,48M · 809K · 3,07; OOH Shopping $13,67M, Camión LED $12M y Aeropuertos $4,42M SIN performance (Scopesi no los mide). Contactos semanales = impresiones (mismo criterio que el OOH fijo). El OOH fijo de sep ($35,5M, id 1368) NO se tocó (el V2 dice Wallstreet $32,3M). Sep total en `pauta_performance` = $293,8M. TV/Radio/DOOH/PNT de abr–ago siguen sin performance (el V2 no la trae); Tap Tap may/jun trae alcance 485.387 repetido por fila → no se cargó. La hoja INSIGTHS se cargó como 7 anotaciones de /performance (`tablero_anotaciones`, autor "Reporte OMD sep-2026"; incluye que en OCT OMD discontinuó TikTok y las campañas de interacción de Meta).**15-nov: octubre cargado desde `Drean_REPORTE_OCTUBRE.xlsx` (hoja HISTORICOS, ids 4829–4850, 22 filas, $284,3 M):** digital sin API $151,3 M (Diarios Online Infobae/El Cronista/iProfesional/La Nación, Medios directos Artear/Adsmovil video/PML rich/EXTE ACE, Streaming HBO/Seedtag/EXTE CTV+LG/Adsmovil CTV/PML CTV, Geo Mobile Tap Tap, Mercado Ads) + offline $133,1 M (OOH aeropuertos/shoppings/YPF/camión LED Teaser y Reveal Mickey, DOOH pantallas LED $0 con contactos, **Cine** FLIX tanda $24,5 M con 571.846 contactos = medio nuevo, cuenta como offline por `OFFLINE_RE`). Wallstreet $35,3 M NO se cargó (= OOH fijo $35,5 M ya cargado, regla del user). YPF Teaser venía en 2 renglones con la misma medición Scopesi (se sumó la plata, contactos una vez). Meta ($60,36 M) y Google Ads ($15,13 M) = API al peso; DV360 API US$35.454 × TC REAL oct 1539 = $54,6 M vs OMD $51,3 M. Total octubre ≈ $450 M vs reporte $446,4 M. Sin TikTok en el reporte (OMD lo discontinuó en oct). **15-nov (pedido del user): Teaser / Reveal Mickey = LAVADO en todos los medios y meses** (#1042, `lib/pauta-categoria.ts` `esLanzamientoLavado` = nombre con teaser|reveal|mickey, usado por meta-paid-sync, `dv360Categoria` y `categoriaTikTok`). Datos corregidos: oct manual recargado con Mickey en Lavado (ids nuevos, mismo total $284,3 M); sep: Mickey sacado de los renglones Brand de Diarios Online ($25,9 M), Medios directos ($9,1 M) y Geo Mobile ($4,75 M) y sumado a sus renglones Lavado (sep V2), OOH/DOOH Teaser → Lavado; Meta por SQL (sep $2 M, oct $12,4 M, nov $8,2 M); DV360 y TikTok recargados con sus syncs (TikTok sep Mickey $1,0 M → Lavado). Casa FOA y Marcelino siguen en Brand/Otras/General. **
- **Diagnóstico integral de Marketing 2026 (19-oct-2026, `marketing/diagnostico-2026/`):** deck de 84 slides estilo consultora (título conclusivo →
  gráfico → panel "Qué significa / Qué decisión habilita" + confianza), resumen ejecutivo (.md → docx) y anexo Excel (`build-anexo.py`). Reglas del user:
  SOLO resultados reales (sin metas), SIN salud de marca/TOM/SOM/intención/CB/FS, ene–dic en todo gráfico mensual (`*` sin dato, `†` oct parcial),
  2025 solo si la fuente es comparable (pauta: no hay datos antes de abr-26; web: tracking desde 26-nov-25). Datos = snapshot en `datos/*.json`
  (lectura REST por 3 subagentes; pauta sep $198,0M y usuarios sep 562.088 = tablero). Gaps de medición detectados: ig-sync lee posts a 7 días
  desde jun (volúmenes no comparables), engagement GA4 97–99% inútil, `web_traffic.landing_page` vacía, OMD subcuenta Meta, offline sin performance.
- **Market Intelligence 2026 (19-oct-2026, `marketing/mercado-2026/`):** diagnóstico de mercado GfK (Lavado/Refrigeración/Cocción) estilo consultora: `analisis.py` (extracto `datos/mercado_share-2026-10-19.json` → `datos/mercado.json`, con self-check), `insights.js` (18 hallazgos, fuente única de PPT/informe/anexo), `build.js` (24 slides, reusa `../diagnostico-2026/lib.js`; `nuevo({titulo,pieTexto})`), `build-anexo.py` (Excel), `diagnostico-mercado-2026.md/.docx`. **Límites de la base:** solo shares e índice (la fila "Market" de GfK se descarta al cargar) → sin share global, YTD ni tamaño de mercado; Refri/Cocción mensual Total desde jul-25; último mes jul-26 (PENDIENTES D18). Ranking sin contar "Otras". Se probó inferir la mezcla de segmentos por regresión entre marcas: inestable, descartado.
- **Video demo 50s (`marketing/video-demo/`):** video de producto 16:9 sin personas que recorre el
  ciclo del modelo estratégico (objetivos → KPIs y pesos → metas mensuales → seguimiento real vs
  meta y GAPs → insights → optimización → recalibración anual), con cursor y escritura real en los
  formularios. Cierre: "Learn what matters. Drive results." **NO es un screen recording:** es una
  animación HTML determinística (`index.html` + `app.js`, todo el estado sale de `window.__seek(t)`)
  que `render.mjs` captura frame a frame con Chromium y pipea a ffmpeg → reproducible al frame.
  Salida versionada en `marketing/video-demo/export/demo-50s.mp4` (1920x1080, 30fps, ~3 MB).
  Re-render: `cd marketing/video-demo && node render.mjs` (necesita playwright + ffmpeg con libx264;
  fuente Inter para que los textos rendericen igual). El ritmo se ajusta con `DUR` en `app.js` (los sub-tiempos están escritos en escala
  de 30s y el motor los estira con `SPEED`; era de 30s y el user lo pidió más pausado, a 50s). Números ilustrativos (no salen de Supabase): para una versión con data real se
  reemplazan `TOM_META`/`TOM_REAL`/`ALC_*` y la matriz `MX` en `app.js`. Detalle: su `README.md`.

- **Video TOUR de la plataforma (`marketing/video-tour/`, dic-2026 · v4 scroll ~61s):** recorrido
  **dashboard por dashboard** (walkthrough del producto; complementa al video-demo que explica el
  *modelo*). **Sin marca Drean ni data real:** marca ficticia **"Novara"** + competidores inventados
  (Vanté/Kova/Areté/Belmar/Aurex), pill "Datos ilustrativos". Misma técnica que video-demo (HTML
  determinístico `index.html`+`app.js`, `window.__seek(t)`, `render.mjs`→ffmpeg libx264). **Réplica
  FIEL** del sistema visual real de cada dash (se relevó el código real con agentes Explore + una
  tanda grande de screenshots del user): MetaKpiCards con filas Mes/YTD + semáforo, scorecard con
  desvío + sparkline, tabla maestra por medio, piezas con métricas de pauta (`pieceCard`), ranking de
  marcas, sentimiento stacked, donut, combo dual-axis, KpiObjCard, cuatri Real-vs-BGT, comparador A/B.
  Escenas (en **segundos reales**, `SPEED=1`, `DUR=61`): intro · **Mapa Estratégico** (KPI→objetivo
  con pesos, la tesis) · Seguimiento (obj TOM/SOM/Intención/Poder, 25% c/u) · Plan de Medios · Redes
  IG · Redes competitivo · Web · Trade · **Copiloto** (insight cross-dash Pauta→VTR→Intención→Fact.) ·
  Inversión · cierre. **v4 (reescritura sobre v2, pedidos del user):** (1) **scroll por dash** — cada
  escena muestra la parte principal arriba y **escrolea hacia abajo** para revelar tablas/gráficos
  (contenido más alto que el viewport en `.scrollinner`, animado por `pageScroll` con `translateY` +
  barra `.sbar`) → da profundidad y conexión KPI↔objetivo dentro de un mismo dash; (2) **gráficos con
  ejes y leyendas, no "volando"** — helpers SVG `svgBars`/`svgLine`/`svgCombo` (ticks, gridlines,
  labels de valor, meses, doble eje real/meta); (3) **más ágil** (~117s→~61s, transiciones rápidas);
  (4) **Copiloto IA SACADO del menú lateral** (pedido: "eso no va") → `NAV` tiene **8 ítems** (Seguim.,
  Mapa, Plan de Medios, Redes, Web, Trade, Salud de Marca, Inversión); la escena Copiloto sigue en el
  video pero monta `shell('web')` (no resalta ítem). **GOTCHA clave:** un SVG `<path>` creado con
  `mk('<path/>')` NO se parsea como SVG (queda HTMLUnknownElement, sin `getTotalLength` y no
  renderiza) → los paths van SIEMPRE dentro del `<svg>` del template. **PENDIENTE:** el MP4 commiteado
  (d7cfd97) aún muestra Copiloto en el menú → **re-render pendiente** (se difirió para batchear con
  los próximos cambios); **Trade** se armó desde memoria (falta screenshot del user para calibrar); el
  user seguirá con más ajustes. Detalle y plan en `marketing/video-tour/HANDOFF.md` + `README.md`.

- **Video "Primeros pasos en BIP" (`marketing/video-primeros-pasos/`, sep-2026, 108s):** para quien YA creó su cuenta:
  sign in → "Contanos de tu marca" → modelo de impacto → "Antes de conectar" → réplicas de las pantallas REALES de
  Meta (Facebook Login for Business + Nango) y Google (selector de cuenta + consentimiento) → elegir Página/cuenta/
  sitio → "Listo" → tableros → cierre "Listo. Así de simple." (termina en los tableros: SIN objetivos/metas/Ayuda).
  Reglas de copy: sin TikTok ni Planillas; nada de miedo ("nunca publica/edita/gasta") → solo lo que hace BIP
  ("solo lee tus datos para mostrártelos en tus tableros"). Marca ficticia "Aurora". Espejo de
  `lib/access-requirements.ts` de BIP. Detalle en su README.

- **Video "Sumá tus planillas a BIP" (`marketing/video-planillas/`, sep-2026, 80s):** Google Sheets (Picker) /
  Excel OneDrive-SharePoint (Nango + ventanas reales de Microsoft) / archivo → columnas → tablero. Mismo motor.
- **Videos "Armá tu Mapa Estratégico" (`marketing/video-objetivos/`, 35s) y "Cargá tus metas" (`marketing/video-metas/`,
  39s), sep-2026:** separados a pedido del user (el mapa por un lado, las metas por otro). Ritmo ÁGIL (la v1 de 78s fue
  "lentísima": en estos videos, escenas de 4-12s). El del mapa muestra agregar objetivo → agregar PLAN → agregar KPIs.
- **Video "Tu mercado" (`marketing/video-mercado/`, 45s, sep-2026):** competencia (sugeridos → tildar), sus redes/sitios, categorías y retailers → guardar → resultado. En BIP en `/mercado` + mail `activar_mercado`.
- **Video "Seguimiento de objetivos" (`marketing/video-seguimiento/`, 41s):** qué tiene que estar cargado antes → cómo se
  arma → cómo se lee. En BIP en /overview. Las metas del video de metas se cargan **de enero a diciembre** (pedido del user).
- **Videos en BIP (momentos de verdad):** se copian a `bip-platform/public/videos/<id>.mp4` + `<id>-poster.jpg` y se
  muestran con `components/video-guide.tsx` (`VIDEOS`); el de primeros pasos está en Fuentes de datos, `/empezar`
  (Conectar) y el mail de bienvenida (miniatura → `/video/primeros-pasos`, pública). Regla del user: **video en
  cada momento de verdad de los primeros minutos**.
- **Mails del recorrido con video (BIP, sep-2026):** si falta un paso de configuración, el mail del CRM lleva la
  miniatura del video (▶ → `/video/<id>`, pública): `activar_conexion` (sin fuentes, 1+ día) → primeros-pasos ·
  `activar_mapa` → objetivos · `activar_metas` → metas · `sumar_fuente` → planillas · `inactivo_7d` (con mapa y
  metas) → seguimiento. Catálogo único en `bip-platform/lib/videos.ts`; `journeyHtml(lines, cta, video)` arma todos los
  mails con el tono (saludo, gracias, un botón, cierre cálido + info@roque-in.com).
- **TONO de toda comunicación al cliente de BIP (mails, pantallas; pedido del user sep-2026):** minimalista, cálida,
  que empuje a avanzar. Siempre **saludar, agradecer, UN paso claro, cerrar con un mensaje lindo** (cliente
  "mimado", acompañado, foco en mejorar su negocio). Nada de listas largas ni de "lo que no hacemos"; el detalle va
  plegado en la app. Sin "gratis". TikTok = "muy pronto" (landing y Fuentes de datos).

- **Web BIP para la agencia Roque (`marketing/web-roque/bip/`, sep-2026):** copia de `bip.html` para que Roque la
  suba en SU web (NO toca bip-go.com): WhatsApp **+54 9 11 2188-0437** (botón flotante + link en el cierre y el pie),
  email info@roque-in.com, rutas de assets relativas (`bip/hero.png`, `bip/demo.mp4`). Se entrega como zip.
- **Tracking del funnel en la web de BIP (sep-2026):** `bip.html` y `marketing/web-roque/bip/index.html` tienen al final un
  script (anon id en localStorage + UTM) que manda visitas/clicks a `bip-platform/api/track` y agrega `?a=` + UTM a los links
  de `/signup` → el CRM de BIP atribuye cada registro a su canal. **bip-go.com (Netlify) hay que re-subirlo** para que mida.
- **Web comercial BIP (`apps/web/public/bip.html` + artifact):** landing de venta. Los 3 planes
  (Insight/Optimize/Accelerate) se arman por JS (arrays `PLANS`/`MODULES`/`FULL`). El artifact
  compartible **`bip-web.html`** (id `f98ddfbe-b163-4a01-84bc-9dfde6456c6b`) es self-contained: se
  **regenera desde `bip.html`** swapeando `src="/bip/hero.png"` y `src="/bip/demo.mp4"` a base64
  (script python, ~6.3MB) y se republica con `url`. `/bip.html` es público por Vercel (middleware
  `BYPASS_PATHS` incluye `/bip`) y **siempre está al día**; el artifact muestra a terceros una versión
  *pinneada* (re-pinear al actualizar). **Fix dic-2026:** el recuadro `.spec` (usuarios·categorías)
  hacía wrap a 2 líneas en Optimize y desalineaba el "Incluye" → se forzó a 1 línea (`white-space:nowrap`
  + `min-height:44px`) y se igualaron alturas de `.pitch` (min-height) y `.sr-k` (nowrap). `pricing.html`
  (racional de precios) es otra estructura, no tiene esas tarjetas.
  **Reescritura de venta (sep-2026):** contenido alineado a `lib/plan.ts` de BIP (FUENTE ÚNICA: usuarios 1/4/10,
  historial 6/12/24, cat 1/2/3, competidores —/5/10+retailers, alertas in-app / +semanal email / +diarias+reporte
  ejecutivo; SEO/Search Console/Trade desde Optimize; Simulador/Ad Library/Salud de Marca en Accelerate). **Share de mercado =
  dato de Resultados Comerciales (ventas, share, índice de precio, cobertura) en TODOS los planes, no es Research** (pedido del user). Escalera de preguntas
  **(se revirtió a pedido del user: NO tocar portada/storytelling/mensajes madre ni usar la palabra "gratis" — el
  concepto central es "Tener una estrategia no te asegura lograr tus resultados"; solo se retrabajan los planes)**,
  tarjetas con "Todo X, más:" + teaser del plan siguiente, Optimize
  "Recomendado", módulos con badge de plan, FAQ nueva. Se sacó "Consultoría estratégica" (no está en plan.ts), el
  WhatsApp (número placeholder) y `hola@bip.com` (dominio ajeno → `info@roque-in.com`, pedido del user). Se agregó doctype +
  `<meta charset>` (había mojibake). bip-go.com (Netlify) NO se actualiza solo: re-subir `bip.html`.
  **Capacidades nuevas + confianza (27-sep-2026):** planes/módulos/FULL/FAQ con lo shipeado en bip-platform (gating según
  `NAV`/`FEATURE_MIN`: Góndola ML + SEO técnico/SC a fondo/visibilidad IA/IndexNow-Bing/ESoS + competencia IG oficial y pauta
  probable = Optimize; MMM-lite = Accelerate (Simulador); pacing, fatiga, marca vs activación, metas sugeridas, moneda $/USD,
  salud de conexiones, copiloto verificado, "Armame el tablero", anotaciones, umbrales y link compartido = todos; envío
  programado = Optimize+). ML, Tiendanube y TikTok van como **"muy pronto"** (sin credenciales/app aprobada). En `#seguridad` hay
  una franja de **badges honestos** (`.tbadges`: APIs oficiales de Google/Meta, OAuth 2.0, solo lectura de métricas, revocable,
  cifrado, Vercel+Supabase, no se venden). **Regla:** sin logos de Google/Meta ni "verificada/partner/certified" mientras la
  verificación OAuth de Google y el App Review de Meta sigan pendientes; **"App verificada por Google" ACTIVO desde 27-sep-2026** (Verification Center:
  marca + acceso a datos verificados); **"App aprobada por Meta" ACTIVO desde 7-oct-2026** (App Review aprobado: envío 6-oct 22:23, `instagram_manage_comments` Aprobado + 8 Renovado; detalle en bip-platform `docs/conectores.md`), en bip.html y la copia de Roque (pedido del user). `/bip.html` de Vercel se actualiza con el merge; **bip-go.com (Netlify) y roque-in.com/bip NO**: hay que subirlos (zips entregados 7-oct; antes de armarlos se verificó por curl que bip-go.com = repo exacto salvo el script que inyecta Netlify, así que el único cambio es el sello).
  "Solo lectura" se dice de las MÉTRICAS. La moderación de comentarios de IG existe SOLO para el App Review de Meta (cuenta de revisión); los clientes NO la tienen (4-oct-2026, bip-platform#214). Sigue así tras la aprobación del 7-oct (decisión de producto, no de permisos).
  **Novedades + franja de integraciones (28-sep-2026, rama `claude/bip-web-novedades`):** sección `#integraciones` (16 logos SVG
  inline de `simple-icons` CC0, gris → color de marca al hover; Clarity/Excel-SharePoint/Bing/Mercado Libre/Tiendanube = badge
  tipográfico porque no están en simple-icons); estados según bip-platform: ML disponible en modo catálogo (Optimize, sin prometer
  "más vendidos"), DV360 "lo armamos con vos" (conector coordinado), TikTok/Tiendanube/WhatsApp "muy pronto". Sumados: inversión
  diaria por medio (reemplaza "ritmo de inversión", #148), Guiame paso a paso + Mis acciones, ayuda/videos, Salud de Marca
  (Accelerate). Las dos copias (bip.html y Roque) se parchean con el MISMO script → mantenerlas idénticas salvo WhatsApp/rutas.
  **Sección «05 · Impacto» (8-oct-2026, pedido del user):** "Medí el impacto económico de cada decisión." + texto del user ("Cada decisión genera un impacto en tu negocio…"), en bip.html y la copia de Roque. **Zips entregados 8-oct** (el user pidió subirlos): verificado por curl que bip-go.com en vivo = repo SIN la sección 05 y SIN el sello de Meta (el zip del 7-oct no se había subido). **OJO roque-in.com/bip en vivo ≠ `marketing/web-roque/bip/index.html`:** Roque publicó su propia variante (imágenes en base64, SIN WhatsApp —número placeholder—, Privacidad/Términos en `/bip/privacy/` y `/bip/terms/`). Para Roque se parchea SU versión en vivo (curl) con solo los cambios nuevos; NO mandarles la del repo (les revierte esas decisiones). **LinkedIn en la web (9-nov-2026, pedido del user): logo en Integraciones + tarjeta de Optimize + filas en la tabla de planes (Conexiones, Plan de Medios, Redes) + FAQ, «Desde Optimize», presentado como disponible (decisión del user).** El conector todavía NO existe (apps en revisión de LinkedIn). **Historial por fuente (30-sep-2026, pedido del user):** "6/12/24 meses" es de TUS datos (pauta, redes, web). Competencia (Apify) NO sigue el plan: arranca con los últimos 25 posts por marca y red + web 3 meses + anuncios activos desde el alta; búsquedas: demanda 12 m, Search Console 13 m, IA desde el alta. Filas nuevas en la tabla de planes (web + `PLAN_MATRIX` de bip-platform).

- **Generador de Contenido — Calendario + publicación IG/FB (dic-2026):** `/contenido` →
  `/contenido/calendario` (tabs: RRSS, UGC, Biblioteca UGC, Adaptación de piezas). Las piezas viven en
  `contenido_calendario` (migs 0075-0090); flujo Generar→Diseñar→Biblioteca→**Distribuir** (fecha/hora/
  redes). **Grilla mensual restaurada** (`MonthGrid` en `contenido/calendario/page.tsx`: piezas por día
  por estado; tocar un día lo selecciona). **Publicación a Meta** (orgánica) por `lib/meta-publish.ts`
  (Graph v22): manual (`api/contenido/calendario/publicar|retirar`) y **automática** (`api/cron/
  publicar-contenido`, workflow `publicar-contenido.yml` **cron */30 ACTIVO** — publica las **aprobadas**
  cuya fecha/hora llegó). **Permisos Meta validados sep-2026:** token system-user sin vencimiento; Página
  **Drean** + IG **@dreanargentina** vinculados; scopes `pages_manage_posts` + `instagram_content_publish`
  OK → **publicar a IG+FB funciona**. **Falta `instagram_manage_contents`** → borrar de IG por API NO
  (FB sí; IG se borra a mano). **23-oct-2026: se BORRARON las 12 rutas `api/diag/*`** (auditoría:
  cualquier usuario logueado obtenía el Page token o la `FAL_KEY`); `retirar` borra solo el id guardado en la fila y
  `publicar` acepta `imageUrl` solo del bucket `contenido-uploads`. NO volver a crear diags que devuelvan tokens. **Adaptación de piezas** (reframe IA, `lib/pauta-formatos.ts`): imagen
  1:1/4:5/9:16/1.91:1, video 9:16/1:1/16:9 (Meta, Demand Gen, YouTube/DV360, TikTok). Detalle completo en
  `docs/calendario-publicacion-meta.md`.

## Entorno de trabajo y herramientas (setup sep-2026)
> Skills, plugins y Setup script se cargan al **INICIAR la sesión**. Si algo no aparece, abrí una
> sesión nueva. Al dar pasos de setup/tooling: **leer la doc oficial** (`code.claude.com/docs`, tool
> `read_documentation`) ANTES — no adivinar la UI (error recurrente).
- **MarkItDown** instalado por el **Setup script del environment** (`pip install 'markitdown[all]'`
  **+ `pip install --force-reinstall cffi`**). OJO: `cffi`/`_cffi_backend` viene **roto** en el
  contenedor base → markitdown/pypdf crashean sin ese reinstall. Convierte PDF/Office/imágenes →
  Markdown (ahorra tokens; usar para leer reportes OMD y demás).
- **Perplexity** = MCP en claude.ai (OAuth; Sonar API paga, ~US$10 cargados; 19-oct-2026 se quedó sin saldo — 401 — y el user RECARGÓ en console.perplexity.ai/project/billing). Tools
  `perplexity_search/ask/reason/research`.
- **Plugins (cuenta):** instalados y activos en claude.ai → Settings → Plugins → "Yours" (**14** al
  23-sep-2026, incl. Data, Marketing, Engineering, Design, Productivity, Finance…), **activados ANTES de
  abrir la sesión**. Pero en la sesión cloud de Claude Code **NO llegan**: `ListPlugins` vacío y el
  directorio de sync del contenedor (`~/.claude/plugins/synced/<org>/`) vacío. O sea, no es un tema
  de timing. **Evidencia (log de diagnóstico del contenedor, `$CLAUDE_CODE_DIAGNOSTICS_FILE`):** al
  arrancar corre `plugins_sync_starting` → `plugins_sync_no_changes` con **`count:0`** → el servidor
  de Anthropic devuelve **0 plugins** para la cuenta/org de la sesión, mientras los skills sí se
  sincronizan (`~/.claude/skills/synced/`). La doc oficial (code.claude.com/docs/en/plugins-reference
  "Plugins synced from claude.ai" + cloud-environments) dice que en cloud sessions SÍ deberían
  descargarse al iniciar → es del lado del servidor/cuenta, no del repo ni del environment (sin
  `syncClaudeAiPlugins:false`). `/plugin` no existe en cloud y el `enabledPlugins` del repo NO se
  aplica en cloud (doc). **WORKAROUND (23-sep-2026):** los skills de los 6 plugins oficiales
  (Marketing, Data, Engineering, Design, Productivity, Finance — repo público
  `anthropics/knowledge-work-plugins`, Apache 2.0) se copiaron a **`.claude/skills/<plugin>-<skill>/`**
  (47 skills; `CONNECTORS.md`/LICENSE en `.claude/vendor/<plugin>/`) → cargan en toda sesión de este
  repo. NO traen los conectores MCP. Solo Dashboard-Mkt (no BIP). **`addyosmani/agent-skills` NO se
  copió** (el filtro del modo auto lo bloquea como código de terceros). Actualizar = re-clonar y
  re-copiar. No afirmar que un plugin está disponible sin chequear `ListPlugins` en la sesión.
  **Re-diagnóstico 3-oct-2026 (con la doc oficial `code.claude.com/docs/en/plugins/loading`):** la sesión corre como
  `dsabena@gmail.com`, org `77bb346a…`; `ListPlugins` (la lista del SERVIDOR de plugins prendidos en esa cuenta) = vacía y el
  sync da `count:0` en las 6 sesiones del día (no es timing: `sync_wait timed_out:false`). Los skills de esa misma cuenta SÍ
  llegan (`safe-changes`, docx…). ⇒ para ESA cuenta/org no hay plugins prendidos para Claude Code; los 14 que ve el user son de
  otra cuenta/org o de Cowork/chat. La doc lista el sync de plugins solo para Cowork y terminal; en la web no está documentado.
  **Vía que SÍ funciona (probada 3-oct):** el CLI `claude` del contenedor instala plugins: `claude plugin marketplace add
  <owner/repo>` + `claude plugin install <plugin>@<marketplace>` → scope user, `claude plugin list` = enabled. El launcher NO
  excluye los settings de usuario (`--settings launcher-settings.json`, sin `--setting-sources`) ⇒ instalados por el **Setup
  script** deberían cargar al arrancar la sesión siguiente (FALTA validar en una sesión nueva). OJO: el plugin `marketing` trae
  13 MCP (Slack, Canva, HubSpot…) que piden OAuth; los skills de los 6 knowledge-work ya están copiados en `.claude/skills/`.
  **PENDIENTE (3-oct, el user responde desde la compu):** (1) en qué cuenta/org de claude.ai están los 14 plugins y si tienen el
  interruptor prendido; (2) cuáles quiere de verdad → armar las líneas del Setup script y validar en una sesión nueva.
- **Skills de diseño (2-oct-2026, pedido del user):** copiados OFICIALES de Anthropic (Apache 2.0) en `.claude/skills/` de
  Drean **y** bip-platform: `frontend-design` (anthropics/claude-plugins-official: diseño visual con identidad, no plantilla),
  `canvas-design` (anthropics/skills: piezas gráficas estáticas PNG/PDF — posters, piezas para redes/presentaciones; trae
  `canvas-fonts` OFL) y `theme-factory` (10 temas color+tipografía para decks/docs/landings, o uno a medida). Los plugins de
  claude.ai (frontend-design, Design, Canva) se pueden instalar pero NO llegan a las sesiones cloud (sync = 0 plugins).
- **Skills de terceros (3-oct-2026, pedido del user):** en `.claude/skills/` de Drean: `mcp-builder` (anthropics/skills,
  Apache 2.0), `web-design-guidelines` (vercel-labs/agent-skills, MIT: baja las reglas de diseño de Vercel en cada revisión),
  `find-skills` (vercel-labs/skills, MIT: busca skills con `npx skills find`; desde el sandbox la búsqueda devolvió vacío) y
  `agent-browser` (vercel-labs/agent-browser, Apache 2.0: es un stub, necesita el CLI). **Probado 3-oct en sandbox:**
  Setup script `npm i -g agent-browser` + env vars del environment `AGENT_BROWSER_EXECUTABLE_PATH=/opt/pw-browsers/chromium`
  (sin eso: "Chrome not found"; NO correr `agent-browser install`) y `AGENT_BROWSER_IGNORE_HTTPS_ERRORS=1` (el proxy re-firma
  TLS → ERR_CERT_AUTHORITY_INVALID). Solo navega hosts que permite la política de red (github.com OK; example.com bloqueado). **3-oct-2026 el user YA cargó** el Setup script + las 2 env vars en el environment (no volver a pedírselo); validado 3-oct: abre `dashboard-mkt-seven.vercel.app` (llega al /login; para ver tableros hace falta loguearse). **"Prompt design" NO se instaló:** no hay skill oficial con ese
  nombre; falta que el user diga cuál (link/repo).
- **Skills:** `safe-changes` (backup + mostrar plan/aprobación + verificar, antes de toda acción
  irreversible) + `pauta-omd-reconciliacion` (runbook), en `.claude/skills/`.
- **Gotchas del entorno:** (1) un proyecto **multi-repo** NO lee el `.claude/settings.json` (hooks)
  de ningún repo → las deps van en el **Setup script del environment**, no en un hook del repo (las
  `.claude/skills/` sí cargan). (2) Editar el Setup script: **selector de environment en la pantalla
  de sesión NUEVA → hover sobre "Default" → engranaje** (el dropdown del título de la sesión es solo
  indicador, no edita). (3) Muchos MCP por API key (Perplexity Sonar) requieren **billing** en la
  consola del vendor; no van con cuenta gratis.

## BIP — base de conocimiento (vault Obsidian en git)
Todo lo generado para **BIP** se guarda en el repo privado **`bip-knowledge`** (= vault Obsidian),
con estructura **raw → wiki → output por cliente** + `wiki/frameworks/` (reutilizable) + `_templates/`;
reglas en su `CONVENCIONES.md`. Claude escribe por GitHub; el usuario lo ve en Obsidian (compu
personal/celular) con el plugin **Obsidian Git** (no instala nada en la compu del laburo). **Regla:**
al trabajar algo de un cliente de BIP, guardarlo ahí siguiendo esas convenciones, sin que lo pidan.
(El usuario es cloud-only y no puede instalar apps en el laburo → por eso el vault vive en git, no
en Obsidian local ni en Obsidian Sync.)

## Salud de Marca — metodología y correlaciones (mockup, dic-2026)
Dashboard nuevo (mockup artifact, réplica del estilo real de `/salud-marca`, fondo blanco, **tono
técnico SIN relleno marketinero**): tab **Metodología y correlaciones** (modelo share→equity: scatter
driver→equity con recta MCO + R²/p, co-movimiento temporal, tabla de estadísticos α/β/SE/t/p/R²) +
tab **Datos y Proyecciones** (tabla Kantar por marca con hélice y desvíos + **proyección nov-26 POR
MARCA** con su ecuación propia; tabla GfK por segmento). El vínculo share→equity ya existe en el
código (`dreanEstNov26` + `EST_LAVADO/REFRI/COCCION` en `app/salud-marca/page.tsx`); el mockup lo
expone, no inventa nada (el R² y los estadísticos se calcularon sobre esos mismos datos). Artifact:
`https://claude.ai/artifact/6bNygQqm1Nsjcuhu28H2rC`. **PENDIENTE:** decidir si se cablea como dashboard
real (ruta nueva, leyendo `mercado_share` + `salud-marca-model.ts` en vivo).

## Punteros a docs/
`docs/architecture.md`, `docs/crons-github-actions.md`, `docs/guia-replicacion-y-seguridad.md`,
`docs/meta-fb-reach-deprecation.md`, **`docs/mercado-gfk-carga.md`** (carga mensual de mercado
GfK → `mercado_share`), **`docs/calendario-publicacion-meta.md`** (calendario de contenidos +
publicación orgánica IG/FB + estado de permisos Meta), y varios `*-sync.md` (dv360, google-ads, etc.).
Los `handoff-*.md` son notas de sesiones previas.
**`docs/investigacion-precios/`** (7-oct-2026) — **Monitoreo de precios de la competencia, feature NUEVO de BIP (no implementado).**
  **Informe principal = `benchmark-precios-multicategoria-bip.md`** (multicategoría: productos Y servicios — el user corrigió "no es
  solo línea blanca, es para BIP, cualquier categoría"); `benchmark-inteligencia-precios.md` (electro/Drean) queda como antecedente;
  notas con fuentes en `notas/` y `notas-multicategoria/`. Conclusiones clave: (1) ningún vendor global mide cuotas/CFT/promos por
  medio de pago → diferencial de BIP; (2) diseño = núcleo común de observación + **plantillas de categoría como datos** + pool
  compartido de listados/observaciones entre tenants (catálogo, competidores, segmentos y equivalencias privados) + cascada de
  matching GTIN→modelo→candidatos→LLM elige→humano; (3) normalización: precio por unidad (Res. 4/2025), efectivo mensual a 12/24 m
  (servicios), tasa implícita de cuotas; índice Jevons con cobertura visible; semáforo por banda del cliente (no "verde=barato");
  "desvío vs precio sugerido", nunca "violación MAP" (Ley 27.442). **Verificado en vivo 7-oct:** API pública VTEX
  (`/api/catalog_system/pub/products/search`) respondió en 12/12 retailers grandes (súper, farma, deportes, hogar, mascotas,
  electro) con EAN + grilla `Installments`; Tiendanube expone `LS.variants` (cuotas por pasarela + stock); Mercado Libre API sin
  token = 403 y su web bloquea bots (403); `AvailableQuantity` de VTEX es tope (usar `IsAvailable`); Jumbo/Disco traen `ListPrice`
  basura (validar lista≥venta). **Próximo paso = el user define las 12 decisiones abiertas del informe** (ML, build vs buy, opinión
  legal, fórmula del índice, bandas, perfiles de servicios, pool compartido, cadencia, capturas…) → recién ahí se arma la estructura.
  **Entorno 7-oct-2026: el user cambió Network access del environment a "acceso total"** (antes example.com/wikipedia daban 000;
  después 200, verificado con curl) → no volver a pedírselo.

**Proyecto APARTE — BIP (SaaS self-serve multi-tenant):** convertir este dashboard en un producto
multi-cliente (fork + capa de conexiones OAuth vía Nango + planes/upgrade/add-ons + billing). **NO
toca Drean.** Estado, decisiones, identidad (`bip.explore@gmail.com`, dominio `bip-go.com`) y pasos
pendientes en **`docs/bip-platform-handoff.md`**. El código se entregó al user como zips.
**Demo Indusplast Piscinas (26-nov-2026, demo del 27-nov):** tenant `indusplast` (Optimize, active, `comms_manual=true`, sin conexiones ni usuarios; se entra como staff «ver como cliente»). Competidores Piscinas IPC (@piscinasipc), iGUi (solo web y búsquedas: su IG/FB @iguioficial es la cuenta de Brasil, en portugués → se sacó) y Aquafast (@aquafastsde, cuenta chica de 387 seguidores; su web no aparece en SimilarWeb). Carga paga aprobada por el user (~US$4–5): redes, web y SEO OK en `sync_runs`. Share of search oct-26: Indusplast 45% · iGUi 28% · IPC 17% · Aquafast 9%.
**Federada = PRIMER CLIENTE de BIP (27-oct-2026, kick-off 28-oct):** el tenant `federada-demo` pasó a cliente real: plan **optimize**, **`internal=true` = COMUNICACIONES AUTOMÁTICAS PAUSADAS (pedido del user 27-oct: «todavía no actives nada de comunicaciones automáticas»): sin mails del recorrido, alertas, agentes del CRM ni aviso de conexiones (bip-platform#282); también queda oculta en el CRM (toggle «internas»). Pasar a false SOLO cuando el user lo pida** **27-oct (tarde):** pagos online apagados también en el servidor (bip-platform#283: sin `NEXT_PUBLIC_PAYMENTS_ENABLED` las rutas de cobro MP/Stripe dan 403 y los webhooks se ignoran; los primeros clientes pagan por fuera; el tenant `demo` tiene un `mp_preapproval_id` viejo). Contraseña de federada.demo@bip-go.com cambiada por SQL para sacar capturas reales del kick-off (no versionada). Vercel bip9 cobra US$40/mes = Pro 20 + 1 asiento extra 20 (2 owners: dsabena y bip-explore; captura del user 27-oct). **28-oct: el user pasó dsabena a rol Billing (gratis) y apagó «Automatically add private repository committers as Developers» → queda Pro US$20, único Owner = bip-explore** (verificado por captura; prorrateo sin verificar). Con eso el conector Vercel (dsabena) solo LEE en el equipo BIP: env vars/config de BIP se cambian entrando como bip-explore. Commits a repos privados de BIP firmados como bip-explore (con el auto-add apagado, un commit de no-miembro podría quedar esperando aprobación). **28-oct (preparación del kick-off, recorrido real con cuentas de prueba `dsabena+fedtestN`, ya borradas):** invitado con UNA invitación entra directo (#287); aviso sin fuentes = «Conectá tu primera fuente» → Fuentes de datos DENTRO de BIP, un admin invitado nunca cae en el asistente `/empezar` (#286/#288); Nango Connect en español y vuelve si cierran la ventana (#289); Fuentes simplificada para todo el espacio (`SIMPLE_TENANTS`, #290); plan de mercado visible como «Optimización SEO» (#291); sin WhatsApp ni pestaña «Competencia y SEO» (#292); menú sin ★ ni «Nuevo tablero» (#293). Pedido del user: «eliminar ruido, que se vea simple» — NO sacar nada más sin que lo pida. Federada quedó en cero: 0 miembros (se sacó federada.demo: no usarla para mostrar), 2 invitaciones admin pendientes (4 lugares: 2 libres), sin Mapa ni metas. **29-oct: a Federada «Conectar Meta» le muestra «Función no disponible… estamos actualizando otros detalles de la app»; con la cuenta del user la conexión FUNCIONA (probado por el user 29-oct). App Meta: modo Activo, sin acciones requeridas, alertas = App Review/renovaciones ya completadas (capturas 29-oct). Causa: `public_profile` estaba en acceso ESTÁNDAR (solo anda para cuentas con rol en la app). El user pidió acceso avanzado 29-oct (~15:00 UTC) y Federada conectó Meta a las 15:13 UTC (verificado en `connections`: 1 Página, 9 cuentas publicitarias). Probar el login de Meta SIEMPRE con una cuenta sin rol en la app.** TikTok orgánico (BIP Organic) APROBADO 28-oct, sin prender (Nango + `TIKTOK_ORGANIC_ENABLED`). Resultados Comerciales en el Mapa = bip-platform PENDIENTES B16. CRM limpiado 28-oct (pedido del user): borrados pirulin, marquis-catering, lipo y bip (sus conexiones siguen en Nango); quedan LucasAR (contacto de Tiendanube) y Federada (interna)., status active sin cobro online. Invitaciones `tenant_invites` rol **admin** para los 2 usuarios de Federada (pendientes: se registran en `/signup` con ese email, confirman el mail y en `/empezar` aceptan la invitación). Conserva perfil, 5 competidores, 2 categorías y la data de competencia/SEO de la demo; sin conexiones propias, sin Mapa ni metas. **Demo Federada Salud (BIP, 30-sep-2026):** cuenta `federada.demo@bip-go.com` (tenant `federada-demo`, Accelerate, `bip_role=review`
= interna, sin conexiones). Lecciones (el user se enojó: gastó plata/tokens): (1) VALIDAR handles/datos ANTES de lanzar syncs pagos
(Apify/DataForSEO); (2) NO correr `alertas.yml` para bajar la pauta de la competencia → usar `solo_ad_library=1` (se mandaron 2 mails);
(3) mails automáticos bloqueados para cuentas internas y en las primeras 24 h (`lib/mail-gate.ts`); (4) sin conexiones propias Redes/Web
igual muestran competencia. IG competidores: @avaliansalud @sancor.salud @prevencionsaludoficial @jerarquicossaludoficial @medifeoficial
@osde @swissmedicalgroup @galeno; Federada @federadasaludoficial.
(5) 30-sep se agotó el crédito de OpenAI (429 "no credits" = causa real de 0 clasificados/0 sentimiento, NO los emojis); el user cargó
crédito. (6) `sync-competitors.yml` tiene input `partes` (`ig social web ia`): `social` = no re-pagar SimilarWeb; **`ia` = reclasificar +
sentimiento de lo YA guardado, sin Apify** (comentarios guardados en `competitor_post_comments`, migración BIP **0050**; sin ella no hay
sentimiento en el reproceso).
**TikTok (BIP) — NO volver a pedirlo:** el user YA corrigió el perfil de empresa y REENVIÓ las apps (lo dijo 2 veces, 28-sep-2026);
el perfil está "en revisión" hace mucho → solo queda insistir con TikTok por soporte, no repetir los pasos de corrección.
**28-sep-2026:** en My Apps las dos apps (BIP Connector / BIP Organic) figuran **"Rejected"** sin App ID; el user abrió ticket en el
Developer Ticket Platform (categoría App Management & Approvals) pidiendo el motivo y cómo re-revisar: **ticket #4469780** (14:32, bip@roque-in.com). Esperar respuesta (ver "All tickets").
**1-oct-2026 — respondió TikTok (Ricky, TPS Support, ticket #4469780):** el **Developer Profile sigue RECHAZADO**; nombre/web/dominio de
mail ya coinciden, pero la web de la empresa debe mostrar públicamente empresa + producto, estar completa y funcional (nada "en
construcción" ni placeholders). Pasos que pidió: (1) revisar la web, (2) **reenviar el Developer Profile**, (3) recién aprobado el perfil,
**crear apps NUEVAS** (BIP Connector / BIP Organic: las rechazadas no se reabren), (4) antes de pedir el permiso "TikTok Accounts",
completar el **Accounts API Access Application Form** (revisión aparte). Responder el ticket al reenviar el perfil (cierra solo a las 96 h
sin respuesta). Riesgo detectado en bip.html: badges "Muy pronto" (incl. TikTok) pueden leerse como placeholder.
**6-oct-2026 — web preparada para reenviar el perfil:** `bip.html` (y la copia de Roque) SIN ningún "Muy pronto" (se sacaron TikTok y
Tiendanube de la grilla de integraciones y de la tabla de planes, y "WhatsApp, muy pronto"); pie con identidad legal (producto de ROQUÉ
Research Solutions · Buenos Aires · info@roque-in.com · © ROQUÉ). Privacidad: TikTok como fuente (solo lectura, revocable, TikTok for
Developers ToS), domicilio y `info@roque-in.com`; Términos: TikTok en plataformas de terceros. Paquete Netlify armado (index.html +
privacy/index.html + terms/index.html + bip/). **6-oct: el user lo subió a Netlify y la web funciona (dicho por el user; el sandbox no llega a bip-go.com).** Pendiente del user: reenviar el Developer Profile y responder el ticket. Texto literal de la respuesta de TikTok del 1-oct NO está guardado (solo este resumen) → pedirlo si hace falta citarlo. **6-oct (captura del user, portal = `business-api.tiktok.com/portal`, NO developers.tiktok.com):** el perfil apunta a **Company Website `https://roque-in.com/`** (no a bip-go.com); motivo textual: "We were unable to access your company website. We only accept developer profile applications with a publicly accessible company website." Campos rechazados: Account type + Company Name/Website/Country/Services/Verticals/Top 5 clients/Regions/Revenue. Email del perfil = `…roque-in.com`. roque-in.com abre en incógnito/datos móviles (user 6-oct) pero NO tenía nada de BIP → paquete `marketing/web-roque/bip/` (= bip.html salvo WhatsApp/mail, verificado por diff) entregado al user para que la agencia lo publique en `roque-in.com/bip/` + link en el menú/home (LEEME con los pasos). **6-oct: el user REENVIÓ el Developer Profile** (Account type = Technology Company; Additional info: Roque Research Solutions / roque-in.com / Argentina / services Ad Measurement+Reporting / verticals Technology+Service / LATAM / top 5 clientes vacío; descripción de uso en inglés = su texto + la oración "BIP is publicly presented on our website at https://roque-in.com/bip/…"). Sin verificar: si roque-in.com/bip ya estaba publicado al enviar, y si respondió el ticket #4469780. Próximo: esperar respuesta de TikTok; aprobado el perfil → crear apps NUEVAS (BIP Connector / BIP Organic) + Accounts API Access Application Form. **Ticket #4469780 CERRADO automáticamente** (mail "Ticket Closure Notification" de TikTok Ads Support, 6-oct 12:04, captura del user 8-oct): se cerró porque no hubo respuesta en 96 h al mensaje de Ricky del 1-oct (texto completo en ese mail). El cierre es del TICKET, no del perfil: el Developer Profile reenviado el 6-oct sigue su revisión. Ricky pedía responder el ticket al reenviar para seguirlo → con el ticket cerrado, abrir uno nuevo (link "Athena" del mail) citando #4469780 y que el perfil se reenvió el 6-oct con roque-in.com/bip publicado (verificado por curl 8-oct: 200). **14-oct-2026 — Developer Profile APROBADO** (Ricky, ticket **#4491588**, mail pegado por el user): aprobado manualmente, sin perfiles pendientes/rechazados para bip@roque-in.com. Las apps viejas siguen rechazadas y NO se reabren → crear **apps NUEVAS** (BIP Connector = pauta, Marketing API: Ad account info + Reporting; BIP Organic = TikTok Accounts read-only, scopes en `docs/bip-tiktok-app-plan.md`) describiendo uso y justificando CADA permiso; BIP Organic además necesita el **Accounts API Access Application Form**. Después de enviar, **responder el ticket #4491588** (se cierra solo a las 96 h hábiles sin respuesta; se reabre hasta 7 días). **14-oct (misma sesión):** BIP Connector NUEVA enviada (Ad account information + Consolidated report — verificado en la API Reference oficial que `/report/integrated/get/` = Consolidated Report; descripción ≤500 caracteres). Accounts API Access Application Form en curso: Business Name/Company Name = `Roque Research Solutions` (confirmado en el perfil), email = `bip.explore@gmail.com` (Settings muestra b***e@gmail.com), App = BIP Organic, Technology Company. Video prototipo para la pregunta 8: `marketing/video-tiktok-organico/` (52 s, inglés). Business Center "ROQUÉ - Research Solutions" ID `7685196918407757825` = **Unverified** (captura 14-oct) → punto 6 va por documento: **constancia de inscripción ARCA** (subida por el user 14-oct) = a nombre de una **persona física** (autónomo, domicilio fiscal Córdoba), NO de "Roque Research Solutions" (es nombre de fantasía) → en el form: Business Name = nombre de la constancia, pregunta 2 = No + `Roque Research Solutions`, y aclarar el vínculo en Use Case. Vigencia de la constancia: 30 días (justo el límite de TikTok). **Accounts API Access Application Form ENVIADO 14-oct** (captura "Enviada"; Business Name = titular de la constancia, Q2 = No + Roque Research Solutions, Use Case con la aclaración del nombre de fantasía, video del prototipo). **BIP Organic NUEVA enviada 14-oct** (Account user [basic info + insights] + Get account media + Get account comment; sin Manage account comment/Post content/Auth code; logo `marketing/bip-logo/bip-logo-512.png`; ambos redirects = callback de Nango). My Apps 14-oct: 2 viejas Rejected + **BIP Connector y BIP Organic nuevas = Pending**. NO reenviar el form (TikTok usa el último envío). Ticket #4491588 RESPONDIDO por el user 14-oct (avisó los 3 envíos). Próximo: esperar revisión (2–3 días hábiles); aprobadas → cargar App ID/Secret en Nango (`tiktok-ads` y `tiktok-accounts`) y wiring del conector orgánico.
</content>
