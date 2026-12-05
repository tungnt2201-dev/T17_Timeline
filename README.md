# T17 Timeline v3.15 – Windows portable

Ứng dụng timeline hồ sơ (tờ trình, quyết định, hợp đồng…) với Relations, Rule Engine ngày, Theme Studio và
**Excel Live** (HDCP / T17_INPUT / T17_EVENTS), đóng gói thành ứng dụng Windows 11 x64 **portable** bằng
[Neutralinojs](https://neutralino.js.org) 6.11.0 + Microsoft Edge WebView2.

- Chạy bằng nhấn đúp `T17Timeline.exe`; không cần Node.js/Python, Internet, tài khoản hay quyền Administrator.
- Dữ liệu ở `data\` cạnh EXE – sao chép cả thư mục sang máy khác để dùng tiếp.
- Không quảng cáo, không telemetry; Excel chỉ được đọc, không ghi ngược, không chạy macro, không mở Excel/Word.
- Dung lượng nhỏ (EXE vài MB + giao diện ~1 MB).

## Tải bản build

- **Releases**: bản phát hành theo tag `v*`.
- **Actions → Build T17 Timeline Windows portable → run mới nhất → Artifacts → `T17Timeline_v3.15_Windows_x64`**:
  `T17Timeline_v3.15_Windows_x64_Portable.zip`, `T17Timeline_v3.15_Windows_x64_SingleExe.zip`, `SHA256SUMS.txt`.

## Add-in Excel cho sheet PLHĐ

Thư mục [`excel-tools/addin`](excel-tools/addin/HUONG_DAN_ADDIN_PLHD.md): kích đúp `Cai_dat_T17_PLHD_Addin.cmd` để cài add-in `.xlam`
(ẩn/hiện cột sheet PLHĐ theo ô B2). Chưa chạy thử trong Excel thật – xem mục 7 của hướng dẫn.

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [docs/USER_GUIDE_VI.md](docs/USER_GUIDE_VI.md) | Hướng dẫn sử dụng tiếng Việt |
| [docs/MIGRATION_HTML_TO_EXE.md](docs/MIGRATION_HTML_TO_EXE.md) | Chuyển dữ liệu từ bản HTML sang EXE |
| [docs/BUILD_GUIDE.md](docs/BUILD_GUIDE.md) | Build lại từ mã nguồn (GitHub Actions hoặc Windows) |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Thay đổi so với bản HTML v3.15 |
| [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) | Giới hạn, việc chưa kiểm thử |
| [docs/TEST_REPORT.md](docs/TEST_REPORT.md) | Báo cáo kiểm thử |
| [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt) | Giấy phép bên thứ ba (Neutralinojs MIT, SheetJS CE Apache-2.0) |

## Cấu trúc repo

```text
source/      mã nguồn + dự án Neutralino + script build/kiểm thử (xem docs/BUILD_GUIDE.md)
templates/   T17_Import_Template.xlsx, T17_EVENTS_Template.xlsx (mẫu trống, không chứa dữ liệu nghiệp vụ)
docs/        tài liệu
.github/     workflow build Windows x64 + kiểm thử + phát hành
```

Workbook nghiệp vụ, dữ liệu nhà thầu/hợp đồng và database cá nhân **không** được đưa vào repo hay gói phát hành.
