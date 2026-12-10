# Video demo · 50 s · 16:9 · marca BIP

Video de producto (sin personas) que recorre el ciclo completo del modelo estratégico:
**objetivos → KPIs → pesos → metas mensuales → seguimiento real vs meta → insights →
optimización → recalibración anual**, mostrando el cursor y la escritura real en los formularios.

Cierre: **“Learn what matters. Drive results.”**

## Identidad (BIP)

Rebrandeado a **BIP · Business Impact Platform** para combinar con el sitio comercial:
- **Paleta:** navy `#0a4da0` (estructura, botones, línea real de gráficos) + cyan `#12a6f4`
  (acento: triángulo del logo, badges PASO, gradientes); meta en gris pizarra
  `#94A3B8`/`#CBD5E1`; **verde/ámbar/rojo solo semáforo**. Fondo blanco/azulado, cards blancas.
- **Tipografía:** títulos en **Poppins** (600/700/800), cuerpo en **Inter** — ambas **embebidas en
  base64** dentro de `index.html` (`@font-face`), para que el render sea offline y consistente sin
  depender de fuentes del sistema ni de red.
- **Logo:** wordmark en HTML/CSS (`BIP ▸` + `BUSINESS / IMPACT / PLATFORM`), no imagen — aparece en
  el intro (arriba-izq, sobre navy) y en el cierre (centrado). Clase `.logo` (+ `.on-dark`).
- **Facturación en USD** (objetivo): metas y seguimiento en `US$` (ej meta anual `US$ 15,5M`).

## Salida

| Archivo | Detalle |
|---|---|
| `export/demo-50s.mp4` | 1920×1080, 30 fps, 50,000 s exactos, H.264 yuv420p, `+faststart` (~3 MB) |
| `export/poster.jpg` | Frame de cierre, para thumbnail |

## Cómo se genera

No es una captura de pantalla ni un screen recording: es una animación HTML **determinística**.
Todo el estado visual sale de `window.__seek(t)`; Chromium avanza frame a frame y cada captura
se pipea a ffmpeg. El resultado no depende del reloj real, así que es reproducible al frame.

```bash
node render.mjs                          # -> export/demo-50s.mp4
node render.mjs --fps 60                 # más fluido (el doble de frames)
node render.mjs --stills 5.5,22,28.4     # PNGs sueltos en export/stills para revisar
```

Requisitos: `playwright` (Chromium) y `ffmpeg` con `libx264`. En un entorno limpio:
`npm i -g playwright && npx playwright install chromium && apt-get install -y ffmpeg`.
Las fuentes (Poppins + Inter) van **embebidas** en `index.html`, así que el render no depende de
fuentes del sistema.

> **Sandbox sin ffmpeg full:** el ffmpeg que trae Playwright NO tiene `libx264` (solo VP8/webm).
> Para el `.mp4` H.264, traer uno con libx264 desde PyPI:
> `pip install imageio-ffmpeg` → `ln -sf $(python3 -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())") ~/bin/ffmpeg` y `export PATH=$HOME/bin:$PATH`.
> Para revisar sin encodear: `node render.mjs --stills a,b,c` genera PNGs (no usa ffmpeg).

## Archivos

- `index.html` — sistema visual (paleta, tipografía, componentes de UI del dashboard).
- `app.js` — timeline y escenas. Cada escena se registra con `scene(id, start, end, html, init)`
  y devuelve un `draw(lt, alpha)` que posiciona todo en función del tiempo local.
- `render.mjs` — captura y encodeo.

## Timeline (dic-2026: «Invertí menos. Ganale a tu competencia.»)

Concepto (pedido del user 10-dic-2026): 2027 como motor de cambio; mercado que se achica y empresas que recortan
inversión/estructura; BIP = invertir menos, bajar el costo por afiliado y rendir más que la competencia.

| # | Escena | Rango (s) | Contenido |
|---|---|---|---|
| 1 | Intro | 0 – 4 | «2027 empieza distinto. Invertí menos. Ganá más mercado.» |
| 2 | Contexto | 4 – 8,3 | Mercado que se achica · menos presupuesto · más competencia |
| 3 | Objetivos | 8,3 – 17 | Afiliados nuevos, Costo por afiliado, Inversión ÷ Facturación, Share of search |
| 4 | Competencia real | 17 – 25,7 | SoS, visitas web (SimilarWeb) y engagement IG de oct-2026 del set de una prepaga cliente; la marca propia se muestra como «Tu marca» |
| 5 | Seguimiento | 25,7 – 33,7 | Real vs meta (ilustrativo) |
| 6 | Insights | 33,7 – 38,3 | 2 hallazgos reales (engagement vs OSDE, visitas de SanCor) + 1 ilustrativo |
| 7 | Optimizar | 38,3 – 44,7 | Reasignación → inversión −15%, afiliados +8%, costo por afiliado −21% (ilustrativo) |
| 8 | Cierre | 44,7 – 50 | «Invertí menos. Ganale a tu competencia.» + CTA Executive Demo |

Las escenas s3/s4/s5 viejas (KPIs, metas, mapa) quedan en el código con `skip()` (no se dibujan).

### Ritmo

Los sub-tiempos de cada escena (tipeo, movimientos del cursor, crecimiento de los gráficos)
están escritos en la escala original del storyboard de 30 s y el motor los estira con `SPEED`.
**Para cambiar la duración total alcanza con tocar `DUR` en `app.js`** — todo escala parejo y el
ritmo relativo entre escenas se mantiene. Para reacomodar una escena en particular se mueven su
`start`/`end` (también en escala de 30 s).

## Convenciones respetadas

- **Color:** real en navy `#0a4da0`, meta en gris pizarra `#CBD5E1`/`#94A3B8`;
  verde/rojo **solo** como semáforo (GAP, totales OK), nunca decorativo. Acento cyan `#12a6f4`.
- **Modelo:** la suma de aportes inbound por objetivo se capa en **100%**, igual que el
  editor del Mapa Estratégico.
- Los números son ilustrativos (no salen de Supabase); si se quiere una versión con datos
  reales, se reemplazan los arrays `TOM_META` / `TOM_REAL` / `ALC_*` y la matriz `MX` en `app.js`.
