# PR-01 – Time Core, schema 8 (05/12/2026)

## Vì sao là schema 8 (không phải 7)

Master prompt/roadmap ghi baseline "schema 6" và đề xuất "schema 7". Mã v3.15 thực tế đã ghi `schemaVersion: 7` từ khi thêm
metadata Excel Live (`note.excel`). Time Core vì vậy là **schema 8**.

## Mô hình

`note.time` là nguồn chính; `note.date_tag` (dd/mm/yyyy) được giữ làm **bản sao tương thích ngược** cho Rule Engine, Excel Live,
import/export cũ và các bản v3.15 khác.

```json
{"kind":"DURATION","start":"2026-10-27","end":"2026-10-30","precision":"day","endPrecision":"day","layer":"actual",
 "baseline":{"start":null,"end":"2027-01-31"},"forecast":{"start":null,"end":"2027-07-30","status":"REVIEW"}}
```

| Trường | Giá trị | Ghi chú |
|---|---|---|
| `kind` | `POINT` · `DURATION` · `DEADLINE` · `OPEN_ENDED` · `UNSCHEDULED` | `UNCERTAIN` để giai đoạn sau; tháng/năm hiện biểu diễn bằng `precision` |
| `start`, `end` | `YYYY-MM-DD` · `YYYY-MM` · `YYYY` | Không bao giờ bịa ngày 01 cho dữ liệu dạng tháng/năm |
| `end` | inclusive (hết ngày đó) | Bộ máy vẽ dùng `endExclusive = end + 1` |
| `layer` | `actual` · `plan` · `forecast` | Ý nghĩa của mốc chính; dữ liệu cũ = `actual` |
| `baseline`, `forecast` | `{start,end,status?}` | Lưu riêng, không ghi đè mốc chính; giao diện sửa ở PR sau |
| `raw` | chuỗi | Ngày gốc không hiểu được – giữ nguyên, không đoán |
| `legacyPlaceholder` | `true` | Note cũ mang ngày giữ chỗ 01/01/1990 |

`date_tag` = `dd/mm/yyyy` khi mốc chính là ngày cụ thể; **rỗng** với tháng/năm/chưa xếp lịch.
Một luồng cũ chỉ ghi `date_tag` (Excel Live, import thường) khác mốc chính → mốc chính được cập nhật theo `date_tag`, giữ kiểu
và ngày kết thúc. Ngày giữ chỗ 01/01/1990 không bao giờ ghi đè mốc thật.

## Tính ngày (TimeCore)

- Ngày thuần túy tính bằng **số ngày nguyên** (thuật toán days-from-civil), không qua `Date`/múi giờ → không lệch ngày khi đổi
  múi giờ hay DST (kiểm thử ở Asia/Saigon, America/New_York, Pacific/Kiritimati).
- `elapsedDays(a,b) = b − a`; `inclusiveDays(a,b) = b − a + 1`. Ví dụ TC11: 31/01/2027 → 30/07/2027 = 180 ngày;
  30/03/2027 → 30/07/2027 = 122 ngày; 02/11/2026 + 90 ngày = 31/01/2027.
- Excel hệ 1900: serial 60 (29/02/1900 không tồn tại) → `null`; hệ 1904 hỗ trợ; phần giờ không làm nhảy ngày.
- Chấp nhận: `dd/mm/yyyy`, `d/m/yyyy`, `yyyy-mm-dd`, `mm/yyyy`, `tháng 10/2026`, `T10/2026`, `yyyy`, `năm 2026`.

## Nâng cấp dữ liệu (migration)

1. Khi mở dữ liệu schema ≤ 7: chuyển đổi **trong bộ nhớ**, sao lưu bản gốc **nguyên văn** một lần:
   - bản EXE: `data\backups\before_schema8_<thời điểm>.json`
   - bản HTML: `localStorage["t17timeline_backup_schema7"]`
2. File dữ liệu **không bị ghi** khi chỉ mở app; được lưu ở schema 8 ở lần lưu tiếp theo. Mở lại nhiều lần cho cùng kết quả.
3. Quy tắc chuyển: ngày hợp lệ → `POINT`; `01/01/1990` → `UNSCHEDULED` + `legacyPlaceholder`; rỗng → `UNSCHEDULED`;
   chuỗi không hiểu → `UNSCHEDULED` + `raw`. ID, quan hệ, rule, tag, màu, trường tùy chỉnh giữ nguyên.

**Rollback:** đóng app, chép bản `before_schema8_*.json` đè lên `t17_data.json` và dùng bản build trước PR-01. Bản v3.15 cũ mở
được file schema 8 nhưng bỏ qua `time` (khoảng/hạn/tháng trở thành ngày bắt đầu hoặc ngày giữ chỗ) – ghi rõ để tránh downgrade âm thầm.

## Giao diện trong PR-01

- Khung soạn thảo: "Ngày văn bản / bắt đầu" nhận ngày/tháng/năm hoặc để trống; "Kiểu thời gian"; "Ngày kết thúc (tính cả ngày này)";
  dòng mô tả trực tiếp (ví dụ `27/10/2026 → 30/10/2026 · 4 ngày`), báo lỗi kết thúc trước bắt đầu.
- Nút **Chưa xếp lịch (N)** trên thanh công cụ Timeline: danh sách note không có ngày, lý do (ngày giữ chỗ cũ / chuỗi gốc / Excel Live).
- Thẻ hiển thị `Tháng 10/2026`, khoảng, hạn; thẻ độ chính xác tháng/năm viền nét đứt.
- Export Excel thêm cột `Time Kind`, `End Date`; import thường nhận các cột này, nhận dòng thiếu ngày (Chưa xếp lịch) và `mm/yyyy`.
- Culling xét cả độ dài khoảng: khoảng bắt đầu ngoài màn hình vẫn được vẽ.
- **Chưa có** (PR-02): thanh thời lượng, cờ hạn, mũi tên đang diễn ra, chế độ Minimal/Hybrid riêng, lớp baseline/forecast trên trục.

## Kiểm thử

| Bộ | Kết quả | Nội dung |
|---|---:|---|
| `tests/timecore_test.mjs` | 61/61 ×3 múi giờ | TC02: lịch, ngày nhuận, Excel 1900/1904, tháng/năm, inclusive/elapsed, TC11 |
| `tests/schema8_test.py` | 36/36 | TC01 migration + sao lưu nguyên văn + lũy đẳng; khung soạn thảo; Chưa xếp lịch; culling khoảng dài; import thường |
| `tests/mock_native_test.py` | 37/37 | thêm 5 kiểm tra migration trên file (backups/, không ghi đè, không sao lưu lặp, lưu schema 8) |
| `smoke` / `roundtrip` / `font` | 28 · 22 / 25 / 12 | Không hồi quy |

Hiệu năng (10.000 note, trung vị trên cùng máy, ms): `dated()` 19 (trước 21), dựng layout 25 (27), vẽ 35 (32) – tương đương.
