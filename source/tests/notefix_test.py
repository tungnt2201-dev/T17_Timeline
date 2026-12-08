"""Sửa lỗi theo ghi chú 08/12/2026: ô vai trò, trục năm, nét đứt, hình thoi, trục Subway. Dùng: python3 -I tests/notefix_test.py <html> [thư_mục_ảnh]"""
import sys, os, http.server, threading, functools
from playwright.sync_api import sync_playwright
html = os.path.abspath(sys.argv[1]); shots = sys.argv[2] if len(sys.argv) > 2 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T = "globalThis.__T17"; ok = bad = 0
def chk(n, c, i=""):
    global ok, bad
    print(("PASS " if c else "FAIL ") + n, "" if c else i); ok += bool(c); bad += not c
with sync_playwright() as p:
    br = p.chromium.launch(args=["--no-sandbox"]); pg = br.new_context(viewport={"width": 1400, "height": 800}).new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(url)
    for _ in range(100):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    ev = pg.evaluate
    # 1) ô vai trò: bấm vào lại thấy đủ gợi ý
    ev("()=>{const r=document.getElementById('enkRole');r.value='Location';r.dispatchEvent(new Event('focus'));}")
    chk("vai trò: focus xóa giá trị tạm để datalist hiện đủ", ev("document.getElementById('enkRole').value") == "")
    ev("()=>{document.getElementById('enkRole').dispatchEvent(new Event('blur'));}")
    chk("vai trò: rời ô không chọn → khôi phục", ev("document.getElementById('enkRole').value") == "Location")
    # 2) nét đứt có giải thích; ngày chỉ có năm
    ev("""()=>{const D=globalThis.__T17.Data;const N=(id,t,date)=>({id,title:t,content:'',tags:[],group:'g',date_tag:date,links:[],entityLinks:[]});
      D.replace([N('a','The Fall of Troy','2002'),N('b','Odysseus on Ogygia','2003'),N('c','Penelope waits','31/12/2002')],[]);globalThis.__T17.App.refresh();}""")
    pg.wait_for_timeout(500)
    # 3) trục năm không bị cắt khi thu nhỏ
    ev(f"()=>{{{T}.Timeline.fitAll&&{T}.Timeline.fitAll();}}"); pg.wait_for_timeout(300)
    ev(f"()=>{{const t={T}.Timeline;t.pxDay=0.3;t.render?.();t.renderRuler?.();}}"); pg.wait_for_timeout(300)
    w = ev("[...document.querySelectorAll('.ruler-month.year')].map(e=>[e.textContent,e.scrollWidth,e.offsetWidth])")
    chk("trục: nhãn năm không bị cắt (scrollWidth ≤ offsetWidth)", all(a[2] >= a[1] - 1 for a in w), w[:4])
    # 4) hình thoi: bật micro rồi trả về chuẩn → giao diện toàn cục trả lại như trước
    before = ev(f"JSON.stringify({T}.Appearance.cfg)")
    ev("()=>{const s=document.getElementById('densitySel');s.value='micro';s.dispatchEvent(new Event('change'));}"); pg.wait_for_timeout(200)
    chk("hình thoi: bật mật độ nhỏ → tự bật kiểu Hình thoi", ev(f"{T}.Appearance.cfg.style") == "diamond" and ev(f"{T}.Appearance.cfg.enabled") is True)
    ev("()=>{const s=document.getElementById('densitySel');s.value='normal';s.dispatchEvent(new Event('change'));}"); pg.wait_for_timeout(200)
    chk("hình thoi: trả mật độ về chuẩn → trả giao diện như cũ", ev(f"JSON.stringify({T}.Appearance.cfg)") == before)
    # 5) Subway nén khoảng trống dài
    ev("""()=>{const T=globalThis.__T17,E=T.Entity;const r=E.save({typeId:'et_person',name:'X (mẫu)',shortName:'X',code:'',tags:[],note:'',parentId:null});const id=r.entity.id;
      const N=(i,t,date)=>({id:i,title:t,content:'',tags:[],group:'g',date_tag:date,links:[],entityLinks:[{entityId:id,role:''}]});
      T.Data.replace([N('a','A','01/01/2001'),N('b','B','05/01/2001'),N('c','C','10/06/2024'),N('d','D','15/06/2024')],[]);T.App.refresh();T.Views.tab='subway';T.Views.open('subway');}""")
    pg.wait_for_timeout(400)
    if shots: pg.screenshot(path=f"{shots}/nf_subway.png")
    chk("Subway: có đoạn nén ⋯ giữa hai cụm ngày", ev("document.querySelectorAll('.vw-gapband').length") == 1)
    labs = ev("[...document.querySelectorAll('.vw-ax')].map(e=>e.textContent)")
    chk("Subway: số nhãn trục hợp lý (không dày đặc)", len(labs) <= 14, labs)
    chk("không lỗi JS", not errs, errs)
print(f"\n{ok} đạt, {bad} lỗi")
