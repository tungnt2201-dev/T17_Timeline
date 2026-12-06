# Hướng dẫn sử dụng T17 Timeline v3.15 – bản Windows portable

## 1. Cài đặt và chạy

1. Tải `T17Timeline_v3.15_Windows_x64_Portable.zip` (mục **Releases** hoặc **Actions → Artifacts** của repo).
2. Kiểm tra SHA-256 (tùy chọn): mở PowerShell trong thư mục tải về
   `Get-FileHash .\T17Timeline_v3.15_Windows_x64_Portable.zip -Algorithm SHA256` và so với `SHA256SUMS.txt`.
3. Giải nén ra nơi **có quyền ghi**: ổ D, thư mục cá nhân, USB… (tránh `C:\Program Files`).
4. Nhấn đúp `T17Timeline.exe`. Không cần Node.js, Python, Internet hay quyền Administrator.

Lần đầu Windows SmartScreen có thể hiện “Windows protected your PC” vì EXE chưa ký số: chọn **More info → Run anyway**
(chỉ khi file tải từ nguồn của bạn và SHA-256 khớp). Không cần tắt SmartScreen hay Defender.

Ứng dụng dùng **Microsoft Edge WebView2 Runtime** có sẵn trên Windows 11. Nếu máy thiếu, app báo lỗi
“Please install Microsoft Edge WebView2 runtime…”; cài bản Evergreen từ trang chính thức của Microsoft:
<https://developer.microsoft.com/microsoft-edge/webview2/>.

### Cấu trúc thư mục

```text
T17Timeline_v3.15_Portable/
├── T17Timeline.exe          chương trình
├── resources.neu            giao diện (HTML/CSS/JS, SheetJS) – phải đi cùng EXE
├── data/                    database + cấu hình (app tự tạo)
│   ├── t17_data.json        database chính        ├── t17_data.json.prev  bản tốt trước đó
│   ├── preferences.json     tùy chọn hiển thị     ├── theme_settings.json theme + preset
│   ├── performance_settings.json                  ├── excel_sources.json  nguồn Excel Live
│   ├── session.json         lần chạy gần nhất     ├── cache/excel_snapshot.json
│   └── backups/             bản sao lưu tự động
├── templates/               T17_Import_Template.xlsx, T17_EVENTS_Template.xlsx
├── docs/                    tài liệu
├── T17_Timeline_v3_15.html  bản HTML độc lập (chạy bằng trình duyệt, dữ liệu LocalStorage)
└── THIRD_PARTY_NOTICES.txt
```

Bản **Single Executable** (`T17Timeline_v3.15_Windows_x64_SingleExe.zip`) gộp `resources.neu` vào EXE; thư mục
`data\` vẫn được tạo cạnh EXE.

**Chuyển máy:** đóng app → sao chép **cả thư mục** → mở `T17Timeline.exe` ở máy mới. Database, theme, rule, cấu hình
đi theo. Đường dẫn tương đối `.\HoSo\...` vẫn chạy; đường dẫn tuyệt đối (ổ `I:\`, UNC) cần tồn tại ở máy mới, nếu không
dùng **Excel Live → Liên kết / chọn lại Excel**.

**Không ghi được cạnh EXE** (ví dụ chạy từ thư mục chỉ đọc): app hỏi trước – OK dùng
`%APPDATA%\T17Timeline\data`, Cancel để tự chọn thư mục. App không âm thầm chuyển database đi nơi khác; đường dẫn
đang dùng luôn hiện ở **Dữ liệu → Dữ liệu & sao lưu** (hoặc bấm vào nút “Đã lưu” trên thanh trên).

## 2. Thanh công cụ

| Nút | Chức năng |
|---|---|
| Note mới, Danh sách | tạo note, duyệt toàn bộ note |
| Dữ liệu ▾ | Import/Export Excel thông thường, Sao lưu/Khôi phục JSON, **Dữ liệu & sao lưu, Workspace…**, Excel Live |
| Tags, Quan hệ, Quy tắc, Trường dữ liệu | quản lý tag, relations, Rule Engine, custom fields |
| Excel Live | liên kết workbook HDCP / T17_INPUT / T17_EVENTS |
| Đã lưu | trạng thái lưu; bấm để mở Dữ liệu & sao lưu |
| 🎨 (bảng màu) | **Theme nhanh** + Theme Studio |
| ⏲ (đồng hồ) | Hiệu năng & ổn định (Idle, Worker, timeout, chẩn đoán) |

## 3. Theme

Bấm biểu tượng bảng màu → chọn theme. Chọn theme sẽ tự bật “Giao diện toàn cục”; chọn **Giao diện gốc** để tắt.

| Nhóm | Theme |
|---|---|
| Có sẵn | Office Light, Graphite Dark, Midnight Blue, Paper / Sepia, High Contrast, Theo hệ thống |
| Tối giản (mới) | **Minimal Light**, **Minimal Dark** – phẳng, ít viền, không đổ bóng |
| Hiện đại (mới) | **Modern Indigo**, **Modern Night** – bo góc lớn, thanh trên kính mờ, nút nhấn gradient |
| Khác (mới) | **Nord Frost**, **Fresh Teal** |
| Timeline phẳng (mới) | **Timeline Clean**, **Timeline Slate** (tối) – nền phẳng, lưới dọc mảnh |

**Kiểu node “Hình thoi · timeline phẳng”:** menu theme nhanh có mục **Timeline phẳng · hình thoi** (hoặc Theme Studio →
Kiểu node). Mỗi node là một hình thoi cùng tiêu đề và ngày xám bên dưới, không khung thẻ; tag hiển thị thành chấm tròn viết
tắt (rê chuột để xem tên đầy đủ). Hình thoi lấy màu của node; màu quá nhạt/xám dùng màu nhấn của theme, node vi phạm quy
tắc có viền đỏ/vàng quanh hình thoi. Kiểu này chỉ có hiệu lực khi bật Giao diện toàn cục và áp dụng được cho mọi theme.

Theme Studio giữ nguyên: kiểu node Soft/Solid/Outline/Flat, font, cỡ chữ, độ đậm, trong suốt, viền, bo góc, padding,
khoảng cách làn, Global/Individual/Hybrid, tô màu theo tag/group/loại hồ sơ/custom field, preset, Import/Export theme.
Theme chỉ đổi cách hiển thị, **không ghi đè** màu/font riêng của từng note.

## 3b. Đối tượng (tổ chức, nhà thầu, đơn vị phối hợp)

1. Bấm **Đối tượng** ▸ tab **Loại & cấp** để xem/sửa các cấp (Tập đoàn/Tổng công ty → Chi nhánh → Phòng/Ban → Team) và loại không phân cấp (Nhà thầu, Đơn vị phối hợp, Cá nhân). Mỗi loại có danh sách loại cấp trên được phép.
2. Tab **Danh sách**: chọn loại, nhập tên, chọn đơn vị cấp trên (nếu có) rồi **Thêm đối tượng**. Tab **Sơ đồ cây** hiện cây tổ chức; bấm một dòng để sửa.
3. Trong khung soạn thảo note có mục **Đối tượng**: chọn đối tượng, nhập/chọn vai trò rồi **Gắn**, sau đó **Lưu**. Khung chi tiết note hiện các đối tượng đã gắn và đơn vị cấp trên.
4. Sao lưu đối tượng bằng **Export JSON** (Excel chưa mang theo đối tượng).

## 3c. Giai đoạn dự án, màu hình thoi, chế độ chỉ hình thoi

1. Bấm **Giai đoạn** để bật *Tô màu hình thoi theo giai đoạn*, chọn bộ màu, đổi từng màu đậm nhất của mỗi hàng (Tư vấn / Xây lắp, chặng Chọn thầu và Thực hiện hợp đồng), chỉnh độ nhạt nhất.
2. **Mật độ** (cũng có trên thanh công cụ): *Chuẩn*, *Tự động* (thu nhỏ dưới ngưỡng thì chỉ còn hình thoi) hoặc *Luôn chỉ hình thoi*. Chỉnh kích thước và khoảng cách để co cụm thêm.
3. Giai đoạn được nhận từ tiêu đề (rồi tag/nhóm). Sai hoặc chưa nhận được: chọn tay ở ô **Giai đoạn dự án** trong khung soạn thảo, hoặc sửa từ khóa trong hộp thoại.
4. Trỏ chuột vào hình thoi để xem tiêu đề và giai đoạn; bấm để mở chi tiết. Màu chỉ áp dụng cho kiểu node Hình thoi (bật tự động khi chọn mật độ khác Chuẩn).
5. Theme tối: màu giai đoạn đậm dần được hiểu là sáng/rực dần so với nền.

## 4. Excel Live

1. **Excel Live → Liên kết / chọn lại Excel** → chọn workbook `.xlsx` hoặc `.xlsm` (hộp thoại Windows).
   `.xlsm` chỉ được đọc dữ liệu đã lưu; **macro không bao giờ chạy**.
2. Xem **Preview** (thêm / sửa / không đổi / thiếu ngày / orphan / gộp node trùng) → **Xác nhận cập nhật** hoặc **Hủy preview**.
3. Tùy chọn: Khi khởi động, Định kỳ (30 giây – 60 phút), Hoãn nếu Office có file khóa `~$…`, Hiện hạn TTr,
   Hiện hạn PLHĐ / bảo lãnh. **Kiểm tra ngay** đọc lại tức thì.
4. **Ngắt liên kết** (giữ note), **Xóa dữ liệu Excel** (chỉ note Excel), **Xóa toàn bộ database** (gõ `XOA`) –
   cả hai thao tác xóa đều sao lưu trước.

Nguyên tắc an toàn: chỉ đọc bản Excel **đã lưu**, đọc vào bộ nhớ rồi trả file; kiểm tra kích thước/thời gian sửa trước
và sau khi đọc; Excel đang lưu / khóa / ổ mạng mất kết nối → giữ snapshot tốt gần nhất, không xóa dữ liệu cũ. Không ghi
ngược Excel, không đổi tên/di chuyển workbook, không cập nhật external link, không dùng COM, không mở Excel/Word, không
làm gián đoạn Mail Merge. ID note, ghi chú cá nhân, relations, rules được giữ qua mỗi lần đồng bộ.

**T17_EVENTS:** dòng được nhập khi `DataOrigin = SOURCE`, `Status = CONFIRMED`, `Import = YES`, EventID khớp
`SOURCE|Số gói|DocType|InstanceID|EventKind`, ngày hợp lệ 2000–2099. Đổi ngày giữ nguyên ID note. Xem
`templates/T17_EVENTS_Template.xlsx`. Sheet **PLHĐ** và các sheet phụ (GUIDE, Mail Merge) được bỏ qua – app chưa tự sinh
sự kiện từ PLHĐ (xem `KNOWN_LIMITATIONS.md`). Macro `PLHD_View.bas` / `CPLHDViewEvents.cls` chỉ đổi cột hiển thị trong
Excel, không ảnh hưởng tới app; có thể đặt trong PERSONAL.XLSB để workbook vẫn là `.xlsx`, hoặc lưu `.xlsm` vì app
v3.15 portable đã đọc được `.xlsm`.

## 5. Import Excel thông thường

**Dữ liệu → Import Excel thông thường…** (sheet `Notes` theo `templates/T17_Import_Template.xlsx`):
**Thêm / gộp note thường** hoặc **Xóa note thường và nhập lại** – note Excel Live luôn được giữ. Luôn có Preview và
backup trước khi ghi. Workbook Excel Live (HDCP/T17_INPUT/T17_EVENTS) phải dùng Excel Live, không dùng Import thường.

## 6. Hyperlink thư mục / file

- Node có link thư mục (cột X của HDCP hoặc ô Hyperlink) hiện **biểu tượng thư mục vàng** → mở thẳng Windows Explorer.
- Hỗ trợ ổ đĩa (`I:\HT_2026\Tham dinh\…`), UNC (`\\server\share\…`), tiếng Việt, khoảng trắng, đường dẫn tương đối
  `.\HoSo\GoiThau01\` (tính từ thư mục chứa `T17Timeline.exe`).
- Không tìm thấy (ổ mạng/VPN chưa kết nối) → app hỏi trước khi thử mở.
- An toàn: đường dẫn có ký tự `" % < > | * ?` hoặc ký tự điều khiển bị từ chối; file chương trình/script (`.exe .bat
  .cmd .ps1 .vbs .js .msi .lnk .hta …`) **không được chạy**, chỉ được chọn trong Explorer; web chỉ mở `http(s)` /
  `mailto` bằng trình duyệt hệ thống.

## 7. Dữ liệu, sao lưu, khôi phục

**Dữ liệu → Dữ liệu & sao lưu, Workspace…**

- Xem đường dẫn database / backups / thư mục app, số note, trạng thái ghi; mở thư mục; sao chép đường dẫn.
- **Sao lưu ngay**; chọn số bản giữ lại (5–100) và chu kỳ (15–120 phút).
- Danh sách bản sao lưu → **Khôi phục** (database hiện tại được sao lưu `before_restore_…` trước, app tải lại).
- Tự động sao lưu: lần lưu đầu mỗi phiên, định kỳ, trước import JSON/Excel, trước đồng bộ Excel, trước xóa, trước
  gộp node, trước khôi phục/Workspace; migration schema được bảo vệ bởi bản sao lưu đầu phiên.
- **Lưu an toàn (atomic):** ghi file tạm → đọc lại kiểm tra → thay thế; bản trước đó giữ ở `t17_data.json.prev`.
  Ghi lỗi → database cũ giữ nguyên, app báo lỗi và tự thử lại.
- **Database hỏng:** bản hỏng được giữ (`backups\t17_data_corrupt_…`), app tự khôi phục từ `.prev` / bản sao lưu mới
  nhất và thông báo; nếu không có bản hợp lệ, app mở **chỉ xem** để không ghi đè.

**Workspace:** Export/Import một file chứa database + theme + preset + hiệu năng + hiển thị + cấu hình nguồn Excel để
chuyển máy. Không chứa quyền truy cập file hay dữ liệu xác thực của WebView.

## 8. Một cửa sổ được ghi

Mỗi thư mục dữ liệu chỉ một cửa sổ được ghi (file khóa `data\.t17.lock` + heartbeat + kiểm tra PID). Mở EXE lần hai →
chọn **Mở chế độ chỉ xem**, **Thử lại** (sau khi đóng cửa sổ kia) hoặc **Thoát**. Khóa sót lại sau crash tự hết hạn
(~15 giây, tiến trình cũ không còn chạy).

## 9. Hiệu năng & ổn định (mặc định)

Idle sau 10 phút; đồng bộ Excel khi chạy nền: tạm dừng; kiểm tra Excel khi quay lại: bật; Excel Worker: bật;
timeout đọc Excel: 30 giây (hủy được); render culling: bật; tự khôi phục sau Sleep. Thoát app: chờ lưu tối đa ~8 giây,
chưa xong thì hỏi; Worker và timer được dừng.
