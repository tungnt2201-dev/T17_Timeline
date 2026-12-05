<#
.SYNOPSIS
  Chuẩn bị môi trường build T17 Timeline v3.15 (Windows x64, Neutralinojs 6.11.0).
.DESCRIPTION
  - Kiểm tra Node.js >= 18 và npm.
  - Cài công cụ build đã ghim phiên bản (npm ci): @neutralinojs/neu 11.8.0, @neutralinojs/lib 6.11.0.
  - Tải binary Neutralinojs 6.11.0 chính thức từ GitHub Releases (neu update) vào thư mục bin\.
  Không cần quyền Administrator, không tắt Windows Defender / SmartScreen.
#>
[CmdletBinding()]
param([switch]$SkipBinaries)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)

function Need($cmd, $hint) { if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { throw "Thiếu $cmd. $hint" } }
Need node 'Cài Node.js LTS (>= 18) từ https://nodejs.org rồi mở lại PowerShell.'
Need npm  'npm đi kèm Node.js.'
$nodeMajor = [int]((node -p "process.versions.node.split('.')[0]").Trim())
if ($nodeMajor -lt 18) { throw "Cần Node.js >= 18 (hiện có $(node -v))." }
Write-Host "Node $(node -v) · npm $(npm -v)"

if (Test-Path package-lock.json) { npm ci --no-audit --no-fund } else { npm install --no-audit --no-fund }
if ($LASTEXITCODE -ne 0) { throw 'npm ci thất bại' }

if (-not $SkipBinaries) {
  Write-Host 'Tải Neutralinojs binaries (phiên bản ghim trong neutralino.config.json → cli.binaryVersion)...'
  npx --no-install neu update
  if ($LASTEXITCODE -ne 0) { throw 'neu update thất bại (cần Internet tới github.com lần đầu)' }
  if (-not (Test-Path 'bin\neutralino-win_x64.exe')) { throw 'Không thấy bin\neutralino-win_x64.exe sau neu update' }
}
# neu update cũng tải client; luôn dùng bản client ghim trong package-lock để khớp runtime
node tools/build.mjs
if ($LASTEXITCODE -ne 0) { throw 'build.mjs thất bại' }
Write-Host 'OK: môi trường sẵn sàng. Tiếp theo: scripts\build.ps1'
