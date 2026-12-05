# Công cụ Excel cho sheet PLHĐ

| Thư mục/file | Nội dung |
|---|---|
| `addin/` | **Add-in `.xlam`** (khuyến nghị): kích đúp `Cai_dat_T17_PLHD_Addin.cmd` để cài; có thanh nút, tự bật, log, chẩn đoán. Hướng dẫn đầy đủ: [`addin/HUONG_DAN_ADDIN_PLHD.md`](addin/HUONG_DAN_ADDIN_PLHD.md) |
| `addin/src/` | Mã nguồn VBA: `PLHD_View.bas`, `CPLHDViewEvents.cls` (gốc), `modPLHD_Addin.bas`, `modPLHD_Text.bas` (sinh tự động), `ThisWorkbook.code.txt` |

Macro **chỉ ẩn/hiện cột** sheet PLHĐ theo ô B2 (ALL, PLHD_GH, PLHD_GT, PLHD_ND, PLHD_TONGHOP, BB_LV, CV_AB, CV_BA). Không đọc/ghi HDCP, không xóa dòng, không tác động Word. Workbook nghiệp vụ vẫn là `.xlsx`; bản portable T17 Timeline cũng đọc được `.xlsm` (chỉ dữ liệu, không chạy macro).

T17 Timeline không phụ thuộc add-in này và chưa đọc sheet PLHĐ (xem `docs/KNOWN_LIMITATIONS.md`).
