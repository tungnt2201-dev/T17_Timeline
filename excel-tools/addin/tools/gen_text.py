#!/usr/bin/env python3
"""Sinh src/modPLHD_Text.bas từ bảng thông điệp tiếng Việt có dấu.

Vì sao cần: VBE nhập file .bas theo code page ANSI của máy nên chữ Việt có dấu trong mã nguồn dễ hỏng.
Giải pháp: mọi ký tự ngoài ASCII được đổi thành ChrW(mã Unicode) -> file .bas chỉ có ASCII, hiển thị đúng ở mọi máy.
Sửa lời thông báo: sửa bảng MSG bên dưới rồi chạy:  python3 tools/gen_text.py
"""
import os, sys, unicodedata

MSG = {
 "NOT_PLHD": "Hãy mở sheet PLHĐ của workbook đích trước khi chạy lệnh này.\nNếu đã mở đúng sheet mà vẫn báo lỗi: chạy lệnh Chẩn đoán để xem ô nào không khớp cấu trúc.",
 "BAD_MODE": "Ô B2 chưa có chế độ hợp lệ hoặc chế độ chưa có trong bảng cấu hình PLHD_CFG.\nChọn ALL hoặc một trong: ",
 "STATUS_BAD_MODE": "PLHĐ: ô B2 chưa có chế độ hợp lệ (ALL, PLHD_GH, PLHD_GT, ...). Cột được giữ nguyên.",
 "COL_FAIL": "Không đổi được cột hiển thị; các cột đã được hiện lại để tránh mất dữ liệu.\nChi tiết: ",
 "ALL_FAIL": "Không đặt được chế độ ALL: ",
 "TOGGLE_FAIL": "Không ẩn/hiện được cột J:R: ",
 "AUTO_ON": "Đã bật tự động áp dụng chế độ xem khi đổi ô B2 trên sheet PLHĐ (trong phiên Excel này).",
 "AUTO_ON_SAVED": "Đã BẬT tự động. Add-in nhớ lựa chọn này cho các lần mở Excel sau.",
 "AUTO_OFF_SAVED": "Đã TẮT tự động. Sau khi đổi ô B2, hãy bấm nút Áp dụng chế độ xem.",
 "INSTALL_ASK": "Add-in T17 PLHĐ View đang chạy từ file cài đặt.\nCài vào thư mục Add-ins của Excel để tự tải mỗi lần mở Excel?\n\nYes: cài (file này sẽ tự đóng).  No: chỉ dùng trong phiên này.",
 "INSTALL_OK": "Đã cài xong. Add-in đã được bật; nhóm nút nằm ở thẻ Add-ins (Custom Toolbars > T17 PLHĐ).",
 "INSTALL_FAIL": "Không cài được add-in.\nBản cũ có thể đang chạy hoặc không có quyền ghi thư mục Add-ins.\nChi tiết: ",
 "UNINSTALL_ASK": "Gỡ add-in T17 PLHĐ View khỏi Excel?",
 "UNINSTALL_OK": "Đã gỡ kích hoạt add-in. Có thể xóa file sau khi đóng Excel:\n",
 "ABOUT": "T17 PLHĐ View: ẩn/hiện cột cho sheet PLHĐ theo ô B2.\nPhiên bản: ",
 "DIAG_DONE": "Đã tạo báo cáo chẩn đoán và mở bằng Notepad.\nFile: ",
 "BAR_TITLE": "T17 PLHĐ",
 "BAR_APPLY": "Áp dụng chế độ xem",
 "BAR_ALL": "Hiện tất cả cột",
 "BAR_CTX": "Ẩn/hiện J:R",
 "BAR_AUTO_ON": "Tự động: BẬT",
 "BAR_AUTO_OFF": "Tự động: TẮT",
 "BAR_DIAG": "Chẩn đoán",
 "BAR_ABOUT": "Giới thiệu",
 "BAR_UNINST": "Gỡ cài đặt",
 "TIP_APPLY": "Đọc ô B2 của sheet PLHĐ rồi ẩn/hiện cột tương ứng",
 "TIP_ALL": "Đặt B2 = ALL và hiện tất cả cột",
 "TIP_CTX": "Ẩn/hiện nhóm cột J:R (tra cứu hợp đồng)",
 "TIP_AUTO": "Bật/tắt tự động áp dụng khi đổi ô B2",
 "TIP_DIAG": "Tạo báo cáo kiểm tra môi trường và cấu trúc sheet",
 "TIP_ABOUT": "Thông tin phiên bản và đường dẫn file",
 "TIP_UNINST": "Gỡ kích hoạt add-in",
 "CFG_TITLE": "PLHD_CFG | Cấu hình ẩn/hiện cột theo chế độ ở ô B2 của sheet PLHĐ",
 "CFG_NOTE": "Mỗi dòng = 1 cột của sheet PLHĐ. Cột PERMANENT = luôn hiện ở mọi chế độ. Cột chế độ (PLHD_GH, ...) đánh x = hiện khi B2 = chế độ đó. ALL = hiện hết. Sửa xong sheet PLHĐ tự cập nhật.",
 "CFG_H_COL": "Cột",
 "CFG_H_TITLE": "Tiêu đề (dòng 5 của PLHĐ)",
 "CFG_H_GROUP": "Nhóm (dòng 4 của PLHĐ)",
 "CFG_ALWAYS": "luôn hiện",
 "CFG_BUILT": "Đã tạo bảng cấu hình cột (sheet PLHD_CFG) từ tiêu đề thật của sheet PLHĐ.\nBạn sửa trực tiếp ở sheet này hoặc bằng form Cấu hình cột.",
 "CFG_FAIL": "Không tạo/cập nhật được bảng cấu hình PLHD_CFG (workbook có thể đang khóa cấu trúc hoặc sheet bị Protect).\nXem log để biết chi tiết.",
 "CFG_NOFORM": "Chưa tạo UserForm frmPLHD_Cot nên mở bảng PLHD_CFG để bạn sửa trực tiếp.\nMuốn có form: làm theo HUONG_DAN_USERFORM_COT.md.",
 "CFG_REBUILD_ASK": "Đặt lại bảng PLHD_CFG về mặc định? Mọi chỉnh sửa của bạn trong bảng sẽ mất.",
 "CFG_SYNC_DONE": "Đã đồng bộ bảng PLHD_CFG theo các cột hiện tại của sheet PLHĐ (giữ dấu x cũ theo tiêu đề; cột mới được đặt PERMANENT).",
 "CFG_MISSING": "PLHĐ: một số dòng trong PLHD_CFG không còn khớp cột nào. Hãy chạy lệnh Đồng bộ cấu hình.",
 "CFG_ADD_PROMPT": "Tên chế độ mới (không dấu, không dấu cách, ví dụ PLHD_PS):",
 "CFG_ADD_EXISTS": "Tên không hợp lệ hoặc đã tồn tại.",
 "CFG_SAVED": "Đã lưu cấu hình và áp dụng cho sheet PLHĐ.",
 "CFG_ASK_SAVE": "Có thay đổi chưa lưu.\nYes: lưu rồi tiếp tục.  No: bỏ thay đổi.  Cancel: ở lại.",
 "CFG_NEED_TARGET": "Hãy mở form bằng nút Cấu hình cột trên thanh T17 PLHĐ (khi đang ở sheet PLHĐ).",
 "BAR_COLS": "Cấu hình cột",
 "TIP_COLS": "Chọn cột luôn hiện / cột hiện theo từng chế độ ở ô B2",
 "BAR_CFGSYNC": "Đồng bộ cấu hình",
 "TIP_CFGSYNC": "Cập nhật PLHD_CFG sau khi chèn/xóa/đổi chỗ cột của sheet PLHĐ",
}

def vb_literal(text: str) -> str:
    """Chuỗi Python -> biểu thức VBA ASCII (ChrW cho ký tự ngoài ASCII, vbCrLf cho xuống dòng)."""
    text = unicodedata.normalize("NFC", text)
    parts, buf = [], ""
    def flush():
        nonlocal buf
        if buf: parts.append('"' + buf.replace('"', '""') + '"'); buf = ""
    for ch in text:
        if ch == "\n": flush(); parts.append("vbCrLf")
        elif ord(ch) < 128 and ch.isprintable(): buf += ch
        else: flush(); parts.append(f"ChrW({ord(ch)})")
    flush()
    return " & ".join(parts) if parts else '""'

def chunked(expr_parts, size=40):
    return [expr_parts[i:i+size] for i in range(0, len(expr_parts), size)]

def main():
    out = []
    out.append('Attribute VB_Name = "modPLHD_Text"')
    out.append("Option Explicit")
    out.append("'==============================================================================")
    out.append("' MODULE : modPLHD_Text   (FILE SINH TU DONG - dung sua tay)")
    out.append("' Nguon  : tools/gen_text.py (bang MSG, tieng Viet co dau). Sua loi thong bao -> sua MSG")
    out.append("'          roi chay lai: python3 tools/gen_text.py")
    out.append("' Ly do  : VBE import file theo code page ANSI nen chu Viet co dau trong .bas de hong.")
    out.append("'          O day moi ky tu ngoai ASCII duoc viet bang ChrW(ma Unicode).")
    out.append("' Dung   : PLHD_T(\"KEY\") tra ve chuoi; KEY la ma thong bao. Khong co KEY -> tra ve \"[KEY]\"")
    out.append("'          (de nhan ra loi go sai ma ngay tren man hinh).")
    out.append("'==============================================================================")
    out.append("")
    out.append("Public Function PLHD_T(ByVal key As String) As String")
    out.append("    Dim s As String")
    out.append("    Select Case key")
    for k, v in MSG.items():
        expr = vb_literal(v).split(" & ")
        out.append(f'        Case "{k}"')
        for i, grp in enumerate(chunked(expr)):
            line = " & ".join(grp)
            out.append(f"            s = {line}" if i == 0 else f"            s = s & {line}")
            assert len(out[-1]) < 900, k
        out.append("            PLHD_T = s")
    out.append("        Case Else")
    out.append('            PLHD_T = "[" & key & "]"')
    out.append("    End Select")
    out.append("End Function")
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "modPLHD_Text.bas")
    with open(path, "w", encoding="ascii", newline="\r\n") as f:
        f.write("\n".join(out) + "\n")
    print("OK", os.path.normpath(path), len(MSG), "messages")

if __name__ == "__main__":
    main()
