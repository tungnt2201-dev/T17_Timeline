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

# Đăng ký add-in vào Excel bằng COM. Excel ẩn KHÔNG có workbook nào thường báo lỗi
# "Không thể lấy thuộc tính Add của lớp AddIns", nên giữ một workbook trống đang mở, thử lại vài lần
# và thử cả hai kiểu gọi. Trả về $true nếu add-in đã nằm trong danh sách với Installed = True.
function Register-AddinCom($Xl, [string]$Path) {
    foreach ($attempt in 1..3) {
        foreach ($withCopyArg in $true, $false) {
            try {
                $item = if ($withCopyArg) { $Xl.AddIns.Add($Path, $false) } else { $Xl.AddIns.Add($Path) }
                $item.Installed = $true
                $chk = $false
                foreach ($a in @($Xl.AddIns)) { if ($a.FullName -ieq $Path -and $a.Installed) { $chk = $true } }
                Write-Log "AddIns.Add lần $attempt (CopyFile=$withCopyArg): kiểm tra Installed = $chk"
                Release-Com $item
                if ($chk) { return $true }
            } catch {
                Write-Log "AddIns.Add lần $attempt (CopyFile=$withCopyArg) lỗi: $($_.Exception.Message)"
            }
        }
        Start-Sleep -Milliseconds 900
    }
    return $false
}

# Dự phòng: ghi mục OPEN trong registry của người dùng hiện tại (Excel tự nạp add-in ở lần mở sau).
function Register-AddinRegistry([string]$Path, [string]$Ver) {
    $key = "HKCU:\Software\Microsoft\Office\$Ver\Excel\Options"
    if (-not (Test-Path $key)) { [void](New-Item -Path $key -Force) }
    $props = Get-ItemProperty -Path $key
    $want = '/R "' + $Path + '"'
    $names = @($props.PSObject.Properties.Name | Where-Object { $_ -match '^OPEN\d*$' })
    foreach ($n in $names) { if ([string]$props.$n -eq $want) { Write-Log "Registry đã có $n"; return $true } }
    $i = 0; $name = 'OPEN'
    while ($names -contains $name) { $i++; $name = "OPEN$i" }
    Set-ItemProperty -Path $key -Name $name -Value $want -Type String
    Write-Log "Registry: $key\$name = $want"
    return $true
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
$required = @('modPLHD_Text.bas', 'PLHD_View.bas', 'PLHD_Cfg.bas', 'CPLHDViewEvents.cls', 'modPLHD_Addin.bas', 'ThisWorkbook.code.txt')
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

$xl = $null; $wb = $null; $ai = $null; $ok = $false; $dummy = $null; $regVia = 'COM'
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
    foreach ($f in 'modPLHD_Text.bas', 'PLHD_View.bas', 'PLHD_Cfg.bas', 'CPLHDViewEvents.cls', 'modPLHD_Addin.bas') {
        [void]$vbp.VBComponents.Import((Join-Path $SrcDir $f))
        Write-Log "Import $f"
    }
    # UserForm do nguoi dung tu dung va xuat ra src\ (Export File...): co file thi nhap, khong co thi bo qua.
    $frmFile = Join-Path $SrcDir 'frmPLHD_Cot.frm'
    if (Test-Path -LiteralPath $frmFile) {
        try { [void]$vbp.VBComponents.Import($frmFile); Write-Log 'Import frmPLHD_Cot.frm (UserForm cua nguoi dung)' }
        catch { Write-Log "Khong nhap duoc frmPLHD_Cot.frm: $($_.Exception.Message)" }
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
    try { Unblock-File -LiteralPath $Target -ErrorAction SilentlyContinue } catch { }
    Write-Log "Excel $($xl.Version) build $($xl.Build) | file tồn tại: $(Test-Path -LiteralPath $Target) | Workbooks: $($xl.Workbooks.Count)"
    Start-Sleep -Milliseconds 500   # chờ phần mềm diệt virus quét xong file vừa lưu
    $dummy = $xl.Workbooks.Add()    # Excel ẩn không có workbook thường làm AddIns.Add báo lỗi
    if (Register-AddinCom $xl $Target) {
        $ok = $true
    } else {
        Say 'Excel từ chối đăng ký trực tiếp, thử cách dự phòng (registry)...' 'Yellow'
        $regVia = 'REG'
        if (Register-AddinRegistry $Target $ver) { $ok = $true }
    }
} catch {
    Say ("LỖI: " + $_.Exception.Message) 'Red'
    Write-Log ($_ | Out-String)
} finally {
    if ($null -ne $wb) { try { $wb.Close($false) } catch { }; Release-Com $wb }
    if ($null -ne $dummy) { try { $dummy.Close($false) } catch { }; Release-Com $dummy }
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
    if ($regVia -eq 'REG') {
        Say '  Đăng ký bằng registry (Excel không nhận lệnh trực tiếp). Hãy MỞ EXCEL và kiểm tra thẻ "Add-ins".' 'Yellow'
        Say "  Nếu chưa thấy thanh nút: kích đúp file Setup để Excel tự cài: $SetupPath" 'Yellow'
    }
    Say '  Mở Excel > thẻ "Add-ins" > nhóm Custom Toolbars sẽ có thanh nút "T17 PLHĐ".'
    Say '  Nếu Excel chặn macro: Trust Center > Macro Settings > "Disable all macros with notification", rồi bấm Enable Content.'
    Say "  Nhật ký: $LogFile"
    exit 0
}
if (Test-Path -LiteralPath $SetupPath) {
    Say ''
    Say 'Cách thay thế: kích đúp file Setup bên dưới (Excel hỏi bật macro > Enable Content), add-in sẽ tự cài:' 'Yellow'
    Say "  $SetupPath" 'Yellow'
}
Say "Gửi file nhật ký này để chẩn đoán: $LogFile" 'Yellow'
exit 6
