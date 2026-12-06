# Cấu hình cột PLHĐ theo ô B2 và tự dựng UserForm `frmPLHD_Cot`

Hình mô tả form: `HINH_UserForm_frmPLHD_Cot.png` (số trong hình = số thứ tự ở bảng điều khiển bên dưới).

## 1. Cách hoạt động (đã làm sẵn trong add-in v1.1; v1.2 rút gọn chỉ còn 1 nút trên thanh, bảng PLHD_CFG ẩn hẳn)

1. Workbook có thêm một sheet **`PLHD_CFG`**. Mỗi **dòng = một cột** của sheet PLHĐ (A đến BL).
2. Cột **PERMANENT**: đánh `x` = cột luôn hiện ở mọi chế độ.
3. Mỗi chế độ (`PLHD_GH`, `PLHD_GT`, …) có một cột riêng: đánh `x` = cột này hiện khi B2 = chế độ đó.
4. B2 = `ALL` hiện toàn bộ cột, không cần cấu hình.
5. Đổi B2 hoặc sửa bảng `PLHD_CFG` thì add-in tự ẩn/hiện cột ngay; mở file cũng tự áp dụng theo B2.
6. Cột chưa có trong bảng luôn hiện. Chèn/xóa/đổi chỗ cột: bấm nút **Đồng bộ cấu hình** (giữ dấu `x` cũ theo tiêu đề; cột mới tự đặt PERMANENT).

**Không cần UserForm cũng dùng được:** bảng `PLHD_CFG` sửa trực tiếp được. UserForm chỉ là giao diện tiện hơn.

### Cấu hình mặc định khi tạo bảng lần đầu

| Nhóm cột | Mặc định |
|---|---|
| A:I (nhận diện, văn bản) | PERMANENT |
| K Số HĐ, L Đơn vị thi công, S Kiểm tra | PERMANENT (**mới**: K, L trước đây ẩn) |
| J, M, P, Q, R (tra cứu, kỹ thuật) | chỉ hiện ở ALL |
| N Hạn HĐ gốc | hiện ở PLHD_GH, PLHD_TONGHOP (**mới**) |
| O Giá trị HĐ gốc | hiện ở PLHD_GT, PLHD_TONGHOP (**mới**) |
| T:AA | PLHD_GH, PLHD_TONGHOP |
| AB:AI | PLHD_GT, PLHD_TONGHOP |
| AJ:AP | PLHD_ND, PLHD_TONGHOP |
| AQ:AX | BB_LV |
| AY:BE | CV_AB |
| BF:BL | CV_BA |

Các dòng đánh dấu **mới** là gợi ý của mình (nghiệp vụ gia hạn cần xem hạn HĐ gốc, điều chỉnh giá trị cần xem giá trị HĐ gốc). Không đúng ý thì sửa ngay trong bảng.

## 2. Cài và dùng lần đầu

1. Giải nén cả thư mục, chạy `Cai_dat_T17_PLHD_Addin.cmd` (cài lại bản mới đè bản cũ).
2. Mở file Excel, sang sheet **PLHĐ**. Trên thanh **T17 PLHĐ** (thẻ Add-ins) bấm **Cấu hình cột**.
3. Lần đầu, add-in tạo sheet `PLHD_CFG` từ tiêu đề thật của sheet PLHĐ rồi báo. Chưa có form thì nó mở thẳng bảng để bạn sửa.
4. File vẫn lưu `.xlsx` được; hãy **Ctrl+S** để lưu sheet `PLHD_CFG`.

## 3. Tự dựng UserForm (khoảng 20 phút)

**Chỗ đặt form:** trong dự án VBA của chính add-in, để nút **Cấu hình cột** tìm thấy.

1. `Alt+F11` mở VBE. Ô Project Explorer (Ctrl+R): tìm **VBAProject (T17_PLHD_View.xlam)**.
   Nếu chỉ thấy VBAProject của file nghiệp vụ, mở Excel, chạy lại cài đặt, rồi kiểm tra lại.
2. Chuột phải vào dự án đó, chọn **Insert → UserForm**.
3. Bấm vào form, mở cửa sổ **Properties** (F4), đặt:

| Thuộc tính | Giá trị |
|---|---|
| (Name) | `frmPLHD_Cot` |
| Caption | `Cấu hình cột PLHĐ` |
| Width / Height | `528` / `486` |
| StartUpPosition | `1 - CenterOwner` |

4. Kéo từng điều khiển từ **Toolbox** (View → Toolbox) vào form rồi đặt thuộc tính. **Tên `(Name)` phải đúng từng chữ**, vì code gọi theo tên. Left/Top/Width/Height tính theo point, nhập thẳng vào Properties.

| # | (Name) | Loại | Left | Top | Width | Height | Thuộc tính khác |
|---|---|---|---|---|---|---|---|
| 1 | `Label1` | Label | 12 | 12 | 110 | 16 | Caption `Chế độ đang chỉnh:` |
| 2 | `cboMode` | ComboBox | 126 | 9 | 190 | 22 | **Style = `2 - fmStyleDropDownList`** |
| 3 | `btnAddMode` | CommandButton | 326 | 9 | 116 | 22 | Caption `+ Thêm chế độ…` |
| 4 | `lblHint` | Label | 12 | 38 | 492 | 30 | WordWrap = True; Caption xem hình (câu hướng dẫn) |
| 5a | `lblH1` | Label | 30 | 70 | 40 | 14 | Caption `Cột`, Font Bold |
| 5b | `lblH2` | Label | 48 | 70 | 190 | 14 | Caption `Tiêu đề`, Bold |
| 5c | `lblH3` | Label | 238 | 70 | 130 | 14 | Caption `Nhóm`, Bold |
| 5d | `lblH4` | Label | 368 | 70 | 70 | 14 | Caption `Ghi chú`, Bold |
| 6 | `lstCols` | ListBox | 12 | 86 | 492 | 250 | **ColumnCount = 4; ColumnWidths = `36 pt;190 pt;130 pt;60 pt`; ListStyle = `1 - fmListStyleOption`; MultiSelect = `1 - fmMultiSelectMulti`** |
| 7 | `btnTickGroup` | CommandButton | 12 | 342 | 116 | 22 | Caption `Tích cả nhóm` |
| 8 | `btnUntickGroup` | CommandButton | 134 | 342 | 116 | 22 | Caption `Bỏ cả nhóm` |
| 9 | `btnTickAll` | CommandButton | 256 | 342 | 90 | 22 | Caption `Chọn hết` |
| 10 | `btnTickNone` | CommandButton | 352 | 342 | 90 | 22 | Caption `Bỏ hết` |
| 11 | `lblSummary` | Label | 12 | 372 | 492 | 30 | BackColor trắng; SpecialEffect = `2 - fmSpecialEffectSunken`; BorderStyle = 1 |
| 12 | `lblStatus` | Label | 12 | 407 | 330 | 16 | ForeColor xanh lá; Caption để trống |
| 13 | `btnOpenSheet` | CommandButton | 12 | 430 | 140 | 24 | Caption `Mở bảng PLHD_CFG` |
| 14 | `btnSave` | CommandButton | 300 | 430 | 120 | 24 | Caption `Lưu và áp dụng`; **Default = True** |
| 15 | `btnClose` | CommandButton | 426 | 430 | 78 | 24 | Caption `Đóng`; **Cancel = True** |

   Mẹo: `lblH1…lblH4` chỉ là chữ làm tiêu đề cột giả, vì ListBox không tự có hàng tiêu đề khi nạp bằng `AddItem`.
5. Chuột phải vào form, chọn **View Code**, xóa nội dung mặc định rồi **dán nguyên văn** file `src\frmPLHD_Cot.code.txt`. Mọi việc đọc/ghi bảng nằm sẵn trong module `PLHD_Cfg`, code form chỉ ~120 dòng.
6. **Debug → Compile VBAProject**. Không báo lỗi là xong. Lỗi hay gặp:
   - `Variable not defined` ở tên điều khiển: sai `(Name)` (ví dụ gõ `btnTickAll ` có dấu cách).
   - `Method or data member not found` ở `lstCols.List…`: chưa đặt ColumnCount = 4.
7. **Ctrl+S** trong VBE để lưu add-in (file `.xlam`).
8. **Xuất form để cài lại không mất:** chuột phải form, chọn **Export File…**, lưu thành `frmPLHD_Cot.frm` vào thư mục `src\` (file `.frx` đi kèm tự sinh cùng thư mục, giữ cả hai). Từ giờ trình cài thấy `frmPLHD_Cot.frm` sẽ tự nhập lại form.
   Nếu quên bước này, chạy lại trình cài sẽ dựng add-in mới từ `src\` và form bị mất.

## 4. Cách dùng form

0. (v1.2) Nút **Mở bảng PLHD_CFG** trong form chỉ để sửa tay; bảng tự ẩn lại ở lần mở form kế tiếp. Dòng `btnOpenSheet_Click` trong code form đã được cập nhật: nếu bạn đã dán code cũ, dán lại file `src\frmPLHD_Cot.code.txt` (phần giữ nguyên tên điều khiển).

1. Ở sheet PLHĐ, bấm **Cấu hình cột**.
2. Ô **Chế độ đang chỉnh**: mục đầu **PERMANENT** = định nghĩa cột luôn hiện. Các mục còn lại = cột hiện thêm khi B2 = chế độ đó.
3. Tích/bỏ tích từng cột. Muốn cả nhóm (ví dụ `04 PLHĐ GIA HẠN`): bấm một dòng của nhóm rồi **Tích cả nhóm**.
4. Dòng **luôn hiện** (khi đang sửa một chế độ) là cột PERMANENT, không cần tích; muốn đổi thì chuyển sang mục PERMANENT.
5. **Lưu và áp dụng**: ghi vào `PLHD_CFG` và áp dụng ngay cho sheet PLHĐ. Đổi chế độ khi chưa lưu thì form hỏi.
6. **+ Thêm chế độ…**: tạo chế độ mới (ví dụ `PLHD_PS`); danh sách xổ xuống ở B2 tự cập nhật.

## 5. Kiểm tra sau khi làm (10 bước)

| # | Làm | Kết quả đúng |
|---|---|---|
| 1 | B2 = `PLHD_GH` | Hiện A:I, K, L, N, S, T:AA; ẩn các cột còn lại |
| 2 | B2 = `PLHD_GT` | Hiện A:I, K, L, O, S, AB:AI |
| 3 | B2 = `PLHD_TONGHOP` | Hiện T:AP cộng N, O |
| 4 | B2 = `CV_BA` | Hiện A:I, K, L, S, BF:BL |
| 5 | B2 = `ALL` | Hiện đủ 64 cột |
| 6 | Mở form, chọn `PLHD_GT`, bỏ tích `AI`, Lưu | B2 đang `PLHD_GT` thì cột AI ẩn ngay |
| 7 | Sửa dấu `x` trực tiếp ở `PLHD_CFG` | Sheet PLHĐ đổi ngay |
| 8 | Chèn 1 cột vào PLHĐ, bấm Đồng bộ cấu hình | Không cột nào bị ẩn nhầm; cột mới luôn hiện |
| 9 | Thêm chế độ `PLHD_PS`, chọn ở B2 | Hiện đúng các cột bạn tích |
| 10 | Lưu, đóng, mở lại file | Cột khớp B2 ngay khi mở |

## 6. Xử lý sự cố

- **Đổi B2 mà cột không đổi:** add-in chưa chạy (thanh T17 PLHĐ không có) hoặc nút Tự động đang TẮT. Mở `%TEMP%\T17_PLHD_View.log` xem dòng cuối.
- **Báo “Chưa tạo UserForm frmPLHD_Cot”:** form chưa có hoặc sai `(Name)`. Vẫn sửa được ở sheet `PLHD_CFG`.
- **Nút Cấu hình cột báo “Hãy mở sheet PLHĐ”:** sheet đang mở phải tên `PLHĐ` và dòng 4–5 có đúng tiêu đề; chạy **Chẩn đoán**.
- **Báo “một số dòng trong PLHD_CFG không còn khớp cột nào”:** chạy **Đồng bộ cấu hình**.
- **Ẩn mất cột ngoài ý muốn:** chọn B2 = `ALL` để hiện hết, rồi xem lại bảng.
- Gửi mình file `%TEMP%\T17_PLHD_View.log` nếu cần chẩn đoán.

## 7. Giới hạn đã biết

- Mình **chưa chạy thử trong Excel thật** (môi trường làm việc không có Excel). Thuật toán đã mô phỏng bằng Python trên đúng file của bạn (8 chế độ, chèn cột), mã VBA đã qua kiểm tra tĩnh (lint). Bước **Debug → Compile** và bảng 10 bước trên là phần bạn xác nhận.
- Sheet bị Protect thì không ẩn/hiện được cột (add-in báo và hiện lại toàn bộ cột).
- Bảng `PLHD_CFG` nằm trong workbook nên cần lưu file (Ctrl+S) để giữ cấu hình; không đi vào Excel Live.
