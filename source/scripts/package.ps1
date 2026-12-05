<#
.SYNOPSIS
  Đóng gói T17 Timeline v3.15 thành thư mục portable + ZIP + SHA-256.
.OUTPUTS
  out\T17Timeline_v3.15_Portable\                     (thư mục chạy trực tiếp)
  out\T17Timeline_v3.15_Windows_x64_Portable.zip
  out\T17Timeline_v3.15_Windows_x64_SingleExe.zip
  out\SHA256SUMS.txt
#>
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$src = Split-Path -Parent $PSScriptRoot
$repo = Split-Path -Parent $src
Set-Location $src
$build = Join-Path $src 'out\build'
if (-not (Test-Path "$build\portable\T17Timeline.exe")) { throw 'Chưa build. Chạy scripts\build.ps1 trước.' }

$ver = 'v3.15'
$out = Join-Path $src 'out'
$pkg = Join-Path $out "T17Timeline_${ver}_Portable"
$single = Join-Path $out "T17Timeline_${ver}_SingleExe"
foreach ($d in @($pkg, $single)) { if (Test-Path $d) { Remove-Item $d -Recurse -Force } }
New-Item -ItemType Directory -Force -Path $pkg, "$pkg\data", "$pkg\templates", "$pkg\docs", $single, "$single\templates", "$single\docs" | Out-Null

# Thư mục data để trống: app tự tạo t17_data.json, preferences.json, theme_settings.json,
# performance_settings.json, excel_sources.json, session.json, cache\, backups\ ở lần chạy đầu.
Set-Content -Encoding utf8 "$pkg\data\README.txt" @"
Thư mục dữ liệu của T17 Timeline (portable).
App tự tạo các file khi chạy lần đầu:
  t17_data.json (database), t17_data.json.prev (bản tốt trước đó),
  preferences.json, theme_settings.json, performance_settings.json,
  excel_sources.json, session.json, cache\excel_snapshot.json, backups\
Sao chép CẢ thư mục app (gồm thư mục data này) để chuyển sang máy khác.
Không đặt workbook nghiệp vụ vào gói phân phối công khai.
"@

Copy-Item "$build\portable\T17Timeline.exe", "$build\portable\resources.neu" $pkg
Copy-Item "$build\single\T17Timeline.exe" $single
foreach ($t in @($pkg, $single)) {
  Copy-Item "$repo\templates\*.xlsx" "$t\templates"
  Copy-Item "$repo\docs\USER_GUIDE_VI.md", "$repo\docs\BUILD_GUIDE.md", "$repo\docs\CHANGELOG.md", "$repo\docs\KNOWN_LIMITATIONS.md", "$repo\docs\MIGRATION_HTML_TO_EXE.md" "$t\docs"
  Copy-Item "$repo\THIRD_PARTY_NOTICES.txt" $t
  Copy-Item "$src\dist\T17_Timeline_v3_15.html" "$t\T17_Timeline_v3_15.html"
}

$zipP = Join-Path $out "T17Timeline_${ver}_Windows_x64_Portable.zip"
$zipS = Join-Path $out "T17Timeline_${ver}_Windows_x64_SingleExe.zip"
foreach ($z in @($zipP, $zipS)) { if (Test-Path $z) { Remove-Item $z -Force } }
Compress-Archive -Path $pkg -DestinationPath $zipP -CompressionLevel Optimal
Compress-Archive -Path $single -DestinationPath $zipS -CompressionLevel Optimal

$sums = Get-ChildItem $out -File -Filter *.zip | ForEach-Object { "{0}  {1}" -f (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower(), $_.Name }
$sums += "{0}  {1}" -f (Get-FileHash "$pkg\T17Timeline.exe" -Algorithm SHA256).Hash.ToLower(), "T17Timeline_${ver}_Portable/T17Timeline.exe"
$sums += "{0}  {1}" -f (Get-FileHash "$single\T17Timeline.exe" -Algorithm SHA256).Hash.ToLower(), "T17Timeline_${ver}_SingleExe/T17Timeline.exe"
Set-Content -Encoding ascii (Join-Path $out 'SHA256SUMS.txt') $sums
$sums | ForEach-Object { Write-Host $_ }
Write-Host 'OK: đóng gói xong. Tiếp theo: scripts\verify.ps1'
