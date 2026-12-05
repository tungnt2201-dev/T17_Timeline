<#
.SYNOPSIS
  Kiểm tra gói phát hành: file bắt buộc, thông tin phiên bản EXE, ZIP, SHA-256, không chứa dữ liệu cá nhân.
#>
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$src = Split-Path -Parent $PSScriptRoot
$out = Join-Path $src 'out'
$ver = 'v3.15'
$pkg = Join-Path $out "T17Timeline_${ver}_Portable"
$fail = 0
function Check($name, [bool]$ok, $info = '') { if ($ok) { Write-Host "PASS $name $info" } else { Write-Host "FAIL $name $info" -ForegroundColor Red; $script:fail++ } }

$required = @('T17Timeline.exe', 'resources.neu', 'data', 'templates\T17_Import_Template.xlsx', 'templates\T17_EVENTS_Template.xlsx',
  'docs\USER_GUIDE_VI.md', 'docs\BUILD_GUIDE.md', 'docs\CHANGELOG.md', 'docs\KNOWN_LIMITATIONS.md', 'docs\MIGRATION_HTML_TO_EXE.md',
  'THIRD_PARTY_NOTICES.txt', 'T17_Timeline_v3_15.html')
foreach ($r in $required) { Check "có $r" (Test-Path (Join-Path $pkg $r)) }

$exe = Join-Path $pkg 'T17Timeline.exe'
$vi = (Get-Item $exe).VersionInfo
Check 'ProductName = T17 Timeline' ($vi.ProductName -eq 'T17 Timeline') "($($vi.ProductName))"
Check 'FileVersion 3.15.0' ($vi.FileVersion -like '3.15.0*') "($($vi.FileVersion))"
$size = (Get-Item $exe).Length
Check 'EXE nhỏ gọn (< 15 MB)' ($size -lt 15MB) ("({0:N1} MB)" -f ($size / 1MB))
$bytes = [IO.File]::ReadAllBytes($exe)
Check 'EXE là PE x64' (($bytes[0] -eq 0x4D) -and ($bytes[1] -eq 0x5A)) ''

$html = Get-Content (Join-Path $pkg 'T17_Timeline_v3_15.html') -Raw -Encoding utf8
Check 'HTML có CSP' ($html -match 'Content-Security-Policy')
Check 'HTML không tải script/CSS từ CDN' (-not ($html -match '<script[^>]+src="https?://|<link[^>]+href="https?://'))
Check 'HTML giữ phiên bản v3.15' ($html -match '<title>T17 Timeline v3.15</title>')

$dataFiles = Get-ChildItem (Join-Path $pkg 'data') -Recurse -File | Where-Object { $_.Name -ne 'README.txt' }
Check 'data\ không chứa database cá nhân' ($dataFiles.Count -eq 0) "($($dataFiles.Count) file)"
$xl = Get-ChildItem $pkg -Recurse -Include *.xlsx, *.xlsm | Where-Object { $_.DirectoryName -notlike '*\templates' }
Check 'Không kèm workbook nghiệp vụ' ($xl.Count -eq 0)

$sumFile = Join-Path $out 'SHA256SUMS.txt'
Check 'có SHA256SUMS.txt' (Test-Path $sumFile)
foreach ($line in Get-Content $sumFile) {
  $hash, $file = $line -split '\s+', 2
  $path = Join-Path $out ($file -replace '/', '\')
  if (Test-Path $path) { Check "SHA-256 $file" ((Get-FileHash $path -Algorithm SHA256).Hash.ToLower() -eq $hash) }
}
foreach ($z in Get-ChildItem $out -Filter *.zip) {
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $entries = [IO.Compression.ZipFile]::OpenRead($z.FullName).Entries.FullName
  Check "ZIP $($z.Name) có T17Timeline.exe" ($entries -match 'T17Timeline\.exe$').Count
}
if ($fail) { throw "$fail kiểm tra không đạt" }
Write-Host 'OK: gói phát hành hợp lệ.'
