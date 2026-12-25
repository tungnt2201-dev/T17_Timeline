# Changelog – T17 Timeline v3.15 (Windows portable)

Giữ nguyên tên ứng dụng và số phiên bản v3.15. Mọi chức năng v3.15 HTML được giữ (Timeline core, Rule Engine, Theme
Studio, Excel Live HDCP/T17_INPUT/T17_EVENTS, Import Excel thông thường, Stability).


## v3.16.7 — mô phỏng tiến độ gói thầu, sinh mốc từ PLHĐ, sửa JSON Merge

- **Góc nhìn → Mô phỏng gói thầu**: phụ thuộc FS / SS / FF / SF có độ trễ (ngày lịch hoặc ngày làm việc), chặn vòng; kéo mốc dự kiến thì tính lại các mốc sau và giải thích vì sao từng mốc dịch. Ngày thực tế, hạn chính thức và note Excel không bao giờ bị đổi. Hai cách tính (Giữ khoảng cách / Chỉ đẩy khi chạm), phương án lưu được, Áp dụng có hoàn tác, lớp dự báo kéo được ngay trên Timeline, xuất Excel / SVG / PNG, tạo gói từ mẫu. Test `sim_test.py` (49).
- Khung soạn thảo có ô **Tính chất ngày**: Thực tế / Dự kiến / Dự báo.
- **PR-05b – sinh mốc từ PLHĐ** (mặc định tắt): chỉ dòng CONFIRMED có số và ngày văn bản thật; cùng khóa với T17_EVENTS nên ID không đổi; phát hiện trùng và xung đột, người dùng chọn nguồn; báo cáo Excel 4 sheet. PLHĐ hỏng thì dừng cả lần đọc, giữ dữ liệu cũ. Test `plhd_events_test.py` (18) dùng workbook tổng hợp.
- **Sửa lỗi JSON Merge** nhân đôi hồi Tường thuật khi nhập lại cùng file; hồi trùng do bản cũ để lại được tự gộp khi mở. Test `merge_test.py` (8).
- JSON có thêm khóa `schedule` (phụ thuộc, phương án). Bản ≤ v3.16.6 mở được file này nhưng sẽ bỏ khóa đó khi lưu.

## v3.16.6 — đồ thị xuất ảnh, xem trước PLHĐ, quên dữ liệu để nạp kho khác

- **Đồ thị** (Góc nhìn → Mindmap): bốn chế độ Quỹ đạo / Lồng nhau / Dải đan / Cây; nút **Xuất SVG** và **Xuất PNG** (nền trắng, PNG tối đa 4096 px).
- **Excel Live – PLHĐ (PR-05a)**: xem trước sheet PLHĐ (chỉ đọc, mặc định tắt, không tạo note/sự kiện); hạn REVIEW chỉ hiện ở lớp riêng, có cờ đề xuất.
- **Quên dữ liệu hiện hữu**: *Xóa toàn bộ database* nay xóa cả đối tượng, loại đối tượng, quan hệ đối tượng, vai trò, danh mục loại hồ sơ, tường thuật và trạng thái đồ thị. Mục mới trong *Dữ liệu & sao lưu* (Quên toàn bộ / Chỉ quên dữ liệu từ Excel); tự sao lưu JSON trước khi xóa. Test `forget_test.py` (15).
- Số phiên bản của EXE đồng bộ 3.16.6 (trước đó ghi 3.16.3).

## v3.16.4 (chưa phát hành) — hiệu năng zoom kiểu hình thoi (mốc M1, 5.000 event)

- **Sửa lỗi khoảng thời gian dài bị cắt**: trục thời gian, chiều rộng vùng vẽ và nút *Fit all* trước đây chỉ tính theo ngày **bắt đầu** của note nên thanh có ngày kết thúc xa (ví dụ 01/01/2000 → 20/01/2010) tràn ra ngoài khung nhìn và không thấy ngày cuối. Nay tính cả ngày kết thúc. Test `tests/spanrange_test.py` (12 ca, 3 múi giờ).
- Kiểu **hình thoi**: dàn trang chỉ còn một lần mỗi khung hình khi zoom (trước đó buộc dàn trang lặp lại theo từng thẻ có tag, và thêm một lần do minimap). Minimap được vẽ sau khi vẽ xong, gộp một lần mỗi khung hình.
- Đo trên máy ảo 2 nhân, dữ liệu tổng hợp, zoom p95: **5.000 note 196 → 61 ms; 10.000 note 155 → 100 ms** (kiểu hình thoi); kiểu thẻ 64 → 76 ms (nhiễu đo, vẫn ≤ 100). Chi tiết: `docs/architecture/bench_2026-12-06_*.json`. Các mốc M1 khác (tải, pan, tìm kiếm, bộ nhớ, DOM) đều đạt.
- Số đo chỉ là tương đối trên máy ảo; cần chạy lại `tests/bench.py` trên máy Windows tham chiếu.

## v3.16.3 — Excel Live đọc cả ngày sai (gộp v3.16.2: kéo thanh thời lượng, cỡ giao diện, add-in v1.2)
- Đối tượng → Loại & cấp: **thêm loại xong form ở lại** chế độ sửa loại đó (không xóa trắng) để thêm thuộc tính tiếp; bấm *Lưu thay đổi* để chốt. Test `tests/typestay_test.py` (7).
- Sửa: xóa database / không còn dữ liệu thì minimap được xóa theo (trước đây còn lưu hình cũ). Test `minimap_clear_test.py` (3).
- Hướng dẫn trong app (dấu ?) cập nhật tới v3.16.3: Đối tượng, Góc nhìn, thời lượng/kéo thanh, hiển thị & cỡ giao diện, theme, Excel Live và mục Cần soát, sao lưu/Workspace.
- Bỏ khung gợi ý trắng (tooltip mặc định của trình duyệt) khi rê chuột lên node; chỉ còn khung tối đầy đủ thông tin. Test `hovertip_test.py` (3).

- Ngày viết sai/trống/ngoài 2000–2099 (HDCP và T17_EVENTS) **không còn chặn lần đọc**: dòng vẫn được nạp, gắn tag *Ngày sai*, nằm ở Danh sách/Chưa xếp lịch.
- Mục **Cần soát** trong cửa sổ Excel Live: ô nguồn, giá trị gốc, lý do; nút *Sửa ngày (T17)*, *Bỏ qua*, *Hoàn lại*, *Mở note*. Nút Excel Live hiện ⚠ số mục.
- Sửa/bỏ qua chỉ lưu trong T17 và được giữ qua các lần đồng bộ; file Excel không bao giờ bị ghi (kiểm SHA-256). Khi Excel đổi giá trị ô, mục cần soát tự cập nhật.
- Test mới: `tests/excel_issue_test.py` (11).
- **Bảng chọn màu mới** thay hộp thoại màu gốc của Windows cho mọi ô màu (kể cả ô tạo động): tab *Bảng màu* (10 màu chủ đề × 5 sắc độ, 10 màu chuẩn, màu dùng gần đây) và tab *Tùy chỉnh* (ô chọn sắc/độ sáng, thanh sắc độ, RGB, hex, bút lấy màu nếu trình duyệt hỗ trợ). Esc hoàn lại màu cũ. Test: `tests/colorpicker_test.py` (15).

## v3.16.2 (chưa phát hành) — chỉnh thời lượng trực tiếp
- Thanh thời lượng trên Timeline kéo được: **kéo thân** dịch cả khoảng, **kéo hai đầu** đổi ngày bắt đầu/kết thúc (làm tròn theo ngày, có chú thích ngày + số ngày khi kéo). Note từ Excel và ngày chỉ có tháng/năm được chặn kèm thông báo.
- Form note: ô **Số ngày** (tính cả ngày đầu và cuối) liên động với Ngày kết thúc.
- Test `tests/duration_test.py` (12 ca).
- Menu *Hiển thị* → **Trường trên thẻ**: bật/tắt riêng Ngày, Làn/Group, Trường thêm, Tags, Nội dung (+ nút *Chỉ tiêu đề* / *Đủ*); nhớ lựa chọn; không còn dấu phân cách thừa. Test `tests/cardfields_test.py` (11 ca).
- **Cỡ giao diện riêng 90–130%**: Ctrl+cuộn / Ctrl +/- ngoài Timeline không còn phóng trang trình duyệt (làm chật Timeline, minimap); thay bằng cỡ giao diện chỉ áp cho thanh trên, panel soạn thảo, thanh công cụ (menu *Hiển thị → Cỡ giao diện*). Ctrl+0 về 100% (và đặt lại zoom trình duyệt nếu đã bị phóng). Ctrl+cuộn trên Timeline vẫn phóng thời gian. Test `tests/uizoom_test.py` (14 ca).

## v3.16.1 (chưa phát hành) — mật độ Timeline
- Menu *Hiển thị*: nút **Biểu tượng thư mục** Hiện/Ẩn (độc lập Theme Studio, nhớ sau khi mở lại).
- **Khoảng cách dọc (px)** tuỳ chỉnh (tối thiểu 12; để trống = tự động) + nút *Gọn* / *Sát* / *Tự động*; **khoảng cách ngang** tối thiểu giữa hai node cùng hàng (mặc định 12).
- Pan: kéo nền cuộn ngang + dọc; nút giữa chuột kéo được cả khi bấm trúng node.
- Test mới `tests/spacing_test.py` (14 ca).
- **Minimap đồng bộ làn**: khi Timeline có làn/nhóm, minimap thành bản đồ 2 chiều (mật độ theo làn, khung nhìn theo cuộn dọc + ngang, bấm/kéo cuộn cả hai chiều). Nút *Làn: đồng bộ/tắt* quay về dải thời gian cũ; nhớ lựa chọn. Test `tests/minimap_test.py` (9 ca).

## v3.16 (06/12/2026)

Gồm toàn bộ PR-02b (màu theo tag loại hồ sơ) và PR-03b (mô hình đối tượng schema 10, 5 góc nhìn) bên dưới, cộng thêm theo rà soát Odyssey:
- **Thanh thời lượng** trên Timeline: sự kiện Khoảng vẽ thanh đúng Start→End của dữ liệu; Đang diễn ra vẽ đến hôm nay; Hạn có cờ ⚑.
- **Thứ tự kể (Narrative)** độc lập với ngày: chia hồi, thêm sự kiện có sẵn (không tạo bản sao, không thêm trùng), kéo thả / ▲▼; lưu cùng dữ liệu.
- **Lọc Timeline theo đối tượng** (gồm đơn vị trực thuộc) và **Làn theo đối tượng** của một loại.
- Bảng: trang **Tất cả** (đối tượng + sự kiện, có ID), cột ID, cột Đến ngày, cột Trường dữ liệu tùy chỉnh sửa tại chỗ.
- **Màu riêng từng đối tượng**; kiểu quan hệ tự nhập kèm tên chiều ngược (vd Parent of / Child of, Spouse of đối xứng).
- Kéo nền Timeline cuộn cả hai chiều; nhãn tháng trên trục bằng tiếng Việt (Th1…Th12).
- Add-in Excel PLHD v1.1 (bảng cấu hình cột PLHD_CFG, hướng dẫn UserForm) đóng gói kèm bản phát hành.
- Bộ nghiệm thu `tests/odyssey_test.py`, báo cáo `docs/ODYSSEY_REVIEW.md`.

## Mô hình đối tượng – schema 10 và các góc nhìn (PR-03b)

- Đối tượng thuộc một **Loại** có **thuộc tính tùy chỉnh** (chữ, số, ngày, danh sách chọn, tham chiếu đối tượng khác, có/không). Thuộc tính **theo thời gian** lưu nhiều giá trị kèm từ ngày – đến ngày (địa chỉ, người đứng đầu, chức vụ…); thêm giá trị mới tự đóng giá trị trước. Đối tượng không bắt buộc có ngày; có thể có khoảng tồn tại.
- **Quan hệ giữa đối tượng** có kiểu (trực thuộc, là nhà thầu của, phối hợp với, hợp tác với, sáp nhập vào, đổi tên thành, thuộc dự án – thêm được) và có thể có từ ngày/đến ngày. Cấp trên đổi theo thời gian được (xem cây tại một ngày).
- Một đối tượng gắn với nhiều sự kiện/văn bản (kèm vai trò) và nhiều khoảng thời gian.
- **Góc nhìn** (một dữ liệu, không nhân bản): **Bảng** (mỗi loại một trang + trang Sự kiện; bấm đúp sửa tại chỗ; xem giá trị tại một ngày), **Quan hệ** (ma trận đối tượng × sự kiện theo thời gian; bấm ô để gắn/bỏ gắn), **Subway** (mỗi đối tượng một tuyến, sự kiện là ga), **Mindmap** (đối tượng gốc → cấp dưới, quan hệ, thuộc tính, sự kiện theo loại hồ sơ), **Tường thuật** (dòng thời gian của một đối tượng: sự kiện, đổi thuộc tính, bắt đầu/kết thúc quan hệ). Sửa ở đâu, Timeline và mọi view khác vẽ lại ngay.
- Dữ liệu cũ (schema 8/9) mở ra không đổi; loại mặc định được gắn bộ thuộc tính mặc định; sao lưu `before_schema10_*.json` (bản EXE).

## Màu hình thoi theo loại hồ sơ nhận diện bằng TAG (PR-02b)

- Thay nhận diện bằng từ khóa tiêu đề: chỉ dùng tag. Tag nhánh (TV / XL) + tag loại hồ sơ (TTKHTh, BCKHTh, QĐKHTh, TM, BBĐP, BCCĐT, TTr CĐTRG, QĐCĐT, CVTBTT, Ký HĐ, PXK, BBNT, NTHT, ĐNTT…). So khớp nguyên tag, không phân biệt hoa/thường, dấu, khoảng trắng.
- Danh mục loại hồ sơ sửa được: thứ tự trong chặng = độ đậm; màu riêng từng loại cho TV/XL; tag chưa ánh xạ liệt kê để gán một lần (thành nhánh, loại hồ sơ hoặc bỏ qua). Danh mục lưu cùng dữ liệu và đi theo JSON.

## Giai đoạn dự án, màu hình thoi, chế độ chỉ hình thoi (PR-02a)

- **Mật độ** (thanh công cụ và hộp thoại *Giai đoạn*): Chuẩn / Tự động (thu nhỏ quá ngưỡng px/ngày thì chỉ còn hình thoi) / Luôn chỉ hình thoi. Kích thước hình thoi 6–20 px, khoảng cách 0–10 px. Hình thoi không chữ, trỏ chuột xem tiêu đề + giai đoạn, bấm để mở chi tiết; tâm hình thoi nằm đúng trục thời gian; xếp lấp đầy hàng thấp nhất trước nên co cụm cả chiều ngang lẫn dọc (240 note: 100 hàng → 15 hàng).
- **Màu theo giai đoạn**: nhánh Tư vấn / Xây lắp / Chung, mỗi nhánh hai chặng. Chọn thầu → Hợp đồng: QĐ duyệt nhiệm vụ KS-TK (Tư vấn) hoặc QĐ duyệt TKDT (Xây lắp) → KHT → TBMT/HSMT → Mở thầu → Đánh giá HSDT → KQ lựa chọn nhà thầu → Hợp đồng (đậm nhất). Thực hiện hợp đồng: Phụ lục → Xuất/nhập kho → Nghiệm thu → Nghiệm thu hoàn thành → Thanh toán → Quyết toán/thanh lý → Bảo hành. Nhạt → đậm = nông → sâu.
- 5 bộ màu (Xanh dương–Cam, Tím–Xanh lá, Okabe–Ito thân thiện mù màu, Navy–Đỏ gạch, Tối giản), sửa từng màu (thành bộ Tùy chỉnh), chỉnh độ nhạt nhất, chú giải nổi trên timeline.
- Nhận diện bằng từ khóa không phân biệt hoa/thường và dấu (sửa được, có nút Mặc định); nhánh lấy theo tiêu đề rồi theo đa số trong cùng Group; gán tay trong khung soạn thảo (`note.stage`).
- Cài đặt lưu riêng, không đổi schema dữ liệu (vẫn schema 9). Mặc định tắt: giữ nguyên giao diện hiện có cho đến khi bật.
- Sửa trình cài add-in Excel (lỗi "Không thể lấy thuộc tính Add của lớp AddIns"): thử lại nhiều lần, ghi registry dự phòng, hướng dẫn double-click file Setup.

## Đối tượng – schema 9 (PR-03a, nhánh pr-03a-entity-core)

- Quản lý đối tượng kiểu Aeon Timeline: nút **Đối tượng** trên thanh công cụ, 3 tab Danh sách / Sơ đồ cây / Loại & cấp.
- Loại và cấp mặc định (sửa được): Tập đoàn/Tổng công ty (cấp 1) → Chi nhánh/Đơn vị trực thuộc (2) → Phòng/Ban (3) → Team/Nhóm (4); thêm Nhà thầu, Đơn vị phối hợp, Cá nhân (không phân cấp). Mỗi loại khai báo loại cấp trên được phép. Tên đơn vị do người dùng nhập.
- Chặn: trùng tên cùng loại, cấp trên sai loại, vòng lặp cha–con, xóa đơn vị còn đơn vị trực thuộc, xóa loại đang dùng.
- Gắn nhiều đối tượng vào một văn bản kèm vai trò (Bên mời thầu, Nhà thầu, Đơn vị phối hợp, Người ký…); hiện trong khung soạn thảo, khung chi tiết và tìm kiếm.
- Dữ liệu: `entityTypes`, `entities`, `entityEdges`, `entityRoles`, `note.entityLinks`; JSON xuất/nhập mang theo đối tượng. Dữ liệu schema 8 mở ra không đổi (chỉ thêm loại mặc định trong bộ nhớ), sao lưu `before_schema9_*.json` ở bản EXE.
- Chưa có (các gói sau): ngày hiệu lực của cấp trên/địa chỉ/người đứng đầu (PR-03b), timeline riêng của đối tượng, lọc/chia làn theo đối tượng (PR-03c), Excel, quy tắc theo đối tượng.

## Time Core – schema 8 (PR-01, nhánh pr-01-time-core)

- Mô hình thời gian `note.time`: mốc / khoảng / hạn / đang diễn ra / chưa xếp lịch; độ chính xác ngày–tháng–năm; lớp baseline/forecast lưu riêng.
- Bỏ ngày giữ chỗ 01/01/1990: note thiếu ngày nằm trong hộp **Chưa xếp lịch**; trục thời gian không còn bị kéo về 1990.
- Nâng cấp dữ liệu có sao lưu nguyên văn, không ghi file khi chỉ mở app. Chi tiết: `docs/architecture/TIME_CORE_SCHEMA8.md`.

## Bổ sung sau bản đầu

- **Sửa lỗi chỉnh font:** (1) cỡ chữ riêng của note bị bỏ qua khi bật theme (chế độ Hybrid mặc định) – nay được nhân với cỡ
  chữ node chung; Force Global vẫn bỏ qua và khung soạn thảo hiện gợi ý; (2) ô số trong Theme Studio chỉ áp dụng khi rời ô –
  nay áp dụng sau 0,3 giây khi gõ; (3) giá trị lệch bước (vd. 13,3) bị bỏ qua im lặng – nay được nhận và giới hạn trong khoảng;
  (4) chỉnh thiết lập khi Giao diện toàn cục đang tắt không có tác dụng – nay tự bật và báo.

- **Kiểu node “Hình thoi · timeline phẳng”** + 2 theme **Timeline Clean / Timeline Slate**; menu theme nhanh có mục
  “Timeline phẳng · hình thoi”. Thẻ co theo nội dung, tag thành chấm tròn viết tắt, viền đỏ/vàng quanh hình thoi khi vi phạm quy tắc.
- **Icon mới** tông xanh navy (cùng bảng màu T17Brain): chuỗi node hình thoi trên nền bo góc. Có `appIcon.png/.ico/.svg`,
  favicon nhúng và biểu tượng thương hiệu trên thanh trên.
- **Add-in Excel `.xlam`** (`excel-tools/addin/`): gộp `PLHD_View.bas` + `CPLHDViewEvents.cls`, thanh nút, tự bật/nhớ chế độ tự động,
  log, lệnh Chẩn đoán, script cài đặt (kích đúp `.cmd`) và bản Setup tự cài; thông báo tiếng Việt có dấu qua `ChrW`.
  Thay đổi hành vi nhỏ: đổi `B2` sang giá trị không hợp lệ khi đang ở chế độ tự động chỉ báo trên thanh trạng thái thay vì hộp thoại;
  `B2` chứa mã lỗi không còn gây lỗi chạy.

## Đóng gói

- Dự án Neutralinojs **6.11.0** (runtime + client cùng phiên bản), build bằng `@neutralinojs/neu` 11.8.0.
- Bản portable (EXE + `resources.neu` + `data\`) và bản Single Executable (`--embed-resources`).
- Icon, tên, version info 3.15.0 gắn vào EXE; GitHub Actions build/kiểm thử/phát hành; ZIP + SHA-256.
- Mã nguồn tách: HTML/CSS/JS/vendor; `tools/build.mjs` lắp ráp 1 file HTML. **WORKER_CORE** (bản sao 61 KB mã
  U/Data/IO/HDCPAdapter/EventsAdapter dùng cho Excel Worker) nay sinh tự động từ chính mã nguồn → loại bỏ nguy cơ
  Worker và luồng chính lệch logic khi sửa code.

## Bảo mật

- Mở thư mục bằng `os.open` (ShellExecute) thay vì ghép chuỗi vào `cmd.exe`; `explorer.exe /select` chỉ chạy với
  đường dẫn đã kiểm tra; từ chối `" % < > | * ?` và ký tự điều khiển.
- Không chạy file chương trình/script từ hyperlink (`.exe .bat .cmd .ps1 .vbs .js .msi .lnk .hta .scr …`) – chỉ chọn
  trong Explorer.
- URL chỉ mở `http`, `https`, `mailto` bằng trình duyệt hệ thống; chặn `javascript:`, `file:`, `ms-msdt:`…;
  WebView không điều hướng ra ngoài.
- `nativeAllowList` liệt kê đúng API dùng tới; `commandAllowList` chỉ `explorer.exe`, `tasklist`, `ps`;
  server Native chỉ nghe 127.0.0.1, token một lần, không bật extension, tắt log.
- Content-Security-Policy: không tải script/CSS ngoài, cho phép Blob Worker, `object-src 'none'`, `base-uri 'none'`.

## Lưu trữ & an toàn dữ liệu

- Cấu hình tách file trong `data\`: `preferences.json`, `theme_settings.json`, `performance_settings.json`,
  `excel_sources.json`, `session.json`, `cache\excel_snapshot.json` (snapshot Excel không còn bị ghi lại mỗi lần đổi
  một tùy chọn nhỏ); tự chuyển từ `ui_prefs.json` cũ.
- Atomic Save: file tạm → đọc lại so khớp → rename thay thế; giữ `t17_data.json.prev`; lỗi ghi không đụng database cũ
  (bỏ đường lui “ghi đè trực tiếp”). Cấu hình cũng ghi atomic.
- Database hỏng: thử `.prev` rồi các bản sao lưu; không có bản hợp lệ → mở chỉ xem (không ghi đè). Thiếu file database
  nhưng còn bản sao lưu → hỏi khôi phục.
- Không ghi được cạnh EXE → hỏi người dùng (AppData hoặc chọn thư mục), nhớ lựa chọn; không âm thầm chuyển.
- Sao lưu trước import JSON (mới), dọn các bản sao lưu đặc biệt (giữ 20 bản mỗi loại).
- Thoát app: chờ lưu tối đa ~8 giây, chưa xong thì hỏi; lưu cấu hình đang chờ; dừng timer, hủy đọc Excel.

## Chức năng mới

- **Dữ liệu & sao lưu**: đường dẫn database/backup/app, danh sách + khôi phục backup, số bản giữ lại, chu kỳ,
  thông tin phiên bản runtime/SheetJS; bấm nút “Đã lưu” để mở nhanh.
- **Export/Import Workspace** (database + theme + preset + hiệu năng + hiển thị + nguồn Excel).
- Excel Live đọc **`.xlsm`** (chỉ dữ liệu, không chạy VBA).
- Vị trí/kích thước/phóng to cửa sổ được Neutralino ghi nhớ (`useSavedState`).

## Giao diện

- 6 theme mới: **Minimal Light, Minimal Dark** (tối giản), **Modern Indigo, Modern Night** (hiện đại), **Nord Frost,
  Fresh Teal**; nhận diện nền tối theo độ sáng thay vì danh sách tên; `color-scheme` cho control gốc.
- Menu **Theme nhanh** trên thanh trên; chọn theme trong Studio tự bật Giao diện toàn cục.
- Sửa vùng chưa theo theme ở nền tối: `code` trong Hướng dẫn, chip loại quan hệ trong Rule Engine, toast, tooltip,
  badge, hộp lỗi/cảnh báo, banner chỉ xem, nút thư mục vàng, thanh cuộn.
- Sửa lỗi có sẵn của lớp theme v3.15: nút chính mất màu nhấn và nút không đổi màu khi hover/active khi bật Giao diện
  toàn cục (selector `:is(…input:not()…)` có độ ưu tiên quá cao); chữ trên nút nhấn chọn theo độ tương phản.
- Bảng kiểm Excel Live không xuống dòng giữa ngày (`30/03/202 7`).
- Thanh trên gọn hơn: Excel Live cạnh các công cụ, Theme/Hiệu năng thành nút biểu tượng; thu gọn khi màn hình hẹp
  (Windows scaling 150–200 %).
- Tên file Excel mẫu đúng phiên bản: `T17_Timeline_Excel_Template_v3.15.xlsx`.
