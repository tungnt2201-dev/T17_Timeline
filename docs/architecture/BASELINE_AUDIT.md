# PR-00 – Kiểm kê baseline v3.15 (05/12/2026)

Mục đích: chốt hiện trạng trước khi sửa mô hình thời gian (PR-01). Mọi số liệu dưới đây đo thật trên mã `main`
(commit `f8a7a7c`), máy và trình duyệt ghi kèm. Không có số nào ước lượng.

## 1. Module chính (`source/src/js/app.js`)

| Module | Dòng | Vai trò | Ghi chú cho đợt Time & Entity |
|---|---:|---|---|
| `U` | 4 | Tiện ích: ngày `dd/mm/yyyy`, uuid, esc, safe URL/path | `parseDate` dùng `Date` địa phương; `defaultDate()` = **01/01/1990** |
| `Data` | 83 | Notes, relations, tagStyles, relationTypes, rules, ruleSettings, fieldDefs – **schemaVersion 6** | `sanitize` gán 01/01/1990 cho note thiếu/sai ngày |
| `IO` | 148 | Import/Export JSON, Excel thường | Import Excel từ chối dòng thiếu ngày |
| `Editor` | 223 | Khung tạo/sửa note | Ngày là trường bắt buộc |
| `RuleEngine` | 344 | Quy tắc ngày theo quan hệ, rule cặp | Bỏ qua note ngày giữ chỗ (đúng) |
| `Timeline` | 685 | Layout (MinHeap xếp làn), culling, vẽ, zoom/pan, tìm kiếm | `dated()` **vẫn vẽ** note 01/01/1990 → trục kéo về 1990 |
| `Store` / `Instance` | 1108 / 1282 | Lưu (file/localStorage), khóa ghi | Ghi nguyên tử ở bản portable (`portable.js`) |
| `HDCPAdapter` / `EventsAdapter` | 1361 / 1462 | Đọc Excel Live | Event không ngày → `date_tag` giữ chỗ |
| `SyncPlanner` / `SyncCommitter` | 1389 / 1410 | Kế hoạch & áp dụng đồng bộ | – |
| `Appearance` / `Stability` | 1524 / 1546 | Theme, hiệu năng/idle | – |

Mô hình thời gian hiện tại: **một chuỗi `date_tag` dd/mm/yyyy cho mỗi note**. Không có khoảng thời gian, hạn, độ chính xác
tháng/năm, lớp kế hoạch/dự báo/thực tế. `U.dayDiff` dùng `Date` địa phương – an toàn ở múi giờ VN (không DST) nhưng là rủi ro
khi chạy ở múi giờ có DST.

## 2. Phát hiện ảnh hưởng trực tiếp tới PR-01

1. **Ngày giữ chỗ 01/01/1990** (`U.defaultDate`) được ghi vào dữ liệu khi thiếu ngày (sanitize, Excel Live). Master prompt cấm
   dùng 1900/1990 làm placeholder. Rule Engine đã coi đó là "chưa có ngày", nhưng Timeline vẫn vẽ → không nhất quán.
2. `sanitize` thay ngày **sai định dạng** bằng ngày giữ chỗ – mất giá trị gốc (ví dụ "10/2026").
3. Culling dùng `lowerBound(minX - cardW)`: đúng với thẻ, **sai với thanh thời lượng dài** bắt đầu ngoài viewport (TC04).
4. Kiểu node hình thoi (bổ sung 05/12/2026) đo chiều cao từng thẻ sau khi vẽ → chậm hơn kiểu thẻ (xem mục 3).

## 3. Hiệu năng hiện tại (`tests/bench.py`)

Máy: VM Linux, Intel Xeon 2,10 GHz, 2 nhân, Chromium 158 headless, cửa sổ 1440×860. Dữ liệu tổng hợp trải 3 năm, 10 %
có quan hệ, 1 cụm 1.200 note cùng ngày (từ 5.000 trở lên). Mọi phép đo gồm cả tính style/layout. Đơn vị ms.

| Note | Kiểu | Tải + dựng | Zoom p50 / p95 | Pan p95 | Tìm kiếm p95 | DOM sau zoom | Heap (MB) |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1.000 | Thẻ | 83 | – / 42 | 29 | 3 | 1.167 | 12 |
| 5.000 | Thẻ | 130 | – / 64 | 26 | 8 | 1.071 | 46 |
| 10.000 | Thẻ | 277 | – / 92 | 23 | 13 | 981 | 54 |
| 20.000 | Thẻ | 396 | – / 171 | 33 | 24 | 938 | 64 |
| 1.000 | Hình thoi | 126 | – / 152 | 51 | 3 | 791 | 15 |
| 5.000 | Hình thoi | 259 | – / 121 | 41 | 7 | 707 | 39 |
| 10.000 | Hình thoi | 408 | – / 125 | 23 | 16 | 289 | 73 |
| 20.000 | Hình thoi | 519 | – / 224 | 48 | 30 | 432 | 52 |

Số p50 chi tiết trong `bench_2026-12-05_*.json`. Đọc kết quả:
- DOM được giới hạn (culling) ~300–1.200 phần tử ở mọi cỡ → không có nguy cơ "render 100k DOM".
- Tìm kiếm 10.000 note p95 13–16 ms (mục tiêu master prompt < 200 ms) – đạt trên máy này.
- **Zoom là điểm nghẽn**: mỗi lần zoom dựng lại toàn bộ layout O(n log n) + vẽ. Thẻ 10.000: p95 92 ms (sát ngưỡng 100 ms);
  20.000: 171 ms. Hình thoi chậm hơn ở mọi cỡ do đo chiều cao sau vẽ.
- Cụm 1.200 note cùng ngày tạo ~1.200 làn → chiều cao thế giới rất lớn; cần gom cụm (cluster) ở Z0/Z1.
- Chưa đo trên Windows/WebView2, DPI 150–200 %, máy văn phòng thật – **không dùng các số này để tuyên bố đạt mục tiêu**.

## 4. Kiểm thử hiện có sau PR-00

| Bộ | Số kiểm tra | Phạm vi |
|---|---:|---|
| `smoke.py` (+ workbook DRAFT cục bộ) | 28 | Chức năng chính, Excel Live |
| `mock_native_test.py` | 32 | Lưu trữ Native giả lập, khóa, khôi phục |
| `font_test.py` | 12 | Chỉnh font / cỡ chữ theo chế độ ưu tiên |
| `roundtrip_test.py` (**mới**) | 25 | TC01 baseline: serialize → replace ×3, giữ ID/trường/quan hệ/rule cặp/ngày nghỉ, lũy đẳng |
| `bench.py` (**mới**) | – | Benchmark 1k/5k/10k/20k, xuất JSON |
| `native_win_test.py` (CI Windows) | 17 | EXE thật |

## 5. Rủi ro còn mở (không thuộc PR-00)

SheetJS 0.18.5 (2 CVE đã biết, giảm thiểu bằng Worker + timeout) – thay phiên bản cần regression với workbook thật; EXE và
`.xlam` chưa ký số; chưa có soak test 8–24 h; add-in Excel chưa chạy trong Excel thật.

## 6. Rollback

PR-00 chỉ thêm kiểm thử, benchmark và tài liệu; không đổi mã ứng dụng. Rollback = revert commit.
