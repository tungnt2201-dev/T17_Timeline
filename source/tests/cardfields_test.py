"""v3.17 – bật/tắt từng trường trên thẻ.  python3 -I tests/cardfields_test.py <html> [thư_mục_ảnh]"""
import sys, os, http.server, threading, functools
from playwright.sync_api import sync_playwright
html=os.path.abspath(sys.argv[1]); shots=sys.argv[2] if len(sys.argv)>2 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T="globalThis.__T17"; ok=bad=0
def chk(n,c,i=""):
    global ok,bad; print(("PASS " if c else "FAIL ")+n,"" if c else i); ok+=bool(c); bad+=not c
def boot(pg):
    pg.goto(url)
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    pg.wait_for_timeout(300)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1500,"height":820})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    boot(pg)
    pg.evaluate("""()=>{const T=globalThis.__T17;for(let i=0;i<4;i++)T.Data.upsert({id:'c'+i,title:'Tờ trình số '+i,content:'Nội dung chi tiết số '+i,group:'Làn A',date_tag:'1'+i+'/10/2026',tags:['TV','TTKHTh'],links:[]});T.Timeline.pxDay=60;T.App.refresh();T.Timeline.rebuild();}""")
    pg.wait_for_timeout(300)
    q=lambda s: pg.evaluate(f"document.querySelectorAll('#world {s}').length")
    meta=lambda: pg.evaluate("(document.querySelector('#world .note-meta')||{textContent:''}).textContent")
    chk("mặc định có meta + nội dung",q('.note-meta')>0 and q('.note-snippet')>0,(q('.note-meta'),q('.note-snippet')))
    m0=meta(); chk("meta có ngày và làn","/10/2026" in m0 and "Làn A" in m0,m0)
    pg.click("#btnDisplayMenu")
    pg.uncheck('[data-cf="date"]'); pg.wait_for_timeout(150)
    m=meta(); chk("tắt Ngày → meta không còn ngày",("/10/2026" not in m) and "Làn A" in m and not m.startswith(" ·"),m)
    pg.uncheck('[data-cf="group"]'); pg.wait_for_timeout(150)
    chk("tắt Ngày+Làn → không còn gì thừa dấu ·",not meta().strip().startswith("·"),meta())
    pg.uncheck('[data-cf="content"]'); pg.wait_for_timeout(150)
    chk("tắt Nội dung → không còn đoạn trích",q('.note-snippet')==0,q('.note-snippet'))
    tg=q('.note-tag-row')+q('.note-tag-mini'); pg.uncheck('[data-cf="tags"]'); pg.wait_for_timeout(150)
    chk("tắt Tags → không còn hàng tag",q('.note-tag-row')==0,(tg,q('.note-tag-row')))
    pg.click("#cfTitleOnly"); pg.wait_for_timeout(150)
    chk("Chỉ tiêu đề: không meta/đoạn trích/tag",q('.note-meta')==0 and q('.note-snippet')==0 and q('.note-tag-row')==0)
    chk("tiêu đề vẫn còn",q('.note-title')>=4,q('.note-title'))
    if shots: pg.screenshot(path=os.path.join(shots,"cardfields_titleonly.png"))
    boot(pg); pg.evaluate("""()=>{const T=globalThis.__T17;T.Data.upsert({id:'c9',title:'Một',content:'x',group:'G',date_tag:'11/10/2026',tags:[],links:[]});T.Timeline.pxDay=60;T.App.refresh();T.Timeline.rebuild();}"""); pg.wait_for_timeout(300)
    chk("nhớ lựa chọn sau khi tải lại",pg.evaluate(f"{T}.Timeline.cardFields.content===false&&{T}.Timeline.cardFields.date===false"))
    pg.click("#btnDisplayMenu"); pg.click("#cfAll"); pg.wait_for_timeout(150)
    chk("Đủ: hiện lại meta + nội dung",q('.note-meta')>0 and q('.note-snippet')>0)
    chk("không lỗi JS",not errs,errs)
    b.close()
print(f"{ok} PASS / {bad} FAIL"); sys.exit(1 if bad else 0)
