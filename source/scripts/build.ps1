<#
.SYNOPSIS
  Build T17 Timeline v3.16 cho Windows x64.
.DESCRIPTION
  1. Lắp ráp HTML một file (tools/build.mjs) → resources\index.html + dist\T17_Timeline_v3_16.html
  2. neu build --release            → bản portable: T17Timeline.exe + resources.neu
  3. neu build --embed-resources    → bản Single Executable (tài nguyên nhúng trong EXE)
  neu tự gắn icon + thông tin phiên bản (applicationName, version 3.16.3, applicationIcon) vào EXE Windows.
  Kết quả đặt trong out\build\portable và out\build\single.
#>
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
if (-not (Test-Path 'bin\neutralino-win_x64.exe')) { throw 'Chưa có binary Neutralino. Chạy scripts\setup.ps1 trước.' }

node tools/build.mjs
if ($LASTEXITCODE -ne 0) { throw 'build.mjs thất bại' }
$cfg = Get-Content neutralino.config.json -Raw | ConvertFrom-Json
$name = $cfg.cli.binaryName

$outRoot = Join-Path (Get-Location) 'out\build'
if (Test-Path $outRoot) { Remove-Item $outRoot -Recurse -Force }
New-Item -ItemType Directory -Force -Path "$outRoot\portable", "$outRoot\single" | Out-Null

function Invoke-Neu([string[]]$neuArgs) {
  if (Test-Path "dist\$name") { Remove-Item "dist\$name" -Recurse -Force }
  npx --no-install neu build @neuArgs | Out-Host   # không để output của neu lẫn vào giá trị trả về
  if ($LASTEXITCODE -ne 0) { throw "neu build $($neuArgs -join ' ') thất bại" }
  $exe = "dist\$name\$name-win_x64.exe"
  if (-not (Test-Path $exe)) { throw "Không thấy $exe" }
  return $exe
}

# Bản portable: EXE + resources.neu
$exe = Invoke-Neu @('--release')
Copy-Item $exe "$outRoot\portable\T17Timeline.exe"
Copy-Item "dist\$name\resources.neu" "$outRoot\portable\resources.neu"

# Bản Single Executable
$exe = Invoke-Neu @('--embed-resources')
Copy-Item $exe "$outRoot\single\T17Timeline.exe"

Get-ChildItem $outRoot -Recurse -File | ForEach-Object { '{0,-60} {1,10:N0} bytes' -f $_.FullName.Substring($outRoot.Length + 1), $_.Length }
Write-Host 'OK: build xong. Tiếp theo: scripts\package.ps1'
