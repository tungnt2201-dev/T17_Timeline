"""Bảng chọn màu kiểu Office/macOS thay hộp thoại màu gốc.  Dùng: python3 -I tests/colorpicker_test.py <html> [thư_mục_ảnh]"""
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
    b=p.chromium.launch(args=['--no-sandbox']); pg=b.new_page(viewport={"width":1400,"height":850}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.goto(url)
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    pg.evaluate("()=>__T17.Data.replace([],[])")
    pg.evaluate("localStorage.removeItem('t17timeline_recent_colors')")
    # ô màu trong khung soạn thảo (textColor)
    pg.click('#btnEntities'); pg.click('#entityOverlay >> text=Loại & cấp'); pg.wait_for_timeout(200)
    pg.evaluate("window.__ev=[];const i=document.querySelector('#etColor');['input','change'].forEach(t=>i.addEventListener(t,()=>__ev.push(t)))")
    pg.click('#etColor'); pg.wait_for_timeout(200)
    chk("mở bảng màu tùy biến (không phải hộp thoại gốc)", pg.locator('.cp-pop').count()==1)
    chk("có 10 màu chủ đề + 50 sắc độ + 10 màu chuẩn", pg.locator('.cp-theme .cp-sw').count()==10 and pg.locator('.cp-tints .cp-sw').count()==50 and pg.locator('.cp-sw').count()==70, pg.locator('.cp-sw').count())
    if shots: os.makedirs(shots,exist_ok=True); pg.screenshot(path=f"{shots}/cp_palette.png")
    pg.click('.cp-theme .cp-sw >> nth=4'); pg.wait_for_timeout(150)
    chk("chọn màu: giá trị = #4472c4", pg.input_value('#etColor')=='#4472c4', pg.input_value('#etColor'))
    chk("đóng sau khi chọn, phát input + change", pg.locator('.cp-pop').count()==0 and pg.evaluate("__ev.includes('input')&&__ev.includes('change')"), pg.evaluate("__ev"))
    pg.click('#etColor'); chk("màu vừa chọn nằm ở mục Gần đây", pg.locator('.cp-recent .cp-sw').count()==1 and pg.locator('.cp-recent .cp-sw').first.get_attribute('data-c')=='#4472c4')
    pg.click('.cp-more'); pg.wait_for_timeout(150)
    box=pg.locator('.cp-hue').bounding_box(); pg.mouse.click(box['x']+box['width']*0.5,box['y']+box['height']/2); pg.wait_for_timeout(100)
    chk("thanh sắc độ đổi màu", pg.input_value('#etColor')!='#4472c4', pg.input_value('#etColor'))
    pg.fill('.cp-hex','#ff8800'); pg.dispatch_event('.cp-hex','input'); pg.wait_for_timeout(100)
    chk("nhập hex", pg.input_value('#etColor')=='#ff8800')
    pg.fill('.cp-rgb input[data-ch="R"]','10'); pg.wait_for_timeout(100)
    chk("nhập RGB", pg.input_value('#etColor').startswith('#0a'), pg.input_value('#etColor'))
    if shots: pg.screenshot(path=f"{shots}/cp_custom.png")
    pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
    chk("Esc: hoàn lại màu ban đầu & đóng", pg.input_value('#etColor')=='#4472c4' and pg.locator('.cp-pop').count()==0, pg.input_value('#etColor'))
    pg.click('#etColor'); pg.mouse.click(5,400); pg.wait_for_timeout(100)
    chk("bấm ra ngoài: đóng", pg.locator('.cp-pop').count()==0)
    # ô màu trong hộp thoại (Đối tượng) và ô tạo động
    if not pg.locator('#etColor').is_visible():
        pg.click('#btnEntities'); pg.click('#entityOverlay >> text=Loại & cấp')
    pg.click('#etColor'); pg.wait_for_timeout(150)
    chk("ô màu trong hộp thoại Đối tượng", pg.locator('.cp-pop').count()==1)
    pg.click('.cp-std .cp-sw >> nth=0') if pg.locator('.cp-std').count() else pg.click('.cp-sw >> nth=60'); pg.wait_for_timeout(100)
    chk("màu chuẩn gán vào ô", pg.input_value('#etColor') in ('#c00000',), pg.input_value('#etColor'))
    pg.evaluate("document.querySelectorAll('.modal-overlay.open').forEach(o=>o.classList.remove('open'))")
    pg.evaluate("()=>{const i=document.createElement('input');i.type='color';i.id='dyn';i.value='#336699';i.style.cssText='position:fixed;left:20px;top:20px;z-index:99';document.body.appendChild(i);}")
    pg.click('#dyn'); chk("ô màu tạo động cũng dùng bảng mới", pg.locator('.cp-pop').count()==1)
    chk("popup nằm trong khung nhìn", pg.evaluate("(()=>{const r=document.querySelector('.cp-pop').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;})()"))
    chk("không lỗi JS", not errs, errs[:2])
    b.close()
print(f"{ok} pass / {bad} fail"); sys.exit(1 if bad else 0)
