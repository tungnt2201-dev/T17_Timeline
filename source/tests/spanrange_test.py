"""Khoảng thời gian dài: trục, chiều rộng world và Fit all phải bao trọn ngày kết thúc.  Dùng: python3 -I tests/spanrange_test.py <html>"""
import sys, os, http.server, threading, functools
from playwright.sync_api import sync_playwright
html=os.path.abspath(sys.argv[1])
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
T="globalThis.__T17"; ok=bad=0
def chk(n,c,i=""):
    global ok,bad; print(("PASS " if c else "FAIL ")+n,"" if c else i); ok+=bool(c); bad+=not c
JS="""()=>{const T=__T17.Timeline;const D=__T17.Data;D.replace([],[]);
 const mk=(t,s,e)=>{const n=D.newNote?D.newNote():null;return n;};return !!T;}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox'])
    for tz in ['Asia/Ho_Chi_Minh','America/New_York','Europe/Berlin']:
        ctx=b.new_context(viewport={"width":1440,"height":860},timezone_id=tz); pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}")
        for _ in range(300):
            try:
                if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
            except Exception: pass
            pg.wait_for_timeout(100)
        pg.evaluate("()=>__T17.Data.replace([],[])"); pg.evaluate(open(os.path.join(os.path.dirname(__file__),'..','tests','_odyssey_helpers.js'),encoding='utf-8').read())
        pg.evaluate("""()=>{const O=__O;O.ev('E01','The Fall of Troy',0,null,{},[]);O.ev('E02','Odysseus on Ogygia',1095,3650,{},[]);O.ev('E03','Penelope waits in Ithaca',0,3672,{},[]);__T17.App.refresh();__T17.Timeline.fitAll();}""")
        pg.wait_for_timeout(300)
        r=pg.evaluate("""()=>{const T=__T17.Timeline,L=T.layout.filter(i=>i.w>2);const right=Math.max(...L.map(i=>i.x+i.w));
          return {right,screen:right+T.panX,vp:T.vp.clientWidth,world:parseFloat(T.world.style.width),maxMs:+T.maxDate,penEnd:+new Date(2010,0,20)};}""")
        chk(f"[{tz}] Fit all: thanh dài nhất kết thúc trong khung nhìn", r['screen']<=r['vp'], r)
        chk(f"[{tz}] world đủ rộng cho thanh", r['world']>=r['right'], r)
        chk(f"[{tz}] trục kéo tới tháng chứa ngày kết thúc 20/01/2010", r['maxMs']>r['penEnd'], r)
        chk(f"[{tz}] không lỗi JS", not errs, errs[:2]); ctx.close()
    b.close()
print(f"{ok} pass / {bad} fail"); sys.exit(1 if bad else 0)
