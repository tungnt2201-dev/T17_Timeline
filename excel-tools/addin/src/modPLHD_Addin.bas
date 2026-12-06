Attribute VB_Name = "modPLHD_Addin"
Option Explicit
'==============================================================================
' MODULE  : modPLHD_Addin      (vong doi add-in, giao dien nut, tu cai, chan doan)
' CHI DUNG TRONG FILE .xlam. Neu import thu cong vao PERSONAL.XLSB thi KHONG can module nay.
'------------------------------------------------------------------------------
' THU TU CHAY KHI EXCEL TAI ADD-IN
'   ThisWorkbook.Workbook_Open -> PLHD_Addin_Start
'       1) Ten file != T17_PLHD_View.xlam (dang chay tu file cai dat/Setup)?
'              -> hoi nguoi dung co cai vao thu muc Add-ins khong (PLHD_OfferInstall)
'       2) Dung thanh nut "T17 PLHD" (PLHD_BuildBar)  -> hien o the Add-ins > Custom Toolbars
'       3) Neu cai dat "AutoView" = 1 (mac dinh) -> bat tu dong (PLHD_EnableAutoViewQuiet)
'   ThisWorkbook.Workbook_BeforeClose / Workbook_AddinUninstall -> PLHD_Addin_Stop
'       -> go thanh nut, tat su kien.
'
' CAI DAT LUU TRONG REGISTRY (VBA SaveSetting/GetSetting, khu vuc nguoi dung, khong can Admin)
'   HKCU\Software\VB and VBA Program Settings\T17_PLHD_View\Options
'       AutoView = 1|0   (mac dinh 1)      Verbose = 1|0 (ghi log chi tiet, mac dinh 0)
'   Xoa toan bo cai dat:  DeleteSetting "T17_PLHD_View"
'
' CAC NUT -> THU TUC
'   Ap dung -> PLHD_ApplyView        Hien tat ca -> PLHD_ShowAll      An/hien J:R -> PLHD_ToggleContext
'   Tu dong -> PLHD_ToggleAutoView   Chan doan   -> PLHD_Diagnose     Gioi thieu  -> PLHD_About
'   Go cai dat -> PLHD_Uninstall
'
' LOI THUONG GAP
'   * Khong thay nut: macro bi chan (Trust Center) hoac add-in chua tick trong
'     Developer > Excel Add-ins. Nut o the "Add-ins" (khong phai the Home).
'   * Mo file Setup nhung khong hien hoi cai: bam "Enable Content/Enable Macros" o thanh vang.
'   * "Khong cai duoc add-in": Excel dang chay ban cu cung ten -> dong het Excel, mo lai file Setup.
'==============================================================================

Public Const ADDIN_NAME As String = "T17 PLHD View"
Public Const ADDIN_VERSION As String = "1.0.0"
' Ten file dung de cai. File Setup co ten KHAC (T17_PLHD_View_Setup.xlam) de co the cai de len ban cu.
Public Const ADDIN_FILE As String = "T17_PLHD_View.xlam"

Private Const SETTINGS_APP As String = "T17_PLHD_View"
Private Const BAR_NAME As String = "T17_PLHD_Bar"
Private Const TAG_AUTO As String = "T17_AUTO"

' Hang so Office (khong phu thuoc tham chieu thu vien Office de tranh loi "User-defined type not defined")
Private Const BAR_TOP As Long = 1          ' msoBarTop
Private Const CTRL_BUTTON As Long = 1      ' msoControlButton
Private Const BTN_ICON_CAPTION As Long = 3 ' msoButtonIconAndCaption

'------------------------------------------------------------------------------
' KHOI DONG (goi tu ThisWorkbook.Workbook_Open)
'------------------------------------------------------------------------------
Public Sub PLHD_Addin_Start()
    On Error GoTo EH
    PLHD_Log "INF", "Start v" & ADDIN_VERSION & " | file=" & ThisWorkbook.FullName & " | Excel " & Application.Version
    If StrComp(ThisWorkbook.Name, ADDIN_FILE, vbTextCompare) <> 0 Then
        ' Dang chay tu file khac ten (Setup/ban sao) -> de nghi cai dat.
        If PLHD_OfferInstall() Then Exit Sub     ' da cai; ban Setup se tu dong
    End If
    ' Bat tu dong TRUOC khi dung nut de chu "Tu dong: BAT/TAT" dung ngay tu dau.
    If GetSetting(SETTINGS_APP, "Options", "AutoView", "1") = "1" Then PLHD_EnableAutoViewQuiet
    PLHD_BuildBar
    Exit Sub
EH:
    PLHD_LogErr "PLHD_Addin_Start"
End Sub

'------------------------------------------------------------------------------
' DUNG (goi tu Workbook_BeforeClose / Workbook_AddinUninstall)
'------------------------------------------------------------------------------
Public Sub PLHD_Addin_Stop()
    On Error Resume Next
    PLHD_RemoveBar
    PLHD_DisableAutoView
    PLHD_Log "INF", "Stop"
End Sub

'------------------------------------------------------------------------------
' TU CAI: sao chep chinh file nay vao thu muc Add-ins roi dang ky + bat.
'   Tra ve True neu da cai xong (khi do ban Setup se tu dong sau 1 giay).
'   Application.UserLibraryPath = %APPDATA%\Microsoft\AddIns\ (co dau "\" cuoi, khong can Admin).
'------------------------------------------------------------------------------
Private Function PLHD_OfferInstall() As Boolean
    Dim target As String, ai As Object
    On Error GoTo EH
    If MsgBox(PLHD_T("INSTALL_ASK"), vbYesNo + vbQuestion, ADDIN_NAME) <> vbYes Then Exit Function
    target = Application.UserLibraryPath & ADDIN_FILE
    ThisWorkbook.SaveCopyAs target                       ' loi 1004 neu ban cu dang bi khoa (dang chay)
    Set ai = Application.AddIns.Add(Filename:=target, CopyFile:=False)
    ai.Installed = True                                  ' nap ngay -> chay Workbook_Open cua ban da cai
    PLHD_Log "INF", "Installed to " & target
    Application.OnTime Now + TimeSerial(0, 0, 1), "'" & ThisWorkbook.Name & "'!PLHD_CloseSetupCopy"
    MsgBox PLHD_T("INSTALL_OK"), vbInformation, ADDIN_NAME
    PLHD_OfferInstall = True
    Exit Function
EH:
    PLHD_LogErr "PLHD_OfferInstall"
    MsgBox PLHD_T("INSTALL_FAIL") & Err.Description & vbCrLf & PLHD_LogPath(), vbExclamation, ADDIN_NAME
    PLHD_OfferInstall = False
End Function

' Dong ban Setup sau khi da cai (chay qua OnTime de khong dong chinh no giua Workbook_Open).
Public Sub PLHD_CloseSetupCopy()
    On Error Resume Next
    ThisWorkbook.Close SaveChanges:=False
End Sub

'------------------------------------------------------------------------------
' GIAO DIEN: thanh nut "T17 PLHD". Excel 2007+ dua CommandBar tuy chinh vao the
' Add-ins (nhom Custom Toolbars). Temporary:=True -> khong luu lai trong Excel.xlb,
' moi lan mo Excel dung lai, nen khong de lai rac khi go add-in.
'------------------------------------------------------------------------------
Public Sub PLHD_BuildBar()
    Dim cb As Object
    On Error GoTo EH
    PLHD_RemoveBar
    Set cb = Application.CommandBars.Add(Name:=BAR_NAME, Position:=BAR_TOP, Temporary:=True)
    cb.Visible = True
    AddButton cb, "BAR_APPLY", "TIP_APPLY", "PLHD_ApplyView", 1087, ""
    AddButton cb, "BAR_ALL", "TIP_ALL", "PLHD_ShowAll", 1016, ""
    AddButton cb, "BAR_COLS", "TIP_COLS", "PLHD_OpenColumnConfig", 1984, ""
    AddButton cb, "BAR_CFGSYNC", "TIP_CFGSYNC", "PLHD_SyncConfig", 459, ""
    AddButton cb, "BAR_CTX", "TIP_CTX", "PLHD_ToggleContext", 487, ""
    AddButton cb, IIf(PLHD_IsAutoViewOn(), "BAR_AUTO_ON", "BAR_AUTO_OFF"), "TIP_AUTO", "PLHD_ToggleAutoView", 37, TAG_AUTO
    AddButton cb, "BAR_DIAG", "TIP_DIAG", "PLHD_Diagnose", 984, ""
    AddButton cb, "BAR_ABOUT", "TIP_ABOUT", "PLHD_About", 984, ""
    AddButton cb, "BAR_UNINST", "TIP_UNINST", "PLHD_Uninstall", 67, ""
    Exit Sub
EH:
    PLHD_LogErr "PLHD_BuildBar"
End Sub

' Them 1 nut. capKey/tipKey = ma thong bao trong modPLHD_Text; proc = ten Sub se chay.
' FaceId (bieu tuong dung san cua Office) loi thi bo qua - nut van chay, chi thieu icon.
Private Sub AddButton(ByVal cb As Object, ByVal capKey As String, ByVal tipKey As String, _
        ByVal proc As String, ByVal faceId As Long, ByVal tagText As String)
    Dim b As Object
    Set b = cb.Controls.Add(Type:=CTRL_BUTTON)
    b.Caption = PLHD_T(capKey)
    b.TooltipText = PLHD_T(tipKey)
    b.OnAction = "'" & ThisWorkbook.Name & "'!" & proc
    If Len(tagText) > 0 Then b.Tag = tagText
    On Error Resume Next
    b.Style = BTN_ICON_CAPTION
    b.FaceId = faceId
End Sub

Public Sub PLHD_RemoveBar()
    On Error Resume Next
    Application.CommandBars(BAR_NAME).Delete
End Sub

' Doi chu nut "Tu dong: BAT/TAT" theo trang thai hien tai.
Private Sub RefreshAutoCaption()
    Dim c As Object
    On Error Resume Next
    Set c = Application.CommandBars(BAR_NAME).FindControl(Tag:=TAG_AUTO)
    If Not c Is Nothing Then
        c.Caption = PLHD_T(IIf(PLHD_IsAutoViewOn(), "BAR_AUTO_ON", "BAR_AUTO_OFF"))
    End If
End Sub

'------------------------------------------------------------------------------
' NUT: bat/tat tu dong, nho lua chon cho lan mo Excel sau
'------------------------------------------------------------------------------
Public Sub PLHD_ToggleAutoView()
    On Error GoTo EH
    If PLHD_IsAutoViewOn() Then
        PLHD_DisableAutoView
        SaveSetting SETTINGS_APP, "Options", "AutoView", "0"
        MsgBox PLHD_T("AUTO_OFF_SAVED"), vbInformation, ADDIN_NAME
    Else
        PLHD_EnableAutoViewQuiet
        SaveSetting SETTINGS_APP, "Options", "AutoView", "1"
        MsgBox PLHD_T("AUTO_ON_SAVED"), vbInformation, ADDIN_NAME
    End If
    RefreshAutoCaption
    Exit Sub
EH:
    PLHD_LogErr "PLHD_ToggleAutoView"
End Sub

Public Sub PLHD_About()
    MsgBox PLHD_T("ABOUT") & ADDIN_VERSION & vbCrLf & ThisWorkbook.FullName & vbCrLf & _
           "Log: " & PLHD_LogPath(), vbInformation, ADDIN_NAME
End Sub

'------------------------------------------------------------------------------
' GO CAI DAT: bo tick add-in (Installed=False). File dang bi khoa khi Excel con mo
' nen khong xoa duoc ngay; thong bao duong dan de xoa sau (hoac chay Uninstall_*.cmd).
'------------------------------------------------------------------------------
Public Sub PLHD_Uninstall()
    Dim a As Object, p As String
    On Error GoTo EH
    If MsgBox(PLHD_T("UNINSTALL_ASK"), vbYesNo + vbQuestion, ADDIN_NAME) <> vbYes Then Exit Sub
    p = ThisWorkbook.FullName
    PLHD_Addin_Stop
    MsgBox PLHD_T("UNINSTALL_OK") & p, vbInformation, ADDIN_NAME
    ' Bo tick CUOI CUNG: viec nay co the go chinh add-in dang chay nen khong lam gi sau do.
    For Each a In Application.AddIns
        If StrComp(a.Name, ADDIN_FILE, vbTextCompare) = 0 Then a.Installed = False
    Next a
    Exit Sub
EH:
    PLHD_LogErr "PLHD_Uninstall"
End Sub

'------------------------------------------------------------------------------
' CHAN DOAN: tao bao cao %TEMP%\T17_PLHD_Diagnose.txt va mo bang Notepad.
'   Noi dung: phien ban add-in/Excel/Windows, trang thai su kien, sheet dang mo co
'   phai PLHD khong (neu khong: o nao sai), trang thai an/hien tung vung cot, danh
'   sach add-in dang bat, workbook dang mo, 25 dong cuoi cua log.
'   Bao cao la ASCII (khong dau) de mo duoc o moi may. Gui file nay khi can ho tro.
'------------------------------------------------------------------------------
Public Sub PLHD_Diagnose()
    Dim p As String, f As Integer, ws As Worksheet, why As String
    Dim a As Object, wb As Object, areas As Variant, i As Long
    On Error GoTo EH
    p = Environ$("TEMP") & "\T17_PLHD_Diagnose.txt"
    f = FreeFile
    Open p For Output As #f
    Print #f, "=== T17 PLHD View - BAO CAO CHAN DOAN ==="
    Print #f, "Thoi diem        : " & Format$(Now, "yyyy-mm-dd hh:nn:ss")
    Print #f, "Add-in           : " & ADDIN_NAME & " v" & ADDIN_VERSION
    Print #f, "File add-in      : " & ThisWorkbook.FullName
    Print #f, "Excel            : " & Application.Version & " (build " & Application.Build & ")"
    Print #f, "He dieu hanh     : " & Application.OperatingSystem
    Print #f, "Thu muc Add-ins  : " & Application.UserLibraryPath
    Print #f, "EnableEvents     : " & Application.EnableEvents & IIf(Application.EnableEvents, "", "   <-- DANG TAT: tu dong se khong chay! Chay Sub nhanh: Application.EnableEvents=True")
    Print #f, "Calculation      : " & Application.Calculation
    Print #f, "Tu dong (AutoView): " & IIf(PLHD_IsAutoViewOn(), "BAT", "TAT") & "   (cai dat luu: " & GetSetting(SETTINGS_APP, "Options", "AutoView", "1") & ")"
    Print #f, "Log              : " & PLHD_LogPath()
    Print #f, ""
    Print #f, "--- Sheet dang mo ---"
    If TypeName(ActiveSheet) <> "Worksheet" Then
        Print #f, "Khong co worksheet dang mo (hoac la chart sheet)."
    Else
        Set ws = ActiveSheet
        Print #f, "Workbook         : " & ws.Parent.Name
        Print #f, "Sheet            : " & ws.Name
        Print #f, "Bao ve (Protect) : " & ws.ProtectContents & IIf(ws.ProtectContents, "   <-- sheet bi khoa: an/hien cot se loi", "")
        If PLHD_CheckTarget(ws, why) Then
            Print #f, "Cau truc PLHD    : KHOP"
            Print #f, "B2 (che do)      : " & DescribeB2(ws)
            areas = Array("A:I", "J:R", "S:S", "T:AA", "AB:AI", "AJ:AP", "AQ:AX", "AY:BE", "BF:BL")
            For i = LBound(areas) To UBound(areas)
                Print #f, "Cot " & Left$(areas(i) & Space$(7), 7) & ": " & HiddenState(ws, CStr(areas(i)))
            Next i
        Else
            Print #f, "Cau truc PLHD    : KHONG KHOP"
            Print #f, "Ly do            : " & why
        End If
    End If
    Print #f, ""
    Print #f, "--- Add-in dang bat ---"
    For Each a In Application.AddIns
        If a.Installed Then Print #f, a.Name & "  |  " & a.Path
    Next a
    Print #f, ""
    Print #f, "--- Workbook dang mo ---"
    For Each wb In Application.Workbooks
        Print #f, wb.Name & "  |  " & wb.Path
    Next wb
    Print #f, ""
    Print #f, "--- 25 dong cuoi cua log ---"
    Close #f
    AppendLogTail p, 25
    Shell "notepad.exe """ & p & """", vbNormalFocus
    MsgBox PLHD_T("DIAG_DONE") & p, vbInformation, ADDIN_NAME
    Exit Sub
EH:
    PLHD_LogErr "PLHD_Diagnose"
    On Error Resume Next
    Close #f
    MsgBox "Diagnose error: " & Err.Description, vbExclamation, ADDIN_NAME
End Sub

' Mo ta o B2: gia tri + vung cot tuong ung (hoac "khong hop le").
Private Function DescribeB2(ByVal ws As Object) As String
    Dim v As Variant, m As String, area As String
    v = ws.Range("B2").Value2
    If IsError(v) Then
        DescribeB2 = "(o chua ma loi)  <-- khong hop le"
        Exit Function
    End If
    m = UCase$(Trim$(CStr(v)))
    area = PLHD_AreaForMode(m)
    If Len(area) = 0 Then
        DescribeB2 = "'" & m & "'  <-- KHONG HOP LE (can: ALL, PLHD_GH, PLHD_GT, PLHD_ND, PLHD_TONGHOP, BB_LV, CV_AB, CV_BA)"
    Else
        DescribeB2 = m & "  -> vung " & area
    End If
End Function

' "an" | "hien" | "mot phan" cho 1 vung cot. Hidden tra ve Null khi vung co ca cot an lan cot hien.
Private Function HiddenState(ByVal ws As Object, ByVal cols As String) As String
    Dim v As Variant
    v = ws.Columns(cols).Hidden
    If IsNull(v) Then
        HiddenState = "mot phan"
    ElseIf v Then
        HiddenState = "an"
    Else
        HiddenState = "hien"
    End If
End Function

' Them n dong cuoi cua file log vao cuoi file bao cao.
Private Sub AppendLogTail(ByVal reportPath As String, ByVal n As Long)
    Dim lines() As String, cnt As Long, f As Integer, g As Integer, s As String, i As Long, k As Long
    On Error GoTo EH
    ReDim lines(0 To n - 1)
    If Len(Dir$(PLHD_LogPath())) = 0 Then
        g = FreeFile
        Open reportPath For Append As #g
        Print #g, "(chua co log)"
        Close #g
        Exit Sub
    End If
    f = FreeFile
    Open PLHD_LogPath() For Input As #f
    Do While Not EOF(f)
        Line Input #f, s
        lines(cnt Mod n) = s                 ' vong tron: giu n dong moi nhat
        cnt = cnt + 1
    Loop
    Close #f
    g = FreeFile
    Open reportPath For Append As #g
    If cnt < n Then k = 0 Else k = cnt Mod n
    For i = 0 To IIf(cnt < n, cnt, n) - 1
        Print #g, lines((k + i) Mod n)
    Next i
    Close #g
    Exit Sub
EH:
    PLHD_LogErr "AppendLogTail"
End Sub
