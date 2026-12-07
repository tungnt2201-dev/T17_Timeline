add(new Paragraph({spacing:{before:600,after:80},children:[new TextRun({text:'HƯỚNG DẪN THEO KỊCH BẢN ODYSSEY · PHẦN 6',font:FONT,size:24,bold:true,color:'2E75B6'})]}));
add(new Paragraph({spacing:{after:120},children:[new TextRun({text:'Mang truyện đi xa',font:FONT,size:48,bold:true,color:'1F4E79'})]}));
add(P('Chương 11 và phụ lục tổng · bản T17 Timeline v3.16.x · tiếp nối phần 5 (cần đã làm xong chương 0 – 10)',{color:'555555',after:240}));
add(NOTE('**Trước khi bắt đầu.** Chương này bắt đầu từ trạng thái cuối chương 10: **8 đối tượng**, **5 sự kiện** (E05 ngày 20/01/2010), **18 liên kết** sự kiện – đối tượng, **3 quan hệ** giữa đối tượng, **1 quan hệ** giữa sự kiện (E04 Dẫn tới E05), **7 quy tắc** (5 bật), **3 hồi** tường thuật. Nếu chưa chắc, đối chiếu bảng P1 ở cuối phần này.'));
add(H2('Mục lục chương 11'));
add(...BL(['**11.1** Ba đường mang dữ liệu đi: JSON, Excel, Workspace','**11.2** Sao lưu ra JSON','**11.3** Làm mất rồi khôi phục: Replace và Merge','**11.4** Excel: xuất, nhập, và điều Excel không mang theo','**11.5** Workspace: chuyển sang máy khác','**11.6** Bản Windows portable','**11.7** Thói quen sao lưu cho người viết truyện']));
add(H2('Trạng thái đầu và cuối chương 11'));
add(P('Chương này **không thay đổi** dữ liệu của bạn: mọi thử nghiệm làm mất rồi khôi phục đều kết thúc ở đúng trạng thái đầu chương. Đầu và cuối chương đều là: 8 đối tượng, 5 sự kiện, 18 liên kết, 3 quan hệ đối tượng, 1 quan hệ sự kiện, 7 quy tắc, 3 hồi.'));

add(H1('CHƯƠNG 11 – Mang truyện đi xa'));
add(P('Một câu chuyện dựng mười chương xứng đáng được giữ gìn. Chương cuối này dạy bạn ba việc: cất truyện vào kho an toàn (sao lưu), mở truyện trên máy khác (chuyển máy), và đưa truyện sang Excel cho người không dùng app. Quan trọng nhất là biết **cái gì đi theo, cái gì ở lại** ở mỗi đường.',{italics:true}));

add(H2('11.1 Ba đường mang dữ liệu đi'));
add(P('Mọi lệnh đều nằm trong menu **Dữ liệu ▾** trên thanh trên cùng. Có hai nhóm: **Excel** (Import Excel thông thường, Export ra Excel, Tải file Excel mẫu) và **Sao lưu đầy đủ (JSON)** (Khôi phục từ JSON, Sao lưu ra JSON), cùng lệnh **Dữ liệu & sao lưu, Workspace…** và **Excel Live**.'));
add(...IMG('c11_menu','Menu Dữ liệu ▾: nhóm Excel và nhóm Sao lưu đầy đủ (JSON)','L'));
add(TBL(['','Sao lưu JSON','Excel (.xlsx)','Workspace'],[['Sự kiện, ngày, trường dữ liệu','Có','Có','Có'],['Quan hệ giữa sự kiện, kiểu quan hệ','Có','Có','Có'],['Quy tắc ngày, ngày nghỉ','Có','Có','Có'],['Đối tượng, loại, thuộc tính, quan hệ đối tượng','Có','**Không**','Có'],['Liên kết sự kiện – đối tượng','Có','**Không**','Có'],['Tường thuật (hồi, thứ tự kể)','Có','**Không**','Có'],['Theme, preset, hiển thị, cấu hình Excel','Không','Không','Có'],['Dùng để','Sao lưu đầy đủ','Sửa hàng loạt, gửi người khác','Chuyển máy']],[3300,2200,2200,2200]));
add(sp());
add(NOTE('**Quy tắc vàng:** Excel không mang đối tượng. Nếu bạn nhập Excel để **thay** dữ liệu, mọi liên kết sự kiện – đối tượng bị gỡ (xem 11.4). Luôn sao lưu JSON trước khi nhập Excel.','w'));

add(H2('11.2 Sao lưu ra JSON'));
add(...NL(['Bấm **Dữ liệu ▾ → Sao lưu ra JSON**. Trình duyệt tải về một file tên `t17timeline-export.json` (khoảng 35 KB với truyện Odyssey). Đổi tên thành `odyssey_sau_chuong_11.json` và cất vào một thư mục riêng.','Cách khác: **Dữ liệu ▾ → Dữ liệu & sao lưu, Workspace…** mở hộp **Dữ liệu & sao lưu**. Phần **Nơi lưu database** cho biết chế độ lưu (bản HTML: LocalStorage của trình duyệt), lần lưu gần nhất, trạng thái “Có quyền ghi” và dòng **Dữ liệu**: `5 note · 1 quan hệ · 7 rule · 3 custom field`. Nút **Sao lưu ra JSON…** ở đây làm đúng việc như bước 1.']));
add(...IMG('c11_datacenter','Hộp Dữ liệu & sao lưu: nơi lưu, Workspace, thông tin phiên bản','L'));
add(P('File JSON chứa số phiên bản, giờ xuất và mười lăm nhóm dữ liệu, gồm: sự kiện (5), quan hệ (1), kiểu quan hệ (13), quy tắc (7), trường dữ liệu (3), loại đối tượng, đối tượng (8), quan hệ đối tượng (3), vai trò (3) và tường thuật (3 hồi). Con số này đối chiếu được với trạng thái cuối chương 10.'));

add(H2('11.3 Làm mất rồi khôi phục'));
add(P('Ta mô phỏng sự cố: lỡ tay xóa một sự kiện và một đối tượng, rồi lấy lại bằng file JSON vừa sao lưu.'));
add(H3('Gây sự cố'));
add(...NL(['Mở **Odysseus and Penelope Reunite** từ **Danh sách** (nhấp đúp). Bấm **Xóa** và đồng ý ở hộp “Xóa note này?”. Timeline còn 4 sự kiện; thanh trạng thái ghi `4 notes · 0 rel`: quan hệ E04 → E05 cũng mất vì nó nối với E05. Tổng liên kết giảm từ 18 xuống 14.','Bấm **Đối tượng → Danh sách**, dòng **Telemachus** bấm **Delete**. Hộp xác nhận ghi: “Xóa “Telemachus”? Đối tượng đang gắn vào … văn bản; liên kết sẽ bị gỡ.” Bấm đồng ý.']));
add(...IMG('c11_lost2','Sau sự cố: thanh trạng thái ghi 4 notes · 0 rel','L'));
add(H3('Khôi phục bằng Replace'));
add(...NL(['Bấm **Dữ liệu ▾ → Khôi phục từ JSON…** và chọn file `odyssey_sau_chuong_11.json`.','Hộp **Import Preview – JSON** hiện ra, chưa thay đổi gì. Các huy hiệu ở trên: `5 dòng đọc được`, `5 hợp lệ`, `1 relations`, `13 relation types`, `7 rules`, `0 lỗi`. Bảng liệt kê năm sự kiện.','Bấm **Replace with valid rows**. Thông báo “Import thành công 5 note hợp lệ” hiện ra.']));
add(...IMG('c11_preview','Hộp xem trước khi khôi phục JSON: Cancel, Merge valid rows, Replace with valid rows','L'));
add(P('**Kiểm lại:** Timeline có đủ 5 sự kiện, `1 rel` ở thanh trạng thái, **Đối tượng → Danh sách** có đủ 8 đối tượng, ma trận **Quan hệ** có đủ 18 chấm. Hộp xem trước chỉ đếm các sự kiện, nhưng **đối tượng, liên kết, quan hệ đối tượng và tường thuật** vẫn được khôi phục theo.'));
add(TBL(['Việc kiểm','Kết quả đúng'],[['Sự kiện','5'],['Đối tượng','8 (có Telemachus)'],['Liên kết sự kiện – đối tượng','18'],['Quan hệ giữa sự kiện','1 (E04 Dẫn tới E05)'],['Hồi tường thuật','3, không trùng lặp']],[4500,5400]));
add(sp());
add(H3('Còn nút Merge valid rows thì sao?'));
add(P('**Merge** gộp dữ liệu trong file vào dữ liệu đang có: cái gì còn thiếu thì được thêm. Trong thử nghiệm, Merge lấy lại được E05 và Telemachus và không tạo bản sao nào của sự kiện hay đối tượng. Nhưng **các hồi của Tường thuật bị nhân đôi**: ba hồi cũ nằm cạnh ba hồi trùng tên (tên “Ra đi”, “Mười năm xa cách”, “Đoàn tụ” xuất hiện hai lần).'));
add(NOTE('**Hãy dùng Replace khi khôi phục sau sự cố.** Chỉ dùng Merge khi muốn gộp thêm dữ liệu từ một file khác vào dữ liệu đang có, và kiểm tra lại tab **Tường thuật** sau đó. Nếu lỡ nhân đôi hồi, bấm ✕ ở hồi thừa (✕ chỉ bỏ hồi, không xóa sự kiện).','w'));

add(H2('11.4 Excel: xuất, nhập, và điều Excel không mang theo'));
add(H3('Xuất ra Excel'));
add(...NL(['Bấm **Dữ liệu ▾ → Export ra Excel**. Bạn nhận file `t17timeline-export.xlsx` (khoảng 35 KB).','Mở bằng Excel. Có sáu sheet: **Notes** (mỗi sự kiện một dòng), **Relations** (từ STT, đến STT, loại quan hệ, ghi chú), **RelationTypes**, **Fields** (3 trường dữ liệu), **Rules** và **Holidays**.','Sheet **Notes** có 18 cột: STT, Title, Content, Tags, Date, Hyperlink, Date Created, Group, ba cột trường dữ liệu của Odyssey (**Writing Status**, **Dramatic Tension**, **Scene Type**), các cột màu, cỡ chữ, trong suốt, **Time Kind**, **End Date** và **ID**. E02 ghi `Time Kind = DURATION` và `End Date = 29/12/2009`. Sheet **Relations** có đúng một dòng: `4 | 5 | Dẫn tới`.']));
add(P('Muốn có file mẫu trống để điền, dùng **Dữ liệu ▾ → Tải file Excel mẫu**.'));
add(H3('Nhập từ Excel'));
add(...NL(['Bấm **Dữ liệu ▾ → Import Excel thông thường…** và chọn file `.xlsx`.','Hộp **Import Preview – Excel** ghi: “Import Excel thông thường: giữ các note Excel Live và nguồn liên kết. Muốn xóa tất cả, dùng Excel Live → Xóa toàn bộ database.” Huy hiệu: `5 dòng đọc được`, `5 hợp lệ`, `1 relations`, `13 relation types`, `7 rules`, `0 lỗi`.','Hai nút: **Thêm / gộp note thường** (gộp vào dữ liệu hiện có) và **Xóa note thường và nhập lại** (thay thế).']));
add(...IMG('c11_xl_preview','Xem trước nhập Excel: Thêm / gộp, hoặc Xóa note thường và nhập lại','L'));
add(H3('Điều xảy ra với đối tượng'));
add(P('Ta thử: ở trạng thái đầy đủ, bấm **Xóa note thường và nhập lại**. Sự kiện, ngày, trường dữ liệu, quan hệ giữa sự kiện, quy tắc đều về đúng như cũ. Nhưng trong **Góc nhìn → Quan hệ**, ma trận trống: “Chưa có sự kiện nào gắn với các đối tượng này.” Đối tượng vẫn còn đủ 8 trong **Đối tượng → Danh sách**, song **cả 18 liên kết đã bị gỡ**, vì file Excel không có chỗ ghi chúng và mỗi sự kiện nhập lại là một sự kiện “mới” chưa gắn gì.'));
add(...IMG('c11_matrix_before','Trước khi nhập Excel: ma trận Quan hệ đầy đủ 18 chấm','L'));
add(...IMG('c11_matrix_after_xlsx','Sau Xóa note thường và nhập lại: ma trận trống, 0 liên kết','L'));
add(P('**Khôi phục:** nhập lại file JSON bằng **Replace with valid rows** (11.3). Ma trận trở lại 18 chấm.'));
add(...IMG('c11_matrix_restored','Sau khi khôi phục JSON bằng Replace: đủ 18 chấm','L'));
add(TBL(['Việc kiểm','Kết quả đúng'],[['Sheet trong file xuất','Notes, Relations, RelationTypes, Fields, Rules, Holidays'],['Dòng E02 trong sheet Notes','Time Kind DURATION, End Date 29/12/2009'],['Sheet Relations','1 dòng: 4 → 5, Dẫn tới'],['Sau nhập Excel kiểu thay thế','Sự kiện 5, liên kết 0, đối tượng 8'],['Sau khôi phục JSON bằng Replace','Liên kết 18']],[4500,5400]));
add(sp());
add(NOTE('Excel hợp với việc: gửi bảng sự kiện cho đồng nghiệp, sửa hàng loạt ngày và tiêu đề rồi nhập lại. Nếu chỉ sửa ngày hay tiêu đề, hãy thử trước trên một bản sao dữ liệu (đã sao lưu JSON) rồi kiểm tra lại số sự kiện. Không dùng Excel làm bản sao lưu duy nhất của truyện.'));

add(H2('11.5 Workspace: chuyển sang máy khác'));
add(P('Workspace là **một file** gồm toàn bộ dữ liệu (như JSON) cộng cấu hình giao diện: theme, preset, hiệu năng, hiển thị và cấu hình nguồn Excel. Dùng khi bạn đổi máy và muốn mở app giống hệt như cũ.'));
add(...NL(['Bấm **Dữ liệu ▾ → Dữ liệu & sao lưu, Workspace…**.','Ở mục **Workspace (chuyển máy)** bấm **Export Workspace…**. Trình duyệt tải về file có tên dạng `T17-workspace-20261207_191406.json` (ngày giờ lúc xuất, khoảng 33 KB).','Trên máy mới, mở cùng hộp này và bấm **Import Workspace…**, chọn file vừa tải.']));
add(...IMG('c11_ws_export','Hộp Dữ liệu & sao lưu: Export Workspace… và Import Workspace…','L'));
add(P('File Workspace có phần `data` (đủ mười lăm nhóm dữ liệu như file JSON), phần `settings`, và dòng ghi chú của app: “Không chứa quyền truy cập file, handle hay dữ liệu xác thực của WebView. Đường dẫn Excel tuyệt đối có thể cần liên kết lại trên máy mới.”'));
add(NOTE('Bước nhập Workspace trên máy mới chưa được chạy thử trong tài liệu này. Sau khi nhập, hãy đối chiếu bằng bảng P1: 8 đối tượng, 5 sự kiện, 18 liên kết.','w'));

add(H2('11.6 Bản Windows portable'));
add(P('Ngoài file HTML, T17 Timeline có bản **Windows portable**, chạy không cần cài đặt. Theo ghi chú phát hành v3.15 của dự án:'));
add(...BL(['Bản dựng tự động trên GitHub Actions cho hai kiểu: **Portable.zip** (thư mục chạy được) và **SingleExe.zip** (một file .exe). Dung lượng cỡ vài MB (EXE khoảng 2,4 MB, Single EXE khoảng 3,9 MB).','Dữ liệu nằm trong thư mục `data\\` **cạnh file .exe**. Mỗi lần lưu, app giữ thêm bản `t17_data.json.prev`. Nếu cơ sở dữ liệu hỏng, app tự thử khôi phục từ bản `.prev` hoặc bản sao lưu.','Nếu không ghi được cạnh file .exe (ví dụ thư mục chỉ đọc), app hỏi bạn chọn nơi khác (AppData hoặc thư mục tự chọn).','Hộp **Dữ liệu & sao lưu** ở bản portable ghi **Chế độ** và đường dẫn nơi lưu thay cho dòng “LocalStorage của trình duyệt” như ở bản HTML.']));
add(P('**Chuyển truyện từ bản HTML sang bản portable** (khuyến nghị, chưa chạy thử trên .exe thật trong tài liệu này): ở bản HTML bấm **Sao lưu ra JSON**; mở bản portable, bấm **Khôi phục từ JSON…** và chọn **Replace with valid rows**; đối chiếu bằng bảng P1.'));
add(NOTE('Chưa kiểm trên cửa sổ WebView2 thật ở nhiều mức DPI, và file .exe chưa ký số, nên Windows có thể cảnh báo khi chạy lần đầu. Đây là ghi chú của dự án, không phải hướng dẫn thao tác.','w'));

add(H2('11.7 Thói quen sao lưu cho người viết truyện'));
add(TBL(['Lúc nào','Làm gì'],[['Sau mỗi chương hướng dẫn này','Sao lưu ra JSON: `odyssey_sau_chuong_N.json`.'],['Trước khi nhập Excel, Import, Merge','Sao lưu ra JSON.'],['Trước khi sửa hàng loạt','Sao lưu ra JSON, rồi mới sửa.'],['Khi đổi máy','Export Workspace, mang theo cả file JSON.'],['Cuối ngày làm việc lớn','Sao chép file JSON sang ổ khác hoặc thư mục đám mây của bạn.'],['Khi nghi ngờ dữ liệu sai','Không sửa thêm: khôi phục JSON gần nhất bằng Replace, rồi làm lại.']],[3800,6100]));
add(sp());
add(NOTE('**Hãy sao lưu lần cuối:** `odyssey_hoan_chinh.json`. Đây là bản truyện Odyssey hoàn chỉnh dựng bằng T17 Timeline, dùng làm dữ liệu mẫu khi bạn dạy người khác.','w'));
add(H3('Thẻ nhớ chương 11'));
add(...BL(['**JSON** là bản sao lưu đầy đủ; **Excel** chỉ có sự kiện, quan hệ, quy tắc, trường dữ liệu, ngày nghỉ; **Workspace** là JSON cộng cấu hình giao diện.','Khôi phục sau sự cố: **Khôi phục từ JSON… → Replace with valid rows**.','**Merge** gộp thêm, nhưng nhân đôi các hồi Tường thuật; kiểm tra lại sau khi dùng.','Nhập Excel kiểu thay thế **gỡ mọi liên kết** sự kiện – đối tượng; khôi phục bằng JSON.','Bản portable lưu dữ liệu trong `data\\` cạnh file .exe.']));
add(H3('Tự kiểm tra'));
add(...NL(['Bạn gửi file Excel xuất từ T17 cho đồng nghiệp. Anh ấy nhập vào máy mới. Anh ấy có thấy Odysseus, Penelope trong **Đối tượng** không? Vì sao?','Muốn khôi phục mà không muốn nhân đôi hồi Tường thuật, bạn chọn nút nào?','Trước khi thử nhập Excel kiểu thay thế, bạn nên làm gì?']));

add(H1('PHỤ LỤC TỔNG'));
add(H2('P1. Bảng trạng thái qua các chương'));
add(TBL(['Sau chương','Đối tượng','Sự kiện','Liên kết','Quan hệ đối tượng','Quan hệ sự kiện','Quy tắc (bật)','Hồi'],[['5','8','5','18','0','0','6 (4)','0'],['6','8','5','18','0','0','6 (4)','3'],['8','8','5','18','3','0','6 (4)','3'],['9','8','5','18','3','0','6 (4)','3'],['10','8','5','18','3','1','7 (5)','3'],['11','8','5','18','3','1','7 (5)','3']],[1200,1400,1000,1100,1500,1500,1400,900]));
add(sp());
add(P('Chương 0 – 4 xây dần tới trạng thái của chương 5; chi tiết xem phần 1 và 2.'));
add(H2('P2. Chương và tính năng đã học'));
add(TBL(['Chương','Chủ đề','Tính năng chính trong T17 Timeline'],[['0','Sổ trắng','Mở app, cấu trúc màn hình, tạo dữ liệu trống'],['1','Ba cái tên','Đối tượng, loại, thuộc tính, vai trò, màu'],['2','Troy thất thủ','Sự kiện kiểu Mốc, gắn đối tượng kèm vai trò, trường dữ liệu'],['3','Mười năm trên đảo','Sự kiện Khoảng thời gian, Số ngày, ngày kết thúc'],['4','Người ở lại','Sự kiện kéo dài, nhiều đối tượng, trường tùy biến hiện trên card'],['5','Cha con gặp lại','Mốc ngày, tìm kiếm, nhảy tới sự kiện'],['6','Kể lại câu chuyện','Tường thuật: hồi, thứ tự kể, theo đối tượng'],['7','Ai ở bên ai','Ma trận Quan hệ, lọc, Subway'],['8','Gia đình','Quan hệ đối tượng đối xứng và có chiều, Mindmap'],['9','Đổi ý giữa đường','Đổi tên, đổi ngày, đổi màu, thêm thuộc tính cho loại, sửa Số ngày'],['10','Luật của hành trình','Quan hệ giữa sự kiện, Quy tắc ngày, Vi phạm, làm nổi vi phạm'],['11','Mang truyện đi xa','JSON, Excel, Workspace, portable']],[1000,2600,6300]));
add(sp());
add(H2('P3. Giới hạn đã biết của bản hiện tại'));
add(TBL(['Giới hạn','Ảnh hưởng và cách xử lý'],[['Excel không mang đối tượng, liên kết, quan hệ đối tượng, tường thuật','Nhập Excel kiểu thay thế gỡ 18 liên kết; dùng JSON để sao lưu và khôi phục.'],['Merge khi khôi phục JSON nhân đôi các hồi Tường thuật','Dùng Replace; nếu đã Merge, xóa các hồi thừa bằng ✕.'],['Tên sự kiện do bạn gõ không tự đổi theo tên đối tượng','Sửa tiêu đề sự kiện bằng tay (chương 9).'],['Mindmap chưa có công tắc ẩn từng thuộc tính','Để trống giá trị, hoặc xóa thuộc tính khỏi loại (sao lưu trước).'],['Số ngày tính cả ngày đầu lẫn ngày cuối','2190 ngày từ 31/12/2002 kết thúc 28/12/2008, chênh một ngày so với bản truyện gốc.'],['Quy tắc chỉ kiểm cặp sự kiện đã được nối bằng quan hệ','Chưa nối thì quy tắc không có gì để kiểm (chương 10).'],['Ngày tạo mặc định 01/01/1990 không phải ngày thật','Quy tắc và khoảng cách bỏ qua note chưa có ngày thật.']],[4300,5600]));
add(sp());
add(H2('P4. Sự cố nhanh'));
add(TBL(['Hiện tượng','Cách xử lý'],[['Ma trận Quan hệ trống sau khi nhập Excel','Đúng thiết kế (Excel không có liên kết). Khôi phục JSON bằng Replace.'],['Có hai bộ hồi trùng tên trong Tường thuật','Đã dùng Merge. Bấm ✕ ở các hồi thừa hoặc khôi phục lại bằng Replace.'],['Hộp xem trước không nhắc tới đối tượng','Hộp chỉ đếm sự kiện, quan hệ, quy tắc; đối tượng vẫn được khôi phục.'],['Nhấp một dòng trong Danh sách mà sự kiện không mở','Phải nhấp đúp.'],['Quy tắc không báo vi phạm','Kiểm tra đã nối quan hệ giữa hai sự kiện và ô Quy tắc trên Timeline không ở chế độ ẩn.']],[3600,6300]));
add(sp());
add(P('Chúc mừng! Bạn đã dựng lại toàn bộ hành trình của Odysseus bằng chính các công cụ của T17 Timeline. Từ đây, bạn có thể thay Odysseus bằng chính hồ sơ của mình: cùng cách tạo đối tượng, cùng cách dựng sự kiện, cùng những quy tắc canh ngày.',{italics:true}));
