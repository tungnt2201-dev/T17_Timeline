"""Quên dữ liệu hiện hữu để nạp kho khác. Dùng: python3 -I tests/forget_test.py <html>"""
import sys, os, http.server, threading, functools
from playwright.sync_api import sync_playwright
html = os.path.abspath(sys.argv[1])
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T = "globalThis.__T17"; ok = bad = 0
def chk(n, c, i=""):
    global ok, bad
    print(("PASS " if c else "FAIL ") + n, "" if c else i); ok += bool(c); bad += not c
def wait(pg):
    for _ in range(100):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): return
        except Exception: pass
        pg.wait_for_timeout(100)
SEED = """()=>{const T=globalThis.__T17,D=T.Data;const N=(id,t,ex)=>{const n={id,title:t,content:'',tags:['x'],group:'g',date_tag:'01/01/2026',links:[],entityLinks:[]};if(ex)n.excel={sourceId:'s',externalKey:'k'+id,syncStatus:'ok'};return n;};
 D.replace([N('a','Tay thau 1',true),N('b','Ghi chu tay',false)],[]);
 const t0=D.entityTypes[0].id;
 T.Entity.setState({entityTypes:D.entityTypes,entities:[{id:'e1',typeId:t0,name:'Don vi A'},{id:'e2',typeId:t0,name:'Don vi B'}],entityEdges:[{parentId:'e1',childId:'e2',kind:'Trực thuộc'}],entityRoles:['Vai rieng'],stageCatalog:D.stageCatalog,narrative:D.narrative});
 T.Views.rootIds='e1,e2';T.Views.root='e1';T.Views.asOf='01/02/2026';T.App.refresh();return [D.notes.length,D.entities.length];}"""
with sync_playwright() as p:
    br = p.chromium.launch(args=["--no-sandbox"]); ctx = br.new_context(viewport={"width": 1400, "height": 800}, accept_downloads=True); pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(url); wait(pg); ev = pg.evaluate
    pg.evaluate("()=>{window.__conf=true;window.confirm=()=>window.__conf;window.prompt=()=>'XOA';}")
    chk("dữ liệu mẫu nạp được", ev(SEED) == [2, 2])
    # hủy xác nhận → không đổi gì
    ev("()=>{window.__conf=false;}"); ev(f"()=>{T}.ExcelSourceManager.forget('all')"); pg.wait_for_timeout(300)
    chk("hủy xác nhận: dữ liệu nguyên vẹn", ev(f"[{T}.Data.notes.length,{T}.Data.entities.length]") == [2, 2])
    # chỉ quên dữ liệu Excel: giữ note tay + đối tượng
    ev("()=>{window.__conf=true;}")
    with pg.expect_download(): ev(f"()=>{T}.ExcelSourceManager.forget('excel')")
    pg.wait_for_timeout(500)
    chk("quên Excel: còn note tay, bỏ note Excel", ev(f"{T}.Data.notes.map(n=>n.id).join()") == "b")
    chk("quên Excel: giữ đối tượng và quan hệ đối tượng", ev(f"[{T}.Data.entities.length,{T}.Data.entityEdges.length]") == [2, 1])
    # quên toàn bộ
    ev(SEED)
    with pg.expect_download(): ev(f"()=>{T}.ExcelSourceManager.forget('all')")
    pg.wait_for_timeout(600)
    chk("quên toàn bộ: không còn note", ev(f"{T}.Data.notes.length") == 0)
    chk("quên toàn bộ: không còn đối tượng / quan hệ đối tượng", ev(f"[{T}.Data.entities.length,{T}.Data.entityEdges.length]") == [0, 0])
    chk("quên toàn bộ: loại đối tượng về mặc định", ev(f"JSON.stringify({T}.Data.entityTypes.map(t=>t.id))==JSON.stringify({T}.Entity.normalizeTypes({T}.Entity.defaultTypes()).map(t=>t.id))"))
    chk("quên toàn bộ: vai trò về mặc định", ev(f"JSON.stringify({T}.Data.entityRoles)==JSON.stringify({T}.Entity.defaultRoles())"))
    chk("quên toàn bộ: danh mục loại hồ sơ về mặc định", ev(f"JSON.stringify({T}.Data.stageCatalog)==JSON.stringify({T}.Stage.normalizeCatalog(null))"))
    chk("quên toàn bộ: tường thuật trống", ev(f"JSON.stringify({T}.Data.narrative)==JSON.stringify({T}.Narrative.sanitize(undefined))"))
    chk("quên toàn bộ: góc nhìn đồ thị không giữ id cũ", ev(f"[{T}.Views.rootIds,{T}.Views.root,{T}.Views.asOf]") == ["", "", ""])
    # bền vững qua nạp lại trang
    pg.reload(); wait(pg)
    chk("sau tải lại trang vẫn trống", ev(f"[{T}.Data.notes.length,{T}.Data.entities.length]") == [0, 0])
    # nạp kho khác sau khi quên: import JSON thay thế vẫn chạy
    r = ev(f"""()=>{{const D={T}.Data;D.replace([{{id:'z',title:'Kho moi',content:'',tags:[],group:'g',date_tag:'02/02/2026',links:[],entityLinks:[]}}],[]);return D.notes.length;}}""")
    chk("nạp kho khác sau khi quên", r == 1)
    # mục trong Dữ liệu & sao lưu
    ev(f"()=>{{{T}.Portable.renderDataPanel&&{T}.Portable.renderDataPanel();}}"); pg.wait_for_timeout(300)
    chk("bảng Dữ liệu & sao lưu có nút quên dữ liệu", ev("!!document.querySelector('[data-dc=forgetAll]')&&!!document.querySelector('[data-dc=forgetExcel]')"))
    chk("không lỗi JS", not errs, errs[:2])
print(f"{ok}/{ok+bad}"); sys.exit(1 if bad else 0)
