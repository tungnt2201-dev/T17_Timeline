@echo off
rem Kich dup de go add-in T17 PLHD View.
chcp 65001 >nul
echo === Go cai dat add-in T17 PLHD View ===
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Install_T17_PLHD_Addin.ps1" -Uninstall
echo.
pause
