Attribute VB_Name = "PLHD_Cfg"
Option Explicit
'==============================================================================
' MODULE  : PLHD_Cfg             (bang cau hinh cot - THAY cho vung cot gan cung)
' PHIEN BAN: 1.2.0
'------------------------------------------------------------------------------
' Y TUONG
'   Moi COT cua sheet PLHD co 1 dong trong sheet "PLHD_CFG" (nam ngay trong workbook,
'   nen di theo file). Moi dong cho biet cot do:
'       - PERMANENT : luon hien o MOI che do
'       - hoac hien khi o B2 = che do nao (danh dau "x" o cot cua che do do)
'   Che do ALL = hien toan bo cot (khong can cau hinh).
'   Sua cau hinh bang 2 cach: (1) go truc tiep o sheet PLHD_CFG, hoac
'   (2) UserForm frmPLHD_Cot (tu tao theo HUONG_DAN_USERFORM_COT.md; khong co form van chay).
'
' BO CUC SHEET PLHD_CFG (dong 4 = tieu de, du lieu tu dong 5)
'   A = Cot (chu cai)   B = Tieu de (dong 5 cua PLHD)   C = Nhom (dong 4 cua PLHD)
'   D = PERMANENT       E, F, G... = tung che do (tieu de cot = ma che do, vi du PLHD_GH)
'
' AN TOAN
'   - Cot khong co trong bang cau hinh -> LUON HIEN (chay lenh Dong bo de dua vao bang).
'   - Neu cot da doi cho (chen/xoa cot) -> tim lai bang TIEU DE; khong thay thi bo qua + ghi log.
'   - Bao ve: neu ket qua an het cot -> hien lai tat ca.
'   - Khong ghi gi vao sheet PLHD ngoai trang thai An/Hien cot (va validation B2 khi them che do).
'==============================================================================

Public Const CFG_SHEET As String = "PLHD_CFG"
Public Const CFG_HDR_ROW As Long = 4
Public Const CFG_FIRST_ROW As Long = 5
Public Const CFG_COL_PERM As Long = 4
Public Const CFG_COL_MODE1 As Long = 5
Public Const CFG_KEY_PERM As String = "PERMANENT"
Public Const PLHD_HDR_ROW As Long = 5      ' dong tieu de cot cua sheet PLHD
Public Const PLHD_GRP_ROW As Long = 4      ' dong ten nhom cua sheet PLHD

Private gTarget As Worksheet               ' sheet PLHD ma form dang chinh

'------------------------------------------------------------------------------
' TIEN ICH
'------------------------------------------------------------------------------
Public Function PLHD_Cfg_Find(ByVal wb As Workbook) As Worksheet
    On Error Resume Next
    Set PLHD_Cfg_Find = wb.Worksheets(CFG_SHEET)
    On Error GoTo 0
End Function

' Dau "x" (hoac 1, y, v, yes, true) = bat.
Public Function PLHD_Cfg_Flag(ByVal v As Variant) As Boolean
    Dim s As String
    If IsError(v) Then Exit Function
    If IsEmpty(v) Then Exit Function
    s = UCase$(Trim$(CStr(v)))
    PLHD_Cfg_Flag = (s = "X" Or s = "1" Or s = "Y" Or s = "V" Or s = "YES" Or s = "TRUE")
End Function

Private Function ColLetter(ByVal ws As Worksheet, ByVal idx As Long) As String
    ColLetter = Split(ws.Cells(1, idx).Address(True, False), "$")(0)
End Function

Private Function LastHeaderCol(ByVal ws As Worksheet) As Long
    LastHeaderCol = ws.Cells(PLHD_HDR_ROW, ws.Columns.Count).End(-4159).Column   ' xlToLeft
End Function

Private Function CellText(ByVal c As Range) As String
    Dim v As Variant
    v = c.Value2
    If IsError(v) Then Exit Function
    If IsEmpty(v) Then Exit Function
    CellText = Trim$(CStr(v))
End Function

Private Function GroupOf(ByVal ws As Worksheet, ByVal idx As Long) As String
    Dim i As Long, t As String
    For i = idx To 1 Step -1
        t = CellText(ws.Cells(PLHD_GRP_ROW, i).MergeArea.Cells(1, 1))
        If Len(t) > 0 Then GroupOf = t: Exit Function
    Next i
End Function

Private Function LastCfgRow(ByVal cfg As Worksheet) As Long
    LastCfgRow = cfg.Cells(cfg.Rows.Count, 1).End(-4162).Row                     ' xlUp
    If LastCfgRow < CFG_FIRST_ROW Then LastCfgRow = CFG_FIRST_ROW - 1
End Function

Private Function LastModeCol(ByVal cfg As Worksheet) As Long
    LastModeCol = cfg.Cells(CFG_HDR_ROW, cfg.Columns.Count).End(-4159).Column
    If LastModeCol < CFG_COL_PERM Then LastModeCol = CFG_COL_PERM
End Function

' Cot cua che do trong PLHD_CFG (0 = khong co). So sanh khong phan biet hoa/thuong.
Public Function PLHD_Cfg_ModeCol(ByVal cfg As Worksheet, ByVal modeText As String) As Long
    Dim c As Long
    For c = CFG_COL_MODE1 To LastModeCol(cfg)
        If StrComp(CellText(cfg.Cells(CFG_HDR_ROW, c)), modeText, vbTextCompare) = 0 Then
            PLHD_Cfg_ModeCol = c: Exit Function
        End If
    Next c
End Function

' Danh sach che do (khong gom ALL) -> chuoi cach nhau dau phay, vi du "PLHD_GH,PLHD_GT".
Public Function PLHD_Cfg_ModeText(ByVal cfg As Worksheet) As String
    Dim c As Long, t As String
    For c = CFG_COL_MODE1 To LastModeCol(cfg)
        t = CellText(cfg.Cells(CFG_HDR_ROW, c))
        If Len(t) > 0 Then PLHD_Cfg_ModeText = PLHD_Cfg_ModeText & IIf(Len(PLHD_Cfg_ModeText) > 0, ",", "") & t
    Next c
End Function

' Mang che do cho ComboBox: (0) = PERMANENT, (1..n) = che do.
Public Function PLHD_Cfg_ModeArray(ByVal cfg As Worksheet) As Variant
    Dim parts() As String
    parts = Split(CFG_KEY_PERM & "," & PLHD_Cfg_ModeText(cfg), ",")
    PLHD_Cfg_ModeArray = parts
End Function

'------------------------------------------------------------------------------
' MAC DINH (chi dung khi TAO bang lan dau hoac "Dat lai mac dinh")
'   Tai tao ma tran cu (vung T:AA, AB:AI, AJ:AP, T:AP, AQ:AX, AY:BE, BF:BL) roi bo sung:
'   K (So HD) va L (Don vi thi cong) luon hien; N (Han HD goc) hien o GH + TONGHOP;
'   O (Gia tri HD goc) hien o GT + TONGHOP. Cac cot J, M, P, Q, R (ky thuat) chi hien o ALL.
'------------------------------------------------------------------------------
Private Function DefaultPerm(ByVal idx As Long, ByVal letter As String) As Boolean
    DefaultPerm = (idx <= 9) Or letter = "K" Or letter = "L" Or letter = "S"
End Function

Private Function DefaultMark(ByVal ws As Worksheet, ByVal idx As Long, ByVal letter As String, _
        ByVal modeText As String) As Boolean
    Dim area As String, rg As Range
    area = PLHD_AreaForMode(UCase$(modeText))
    If Len(area) > 0 Then
        Set rg = ws.Columns(area)
        If idx >= rg.Column And idx < rg.Column + rg.Columns.Count Then DefaultMark = True: Exit Function
    End If
    Select Case UCase$(modeText)
        Case "PLHD_GH":      DefaultMark = (letter = "N")
        Case "PLHD_GT":      DefaultMark = (letter = "O")
        Case "PLHD_TONGHOP": DefaultMark = (letter = "N" Or letter = "O")
    End Select
End Function

' Danh sach che do tu validation cua B2 (bo ALL). Khong doc duoc -> dung danh sach mac dinh.
Private Function ModesFromValidation(ByVal ws As Worksheet) As String()
    Dim f As String, parts() As String, out() As String, i As Long, n As Long
    On Error GoTo Fallback
    f = ws.Range("B2").Validation.Formula1
    If Left$(f, 1) = "=" Then GoTo Fallback            ' danh sach tham chieu o khac -> khong tu doc
    f = Replace(f, """", "")
    parts = Split(f, ",")
    ReDim out(0 To UBound(parts))
    For i = 0 To UBound(parts)
        If StrComp(Trim$(parts(i)), "ALL", vbTextCompare) <> 0 And Len(Trim$(parts(i))) > 0 Then
            out(n) = Trim$(parts(i)): n = n + 1
        End If
    Next i
    If n = 0 Then GoTo Fallback
    ReDim Preserve out(0 To n - 1)
    ModesFromValidation = out
    Exit Function
Fallback:
    ModesFromValidation = Split("PLHD_GH,PLHD_GT,PLHD_ND,PLHD_TONGHOP,BB_LV,CV_AB,CV_BA", ",")
End Function

'------------------------------------------------------------------------------
' TAO / TAO LAI BANG CAU HINH tu tieu de that cua sheet PLHD.
'   overwrite=False va bang da co -> giu nguyen. overwrite=True -> ghi de ve mac dinh.
'------------------------------------------------------------------------------
Public Function PLHD_Cfg_Build(ByVal ws As Worksheet, Optional ByVal overwrite As Boolean = False) As Worksheet
    Dim cfg As Worksheet, modes() As String, nM As Long, nC As Long
    Dim arr() As Variant, c As Long, m As Long, letter As String, lastC As Long
    Dim oldScreen As Boolean
    oldScreen = Application.ScreenUpdating
    On Error GoTo EH
    Set cfg = PLHD_Cfg_Find(ws.Parent)
    If Not cfg Is Nothing Then
        If Not overwrite Then Set PLHD_Cfg_Build = cfg: Exit Function
    End If
    Application.ScreenUpdating = False
    If cfg Is Nothing Then
        Set cfg = ws.Parent.Worksheets.Add(After:=ws)
        cfg.Name = CFG_SHEET
    Else
        cfg.Cells.Clear
    End If
    modes = ModesFromValidation(ws)
    nM = UBound(modes) + 1
    lastC = LastHeaderCol(ws)
    nC = lastC
    ReDim arr(1 To nC, 1 To CFG_COL_PERM + nM)
    For c = 1 To nC
        letter = ColLetter(ws, c)
        arr(c, 1) = letter
        arr(c, 2) = CellText(ws.Cells(PLHD_HDR_ROW, c))
        arr(c, 3) = GroupOf(ws, c)
        arr(c, CFG_COL_PERM) = IIf(DefaultPerm(c, letter), "x", "")
        For m = 1 To nM
            arr(c, CFG_COL_PERM + m) = IIf(DefaultMark(ws, c, letter, modes(m - 1)), "x", "")
        Next m
    Next c
    cfg.Range(cfg.Cells(CFG_FIRST_ROW, 1), cfg.Cells(CFG_FIRST_ROW + nC - 1, 3)).NumberFormat = "@"
    cfg.Range(cfg.Cells(CFG_FIRST_ROW, 1), cfg.Cells(CFG_FIRST_ROW + nC - 1, CFG_COL_PERM + nM)).Value2 = arr
    FormatCfg cfg, nC, nM, modes
    cfg.Parent.Activate
    ws.Activate
    cfg.Visible = xlSheetVeryHidden          ' v1.2: bang cau hinh an han, nguoi dung chi dung form
    Application.ScreenUpdating = oldScreen
    PLHD_Log "INF", "Build PLHD_CFG: " & nC & " cot, " & nM & " che do"
    Set PLHD_Cfg_Build = cfg
    Exit Function
EH:
    PLHD_LogErr "PLHD_Cfg_Build"
    Application.ScreenUpdating = oldScreen
    Set PLHD_Cfg_Build = Nothing
End Function

Private Sub FormatCfg(ByVal cfg As Worksheet, ByVal nC As Long, ByVal nM As Long, ByRef modes() As String)
    Dim m As Long, lastR As Long
    lastR = CFG_FIRST_ROW + nC - 1
    On Error Resume Next
    cfg.Cells(1, 1).Value2 = PLHD_T("CFG_TITLE")
    cfg.Cells(1, 1).Font.Bold = True
    cfg.Cells(1, 1).Font.Size = 14
    cfg.Cells(2, 1).Value2 = PLHD_T("CFG_NOTE")
    cfg.Cells(CFG_HDR_ROW, 1).Value2 = PLHD_T("CFG_H_COL")
    cfg.Cells(CFG_HDR_ROW, 2).Value2 = PLHD_T("CFG_H_TITLE")
    cfg.Cells(CFG_HDR_ROW, 3).Value2 = PLHD_T("CFG_H_GROUP")
    cfg.Cells(CFG_HDR_ROW, CFG_COL_PERM).Value2 = CFG_KEY_PERM
    For m = 1 To nM
        cfg.Cells(CFG_HDR_ROW, CFG_COL_PERM + m).Value2 = modes(m - 1)
    Next m
    With cfg.Range(cfg.Cells(CFG_HDR_ROW, 1), cfg.Cells(CFG_HDR_ROW, CFG_COL_PERM + nM))
        .Font.Bold = True
        .Font.Color = RGB(255, 255, 255)
        .Interior.Color = RGB(31, 78, 121)
        .HorizontalAlignment = -4108                    ' xlCenter
        .WrapText = True
    End With
    With cfg.Range(cfg.Cells(CFG_FIRST_ROW, CFG_COL_PERM), cfg.Cells(lastR, CFG_COL_PERM + nM))
        .HorizontalAlignment = -4108
        .Interior.Color = RGB(255, 242, 204)
    End With
    cfg.Range(cfg.Cells(CFG_FIRST_ROW, CFG_COL_PERM), cfg.Cells(lastR, CFG_COL_PERM)).Interior.Color = RGB(226, 239, 218)
    cfg.Range(cfg.Cells(CFG_HDR_ROW, 1), cfg.Cells(lastR, CFG_COL_PERM + nM)).Borders.LineStyle = 1
    cfg.Columns(1).ColumnWidth = 7
    cfg.Columns(2).ColumnWidth = 38
    cfg.Columns(3).ColumnWidth = 30
    cfg.Columns(CFG_COL_PERM).ColumnWidth = 13
    For m = 1 To nM
        cfg.Columns(CFG_COL_PERM + m).ColumnWidth = 14
    Next m
    cfg.Rows(CFG_HDR_ROW).RowHeight = 30
    cfg.Tab.Color = RGB(31, 78, 121)
End Sub

'------------------------------------------------------------------------------
' DONG BO: sau khi chen/xoa/doi cho cot cua sheet PLHD.
'   Doc lai tieu de + nhom theo thu tu cot hien tai; GIU dau "x" cu theo TIEU DE.
'   Cot moi (chua co trong bang cu) = PERMANENT de khong bi an mat.
'------------------------------------------------------------------------------
Public Function PLHD_Cfg_Sync(ByVal ws As Worksheet) As Boolean
    Dim cfg As Worksheet, d As Object, r As Long, lastR As Long, lastM As Long, c As Long, k As Long
    Dim arr() As Variant, t As String, key As String, nC As Long, v As Variant, added As Long
    On Error GoTo EH
    Set cfg = PLHD_Cfg_Find(ws.Parent)
    If cfg Is Nothing Then
        Set cfg = PLHD_Cfg_Build(ws)
        PLHD_Cfg_Sync = Not (cfg Is Nothing)
        Exit Function
    End If
    lastR = LastCfgRow(cfg): lastM = LastModeCol(cfg)
    Set d = CreateObject("Scripting.Dictionary")
    d.CompareMode = 1
    For r = CFG_FIRST_ROW To lastR
        key = CellText(cfg.Cells(r, 2))
        If Len(key) > 0 Then
            If Not d.Exists(key) Then
                ReDim v(CFG_COL_PERM To lastM)
                For c = CFG_COL_PERM To lastM
                    v(c) = cfg.Cells(r, c).Value2
                Next c
                d.Add key, v
            End If
        End If
    Next r
    nC = LastHeaderCol(ws)
    ReDim arr(1 To nC, 1 To lastM)
    For c = 1 To nC
        t = CellText(ws.Cells(PLHD_HDR_ROW, c))
        arr(c, 1) = ColLetter(ws, c): arr(c, 2) = t: arr(c, 3) = GroupOf(ws, c)
        If d.Exists(t) Then
            v = d(t)
            For k = CFG_COL_PERM To lastM
                arr(c, k) = v(k)
            Next k
        Else
            arr(c, CFG_COL_PERM) = "x": added = added + 1
        End If
    Next c
    cfg.Range(cfg.Cells(CFG_FIRST_ROW, 1), cfg.Cells(CFG_FIRST_ROW + 200, lastM)).ClearContents
    cfg.Range(cfg.Cells(CFG_FIRST_ROW, 1), cfg.Cells(CFG_FIRST_ROW + nC - 1, 3)).NumberFormat = "@"
    cfg.Range(cfg.Cells(CFG_FIRST_ROW, 1), cfg.Cells(CFG_FIRST_ROW + nC - 1, lastM)).Value2 = arr
    PLHD_Log "INF", "Sync PLHD_CFG: " & nC & " cot, " & added & " cot moi"
    PLHD_Cfg_Sync = True
    Exit Function
EH:
    PLHD_LogErr "PLHD_Cfg_Sync"
End Function

'------------------------------------------------------------------------------
' AP DUNG: an/hien cot theo che do. Tra ve True neu che do co trong bang (hoac = ALL).
'   badKeyReport (ByRef): so cot khong tim thay lai (de ghi log/hien thong bao).
'------------------------------------------------------------------------------
Public Function PLHD_Cfg_Apply(ByVal ws As Worksheet, ByVal cfg As Worksheet, ByVal modeText As String, _
        ByRef missing As Long) As Boolean
    Dim isAll As Boolean, mc As Long, lastR As Long, lastC As Long, r As Long, idx As Long
    Dim data As Variant, want() As Integer, shown As Long, hiddenNow As Boolean, on1 As Boolean
    missing = 0
    isAll = (StrComp(modeText, "ALL", vbTextCompare) = 0)
    If Not isAll Then
        mc = PLHD_Cfg_ModeCol(cfg, modeText)
        If mc = 0 Then Exit Function
    End If
    lastC = LastHeaderCol(ws)
    ReDim want(1 To lastC)
    If Not isAll Then
        lastR = LastCfgRow(cfg)
        If lastR >= CFG_FIRST_ROW Then
            data = cfg.Range(cfg.Cells(CFG_FIRST_ROW, 1), cfg.Cells(lastR, mc)).Value2
            For r = 1 To UBound(data, 1)
                idx = ResolveCol(ws, CStr(data(r, 1)), CStr(data(r, 2)), lastC)
                If idx = 0 Then
                    If Len(Trim$(CStr(data(r, 1)))) > 0 Then missing = missing + 1
                Else
                    on1 = PLHD_Cfg_Flag(data(r, CFG_COL_PERM)) Or PLHD_Cfg_Flag(data(r, mc))
                    want(idx) = IIf(on1, 1, -1)
                    If on1 Then shown = shown + 1
                End If
            Next r
        End If
        If shown = 0 Then isAll = True                 ' bang rong -> khong bao gio an het
    End If
    For idx = 1 To lastC
        hiddenNow = ws.Columns(idx).Hidden
        If isAll Or want(idx) >= 0 Then
            If hiddenNow Then ws.Columns(idx).Hidden = False
        Else
            If Not hiddenNow Then ws.Columns(idx).Hidden = True
        End If
    Next idx
    PLHD_Cfg_Apply = True
End Function

' Tim chi so cot: dung chu cai neu TIEU DE o dong 5 van khop; neu khong -> tim theo tieu de.
Private Function ResolveCol(ByVal ws As Worksheet, ByVal letter As String, ByVal title As String, _
        ByVal lastC As Long) As Long
    Dim idx As Long, c As Long
    On Error Resume Next
    letter = Trim$(letter)
    If Len(letter) > 0 Then idx = ws.Range(letter & "1").Column
    On Error GoTo 0
    If idx >= 1 And idx <= lastC Then
        If Len(title) = 0 Then ResolveCol = idx: Exit Function
        If StrComp(CellText(ws.Cells(PLHD_HDR_ROW, idx)), Trim$(title), vbTextCompare) = 0 Then
            ResolveCol = idx: Exit Function
        End If
    End If
    If Len(Trim$(title)) = 0 Then Exit Function
    For c = 1 To lastC
        If StrComp(CellText(ws.Cells(PLHD_HDR_ROW, c)), Trim$(title), vbTextCompare) = 0 Then
            ResolveCol = c: Exit Function
        End If
    Next c
End Function

'------------------------------------------------------------------------------
' THEM CHE DO MOI: them 1 cot vao PLHD_CFG va cap nhat danh sach xo xuong o B2.
'------------------------------------------------------------------------------
Public Function PLHD_Cfg_AddMode(ByVal ws As Worksheet, ByVal cfg As Worksheet, ByVal modeText As String) As Boolean
    Dim c As Long, lastR As Long
    On Error GoTo EH
    modeText = Trim$(modeText)
    If Len(modeText) = 0 Then Exit Function
    If StrComp(modeText, "ALL", vbTextCompare) = 0 Or StrComp(modeText, CFG_KEY_PERM, vbTextCompare) = 0 Then Exit Function
    If PLHD_Cfg_ModeCol(cfg, modeText) > 0 Then Exit Function
    c = LastModeCol(cfg) + 1
    lastR = LastCfgRow(cfg)
    cfg.Cells(CFG_HDR_ROW, c).Value2 = modeText
    cfg.Cells(CFG_HDR_ROW, c - 1).Copy
    cfg.Cells(CFG_HDR_ROW, c).PasteSpecial -4122            ' xlPasteFormats
    Application.CutCopyMode = False
    cfg.Columns(c).ColumnWidth = 14
    cfg.Range(cfg.Cells(CFG_FIRST_ROW, c), cfg.Cells(lastR, c)).Interior.Color = RGB(255, 242, 204)
    cfg.Range(cfg.Cells(CFG_FIRST_ROW, c), cfg.Cells(lastR, c)).HorizontalAlignment = -4108
    cfg.Range(cfg.Cells(CFG_HDR_ROW, c), cfg.Cells(lastR, c)).Borders.LineStyle = 1
    PLHD_Cfg_SyncValidation ws, cfg
    PLHD_Cfg_AddMode = True
    Exit Function
EH:
    PLHD_LogErr "PLHD_Cfg_AddMode"
End Function

' Danh sach xo xuong cua B2 = ALL + cac che do trong PLHD_CFG.
Public Sub PLHD_Cfg_SyncValidation(ByVal ws As Worksheet, ByVal cfg As Worksheet)
    On Error GoTo EH
    With ws.Range("B2").Validation
        .Delete
        .Add Type:=3, AlertStyle:=1, Operator:=1, Formula1:="ALL," & PLHD_Cfg_ModeText(cfg)   ' xlValidateList
        .InCellDropdown = True
    End With
    Exit Sub
EH:
    PLHD_LogErr "PLHD_Cfg_SyncValidation"
End Sub

'==============================================================================
' LENH CHO NGUOI DUNG
'==============================================================================
' Sheet PLHD ma lenh/form dang lam viec.
Public Function PLHD_Cfg_Target() As Worksheet
    Set PLHD_Cfg_Target = gTarget
End Function

Public Sub PLHD_OpenColumnConfig()
    Dim ws As Worksheet, cfg As Worksheet, f As Object
    If TypeName(ActiveSheet) <> "Worksheet" Then MsgBox PLHD_T("NOT_PLHD"), vbExclamation, "T17 PLHD View": Exit Sub
    Set ws = ActiveSheet
    If Not PLHD_IsTarget(ws) Then MsgBox PLHD_T("NOT_PLHD"), vbExclamation, "T17 PLHD View": Exit Sub
    Set cfg = PLHD_Cfg_Find(ws.Parent)
    If cfg Is Nothing Then
        Set cfg = PLHD_Cfg_Build(ws)
        If cfg Is Nothing Then MsgBox PLHD_T("CFG_FAIL"), vbExclamation, "T17 PLHD View": Exit Sub
    Else
        ' v1.2: tu dong khop lai cot (cot moi chen, cot bi xoa) truoc khi mo form; an bang neu dang hien
        On Error Resume Next
        If PLHD_Cfg_Sync(ws) Then PLHD_ApplyViewFor ws
        If cfg.Visible = xlSheetVisible Then cfg.Visible = xlSheetVeryHidden
        On Error GoTo 0
    End If
    Set gTarget = ws
    On Error Resume Next
    Set f = VBA.UserForms.Add("frmPLHD_Cot")
    On Error GoTo 0
    If f Is Nothing Then
        ' Chua tao UserForm -> mo thang bang cau hinh de sua tay.
        MsgBox PLHD_T("CFG_NOFORM"), vbInformation, "T17 PLHD View"
        cfg.Activate
        Exit Sub
    End If
    f.Show
End Sub

Public Sub PLHD_RebuildConfig()
    Dim ws As Worksheet
    If TypeName(ActiveSheet) <> "Worksheet" Then Exit Sub
    Set ws = ActiveSheet
    If Not PLHD_IsTarget(ws) Then MsgBox PLHD_T("NOT_PLHD"), vbExclamation, "T17 PLHD View": Exit Sub
    If Not PLHD_Cfg_Find(ws.Parent) Is Nothing Then
        If MsgBox(PLHD_T("CFG_REBUILD_ASK"), vbYesNo + vbQuestion, "T17 PLHD View") <> vbYes Then Exit Sub
    End If
    If PLHD_Cfg_Build(ws, True) Is Nothing Then MsgBox PLHD_T("CFG_FAIL"), vbExclamation, "T17 PLHD View": Exit Sub
    PLHD_ApplyViewFor ws
    MsgBox PLHD_T("CFG_BUILT"), vbInformation, "T17 PLHD View"
End Sub

Public Sub PLHD_SyncConfig()
    Dim ws As Worksheet
    If TypeName(ActiveSheet) <> "Worksheet" Then Exit Sub
    Set ws = ActiveSheet
    If Not PLHD_IsTarget(ws) Then MsgBox PLHD_T("NOT_PLHD"), vbExclamation, "T17 PLHD View": Exit Sub
    If PLHD_Cfg_Sync(ws) Then
        PLHD_ApplyViewFor ws
        MsgBox PLHD_T("CFG_SYNC_DONE"), vbInformation, "T17 PLHD View"
    Else
        MsgBox PLHD_T("CFG_FAIL"), vbExclamation, "T17 PLHD View"
    End If
End Sub

'==============================================================================
' HAM CHO USERFORM (form chi goi cac ham nay -> code-behind rat ngan)
'   Quy uoc: dong thu i cua ListBox (i = 0..n-1) ung voi dong CFG_FIRST_ROW + i cua PLHD_CFG.
'   key = "PERMANENT" hoac ma che do.
'==============================================================================
Public Sub PLHD_Cfg_FillList(ByVal lst As Object, ByVal cfg As Worksheet, ByVal key As String)
    Dim r As Long, lastR As Long, i As Long, mc As Long, isPerm As Boolean, perm As Boolean, v As Boolean
    lst.Clear
    isPerm = (StrComp(key, CFG_KEY_PERM, vbTextCompare) = 0)
    If Not isPerm Then mc = PLHD_Cfg_ModeCol(cfg, key)
    lastR = LastCfgRow(cfg)
    For r = CFG_FIRST_ROW To lastR
        i = r - CFG_FIRST_ROW
        lst.AddItem CellText(cfg.Cells(r, 1))
        lst.List(i, 1) = CellText(cfg.Cells(r, 2))
        lst.List(i, 2) = CellText(cfg.Cells(r, 3))
        perm = PLHD_Cfg_Flag(cfg.Cells(r, CFG_COL_PERM).Value2)
        If isPerm Then
            lst.List(i, 3) = ""
            v = perm
        Else
            lst.List(i, 3) = IIf(perm, PLHD_T("CFG_ALWAYS"), "")
            v = perm
            If mc > 0 Then v = v Or PLHD_Cfg_Flag(cfg.Cells(r, mc).Value2)
        End If
        lst.Selected(i) = v
    Next r
End Sub

Public Sub PLHD_Cfg_SaveList(ByVal lst As Object, ByVal cfg As Worksheet, ByVal key As String)
    Dim i As Long, r As Long, mc As Long, isPerm As Boolean
    isPerm = (StrComp(key, CFG_KEY_PERM, vbTextCompare) = 0)
    If isPerm Then
        mc = CFG_COL_PERM
    Else
        mc = PLHD_Cfg_ModeCol(cfg, key)
        If mc = 0 Then Exit Sub
    End If
    For i = 0 To lst.ListCount - 1
        r = CFG_FIRST_ROW + i
        If isPerm Then
            cfg.Cells(r, mc).Value2 = IIf(lst.Selected(i), "x", "")
        ElseIf Not PLHD_Cfg_Flag(cfg.Cells(r, CFG_COL_PERM).Value2) Then
            cfg.Cells(r, mc).Value2 = IIf(lst.Selected(i), "x", "")      ' cot PERMANENT khong ghi
        End If
    Next i
End Sub

' Tich/bo tich ca nhom (cung ten nhom o cot 2 cua ListBox) voi dong dang chon.
Public Sub PLHD_Cfg_TickGroup(ByVal lst As Object, ByVal state As Boolean)
    Dim i As Long, g As String, k As Long
    k = lst.ListIndex
    If k < 0 Then Exit Sub
    g = CStr(lst.List(k, 2))
    For i = 0 To lst.ListCount - 1
        If CStr(lst.List(i, 2)) = g Then lst.Selected(i) = state
    Next i
End Sub

Public Sub PLHD_Cfg_TickAll(ByVal lst As Object, ByVal state As Boolean)
    Dim i As Long
    For i = 0 To lst.ListCount - 1
        lst.Selected(i) = state
    Next i
End Sub

' Chuoi tom tat cac cot dang tich, gop dai: "A:I, K:L, S, T:AA".
Public Function PLHD_Cfg_RangeText(ByVal lst As Object, ByVal ws As Worksheet) As String
    Dim i As Long, idx As Long, startI As Long, prevI As Long, s As String, n As Long
    startI = 0: prevI = 0
    For i = 0 To lst.ListCount - 1
        If lst.Selected(i) Then
            n = n + 1
            idx = ws.Range(CStr(lst.List(i, 0)) & "1").Column
            If startI = 0 Then
                startI = idx: prevI = idx
            ElseIf idx = prevI + 1 Then
                prevI = idx
            Else
                s = s & RangeTxt(ws, startI, prevI) & ", "
                startI = idx: prevI = idx
            End If
        End If
    Next i
    If startI > 0 Then s = s & RangeTxt(ws, startI, prevI)
    PLHD_Cfg_RangeText = n & " / " & lst.ListCount & ":  " & s
End Function

Private Function RangeTxt(ByVal ws As Worksheet, ByVal a As Long, ByVal b As Long) As String
    If a = b Then
        RangeTxt = ColLetter(ws, a)
    Else
        RangeTxt = ColLetter(ws, a) & ":" & ColLetter(ws, b)
    End If
End Function
