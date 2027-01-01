#!/usr/bin/env bash
# Dựng EXE Windows x64 + đóng gói ZIP ngay trên Linux/macOS (không cần GitHub Actions hay Windows).
# Dùng: cd source && bash scripts/package_linux.sh        (cần: node, npm ci đã chạy, bin/neutralino-win_x64.exe, zip)
set -euo pipefail
cd "$(dirname "$0")/.."
SRC=$PWD; REPO=$(dirname "$SRC"); VER=$(node -p "require('./package.json').version"); TAG="v3.16"
[ -f bin/neutralino-win_x64.exe ] || npx --no-install neu update
node tools/build.mjs
B=out/build; rm -rf "$B"; mkdir -p "$B/portable" "$B/single"
rm -rf dist/T17Timeline; npx --no-install neu build --release >/dev/null
cp dist/T17Timeline/T17Timeline-win_x64.exe "$B/portable/T17Timeline.exe"; cp dist/T17Timeline/resources.neu "$B/portable/"
rm -rf dist/T17Timeline; npx --no-install neu build --embed-resources >/dev/null
cp dist/T17Timeline/T17Timeline-win_x64.exe "$B/single/T17Timeline.exe"
PKG=out/T17Timeline_${TAG}_Portable; SGL=out/T17Timeline_${TAG}_SingleExe
rm -rf "$PKG" "$SGL"; mkdir -p "$PKG/data" "$PKG/templates" "$PKG/docs" "$SGL/templates" "$SGL/docs"
cat > "$PKG/data/README.txt" <<'TXT'
Thư mục dữ liệu của T17 Timeline (portable).
App tự tạo các file khi chạy lần đầu:
  t17_data.json (database), t17_data.json.prev (bản tốt trước đó),
  preferences.json, theme_settings.json, performance_settings.json,
  excel_sources.json, session.json, cache\excel_snapshot.json, backups\
Sao chép CẢ thư mục app (gồm thư mục data này) để chuyển sang máy khác.
Không đặt workbook nghiệp vụ vào gói phân phối công khai.
TXT
cp "$B/portable/T17Timeline.exe" "$B/portable/resources.neu" "$PKG/"; cp "$B/single/T17Timeline.exe" "$SGL/"
for T in "$PKG" "$SGL"; do
  cp "$REPO"/templates/*.xlsx "$T/templates/"
  for d in USER_GUIDE_VI BUILD_GUIDE CHANGELOG KNOWN_LIMITATIONS MIGRATION_HTML_TO_EXE; do cp "$REPO/docs/$d.md" "$T/docs/"; done
  cp "$REPO/THIRD_PARTY_NOTICES.txt" "$T/"; cp dist/T17_Timeline_v3_16.html "$T/"
done
ZP=out/T17Timeline_${TAG}_Windows_x64_Portable.zip; ZS=out/T17Timeline_${TAG}_Windows_x64_SingleExe.zip
rm -f "$ZP" "$ZS"; (cd out && zip -qr -X "$(basename $ZP)" "T17Timeline_${TAG}_Portable" && zip -qr -X "$(basename $ZS)" "T17Timeline_${TAG}_SingleExe")
(cd out && { sha256sum *.zip; sha256sum "T17Timeline_${TAG}_Portable/T17Timeline.exe" "T17Timeline_${TAG}_SingleExe/T17Timeline.exe"; } > SHA256SUMS.txt; cat SHA256SUMS.txt)
echo "OK: EXE phiên bản $VER → source/out/ (ZIP + SHA256SUMS.txt)"
