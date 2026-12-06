# Add-in Excel "T17 PLHĐ View" – hướng dẫn cài đặt, sử dụng và xử lý sự cố

Add-in này gộp `PLHD_View.bas` và `CPLHDViewEvents.cls` (nguồn chức năng sheet PLHĐ của Excel Live) thành một file `.xlam`, thêm thanh nút, tự bật chế độ tự động, ghi nhật ký và có lệnh chẩn đoán. Nó **chỉ ẩn/hiện cột** của sheet `PLHĐ` theo ô `B2`. Không đọc/ghi HDCP, không xóa dòng, không mở Word, không tác động T17 Timeline.

> **Trạng thái kiểm thử (đọc trước):** mã VBA đã qua kiểm tra tĩnh (`tools/lint_vba.py`: cấu trúc block, ASCII, khóa văn bản) và rà soát thủ công, nhưng **chưa được biên dịch/chạy trong Excel thật** vì môi trường tạo ra nó không có Excel. Hãy làm theo mục 7 ("Kiểm tra sau khi cài") ở lần đầu và gửi lại báo cáo `Chẩn đoán` nếu có lỗi.

---

## 1. Cài đặt nhanh (khuyến nghị)

1. Tải/giải nén thư mục `excel-tools\addin\` về máy Windows có Excel 2013+ (mục tiêu: Excel 2016).
2. **Đóng hết cửa sổ Excel.**
3. **Kích đúp `Cai_dat_T17_PLHD_Addin.cmd`.**
4. Script hỏi một lần về mục *Trust access to the VBA project object model* (cần để nhập mã VBA vào file). Gõ `Y`. Script chỉ bật mục này **tạm thời**, rồi trả lại giá trị cũ khi xong; không cần Admin.
5. Khi thấy `CÀI ĐẶT XONG`: mở Excel → thẻ **Add-ins** → nhóm **Custom Toolbars** có thanh nút **T17 PLHĐ**.

Kết quả:

| File | Vị trí | Dùng để |
|---|---|---|
| `T17_PLHD_View.xlam` | `%APPDATA%\Microsoft\AddIns\` | Add-in đang chạy trên máy này |
| `T17_PLHD_View_Setup.xlam` | cạnh script cài đặt | Mang sang máy khác: **kích đúp là tự cài** (xem mục 2) |
| `T17_PLHD_install.log` | `%TEMP%` | Nhật ký quá trình cài |

Gỡ: kích đúp `Go_cai_dat_T17_PLHD_Addin.cmd` (hoặc nút **Gỡ cài đặt** trên thanh nút).

## 2. Cài trên máy khác bằng cách kích đúp file Setup

Máy đích không cần script hay mã nguồn, chỉ cần file `T17_PLHD_View_Setup.xlam`:

1. Kích đúp file Setup. Nếu Excel hiện thanh vàng **Enable Content / Enable Macros**, bấm cho phép (file do chính bạn tạo; hãy giữ nó ở thư mục bạn tin cậy).
2. Add-in hỏi: *"Cài vào thư mục Add-ins của Excel?"* → **Yes**.
3. Add-in tự sao chép mình vào `%APPDATA%\Microsoft\AddIns\T17_PLHD_View.xlam`, đăng ký, bật, rồi tự đóng bản Setup. Chọn **No** nếu chỉ muốn dùng trong phiên Excel hiện tại.

File `.xlam` chưa được ký số. Nếu cơ quan bắt buộc macro có chữ ký, cần ký bằng chứng chỉ của đơn vị (ngoài phạm vi add-in này).

## 3. Sử dụng

Mở workbook có sheet `PLHĐ` (ví dụ `DRAFT_T17_EVENTS_PLHD.xlsx`, vẫn để `.xlsx`; macro nằm trong add-in nên không cần đổi sang `.xlsm`). Chọn chế độ ở ô `B2` – cột tự ẩn/hiện ngay (khi **Tự động: BẬT**, là mặc định).

| Nút (thẻ Add-ins) | Việc làm | Thủ tục VBA |
|---|---|---|
| Áp dụng chế độ xem | Đọc `B2` rồi ẩn/hiện cột (dùng khi tắt tự động) | `PLHD_ApplyView` |
| Hiện tất cả cột | Đặt `B2 = ALL`, hiện hết | `PLHD_ShowAll` |
| Ẩn/hiện J:R | Bật/tắt nhóm cột tra cứu hợp đồng | `PLHD_ToggleContext` |
| Tự động: BẬT/TẮT | Bật/tắt tự áp dụng khi đổi `B2`; nhớ cho lần sau | `PLHD_ToggleAutoView` |
| Chẩn đoán | Tạo báo cáo môi trường + cấu trúc sheet, mở bằng Notepad | `PLHD_Diagnose` |
| Giới thiệu | Phiên bản, đường dẫn file, đường dẫn log | `PLHD_About` |
| Gỡ cài đặt | Bỏ tick add-in | `PLHD_Uninstall` |

Các lệnh cũng chạy được bằng **Alt+F8** (chọn *Macros in: All Open Workbooks*).

### Bảng chế độ (`B2`)

| `B2` | Vùng nghiệp vụ hiện | | `B2` | Vùng nghiệp vụ hiện |
|---|---|---|---|---|
| `ALL` | `T:BL` (tất cả) | | `BB_LV` | `AQ:AX` Biên bản làm việc |
| `PLHD_GH` | `T:AA` Gia hạn | | `CV_AB` | `AY:BE` Công văn A→B |
| `PLHD_GT` | `AB:AI` Điều chỉnh giá trị | | `CV_BA` | `BF:BL` Công văn B→A |
| `PLHD_ND` | `AJ:AP` Điều chỉnh nội dung | | `PLHD_TONGHOP` | `T:AP` Ba vùng phụ lục |

`A:I` và `S` luôn hiện. `J:R` chỉ hiện ở `ALL` (dùng nút *Ẩn/hiện J:R* để bật lại ở chế độ khác). Đổi chế độ **không sửa dữ liệu**; chỉ chế độ `ALL` do nút *Hiện tất cả cột* mới ghi `B2`.

## 4. Cách hoạt động (để truy vết khi có sự cố)

```
Excel mở add-in
  └─ ThisWorkbook.Workbook_Open ........................ (ThisWorkbook)
       └─ PLHD_Addin_Start ............................. (modPLHD_Addin)
            ├─ tên file ≠ T17_PLHD_View.xlam ? → hỏi cài (PLHD_OfferInstall) → đã cài thì dừng
            ├─ GetSetting AutoView=1 ? → PLHD_EnableAutoViewQuiet → tạo CPLHDViewEvents, App = Application
            └─ PLHD_BuildBar → tạo CommandBar "T17_PLHD_Bar" (Temporary)

Người dùng đổi ô trong bất kỳ workbook nào
  └─ CPLHDViewEvents.App_SheetChange
       ├─ không phải Worksheet / không phải sheet PLHĐ (PLHD_IsTarget) / không phải 1 ô / không phải B2 → thoát
       └─ PLHD_ApplyViewFor ws, silent:=True
            ├─ đọc B2 → PLHD_AreaForMode → vùng cột (rỗng = không hợp lệ → báo ở thanh trạng thái)
            └─ ẩn/hiện cột; lỗi giữa chừng → hiện lại A:BL (an toàn) + ghi log
```

**Sheet đích** chỉ được coi là PLHĐ khi tên sheet là `PLHĐ` **và** các ô tiêu đề khớp: `A5=DocType`, `C5=InstanceID`, `G5=Status`, và `T4/AB4/AJ4/AQ4/AY4/BF4` bắt đầu bằng `04…09`. Mục đích: không bao giờ ẩn cột của sheet khác (ví dụ HDCP) dù tên trùng. Sửa cấu trúc sheet thì phải sửa `PLHD_CheckTarget` và `PLHD_AreaForMode` (mục 8).

### Bản đồ module

| Module | Vai trò | Thủ tục chính |
|---|---|---|
| `PLHD_View` | Lõi: kiểm tra sheet, ánh xạ chế độ → cột, ẩn/hiện, bật/tắt sự kiện, log | `PLHD_CheckTarget`, `PLHD_AreaForMode`, `PLHD_ApplyViewFor`, `PLHD_Log` |
| `CPLHDViewEvents` (class) | Bắt `SheetChange` cấp Application | `App_SheetChange` |
| `modPLHD_Addin` | Vòng đời add-in, thanh nút, tự cài, gỡ, chẩn đoán | `PLHD_Addin_Start/Stop`, `PLHD_BuildBar`, `PLHD_Diagnose` |
| `modPLHD_Text` | Thông báo tiếng Việt (sinh tự động, ASCII + `ChrW`) | `PLHD_T("KHÓA")` |
| `ThisWorkbook` | 3 sự kiện nối vào `modPLHD_Addin` | `Workbook_Open/BeforeClose/AddinUninstall` |

Mỗi module/thủ tục trong `src\` có chú thích đầu hàm: mục đích, tham số, lỗi thường gặp. Chú thích viết tiếng Việt **không dấu** vì VBE nhập file theo code page ANSI của máy (chữ có dấu sẽ hỏng); thông báo hiển thị cho người dùng có dấu đầy đủ qua `modPLHD_Text`.

## 5. Nhật ký và cài đặt

- **Log:** `%TEMP%\T17_PLHD_View.log` (tự xóa khi > 256 KB). Có ba mức: `ERR` (lỗi, luôn ghi), `INF` (sự kiện chính), `DBG` (chi tiết từng lần đổi chế độ).
  Bật chi tiết: trong cửa sổ Immediate của VBE gõ `SaveSetting "T17_PLHD_View", "Options", "Verbose", "1"`; tắt: đổi `"1"` thành `"0"`.
- **Cài đặt** nằm ở registry người dùng `HKCU\Software\VB and VBA Program Settings\T17_PLHD_View\Options`: `AutoView` (1/0, mặc định 1), `Verbose` (1/0, mặc định 0). Xóa hết: `DeleteSetting "T17_PLHD_View"`.
- **Báo cáo chẩn đoán:** nút *Chẩn đoán* → `%TEMP%\T17_PLHD_Diagnose.txt` (phiên bản Excel/Windows, `EnableEvents`, sheet đang mở có khớp không và ô nào sai, trạng thái từng vùng cột, add-in đang bật, workbook đang mở, 25 dòng log cuối). **Gửi file này khi cần hỗ trợ.**

## 6. Xử lý sự cố (Troubleshooting)

| Triệu chứng | Nguyên nhân thường gặp | Cách kiểm tra / khắc phục |
|---|---|---|
| Không thấy thanh nút | (a) Macro bị chặn; (b) add-in chưa được tick; (c) nút nằm ở thẻ khác | Nút ở thẻ **Add-ins** (không phải Home). Tệp > Options > Trust Center > Macro Settings: chọn *Disable all macros with notification* rồi mở lại và bấm **Enable Content**. Tệp > Options > Add-ins > Manage *Excel Add-ins* > Go: tick **T17 PLHD View**. Xem log: có dòng `Start v1.0.0` không? |
| Có nút nhưng đổi `B2` cột không đổi | (a) Tự động đang TẮT; (b) `Application.EnableEvents = False` (macro khác quên bật lại); (c) sheet không khớp cấu trúc | Bấm **Chẩn đoán**, xem dòng `EnableEvents`, `Tự động`, `Cấu trúc PLHD`. Nếu EnableEvents=False: trong Immediate gõ `Application.EnableEvents = True`. Dùng nút **Áp dụng chế độ xem** để thử thủ công. |
| "Hãy mở sheet PLHĐ…" | Sheet đang mở không khớp (sai tên, đã sửa/chèn hàng-cột tiêu đề) | **Chẩn đoán** → mục *Lý do* nêu ô nào lệch (ví dụ `Ô C5 cần là 'InstanceID' nhưng đang là 'Instance'`). Sửa sheet hoặc cập nhật `PLHD_CheckTarget`. |
| "Ô B2 chưa có chế độ hợp lệ" | B2 trống/sai chính tả/là lỗi `#N/A` | Chọn lại từ danh sách (bảng chế độ ở mục 3). Khi đổi `B2` ở chế độ tự động, thông báo chỉ hiện ở **thanh trạng thái** dưới cùng 6 giây (cột giữ nguyên). |
| "Không đổi được cột hiển thị…" | Sheet đang **Protect**; hoặc cột nằm trong nhóm bị khóa | **Chẩn đoán** dòng *Bảo vệ (Protect)*. Review > Unprotect Sheet. Cột đã tự hiện lại để không mất dữ liệu. |
| Mở file Setup nhưng không hỏi cài | Macro bị chặn (thanh vàng) hoặc Protected View | Bấm **Enable Editing** rồi **Enable Content**. Nếu file tải từ mạng/email: chuột phải file > Properties > tick **Unblock**. |
| "Không cài được add-in" khi kích đúp Setup | Bản cùng tên đang chạy (bị khóa) hoặc không ghi được `%APPDATA%\Microsoft\AddIns` | Đóng mọi Excel, mở lại bằng file Setup. Kiểm tra quyền ghi thư mục AddIns; xem log (đường dẫn hiện trong thông báo). |
| Script báo `LỖI: Không thể lấy thuộc tính Add của lớp AddIns` (file `.xlam` đã lưu xong nhưng Excel không đăng ký) | Excel chạy ẩn không có workbook nào, hoặc phần mềm diệt virus đang quét file vừa lưu, hoặc file bị đánh dấu tải từ Internet | Từ bản 06/12/2026 script tự tạo workbook trống, chờ, thử lại 3 lần và bỏ chặn file; nếu vẫn bị từ chối sẽ ghi mục `OPEN` trong registry (`HKCU\Software\Microsoft\Office\16.0\Excel\Options`). Nếu vẫn lỗi: kích đúp `T17_PLHD_View_Setup.xlam` (Enable Content) để Excel tự cài, và gửi nhật ký `%TEMP%\T17_PLHD_install.log` (dòng `AddIns.Add lần …` cho biết Excel báo gì). |
| Script cài: *"Excel không cho truy cập dự án VBA"* | Chính sách (Group Policy) khóa mục Trust access | Dùng **Cài thủ công** (mục 9) – không cần mục này. |
| Script cài: *"Excel đang mở"* | Còn tiến trình `EXCEL.EXE` (kể cả ẩn) | Đóng Excel; nếu vẫn báo: Task Manager > kết thúc `Microsoft Excel`. |
| Lỗi *Compile error* khi mở add-in | Sửa mã sai cú pháp, hoặc thiếu module | Alt+F11 > Debug > Compile VBAProject để xem dòng lỗi. Chạy `python3 tools/lint_vba.py` trên máy dev. |
| Chữ tiếng Việt hiển thị `?` hoặc sai | Thông báo bị gõ trực tiếp có dấu trong `.bas` | Không gõ chữ có dấu trong `.bas`; thêm thông báo vào `tools/gen_text.py` rồi chạy lại để sinh `modPLHD_Text.bas`. |
| Excel chậm khi gõ nhiều | Handler chạy mỗi lần đổi ô | Handler thoát sớm (kiểm tra tên sheet đầu tiên). Nếu nghi ngờ: tắt **Tự động** và so sánh. Bật `Verbose` để xem tần suất. |

## 7. Kiểm tra sau khi cài (lần đầu, ~5 phút)

1. Mở Excel, thẻ **Add-ins** có thanh **T17 PLHĐ**; bấm **Giới thiệu** → thấy phiên bản `1.0.0` và đường dẫn trong `AddIns`.
2. Mở bản sao `DRAFT_T17_EVENTS_PLHD.xlsx`, vào sheet `PLHĐ`. Bấm **Chẩn đoán** → `Cấu trúc PLHD: KHỚP`.
3. Lần lượt chọn từng giá trị ở `B2` (8 chế độ) và đối chiếu bảng ở mục 3: đúng vùng cột hiện, `A:I`, `S` luôn hiện.
4. Nhập giá trị sai vào `B2` → cột giữ nguyên, thanh trạng thái báo; xóa → không hiện hộp thoại.
5. Bấm **Hiện tất cả cột** → `B2 = ALL`, hiện hết. Bấm **Ẩn/hiện J:R** hai lần → trở lại.
6. Đổi **Tự động: TẮT** → đổi `B2` không có tác dụng; bấm **Áp dụng chế độ xem** → có. Bật lại.
7. Đóng và mở lại Excel: thanh nút tự xuất hiện; trạng thái Tự động được nhớ.
8. Kiểm tra dữ liệu sheet không đổi (so sánh với bản gốc) sau khi đổi chế độ.

Ghi lại kết quả; nếu bước nào sai, gửi `T17_PLHD_Diagnose.txt` và `T17_PLHD_View.log`.

## 8. Chỉnh sửa/mở rộng mã

Sửa mã nguồn trong `src\` rồi cài lại bằng `Cai_dat_T17_PLHD_Addin.cmd` (đóng Excel trước). Trước khi cài, chạy kiểm tra tĩnh: `python3 tools/lint_vba.py`.

- **Thêm chế độ cột:** thêm một dòng `Case` trong `PLHD_AreaForMode`; thêm tên chế độ vào danh sách kiểm tra dữ liệu (Data Validation) của ô `B2` và vào thông báo `BAD_MODE` (`tools/gen_text.py`); cập nhật bảng ở mục 3.
- **Sheet PLHĐ đổi cấu trúc** (chèn/đổi cột, đổi tiêu đề): cập nhật các ô kiểm tra trong `PLHD_CheckTarget` và các vùng trong `PLHD_AreaForMode`; sau đó chạy lại toàn bộ mục 7.
- **Đổi lời thông báo:** sửa bảng `MSG` trong `tools/gen_text.py`, chạy `python3 tools/gen_text.py` (CI kiểm tra file sinh ra không bị sửa tay).
- **Đổi tên/phiên bản add-in:** hằng `ADDIN_NAME`, `ADDIN_VERSION`, `ADDIN_FILE` đầu `modPLHD_Addin.bas`; tên file Setup trong `Install_T17_PLHD_Addin.ps1`.

## 9. Cài thủ công (khi không chạy được script)

**Cách A – tự tạo file add-in:**
1. Excel > tạo workbook trống. Alt+F11.
2. File > Import File… lần lượt: `modPLHD_Text.bas`, `PLHD_View.bas`, `CPLHDViewEvents.cls`, `modPLHD_Addin.bas`.
3. Nhấp đúp **ThisWorkbook** trong Project Explorer (Ctrl+R), dán toàn bộ nội dung `ThisWorkbook.code.txt`.
4. Debug > **Compile VBAProject** (không được có lỗi).
5. Quay lại Excel: File > Save As > loại **Excel Add-In (*.xlam)**, tên `T17_PLHD_View.xlam`, thư mục `%APPDATA%\Microsoft\AddIns\`.
6. File > Options > Add-ins > Manage *Excel Add-ins* > Go… > tick **T17 PLHD View** > OK.
7. Muốn có bản kích đúp-là-cài: Save As một bản nữa tên `T17_PLHD_View_Setup.xlam`.

**Cách B – dùng PERSONAL.XLSB (như hướng dẫn cũ):** import `modPLHD_Text.bas`, `PLHD_View.bas`, `CPLHDViewEvents.cls` (3 file, không cần `modPLHD_Addin`/ThisWorkbook), Compile, lưu PERSONAL.XLSB, rồi chạy `PLHD_EnableAutoView` ở mỗi phiên Excel (không có thanh nút, không tự bật).

## 10. Bảo mật và giới hạn

- Add-in **không** kết nối mạng, không đọc/ghi file nghiệp vụ, không gọi Word/Excel khác, không ghi dữ liệu vào ô (trừ `B2 = "ALL"` khi bấm *Hiện tất cả cột*). Chỉ ghi: log và báo cáo trong `%TEMP%`, cài đặt `AutoView/Verbose` ở registry người dùng, và file `.xlam`.
- Script cài đặt chỉ bật tạm `AccessVBOM` ở registry người dùng (`HKCU`) sau khi bạn đồng ý, và luôn trả lại giá trị cũ. Nếu script bị ngắt đột ngột, kiểm tra lại: Excel > Trust Center > Macro Settings > bỏ tick *Trust access to the VBA project object model*.
- Giới hạn đã biết: chưa chạy thật trên Excel 2016/Windows; thanh nút là CommandBar kiểu cũ (nằm ở thẻ Add-ins, không phải thẻ riêng trên Ribbon); không ký số; `Chẩn đoán` ghi báo cáo ASCII không dấu; hai bản Excel cùng chạy (nhiều tiến trình) có `AutoView` độc lập.


---

## Rút gọn v1.2: chỉ 1 nút

Từ v1.2 thanh **T17 PLHĐ** chỉ còn **một nút: Cấu hình cột**. Bấm nút để mở form; mọi việc còn lại tự chạy:

- Đổi ô `B2` → cột tự ẩn/hiện (không cần nút *Áp dụng* hay *Hiện tất cả*; muốn hiện hết, chọn `B2 = ALL`).
- Mỗi lần mở form, add-in tự khớp lại cấu hình với các cột hiện có (chèn thêm cột thì cột mới luôn hiện; xóa cột thì dòng thừa tự bỏ), nên không cần nút *Đồng bộ*.
- Bảng cấu hình `PLHD_CFG` được **ẩn hẳn** (không thấy cả trong Unhide). Chỉ người muốn sửa tay mới bấm *Mở bảng PLHD_CFG* trong form; mở form lần sau bảng tự ẩn lại.
- Các lệnh phụ vẫn còn nhưng không nằm trên thanh: `Alt+F8` → `PLHD_Diagnose` (chẩn đoán), `PLHD_About` (giới thiệu), `PLHD_ShowAll`, `PLHD_ToggleAutoView` (tắt/bật tự động). Gỡ cài đặt: kích đúp `Go_cai_dat_T17_PLHD_Addin.cmd`.

## Cấu hình cột theo từng chế độ (v1.1)

Add-in từ v1.1 ẩn/hiện cột theo bảng `PLHD_CFG` trong workbook (từng cột: luôn hiện hoặc hiện theo chế độ nào ở B2) thay cho vùng cột gán cứng. Xem **HUONG_DAN_USERFORM_COT.md** (cách dùng, tự dựng UserForm, bảng kiểm tra) và hình `HINH_UserForm_frmPLHD_Cot.png`.
