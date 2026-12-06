VERSION 1.0 CLASS
BEGIN
  MultiUse = -1  'True
END
Attribute VB_Name = "CPLHDViewEvents"
Attribute VB_GlobalNameSpace = False
Attribute VB_Creatable = False
Attribute VB_PredeclaredId = False
Attribute VB_Exposed = False
Option Explicit
'==============================================================================
' CLASS   : CPLHDViewEvents      (bat su kien cap Application)
' VAI TRO : Lang nghe moi thay doi o (SheetChange) tren MOI workbook dang mo; khi
'           o B2 cua sheet PLHD doi (hoac sheet PLHD_CFG duoc sua) -> goi PLHD_ApplyViewFor.
'           Khi mo workbook (WorkbookOpen) cung ap dung che do dang ghi o B2.
' VONG DOI: Duoc tao/giai phong boi PLHD_EnableAutoViewQuiet / PLHD_DisableAutoView.
'           Excel dong lai -> doi tuong mat; add-in tao lai khi mo Excel (Workbook_Open).
' CHU Y   : - Handler chay MOI LAN o nao do thay doi, nen thoat som va re tien nhat co the
'             (kiem tra 1 o, ten sheet) -> khong lam cham Excel.
'           - Loi trong handler KHONG hien hop thoai; chi ghi log (%TEMP%\T17_PLHD_View.log).
'           - Neu Application.EnableEvents = False (do macro khac quen bat lai) thi handler
'             khong chay -> dau hieu hay gap khi "doi B2 ma cot khong doi".
'==============================================================================

Public WithEvents App As Application
Attribute App.VB_VarHelpID = -1

Private Sub App_SheetChange(ByVal Sh As Object, ByVal Target As Range)
    Dim ws As Worksheet, tgt As Worksheet
    On Error GoTo EH
    If Not TypeOf Sh Is Worksheet Then Exit Sub            ' bo qua chart sheet
    Set ws = Sh
    ' (1) Sua bang cau hinh PLHD_CFG -> ap dung lai ngay cho sheet PLHD cung workbook.
    If ws.Name = CFG_SHEET Then
        Set tgt = FindPLHD(ws.Parent)
        If Not tgt Is Nothing Then PLHD_ApplyViewFor tgt, True
        Exit Sub
    End If
    ' (2) Doi o B2 cua sheet PLHD -> ap dung che do.
    If Not PLHD_IsTarget(ws) Then Exit Sub                 ' khong phai sheet PLHD
    If Target.CountLarge <> 1 Then Exit Sub                ' chi xu ly khi doi dung 1 o
    If Intersect(Target, ws.Range("B2")) Is Nothing Then Exit Sub   ' chi quan tam B2
    PLHD_ApplyViewFor ws, True                             ' True = im lang (khong MsgBox)
    Exit Sub
EH:
    PLHD_LogErr "CPLHDViewEvents.App_SheetChange"
End Sub

' Mo workbook co sheet PLHD -> ap dung che do dang ghi o B2 (dam bao cot khop B2 ngay khi mo file).
Private Sub App_WorkbookOpen(ByVal Wb As Workbook)
    Dim tgt As Worksheet
    On Error GoTo EH
    Set tgt = FindPLHD(Wb)
    If Not tgt Is Nothing Then PLHD_ApplyViewFor tgt, True
    Exit Sub
EH:
    PLHD_LogErr "CPLHDViewEvents.App_WorkbookOpen"
End Sub

Private Function FindPLHD(ByVal Wb As Workbook) As Worksheet
    Dim ws As Worksheet
    On Error Resume Next
    Set ws = Wb.Worksheets(PLHD_SheetName())
    On Error GoTo 0
    If ws Is Nothing Then Exit Function
    If PLHD_IsTarget(ws) Then Set FindPLHD = ws
End Function
