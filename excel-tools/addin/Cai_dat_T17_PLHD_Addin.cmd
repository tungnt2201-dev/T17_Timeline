@echo off
rem Kich dup de cai add-in T17 PLHD View. Khong can quyen Admin.
chcp 65001 >nul
echo === Cai dat add-in T17 PLHD View ===
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Install_T17_PLHD_Addin.ps1"
echo.
pause
