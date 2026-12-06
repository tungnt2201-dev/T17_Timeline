"""Thêm loại xong vẫn ở lại form để thêm thuộc tính.  Dùng: python3 -I tests/typestay_test.py <html>"""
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
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); pg=b.new_page(viewport={"width":1400,"height":850}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}")
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    pg.evaluate("()=>__T17.Data.replace([],[])")
    pg.click('#btnEntities'); pg.click('#entityOverlay >> text=Loại & cấp')
    pg.fill('#etName','Nhà cung cấp X'); pg.click('#etSave'); pg.wait_for_timeout(200)
    chk("tên loại giữ nguyên sau khi thêm", pg.input_value('#etName')=='Nhà cung cấp X', pg.input_value('#etName'))
    chk("nút chuyển sang 'Lưu thay đổi'", 'Lưu thay đổi' in pg.inner_text('#etSave'))
    n=pg.evaluate("__T17.Data.entityTypes.filter(t=>t.name==='Nhà cung cấp X').length"); chk("loại đã được tạo (1 loại)", n==1, n)
    pg.click('#etPropAdd'); pg.wait_for_timeout(100)
    pg.locator('#etProps input[type=text], #etProps input:not([type])').first.fill('Địa chỉ')
    pg.click('#etSave'); pg.wait_for_timeout(200)
    props=pg.evaluate("__T17.Data.entityTypes.find(t=>t.name==='Nhà cung cấp X').props.map(p=>p.label)")
    chk("thuộc tính thêm sau đó được lưu vào loại", props==['Địa chỉ'], props)
    n=pg.evaluate("__T17.Data.entityTypes.filter(t=>t.name==='Nhà cung cấp X').length"); chk("không tạo trùng loại", n==1, n)
    chk("sau khi lưu thay đổi, form trở về trạng thái thêm mới", pg.input_value('#etName')=='' and 'Thêm loại' in pg.inner_text('#etSave'))
    chk("không lỗi JS", not errs, errs[:2]); b.close()
print(f"{ok} pass / {bad} fail"); sys.exit(1 if bad else 0)
