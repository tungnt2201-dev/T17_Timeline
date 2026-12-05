Attribute VB_Name = "modPLHD_Text"
Option Explicit
'==============================================================================
' MODULE : modPLHD_Text   (FILE SINH TU DONG - dung sua tay)
' Nguon  : tools/gen_text.py (bang MSG, tieng Viet co dau). Sua loi thong bao -> sua MSG
'          roi chay lai: python3 tools/gen_text.py
' Ly do  : VBE import file theo code page ANSI nen chu Viet co dau trong .bas de hong.
'          O day moi ky tu ngoai ASCII duoc viet bang ChrW(ma Unicode).
' Dung   : PLHD_T("KEY") tra ve chuoi; KEY la ma thong bao. Khong co KEY -> tra ve "[KEY]"
'          (de nhan ra loi go sai ma ngay tren man hinh).
'==============================================================================

Public Function PLHD_T(ByVal key As String) As String
    Dim s As String
    Select Case key
        Case "NOT_PLHD"
            s = "H" & ChrW(227) & "y m" & ChrW(7903) & " sheet PLH" & ChrW(272) & " c" & ChrW(7911) & "a workbook " & ChrW(273) & ChrW(237) & "ch tr" & ChrW(432) & ChrW(7899) & "c khi ch" & ChrW(7841) & "y l" & ChrW(7879) & "nh n" & ChrW(224) & "y." & vbCrLf & "N" & ChrW(7871) & "u " & ChrW(273) & ChrW(227) & " m" & ChrW(7903) & " " & ChrW(273) & ChrW(250) & "ng sheet m" & ChrW(224) & " v" & ChrW(7851) & "n b" & ChrW(225) & "o l" & ChrW(7895)
            s = s & "i: ch" & ChrW(7841) & "y l" & ChrW(7879) & "nh Ch" & ChrW(7849) & "n " & ChrW(273) & "o" & ChrW(225) & "n " & ChrW(273) & ChrW(7875) & " xem " & ChrW(244) & " n" & ChrW(224) & "o kh" & ChrW(244) & "ng kh" & ChrW(7899) & "p c" & ChrW(7845) & "u tr" & ChrW(250) & "c."
            PLHD_T = s
        Case "BAD_MODE"
            s = ChrW(212) & " B2 ch" & ChrW(432) & "a c" & ChrW(243) & " ch" & ChrW(7871) & " " & ChrW(273) & ChrW(7897) & " h" & ChrW(7907) & "p l" & ChrW(7879) & "." & vbCrLf & "Ch" & ChrW(7885) & "n m" & ChrW(7897) & "t trong: ALL, PLHD_GH, PLHD_GT, PLHD_ND, PLHD_TONGHOP, BB_LV, CV_AB, CV_BA."
            PLHD_T = s
        Case "STATUS_BAD_MODE"
            s = "PLH" & ChrW(272) & ": " & ChrW(244) & " B2 ch" & ChrW(432) & "a c" & ChrW(243) & " ch" & ChrW(7871) & " " & ChrW(273) & ChrW(7897) & " h" & ChrW(7907) & "p l" & ChrW(7879) & " (ALL, PLHD_GH, PLHD_GT, ...). C" & ChrW(7897) & "t " & ChrW(273) & ChrW(432) & ChrW(7907) & "c gi" & ChrW(7919) & " nguy" & ChrW(234) & "n."
            PLHD_T = s
        Case "COL_FAIL"
            s = "Kh" & ChrW(244) & "ng " & ChrW(273) & ChrW(7893) & "i " & ChrW(273) & ChrW(432) & ChrW(7907) & "c c" & ChrW(7897) & "t hi" & ChrW(7875) & "n th" & ChrW(7883) & "; c" & ChrW(225) & "c c" & ChrW(7897) & "t " & ChrW(273) & ChrW(227) & " " & ChrW(273) & ChrW(432) & ChrW(7907) & "c hi" & ChrW(7879) & "n l" & ChrW(7841) & "i " & ChrW(273) & ChrW(7875) & " tr" & ChrW(225) & "nh m" & ChrW(7845) & "t d" & ChrW(7919) & " li"
            s = s & ChrW(7879) & "u." & vbCrLf & "Chi ti" & ChrW(7871) & "t: "
            PLHD_T = s
        Case "ALL_FAIL"
            s = "Kh" & ChrW(244) & "ng " & ChrW(273) & ChrW(7863) & "t " & ChrW(273) & ChrW(432) & ChrW(7907) & "c ch" & ChrW(7871) & " " & ChrW(273) & ChrW(7897) & " ALL: "
            PLHD_T = s
        Case "TOGGLE_FAIL"
            s = "Kh" & ChrW(244) & "ng " & ChrW(7849) & "n/hi" & ChrW(7879) & "n " & ChrW(273) & ChrW(432) & ChrW(7907) & "c c" & ChrW(7897) & "t J:R: "
            PLHD_T = s
        Case "AUTO_ON"
            s = ChrW(272) & ChrW(227) & " b" & ChrW(7853) & "t t" & ChrW(7921) & " " & ChrW(273) & ChrW(7897) & "ng " & ChrW(225) & "p d" & ChrW(7909) & "ng ch" & ChrW(7871) & " " & ChrW(273) & ChrW(7897) & " xem khi " & ChrW(273) & ChrW(7893) & "i " & ChrW(244) & " B2 tr" & ChrW(234) & "n sheet PLH" & ChrW(272) & " (trong phi" & ChrW(234) & "n Excel n" & ChrW(224) & "y)."
            PLHD_T = s
        Case "AUTO_ON_SAVED"
            s = ChrW(272) & ChrW(227) & " B" & ChrW(7852) & "T t" & ChrW(7921) & " " & ChrW(273) & ChrW(7897) & "ng. Add-in nh" & ChrW(7899) & " l" & ChrW(7921) & "a ch" & ChrW(7885) & "n n" & ChrW(224) & "y cho c" & ChrW(225) & "c l" & ChrW(7847) & "n m" & ChrW(7903) & " Excel sau."
            PLHD_T = s
        Case "AUTO_OFF_SAVED"
            s = ChrW(272) & ChrW(227) & " T" & ChrW(7854) & "T t" & ChrW(7921) & " " & ChrW(273) & ChrW(7897) & "ng. Sau khi " & ChrW(273) & ChrW(7893) & "i " & ChrW(244) & " B2, h" & ChrW(227) & "y b" & ChrW(7845) & "m n" & ChrW(250) & "t " & ChrW(193) & "p d" & ChrW(7909) & "ng ch" & ChrW(7871) & " " & ChrW(273) & ChrW(7897) & " xem."
            PLHD_T = s
        Case "INSTALL_ASK"
            s = "Add-in T17 PLH" & ChrW(272) & " View " & ChrW(273) & "ang ch" & ChrW(7841) & "y t" & ChrW(7915) & " file c" & ChrW(224) & "i " & ChrW(273) & ChrW(7863) & "t." & vbCrLf & "C" & ChrW(224) & "i v" & ChrW(224) & "o th" & ChrW(432) & " m" & ChrW(7909) & "c Add-ins c" & ChrW(7911) & "a Excel " & ChrW(273) & ChrW(7875) & " t" & ChrW(7921) & " t" & ChrW(7843) & "i m" & ChrW(7895) & "i l" & ChrW(7847) & "n m" & ChrW(7903) & " Excel?" & vbCrLf
            s = s & vbCrLf & "Yes: c" & ChrW(224) & "i (file n" & ChrW(224) & "y s" & ChrW(7869) & " t" & ChrW(7921) & " " & ChrW(273) & ChrW(243) & "ng).  No: ch" & ChrW(7881) & " d" & ChrW(249) & "ng trong phi" & ChrW(234) & "n n" & ChrW(224) & "y."
            PLHD_T = s
        Case "INSTALL_OK"
            s = ChrW(272) & ChrW(227) & " c" & ChrW(224) & "i xong. Add-in " & ChrW(273) & ChrW(227) & " " & ChrW(273) & ChrW(432) & ChrW(7907) & "c b" & ChrW(7853) & "t; nh" & ChrW(243) & "m n" & ChrW(250) & "t n" & ChrW(7857) & "m " & ChrW(7903) & " th" & ChrW(7867) & " Add-ins (Custom Toolbars > T17 PLH" & ChrW(272) & ")."
            PLHD_T = s
        Case "INSTALL_FAIL"
            s = "Kh" & ChrW(244) & "ng c" & ChrW(224) & "i " & ChrW(273) & ChrW(432) & ChrW(7907) & "c add-in." & vbCrLf & "B" & ChrW(7843) & "n c" & ChrW(361) & " c" & ChrW(243) & " th" & ChrW(7875) & " " & ChrW(273) & "ang ch" & ChrW(7841) & "y ho" & ChrW(7863) & "c kh" & ChrW(244) & "ng c" & ChrW(243) & " quy" & ChrW(7873) & "n ghi th" & ChrW(432) & " m" & ChrW(7909) & "c Add-ins." & vbCrLf & "Chi ti" & ChrW(7871) & "t: "
            PLHD_T = s
        Case "UNINSTALL_ASK"
            s = "G" & ChrW(7905) & " add-in T17 PLH" & ChrW(272) & " View kh" & ChrW(7887) & "i Excel?"
            PLHD_T = s
        Case "UNINSTALL_OK"
            s = ChrW(272) & ChrW(227) & " g" & ChrW(7905) & " k" & ChrW(237) & "ch ho" & ChrW(7841) & "t add-in. C" & ChrW(243) & " th" & ChrW(7875) & " x" & ChrW(243) & "a file sau khi " & ChrW(273) & ChrW(243) & "ng Excel:" & vbCrLf
            PLHD_T = s
        Case "ABOUT"
            s = "T17 PLH" & ChrW(272) & " View: " & ChrW(7849) & "n/hi" & ChrW(7879) & "n c" & ChrW(7897) & "t cho sheet PLH" & ChrW(272) & " theo " & ChrW(244) & " B2." & vbCrLf & "Phi" & ChrW(234) & "n b" & ChrW(7843) & "n: "
            PLHD_T = s
        Case "DIAG_DONE"
            s = ChrW(272) & ChrW(227) & " t" & ChrW(7841) & "o b" & ChrW(225) & "o c" & ChrW(225) & "o ch" & ChrW(7849) & "n " & ChrW(273) & "o" & ChrW(225) & "n v" & ChrW(224) & " m" & ChrW(7903) & " b" & ChrW(7857) & "ng Notepad." & vbCrLf & "File: "
            PLHD_T = s
        Case "BAR_TITLE"
            s = "T17 PLH" & ChrW(272)
            PLHD_T = s
        Case "BAR_APPLY"
            s = ChrW(193) & "p d" & ChrW(7909) & "ng ch" & ChrW(7871) & " " & ChrW(273) & ChrW(7897) & " xem"
            PLHD_T = s
        Case "BAR_ALL"
            s = "Hi" & ChrW(7879) & "n t" & ChrW(7845) & "t c" & ChrW(7843) & " c" & ChrW(7897) & "t"
            PLHD_T = s
        Case "BAR_CTX"
            s = ChrW(7848) & "n/hi" & ChrW(7879) & "n J:R"
            PLHD_T = s
        Case "BAR_AUTO_ON"
            s = "T" & ChrW(7921) & " " & ChrW(273) & ChrW(7897) & "ng: B" & ChrW(7852) & "T"
            PLHD_T = s
        Case "BAR_AUTO_OFF"
            s = "T" & ChrW(7921) & " " & ChrW(273) & ChrW(7897) & "ng: T" & ChrW(7854) & "T"
            PLHD_T = s
        Case "BAR_DIAG"
            s = "Ch" & ChrW(7849) & "n " & ChrW(273) & "o" & ChrW(225) & "n"
            PLHD_T = s
        Case "BAR_ABOUT"
            s = "Gi" & ChrW(7899) & "i thi" & ChrW(7879) & "u"
            PLHD_T = s
        Case "BAR_UNINST"
            s = "G" & ChrW(7905) & " c" & ChrW(224) & "i " & ChrW(273) & ChrW(7863) & "t"
            PLHD_T = s
        Case "TIP_APPLY"
            s = ChrW(272) & ChrW(7885) & "c " & ChrW(244) & " B2 c" & ChrW(7911) & "a sheet PLH" & ChrW(272) & " r" & ChrW(7891) & "i " & ChrW(7849) & "n/hi" & ChrW(7879) & "n c" & ChrW(7897) & "t t" & ChrW(432) & ChrW(417) & "ng " & ChrW(7913) & "ng"
            PLHD_T = s
        Case "TIP_ALL"
            s = ChrW(272) & ChrW(7863) & "t B2 = ALL v" & ChrW(224) & " hi" & ChrW(7879) & "n t" & ChrW(7845) & "t c" & ChrW(7843) & " c" & ChrW(7897) & "t"
            PLHD_T = s
        Case "TIP_CTX"
            s = ChrW(7848) & "n/hi" & ChrW(7879) & "n nh" & ChrW(243) & "m c" & ChrW(7897) & "t J:R (tra c" & ChrW(7913) & "u h" & ChrW(7907) & "p " & ChrW(273) & ChrW(7891) & "ng)"
            PLHD_T = s
        Case "TIP_AUTO"
            s = "B" & ChrW(7853) & "t/t" & ChrW(7855) & "t t" & ChrW(7921) & " " & ChrW(273) & ChrW(7897) & "ng " & ChrW(225) & "p d" & ChrW(7909) & "ng khi " & ChrW(273) & ChrW(7893) & "i " & ChrW(244) & " B2"
            PLHD_T = s
        Case "TIP_DIAG"
            s = "T" & ChrW(7841) & "o b" & ChrW(225) & "o c" & ChrW(225) & "o ki" & ChrW(7875) & "m tra m" & ChrW(244) & "i tr" & ChrW(432) & ChrW(7901) & "ng v" & ChrW(224) & " c" & ChrW(7845) & "u tr" & ChrW(250) & "c sheet"
            PLHD_T = s
        Case "TIP_ABOUT"
            s = "Th" & ChrW(244) & "ng tin phi" & ChrW(234) & "n b" & ChrW(7843) & "n v" & ChrW(224) & " " & ChrW(273) & ChrW(432) & ChrW(7901) & "ng d" & ChrW(7851) & "n file"
            PLHD_T = s
        Case "TIP_UNINST"
            s = "G" & ChrW(7905) & " k" & ChrW(237) & "ch ho" & ChrW(7841) & "t add-in"
            PLHD_T = s
        Case Else
            PLHD_T = "[" & key & "]"
    End Select
End Function
