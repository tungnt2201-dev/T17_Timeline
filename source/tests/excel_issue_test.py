"""v3.17 – Excel Live đọc cả dòng có ngày sai, đưa vào 'Cần soát'.  Dùng: python3 -I tests/excel_issue_test.py <html> <xlsx_ngày_sai> [thư_mục_ảnh]"""
import sys, os, http.server, threading, functools, hashlib
from playwright.sync_api import sync_playwright
html=os.path.abspath(sys.argv[1]); xl=sys.argv[2]; shots=sys.argv[3] if len(sys.argv)>3 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(H,directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T="globalThis.__T17"; ok=bad=0
def chk(n,c,i=""):
    global ok,bad; print(("PASS " if c else "FAIL ")+n,"" if c else i); ok+=bool(c); bad+=not c
sha=lambda p:hashlib.sha256(open(p,'rb').read()).hexdigest()
h0=sha(xl)
def wf(pg,expr,timeout=30000):
    for _ in range(timeout//100):
        if pg.evaluate('()=>!!('+expr+')'): return True
        pg.wait_for_timeout(100)
    raise TimeoutError(expr)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1500,"height":900})
    errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(url)
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    pg.set_input_files("#xlFile",xl)
    wf(pg,f"{T}.ExcelSourceManager.pending||/Lỗi|Không cập nhật/.test({T}.ExcelSourceManager.status)")
    st=pg.evaluate(f"{T}.ExcelSourceManager.status")
    chk("không báo lỗi chặn đọc",not pg.evaluate(f"/Lỗi|Không cập nhật/.test({T}.ExcelSourceManager.status)"),st)
    cnt=pg.evaluate(f"{T}.ExcelSourceManager.pending?.counts")
    chk("đếm ngày sai ≥ 1",cnt and cnt.get('invalid',0)>=1,cnt)
    pg.evaluate(f"{T}.ExcelSourceManager.apply()")
    wf(pg,f"!{T}.ExcelSourceManager.busy&&!{T}.ExcelSourceManager.pending")
    inv=pg.evaluate(f"{T}.Data.notes.filter(n=>n.excel?.syncStatus==='invalid').map(n=>({{id:n.id,raw:n.excel.issue?.raw,cell:n.excel.issue?.cell}}))")
    chk("note ngày sai được tạo",len(inv)>=1,inv)
    chk("ghi nhận ô và giá trị gốc",all(x['cell'] for x in inv) and any(x['raw']=='30/02/2027x' for x in inv),inv)
    pg.evaluate("document.querySelector('#excelLiveOverlay').classList.add('open')")
    pg.evaluate(f"{T}.ExcelSourceManager.render()")
    chk("bảng Cần soát có dòng",pg.evaluate("document.querySelectorAll('#xlReview tbody tr').length")>=1)
    if shots: os.makedirs(shots,exist_ok=True); pg.screenshot(path=f"{shots}/excel_review.png")
    id0=inv[0]['id']
    pg.evaluate(f"{T}.ExcelReview.setDate('{id0}','15/08/2027')")
    n=pg.evaluate(f"{T}.Data.notes.find(n=>n.id==='{id0}')")
    chk("sửa ngày trong T17",n['excel']['syncStatus']=='dated' and n['date_tag']=='15/08/2027',(n['excel']['syncStatus'],n['date_tag']))
    # đồng bộ lại: ngày sửa phải được giữ
    pg.set_input_files("#xlFile",xl)
    pg.wait_for_timeout(1500)
    if pg.evaluate(f"!!{T}.ExcelSourceManager.pending"):
        pg.evaluate(f"{T}.ExcelSourceManager.apply()");wf(pg,f"!{T}.ExcelSourceManager.busy&&!{T}.ExcelSourceManager.pending")
    n=pg.evaluate(f"{T}.Data.notes.find(n=>n.id==='{id0}')")
    chk("giữ ngày đã sửa sau đồng bộ lại",n and n['date_tag']=='15/08/2027',n and n['date_tag'])
    pg.evaluate(f"{T}.ExcelReview.ignore('{id0}')")
    chk("bỏ qua",pg.evaluate(f"{T}.Data.notes.find(n=>n.id==='{id0}').excel.syncStatus")=='ignored')
    pg.evaluate(f"{T}.ExcelReview.restore('{id0}')")
    chk("hoàn lại",pg.evaluate(f"{T}.Data.notes.find(n=>n.id==='{id0}').excel.syncStatus")=='invalid')
    chk("file Excel nguyên vẹn (SHA-256)",sha(xl)==h0)
    chk("không lỗi JS",not errs,errs[:2])
    b.close()
print(f"{ok} pass / {bad} fail"); sys.exit(1 if bad else 0)
