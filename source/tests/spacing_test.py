"""v3.17 – ẩn/hiện thư mục, khoảng cách dọc/ngang, pan 2 chiều.  Dùng: python3 -I tests/spacing_test.py <html> [thư_mục_ảnh]"""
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
 T.Data.upsert({title:'[TV] Tờ trình mẫu '+i+' · 15'+i+'/TTr-HT · 1518'+i,content:'Nội dung mẫu '+i,date_tag:iso,tags:['TV','TTKHTh'],links:[],});T.Data.notes[T.Data.notes.length-1].excel={externalKey:'k'+i,syncStatus:'dated',values:{},link:'C:/HoSo/Goi'+i};}
 T.App.refresh();T.Timeline.rebuild();}"""
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1500,"height":820})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(url)
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    pg.evaluate(SEED); pg.wait_for_timeout(300)
    pg.evaluate(f"{T}.Timeline.pxDay=14;{T}.Timeline.rebuild()"); pg.wait_for_timeout(200)
    nf=lambda: pg.evaluate("document.querySelectorAll('#world .xl-folder-btn').length")
    n0=nf(); chk("có biểu tượng thư mục mặc định",n0>0,n0)
    pg.click("#btnDisplayMenu"); pg.click("#btnToggleFolder"); pg.wait_for_timeout(100)
    chk("ẩn thư mục",nf()==0,nf())
    pg.reload(); 
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    pg.wait_for_timeout(300)
    chk("giữ trạng thái ẩn sau tải lại",pg.evaluate(f"{T}.Timeline.showFolder===false"))
    pg.evaluate(SEED); pg.evaluate(f"{T}.Timeline.pxDay=14;{T}.Timeline.rebuild()"); pg.wait_for_timeout(200)
    pg.click("#btnDisplayMenu"); pg.click("#btnToggleFolder"); pg.wait_for_timeout(100)
    chk("hiện lại",nf()>0,nf())
    auto=pg.evaluate(f"{T}.Timeline.laneGap")
    pg.fill("#spRow","30"); pg.press("#spRow","Tab"); pg.wait_for_timeout(200)
    r=pg.evaluate(f"{T}.Timeline.layout.map(x=>x.y)")
    chk("khoảng cách dọc = 30px",len(r)>2 and min(b-a for a,b in zip(sorted(set(r)),sorted(set(r))[1:]))==30,sorted(set(r))[:4])
    chk("nhỏ hơn mức tự động",30<auto,auto)
    pg.click("#spRowAuto"); pg.wait_for_timeout(150)
    chk("về tự động",pg.evaluate(f"{T}.Timeline.rowPx")is None and pg.evaluate(f"{T}.Timeline.laneGap")>=auto-1)
    pg.click("#spRowCompact"); pg.wait_for_timeout(150)
    h=pg.evaluate(f"{T}.Timeline.displayProfile().h"); g=pg.evaluate(f"{T}.Timeline.laneGap"); chk("nút Gọn nhỏ hơn tự động",g<auto and g<=h+4,(g,h,auto))
    pg.click("#spRowTight"); pg.wait_for_timeout(150); g2=pg.evaluate(f"{T}.Timeline.laneGap"); chk("nút Sát nhỏ hơn Gọn",g2<g,(g2,g))
    pg.fill("#spCol","2"); pg.press("#spCol","Tab"); pg.wait_for_timeout(200)
    chk("khoảng cách ngang lưu",pg.evaluate(f"{T}.Timeline.colGap")==2)
    if shots: pg.keyboard.press("Escape"); pg.click("#timelineStatus") if False else None; pg.screenshot(path=os.path.join(shots,"spacing_compact.png"))
    # pan 2 chiều
    pg.mouse.click(700,300) if False else None
    pg.evaluate("document.querySelectorAll('.menu.open,.menu.show').forEach(m=>m.classList.remove('open','show'))"); pg.keyboard.press("Escape"); pg.click("#btnDisplayMenu") if pg.evaluate("!!document.querySelector('#spRow')&&document.querySelector('#spRow').offsetParent!==null") else None
    pg.mouse.click(5,5) if False else None
    s0=pg.evaluate(f"[{T}.Timeline.panX,{T}.Timeline.vp.scrollTop]")
    box=pg.locator("#viewport").bounding_box(); x0=box["x"]+box["width"]-30; y0=box["y"]+box["height"]-40
    pg.mouse.move(x0,y0); pg.mouse.down(); pg.mouse.move(x0-120,y0-90,steps=6); pg.mouse.up(); pg.wait_for_timeout(150)
    s1=pg.evaluate(f"[{T}.Timeline.panX,{T}.Timeline.vp.scrollTop]")
    chk("pan ngang",s1[0]<s0[0]-100,(s0,s1)); chk("pan dọc",s1[1]>s0[1]+60,(s0,s1))
    pg.mouse.move(x0-300,y0-200); pg.mouse.down(); pg.mouse.move(x0-300+50,y0-200+120,steps=6); pg.mouse.up(); pg.wait_for_timeout(150)
    s2=pg.evaluate(f"[{T}.Timeline.panX,{T}.Timeline.vp.scrollTop]"); chk("kéo ngược cả hai chiều",s2[0]>s1[0]+30 and s2[1]<s1[1]-60,(s1,s2))
    chk("không lỗi JS",not errs,errs)
    if shots: pg.screenshot(path=os.path.join(shots,"spacing_after_pan.png"))
    b.close()
print(f"{ok} PASS / {bad} FAIL"); sys.exit(1 if bad else 0)
