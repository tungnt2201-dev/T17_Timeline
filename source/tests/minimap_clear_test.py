"""Minimap phải được xóa khi database trống / xóa hết dữ liệu.  Dùng: python3 -I tests/minimap_clear_test.py <html>"""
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
PIX="()=>{const c=document.querySelector('#minimapCanvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n;}"
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1400,"height":800}); pg.goto(url)
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    pg.evaluate(f"()=>{{for(let i=0;i<40;i++)T=0;}}") if False else None
    pg.evaluate(f"()=>{{for(let i=0;i<40;i++){{const d=new Date(2026,9,1+i);{T}.Data.upsert({{title:'N'+i,content:'x',date_tag:d.toLocaleDateString('en-GB'),tags:['TV']}});}}{T}.App.refresh();{T}.Timeline.fitAll();}}"); pg.wait_for_timeout(500)
    chk("có dữ liệu thì minimap có điểm vẽ", pg.evaluate(PIX)>0, pg.evaluate(PIX))
    pg.evaluate(f"()=>{{{T}.Data.replace([],[]);{T}.App.refresh();}}"); pg.wait_for_timeout(600)
    chk("xóa hết dữ liệu: minimap sạch", pg.evaluate(PIX)==0, pg.evaluate(PIX))
    pg.evaluate(f"()=>{{{T}.Data.upsert({{title:'Mới',content:'x',date_tag:'01/01/2027',tags:[]}});{T}.App.refresh();{T}.Timeline.fitAll();}}"); pg.wait_for_timeout(500)
    chk("thêm lại dữ liệu: minimap vẽ lại", pg.evaluate(PIX)>0)
    b.close()
print(f"{ok} pass / {bad} fail"); sys.exit(1 if bad else 0)
