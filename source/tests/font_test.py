"""Kiểm thử chỉnh font: Theme Studio (tự bật Global, gõ số, giá trị lệch bước) và cỡ chữ riêng note theo từng chế độ Ưu tiên.
Dùng: python3 -I tests/font_test.py <html>"""
import sys, os, http.server, threading, functools, json
from playwright.sync_api import sync_playwright
html=os.path.abspath(sys.argv[1])
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}";T="globalThis.__T17"
ok=0;bad=0
def chk(name,cond,info=""):
    global ok,bad
    print(("PASS " if cond else "FAIL ")+name,info); ok+=cond; bad+=not cond
with sync_playwright() as p:
    b=p.chromium.launch(**({"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}),args=["--no-sandbox"]);pg=b.new_page(viewport={"width":1400,"height":850})
    errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(url)
    for _ in range(200):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    pg.evaluate(f"""()=>{{const D={T}.Data;for(let i=0;i<3;i++)D.upsert({{id:'n'+i,title:'Note thử '+i,content:'abc',date_tag:'1'+i+'/10/2026',tags:['TT'],background_color:'#b8d3ed',text_color:'#172c3d',transparency:0,font_size:13,links:[]}});{T}.App.refresh();{T}.Timeline.fitAll();}}""")
    fs=lambda i:pg.evaluate(f"parseFloat(getComputedStyle(document.querySelector('.note-card[data-id=n{i}]')).fontSize)")
    # 1) Theme Studio khi Global tắt: đổi font -> tự bật
    pg.evaluate(f"{T}.Appearance.show()")
    pg.evaluate("""()=>{const el=document.querySelector('#appearanceControls [data-setting=font]');el.value='Georgia';el.dispatchEvent(new Event('change',{bubbles:true}));}""")
    pg.wait_for_timeout(200)
    chk("đổi font khi Global tắt -> tự bật và áp dụng", pg.evaluate(f"{T}.Appearance.cfg.enabled&&getComputedStyle(document.querySelector('.note-card')).fontFamily.includes('Georgia')"))
    # 2) gõ số không rời ô (chỉ sự kiện input) -> áp dụng sau 300ms
    inp=pg.locator('#appearanceControls [data-setting=size]'); inp.click(); inp.fill('17'); pg.wait_for_timeout(600)
    chk("gõ cỡ chữ 17 (chưa rời ô) được áp dụng", pg.evaluate(f"{T}.Appearance.cfg.size")==17)
    # 3) giá trị lệch bước 13.3 không bị bỏ qua
    inp.fill('13.3'); pg.wait_for_timeout(600)
    chk("cỡ chữ 13.3 (lệch bước 0.5) được nhận", abs(pg.evaluate(f"{T}.Appearance.cfg.size")-13.3)<1e-9)
    pg.evaluate("document.querySelector('#appearanceOverlay').classList.remove('open')")
    # 4) Hybrid: cỡ chữ riêng note có tác dụng
    base=fs(1)
    pg.evaluate(f"()=>{{const n={T}.Data.notes.find(x=>x.id==='n1');n.font_size=22;{T}.Data.upsert(n);{T}.App.refresh();}}"); pg.wait_for_timeout(200)
    big=fs(1); chk("Hybrid: cỡ chữ riêng 22 làm chữ note lớn hơn", big>base*1.4, f"{base}->{big}")
    chk("Hybrid: note khác không đổi", abs(fs(0)-base)<.2)
    # 5) Force Global bỏ qua + có gợi ý
    pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,policy:'global'}});A.apply();}}"); pg.wait_for_timeout(200)
    chk("Force Global: bỏ qua cỡ chữ riêng", abs(fs(1)-fs(0))<.2)
    chk("Force Global: hiện gợi ý trong khung soạn thảo", pg.evaluate("!document.querySelector('#fontPolicyHint').hidden && document.querySelector('#fontPolicyHint').textContent.includes('Force Global')"))
    # 6) Respect Individual
    pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,policy:'individual'}});A.apply();}}"); pg.wait_for_timeout(200)
    chk("Respect Individual: cỡ chữ riêng có tác dụng", fs(1)>fs(0)*1.4)
    # 7) Giao diện gốc (tắt)
    pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,enabled:false}});A.apply();}}"); pg.wait_for_timeout(200)
    chk("Tắt theme: cỡ chữ riêng có tác dụng", fs(1)>fs(0)*1.4)
    # 8) font giao diện áp cho nút & ô nhập
    pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,enabled:true,policy:'hybrid',uiFont:'Verdana',uiSize:16}});A.apply();}}"); pg.wait_for_timeout(200)
    chk("Font giao diện áp cho nút và ô nhập", pg.evaluate("['.topbar .btn','#fTitle,.editor input'].every(s=>getComputedStyle(document.querySelector(s)).fontFamily.includes('Verdana'))"))
    # 9) kiểu hình thoi: cỡ chữ riêng
    pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,style:'diamond'}});A.apply();}}"); pg.wait_for_timeout(200)
    chk("Hình thoi: cỡ chữ riêng có tác dụng", fs(1)>fs(0)*1.4)
    chk("không lỗi JS", not errs, errs[:3])
    print(f"\n{ok}/{ok+bad} passed"); b.close()
    sys.exit(1 if bad else 0)
