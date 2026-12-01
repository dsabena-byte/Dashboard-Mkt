# CB Sell In · macro que actualiza el tablero al abrir el Excel

Reemplaza correr a mano el Office Script `sync-ventas`: quien abra **«FC + BO 2026 - Hanna»** en Excel de escritorio
(Windows) actualiza Power Query y manda los datos al tablero, sin tocar nada. Misma lógica que el script
(`SyncVentas.bas` es el port a VBA). El servidor ya protege: no reemplaza con cargas vacías/parciales y una carga
igual a la anterior queda como «sin cambios».

## Instalación (una vez)
1. Abrir el archivo en Excel de escritorio → Archivo → Guardar como → **Libro de Excel habilitado para macros (.xlsm)**,
   misma carpeta de SharePoint.
2. `Alt+F11` → Archivo → **Importar archivo…** → `SyncVentas.bas`. En el módulo, reemplazar `PEGAR_ACA_LA_CLAVE` por la
   clave del Office Script (`CONFIG.secret`).
3. En el panel izquierdo, doble clic en **ThisWorkbook** y pegar:
   ```vb
   Private Sub Workbook_Open()
       Application.OnTime Now + TimeValue("00:00:05"), "SyncAlAbrir"
   End Sub
   ```
4. Guardar y cerrar. La próxima vez que se abra (con «Habilitar contenido» si Excel lo pide) corre solo: la barra de
   estado de abajo dice «actualizando…», «enviando…» y «enviado HH:MM». Si falla, sale un cartel con el motivo.

Abrirlo con **Shift** apretado no corre la macro. En Excel en el navegador las macros no corren (queda el Office Script).

## Ojo
- Si otros archivos o consultas apuntan a «FC + BO 2026 - Hanna.xlsx», al pasar a `.xlsm` hay que cambiarles la ruta.
- La clave queda dentro del archivo (igual que hoy en el Office Script).
- No probado en Excel real: la primera vez, mirar el resultado en /cb-ventas («Facturas hasta …»).
