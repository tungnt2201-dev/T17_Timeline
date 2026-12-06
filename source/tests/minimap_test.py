"""v3.17 – minimap đồng bộ làn.  Dùng: python3 -I tests/minimap_test.py <html> [thư_mục_ảnh]"""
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
SEED="""()=>{const T=globalThis.__T17;for(let i=0;i<40;i++){const d=new Date(2026,9,10+Math.floor(i/2));
 const iso=d.toISOString().slice(0,10);
 T.Data.upsert({title:'[TV] Tờ trình mẫu '+i+' · 15'+i+'/TTr-HT · 1518'+i,content:'Nội dung mẫu '+i,date_tag:iso,group:'Làn '+(i%12),tags:['TV','TTKHTh'],links:[],});T.Data.notes[T.Data.notes.length-1].excel={externalKey:'k'+i,syncStatus:'dated',values:{},link:'C:/HoSo/Goi'+i};}
 T.App.refresh();T.Timeline.rebuild();}"""
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1500,"height":820})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    def boot():
        pg.goto(url)
        for _ in range(300):
            try:
                if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
            except Exception: pass
            pg.wait_for_timeout(100)
        pg.wait_for_timeout(300)
    boot(); pg.evaluate(SEED)
    pg.evaluate(f"{T}.Timeline.pxDay=14;{T}.Timeline.viewMode='group';{T}.Timeline.rebuild()"); pg.wait_for_timeout(300)
    chk("minimap 2 chiều khi có làn",pg.evaluate("document.querySelector('#minimapBar').classList.contains('sync')"),pg.evaluate(f"[{T}.Timeline.world.style.height,{T}.Timeline.vp.clientHeight,{T}.Timeline.groupBands.length]"))
    chk("cao hơn dải cũ",pg.evaluate("document.querySelector('#minimapCanvas').getBoundingClientRect().height")>60)
    if shots: pg.screenshot(path=os.path.join(shots,"minimap_sync.png"))
    pg.evaluate(f"{T}.Timeline.vp.scrollTop=0;{T}.Timeline.renderVisible()")
    bx=pg.locator("#minimapCanvas").bounding_box()
    pg.mouse.click(bx["x"]+bx["width"]*.6,bx["y"]+bx["height"]-4); pg.wait_for_timeout(200)
    st=pg.evaluate(f"{T}.Timeline.vp.scrollTop"); mx=pg.evaluate(f"{T}.Timeline.vp.scrollHeight-{T}.Timeline.vp.clientHeight")
    chk("bấm đáy minimap → cuộn xuống đáy",st>mx*.7,(st,mx))
    pg.mouse.click(bx["x"]+bx["width"]*.3,bx["y"]+4); pg.wait_for_timeout(200)
    chk("bấm đỉnh minimap → cuộn lên",pg.evaluate(f"{T}.Timeline.vp.scrollTop")<mx*.3)
    pg.mouse.move(bx["x"]+bx["width"]*.5,bx["y"]+10); pg.mouse.down(); pg.mouse.move(bx["x"]+bx["width"]*.7,bx["y"]+55,steps=5); pg.mouse.up(); pg.wait_for_timeout(200)
    chk("kéo trên minimap di chuyển 2 chiều",pg.evaluate(f"{T}.Timeline.vp.scrollTop")>mx*.5)
    pg.click("#miniSyncBtn"); pg.wait_for_timeout(150)
    chk("tắt đồng bộ → dải 1 chiều",not pg.evaluate("document.querySelector('#minimapBar').classList.contains('sync')"))
    pg.evaluate(f"{T}.Timeline.vp.scrollTop=0"); pg.mouse.click(bx["x"]+bx["width"]*.5,bx["y"]+bx["height"]/2) if False else None
    b2=pg.locator("#minimapCanvas").bounding_box(); pg.mouse.click(b2["x"]+b2["width"]*.8,b2["y"]+b2["height"]-3); pg.wait_for_timeout(200)
    chk("tắt đồng bộ: bấm không đổi cuộn dọc",pg.evaluate(f"{T}.Timeline.vp.scrollTop")==0)
    if shots: pg.screenshot(path=os.path.join(shots,"minimap_unsync.png"))
    boot(); chk("nhớ trạng thái tắt",pg.evaluate(f"{T}.Timeline.miniSync===false"))
    chk("không lỗi JS",not errs,errs)
    b.close()
print(f"{ok} PASS / {bad} FAIL"); sys.exit(1 if bad else 0)
