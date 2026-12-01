# CB Sell In · automatizar la actualización diaria (auditoría 1-dic-2026)

## Cómo funciona hoy (verificado)
1. **«FC + BO + stock - Hanna.xlsx»** (SharePoint de Mabe, ~132 MB): facturación, back order y stock. Se modifica a diario
   (captura del user: 1-dic 08:34). Quién o qué lo actualiza: **sin verificar**.
2. **«FC + BO 2026 - Hanna.xlsx»** (~25 MB): Power Query lee el archivo 1 con `Web.Contents("https://mabe.sharepoint.com/…")`
   (cambio del user 26-oct) y arma las tablas FC, BO, FC_FOB_1 y BO_FOB. Hay que hacer **Datos → Actualizar todo**.
3. **Office Script** del mismo Excel: `refreshAllDataConnections()`, lee las tablas, pide `/api/cb-ventas/pares` y hace
   `fetch` POST a `/api/cb-ventas/ingesta` (header `x-refresh-secret`). La ruta filtra contra el cuadro básico y reemplaza
   TODAS las ventas en una transacción (`vt_reemplazar_ventas`: delete + insert en la misma función → si falla, quedan las anteriores).
4. **Historial real (`vt_ingestas`):** solo 4 cargas: 26-oct ×2 y 2-nov ×2 (11:19 y 11:28). Desde el 2-nov /cb-ventas no se actualiza.
   No había monitoreo: nadie se enteró.

## Lo que dice Microsoft (documentación oficial, leída el 1-dic-2026)
- **`fetch` falla cuando el script corre desde Power Automate** («External API calls fail when a script is run through Power
  Automate», office-scripts-docs/includes/external-calls-power-automate.md). Programar el script tal cual NO funciona.
- **La programación de scripts dentro de Excel está deshabilitada temporalmente** (office-scripts-docs/overview/excel.md).
- Para mandar los datos desde un flujo hace falta una acción **HTTP**, que es **Premium**: «The license must cover every premium
  feature the flow uses, such as premium connectors, custom connectors, or HTTP actions … A Microsoft 365 seeded license doesn't»
  (power-automate-docs/assign-user-license-service-principal-flow.md). En un flujo programado solo el DUEÑO necesita la licencia.
- «Run script»: timeout 120 s, respuesta máx. 5 MB, parámetros máx. 28,6 MB.
- Excel para la web SÍ refresca Power Query con archivos de SharePoint (autenticación organizacional); no refresca consultas cargadas
  al Modelo de datos ni las que necesitan gateway. Que `refreshAllDataConnections()` **espere** a que termine el refresco cuando lo
  llama Power Automate: **no está documentado** («the refresh happens behind the scenes»).

## Opciones
| | A · Power Automate Premium | B · El tablero lee SharePoint (Microsoft Graph) |
|---|---|---|
| Qué hace | Flujo 9:00 → (SharePoint: fecha del archivo 1; reintento c/15 min hasta 12:00) → Run script «refrescar» → espera → Run script «leer» (devuelve JSON, sin fetch) → HTTP POST a la ingesta | GitHub Actions 9:00 → Graph baja el archivo 1 → código replica Power Query → misma ingesta |
| Requiere | Licencia Power Automate Premium para el dueño del flujo | Que IT de Mabe registre una app de Entra con `Sites.Selected` sobre ese sitio (consentimiento de admin) + el código M de las consultas |
| Excel | Sigue siendo parte de la cadena | Sale de la cadena |
| Riesgo | Refresco de Power Query sin documentar; 120 s con archivos grandes | Replicar Power Query exacto (se valida contra la carga manual, misma versión del archivo) |
| Costo | Licencia Premium (precio: sin verificar) | US$0 (Actions ya existe) |

Sin una de las dos (licencia o permiso de IT) no hay forma soportada de que corra sin una persona: las vías sin licencia
(mail con adjunto, link público «cualquiera») sacan datos comerciales por canales que no corresponden y no se implementan.

## Resguardos ya implementados (1-dic-2026, sirven para A y B)
`controlCarga` (`lib/cb-ventas/core.ts`, test `scripts/cb-ventas-control.test.ts`) en `/api/cb-ventas/ingesta`:
- sin FC → 409, no reemplaza; < 70% de las filas de la última carga → 409 «carga parcial» (salvo header `x-forzar: 1`);
- mismo contenido que la última (sha256) → no reescribe, deja una fila «sinCambios» (idempotente);
- guarda `datosHasta` (última fecha de factura) → /cb-ventas muestra «Facturas hasta …» y «Atrasada» si la última carga tiene > 30 h.
- Monitoreo: proceso `cb_ventas` en `monitoreo-config.ts` (cadencia 24 h) → aparece en /monitoreo y en el watchdog.
