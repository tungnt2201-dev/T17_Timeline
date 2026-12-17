"""PR-05a – PLHĐ preview (chỉ đọc). Cần workbook DRAFT_T17_EVENTS_PLHD.xlsx (dữ liệu thật, KHÔNG đưa vào kho).
Dùng: python3 -I tests/plhd_test.py <html> <workbook.xlsx> [thư_mục_ảnh] [số_lần_sync=20]"""
import sys, os, hashlib, http.server, threading, functools
from playwright.sync_api import sync_playwright
html = os.path.abspath(sys.argv[1]); xlsx = os.path.abspath(sys.argv[2]); shots = sys.argv[3] if len(sys.argv) > 3 else None
N = int(sys.argv[4]) if len(sys.argv) > 4 else 20
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T = "globalThis.__T17"; ok = bad = 0
def chk(n, c, i=""):
    global ok, bad
    print(("PASS " if c else "FAIL ") + n, "" if c else i); ok += bool(c); bad += not c
sha = lambda: hashlib.sha256(open(xlsx, "rb").read()).hexdigest()
h0 = sha()
with sync_playwright() as p:
    br = p.chromium.launch(args=["--no-sandbox"]); pg = br.new_context(viewport={"width": 1500, "height": 900}).new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept())
    pg.goto(url); ev = pg.evaluate
    for _ in range(100):
        try:
            if ev(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    def wait(js, t=40000):
        for _ in range(t // 200):
            if ev(js): return True
            pg.wait_for_timeout(200)
        return False
    def sync_file():
        pg.set_input_files("#xlFile", xlsx); wait(f"!{T}.ExcelSourceManager.busy && ({T}.ExcelSourceManager.pending || /Đã|Không đổi|Lỗi/.test({T}.ExcelSourceManager.status))")
        if ev(f"!!{T}.ExcelSourceManager.pending"): ev(f"{T}.ExcelSourceManager.apply()"); wait(f"!{T}.ExcelSourceManager.busy && !{T}.ExcelSourceManager.pending")
    sync_file()
    base = ev(f"{T}.Data.notes.filter(n=>n.excel).map(n=>n.id).sort().join('|')")
    chk("Excel Live đồng bộ ban đầu (có note Live)", len(base) > 0)
    chk("mặc định KHÔNG đọc PLHĐ (opt-in)", ev(f"{T}.ExcelSourceManager.last?.plhd?.enabled") is False and ev(f"{T}.ExcelSourceManager.last?.plhd?.entries?.length") == 0)
    # bật opt-in
    ev(f"()=>{{{T}.ExcelSourceManager.config.plhd=true;{T}.ExcelSourceManager.save();}}"); sync_file()
    st = ev(f"{T}.ExcelSourceManager.last?.plhd")
    chk("PLHĐ đọc được, không lỗi", st and st["present"] and not st["error"], st and st.get("error"))
    chk("đọc đúng 1 dòng REVIEW (dòng 6, gói 151812)", st and st["rows"] >= 1 and st["review"] >= 1 and any(e["row"] == 6 and e["key"] == "151812/XL-CĐT/KT2026|PLHD_GH|01" for e in st["entries"]), st and st["entries"][:1])
    e6 = next((e for e in st["entries"] if e["row"] == 6), {})
    chk("hạn đề xuất 30/07/2027, +180 ngày so với hạn gốc 31/01/2027", e6.get("newDl") == "30/07/2027" and e6.get("delta") == 180 and e6.get("base") == "31/01/2027", e6)
    chk("vượt hạn TTr 122 ngày (cảnh báo nội bộ, không kết luận vi phạm)", e6.get("over") == 122, e6.get("over"))
    chk("PLHĐ không tạo thêm note/node (Live không đổi)", ev(f"{T}.Data.notes.filter(n=>n.excel).map(n=>n.id).sort().join('|')") == base)
    ev(f"()=>{{{T}.ExcelSourceManager.render();}}"); pg.wait_for_timeout(200)
    chk("bảng xem trước PLHĐ hiện trong Excel Live", "PLHD_GH" in ev("document.querySelector('#xlPlhd')?.textContent||''"))
    if shots: ev("()=>document.getElementById('excelLiveOverlay').classList.add('open')"); pg.wait_for_timeout(200); shots and pg.screenshot(path=f"{shots}/plhd_panel.png"); ev("()=>document.getElementById('excelLiveOverlay').classList.remove('open')")
    # lớp review
    chk("lớp review tắt → không vẽ cờ đề xuất", ev("document.querySelectorAll('.rv-flag').length") == 0)
    ev(f"()=>{{{T}.ExcelSourceManager.config.plhdLayer=true;{T}.Timeline.rebuild();}}"); pg.wait_for_timeout(400)
    chk("lớp review bật → có cờ đề xuất 30/07/2027", ev("[...document.querySelectorAll('.rv-flag')].some(f=>f.textContent.includes('30/07/2027'))"))
    chk("trục Timeline kéo dài tới hạn đề xuất (cờ nằm trong world)", ev("(()=>{const f=[...document.querySelectorAll('.rv-flag')][0];return !!f&&parseFloat(f.style.left)<parseFloat(document.getElementById('world').style.width)})()"))
    if shots: ev(f"()=>{{{T}.Timeline.fitAll();}}"); pg.wait_for_timeout(500); pg.screenshot(path=f"{shots}/plhd_layer.png")
    chk("hạn hiệu lực không đổi: không có note nào bị đổi sang 30/07/2027", not ev(f"{T}.Data.notes.some(n=>(n.date_tag||'').includes('30/07/2027'))"))
    # đồng bộ lặp
    for i in range(N): sync_file()
    chk(f"{N} lần sync: không thêm node trùng", ev(f"{T}.Data.notes.filter(n=>n.excel).map(n=>n.id).sort().join('|')") == base)
    chk("hash workbook nguồn không đổi", sha() == h0)
    chk("không lỗi JS", not errs, errs[:2])
print(f"\n{ok} đạt, {bad} lỗi")
