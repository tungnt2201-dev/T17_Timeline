<#
.SYNOPSIS
  Cài (hoặc gỡ) add-in Excel "T17 PLHĐ View" từ mã nguồn VBA trong thư mục src\.

.DESCRIPTION
  Cài:  tạo T17_PLHD_View.xlam bằng chính Excel của bạn từ các file trong src\ rồi đăng ký vào Excel.
        - File add-in:  %APPDATA%\Microsoft\AddIns\T17_PLHD_View.xlam
        - Bản "Setup" để mang sang máy khác (kích đúp là tự cài):  T17_PLHD_View_Setup.xlam (cạnh script này)
  Gỡ:   Install_T17_PLHD_Addin.ps1 -Uninstall

  Không cần quyền Admin, không dùng Internet, không sửa workbook nghiệp vụ.
  Excel chỉ cho script nhập mã VBA khi bật "Trust access to the VBA project object model".
  Script chỉ bật mục này TẠM THỜI (sau khi bạn đồng ý) và LUÔN trả lại giá trị cũ khi xong.
  Nhật ký: %TEMP%\T17_PLHD_install.log

.NOTES
  Cần đóng hết cửa sổ Excel trước khi chạy. Cần Excel desktop (2013 trở lên, bản 2016 là mục tiêu).
#>
[CmdletBinding()]
param([switch]$Uninstall)

Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }

$Here      = Split-Path -Parent $MyInvocation.MyCommand.Path
$SrcDir    = Join-Path $Here 'src'
$AddinFile = 'T17_PLHD_View.xlam'
$SetupFile = 'T17_PLHD_View_Setup.xlam'
$AddinDir  = Join-Path $env:APPDATA 'Microsoft\AddIns'
$Target    = Join-Path $AddinDir $AddinFile
$SetupPath = Join-Path $Here $SetupFile
$LogFile   = Join-Path $env:TEMP 'T17_PLHD_install.log'
$XlFormatOpenXMLAddIn = 55   # xlOpenXMLAddIn (.xlam)

function Write-Log([string]$Text) {
    try { Add-Content -LiteralPath $LogFile -Value ("{0:yyyy-MM-dd HH:mm:ss}  {1}" -f (Get-Date), $Text) -Encoding UTF8 } catch { }
}
function Say([string]$Text, [string]$Color = 'Gray') {
    Write-Host $Text -ForegroundColor $Color
    Write-Log $Text
}

# Phiên bản Office (khóa registry dạng 16.0) lấy từ ProgID Excel.Application.
function Get-OfficeVersionKey {
    try {
        $cur = (Get-Item 'Registry::HKEY_CLASSES_ROOT\Excel.Application\CurVer' -ErrorAction Stop).GetValue('')
        if ($cur -match '\.(\d+)$') { return ('{0}.0' -f $Matches[1]) }
    } catch { }
    foreach ($v in '16.0', '15.0', '14.0') {
        if (Test-Path "HKCU:\Software\Microsoft\Office\$v\Excel") { return $v }
    }
    return $null
}

function Test-ExcelRunning { return [bool](Get-Process -Name 'EXCEL' -ErrorAction SilentlyContinue) }

function Release-Com($Obj) {
    if ($null -ne $Obj) { try { [void][Runtime.InteropServices.Marshal]::ReleaseComObject($Obj) } catch { } }
}

Write-Log "=== Bắt đầu ($(if ($Uninstall) {'GỠ'} else {'CÀI'})) | PS $($PSVersionTable.PSVersion) ==="

$ver = Get-OfficeVersionKey
if (-not $ver) {
    Say 'Không tìm thấy Microsoft Excel (desktop) trên máy này. Add-in cần Excel 2013 trở lên.' 'Red'
    exit 1
}
if (Test-ExcelRunning) {
    Say 'Excel đang mở. Hãy lưu và đóng TẤT CẢ cửa sổ Excel, rồi chạy lại.' 'Yellow'
    exit 2
}

# ----------------------------------------------------------------------------- GỠ
if ($Uninstall) {
    $xl = $null
    try {
        if (Test-Path -LiteralPath $Target) {
            $xl = New-Object -ComObject Excel.Application
            $xl.Visible = $false; $xl.DisplayAlerts = $false; $xl.EnableEvents = $false
            foreach ($a in @($xl.AddIns)) {
                if ($a.Name -ieq $AddinFile) { $a.Installed = $false }
            }
            $xl.Quit()
            Release-Com $xl; $xl = $null
            [GC]::Collect(); [GC]::WaitForPendingFinalizers()
            Start-Sleep -Milliseconds 500
            Remove-Item -LiteralPath $Target -Force
            Say "Đã gỡ và xóa $Target" 'Green'
        } else {
            Say "Không thấy $Target (có thể đã gỡ trước đó)." 'Yellow'
        }
        $reg = 'HKCU:\Software\VB and VBA Program Settings\T17_PLHD_View'
        if (Test-Path $reg) { Remove-Item $reg -Recurse -Force; Say 'Đã xóa cài đặt của add-in.' 'Gray' }
    } catch {
        Say ("Gỡ không hoàn tất: " + $_.Exception.Message) 'Red'
        exit 3
    } finally {
        if ($null -ne $xl) { try { $xl.Quit() } catch { }; Release-Com $xl }
    }
    exit 0
}

# ----------------------------------------------------------------------------- CÀI
$required = @('modPLHD_Text.bas', 'PLHD_View.bas', 'CPLHDViewEvents.cls', 'modPLHD_Addin.bas', 'ThisWorkbook.code.txt')
foreach ($f in $required) {
    if (-not (Test-Path -LiteralPath (Join-Path $SrcDir $f))) {
        Say "Thiếu file nguồn: src\$f. Hãy giải nén đủ thư mục addin\ rồi chạy lại." 'Red'
        exit 4
    }
}

$secKey = "HKCU:\Software\Microsoft\Office\$ver\Excel\Security"
$prevVbom = $null
if (Test-Path $secKey) {
    $p = Get-ItemProperty -Path $secKey -ErrorAction SilentlyContinue
    if ($p -and ($p.PSObject.Properties.Name -contains 'AccessVBOM')) { $prevVbom = [int]$p.AccessVBOM }
}
Write-Log "Office $ver | AccessVBOM hiện tại = $(if ($null -eq $prevVbom) {'(chưa đặt)'} else {$prevVbom})"

if ($prevVbom -ne 1) {
    Say ''
    Say 'Excel mặc định cấm chương trình bên ngoài nhập mã VBA vào file.' 'Yellow'
    Say 'Script cần bật TẠM mục "Trust access to the VBA project object model" cho tài khoản của bạn' 'Yellow'
    Say '(chỉ trong lúc cài, tự trả lại giá trị cũ ngay sau đó; không cần Admin).' 'Yellow'
    $ans = Read-Host 'Đồng ý? Nhập Y rồi Enter để tiếp tục, phím khác để hủy'
    if ($ans -notmatch '^[Yy]') { Say 'Đã hủy, chưa thay đổi gì.' 'Yellow'; exit 5 }
}

$xl = $null; $wb = $null; $ai = $null; $ok = $false
try {
    if ($prevVbom -ne 1) {
        if (-not (Test-Path $secKey)) { [void](New-Item -Path $secKey -Force) }
        Set-ItemProperty -Path $secKey -Name 'AccessVBOM' -Value 1 -Type DWord
        Write-Log 'Đã bật tạm AccessVBOM=1'
    }

    Say 'Đang khởi động Excel (ẩn)...'
    $xl = New-Object -ComObject Excel.Application
    $xl.Visible = $false; $xl.DisplayAlerts = $false; $xl.EnableEvents = $false
    $wb = $xl.Workbooks.Add()

    try { $vbp = $wb.VBProject } catch {
        throw 'Excel không cho truy cập dự án VBA (có thể do chính sách của cơ quan/Group Policy). Xem mục "Cài thủ công" trong HUONG_DAN_ADDIN_PLHD.md.'
    }

    Say 'Đang nhập các module VBA...'
    foreach ($f in 'modPLHD_Text.bas', 'PLHD_View.bas', 'CPLHDViewEvents.cls', 'modPLHD_Addin.bas') {
        [void]$vbp.VBComponents.Import((Join-Path $SrcDir $f))
        Write-Log "Import $f"
    }

    $cm = $vbp.VBComponents.Item($wb.CodeName).CodeModule
    if ($cm.CountOfLines -gt 0) { $cm.DeleteLines(1, $cm.CountOfLines) }
    $code = [IO.File]::ReadAllText((Join-Path $SrcDir 'ThisWorkbook.code.txt'), [Text.Encoding]::ASCII)
    $cm.AddFromString($code)

    try { $vbp.Name = 'T17_PLHD_View'; $vbp.Description = 'T17 PLHD View - an/hien cot sheet PLHD' } catch { Write-Log "Đặt tên dự án: $($_.Exception.Message)" }
    try { $wb.Title = 'T17 PLHD View'; $wb.Comments = 'An/hien cot sheet PLHD theo o B2. Chi tiet: HUONG_DAN_ADDIN_PLHD.md' } catch { Write-Log "Đặt thuộc tính: $($_.Exception.Message)" }
    $wb.IsAddin = $true

    if (-not (Test-Path -LiteralPath $AddinDir)) { [void](New-Item -ItemType Directory -Path $AddinDir -Force) }
    if (Test-Path -LiteralPath $Target) { Copy-Item -LiteralPath $Target -Destination ($Target + '.bak') -Force; Write-Log 'Đã sao lưu bản cũ (.bak)' }

    Say "Đang lưu add-in: $Target"
    $wb.SaveAs($Target, $XlFormatOpenXMLAddIn)
    $wb.SaveCopyAs($SetupPath)
    Write-Log "Đã tạo bản Setup: $SetupPath"
    $wb.Close($false)
    Release-Com $wb; $wb = $null

    Say 'Đang đăng ký add-in trong Excel...'
    $ai = $xl.AddIns.Add($Target, $false)
    $ai.Installed = $true
    $ok = $true
} catch {
    Say ("LỖI: " + $_.Exception.Message) 'Red'
    Write-Log ($_ | Out-String)
} finally {
    if ($null -ne $wb) { try { $wb.Close($false) } catch { }; Release-Com $wb }
    Release-Com $ai
    if ($null -ne $xl) { try { $xl.Quit() } catch { }; Release-Com $xl }
    [GC]::Collect(); [GC]::WaitForPendingFinalizers()
    # Luôn trả lại thiết lập bảo mật như cũ.
    try {
        if ($prevVbom -ne 1) {
            if ($null -eq $prevVbom) { Remove-ItemProperty -Path $secKey -Name 'AccessVBOM' -ErrorAction SilentlyContinue }
            else { Set-ItemProperty -Path $secKey -Name 'AccessVBOM' -Value $prevVbom -Type DWord }
            Write-Log 'Đã trả lại AccessVBOM như cũ'
        }
    } catch { Write-Log "Không trả lại được AccessVBOM: $($_.Exception.Message)" }
}

if ($ok) {
    Say ''
    Say 'CÀI ĐẶT XONG.' 'Green'
    Say "  Add-in : $Target"
    Say "  Bản Setup mang sang máy khác (kích đúp là tự cài): $SetupPath"
    Say '  Mở Excel > thẻ "Add-ins" > nhóm Custom Toolbars sẽ có thanh nút "T17 PLHĐ".'
    Say '  Nếu Excel chặn macro: Trust Center > Macro Settings > "Disable all macros with notification", rồi bấm Enable Content.'
    Say "  Nhật ký: $LogFile"
    exit 0
}
exit 6
