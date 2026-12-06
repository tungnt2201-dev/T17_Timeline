"""v3.17 – cỡ giao diện riêng, chặn zoom trình duyệt ngoài Timeline.  python3 -I tests/uizoom_test.py <html> [thư_mục_ảnh]"""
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
    pg.evaluate("""()=>{const T=globalThis.__T17;for(let i=0;i<6;i++)T.Data.upsert({id:'u'+i,title:'Note '+i,content:'',date_tag:'1'+i+'/10/2026',tags:[],links:[]});T.App.refresh();T.Timeline.rebuild();}""")
    z=lambda: pg.evaluate(f"{T}.UiScale.z")
    chk("mặc định 100%",z()==1)
    # ctrl+cuộn trên panel soạn thảo → cỡ giao diện tăng
    eb=pg.locator(".editor").bounding_box(); pg.mouse.move(eb["x"]+100,eb["y"]+200)
    pg.keyboard.down("Control"); pg.mouse.wheel(0,-100); pg.wait_for_timeout(150); pg.keyboard.up("Control")
    chk("Ctrl+cuộn trên panel → 105%",abs(z()-1.05)<1e-9,z())
    # kẹp ở 130%
    for _ in range(12):
        pg.keyboard.down("Control"); pg.mouse.wheel(0,-100); pg.wait_for_timeout(110); pg.keyboard.up("Control")
    chk("giới hạn trên 130%",abs(z()-1.3)<1e-9,z())
    # phím Ctrl + / - / 0
    pg.keyboard.press("Control+-"); chk("Ctrl+- giảm 5%",abs(z()-1.25)<1e-9,z())
    for _ in range(10): pg.keyboard.press("Control+-")
    chk("giới hạn dưới 90%",abs(z()-0.9)<1e-9,z())
    pg.keyboard.press("Control+0"); chk("Ctrl+0 về 100%",z()==1,z())
    # chiều cao app khớp cửa sổ ở 130%
    pg.evaluate(f"{T}.UiScale.set(1.3)"); pg.wait_for_timeout(300)
    r=pg.evaluate("(()=>{const a=document.querySelector('.app').getBoundingClientRect(),t=document.querySelector('.topbar').getBoundingClientRect(),m=document.querySelector('.minimap').getBoundingClientRect();return {ab:a.bottom,tb:t.bottom,mb:m.bottom,ih:innerHeight,sh:document.documentElement.scrollHeight}})()")
    chk("không tràn chiều cao ở 130%",r["sh"]<=r["ih"]+1 and r["mb"]<=r["ih"]+1,r)
    # Ctrl+cuộn trên Timeline → phóng thời gian, không đổi cỡ giao diện
    vb=pg.locator("#viewport").bounding_box(); px0=pg.evaluate(f"{T}.Timeline.pxDay"); zz=z()
    pg.mouse.move(vb["x"]+400,vb["y"]+200); pg.keyboard.down("Control"); pg.mouse.wheel(0,-100); pg.wait_for_timeout(200); pg.keyboard.up("Control")
    chk("Ctrl+cuộn trên Timeline phóng thời gian",pg.evaluate(f"{T}.Timeline.pxDay")!=px0)
    chk("…và không đổi cỡ giao diện",z()==zz)
    # menu Hiển thị căn đúng dưới nút ở 130%
    pg.click("#btnDisplayMenu"); pg.wait_for_timeout(150)
    m=pg.evaluate("(()=>{const b=document.querySelector('#btnDisplayMenu').getBoundingClientRect(),m=document.querySelector('#displayMenu').getBoundingClientRect();return {bl:b.left,bb:b.bottom,ml:m.left,mt:m.top,mr:m.right,iw:innerWidth}})()")
    chk("menu bám dưới nút, không tràn phải",abs(m["mt"]-(m["bb"]+6))<3 and m["mr"]<=m["iw"]+1,m)
    pg.click("#uizReset"); pg.wait_for_timeout(100); chk("nút 100% trong menu",z()==1)
    pg.click("#uizPlus"); chk("nút + trong menu",abs(z()-1.05)<1e-9,z())
    if shots: pg.evaluate(f"{T}.UiScale.set(1.3)"); pg.wait_for_timeout(300); pg.keyboard.press("Escape"); pg.screenshot(path=os.path.join(shots,"uizoom_130.png"))
    boot(pg); chk("nhớ cỡ giao diện sau khi tải lại",pg.evaluate(f"{T}.UiScale.z")==1.3 or pg.evaluate(f"{T}.UiScale.z")==1.05,pg.evaluate(f"{T}.UiScale.z"))
    chk("không lỗi JS",not errs,errs)
    b.close()
print(f"{ok} PASS / {bad} FAIL"); sys.exit(1 if bad else 0)
