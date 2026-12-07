# HDSD theo kịch bản Odyssey — dàn bài (07/12/2026)

Nhánh `hdsd-odyssey`. Mục tiêu: người dùng **đọc truyện và dựng lại truyện trong app**, qua đó nhớ cách dùng T17 Timeline. Mỗi chương là một đoạn truyện; mỗi đoạn truyện buộc người đọc làm một nhóm thao tác. Nguồn kịch bản: `T17_Odyssey_Huong_dan_va_kiem_thu.docx` (8 đối tượng + 5 sự kiện = 13 mục trong Bảng, 18 liên kết). Kịch bản giả định, không phải niên đại lịch sử.

## Nguyên tắc
- Truyện dẫn thao tác: mở chương bằng 3–5 câu truyện, rồi "Bây giờ hãy ghi lại điều đó vào app".
- Mỗi bước có: việc cần làm → ô/nút (in đậm đúng tên trên màn hình) → ảnh chụp thật → "Bạn sẽ thấy" (số đối tượng, sự kiện, quan hệ).
- Cuối chương có thẻ nhớ (5–7 dòng) và 2–3 câu hỏi tự kiểm tra.
- Số liệu kiểm bằng `source/tests/odyssey_test.py`; ảnh chụp bằng script riêng, không dùng ảnh giả.
- Bản app dùng: v3.16.4. Ngày quy đổi: Day 0 = 01/01/2000, thời lượng tính cả ngày cuối (app khác fixture 1 ngày: E02 = 2556 ngày thay vì 2555).

## Bảng sự kiện đã quy đổi ra ngày thật
| Mã | Sự kiện | Day | Ngày bắt đầu | Ngày kết thúc | Số ngày (T17) |
|---|---|---|---|---|---|
| E01 | The Fall of Troy | 0 | 01/01/2000 | — (mốc) | 1 |
| E02 | Odysseus on Ogygia | 1095→3650 | 31/12/2002 | 29/12/2009 | 2556 |
| E03 | Penelope waits in Ithaca | 0→3672 | 01/01/2000 | 20/01/2010 | 3673 |
| E04 | Father and Son Reunite | 3670 | 18/01/2010 | — (mốc) | 1 |
| E05 | Odysseus and Penelope Reunite | 3672 | 20/01/2010 | — (mốc) | 1 |

## Các chương (truyện → tính năng)
| # | Đoạn truyện | Người đọc làm | Tính năng được luyện |
|---|---|---|---|
| 0 | Trước khi ra khơi | Tạo dữ liệu riêng Odyssey-QA, sao lưu | Sao lưu/khôi phục, Dữ liệu ▾, database trống |
| 1 | Ba cái tên (Odysseus, Troy, Hành trình về nhà) | Tạo 3 đối tượng không ngày | Đối tượng, loại đối tượng, thuộc tính, màu, bảng chọn màu |
| 2 | Troy thất thủ | Mốc E01 + 3 quan hệ | Sự kiện Mốc, trường dữ liệu tùy chỉnh, quan hệ tới đối tượng |
| 3 | Mười năm trên đảo | Calypso, Ogygia, E02 | Kiểu Khoảng, ô Số ngày, kéo/giãn thanh, màu hình thoi |
| 4 | Người ở lại | Penelope, Ithaca, E03 chồng lấn E02 | Hai thanh song song, làn, Mật độ, Toàn bộ, zoom |
| 5 | Cha con gặp lại, vợ chồng đoàn tụ | Telemachus, E04, E05 | Mốc gần nhau, zoom/minimap, tìm kiếm, lọc theo đối tượng |
| 6 | Kể lại câu chuyện | Narrative: đổi thứ tự kể, chia hồi | Tường thuật độc lập với thời gian |
| 7 | Ai ở bên ai | Ma trận nhân vật, Subway | Góc nhìn Quan hệ, Subway, màu tuyến |
| 8 | Gia đình | Spouse of, Parent of / Child of | Kiểu quan hệ đối xứng/ngược, Mindmap |
| 9 | Đổi ý giữa đường | Đổi tên PE, đổi ngày E04, thêm TE vào E03, đổi màu OD | Sửa một chỗ — mọi góc nhìn đổi theo (TC18–TC26) |
| 10 | Luật của hành trình | Quy tắc ngày: E05 phải sau E04 | Quy tắc ngày, cảnh báo, Chỉ làm nổi node vi phạm |
| 11 | Mang truyện đi xa | Xuất/nhập JSON, Excel, bản Windows portable | Dữ liệu ▾, nhập lại không nhân đôi, Excel Live (giới thiệu) |
| P | Phụ lục | Bảng đối chiếu 8 đối tượng, 5 sự kiện, 18 liên kết, giới hạn, sự cố | Dependency chưa có, kéo thanh, nhiều tab chưa có |

Không đưa vào hướng dẫn chính: Dependency Engine (chưa có), Split View/nhiều tab (chưa có), Excel Live trên workbook thật (cần máy Windows).

## Khoảng trống cần xử lý trước khi viết chương liên quan
- Chương 5: chưa chắc có thao tác "lọc theo đối tượng" gọn → kiểm tra UI thật.
- Chương 9 (TC21/TC23): thiếu công tắc ẩn từng trường trên thẻ cho Mindmap → ghi rõ giới hạn.
- Chương 10: Odyssey không có quy tắc ngày sẵn → thiết kế một quy tắc dùng chính E04/E05.

## Kế hoạch giao hàng
Mỗi chương một file `.docx` (A4, Arial, cùng kiểu chương 1–2) + script chụp ảnh `docs/hdsd-odyssey/shots/chNN.py`. Thứ tự: 0–2 → 3–5 → 6–8 → 9–11 + phụ lục.
