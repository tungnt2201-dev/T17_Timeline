"""v3.17 – ô Số ngày + kéo/giãn thanh thời lượng.  python3 -I tests/duration_test.py <html> [thư_mục_ảnh]"""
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
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1500,"height":820})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(url)
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    pg.evaluate("""()=>{const T=globalThis.__T17;T.Data.upsert({id:'dur1',title:'Gói thầu A',content:'',date_tag:'10/10/2026',tags:[],links:[],time:{kind:'DURATION',start:'2026-10-10',end:'2026-10-24'}});T.Data.upsert({id:'pt1',title:'Mốc',content:'',date_tag:'01/10/2026',tags:[],links:[]});T.Timeline.pxDay=16;T.App.refresh();T.Timeline.rebuild();T.Timeline.fitAll&&0;}""")
    pg.wait_for_timeout(300)
    tm=lambda: pg.evaluate("(()=>{const n=globalThis.__T17.Data.notes.find(x=>x.id==='dur1');return [n.time.start,n.time.end]})()")
    bar=pg.locator('.time-bar[data-id="dur1"]'); chk("có thanh thời lượng",bar.count()==1)
    chk("có tay nắm hai đầu",pg.locator('.time-bar[data-id="dur1"] .tb-h').count()==2)
    bb=bar.bounding_box(); y=bb["y"]+bb["height"]/2; px=16
    # kéo thân +5 ngày
    pg.mouse.move(bb["x"]+bb["width"]/2,y); pg.mouse.down(); pg.mouse.move(bb["x"]+bb["width"]/2+5*px+3,y,steps=5); pg.mouse.up(); pg.wait_for_timeout(300)
    chk("kéo thân dịch cả khoảng +5 ngày",tm()==['2026-10-15','2026-10-29'],tm())
    bb=pg.locator('.time-bar[data-id="dur1"]').bounding_box(); y=bb["y"]+bb["height"]/2
    # giãn đầu phải +3
    pg.mouse.move(bb["x"]+bb["width"]-1,y); pg.mouse.down(); pg.mouse.move(bb["x"]+bb["width"]-1+3*px,y,steps=5); pg.mouse.up(); pg.wait_for_timeout(300)
    chk("giãn đầu phải +3 ngày",tm()==['2026-10-15','2026-11-01'],tm())
    bb=pg.locator('.time-bar[data-id="dur1"]').bounding_box(); y=bb["y"]+bb["height"]/2
    # co đầu trái +2
    pg.mouse.move(bb["x"]+1,y); pg.mouse.down(); pg.mouse.move(bb["x"]+1+2*px,y,steps=5); pg.mouse.up(); pg.wait_for_timeout(300)
    chk("co đầu trái +2 ngày",tm()==['2026-10-17','2026-11-01'],tm())
    # không kéo quá đầu kia
    bb=pg.locator('.time-bar[data-id="dur1"]').bounding_box(); y=bb["y"]+bb["height"]/2
    pg.mouse.move(bb["x"]+bb["width"]-1,y); pg.mouse.down(); pg.mouse.move(bb["x"]-200,y,steps=5); pg.mouse.up(); pg.wait_for_timeout(300)
    chk("đầu phải không vượt quá đầu trái",tm()==['2026-10-17','2026-10-17'],tm())
    chk("đổi ngày không làm đổi kiểu",pg.evaluate("globalThis.__T17.Data.notes.find(x=>x.id==='dur1').time.kind")=='DURATION')
    # click thân không đổi dữ liệu
    before=tm(); bb=pg.locator('.time-bar[data-id="dur1"]').bounding_box(); pg.mouse.click(bb["x"]+bb["width"]/2,bb["y"]+bb["height"]/2); pg.wait_for_timeout(150)
    chk("bấm không kéo → giữ nguyên",tm()==before)
    # Số ngày trong form
    pg.evaluate("globalThis.__T17.Editor.open('dur1',true)"); pg.wait_for_timeout(200)
    pg.evaluate("globalThis.__T17.Data.upsert({...globalThis.__T17.Data.notes.find(x=>x.id==='dur1'),date_tag:'10/10/2026',time:{kind:'DURATION',start:'2026-10-10',end:'2026-10-24'}});globalThis.__T17.App.refresh();globalThis.__T17.Editor.open('dur1',true)"); pg.wait_for_timeout(200)
    chk("hiện số ngày = 15",pg.input_value("#fTimeDays")=="15",pg.input_value("#fTimeDays"))
    pg.fill("#fTimeDays","30"); pg.wait_for_timeout(100)
    chk("nhập 30 ngày → ngày kết thúc 08/11/2026",pg.input_value("#fDateEnd")=="08/11/2026",pg.input_value("#fDateEnd"))
    pg.fill("#fDateEnd","20/10/2026"); pg.wait_for_timeout(100)
    chk("đổi ngày kết thúc → số ngày cập nhật = 11",pg.input_value("#fTimeDays")=="11",pg.input_value("#fTimeDays"))
    if shots: pg.screenshot(path=os.path.join(shots,"duration_edit.png"))
    # Excel: khoá
    pg.evaluate("""()=>{const T=globalThis.__T17;const n=T.Data.notes.find(x=>x.id==='pt1');}""")
    chk("không lỗi JS",not errs,errs)
    b.close()
print(f"{ok} PASS / {bad} FAIL"); sys.exit(1 if bad else 0)
