# Báo cáo kiểm thử – T17 Timeline v3.15 portable

Ngày: 05/12/2026. Ký hiệu: ✅ đạt · ⬜ chưa thực hiện (cần kiểm thử thủ công trên Windows 11).

## 1. Môi trường

| Bộ kiểm thử | Môi trường | Nội dung |
|---|---|---|
| `tests/smoke.py` | Chromium (Linux), CSP bật | Bản HTML lắp ráp từ mã nguồn; có/không workbook Excel Live |
| `tests/mock_native_test.py` | Chromium + Neutralino giả lập (filesystem trong bộ nhớ) | Logic Store/Portable của bản EXE |
| `tests/native_win_test.py` | **Windows Server (GitHub Actions) + T17Timeline.exe thật** ở `--mode=cloud`, Microsoft Edge | Native API thật: filesystem Unicode, atomic save, backup, cấu hình, khóa 2 tiến trình, commandAllowList, khôi phục DB hỏng |
| `scripts/verify.ps1` | Windows (Actions) | File bắt buộc, version info EXE, SHA-256, không kèm dữ liệu cá nhân |

Workbook Excel Live dùng để kiểm thử (DRAFT_T17_EVENTS_PLHD.xlsx) **không** đưa lên repo; các kiểm thử có workbook
chạy cục bộ.

## 2. Kết quả

**GitHub Actions** (run `47496586185`, Windows Server + Neutralinojs 6.11.0 chính thức):
build EXE portable 2,4 MB + `resources.neu` 1,4 MB, Single EXE 3,9 MB, mỗi ZIP ~2,2 MB;
`verify.ps1` **25/25 đạt** (version info 3.15.0.0, SHA-256, không kèm dữ liệu cá nhân);
`native_win_test.py` với **T17Timeline.exe thật: 17/17 đạt**; `smoke.py` 22/22, `mock_native_test.py` 32/32 trên Linux.

**Cục bộ:**

`smoke.py` với workbook DRAFT: **28/28 đạt** · không workbook: **22/22 đạt** · `mock_native_test.py`: **32/32 đạt**.
Bản HTML gốc v3.15 chạy cùng bộ smoke: 17/17 (các mục mới tự bỏ qua) – không hồi quy.

| Mã | Kiểm thử | Kết quả |
|---|---|---|
| TC01 | Khởi động EXE không cần Admin, Native API hoạt động | ✅ CI (EXE ở chế độ server, Edge) · ⬜ cửa sổ WebView2, mất Internet, DPI 100–200 % trên Windows 11 |
| TC02 | Export JSON → Import (Replace): số note / relation / rule / custom field bằng nhau; metadata Excel giữ nguyên | ✅ (78/0/6/21) |
| TC03 | Liên kết DRAFT (chế độ thủ công) → Preview: 73 thêm, 38 thiếu ngày, 1 cảnh báo Hạn TTr khác nhau → Xác nhận; đồng bộ lại 10 lần: ID ổn định, **không node trùng** | ✅ (HTML) · ⬜ trên EXE với workbook thật |
| TC03 | Ghi chú cá nhân trên node Excel giữ sau đồng bộ | ✅ |
| TC03 | Đọc `.xlsm` | ✅ |
| TC03 | Phân tích Excel trong Web Worker dưới CSP | ✅ |
| TC04 | T17_EVENTS: 2 dòng REVIEW/NO được bỏ qua đúng, không lỗi | ✅ · ⬜ kịch bản CONFIRMED/YES → đổi ngày → hủy (cần sửa workbook thật) |
| TC05 | Import Excel thường: gộp 5 note; thay thế note thường giữ nguyên 73 note Live | ✅ |
| TC06 | Bộ lọc đường dẫn/URL: chặn `javascript:`, `ms-msdt:`, `%`, `"&`; cho `https`, `mailto`, UNC tiếng Việt có `(A&B)`; `.bat` chỉ chọn trong Explorer, không chạy; đường dẫn tương đối tiếng Việt mở bằng `os.open` | ✅ (giả lập) · ✅ EXE: `whoami` bị chặn `NE_OS_CMDNALW`, lọc ký tự · ⬜ mở Explorer thật, ổ mạng |
| TC07 | Khởi động lại: note, theme, nguồn Excel còn; đường dẫn Unicode/khoảng trắng | ✅ giả lập · ✅ EXE (đường dẫn `…\T17 Thử nghiệm\Ứng dụng v3.15\`) |
| TC08 | 11 theme × 4 kiểu node áp dụng không lỗi; nhận diện nền tối; menu Theme nhanh; theme giữ sau khởi động lại | ✅ · ✅ EXE |
| TC09 | Ghi lỗi → DB cũ nguyên, tự thử lại; DB hỏng → khôi phục `.prev`, giữ bản hỏng; hỏng không có bản tốt → chỉ xem, không ghi đè; thiếu DB có backup → hỏi khôi phục | ✅ giả lập · ✅ EXE (DB hỏng → `.prev`, giữ bản hỏng) |
| TC10 | Khóa còn hiệu lực → cửa sổ 2 chỉ xem; khóa sót sau crash (>15 s) tự hết hạn; 2 tiến trình EXE thật; crash rồi mở lại ngay (cùng máy) | ✅ giả lập · ✅ EXE |
| TC11 | Idle/Resume, Sleep, file lớn, hủy Worker, timeout, mất ổ mạng, soak 8–24 h | ⬜ |
| TC12 | Excel + Word Mail Merge đồng thời, SHA-256 workbook trước/sau | ⬜ (app không mở/ghi workbook; chỉ đọc bytes) |
| — | Không có yêu cầu mạng ra ngoài; không lỗi console | ✅ |
| — | Thư mục cạnh EXE chỉ đọc → hỏi, dùng AppData, ghi nhớ lựa chọn | ✅ giả lập |

## 3. Lỗi tìm thấy và đã sửa

1. Mở hyperlink thư mục/file bằng `cmd.exe /c explorer.exe "…"` ghép chuỗi từ dữ liệu → đổi sang `os.open`, lọc ký tự.
2. File `.exe/.bat/.ps1…` trong hyperlink có thể bị **chạy** (khi tồn tại, hoặc khi người dùng bấm “Vẫn thử mở”
   với đường dẫn chưa kết nối) → chỉ chọn trong Explorer.
3. URL bất kỳ scheme được chuyển cho `os.open` → chỉ `http(s)`/`mailto`.
4. Atomic save có đường lui “ghi đè trực tiếp” khi rename lỗi và không kiểm tra file tạm → bỏ, thêm kiểm tra + `.prev`.
5. DB hỏng không có bản sao lưu → app mở database rỗng và có thể ghi đè → chế độ chỉ xem.
6. Cấu hình ghi không atomic, debounce 400 ms có thể mất khi đóng app; snapshot Excel lớn bị ghi lại cùng mọi tùy chọn.
7. Không ghi được cạnh EXE → âm thầm chuyển sang AppData → hỏi người dùng.
8. WORKER_CORE là bản sao tay của mã → sinh tự động khi build.
9. Giao diện nền tối: `code`, chip Rule Engine, toast, badge, hộp lỗi/cảnh báo còn nền sáng; bảng Excel Live xuống dòng
   giữa ngày; thanh trên tràn ở màn hình hẹp.
10. Không có backup trước import JSON.
12. Theme: nút chính mất màu nhấn, hover/active không hiện (lỗi độ ưu tiên CSS có từ bản gốc).
11. Crash rồi mở lại trong 15 giây bị báo “đang mở ở cửa sổ khác” → nhận ra tiến trình cũ đã tắt trên cùng máy (khóa của máy khác vẫn được tôn trọng).

Mỗi lần push, GitHub Actions chạy lại toàn bộ; xem log ở tab Actions.
