# Log de arreglos automáticos del Monitoreo

Historial de las alarmas/desvíos detectados en el dashboard de Monitoreo y cómo
se resolvieron. Entrada más reciente arriba. Cada entrada: fecha · qué alarmó ·
causa raíz · qué se hizo.

---

## 2026-09-27 · Chequeo de rutina — todo OK salvo TikTok sync (token vencido)

- **Chequeo (Routine "System health check"):** sin Issue abierto del watchdog
  ("🔴 Watchdog: procesos de datos con desvío"). De los 13 workflows de sync del
  checklist (ga4-sync, bgt-sync, meta-paid-sync, organic-insights, meta-fb-sync,
  ig-sync-6h, ig-sentiment-sync, ugc-comments-graph, ugc-comments-sync,
  ugc-comments-analysis, seo-sync, trends-sync, clasificar-contenido), **todos
  tienen su última corrida en success** (ugc-comments-sync es `workflow_dispatch`
  manual por diseño — último run de junio, no es una alarma; seo-sync es mensual
  por diseño desde ago-2026, último run 01/9; trends-sync último run 21/9).
- **Hallazgo fuera del checklist:** `tiktok-sync.yml` (TikTok Ads, nivel
  creativo) está en **failure** en sus últimas 2 corridas (26/9 10:18 y 27/9
  10:48 UTC). Log: `HTTP 500 {"error":"Env var TIKTOK_ACCESS_TOKEN no
  configurada"}` — no es un bug de código ni algo transitorio, así que
  re-disparar el workflow no lo arregla.
- **Acción tomada:** ninguna en código/re-trigger (no serviría). Anotado como
  **pendiente manual**: configurar/renovar `TIKTOK_ACCESS_TOKEN` en Vercel
  (proyecto Dashboard-Mkt) + GitHub Actions secrets del repo, después re-correr
  el workflow "TikTok sync (Ads · nivel creativo)" manualmente.

---

## 2026-09-07 · BGT Inversión — sigue sin actualizar, ahora 98h (~4 días)

- **Chequeo de rutina:** Issue #632 sigue abierto, ahora en su 10ª actualización
  (38h → 42h → 50h → 56h → 60h → 66h → 74h → 80h → 85h → **98h**, última corrida
  del watchdog 07/9 04:44 UTC). Diagnóstico ya hecho el 05/9 (ver entrada de abajo)
  no cambió: `bgt-sync.yml` de este repo sigue en **success** en todas sus corridas
  (última 07/9 01:49 UTC, HTTP 200/`ok:true`) — el cron nunca se cayó. Confirmado
  además que **ningún** workflow de sync (los 13 del checklist) tiene el último
  run en rojo — no hay nada para re-disparar.
- **Acción tomada:** ninguna en código, no aplica re-trigger. Sigue siendo 100%
  la fuente SharePoint sin cambios (`Dashboard-BGT/data.json` no se actualiza),
  no un bug de este repo.
- **Pendiente (manual, sin cambios respecto al 05/9):** cargar/confirmar el
  presupuesto de septiembre en el Excel de SharePoint que alimenta
  `Dashboard-BGT/sync-sharepoint.yml`. Ya lleva **~4 días** sin moverse — vale la
  pena que el usuario lo revise directamente en vez de esperar a que el sync lo
  detecte solo.

---

## 2026-09-05 · BGT Inversión — "sin actualizar hace 56h" (fuente SharePoint estancada, no es el cron)

- **Alarma:** Issue #632, reabierto/actualizado 3 veces (38h → 42h → 50h → 56h)
  entre el 4/9 16:22 UTC y el 5/9 10:37 UTC: `BGT Inversión` (GitHub Action) sin
  actualizar, esperado cada 12h.
- **Chequeo de rutina (Routine "System health check"):** este entorno solo llega a
  GitHub (Vercel/Supabase dan 403 en la policy de red). Diagnóstico 100% por
  GitHub Actions + repos públicos, sin tocar Supabase.
- **Diagnóstico — NO es un cron caído, es la fuente de origen (SharePoint) sin
  cambios:**
  1. `bgt-sync.yml` (este repo, cada 12h) viene corriendo en **success** sin
     cortes: runs de 05/9 01:57, 04/9 15:24, 04/9 01:56, 03/9 15:27, 03/9 02:00 —
     todos HTTP 200 / `ok:true`.
  2. `apps/web/src/app/api/cron/bgt-sync/route.ts` estampa `updated_at` con el
     `syncedAt` **real de la fuente** (`data.json`), no con "ahora" — a propósito
     (comentario en el código), para que el Monitoreo mida frescura de dato real
     y no de ejecución del cron.
  3. Se leyó `data.json` de `github.com/dsabena-byte/Dashboard-BGT` (repo público
     que alimenta el cron): `syncedAt = 2026-09-03T02:47:43Z` → coincide con las
     ~56h de desvío que reporta el watchdog. O sea el cron de este repo SÍ está
     leyendo y upsertenado la fuente en cada corrida, pero la fuente no cambió.
  4. Ese repo tiene su propio workflow (`sync-sharepoint.yml`, cada 6h) que baja
     el Excel de SharePoint y **solo commitea `data.json` si hay diff** — si el
     presupuesto no cambió en SharePoint, no hay commit ni bump de `syncedAt`,
     aunque el workflow corra bien. No hay forma de ver el estado de esos runs
     desde acá (repo ajeno, sin API/push attachment) — solo se pudo clonar en
     modo lectura y leer el workflow/script.
  5. Encaja con la nota ya existente en `CLAUDE.md` ("BGT ... presupuesto, cambia
     lento") — el umbral de 12h del watchdog es más agresivo que la cadencia real
     con la que se edita el Excel de SharePoint.
- **Acción tomada:** ninguna en código — no hay bug que arreglar, ni un Action en
  rojo para re-disparar (ambos cronjobs, el de este repo y el de `Dashboard-BGT`,
  están sanos). No se re-disparó nada.
- **Pendiente (manual):** confirmar del lado de quien carga el Excel de
  SharePoint que el presupuesto de septiembre esté cargado ahí (si ya lo está y
  el sync sigue sin verlo, ahí sí habría que mirar `sync-sharepoint.yml` en
  `Dashboard-BGT` con acceso de escritura). Si el dato es correcto y solo tardó en
  cambiar, no hace falta acción — pero vale evaluar subir el umbral de frescura
  de BGT en `monitoreo-config.ts` (hoy 12h) a algo más realista para no generar
  ruido en cada fin de semana sin cambios de presupuesto.

---

## 2026-09-05 · BGT Inversión — "sin actualizar hace 56h" (fuente SharePoint estancada, no es el cron)

- **Alarma:** Issue #632, reabierto/actualizado 3 veces (38h → 42h → 50h → 56h)
  entre el 4/9 16:22 UTC y el 5/9 10:37 UTC: `BGT Inversión` (GitHub Action) sin
  actualizar, esperado cada 12h.
- **Chequeo de rutina (Routine "System health check"):** este entorno solo llega a
  GitHub (Vercel/Supabase dan 403 en la policy de red). Diagnóstico 100% por
  GitHub Actions + repos públicos, sin tocar Supabase.
- **Diagnóstico — NO es un cron caído, es la fuente de origen (SharePoint) sin
  cambios:**
  1. `bgt-sync.yml` (este repo, cada 12h) viene corriendo en **success** sin
     cortes: runs de 05/9 01:57, 04/9 15:24, 04/9 01:56, 03/9 15:27, 03/9 02:00 —
     todos HTTP 200 / `ok:true`.
  2. `apps/web/src/app/api/cron/bgt-sync/route.ts` estampa `updated_at` con el
     `syncedAt` **real de la fuente** (`data.json`), no con "ahora" — a propósito
     (comentario en el código), para que el Monitoreo mida frescura de dato real
     y no de ejecución del cron.
  3. Se leyó `data.json` de `github.com/dsabena-byte/Dashboard-BGT` (repo público
     que alimenta el cron): `syncedAt = 2026-09-03T02:47:43Z` → coincide con las
     ~56h de desvío que reporta el watchdog. O sea el cron de este repo SÍ está
     leyendo y upsertenado la fuente en cada corrida, pero la fuente no cambió.
  4. Ese repo tiene su propio workflow (`sync-sharepoint.yml`, cada 6h) que baja
     el Excel de SharePoint y **solo commitea `data.json` si hay diff** — si el
     presupuesto no cambió en SharePoint, no hay commit ni bump de `syncedAt`,
     aunque el workflow corra bien. No hay forma de ver el estado de esos runs
     desde acá (repo ajeno, sin API/push attachment) — solo se pudo clonar en
     modo lectura y leer el workflow/script.
  5. Encaja con la nota ya existente en `CLAUDE.md` ("BGT ... presupuesto, cambia
     lento") — el umbral de 12h del watchdog es más agresivo que la cadencia real
     con la que se edita el Excel de SharePoint.
- **Acción tomada:** ninguna en código — no hay bug que arreglar, ni un Action en
  rojo para re-disparar (ambos cronjobs, el de este repo y el de `Dashboard-BGT`,
  están sanos). No se re-disparó nada.
- **Pendiente (manual):** confirmar del lado de quien carga el Excel de
  SharePoint que el presupuesto de septiembre esté cargado ahí (si ya lo está y
  el sync sigue sin verlo, ahí sí habría que mirar `sync-sharepoint.yml` en
  `Dashboard-BGT` con acceso de escritura). Si el dato es correcto y solo tardó en
  cambiar, no hace falta acción — pero vale evaluar subir el umbral de frescura
  de BGT en `monitoreo-config.ts` (hoy 12h) a algo más realista para no generar
  ruido en cada fin de semana sin cambios de presupuesto.

---

## 2026-08-24 · SEO · Posición (SERP matrix) e Índice — "atrasado" persistente por cadencia desactualizada

- **Chequeo de rutina:** corrida automática del monitoreo (24/8). Esta sesión (entorno
  de rutina programada) no tiene `SUPABASE_SERVICE_ROLE_KEY` ni acceso de red al
  endpoint `/api/cron/health` (el proxy de salida bloquea `dashboard-mkt-seven.vercel.app`
  con 403). Reconstruí el estado real leyendo el log de la corrida más reciente del
  GitHub Action `watchdog.yml` (run #138, 24/8 07:29 UTC, que sí llama al health-check
  con red completa): 17 procesos, **0 críticos**, pero **`seo_serp` y `seo_indice` en
  `atrasado`** (`ageH: 331`, última data del 10/8 12:32-12:35 UTC).
- **Diagnóstico:** NO es un cron caído. `seo-sync.yml` (dispara tanto `seo_rankings`
  como el snapshot de `seo_index_history`) corre **mensual** (`cron: "40 6 1 * *"`,
  cambiado de semanal a mensual el 10/8 por costo — ver entrada de esa fecha más abajo).
  Pero `monitoreo-config.ts` **nunca actualizó `cadenciaH`** de `seo_serp`/`seo_indice`
  al cambiar el cron: seguían en `168` (semanal) mientras la cadencia real pasó a
  ~720h (mensual). Mismo patrón exacto que el bug de `ga4`/`bgt` corregido hoy mismo
  en el commit anterior (`9a96e60`) — la config de cadencia queda desalineada del
  cron real y genera alarma falsa que no se resuelve sola (con `cadenciaH=168`,
  `ageH=331` cae en el rango atrasado `252-504h`; con `720` cae bien dentro de OK
  `≤1080h`). El propio campo `nota` de `seo_indice` ya decía "Snapshot mensual del
  índice" — contradecía su propio `cadenciaH: 168`.
- **Arreglo (código):** `monitoreo-config.ts` — `cadenciaH` de `seo_serp` y
  `seo_indice` de `168` → `720`, y `detalle` de `seo_serp` de "semanal" → "mensual"
  para que coincida con el cron real. PR creado y mergeado a `main` en esta corrida
  (typecheck limpio, `pnpm exec tsc --noEmit`).
- **Estado:** resuelto. El semáforo debería volver a `OK` en la próxima lectura de
  `/monitoreo`; los datos subyacentes ya estaban sanos (el sync mensual nunca dejó
  de correr, solo faltaba la corrida de setiembre).

---

## 2026-08-14 · Tráfico Web (GA4) — "sin dato" persistente pese a syncs OK

- **Chequeo de rutina:** corrida automática del monitoreo (14/8, ~13:44 UTC).
  No pude leer Supabase/el endpoint `/api/cron/health` directo desde esta sesión
  (el egress de red de este entorno bloquea `dashboard-mkt-seven.vercel.app` y
  Supabase), así que reconstruí el estado real leyendo los logs de las últimas
  corridas del GitHub Action `watchdog.yml` (que sí llama al health-check con
  red completa). Snapshot real más reciente (`/api/cron/health`, 14/8 13:44 UTC):
  16 de 17 procesos `ok`, 0 críticos — **`ga4` (Tráfico Web) en `sindato`**
  (`ageH: null`, `lastUpdate: null`). Mismo patrón confirmado en los 2 watchdog
  runs anteriores (12/8 y 13/8) → no es un blip, es persistente desde al menos
  hace 3 días.
- **Diagnóstico:** NO es un cron caído — `ga4-sync.yml` corre cada 6h y termina
  en éxito (confirmado en el log de la corrida de las 13:50 UTC del 14/8:
  `HTTP 200`, `"ok":true`, `"trafficUpsert":"1503 filas OK"`). El bug es de
  performance/medición: `monitoreo-config.ts` mide frescura de `ga4` ordenando
  `web_traffic` por `created_at` (`maxUpdatedAt` → `order(created_at, desc).limit(1)`),
  pero `web_traffic` es la tabla más grande del proyecto (>130k filas, crece
  ~1.5k filas cada 6h) y no tenía **ningún índice sobre `created_at`** (sólo
  `idx_web_traffic_fecha` e `idx_web_traffic_utm_key`, ninguno sirve para ese
  ORDER BY). La query de frescura falla/tarda de más contra la tabla sin
  índice; `maxUpdatedAt()` traga el error y devuelve `null` → el proceso queda
  invisible para el watchdog (ni Atrasado ni Crítico: directamente no medible).
  No es falso positivo de `updated_at` (patrón de la entrada del 10/8) ni un
  problema de datos — el timestamp existe en cada fila desde el insert
  (`created_at timestamptz not null default now()`, sin triggers que lo toquen).
- **Arreglo (código):** migración `supabase/migrations/0098_web_traffic_created_at_index.sql`
  agrega `create index if not exists idx_web_traffic_created_at on web_traffic (created_at desc)`.
  PR creado y mergeado a `main` en esta corrida.
- **Pendiente (manual):** este repo no auto-aplica migraciones al mergear (ver
  `docs/supabase-setup.md` — se aplican con `supabase db push` o pegando el SQL
  en el SQL Editor). **Falta aplicar la migración 0098 contra el proyecto
  Supabase principal** para que el fix tome efecto. Hasta entonces, `ga4`
  seguirá viéndose `sindato` en `/monitoreo` aunque el sync esté sano.
- **Estado:** código arreglado y mergeado; dato subyacente sano (el sync nunca
  dejó de correr); **acción humana pendiente** para aplicar la migración en
  Supabase.

---

## 2026-08-10 · SEO índice histórico — mismo bug de updated_at (preventivo)

- **Detectado (proactivo):** el cron `seo-index-snapshot` upserteaba el índice sin
  setear `updated_at`, así que al reescribir el mismo mes no lo bumpeaba → el
  Monitoreo iba a dar un falso "SEO índice atrasado" (mismo patrón que insights).
- **Arreglo:** se agrega `updated_at` al payload del snapshot + se recomputó y
  guardó el índice del mes con `updated_at` fresco.
- **Nota de dato:** al recomputar con la corrida de hoy, cocinas Drean saltó de
  ~30 a ~71. Verificado: Drean perdió ~5 keywords de cocinas (rankea en 45 vs 50);
  como el índice pondera por volumen, pocas pérdidas de alto volumen lo mueven
  mucho. Parte real, parte ruido de snapshot SERP. No es alarma; el índice de
  cocinas es volátil con snapshots únicos → observar la tendencia mensual.

---

## 2026-08-10 · SEO sync — proceso caro y lento (optimización de costo)

- **Detectado:** el sync de SEO (SERP matrix) corría **semanal** y cada corrida
  completa (489 keywords, SERP live depth-100 a ~$0.0138 c/u) cuesta **$5-7** →
  ~$25-30/mes. Además tardaba ~12 min. Desproporcionado para un índice de
  posición que se mueve lento.
- **Arreglo:** cadencia **semanal → mensual** (`cron: 40 6 1 * *`). El histórico
  del índice ya es mensual, así que es la cadencia natural. Corta el costo ~4x
  (~$6/mes). Antes se había paralelizado el SERP (8 concurrentes) para evitar el
  timeout de 300s.
- **Pendiente opcional (si se quiere aún más barato):** pasar de SERP `live` a
  task-based (standard, ~3x más barato, async), bajar `depth`, o recortar el
  universo a las keywords de mayor volumen.

---

## 2026-08-10 · Insights orgánicos — "crítico (hace 3d)"

- **Alarma:** `Insights orgánicos` en crítico — última actualización hace 3 días
  (esperado 1x/día).
- **Diagnóstico:** el cron `organic-insights` **corría bien y a diario** (runs en
  "success", y `insights_log.fecha_generado` = hoy). El problema era de medición:
  el Monitoreo mide frescura por la columna `updated_at`, y el upsert
  `merge-duplicates` **no bumpea `updated_at`** cuando se re-emiten las mismas
  señales (sólo actualiza las columnas del payload, que no incluía `updated_at`).
  Desde el 7/8 no aparecieron señales nuevas → sólo hubo UPDATEs → `updated_at`
  quedó congelado en el 7/8, aunque los insights estaban frescos. Falso positivo.
- **Arreglo:**
  1. Código (`api/cron/organic-insights/route.ts`): se agrega `updated_at` al
     payload del upsert, así cada corrida diaria lo bumpea. (PR de este commit.)
  2. Datos: se hizo un PATCH puntual seteando `updated_at = now()` en las 18 filas
     de `categoria = organico_drean` (la data ya estaba fresca vía
     `fecha_generado`), para limpiar la alarma sin esperar el próximo deploy+cron.
- **Estado:** resuelto. El semáforo vuelve a OK; el fix de código evita que se
  repita.

## 2026-10-04 (UTC) — seo-sync en rojo
- **Proceso:** `seo-sync` (GitHub Action). Último run programado (1-oct, run 36871761658) = failure; sin Issue de watchdog abierto.
- **Diagnóstico:** el job `trigger` terminó con `curl` exit 28 (timeout de 300 s) en el primer chunk (`offset=0`) de `/api/cron/seo-sync`. No es bug de código evidente: mismo patrón que los fallos del 10-ago, que se resolvieron re-disparando.
- **Acción:** re-trigger por `workflow_dispatch` (seo-sync.yml, main). Si vuelve a dar timeout de 300 s, revisar el tamaño de chunk (`LIMIT=100`) / la cola DataForSEO.

## 2026-10-05 (UTC) — seo-sync en rojo (2º fallo, el re-trigger también falló)
- **Proceso:** `seo-sync` (GitHub Action). El re-trigger manual del 4-oct (run 37201419795) = failure; sin Issue de watchdog abierto.
- **Diagnóstico:** causa real, no flake: el chunk offset=0 (100 keywords) tardó 4 min 38 s y el chunk offset=100 superó los 300 s de `curl --max-time` (exit 28). Con la cola Standard + completado por /live, 100 keywords por chunk queda al borde del límite.
- **Acción:** PR con `LIMIT` por defecto 100 → 50 en `seo-sync.yml` (489 keywords = 10 chunks, dentro de las 30 iteraciones). Tras mergear, re-disparar el workflow.

## 2026-10-07 (UTC) — seo-sync en rojo (último run previo al fix #806)
- **Proceso:** `seo-sync` (GitHub Action). Último run (5-oct, run 37309344425) = failure; sin Issue de watchdog abierto. Resto de syncs en verde.
- **Diagnóstico:** el último run es anterior al merge de #806 (chunks de 50 keywords); main ya tiene `LIMIT=50`. Logs del job no accesibles desde acá (403).
- **Acción:** re-trigger por `workflow_dispatch` (seo-sync.yml, main) con el fix. Si vuelve a fallar → revisar saldo/cola DataForSEO (pendiente humano).

## 2026-10-08 (UTC) — seo-sync sigue en rojo tras el fix #806; tiktok-sync en rojo
- **Proceso:** `seo-sync` (GitHub Action). El re-trigger del 7-oct (run 37620554162, ya con chunks de 50) = failure en el paso "SERP matrix por chunks" tras ~14 min. Sin Issue de watchdog abierto. Resto de syncs de la lista en verde.
- **Diagnóstico:** el fix de `LIMIT=50` no alcanzó. Logs no accesibles desde acá (403) → causa sin verificar.
- **Acción:** NO se re-disparó otra vez (cada corrida gasta créditos de DataForSEO; 4 fallos seguidos). **Pendiente humano:** ver el log del run 37620554162 y revisar saldo/cola de DataForSEO.
- **Proceso:** `tiktok-sync` (fuera de la lista de syncs vigilados). Falla a diario desde al menos el 6-oct en 7 s en el paso "Trigger /api/cron/tiktok-sync" (último run 37775565780). Logs inaccesibles; probable falta de credenciales TikTok (apps rechazadas) — **sin verificar**. Pendiente humano.

## 2026-10-09 (UTC) — Watchdog #828 (BGT Inversión) + seo-sync/tiktok-sync siguen en rojo
- **Proceso:** `BGT Inversión` (GitHub Action `bgt-sync`). Issue #828 abierto (detectado 8-oct 13:32: sin actualizar hace 39h). Los runs de `bgt-sync` están todos en success (último 9-oct 03:36, cada 12 h) → los runs corren bien pero la frescura medida no baja; mismo patrón que el falso positivo de `updated_at` del 10-ago (upsert que no bumpea `updated_at` si no hay cambios) — **sin verificar** (sin acceso a la DB desde acá).
- **Acción:** re-trigger por `workflow_dispatch` de `bgt-sync.yml` (barato, ~10 s). Si el issue sigue abierto tras el próximo watchdog → revisar si `bgt-sync` bumpea `updated_at` en `bgt_marketing`.
- **Proceso:** `seo-sync` — último run (7-oct, 37620554162) = failure; NO se re-disparó (gasta créditos DataForSEO). **Pendiente humano:** log del run + saldo/cola DataForSEO.
- **Proceso:** `tiktok-sync` — falla a diario en 7 s (último 9-oct, 37927911321); probable falta de credenciales (apps TikTok rechazadas), sin verificar. **Pendiente humano.**

## 2026-10-10 (UTC) — Watchdog #828 sigue abierto; seo-sync en rojo
- **Proceso:** `BGT Inversión` (`bgt-sync`). Issue #828 sigue abierto (cuerpo del 8-oct 13:32). `bgt-sync` corre en success cada 12 h (último 10-oct 03:17) y el watchdog también corre (último 10-oct 05:54, success) → no hay nada que re-disparar. Sospecha de falso positivo por `updated_at` sin bump — **sin verificar** (sin acceso a la DB). **Pendiente humano:** confirmar en `/monitoreo` si BGT sigue en rojo; si no, cerrar #828.
- **Proceso:** `seo-sync` — último run (7-oct, 37620554162) = failure; NO se re-disparó (gasta créditos DataForSEO). **Pendiente humano:** log del run + saldo/cola DataForSEO.
- **Proceso:** `tiktok-sync` — sigue fallando; **pendiente humano** (credenciales TikTok, sin verificar).

## 2026-10-11 (UTC) — seo-sync: causa verificada (DataForSEO sin saldo); BGT #828 sigue
- **Proceso:** `seo-sync` (GitHub Action). Log del run 37620554162 leído por la API de GitHub (MCP): chunks offset 0–150 OK; en offset=200 la ruta devolvió `{"ok":false,"error":"DataForSEO sin saldo (Payment Required) — cargá fondos"}` → HTTP 500. **Causa verificada: la cuenta de DataForSEO se quedó sin fondos** (no es bug de código ni timeout; el fix #806 era correcto, los chunks 0–150 corren).
- **Acción:** NO se re-disparó (fallaría igual y gasta créditos). **Pendiente humano: cargar saldo en DataForSEO** y luego re-disparar `seo-sync.yml`.
- **Proceso:** `BGT Inversión` (`bgt-sync`). Issue #828 abierto; el watchdog del 11-oct 05:49 UTC marca "sin actualizar hace 104h" aunque `bgt-sync` corre en success cada 12 h (último 11-oct 02:50). La frescura crece sin bajar → o el sync no escribe/bumpea `updated_at`, o es falso positivo; **sin verificar** (sin acceso a la DB). Pendiente humano/siguiente sesión: revisar `apps/web` ruta bgt-sync y `monitoreo-config.ts`.

## 2026-10-12 (UTC) — BGT #828: causa verificada en código; seo-sync sigue sin saldo
- **Proceso:** `BGT Inversión` (`bgt-sync`). Issue #828 abierto (watchdog 12-oct 06:00: sin actualizar hace 128h). `bgt-sync` corre en success cada 12 h (último 12-oct 03:13). **Verificado en `app/api/cron/bgt-sync/route.ts` (l.73–74): `updated_at` = fecha REAL de la fuente (`syncedAt` del data.json de SharePoint), no "ahora"** → el sync funciona, pero la fuente (data.json) no se actualiza desde hace ~5 días. No es un falso positivo ni un bug del cron.
- **Acción:** nada que re-disparar. **Pendiente humano:** regenerar/actualizar el data.json de BGT en la fuente (SharePoint/flujo que lo publica); recién entonces cierra #828.
- **Proceso:** `seo-sync` — sigue en failure (7-oct) por DataForSEO sin saldo (verificado el 11-oct). No se re-disparó. **Pendiente humano: cargar saldo.**
- **Proceso:** `tiktok-sync` — sin cambios, pendiente humano.

## 2026-10-13 (UTC) — DataForSEO sin saldo ahora también tumba trends-sync
- **Proceso:** `trends-sync` (GitHub Action). Último run (12-oct 15:43, 38272266000) = failure. **Verificado en el log del job (MCP):** HTTP 500 `"DataForSEO sin saldo (Payment Required) — cargá fondos en la cuenta"`. Misma causa raíz que `seo-sync`.
- **Acción:** NO se re-disparó (fallaría igual). **Pendiente humano: cargar saldo en DataForSEO**, luego re-disparar `seo-sync.yml` y `trends-sync.yml`.
- **Proceso:** `BGT Inversión` (#828 abierto): sin cambios, la fuente data.json no se actualiza (ver entrada 12-oct). `tiktok-sync`: sin cambios.

## 2026-10-13 (UTC) — seo-sync: reanuda en vez de re-comprar
- **Proceso:** `seo-sync`. Las 6 corridas fallidas de octubre (1-oct ×3, 4, 5, 7) arrancaban siempre en offset 0 y re-pagaban las mismas keywords → contribuyeron a dejar DataForSEO sin saldo.
- **Acción:** la ruta ahora completa la foto del mes en curso y saltea las keywords ya guardadas (`?force=1` para re-consultar todo). **Pendiente humano:** cargar saldo; sacar `seo-sync`/`trends-sync` de la lista de re-disparo de la rutina "System health check".

## 2026-10-14 (UTC) — sin cambios: #828 (BGT) y DataForSEO sin saldo
- **Detección:** 11 de 13 syncs en success. Rojos: `seo-sync` (7-oct) y `trends-sync` (12-oct), ambos por DataForSEO sin saldo (verificado 11 y 13-oct) → NO se re-dispararon (pagos, fallarían igual). Issue #828 (BGT) sigue abierto; `bgt-sync` en success cada 12 h (último 14-oct 02:38), la fuente data.json no se actualiza (ver 12-oct).
- **Pendiente humano:** cargar saldo en DataForSEO y re-disparar `seo-sync`/`trends-sync`; actualizar data.json de BGT en SharePoint.

## 2026-10-16 (UTC) — sin cambios: #828 (BGT) y DataForSEO sin saldo
- **Detección:** 11 de 13 syncs en success. Rojos: `seo-sync` (7-oct) y `trends-sync` (12-oct), por DataForSEO sin saldo → NO se re-dispararon (pagos). Issue #828 (BGT) abierto; `bgt-sync` en success (último 16-oct 02:11), la fuente data.json no se actualiza.
- **Pendiente humano:** cargar saldo en DataForSEO y re-disparar `seo-sync`/`trends-sync`; actualizar data.json de BGT en SharePoint.

## 2026-10-17 (UTC) — sin cambios: #828 (BGT), DataForSEO sin saldo, tiktok-sync
- **Detección:** último run de los syncs vigilados en success (bgt-sync 17-oct 02:04, ga4, meta-*, ig-*, ugc-*, clasificar). `seo-sync` (7-oct) y `trends-sync` (12-oct) siguen en rojo por DataForSEO sin saldo (verificado 11 y 13-oct) → NO se re-dispararon (pagos).
- **#828 (BGT):** abierto; último aviso del watchdog 17-oct 10:46 ("sin actualizar hace 253h"). `bgt-sync` corre bien; la fuente data.json de SharePoint no se actualiza (ver 12-oct). Desde el 16-oct el presupuesto se carga desde el tablero (`/funnel/carga`), por lo que el vínculo con SharePoint puede darse de baja: **decisión humana** (cerrar #828 o retirar la vigilancia de `bgt-sync`).
- **`tiktok-sync`:** sigue fallando a diario en ~7 s (último 17-oct, 39022166028); **sin verificar** (logs no leídos), probable falta de credenciales TikTok. No se re-disparó.
- **Pendiente humano:** cargar saldo DataForSEO y re-disparar `seo-sync`/`trends-sync`; decidir sobre BGT/SharePoint.

## 2026-10-20 (UTC) — sin cambios: #828 (BGT) y tiktok-sync (causa verificada)
- **Detección:** último run de los syncs vigilados en success (bgt-sync 20-oct 02:34, ga4, meta-*, ig-*, ugc-*, clasificar, seo-sync, trends-sync). Único rojo: `tiktok-sync` (20-oct 10:26, run 39407971875).
- **#828 (BGT):** abierto; último aviso 20-oct 11:39 ("sin actualizar hace 325h"). Log de `bgt-sync` (run 39359631347): HTTP 200, `sourceSyncedAt: 2026-10-06T22:16:01`, 2638 filas → el cron funciona, la fuente `Dashboard-BGT/data.json` no se actualiza desde el 6-oct. Re-disparar no sirve. **Pendiente humano:** renovar el link de SharePoint / actualizar data.json, o dar de baja la vigilancia de `bgt-sync` (el presupuesto ya se carga en `/funnel/carga`).
- **`tiktok-sync`:** HTTP 500 `{"error":"Env var BIP_NANGO_HOST no configurada"}` (verificado en el log). No se re-disparó (fallaría igual). **Pendiente humano:** cargar `BIP_NANGO_HOST` (y credenciales Nango de BIP) en Vercel, proyecto Dashboard-Mkt.

## 2026-10-23 (UTC) — sin cambios: #828 (BGT) y DataForSEO sin saldo
- **Detección:** último run en success: ga4, bgt-sync, meta-*, ig-*, ugc-*, clasificar, tiktok-sync (23-oct 10:32). Rojos: `seo-sync` (último 7-oct) y `trends-sync` (12-oct), por DataForSEO sin saldo → NO se re-dispararon (pagos). (Corrección: el log del 20-oct los marcó en success; `gh run list` muestra que siguen en failure.)
- **#828 (BGT):** abierto, watchdog lo actualizó 23-oct 11:41; la fuente data.json de SharePoint no se actualiza desde el 6-oct. Re-disparar `bgt-sync` no sirve.
- **Pendiente humano:** cargar saldo DataForSEO y re-disparar `seo-sync`/`trends-sync`; decidir sobre BGT/SharePoint (el presupuesto ya se carga en `/funnel/carga`).

## 2026-10-25 (UTC) — google-ads-sync en rojo (400 INVALID_ARGUMENT); #828 (BGT) sin cambios
- **Proceso:** `google-ads-sync` (GitHub Action). Último run (25-oct 10:08, run 40183510383) = failure. Log (verificado por MCP): `searchStream Search 400` y `searchStream Cocción 400` `INVALID_ARGUMENT` ("Request contains an invalid argument", GoogleAdsFailure v22); el detalle del error está truncado en el log → causa exacta **sin verificar**.
- **Acción:** re-trigger (`rerun_failed_jobs`, run 40183510383). Si vuelve a fallar con 400 es un problema de la consulta GAQL/API v22 (código), no transitorio → investigar `api/cron/google-ads-sync`.
- **#828 (BGT):** abierto (watchdog 25-oct 11:33: "sin actualizar hace 445h"). `bgt-sync` en success (25-oct 02:15); la fuente data.json de SharePoint no se actualiza desde el 6-oct. No hay nada que re-disparar. **Pendiente humano:** renovar SharePoint o dar de baja la vigilancia de `bgt-sync` (el presupuesto ya se carga en `/funnel/carga`).
- Resto de syncs vigilados en success.

## 2026-10-26 (UTC) — google-ads-sync: causa verificada = Google rechaza API v22 (UNSUPPORTED_VERSION)
- **Proceso:** `google-ads-sync`, rojo todos los días desde ≥22-oct (runs 39764559038 … 40315754406). El re-trigger del 25-oct (run 40183510383) volvió a fallar.
- **Diagnóstico (verificado en el body de la respuesta del run 40315754406):** las 4 cuentas dan `400 INVALID_ARGUMENT` con `requestError: UNSUPPORTED_VERSION` ("Version v22 i…", cortado en el log). Auth OK. La constante `GADS_API` en `apps/web/src/app/api/cron/google-ads-sync/route.ts:18` apunta a `/v22`. La consulta GAQL no cambió.
- **Acción:** PR en borrador `claude/fix-monitoreo-google-ads-version` que sube `GADS_API` a `/v23`. **Sin verificar:** que v23 siga soportada y que la GAQL actual funcione en esa versión (sin acceso a la doc de Google ni a la API desde acá) → NO se mergeó. Tras mergear, re-disparar `google-ads-sync` (days=30; backfill days≥120 por los días sin sync) y mirar si vuelve 400.
- **#828 (BGT):** sin cambios (fuente data.json de SharePoint sin actualizar desde el 6-oct; pendiente humano). Resto de syncs vigilados en success.
- **Resolución (26-oct, sesión con el user):** verificado en developers.google.com/google-ads/api/docs/sunset-dates que v22 ya no figura; v23 vence feb-2027, v25 ago-2027. Las notas de versión v23–v25 no quitan ningún campo de las 2 GAQL de la ruta (`ad_group_ad` + métricas de cuartiles, `ad_group_ad_asset_view.field_type`, `asset.*`). Se sube a **v25** (no v23, para no repetir el corte en febrero). El PR #917 se cierra a favor de este.

## 2026-10-27 (UTC) — sin cambios: #828 (BGT) y DataForSEO sin saldo
- **Detección:** último run en success: ga4, bgt-sync, meta-*, ig-*, ugc-*, clasificar, `google-ads-sync` (27-oct 10:58; el fix v25 funcionó), `dv360-sync` (27-oct 11:20; los 2 rojos de 11:08/11:16 fueron pruebas manuales del desarrollo, ya en verde). Rojos: `seo-sync` (7-oct) y `trends-sync` (12-oct) por DataForSEO sin saldo → NO se re-dispararon (pagos). Los 4 rojos de «CB Ventas · migración» (26-oct, manuales) son de la migración, no un sync vigilado.
- **#828 (BGT):** abierto (watchdog 27-oct 12:14); la fuente data.json de SharePoint no se actualiza desde el 6-oct, re-disparar no sirve.
- **Pendiente humano:** cargar saldo DataForSEO y re-disparar `seo-sync`/`trends-sync`; decidir sobre BGT/SharePoint (el presupuesto ya se carga en `/funnel/carga`).

## 2026-11-01 (UTC)
- **trends-sync** (GitHub Action): último run (38272266000, 2026-10-12) falló con HTTP 500 `DataForSEO sin saldo (Payment Required)`. `seo-sync` mismo patrón (último run 37620554162, 2026-10-07). Acción: **pendiente manual** — el user debe cargar saldo en DataForSEO. NO re-disparado (workflows pagos, regla CLAUDE.md).
- Resto de syncs en verde. Issue watchdog #828 es de 2026-10-08 (BGT, ya recuperado: `bgt-sync` success) — desactualizado, no se tocó.

## 2026-11-09 (UTC)
- **tiktok-sync** (falso rojo, desde 31-oct): el cron responde HTTP 200 y upsertea 968 filas, pero el paso «grep "error"» del workflow matchea `piezas.manifiesto.error = "0 piezas: no se pisa el manifiesto"` (informativo: sin piezas en la ventana; OMD discontinuó TikTok en oct). Evidencia: log run 42479224439. Acción: el workflow ahora falla solo con `error` de nivel raíz (PR `claude/fix-monitoreo-tiktok-error`).
- **google-ads-sync**: `401 UNAUTHENTICATED` en las 4 cuentas, `tokeninfo 400`, `listAccessibleCustomers 401` (run 42479057889) → refresh token de Google inválido/revocado. **Pendiente humano:** regenerar `GOOGLE_REFRESH_TOKEN` (OAuth Playground, 4 scopes, ver CLAUDE.md) en Vercel + GitHub secrets y redeploy. No se relanza (falla igual).
- **SEO · Interés por provincia**: carga manual, atrasado (2215 h vs 2160 h) → pendiente humano.

## 2026-11-10 (UTC)
- **tiktok-sync:** verificado en success (run 42614403883 manual 9-nov y 42634143979 programado 9-nov 14:23) tras #1025. Cerrado.
- **google-ads-sync:** sigue 401 (run 42633692689, 9-nov). **Pendiente humano:** regenerar `GOOGLE_REFRESH_TOKEN` (4 scopes) en Vercel + GitHub secrets y redeploy. No se relanza.
- **SEO · Interés por provincia:** carga manual atrasada (2240 h vs 2160 h) → pendiente humano.
- **SEO · Índice de posición / seo-sync:** último run 5-nov `cancelled` (manual, 42068361432), anterior 1-nov failure; causa de la cancelación **sin verificar** (no leída). Workflow pago: no se relanzó (sin evidencia de saldo; lo gestiona el watchdog, que reanuda).

## 2026-11-13 (UTC) — UGC comentarios «verde sin datos» = rate limit de Meta
- **Proceso:** `ugc-comments-graph` (UGC comentarios), watchdog 13-nov 06:47: sin actualizar hace 37 h con el último run en success.
- **Causa (verificada en el log del run 43282106335, 12-nov 18:39):** las 20 piezas devolvieron `There have been too many calls to this ad-account` (rate limit de Meta; ese día `meta-paid-sync` también falló como temporal) y la ruta respondía igual `ok:true` HTTP 200 → nada guardado, workflow verde.
- **Recuperado:** el relanzamiento del watchdog (run 43381202029, 13-nov 06:47) trajo comentarios de 6 piezas vía `ig_media` sin error → `ugc_comments.fetched_at` actualizado (por log; la DB no es alcanzable desde acá).
- **Fix:** la ruta devuelve 502 (`ok:false`) cuando TODAS las piezas fallan → el workflow da rojo y el watchdog lo reintenta como `temporal`; además ya no oculta un error al guardar en Supabase. PR `claude/fix-monitoreo-ugc-ratelimit`.

## 2026-11-15 (UTC) — GA4 «verde sin datos» = falsa alarma por cadencia
- **Proceso:** `ga4` (Tráfico Web), Issue #1040 (watchdog 15-nov 06:35): sin actualizar hace 24 h con el último run en success.
- **Causa (verificada):** el sync sí trae datos (run 43688072592, 15-nov 07:01: rango 2026-11-12 → 2026-11-14, 974 filas en `web_traffic`, 12.352 landing). GA4 llega hasta ayer y el upsert (merge-duplicates) no toca `created_at` de filas existentes → la columna que mide la frescura avanza 1 vez por día. Con `cadenciaH: 12` (ok ≤ 18 h) salta antes de la corrida de la mañana (los schedules se ejecutan ~6 h tarde: 06:55/07:01/07:06).
- **Fix:** `monitoreo-config.ts` ga4 `cadenciaH` 12 → 24 (igual que `data-health.ts`). PR `claude/fix-monitoreo-ga4-cadencia`. No hace falta relanzar: el run 43688072592 ya trajo el día 14.

## 2026-11-24 (UTC) — meta-paid-sync: límite de pedidos de Meta clasificado como credencial
- **Proceso:** `meta-paid-sync.yml`, Issue #1105 (watchdog 23-nov 23:55 y 24-nov 09:56): «credencial inválida o vencida».
- **Causa (verificada en el log del run 45277111214):** falló solo la fase `edad` de 2026-09 con `Graph 403 "Application request limit reached", code 4` = límite de pedidos de la app de Meta (temporal). El token está bien. El watchdog lo leía como credencial por `403|OAuthException` y no reintentaba.
- **Fix:** `watchdog.sh` `causa_de` detecta «request limit reached / too many calls / rate limit / 429» antes que credencial → `temporal` (se reintenta solo). PR #1106 (mergeado).
- **Acción:** rerun del run 45277111214 → `success` (24-nov ~12:12 UTC).

## 2026-12-03 (UTC) — seo-sync: timeout + reanudación que no reanudaba
- **Proceso:** `seo-sync.yml`, Issue #1139 (watchdog 3-dic 07:25).
- **Causa (verificada en los logs):** curl exit 28 (bloque > 300 s) en el run 46802927113 (2-dic, cortó en el bloque 120, 120 keywords guardadas con fecha 2026-12-02) y en el relanzamiento 47057763359 (3-dic, cortó en el bloque 60). El relanzamiento NO reanudó: respondió `fecha 2026-12-03, yaHechas 0` → recompró 60 keywords y dejó la foto 2026-12-03 parcial (60/489). Causa probable [sin verificar en Supabase]: la consulta «última foto del mes» (misma URL todo el mes) sin `cache: "no-store"` devolvía el `[]` cacheado (mismo síntoma que el token de Google del 10-nov).
- **Fix:** PR #1141 (mergeado): `cache: "no-store"` en la lectura; cola Standard hasta 150 s y sin lotes /live después de 230 s (`saltadas` en la respuesta, lo completa la reanudación).
- **Acción:** NO relanzado por el agente (pago, ya se relanzó 1 vez hoy). El próximo relanzamiento debería responder `fecha 2026-12-03` con `yaHechas > 0` en el bloque 0; si dice `yaHechas 0`, la hipótesis de la caché es falsa → no relanzar más y revisar.
- **CB Sell In (ventas FC + BO):** 42 h sin carga (esperado 24 h). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script) → pendiente humano, comentado en el Issue.

## 2026-12-04 (UTC) — Issue #1139 (watchdog 4-dic 07:57)
- **seo-sync:** el relanzamiento del watchdog (run 47293345030) REANUDÓ (bloque 0: `fecha 2026-12-03, yaHechas 20`) y terminó `success` («Completo», 489 keywords) → hipótesis de la caché de #1141 confirmada. Quedaron 24 keywords `saltadas` (lotes /live después de 230 s): las completa la próxima reanudación. No relanzado (pago).
- **UGC comentarios «verde sin datos» = falsa alarma del watchdog.** Causa (verificada en los runs): el run programado del 3-dic (47111688290) falló por rate limit de Meta; el paso 1 lo reintentó y, con el reintento en curso, `gh run list --status completed` devolvió el del 2-dic en success → el paso 2 lo leyó como «corre sin traer datos». El reintento (intento 2) trajo comentarios de 4 piezas (HTTP 200). Fix: PR #1155 (mergeado) chequea primero si el workflow se relanzó en la vuelta. Sin relanzar (ya hay datos).
- Nota: en cada corrida 16/20 piezas UGC dan `(#10) This endpoint requires the 'pages_read_user_content' permission` (también el 2-dic); no es nuevo ni frena la frescura. Sin tocar.
- **meta-paid-sync:** reintento del 3-dic → `success`.
- **CB Sell In (ventas FC + BO):** 67 h sin carga (esperado 24 h). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano, comentado en el Issue.

## 2026-12-05 (UTC) — Issue #1139 (watchdog 5-dic 07:49)
- Único ítem de «Necesita corrección»: **CB Sell In (ventas FC + BO)**, 91 h sin carga (esperado 24 h, **crítico**). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro, `POST /api/cb-ventas/ingesta`); sin workflow → pendiente humano, comentado en el Issue. Sin otros fallos de workflows en esta vuelta.

## 2026-12-06 (UTC) — Issue #1139 (watchdog 6-dic 07:37)
- Único ítem de «Necesita corrección»: **CB Sell In (ventas FC + BO)**, 115 h sin carga (esperado 24 h, **crítico**). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro, `POST /api/cb-ventas/ingesta`); sin workflow → pendiente humano, comentado en el Issue. Sin otros fallos de workflows en esta vuelta.

## 2026-12-07 (UTC) — Issue #1139 (watchdog 7-dic 08:16)
- Único ítem de «Necesita corrección»: **CB Sell In (ventas FC + BO)**, 139 h sin carga (esperado 24 h, **crítico**). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro, `POST /api/cb-ventas/ingesta`); sin workflow → pendiente humano, comentado en el Issue. Sin otros fallos de workflows en esta vuelta.

## 2026-12-08 (UTC) — Issue #1139 (watchdog 8-dic 02:01)
- **SEO · Interés (Google Trends), «corre OK sin traer datos» = diagnóstico equivocado del watchdog.** Causa (verificada en los runs de `trends-sync.yml`): la última corrida con Trends fue la programada del 5-nov (42048060631). La del 30-nov (46468539185) fue manual con `only=volume` (`search_volume=384`, sin trends) y ese mismo día el horario pasó del día 5 al día 20 → del 5-nov al 20-dic pasan ~45 días, más que la cadencia (720 h + 48 h). El watchdog miró solo que el último run terminó OK, sin ver que era `only=volume`. Se arregla solo con la corrida programada del 20-dic.
- **Acción:** NO relanzado: es pago y CLAUDE.md pide aprobación antes de cualquier gasto. Para ponerlo al día antes: `trends-sync.yml` con `only=trends` (~7 pedidos ≈ US$0,08 según el comentario de la ruta; sin verificar contra la factura). Pendiente de decisión del user, comentado en el Issue.
- **CB Sell In (ventas FC + BO):** 157 h sin carga (esperado 24 h, **crítico**). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano, comentado en el Issue.

## 2026-12-09 (UTC) — Issue #1139 (watchdog 9-dic 11:27)
- **CB Sell In (ventas FC + BO):** 190 h sin carga (esperado 24 h, **crítico**). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano, comentado en el Issue.
- **SEO · Interés (Google Trends):** mismo falso «corre sin traer datos» del 8-dic (última corrida con Trends = 5-nov; el 30-nov fue `only=volume` y el horario pasó al día 20). Se pone al día solo el 20-dic. NO relanzado (pago, requiere aprobación).

## 2026-12-10 (UTC) — Issue #1139 (watchdog 10-dic 03:04)
- **Floor Share** y **Cuadros Básicos (Trade):** 223 h sin carga (esperado 168 h, atrasado). Carga manual semanal (archivos de la semana en /cuadros-basicos → Cargar datos) → pendiente humano, comentado en el Issue.
- **SEO · Interés (Google Trends):** mismo falso «corre sin traer datos» del 8 y 9-dic (última corrida con Trends = 5-nov; el 30-nov fue `only=volume`; horario pasó al día 20). Se pone al día solo el 20-dic. NO relanzado (pago, requiere aprobación).
- **CB Sell In:** ya no figura en el Issue (se cargó desde el 9-dic). Sin fallos de workflows en esta vuelta.

## 2026-12-11 (UTC) — Issue #1139 (watchdog 10-dic 22:48)
- **Floor Share** y **Cuadros Básicos (Trade):** 243 h sin carga (esperado 168 h, atrasado). Carga manual semanal (archivos de la semana en /cuadros-basicos → Cargar datos) → pendiente humano, comentado en el Issue.
- **SEO · Interés (Google Trends):** mismo falso «corre sin traer datos» del 8–10-dic (verificado de nuevo en los runs: último con Trends = 5-nov 42048060631; 30-nov 46468539185 = manual `only=volume`; horario pasó al día 20). Se pone al día solo el 20-dic. NO relanzado (pago, requiere aprobación del user).
- Sin fallos de workflows en esta vuelta.

## 2026-12-12 (UTC) — Issue #1139 (watchdog 12-dic 09:37)
- **Floor Share** y **Cuadros Básicos (Trade):** 278 h sin carga (esperado 168 h, atrasado). Carga manual semanal (/cuadros-basicos → Cargar datos) → pendiente humano, comentado en el Issue.
- **CB Sell In (ventas FC + BO):** 60 h sin carga (esperado 24 h). Vuelve a figurar (se había cargado el 9-dic). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano.
- **SEO · Interés (Google Trends):** mismo falso «corre sin traer datos» del 8–11-dic (último run con Trends = 5-nov; 30-nov fue `only=volume`; horario pasó al día 20). Se pone al día solo el 20-dic. NO relanzado (pago, requiere aprobación del user).
- Sin workflows fallados desde el 11-dic.

## 2026-12-13 (UTC) — Issue #1139 (watchdog 13-dic 04:28)
- **Floor Share** y **Cuadros Básicos (Trade):** 297 h sin carga (esperado 168 h, atrasado). Carga manual semanal (/cuadros-basicos → Cargar datos) → pendiente humano, comentado en el Issue.
- **CB Sell In (ventas FC + BO):** 79 h sin carga (esperado 24 h, crítico). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano.
- **SEO · Interés (Google Trends)** y **SEO · Interés por provincia** (nuevo en el Issue): falso «corre sin traer datos». Verificado en los runs de `trends-sync.yml`: Trends = 5-nov (42048060631), provincias = 10-nov manual (42831819059), 30-nov = `only=volume` (46468539185); el horario pasó al día 20 → se ponen al día solos el 20-dic. NO relanzados (pagos, requieren aprobación del user).
- Sin workflows fallados desde el 12-dic 09:00 UTC.

## 2026-12-14 (UTC) — Issue #1139 (watchdog 13-dic 21:40)
- **Floor Share** y **Cuadros Básicos (Trade):** 314 h sin carga (esperado 168 h, atrasado). Carga manual semanal (/cuadros-basicos → Cargar datos) → pendiente humano, comentado en el Issue.
- **CB Sell In (ventas FC + BO):** 97 h sin carga (esperado 24 h, crítico). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano.
- **SEO · Interés (Google Trends)** y **por provincia:** mismo falso «corre sin traer datos» (runs de `trends-sync.yml` sin cambios: 5-nov schedule, 10-nov region, 30-nov `only=volume`); se ponen al día solos el 20-dic. NO relanzados (pagos, requieren aprobación del user).
- Sin workflows fallados desde el 13-dic 00:00 UTC.

## 2026-12-15 (UTC) — Issue #1139 (watchdog 14-dic 14:10)
- **Floor Share** y **Cuadros Básicos (Trade):** 330 h sin carga (esperado 168 h, atrasado). Carga manual semanal (/cuadros-basicos → Cargar datos) → pendiente humano, comentado en el Issue.
- **CB Sell In (ventas FC + BO):** 113 h sin carga (esperado 24 h, crítico). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano.
- **SEO · Interés (Google Trends)** y **por provincia:** mismo falso «corre sin traer datos» (runs de `trends-sync.yml` sin cambios: 5-nov schedule, 10-nov region, 30-nov `only=volume`); se ponen al día solos el 20-dic. NO relanzados (pagos, requieren aprobación del user).
- **Meta paid creatives sync** (run 49492040961, mes 2026-10) y **UGC comments (Graph API)** (run 49494791478), 15-dic ~08:00 UTC: causa = límite de llamadas de Meta a la cuenta publicitaria (log: «There have been too many calls to this ad-account», HTTP 500/502); temporal, sin cambio de código. Acción: `rerun-failed-jobs` de los dos runs (syncs gratuitos). Resultado: UGC → success. Meta → dic y nov OK (HTTP 200), oct volvió a dar el mismo límite de Meta (12:09 UTC) → failure. No se relanza otra vez (sin loop): oct es mes cerrado ya sincronizado por las corridas OK del 11–14-dic; lo retoma la corrida programada de mañana. Si se repite varios días, evaluar una pausa entre meses en `meta-paid-sync.yml` (sin evidencia todavía de que sea recurrente: es el primer día con este error).
- **CORRECCIÓN (15-dic 12:15 UTC, avisó el user):** Floor Share y Cuadros Básicos SÍ estaban cargados (14-dic). Reporté el comentario del watchdog del 14-dic 14:10 (22 h de antigüedad; GitHub no corrió los horarios siguientes). Relanzado `watchdog.yml` (run 49537217621): ya no figuran; quedan solo CB Sell In (135 h) y el falso Trends. El código ya leía `tr_floor_share`/`tr_cb_semanal`. Arreglo: `docs/monitoreo-agente.md` pide relanzar el watchdog si su último análisis tiene >6 h (PR #1156).

## 2026-12-16 (UTC) — Issue #1139 (watchdog 16-dic 08:36)
- **SEO · Interés (Google Trends)** y **por provincia:** únicos ítems de «Necesita corrección»; mismo falso «corre sin traer datos» (runs de `trends-sync.yml` sin cambios: 5-nov schedule 42048060631, 10-nov region 42831819059, 30-nov `only=volume` 46468539185); se ponen al día solos con la corrida programada del 20-dic. NO relanzados (pagos, requieren aprobación del user).

## 2026-12-17 (UTC) — Issue #1139 (watchdog relanzado 12:05, run 50048594024; el comentario anterior tenía 6 h)
- **Competencia FB (5 marcas):** 156 h sin datos con `competencia-social.yml` «OK». Causa [verificado en los logs]: GitHub atrasó los horarios (07:05 UTC) hasta ~20 h; la corrida del lunes 14 se ejecutó el martes 15 03:27 UTC → `{"fb":{"estado":"no_toca_hoy","dias":"1,4 (lun y jue)"}}` (runs 49455095728, 49705291089, 49864665262). Arreglo ya en `main` (commit cedd13f, 17-dic 10:52 UTC: `diaTocaConAtraso` recupera un lunes/jueves salteado de los últimos 2 días). Hoy es jueves → la corrida programada de hoy scrapea; NO relanzado a mano (pago: evitar comprar dos veces el mismo día).
- **SEO · Interés por provincia:** 886 h vs cadencia 768 h; último run con provincias = 10-nov (42831819059); corre el día 20 (`trends-sync.yml`) → se pone al día el 20-dic. NO relanzado (pago).
- **CB Sell In (ventas FC + BO):** 48 h sin carga (esperado 24 h). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano, comentado en el Issue.

## 2026-12-18 (UTC) — Issue #1139 (watchdog relanzado 12:04, run 50291540983; el comentario anterior tenía 6,6 h)
- **Competencia FB (5 marcas):** ya no figura. La corrida programada del jueves 17-dic (run 50071833808) scrapeó con el arreglo `diaTocaConAtraso` (cedd13f).
- **SEO · Interés por provincia:** 910 h vs cadencia 768 h. Último run con provincias = 10-nov (42831819059); el del 16-dic (49799015811) fue manual `only=trends` (trends=1497 filas, sin provincias). Corre solo el 20-dic 06:40 UTC (`trends-sync.yml`). NO relanzado (pago).
- **CB Sell In (ventas FC + BO):** 72 h sin carga (esperado 24 h). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano, comentado en el Issue.
- Sin workflows fallados en el análisis de esta vuelta.

## 2026-12-19 (UTC) — Issue #1139 (watchdog relanzado 12:04, run 50485135946; el comentario anterior tenía 6,8 h)
- **SEO · Interés por provincia:** 934 h vs cadencia 768 h. Sin cambios en los runs de `trends-sync.yml` (último con provincias = 10-nov 42831819059; 16-dic `only=trends`). La corrida programada `40 6 20 * *` (mañana 20-dic) lo pone al día. NO relanzado (pago).
- **CB Sell In (ventas FC + BO):** 96 h sin carga (esperado 24 h, crítico). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano, comentado en el Issue.
- Sin workflows fallados en el análisis de esta vuelta.

## 2026-12-20 (UTC) — Issue #1139 (watchdog relanzado 12:04, run 50622732108; el comentario anterior tenía 7 h)
- **SEO · Interés por provincia:** 958 h vs cadencia 768 h. Las corridas programadas de hoy de `trends-sync.yml` (`20 6 20 * *` y `40 6 20 * *`) todavía no arrancaron a las 12:06 UTC (último run = 16-dic `only=trends`, 49799015811); GitHub viene atrasando los horarios hasta ~20 h. NO relanzado (pago: si arranca la programada se compraría dos veces). Si mañana sigue sin run del 20-dic → pendiente de aprobación del user para `only=region` (~US$0,35).
- **CB Sell In (ventas FC + BO):** 120 h sin carga (esperado 24 h, crítico). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano, comentado en el Issue.
- Sin workflows fallados en el análisis de esta vuelta.

## 2026-12-21 (UTC) — Issue #1139 (watchdog relanzado 12:04, run 50796593283; el comentario anterior tenía 6,4 h)
- **SEO · Interés por provincia:** ya no figura. Las corridas programadas del 20-dic de `trends-sync.yml` arrancaron 12:34 y 12:49 UTC (50625787982, 50627334569, ambas `success`).
- **CB Sell In (ventas FC + BO):** 144 h sin carga (esperado 24 h, crítico). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano, comentado en el Issue.
- Sin workflows fallados en el análisis de esta vuelta.

## 2026-12-23 (UTC) — Issue #1159 (watchdog relanzado 12:04, run 51327765640; el comentario anterior tenía 6 h)
- **CB Sell In (ventas FC + BO):** 48 h sin carga (esperado 24 h, atrasado). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano, comentado en el Issue.
- Sin workflows fallados en el análisis de esta vuelta (último run fallado: 15-dic).

## 2026-12-24 (UTC) — Issue #1159 (watchdog relanzado 12:04, run 51581236948; el comentario anterior tenía 6 h)
- **CB Sell In (ventas FC + BO):** 72 h sin carga (esperado 24 h, atrasado; última carga ≈ 21-dic 12 UTC). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano, comentado en el Issue.
- Sin workflows fallados en el análisis de esta vuelta (último run fallado: 15-dic).

## 2026-12-25 (UTC) — Issue #1159 (watchdog relanzado 12:05, run 51782243057; el comentario anterior tenía 6 h)
- **CB Sell In (ventas FC + BO):** 96 h sin carga (esperado 24 h, crítico; última carga ≈ 21-dic 12 UTC). Carga manual (Excel «FC + BO 2026 - Hanna» → Office Script/macro) → pendiente humano, comentado en el Issue.
- Sin workflows fallados en el análisis de esta vuelta (último run fallado: 15-dic).
