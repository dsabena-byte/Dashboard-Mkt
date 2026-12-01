Attribute VB_Name = "SyncVentas"
Option Explicit
' CB Sell In -> tablero, AL ABRIR el Excel "FC + BO 2026 - Hanna" (.xlsm).
' Misma logica que el Office Script sync-ventas.ts: actualiza Power Query, filtra FC/BO por los pares del
' cuadro basico, agrupa la facturacion en $ y manda todo a /api/cb-ventas/ingesta.
' El servidor no reemplaza con cargas vacias/parciales y saltea las repetidas (mismo hash).

Private Const API_BASE As String = "https://dashboard-mkt-seven.vercel.app"
Private Const SECRETO As String = "PEGAR_ACA_LA_CLAVE"   ' la misma del Office Script (CONFIG.secret)
Private Const VENDEDOR_FOB As String = "VENTA FOB"

' Columnas: candidatos separados por "|" (se busca sin importar mayusculas). Mismo orden que el script.
Private Const C_DOC_FC As String = "No. de Orden ID|Documento Venta|No de Orden ID"
Private Const C_CLI_FC As String = "Cliente|Cliente Descripción|Cliente Descripcion"
Private Const C_SKU_FC As String = "Material ID|Material|SKU"
Private Const C_UNI_FC As String = "VolumenVentas|Volumen Ventas|CANTIDAD PEDIDO FC|Cantidad"
Private Const C_FEC_FC As String = "EjercicioPeriodo|Ejercicio Periodo|Ejercicio Período|EjercicioPeríodo|Fecha de Creación de Factura|Fecha Creación Doc. Venta|Fecha"
Private Const C_FFA_FC As String = "Fecha de Creación de Factura|Fecha Creación Doc. Venta|Fecha de Factura|Fecha Factura"
Private Const C_VEN_FC As String = "Ejecutivo de Venta|Ejecutivo de Ventas|Ejecutivo Venta Descripción|ejecutivo de ventas|Vendedor"

Private Const C_DOC_BO As String = "Documento Ventas|Documento Venta|Núumero Pedido Cliente|Numero Pedido Cliente|Número Pedido Cliente|No. de Orden ID"
Private Const C_CLI_BO As String = "Cliente Descripción|Cliente Descripcion|Cliente"
Private Const C_SKU_BO As String = "Material|Material ID|Producto|SKU"
Private Const C_UNI_BO As String = "Cantidad Pendiente|CANTIDAD PEND|Cantidad Sin Transporte|Cantidad Confirmada|Cantidad Pedido"
Private Const C_FEC_BO As String = "Fecha Creación Cabecera|Fecha Creación|Fecha"
Private Const C_TST_BO As String = "status turno"
Private Const C_TFE_BO As String = "fecha turno"
Private Const C_TGE_BO As String = "Gestion Turnos|Gestión Turnos"
Private Const C_VEN_BO As String = "Cliente Venta Ejecutivo Venta Descripción|Ejecutivo Venta Descripción|Ejecutivo de Venta|Ejecutivo de Ventas|ejecutivo de ventas|Vendedor"

Private Const C_FAC_FEC As String = "Fecha de Creación de Factura|Fecha de Factura|Fecha Factura"
Private Const C_FAC_CAT As String = "Jerarquía 1|Jerarquia 1|Grupo de artículos|Grupo de articulos"
Private Const C_FAC_IMP As String = "Venta Neta"

Private gRe As Object

' Lo llama ThisWorkbook.Workbook_Open (unos segundos despues de abrir).
Public Sub SyncAlAbrir()
    On Error GoTo Fallo
    Application.StatusBar = "Tablero CB Sell In: actualizando las consultas..."
    ActualizarConsultas
    Application.StatusBar = "Tablero CB Sell In: enviando los datos..."
    Dim resp As String: resp = Enviar()
    Application.StatusBar = "Tablero CB Sell In: enviado " & Format(Now, "hh\:nn") & IIf(InStr(resp, "sin_cambios") > 0, " (sin cambios)", "")
    Application.OnTime Now + TimeValue("00:00:30"), "LimpiarBarra"
    Exit Sub
Fallo:
    Application.StatusBar = False
    MsgBox "No se pudo actualizar el tablero CB Sell In:" & vbCrLf & vbCrLf & Err.Description, vbExclamation, "Tablero CB Sell In"
End Sub

Public Sub LimpiarBarra()
    Application.StatusBar = False
End Sub

Private Sub ActualizarConsultas()
    Dim c As WorkbookConnection
    For Each c In ThisWorkbook.Connections
        On Error Resume Next
        c.OLEDBConnection.BackgroundQuery = False   ' que RefreshAll espere a que termine cada consulta
        On Error GoTo 0
    Next
    ThisWorkbook.RefreshAll
    Application.CalculateUntilAsyncQueriesDone
End Sub

Private Function Enviar() As String
    Dim pares As Object: Set pares = LeerPares()
    Dim filas() As String, n As Long
    ReDim filas(0 To 1023)

    Dim fc As String, bo As String
    n = 0: LeerTabla "FC", False, "SELL_IN", "", False, pares, filas, n
    LeerTabla "FC_FOB_1", False, "FOB", VENDEDOR_FOB, True, pares, filas, n
    Dim nFc As Long: nFc = n
    If n > 0 Then fc = JoinN(filas, n)

    n = 0: LeerTabla "BO", True, "SELL_IN", "", False, pares, filas, n
    LeerTabla "BO_FOB", True, "FOB", VENDEDOR_FOB, True, pares, filas, n
    If n > 0 Then bo = JoinN(filas, n)

    If nFc = 0 And n = 0 Then Err.Raise vbObjectError + 1, , "Despues del filtro del cuadro basico no quedo ninguna fila. Revisar nombres de cliente/SKU."

    Dim body As String
    body = "{""generatedAt"":""" & Format(DateAdd("h", 3, Now), "yyyy-mm-dd""T""hh\:nn\:ss") & "Z""" & _
           ",""fc"":[" & fc & "],""bo"":[" & bo & "],""facturacion"":[" & LeerFacturacion() & "]}"

    Dim http As Object: Set http = CreateObject("MSXML2.XMLHTTP.6.0")
    http.Open "POST", API_BASE & "/api/cb-ventas/ingesta", False
    http.setRequestHeader "Content-Type", "application/json; charset=utf-8"
    http.setRequestHeader "x-refresh-secret", SECRETO
    http.send Utf8(body)
    Enviar = DeUtf8(http.responseBody)
    If http.Status <> 200 Then Err.Raise vbObjectError + 2, , "El tablero respondio " & http.Status & ": " & Left$(Enviar, 400)
End Function

Private Function LeerPares() As Object
    Dim http As Object: Set http = CreateObject("MSXML2.XMLHTTP.6.0")
    http.Open "GET", API_BASE & "/api/cb-ventas/pares", False
    http.setRequestHeader "x-refresh-secret", SECRETO
    http.setRequestHeader "Cache-Control", "no-cache"
    http.setRequestHeader "If-Modified-Since", "Sat, 1 Jan 2000 00:00:00 GMT"
    http.send
    Dim t As String: t = DeUtf8(http.responseBody)
    If http.Status <> 200 Then Err.Raise vbObjectError + 3, , "No se pudo pedir el cuadro basico (" & http.Status & "): " & Left$(t, 300)

    Dim d As Object: Set d = CreateObject("Scripting.Dictionary")
    Dim p As Long: p = InStr(t, """pairs"":[")
    If p = 0 Then Err.Raise vbObjectError + 4, , "Respuesta inesperada del cuadro basico."
    p = p + 9
    Do
        Do While Mid$(t, p, 1) = "," Or Mid$(t, p, 1) = " "
            p = p + 1
        Loop
        If Mid$(t, p, 1) <> """" Then Exit Do
        d(LeerTextoJson(t, p)) = True
    Loop
    If d.Count = 0 Then Err.Raise vbObjectError + 5, , "El cuadro basico vino vacio."
    Set LeerPares = d
End Function

' Lee un string JSON que empieza en t(p) = comilla; deja p despues de la comilla final.
Private Function LeerTextoJson(t As String, p As Long) As String
    Dim s As String, ch As String
    p = p + 1
    Do
        ch = Mid$(t, p, 1)
        If ch = "" Then Exit Do
        If ch = """" Then p = p + 1: Exit Do
        If ch = "\" Then
            p = p + 1: ch = Mid$(t, p, 1)
            Select Case ch
                Case "n": ch = vbLf
                Case "t": ch = vbTab
                Case "r": ch = vbCr
                Case "b": ch = Chr$(8)
                Case "f": ch = Chr$(12)
                Case "u": ch = ChrW$(CLng("&H" & Mid$(t, p + 1, 4))): p = p + 4
            End Select
        End If
        s = s & ch
        p = p + 1
    Loop
    LeerTextoJson = s
End Function

Private Sub LeerTabla(nombre As String, esBO As Boolean, canal As String, vendedorDef As String, _
                      opcional As Boolean, pares As Object, filas() As String, n As Long)
    Dim lo As ListObject: Set lo = Tabla(nombre)
    If lo Is Nothing Then
        If opcional Then Exit Sub
        Err.Raise vbObjectError + 6, , "No existe la tabla """ & nombre & """ en el libro."
    End If
    If lo.DataBodyRange Is Nothing Then Exit Sub
    Dim h As Variant: h = lo.HeaderRowRange.Value2
    Dim iDoc&, iCli&, iSku&, iUni&, iFec&, iFfa&, iVen&, iTst&, iTfe&, iTge&
    If esBO Then
        iDoc = Col(h, C_DOC_BO, True, "documentoVentas", nombre): iCli = Col(h, C_CLI_BO, True, "cliente", nombre)
        iSku = Col(h, C_SKU_BO, True, "sku", nombre): iUni = Col(h, C_UNI_BO, True, "unidades", nombre)
        iFec = Col(h, C_FEC_BO, True, "fecha", nombre): iVen = Col(h, C_VEN_BO, vendedorDef = "", "vendedor", nombre)
        iTst = Col(h, C_TST_BO, False, "", nombre): iTfe = Col(h, C_TFE_BO, False, "", nombre): iTge = Col(h, C_TGE_BO, False, "", nombre)
    Else
        iDoc = Col(h, C_DOC_FC, True, "documentoVentas", nombre): iCli = Col(h, C_CLI_FC, True, "cliente", nombre)
        iSku = Col(h, C_SKU_FC, True, "sku", nombre): iUni = Col(h, C_UNI_FC, True, "unidades", nombre)
        iFec = Col(h, C_FEC_FC, True, "fecha", nombre): iFfa = Col(h, C_FFA_FC, False, "", nombre)
        iVen = Col(h, C_VEN_FC, vendedorDef = "", "vendedor", nombre)
    End If

    Dim v As Variant: v = lo.DataBodyRange.Value2
    Dim r As Long, cli As String, sku As String, ven As String, j As String, x As Variant
    For r = 1 To UBound(v, 1)
        cli = Texto(v(r, iCli)): sku = Texto(v(r, iSku))
        If cli <> "" And sku <> "" Then
            If pares.Exists(NormCliente(cli) & "|" & sku) Then
                If iVen > 0 Then ven = Texto(v(r, iVen)) Else ven = vendedorDef
                j = "{""documentoVentas"":" & ValorJson(v(r, iDoc)) & ",""cliente"":" & Q(cli) & ",""sku"":" & Q(sku) & _
                    ",""unidades"":" & Unidades(v(r, iUni)) & ",""fecha"":" & FechaJson(v(r, iFec)) & ",""vendedor"":" & Q(ven) & _
                    ",""canal"":" & Q(canal)
                If iFfa > 0 Then If Texto(v(r, iFfa)) <> "" Then j = j & ",""fechaFactura"":" & FechaJson(v(r, iFfa))
                If iTst > 0 Then If Trim$(Texto(v(r, iTst))) <> "" Then j = j & ",""turnoStatus"":" & Q(Trim$(Texto(v(r, iTst))))
                If iTfe > 0 Then If Trim$(Texto(v(r, iTfe))) <> "" Then j = j & ",""turnoFecha"":" & FechaJson(v(r, iTfe))
                If iTge > 0 Then If Trim$(Texto(v(r, iTge))) <> "" Then j = j & ",""turnoGestion"":" & Q(Trim$(Texto(v(r, iTge))))
                If n > UBound(filas) Then ReDim Preserve filas(0 To 2 * UBound(filas) + 1)
                filas(n) = j & "}": n = n + 1
            End If
        End If
    Next r
End Sub

' Facturacion FC en $ sin filtro de CB, agrupada por cliente x mes de factura x Jerarquia 1 (ano en curso y anterior).
Private Function LeerFacturacion() As String
    Dim lo As ListObject: Set lo = Tabla("FC")
    If lo.DataBodyRange Is Nothing Then Exit Function
    Dim h As Variant: h = lo.HeaderRowRange.Value2
    Dim iCli&, iFec&, iCat&, iImp&
    iCli = Col(h, C_CLI_FC, True, "cliente", "FC"): iFec = Col(h, C_FAC_FEC, True, "fecha", "FC")
    iCat = Col(h, C_FAC_CAT, True, "categoria", "FC"): iImp = Col(h, C_FAC_IMP, True, "importe", "FC")

    Dim acc As Object: Set acc = CreateObject("Scripting.Dictionary")
    Dim v As Variant: v = lo.DataBodyRange.Value2
    Dim r As Long, cli As String, d As String, fecha As String, cat As String, k As String, imp As Double, anioMin As Long
    anioMin = Year(Date) - 1
    For r = 1 To UBound(v, 1)
        cli = Trim$(Texto(v(r, iCli)))
        If cli <> "" Then
            d = SoloDigitos(FechaTexto(v(r, iFec)))
            If Len(d) >= 6 Then
                If CLng(Left$(d, 4)) >= anioMin Then
                    If ANumero(v(r, iImp), imp) Then
                        fecha = Left$(d, 4) & "-" & Mid$(d, 5, 2) & "-01"
                        cat = Trim$(Texto(v(r, iCat)))
                        k = cli & "|" & fecha & "|" & cat
                        acc(k) = acc(k) + imp
                    End If
                End If
            End If
        End If
    Next r

    Dim out() As String, i As Long, partes As Variant, key As Variant
    If acc.Count = 0 Then Exit Function
    ReDim out(0 To acc.Count - 1)
    For Each key In acc.Keys
        partes = Split(key, "|")
        ' el cliente puede traer "|": cliente = todo menos las dos ultimas partes
        out(i) = "{""cliente"":" & Q(Left$(key, Len(key) - Len(partes(UBound(partes))) - Len(partes(UBound(partes) - 1)) - 2)) & _
                 ",""fecha"":" & Q(CStr(partes(UBound(partes) - 1))) & ",""categoria"":" & Q(CStr(partes(UBound(partes)))) & _
                 ",""importe"":" & Num(Int(acc(key) * 100 + 0.5) / 100) & "}"
        i = i + 1
    Next key
    LeerFacturacion = Join(out, ",")
End Function

' ---------- utilidades ----------

Private Function Tabla(nombre As String) As ListObject
    Dim ws As Worksheet, lo As ListObject
    For Each ws In ThisWorkbook.Worksheets
        For Each lo In ws.ListObjects
            If StrComp(lo.Name, nombre, vbTextCompare) = 0 Then Set Tabla = lo: Exit Function
        Next lo
    Next ws
End Function

Private Function Col(h As Variant, candidatos As String, obligatoria As Boolean, campo As String, tabla As String) As Long
    Dim c As Variant, i As Long, hs As String
    For Each c In Split(candidatos, "|")
        For i = LBound(h, 2) To UBound(h, 2)
            If LCase$(Trim$(Texto(h(1, i)))) = LCase$(Trim$(CStr(c))) Then Col = i: Exit Function
        Next i
    Next c
    If obligatoria Then
        For i = LBound(h, 2) To UBound(h, 2): hs = hs & IIf(i > LBound(h, 2), ", ", "") & Texto(h(1, i)): Next i
        Err.Raise vbObjectError + 7, , "No encontre la columna """ & campo & """ en la tabla " & tabla & ". Buscada como: " & candidatos & ". Columnas: " & hs
    End If
End Function

Private Function Texto(x As Variant) As String
    If IsError(x) Or IsEmpty(x) Or IsNull(x) Then Exit Function
    If VarType(x) = vbDouble Then Texto = Num(CDbl(x)) Else Texto = CStr(x)
End Function

' Igual que normalizeCliente del servidor: mayusculas, sin puntos, sin ningun espacio.
Private Function NormCliente(s As String) As String
    Dim t As String: t = UCase$(Trim$(s))
    t = Replace(Replace(Replace(Replace(Replace(t, ".", ""), " ", ""), vbTab, ""), vbCr, ""), vbLf, "")
    NormCliente = Replace(t, ChrW$(160), "")
End Function

Private Function Unidades(x As Variant) As String
    Dim d As Double
    If IsEmpty(x) Then Unidades = "0" Else If ANumero(x, d) Then Unidades = Num(d) Else Unidades = "null"
End Function

' Montos/cantidades: numero de Excel o texto es-AR ("462.810,54").
Private Function ANumero(x As Variant, ByRef d As Double) As Boolean
    If IsError(x) Or IsEmpty(x) Then Exit Function
    If VarType(x) = vbDouble Then d = x: ANumero = True: Exit Function
    Dim s As String: s = Replace(Replace(Replace(CStr(x), "$", ""), " ", ""), ChrW$(160), "")
    s = Replace(Replace(s, ".", ""), ",", ".")
    If s = "" Or s Like "*[!0-9.-]*" Then Exit Function
    d = Val(s): ANumero = True
End Function

' Misma regla que normalizeRawFecha del script (AAAAMMDD queda numero, AAAAMMM -> AAAA-MM-01, serie de Excel -> AAAA-MM-DD).
Private Function FechaJson(x As Variant) As String
    If VarType(x) = vbDouble Then
        Dim s As String: s = FechaTexto(x)
        If s Like "####-##-##" Then FechaJson = Q(s) Else FechaJson = Num(CDbl(x))
    Else
        FechaJson = Q(Texto(x))
    End If
End Function

Private Function FechaTexto(x As Variant) As String
    If VarType(x) <> vbDouble Then FechaTexto = Texto(x): Exit Function
    Dim d As Double: d = x
    If d = Int(d) And d >= 10000000# And d < 99999999# Then FechaTexto = Num(d): Exit Function
    If d = Int(d) And d >= 1000000# And d < 10000000# Then
        Dim y As Long, m As Long: y = Int(d / 1000): m = d - y * 1000
        If y >= 2000 And y < 2100 And m >= 1 And m <= 12 Then FechaTexto = y & "-" & Format(m, "00") & "-01": Exit Function
    End If
    If d > 0 And d < 100000# Then FechaTexto = Format(DateSerial(1899, 12, 30) + Int(d), "yyyy-mm-dd"): Exit Function
    FechaTexto = Num(d)
End Function

Private Function SoloDigitos(s As String) As String
    Dim i As Long, ch As String
    For i = 1 To Len(s)
        ch = Mid$(s, i, 1)
        If ch >= "0" And ch <= "9" Then SoloDigitos = SoloDigitos & ch
    Next i
End Function

Private Function ValorJson(x As Variant) As String
    If VarType(x) = vbDouble Then ValorJson = Num(CDbl(x)) Else ValorJson = Q(Texto(x))
End Function

' Numero con punto decimal, sin importar la configuracion regional.
Private Function Num(d As Double) As String
    If d = Int(d) And Abs(d) < 1E+15 Then Num = Format(d, "0"): Exit Function
    Dim s As String: s = Trim$(Str$(d))
    If Left$(s, 1) = "." Then s = "0" & s
    If Left$(s, 2) = "-." Then s = "-0" & Mid$(s, 2)
    Num = s
End Function

Private Function Q(s As String) As String
    Dim t As String: t = Replace(Replace(s, "\", "\\"), """", "\""")
    t = Replace(Replace(Replace(t, vbCr, "\r"), vbLf, "\n"), vbTab, "\t")
    If gRe Is Nothing Then
        Set gRe = CreateObject("VBScript.RegExp"): gRe.Pattern = "[\x00-\x1F]"
    End If
    If gRe.Test(t) Then
        Dim i As Long, o As String, ch As String
        For i = 1 To Len(t)
            ch = Mid$(t, i, 1)
            If AscW(ch) < 32 Then o = o & "\u" & Right$("000" & Hex$(AscW(ch)), 4) Else o = o & ch
        Next i
        t = o
    End If
    Q = """" & t & """"
End Function

Private Function JoinN(a() As String, n As Long) As String
    Dim b() As String: b = a
    ReDim Preserve b(0 To n - 1)
    JoinN = Join(b, ",")
End Function

Private Function Utf8(s As String) As Byte()
    Dim st As Object: Set st = CreateObject("ADODB.Stream")
    st.Type = 2: st.Charset = "utf-8": st.Open: st.WriteText s
    st.Position = 0: st.Type = 1: st.Position = 3   ' saltea la marca BOM
    Utf8 = st.Read: st.Close
End Function

Private Function DeUtf8(b As Variant) As String
    If IsEmpty(b) Then Exit Function
    Dim st As Object: Set st = CreateObject("ADODB.Stream")
    st.Type = 1: st.Open: st.Write b
    st.Position = 0: st.Type = 2: st.Charset = "utf-8"
    DeUtf8 = st.ReadText: st.Close
End Function
