"""JSON Merge: nhập lại cùng file không nhân đôi hồi Tường thuật; gộp đúng khi file khác. Dùng: python3 -I tests/merge_test.py <html>"""
import sys, os, json, http.server, threading, functools
from playwright.sync_api import sync_playwright
html = os.path.abspath(sys.argv[1])
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T = "globalThis.__T17"; ok = bad = 0
def chk(n, c, i=""):
    global ok, bad
    print(("PASS " if c else "FAIL ") + n, "" if c else i); ok += bool(c); bad += not c
N = lambda i, t, d: dict(id=i, title=t, content="", tags=["x"], group="g", date_tag=d, links=[], entityLinks=[])
A = dict(schemaVersion=10, notes=[N("a", "A", "01/01/2026"), N("b", "B", "02/01/2026"), N("c", "C", "03/01/2026")],
         relations=[dict(id="r1", fromId="a", toId="b", type="Liên quan")], entities=[dict(id="e1", typeId="et_group", name="Don vi")],
         narrative=dict(sections=[dict(id="s1", name="Mở đầu", items=["b", "a"]), dict(id="s2", name="Kết", items=["c"])]))
with sync_playwright() as p:
    br = p.chromium.launch(args=["--no-sandbox"]); pg = br.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept())
    pg.goto(url); ev = pg.evaluate
    for _ in range(100):
        try:
            if ev(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    def imp(o, mode):
        pg.set_input_files("#fileJson", files=[dict(name="x.json", mimeType="application/json", buffer=json.dumps(o).encode())])
        pg.wait_for_selector("#importOverlay.open, #importPreviewOverlay.open, .modal-overlay.open", timeout=5000); pg.wait_for_timeout(150)
        ev(f"m=>{T}.App.applyImport(m)", mode); pg.wait_for_timeout(300)
    nar = lambda: ev(f"{T}.Data.narrative.sections.map(s=>[s.name,s.items.join('')])")
    cnt = lambda: ev(f"[{T}.Data.notes.length,{T}.Data.relations.length,{T}.Data.entities.length]")
    imp(A, "replace"); chk("nhập lần đầu", nar() == [["Mở đầu", "ba"], ["Kết", "c"]], nar())
    c0 = cnt()
    for _ in range(3): imp(A, "merge")
    chk("Merge lại cùng file 3 lần: vẫn 2 hồi, đúng thứ tự", nar() == [["Mở đầu", "ba"], ["Kết", "c"]], nar())
    chk("Merge lại: note / quan hệ / đối tượng không tăng", cnt() == c0, cnt())
    # file khác: cùng hồi (id), thêm sự kiện d giữa b và a; người dùng đã chuyển c lên hồi 1
    ev(f"()=>{T}.Narrative.place('c','s1',null)")
    B = json.loads(json.dumps(A)); B["notes"].append(N("d", "D", "04/01/2026")); B["narrative"]["sections"][0]["items"] = ["b", "d", "a"]
    imp(B, "merge"); chk("sự kiện mới chèn đúng chỗ; chỗ kể đang có được giữ", nar() == [["Mở đầu", "bdac"], ["Kết", ""]], nar())
    C = dict(schemaVersion=10, notes=[N("e", "E", "05/01/2026"), N("f", "F", "06/01/2026")], narrative=dict(sections=[dict(id="z9", name="KẾT", items=["e"]), dict(id="z8", name="Ngoại truyện", items=["f"])]))
    imp(C, "merge"); chk("khác id nhưng cùng tên → gộp; hồi lạ → thêm", nar() == [["Mở đầu", "bdac"], ["Kết", "e"], ["Ngoại truyện", "f"]], nar())
    # dữ liệu đã hỏng từ bản cũ được tự chữa khi đọc
    D = json.loads(json.dumps(A)); D["narrative"]["sections"] += [dict(id="s1", name="Mở đầu", items=[]), dict(id="s2", name="Kết", items=[])]
    imp(D, "replace"); chk("dữ liệu bị nhân đôi từ bản cũ được gộp lại", nar() == [["Mở đầu", "ba"], ["Kết", "c"]], nar())
    pg.reload(); pg.wait_for_timeout(1500); chk("bền vững sau tải lại", nar() == [["Mở đầu", "ba"], ["Kết", "c"]], nar())
    chk("không lỗi JS", not errs, errs[:2])
print(f"{ok}/{ok+bad}"); sys.exit(1 if bad else 0)
