"""Khung gợi ý gốc (title) không được hiện trên thẻ node; khung tối #hoverTip vẫn hiện.  Dùng: python3 -I tests/hovertip_test.py <html>"""
import sys, os, http.server, threading, functools
from playwright.sync_api import sync_playwright
html=os.path.abspath(sys.argv[1])
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T="globalThis.__T17"; ok=bad=0
def chk(n,c,i=""):
    global ok,bad; print(("PASS " if c else "FAIL ")+n,"" if c else i); ok+=bool(c); bad+=not c
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1400,"height":800}); pg.goto(url)
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    pg.evaluate(f"()=>{{{T}.Data.upsert({{title:'Tờ trình thử',content:'Nội dung',date_tag:'10/10/2026',tags:['TV']}});{T}.App.refresh();{T}.Timeline.fitAll();}}"); pg.wait_for_timeout(400)
    chk("thẻ ban đầu có title", pg.evaluate("document.querySelector('.note-card')?.hasAttribute('title')"))
    pg.hover('.note-card'); pg.wait_for_timeout(900)
    chk("rê chuột: title gốc bị bỏ", not pg.evaluate("document.querySelector('.note-card').hasAttribute('title')"))
    chk("khung tối hoverTip vẫn hiện", pg.evaluate("document.querySelector('#hoverTip').classList.contains('open')"))
    b.close()
print(f"{ok} pass / {bad} fail"); sys.exit(1 if bad else 0)
