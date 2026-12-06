Attribute VB_Name = "PLHD_View"
Option Explicit
'==============================================================================
' MODULE  : PLHD_View            (loi chinh cua add-in T17 PLHD View)
' PHIEN BAN: 1.2.0 (goc: PLHD_View.bas cua T17 Timeline v3.15)
'------------------------------------------------------------------------------
' MUC DICH
'   An/hien COT cua sheet "PLHD" (ten that: "PLH" & ChrW(272)) theo che do ghi
'   o o B2. KHONG doc/ghi HDCP, KHONG xoa dong, KHONG sua gia tri o nao ngoai
'   ca viec an/hien cot (va dat B2 = "ALL" khi chay PLHD_ShowAll).
'
' PHU THUOC
'   - CPLHDViewEvents.cls : lop bat su kien SheetChange (bat buoc neu dung tu dong)
'   - modPLHD_Text.bas    : van ban tieng Viet (ham PLHD_T)
'   Hai file tren phai duoc import CUNG module nay neu khong dung file .xlam.
'
' CAU HINH TUNG COT (v1.1): sheet PLHD_CFG trong workbook (xem module PLHD_Cfg). Khi co sheet nay,
'   ma tran vung ben duoi chi dung de TAO bang mac dinh; viec an/hien doc theo bang.
'
' MA TRAN CU (chi con la mac dinh khi tao PLHD_CFG; neu CHUA co PLHD_CFG van dung nhu cu)
'   ALL=T:BL  PLHD_GH=T:AA  PLHD_GT=AB:AI  PLHD_ND=AJ:AP  PLHD_TONGHOP=T:AP
'   BB_LV=AQ:AX  CV_AB=AY:BE  CV_BA=BF:BL      (cot A:I va S luon hien)
'   Cot J:R (tra cuu hop dong) chi hien o che do ALL; dung PLHD_ToggleContext de bat/tat.
'
' CAC LENH GOI TU ALT+F8 (khong tham so)
'   PLHD_ApplyView, PLHD_ShowAll, PLHD_ToggleContext,
'   PLHD_EnableAutoView, PLHD_DisableAutoView
'
' NHAT KY (LOG)
'   File %TEMP%\T17_PLHD_View.log . Ghi loi (ERR) va su kien chinh (INF).
'   Bat ghi chi tiet (DBG):  SaveSetting "T17_PLHD_View", "Options", "Verbose", "1"
'
' LOI THUONG GAP -> XEM MUC "TROUBLESHOOT" TRONG HUONG_DAN_ADDIN_PLHD.md
'   * "Hay mo sheet PLHD..."  -> sheet dang mo khong khop cau truc: chay "Chan doan".
'   * Doi B2 nhung cot khong doi -> tu dong dang TAT, hoac Application.EnableEvents=False.
'   * "Khong doi duoc cot..." -> sheet bi Protect, hoac cot dang bi nhom/khoa.
'==============================================================================

' Bien giu doi tuong bat su kien. Con song suot phien Excel; Nothing = dang tat.
Private gViewEvents As CPLHDViewEvents

Private Const SETTINGS_APP As String = "T17_PLHD_View"

'------------------------------------------------------------------------------
' TEN SHEET: "PLHD" co chu D gach ngang (U+0110). Dung ChrW de file .bas la ASCII thuan,
' tranh loi ma hoa khi import (VBE doc file theo code page ANSI cua may).
'------------------------------------------------------------------------------
Public Function PLHD_SheetName() As String
    PLHD_SheetName = "PLH" & ChrW(272)
End Function

'------------------------------------------------------------------------------
' LOG: ghi 1 dong vao %TEMP%\T17_PLHD_View.log. Khong bao gio gay loi cho nguoi goi.
'   level: "ERR" | "INF" | "DBG" (DBG chi ghi khi Verbose=1)
'------------------------------------------------------------------------------
Public Function PLHD_LogPath() As String
    PLHD_LogPath = Environ$("TEMP") & "\T17_PLHD_View.log"
End Function

Public Sub PLHD_Log(ByVal level As String, ByVal msg As String)
    Dim p As String, f As Integer
    On Error Resume Next
    If level = "DBG" Then
        If GetSetting(SETTINGS_APP, "Options", "Verbose", "0") <> "1" Then Exit Sub
    End If
    p = PLHD_LogPath()
    ' Xoay vong: file > 256 KB thi xoa de khong phinh vo han.
    If Len(Dir$(p)) > 0 Then
        If FileLen(p) > 262144 Then Kill p
    End If
    f = FreeFile
    Open p For Append As #f
    Print #f, Format$(Now, "yyyy-mm-dd hh:nn:ss") & " [" & level & "] " & msg
    Close #f
End Sub

' Ghi loi hien tai (Err) kem ten thu tuc. Goi ngay dau nhan loi, truoc khi lam gi khac.
Public Sub PLHD_LogErr(ByVal proc As String)
    PLHD_Log "ERR", proc & " | Err " & Err.Number & " | " & Err.Description & " | src=" & Err.Source
End Sub

'------------------------------------------------------------------------------
' KIEM TRA SHEET DICH
'   Chi coi la sheet PLHD khi ten + cac o tieu de co dinh khop. Muc dich: khong bao
'   gio an cot cua sheet khac (vi du HDCP) du ten sheet bi trung.
'   reason (ByRef): neu khong khop -> mo ta o nao sai (dung cho "Chan doan").
'   Thu tu kiem tra: ten sheet truoc (re nhat) vi ham nay chay moi lan o nao do
'   thay doi o BAT KY workbook nao khi tu dong dang bat.
'------------------------------------------------------------------------------
Public Function PLHD_CheckTarget(ByVal ws As Worksheet, ByRef reason As String) As Boolean
    On Error GoTo Fail
    reason = ""
    If ws.Name <> PLHD_SheetName() Then
        reason = "Ten sheet la '" & ws.Name & "', can ten PLH + chu D gach ngang (PLHD)."
        Exit Function
    End If
    If Not CellMatches(ws, "A5", "DocType", 0, reason) Then Exit Function
    If Not CellMatches(ws, "C5", "InstanceID", 0, reason) Then Exit Function
    If Not CellMatches(ws, "G5", "Status", 0, reason) Then Exit Function
    ' O dau moi vung nghiep vu: chi can 2 ky tu dau (so thu tu vung)
    If Not CellMatches(ws, "T4", "04", 2, reason) Then Exit Function
    If Not CellMatches(ws, "AB4", "05", 2, reason) Then Exit Function
    If Not CellMatches(ws, "AJ4", "06", 2, reason) Then Exit Function
    If Not CellMatches(ws, "AQ4", "07", 2, reason) Then Exit Function
    If Not CellMatches(ws, "AY4", "08", 2, reason) Then Exit Function
    If Not CellMatches(ws, "BF4", "09", 2, reason) Then Exit Function
    PLHD_CheckTarget = True
    Exit Function
Fail:
    ' Thuong do o chua ma loi (#REF!, #N/A) -> CStr that bai. Coi nhu khong khop.
    reason = "Khong doc duoc o kiem tra (" & Err.Description & ")."
    PLHD_CheckTarget = False
End Function

' So sanh 1 o voi gia tri ky vong. prefixLen=0: so sanh nguyen chuoi; >0: chi so N ky tu dau.
' Loi (o chua ma loi) duoc de cho ham goi xu ly (On Error cua PLHD_CheckTarget).
Private Function CellMatches(ByVal ws As Worksheet, ByVal addr As String, _
        ByVal expected As String, ByVal prefixLen As Long, ByRef reason As String) As Boolean
    Dim actual As String
    actual = CStr(ws.Range(addr).Value2)
    If prefixLen > 0 Then
        CellMatches = (Left$(actual, prefixLen) = expected)
    Else
        CellMatches = (actual = expected)
    End If
    If Not CellMatches Then
        reason = "O " & addr & " can " & IIf(prefixLen > 0, "bat dau bang '", "la '") & expected & _
                 "' nhung dang la '" & actual & "'."
    End If
End Function

Public Function PLHD_IsTarget(ByVal ws As Worksheet) As Boolean
    Dim why As String
    PLHD_IsTarget = PLHD_CheckTarget(ws, why)
End Function

' Lay sheet PLHD dang mo (ActiveSheet). Khong phai -> bao loi, tra ve Nothing.
Private Function CurrentPLHD() As Worksheet
    If TypeName(ActiveSheet) = "Worksheet" Then
        If PLHD_IsTarget(ActiveSheet) Then
            Set CurrentPLHD = ActiveSheet
            Exit Function
        End If
    End If
    MsgBox PLHD_T("NOT_PLHD"), vbExclamation, "T17 PLHD View"
End Function

'------------------------------------------------------------------------------
' CHE DO -> VUNG COT. Tra ve "" neu che do khong hop le.
' Muon them che do moi: them 1 dong Case + cap nhat MODE_LIST + tai lieu.
'------------------------------------------------------------------------------
Public Function PLHD_AreaForMode(ByVal modeText As String) As String
    Select Case modeText
        Case "ALL":          PLHD_AreaForMode = "T:BL"
        Case "PLHD_GH":      PLHD_AreaForMode = "T:AA"
        Case "PLHD_GT":      PLHD_AreaForMode = "AB:AI"
        Case "PLHD_ND":      PLHD_AreaForMode = "AJ:AP"
        Case "PLHD_TONGHOP": PLHD_AreaForMode = "T:AP"
        Case "BB_LV":        PLHD_AreaForMode = "AQ:AX"
        Case "CV_AB":        PLHD_AreaForMode = "AY:BE"
        Case "CV_BA":        PLHD_AreaForMode = "BF:BL"
        Case Else:           PLHD_AreaForMode = ""
    End Select
End Function

'------------------------------------------------------------------------------
' LENH: ap dung che do theo B2 cho sheet PLHD dang mo (goi duoc tu Alt+F8 / nut).
'------------------------------------------------------------------------------
Public Sub PLHD_ApplyView()
    Dim ws As Worksheet
    Set ws = CurrentPLHD()
    If ws Is Nothing Then Exit Sub
    PLHD_ApplyViewFor ws
End Sub

'------------------------------------------------------------------------------
' LOI CHINH: an/hien cot cho 1 sheet cu the.
'   silent=True : dung khi goi tu su kien (khong hien MsgBox, chi hien thanh trang thai)
'   Dam bao an toan: neu loi giua chung -> hien lai TOAN BO cot A:BL de khong "mat" du lieu.
'   ScreenUpdating luon duoc tra ve gia tri cu.
'------------------------------------------------------------------------------
Public Sub PLHD_ApplyViewFor(ByVal ws As Worksheet, Optional ByVal silent As Boolean = False)
    Dim modeText As String, area As String, v As Variant
    Dim oldScreen As Boolean, changed As Boolean, errText As String
    Dim cfg As Worksheet, missing As Long

    If Not PLHD_IsTarget(ws) Then Exit Sub

    ' B2 co the chua ma loi (#N/A) -> IsError truoc khi CStr.
    v = ws.Range("B2").Value2
    If IsError(v) Then
        modeText = ""
    Else
        modeText = UCase$(Trim$(CStr(v)))
    End If

    ' CACH MOI (v1.1): neu workbook co sheet PLHD_CFG -> an/hien theo tung cot trong bang do.
    Set cfg = PLHD_Cfg_Find(ws.Parent)
    If Not cfg Is Nothing Then
        oldScreen = Application.ScreenUpdating
        On Error GoTo Failed
        Application.ScreenUpdating = False
        changed = True
        If PLHD_Cfg_Apply(ws, cfg, modeText, missing) Then
            Application.ScreenUpdating = oldScreen
            If missing > 0 Then
                PLHD_Log "ERR", "PLHD_CFG: " & missing & " dong khong tim thay cot tuong ung (hay chay Dong bo cau hinh)"
                PLHD_StatusMsg PLHD_T("CFG_MISSING")
            End If
            PLHD_Log "DBG", "ApplyView(cfg) mode=" & modeText
            Exit Sub
        End If
        Application.ScreenUpdating = oldScreen
        On Error GoTo 0
        changed = False
        PLHD_Log "INF", "B2 khong co trong PLHD_CFG: '" & modeText & "'"
        If silent Then
            PLHD_StatusMsg PLHD_T("STATUS_BAD_MODE")
        Else
            MsgBox PLHD_T("BAD_MODE") & PLHD_Cfg_ModeText(cfg), vbExclamation, "T17 PLHD View"
        End If
        Exit Sub
    End If

    ' CACH CU (chua co PLHD_CFG): dung ma tran vung gan cung.
    area = PLHD_AreaForMode(modeText)
    If Len(area) = 0 Then
        PLHD_Log "INF", "B2 khong hop le: '" & modeText & "' (sheet " & ws.Parent.Name & ")"
        If silent Then
            PLHD_StatusMsg PLHD_T("STATUS_BAD_MODE")
        Else
            MsgBox PLHD_T("BAD_MODE"), vbExclamation, "T17 PLHD View"
        End If
        Exit Sub
    End If

    oldScreen = Application.ScreenUpdating
    On Error GoTo Failed
    Application.ScreenUpdating = False
    changed = True
    With ws
        .Columns("A:S").Hidden = False                       ' A:S luon hien truoc
        .Columns("T:BL").Hidden = (modeText <> "ALL")        ' an het vung phu luc/BB/CV neu khong phai ALL
        .Columns(area).Hidden = False                        ' hien dung vung cua che do
        ' Che do gon: giu A:I va canh bao S. J:R (tra cuu HD) an tru khi ALL;
        ' bat lai bang PLHD_ToggleContext.
        .Columns("J:R").Hidden = (modeText <> "ALL")
    End With
    Application.ScreenUpdating = oldScreen
    PLHD_Log "DBG", "ApplyView mode=" & modeText & " area=" & area
    Exit Sub

Failed:
    errText = Err.Description
    PLHD_LogErr "PLHD_ApplyViewFor"
    On Error Resume Next
    If changed Then ws.Columns("A:BL").Hidden = False        ' lui ve trang thai an toan
    Application.ScreenUpdating = oldScreen
    If silent Then
        PLHD_StatusMsg PLHD_T("COL_FAIL") & errText
    Else
        MsgBox PLHD_T("COL_FAIL") & errText, vbExclamation, "T17 PLHD View"
    End If
End Sub

'------------------------------------------------------------------------------
' LENH: dat B2 = "ALL" va hien het cot. Tam tat su kien de viec dat B2 khong kich
' ap dung 2 lan; luon bat lai su kien o ca duong loi.
'------------------------------------------------------------------------------
Public Sub PLHD_ShowAll()
    Dim ws As Worksheet, oldEvents As Boolean
    Set ws = CurrentPLHD()
    If ws Is Nothing Then Exit Sub
    oldEvents = Application.EnableEvents
    On Error GoTo Failed
    Application.EnableEvents = False
    ws.Range("B2").Value2 = "ALL"
    Application.EnableEvents = oldEvents
    PLHD_ApplyViewFor ws
    Exit Sub
Failed:
    PLHD_LogErr "PLHD_ShowAll"
    Application.EnableEvents = oldEvents
    MsgBox PLHD_T("ALL_FAIL") & Err.Description, vbExclamation, "T17 PLHD View"
End Sub

'------------------------------------------------------------------------------
' LENH: bat/tat nhom cot J:R (tra cuu hop dong). Doc trang thai tu cot J.
'------------------------------------------------------------------------------
Public Sub PLHD_ToggleContext()
    Dim ws As Worksheet
    Set ws = CurrentPLHD()
    If ws Is Nothing Then Exit Sub
    On Error GoTo Failed
    ws.Columns("J:R").Hidden = Not ws.Columns("J").Hidden
    Exit Sub
Failed:
    PLHD_LogErr "PLHD_ToggleContext"
    MsgBox PLHD_T("TOGGLE_FAIL") & Err.Description, vbExclamation, "T17 PLHD View"
End Sub

'------------------------------------------------------------------------------
' TU DONG: khi o B2 cua sheet PLHD thay doi -> ap dung che do ngay.
'   Hoat dong tren moi workbook dang mo, trong phien Excel hien tai.
'   Neu dung add-in (.xlam): tu bat khi mo Excel (co the tat bang nut "Tu dong").
'------------------------------------------------------------------------------
Public Sub PLHD_EnableAutoViewQuiet()
    On Error GoTo Failed
    If gViewEvents Is Nothing Then
        Set gViewEvents = New CPLHDViewEvents
    End If
    Set gViewEvents.App = Application
    PLHD_Log "INF", "AutoView ON"
    Exit Sub
Failed:
    PLHD_LogErr "PLHD_EnableAutoViewQuiet"
End Sub

Public Sub PLHD_EnableAutoView()
    PLHD_EnableAutoViewQuiet
    MsgBox PLHD_T("AUTO_ON"), vbInformation, "T17 PLHD View"
End Sub

Public Sub PLHD_DisableAutoView()
    On Error Resume Next
    If Not gViewEvents Is Nothing Then Set gViewEvents.App = Nothing
    Set gViewEvents = Nothing
    PLHD_Log "INF", "AutoView OFF"
End Sub

' Cho giao dien/chan doan: tu dong dang bat hay tat.
Public Function PLHD_IsAutoViewOn() As Boolean
    PLHD_IsAutoViewOn = Not (gViewEvents Is Nothing)
End Function

'------------------------------------------------------------------------------
' THANH TRANG THAI (dung thay MsgBox khi dang trong su kien, tranh hop thoai
' xen ngang luc nguoi dung dang go o). Tu xoa sau 6 giay.
'------------------------------------------------------------------------------
Public Sub PLHD_StatusMsg(ByVal msg As String)
    On Error Resume Next
    Application.StatusBar = msg
    Application.OnTime Now + TimeSerial(0, 0, 6), "'" & ThisWorkbook.Name & "'!PLHD_ClearStatus"
End Sub

Public Sub PLHD_ClearStatus()
    On Error Resume Next
    Application.StatusBar = False
End Sub
