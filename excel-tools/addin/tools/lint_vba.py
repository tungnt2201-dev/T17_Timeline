#!/usr/bin/env python3
"""Kiểm tra tĩnh nhanh mã VBA trong thư mục src (KHÔNG thay cho Debug > Compile trong Excel).

Bắt các lỗi hay gặp khi sửa tay: ký tự ngoài ASCII (hỏng khi import), thiếu Option Explicit, block không đóng,
dòng quá dài, quá 24 dấu nối dòng, tên thủ tục trùng, OnAction trỏ tới Sub không tồn tại, khóa PLHD_T không có trong bảng.
Dùng:  python3 tools/lint_vba.py
"""
import re, sys, glob, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src")
errors, warns = [], []
def err(f, n, m): errors.append(f"{os.path.basename(f)}:{n}: {m}")

def strip(line):
    out, q = "", False
    for ch in line:
        if ch == '"': q = not q; out += ch; continue
        if ch == "'" and not q: break
        out += ch if not q else " "
    return out.strip()

OPEN = [
 (re.compile(r"^(Public |Private |Friend )?(Static )?Sub\s+\w+", re.I), "Sub", re.compile(r"^End Sub$", re.I)),
 (re.compile(r"^(Public |Private |Friend )?(Static )?Function\s+\w+", re.I), "Function", re.compile(r"^End Function$", re.I)),
 (re.compile(r"^With\s+", re.I), "With", re.compile(r"^End With$", re.I)),
 (re.compile(r"^Select Case\s+", re.I), "Select", re.compile(r"^End Select$", re.I)),
]
procs_all, onactions, texts_used = {}, set(), set()
for f in sorted(glob.glob(os.path.join(root, "*"))):
    raw = open(f, "rb").read()
    try: text = raw.decode("ascii")
    except UnicodeDecodeError as e: err(f, 0, f"ký tự ngoài ASCII (vị trí byte {e.start})"); text = raw.decode("latin-1")
    lines = text.replace("\r\n", "\n").split("\n")
    if f.endswith((".bas", ".cls", ".txt")) and not any(l.strip() == "Option Explicit" for l in lines): err(f, 0, "thiếu Option Explicit")
    for m in re.finditer(r'PLHD_T\("([A-Z_]+)"\)|"((?:BAR|TIP)_[A-Z_]+)"', text): texts_used.add(m.group(1) or m.group(2)) if (m.group(1) or m.group(2)) != "KEY" else None
    stack, procs, cont, joined = [], set(), 0, ""
    for i, l in enumerate(lines, 1):
        if len(l) > 900: err(f, i, f"dòng dài {len(l)} ký tự")
        s = strip(l)
        if l.rstrip().endswith(" _"): cont += 1
        else: cont = 0
        if cont > 24: err(f, i, "quá 24 dấu nối dòng")
        joined = (joined[:-1] + " " + s) if joined.endswith("_") else s
        if s.endswith("_"): joined = s; continue
        s = joined; joined = ""
        if not s: continue
        # If khối: kết thúc bằng Then
        if re.match(r"^If\s+.*\bThen$", s, re.I): stack.append(("If", i)); continue
        if re.match(r"^ElseIf\s+.*\bThen$", s, re.I) or s.lower() == "else": continue
        if re.match(r"^End If$", s, re.I):
            if not stack or stack[-1][0] != "If": err(f, i, "End If không khớp")
            else: stack.pop()
            continue
        if re.match(r"^For(\s+Each)?\s+", s, re.I): stack.append(("For", i)); continue
        if re.match(r"^Next\b", s, re.I):
            if not stack or stack[-1][0] != "For": err(f, i, "Next không khớp")
            else: stack.pop()
            continue
        if re.match(r"^Do(\s|$)", s, re.I): stack.append(("Do", i)); continue
        if re.match(r"^Loop\b", s, re.I):
            if not stack or stack[-1][0] != "Do": err(f, i, "Loop không khớp")
            else: stack.pop()
            continue
        for rx, name, close in OPEN:
            if rx.match(s) and not re.match(r"^(Public |Private )?(Declare|Const)", s):
                m = re.search(r"(Sub|Function)\s+(\w+)", s, re.I)
                if m:
                    pn = m.group(2).lower()
                    if pn in procs: err(f, i, f"trùng tên thủ tục {m.group(2)}")
                    procs.add(pn); procs_all.setdefault(pn, os.path.basename(f))
                stack.append((name, i)); break
        else:
            for rx, name, close in OPEN:
                if close.match(s):
                    if not stack or stack[-1][0] != name: err(f, i, f"{s} không khớp (đỉnh stack: {stack[-1] if stack else None})")
                    else: stack.pop()
        m = re.match(r'^AddButton\s+cb,.*"(PLHD_\w+)"', s)
        if m: onactions.add(m.group(1).lower())
    for kind, n in stack: err(f, n, f"block {kind} không đóng")
for a in onactions:
    if a not in procs_all: errors.append(f"OnAction trỏ tới Sub không tồn tại: {a}")
# khóa văn bản
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__))))
import gen_text
for k in sorted(texts_used):
    if k not in gen_text.MSG: errors.append(f"khóa PLHD_T chưa có trong gen_text.MSG: {k}")
unused = sorted(set(gen_text.MSG) - texts_used)
if unused: warns.append("khóa chưa dùng: " + ", ".join(unused))
for w in warns: print("WARN", w)
for e in errors: print("ERR ", e)
print(f"{len(procs_all)} thủ tục, {len(texts_used)} khóa văn bản; {len(errors)} lỗi, {len(warns)} cảnh báo")
sys.exit(1 if errors else 0)
