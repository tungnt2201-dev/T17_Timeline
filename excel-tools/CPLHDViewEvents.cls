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

Public WithEvents App As Application
Attribute App.VB_VarHelpID = -1

Private Sub App_SheetChange(ByVal Sh As Object, ByVal Target As Range)
    Dim ws As Worksheet
    On Error GoTo SafeExit
    If Not TypeOf Sh Is Worksheet Then Exit Sub
    Set ws = Sh
    If Not PLHD_IsTarget(ws) Then Exit Sub
    If Target.CountLarge <> 1 Then Exit Sub
    If Intersect(Target, ws.Range("B2")) Is Nothing Then Exit Sub
    PLHD_ApplyViewFor ws
SafeExit:
End Sub
