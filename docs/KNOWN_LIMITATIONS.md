# Giới hạn và vấn đề còn tồn tại – v3.15 portable

## Phụ thuộc hệ thống

- **Cần Microsoft Edge WebView2 Runtime** (có sẵn trên Windows 11). Gói không kèm Fixed Version Runtime để giữ dung
  lượng nhỏ; thiếu runtime → Neutralino hiện thông báo yêu cầu cài. App không tự tải/cài.
- EXE **chưa ký số** → SmartScreen có thể cảnh báo lần đầu. Muốn bỏ cảnh báo cần chứng thư ký mã (code signing).

## Single-instance

- Quyền ghi dựa trên file khóa `data\.t17.lock` + heartbeat 5 giây + kiểm tra PID/tên tiến trình (`tasklist`) và tên
  máy (khóa của máy khác trên ổ mạng dùng chung không bị giành).
  Neutralinojs không có mutex hệ điều hành, nên đây **không phải khóa tuyệt đối ở mức OS**: hai tiến trình khởi động
  cùng một phần nghìn giây vẫn có cửa sổ rất nhỏ trước lần đọc xác nhận (250 ms). Cửa sổ thứ hai không tự kích hoạt
  cửa sổ đang chạy mà hiện hộp chọn Chỉ xem / Thử lại / Thoát.
- Sau Windows Sleep, app xác minh lại quyền ghi trước khi đồng bộ; nếu cửa sổ khác đã giành khóa, cửa sổ này chuyển
  chỉ xem.

## Excel

- **Đối tượng (PR-03a):** file Excel (import/export, Excel Live) chưa mang theo đối tượng và liên kết đối tượng; dùng JSON để sao lưu/chuyển. Cấp trên hiện chưa có ngày hiệu lực (PR-03b). "Xóa dữ liệu Excel" không xóa đối tượng.

- **SheetJS CE 0.18.5** (bản cuối trên npm) có cảnh báo CVE-2023-30533 (prototype pollution khi đọc file độc hại) và
  CVE-2024-22363 (ReDoS). Giảm thiểu hiện tại: phân tích Excel chạy trong Web Worker cô lập (kết quả trả về qua
  structured clone), có timeout và hủy; chỉ đọc workbook do người dùng chọn. Chưa nâng lên 0.20.x vì chưa kiểm thử hồi
  quy với workbook Excel Live thật – xem BUILD_GUIDE.md. Nếu tắt Worker (Hiệu năng) thì việc đọc chạy ở luồng chính.
- API đọc file Native không hủy được giữa chừng: khi timeout, app bỏ kết quả và chờ lần đọc cũ kết thúc trước khi đọc lại.
- Phát hiện Excel đang lưu dựa trên file khóa `~$` (tùy chọn “Hoãn…”) và kiểm tra kích thước/thời gian sửa trước-sau;
  không phát hiện được mọi kiểu khóa của Office.
- **PLHĐ**: sinh mốc mặc định tắt; chỉ nhận dòng CONFIRMED có số và ngày văn bản thật; bảo lãnh vẫn nhập ở T17_EVENTS.
- **Mô phỏng gói thầu**: chưa có đường găng nhiều nhánh, nguồn lực hay chi phí; phụ thuộc chỉ nối các mốc trong cùng một gói; mốc chỉ biết tháng/năm không tham gia tính. Số ngày trong mẫu gói là ví dụ, không phải thời hạn theo quy định.
- **Add-in Excel PLHĐ View** (`excel-tools/addin/`): mã VBA đã qua kiểm tra tĩnh, **chưa biên dịch/chạy trong Excel thật**;
  script cài đặt cần Excel desktop và quyền bật tạm “Trust access to the VBA project object model”. Xem mục 7 của
  `HUONG_DAN_ADDIN_PLHD.md` để kiểm tra lần đầu.
- Cột `Số VB nhập tay`, `Ngày nhập tay` ở T17_EVENTS chỉ dùng trong Excel, app không đọc.

## Hyperlink

- `explorer.exe /select` (chọn file trong Explorer) dùng `os.execCommand` (qua `cmd.exe` của Neutralino) với đường dẫn
  đã kiểm tra; đường dẫn chứa `%` hoặc `"` bị từ chối thay vì escape.
- Đường dẫn tuyệt đối không còn tồn tại trên máy mới cần liên kết lại; app báo và hỏi trước khi thử mở.

## Watchdog / chạy dài

- Chẩn đoán Idle/Resume dùng timer trên luồng giao diện, **không phải watchdog độc lập**; app không tự khởi động lại.
- Soak test 8–24 giờ, Windows Sleep thật, ổ mạng mất kết nối, Word Mail Merge đồng thời **chưa được chạy** (xem
  TEST_REPORT.md).

## Kiểm thử chưa thực hiện trong môi trường build

- Cửa sổ WebView2 thật (DPI 100–200 %, Alt+F4, minimize/maximize) chỉ có thể kiểm thử thủ công trên Windows 11:
  CI chạy EXE ở chế độ server (`--mode=cloud`) và kiểm tra Native API qua Microsoft Edge.
- TC03/TC04/TC12 với workbook Excel Live thật chỉ chạy được trên bản HTML trong Chromium (đã đạt); trên EXE cần
  kiểm thử thủ công vì workbook nghiệp vụ không được đưa lên repo/CI.

- Giai đoạn dự án (PR-02a): nhận diện bằng từ khóa tiêu đề nên có thể sai với tiêu đề lạ; chặng "Thực hiện hợp đồng" dùng dải màu riêng (giả định, chưa được người dùng xác nhận). Cài đặt giai đoạn/mật độ không đi theo file JSON hay Excel (lưu theo máy). Chưa thử trên Windows/WebView2 thật.

- Schema 10 (PR-03b): sự kiện (note) và đối tượng vẫn là hai bảng riêng trong cùng một file dữ liệu; các góc nhìn đọc chung. Excel Live và nhập/xuất Excel chưa mang đối tượng, thuộc tính, quan hệ.
- Góc nhìn Subway vẽ toàn bộ ga một lần (5.000 sự kiện ≈ 0,3 s); Quan hệ hiện tối đa 400 sự kiện gần nhất; Bảng sự kiện hiện tối đa 500 dòng (thu hẹp bằng ô tìm). Tường thuật/Mindmap chưa sắp xếp lại được bằng kéo thả.
- Ô chọn ngày (input date) hiển thị theo định dạng ngày của Windows/trình duyệt; dữ liệu lưu yyyy-mm-dd, giao diện khác hiển thị dd/mm/yyyy.
- Loại hồ sơ theo tag: danh mục mặc định dựa trên các tag viết tắt quan sát được (TTKHTh, QĐKHTh, TM, BBĐP, BCCĐT, QĐCĐT, CVTBTT…); cần người dùng kiểm tra lại thứ tự nghiệp vụ.

- v3.16 (rà soát Odyssey): chưa có lịch tương đối (Day count); chưa kéo/giãn thanh thời lượng trên Timeline; thời lượng tính CẢ ngày kết thúc (khác quy ước End − Start của bộ Odyssey 1 ngày); Làn theo đối tượng đặt sự kiện ở làn của đối tượng đầu tiên (chưa nhân nhiều làn); chưa có Dependency Engine (dời lịch dự báo); chưa có nhiều tab/Split View; Mindmap dựng theo đối tượng gốc, chưa có canvas tự chọn.
