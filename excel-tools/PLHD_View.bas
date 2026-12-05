Attribute VB_Name = "PLHD_View"
Option Explicit

Private gViewEvents As CPLHDViewEvents

Public Function PLHD_IsTarget(ByVal ws As Worksheet) As Boolean
    On Error GoTo NotTarget
    If ws.Name <> "PLH" & ChrW(272) Then Exit Function
    If CStr(ws.Range("A5").Value2) <> "DocType" Then Exit Function
    If CStr(ws.Range("C5").Value2) <> "InstanceID" Then Exit Function
    If CStr(ws.Range("G5").Value2) <> "Status" Then Exit Function
    If Left$(CStr(ws.Range("T4").Value2), 2) <> "04" Then Exit Function
    If Left$(CStr(ws.Range("AB4").Value2), 2) <> "05" Then Exit Function
    If Left$(CStr(ws.Range("AJ4").Value2), 2) <> "06" Then Exit Function
    If Left$(CStr(ws.Range("AQ4").Value2), 2) <> "07" Then Exit Function
    If Left$(CStr(ws.Range("AY4").Value2), 2) <> "08" Then Exit Function
    If Left$(CStr(ws.Range("BF4").Value2), 2) <> "09" Then Exit Function
    PLHD_IsTarget = True
NotTarget:
End Function

Private Function CurrentPLHD() As Worksheet
    If TypeName(ActiveSheet) = "Worksheet" Then
        If PLHD_IsTarget(ActiveSheet) Then
            Set CurrentPLHD = ActiveSheet
            Exit Function
        End If
    End If
    MsgBox "Open the PLHD sheet in the target workbook first.", vbExclamation
End Function

Public Sub PLHD_ApplyView()
    Dim ws As Worksheet
    Set ws = CurrentPLHD()
    If ws Is Nothing Then Exit Sub
    PLHD_ApplyViewFor ws
End Sub

Public Sub PLHD_ApplyViewFor(ByVal ws As Worksheet)
    Dim mode As String, area As String, oldScreen As Boolean
    Dim changed As Boolean, errText As String
    If Not PLHD_IsTarget(ws) Then Exit Sub
    mode = UCase$(Trim$(CStr(ws.Range("B2").Value2)))
    Select Case mode
        Case "ALL": area = "T:BL"
        Case "PLHD_GH": area = "T:AA"
        Case "PLHD_GT": area = "AB:AI"
        Case "PLHD_ND": area = "AJ:AP"
        Case "PLHD_TONGHOP": area = "T:AP"
        Case "BB_LV": area = "AQ:AX"
        Case "CV_AB": area = "AY:BE"
        Case "CV_BA": area = "BF:BL"
        Case Else
            MsgBox "Select a valid mode in B2.", vbExclamation
            Exit Sub
    End Select
    oldScreen = Application.ScreenUpdating
    On Error GoTo Failed
    Application.ScreenUpdating = False
    changed = True
    With ws
        .Columns("A:S").Hidden = False
        .Columns("T:BL").Hidden = (mode <> "ALL")
        .Columns(area).Hidden = False
        ' Compact entry: keep A:I and warning S visible.
        ' J:R can be restored with PLHD_ToggleContext.
        .Columns("J:R").Hidden = (mode <> "ALL")
    End With
    Application.ScreenUpdating = oldScreen
    Exit Sub
Failed:
    errText = Err.Description
    On Error Resume Next
    If changed Then ws.Columns("A:BL").Hidden = False
    Application.ScreenUpdating = oldScreen
    MsgBox "Cannot change column view: " & errText, vbExclamation
End Sub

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
    Application.EnableEvents = oldEvents
    MsgBox "Cannot set ALL view: " & Err.Description, vbExclamation
End Sub

Public Sub PLHD_ToggleContext()
    Dim ws As Worksheet
    Set ws = CurrentPLHD()
    If ws Is Nothing Then Exit Sub
    On Error GoTo Failed
    ws.Columns("J:R").Hidden = Not ws.Columns("J").Hidden
    Exit Sub
Failed:
    MsgBox "Cannot toggle context: " & Err.Description, vbExclamation
End Sub

Public Sub PLHD_EnableAutoView()
    Set gViewEvents = New CPLHDViewEvents
    Set gViewEvents.App = Application
    MsgBox "Auto view enabled for PLHD!B2 in this Excel session.", vbInformation
End Sub

Public Sub PLHD_DisableAutoView()
    If Not gViewEvents Is Nothing Then Set gViewEvents.App = Nothing
    Set gViewEvents = Nothing
End Sub
