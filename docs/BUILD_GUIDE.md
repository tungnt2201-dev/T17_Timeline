# Build lại T17 Timeline v3.15 từ mã nguồn

## Cách 1 – GitHub Actions (không cần cài gì trên máy)

Workflow `.github/workflows/build.yml` chạy khi push lên `main`, mở pull request, chạy tay (**Actions → Build T17
Timeline Windows portable → Run workflow**) hoặc push tag `v*`:

1. `web-test` (Ubuntu): lắp ráp HTML, chạy `tests/smoke.py` trong Chromium.
2. `windows` (Windows Server, WebView2 có sẵn): `setup.ps1` → `build.ps1` → `package.ps1` → `verify.ps1` →
   `tests/native_win_test.py` (chạy EXE thật, kiểm tra Native API) → artifact `T17Timeline_v3.15_Windows_x64`
   (2 file ZIP + `SHA256SUMS.txt`).
3. `release`: khi push tag (ví dụ `git tag v3.15.0 && git push origin v3.15.0`) tạo GitHub Release đính kèm ZIP.

## Cách 2 – Trên máy Windows

Yêu cầu: Windows 10/11 x64, Node.js LTS ≥ 18, Internet lần đầu (tải binary Neutralinojs từ GitHub). Không cần quyền
Administrator.

```powershell
cd source
.\scripts\setup.ps1     # npm ci + neu update (Neutralinojs 6.11.0) + lắp ráp HTML
.\scripts\build.ps1     # neu build --release và --embed-resources
.\scripts\package.ps1   # out\T17Timeline_v3.15_Portable + 2 ZIP + SHA256SUMS.txt
.\scripts\verify.ps1    # kiểm tra file bắt buộc, version info, SHA-256
```

Nếu PowerShell chặn script: `Set-ExecutionPolicy -Scope Process Bypass` (chỉ phiên hiện tại).

## Cấu trúc mã nguồn

```text
source/
├── neutralino.config.json       cấu hình Neutralino (quyền tối thiểu, commandAllowList, cửa sổ)
├── package.json / package-lock.json   @neutralinojs/neu 11.8.0, @neutralinojs/lib 6.11.0 (ghim)
├── src/
│   ├── index.template.html      khung HTML + CSP
│   ├── body.html                giao diện, hướng dẫn trong app
│   ├── styles/app.css           CSS gốc v3.15
│   ├── styles/themes.css        lớp theme bổ sung (tối giản / hiện đại, sửa vùng chưa theo theme)
│   └── js/app.js                mã ứng dụng v3.15 (+ điểm chèn portable.js, khối @worker)
│       js/portable.js           lưu trữ Native, atomic save, sao lưu, Workspace, điều hướng an toàn, theme mới
│       js/worker-tail.js        phần nhận message của Excel Web Worker
├── vendor/sheetjs/              SheetJS CE 0.18.5 (bản chính thức npm, kèm LICENSE)
├── tools/build.mjs              lắp ráp 1 file HTML; sinh WORKER_CORE từ chính mã nguồn (không còn bản sao tay)
├── resources/icons/appIcon.png  icon (neu tự gắn icon + version info vào EXE)
├── scripts/*.ps1                setup / build / package / verify
└── tests/                       smoke.py (Chromium), native_win_test.py (EXE thật), screenshots.py
```

`node tools/build.mjs` tạo `dist/T17_Timeline_v3_15.html` (bản HTML độc lập) và `resources/index.html`.

## Kiểm thử cục bộ bản HTML

```bash
cd source && npm ci && node tools/build.mjs
pip install playwright openpyxl && python -m playwright install chromium
python -I tests/smoke.py dist/T17_Timeline_v3_15.html <workbook_Excel_Live.xlsx hoặc ->
```

Workbook nghiệp vụ không lưu trong repo (`.gitignore` chặn `tests/fixtures/`).

## Nâng cấp dependency

- Neutralinojs: đổi `cli.binaryVersion`/`clientVersion` và `@neutralinojs/lib` cùng một phiên bản; đọc changelog API
  (filesystem, os, window, events) trước; chạy lại toàn bộ workflow.
- SheetJS: tải bản chính thức từ cdn.sheetjs.com vào `vendor/sheetjs/`, sửa `SHEETJS_VERSION` trong `tools/build.mjs`,
  chạy smoke test với workbook Excel Live thật trước khi phát hành (xem KNOWN_LIMITATIONS.md về CVE của 0.18.5).
