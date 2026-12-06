# Rà soát theo bộ nghiệm thu Odyssey (06/12/2026)

Nguồn: `T17_Odyssey_Huong_dan_va_kiem_thu.docx`. Chạy tự động bằng `tests/odyssey_test.py` (Chromium, bản HTML). Dữ liệu tạo qua API của app; một số thao tác bằng giao diện thật (khung soạn thảo tạo E02, bấm hình thoi, bấm ô ma trận, kéo nền Timeline, tải lại trang). Kết quả đọc lại từ DOM các View. Lịch Day count chưa có nên Day 0 quy đổi = 01/01/2000.

| Bản | Điểm trên phần đã kiểm | Độ phủ có trọng số | Điểm bảo thủ |
|---|---|---|---|
| Trước (PR #7) | 52.7 | 87.9 | 46.3 |
| v3.16 | 79.2 | 87.9 | 69.6 |

| Ca | Nhóm | Trước | v3.16 | Thực tế v3.16 |
|---|---|---|---|---|
| SETUP-2/3 | Entity & Custom Types | PASS | PASS | Tạo được 3 loại đối tượng có thuộc tính riêng; Event dùng Trường dữ liệu (Writing Status, Dramatic Tension, Scene Type). |
| SETUP-4 | Time Engine | PARTIAL | PARTIAL | Chưa có lịch Day count; dùng ngày dương lịch quy đổi (Day 0 = 01/01/2000). Entity không bị gán ngày. |
| S01 | Entity & Custom Types | FAIL | PASS | counts={"objects": 1, "events": 0, "allRows": 1, "timeline": 0, "narrative": 0}; views={"allRows": 1, "matrixRows": 0, "matrixCols": 0, "matrixOn": 0, "stations": 0, "lines": 0, "narrative": 0, "timeline": 0, "list": 0}; Odysseus không có ngày |
| S02 | Entity & Custom Types | FAIL | PASS | counts={"objects": 2, "allRows": 2, "timeline": 0}; views={"allRows": 2, "matrixRows": 0, "matrixCols": 0, "matrixOn": 0, "stations": 0, "lines": 0, "narrative": 0, "timeline": 0, "list": 0} |
| S03 | Entity & Custom Types | FAIL | PASS | counts={"objects": 3, "allRows": 3, "timeline": 0, "relations": 0}; views={"allRows": 3, "matrixRows": 0, "matrixCols": 0, "matrixOn": 0, "stations": 0, "lines": 0, "narrative": 0, "timeline": 0, "list": 0} |
| S04 | Time Engine | FAIL | PASS | counts={"objects": 4, "events": 1, "relations": 3, "timeline": 1, "matrixRows": 1, "matrixCols": 1, "matrixOn": 1, "stations": 1, "allRows": 4}; views={"allRows": 4, "matrixRows": 1, "matrixCols": 1, "matrixOn": 1, "stations": 1, "lines": 1, "narrative": 0, "t |
| S05 | Entity & Custom Types | PASS | PASS | counts={"objects": 5, "events": 1, "matrixRows": 2}; views={"allRows": 5, "matrixRows": 2, "matrixCols": 1, "matrixOn": 1, "stations": 1, "lines": 1, "narrative": 0, "timeline": 1, "list": 1} |
| S06 | Entity & Custom Types | PASS | PASS | counts={"objects": 6, "events": 1}; views={"allRows": 6, "matrixRows": 2, "matrixCols": 1, "matrixOn": 1, "stations": 1, "lines": 1, "narrative": 0, "timeline": 1, "list": 1} |
| S07 | Time Engine | PARTIAL | PARTIAL | counts={"objects": 7, "events": 2, "relations": 7, "matrixRows": 2, "matrixCols": 2, "matrixOn": 3, "timeline": 2}; views={"allRows": 7, "matrixRows": 2, "matrixCols": 2, "matrixOn": 3, "stations": 2, "lines": 2, "narrative": 0, "timeline": 2, "list": 2}; tạo  |
| S08 | Entity & Custom Types | PASS | PASS | counts={"objects": 8, "events": 2}; views={"allRows": 8, "matrixRows": 3, "matrixCols": 2, "matrixOn": 3, "stations": 2, "lines": 2, "narrative": 0, "timeline": 2, "list": 2} |
| S09 | Entity & Custom Types | PASS | PASS | counts={"objects": 9, "events": 2}; views={"allRows": 9, "matrixRows": 3, "matrixCols": 2, "matrixOn": 3, "stations": 2, "lines": 2, "narrative": 0, "timeline": 2, "list": 2} |
| S10 | Time Engine | PARTIAL | PASS | counts={"objects": 10, "events": 3, "relations": 10, "matrixRows": 3, "matrixCols": 3, "timeline": 3}; views={"allRows": 10, "matrixRows": 3, "matrixCols": 3, "matrixOn": 4, "stations": 3, "lines": 3, "narrative": 0, "timeline": 3, "list": 3}; E02 không dịch c |
| S11 | Entity & Custom Types | PASS | PASS | counts={"objects": 11, "events": 3, "matrixRows": 4}; views={"allRows": 11, "matrixRows": 4, "matrixCols": 3, "matrixOn": 4, "stations": 3, "lines": 3, "narrative": 0, "timeline": 3, "list": 3} |
| S12 | Time Engine | PASS | PASS | counts={"objects": 12, "events": 4, "relations": 14, "matrixRows": 4, "matrixCols": 4}; views={"allRows": 12, "matrixRows": 4, "matrixCols": 4, "matrixOn": 6, "stations": 4, "lines": 4, "narrative": 0, "timeline": 4, "list": 4} |
| S13 | Time Engine | PASS | PASS | counts={"objects": 13, "events": 5, "relations": 18, "charLinks": 8, "matrixRows": 4, "matrixCols": 5, "matrixOn": 8, "stations": 5, "timeline": 5}; views={"allRows": 13, "matrixRows": 4, "matrixCols": 5, "matrixOn": 8, "stations": 5, "lines": 4, "narrative":  |
| S14-15 | Relationship & đa View | — | PASS | thứ tự kể=['E02', 'E03', 'E01', 'E04', 'E05']; Event=5 (thêm trùng E05 bị bỏ qua); List theo ngày=['E01', 'E03', 'E02', 'E04', 'E05'] |
| FAM | Relationship & đa View | PASS | PASS | quan hệ=21, ô nhân vật=8, đối tượng=13; nhìn từ TE: ['Child of Odysseus', 'Child of Penelope'] |
| TC16-mật độ | UI / Density / Pan | PASS | PASS | 100 Event (10/ngày): Chuẩn cao 5153px, 13 node trong khung; Chỉ hình thoi cao 754px, 100 node trong khung |
| TC16-pan | UI / Density / Pan | PARTIAL | PASS | panX 50→-150, scrollTop 0→150, ngày giữ nguyên: True |
| TC16-kéo thanh | UI / Density / Pan | FAIL | FAIL | Chưa hỗ trợ kéo/giãn thanh thời lượng trên Timeline (sửa ngày qua khung soạn thảo hoặc Bảng). |
| TC16-Minimal/Classic | UI / Density / Pan | PARTIAL | PARTIAL | Có mật độ Chuẩn/Tự động/Chỉ hình thoi, kiểu node, tag trên node; chưa có bộ bật/tắt từng trường (avatar, địa điểm, Summary…) trên thẻ. |
| TC17-group/filter | UI / Density / Pan | FAIL | PARTIAL | làn theo Character={'OD': ['E01', 'E02', 'E04', 'E05'], 'PE': ['E03']}; lọc PE=['E03', 'E05']; lọc OD=['E01', 'E02', 'E04', 'E05']. Nhóm nhiều giá trị chưa có: sự kiện nằm ở làn đối tượng đầu tiên. |
| TC17-tab/split | UI / Density / Pan | NOT TESTED | NOT TESTED | App chưa có nhiều tab View / Split View (không bắt buộc theo tài liệu: 'nếu có'). |
| TC18 | Entity & Custom Types | FAIL | PASS | Bảng có tên mới=True; số đối tượng (không gồm Event)=8; cùng ID=True |
| TC19 | Time Engine | FAIL | PASS | ngày=2010-01-19; x 220200→220260; vị trí kể=4; liên kết=4 |
| TC20 | Relationship & đa View | PASS | PASS | ô ma trận=9; điểm Subway=9; quan hệ=19; Event=5 |
| TC21 | UI / Density / Pan | FAIL | PASS | màu lưu=#ff7700; tuyến Subway dùng màu mới=True |
| TC22 | Entity & Custom Types | PASS | PASS | Bảng có cột và giá trị: True |
| TC23 | Relationship & đa View | PARTIAL | PARTIAL | Mindmap tự dựng từ đối tượng gốc, chưa có canvas thêm/bỏ từng đối tượng; ẩn trường trên thẻ chưa có công tắc riêng. Không có thao tác nào xóa dữ liệu. |
| TC24 | Relationship & đa View | FAIL | PASS | sau đổi=['E01', 'E02', 'E03', 'E04', 'E05']; ngày E01=2000-01-01; số tham chiếu=5; khôi phục=['E02', 'E03', 'E01', 'E04', 'E05'] |
| TC25 | Time Engine | PARTIAL | PARTIAL | sửa End qua dữ liệu đúng (2002-12-31→2008-12-29), E03 không đổi; chưa có kéo thanh hoặc trường Duration để nhập số ngày. |
| TC26 | Lưu trữ & hồi quy | PASS | PASS | giống hệt sau tải lại=True; nhập 2 lần → note/đối tượng=[5, 8] (kỳ vọng [5, 8]) |
| TC27 | Dependency / Forecast | FAIL | FAIL | Chưa có Dependency Engine / lớp kế hoạch (Rule Engine hiện chỉ kiểm tra ràng buộc ngày, không dời lịch). |
| TC28 | Lưu trữ & hồi quy | PASS | PASS | schema8_test 36/36 (7→8→10), roundtrip_test 25/25 (schema 6), entity_test 48/48 (8→10) |
| TC31 | Lưu trữ & hồi quy | PARTIAL | PARTIAL | smoke 22/22 + roundtrip 25/25 (JSON). Import Excel thường với file thật: chưa chạy trong đợt này |
| TC33 | Lưu trữ & hồi quy | PARTIAL | PARTIAL | font_test 12/12; stage_test 73/73 (màu chỉ đổi hiển thị); Rule Engine: smoke |
| TC29 | Lưu trữ & hồi quy | NOT TESTED | NOT TESTED | Cần workbook nghiệp vụ và bản EXE trên Windows thật; chưa chạy trong đợt này. |
| TC30 | Lưu trữ & hồi quy | NOT TESTED | NOT TESTED | Cần workbook nghiệp vụ và bản EXE trên Windows thật; chưa chạy trong đợt này. |
| TC32 | Lưu trữ & hồi quy | NOT TESTED | NOT TESTED | Cần workbook nghiệp vụ và bản EXE trên Windows thật; chưa chạy trong đợt này. |
| TC34 | Lưu trữ & hồi quy | NOT TESTED | NOT TESTED | Cần workbook nghiệp vụ và bản EXE trên Windows thật; chưa chạy trong đợt này. |
| JS | - | PASS | PASS | 0 lỗi: [] |

Không dùng điểm số để khẳng định ngang Aeon. TC29–TC32, TC34 cần workbook nghiệp vụ và EXE trên Windows thật.
