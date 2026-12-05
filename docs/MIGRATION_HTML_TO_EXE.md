# Chuyển dữ liệu từ bản HTML sang bản EXE

Bản EXE **không đọc được LocalStorage** của file HTML đã mở trong Chrome/Edge (mỗi trình duyệt và mỗi nguồn
`file://`/cổng localhost có kho riêng). Chuyển bằng file:

## Cách 1 – Workspace (khuyến nghị: database + theme + cấu hình)

1. Mở bản HTML v3.15 (cùng trình duyệt đã dùng): **Dữ liệu → Dữ liệu & sao lưu, Workspace… → Export Workspace…**
   (bản HTML cũ chưa có nút này: dùng Cách 2).
2. Mở `T17Timeline.exe`: **Dữ liệu → Dữ liệu & sao lưu, Workspace… → Import Workspace…** → chọn file → xác nhận.
   Database hiện có của EXE được sao lưu `before_workspace_…` trước khi thay thế; app tải lại.

## Cách 2 – JSON (mọi bản HTML từ v3.x)

1. Bản HTML: **Dữ liệu → Sao lưu ra JSON** → được `t17timeline-export.json`.
2. Bản EXE: **Dữ liệu → Khôi phục từ JSON…** → Preview (số note, relations, rules, trường mới) →
   **Replace with valid rows** (thay toàn bộ) hoặc **Merge valid rows** (gộp). App sao lưu `before_json_import_…` trước.
3. Theme: Theme Studio → **Export JSON** ở bản HTML → **Import JSON** ở bản EXE.

Schema 6 và 7 (v3.12–v3.15) được nhận; metadata Excel Live (`excel`) đi theo note nên **liên kết lại Excel không tạo node
trùng**: Excel Live → Liên kết / chọn lại Excel → chọn đúng workbook → khi được hỏi “Thay file Excel của nguồn hiện tại”
chọn OK để giữ ID nguồn. Preview sẽ báo “Nhận lại … node từ nguồn cũ” thay vì “thêm”.

## Database Native cũ (v3.12–v3.14 portable)

Chép `data\t17_data.json` (và `data\backups\` nếu muốn) của bản cũ vào `data\` của bản v3.15 khi app đang đóng.
Cấu hình `ui_prefs.json` cũ được tự tách sang `preferences.json`, `theme_settings.json`, `performance_settings.json`,
`excel_sources.json`, `cache\excel_snapshot.json` ở lần chạy đầu (file cũ đổi tên `ui_prefs.migrated.json`).

## Kiểm tra sau khi chuyển (TC02)

So số note / relations / rules / custom fields ở **Dữ liệu & sao lưu** với bản HTML (Danh sách, Quy tắc, Trường dữ liệu).
