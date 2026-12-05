# Công cụ Excel cho sheet PLHĐ (tùy chọn)

`PLHD_View.bas` + `CPLHDViewEvents.cls`: macro **chỉ ẩn/hiện cột** sheet PLHĐ theo chế độ ở ô B2
(ALL, PLHD_GH, PLHD_GT, PLHD_ND, PLHD_TONGHOP, BB_LV, CV_AB, CV_BA). Không đọc/ghi HDCP, không xóa dòng,
không tác động Word. Import cả hai file vào PERSONAL.XLSB (hoặc workbook tiện ích .xlsm) để workbook nghiệp vụ vẫn
là `.xlsx`; bản portable v3.15 cũng đọc được `.xlsm` (chỉ dữ liệu, không chạy macro).

T17 Timeline không phụ thuộc các macro này và chưa đọc sheet PLHĐ (xem docs/KNOWN_LIMITATIONS.md).
