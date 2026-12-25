"""PR-05b – sinh mốc từ PLHĐ (dữ liệu tổng hợp). Dùng: python3 -I tests/plhd_events_test.py <html> [thư_mục_ảnh]"""
import sys, os, hashlib, http.server, threading, functools, tempfile, importlib.util
from playwright.sync_api import sync_playwright
import openpyxl
sp = importlib.util.spec_from_file_location('sw', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'synth_workbook.py')); sw = importlib.util.module_from_spec(sp); sp.loader.exec_module(sw)
html = os.path.abspath(sys.argv[1]); shots = sys.argv[2] if len(sys.argv) > 2 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T = "globalThis.__T17"; M = T + ".ExcelSourceManager"; ok = bad = 0
def chk(n, c, i=""):
    global ok, bad
    print(("PASS " if c else "FAIL ") + n, "" if c else i); ok += bool(c); bad += not c
tmp = tempfile.mkdtemp(); f = os.path.join(tmp, "mau.xlsx"); GH = lambda **k: {**dict(doc="PLHD_GH", inst="01"), **k}
with sync_playwright() as p:
    br = p.chromium.launch(args=["--no-sandbox"]); pg = br.new_context(viewport={"width": 1500, "height": 950}, accept_downloads=True).new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept())
    pg.goto(url); ev = pg.evaluate
    def wait(js, t=20000):
        for _ in range(t // 100):
            try:
                if ev(js): return True
            except Exception: pass
            pg.wait_for_timeout(100)
        return False
    wait(f"!!({T}&&{T}.ready&&{T}.Instance.settled)")
    def sync(apply=True):
        h = hashlib.sha256(open(f, "rb").read()).hexdigest()
        pg.set_input_files("#xlFile", f); pg.wait_for_timeout(150); wait(f"!{M}.busy")
        if apply and ev(f"!!{M}.pending"): ev(f"{M}.apply()"); wait(f"!{M}.busy&&!{M}.pending")
        assert hashlib.sha256(open(f, "rb").read()).hexdigest() == h, "workbook bị ghi"
    notes = lambda: ev(f"{T}.Data.notes.filter(n=>n.excel?.event).map(n=>[n.excel.event.docType+'|'+n.excel.event.instanceId+'|'+n.excel.event.eventKind,n.date_tag,n.excel.syncStatus,n.id,n.excel.event.origin]).sort()")
    gen = lambda: ev(f"({M}.last?.plhd?.gen?.items||[]).map(x=>[x.kind,x.state,x.pick||''])")
    sw.build(f, plhd=[GH(so="01-DEMO/PLHĐ", ngay="20/04/2027", status="CONFIRMED", han="15/06/2027")]); sync()
    chk("mặc định tắt: không sinh mốc", ev(f"{T}.Data.notes.length") > 10 and notes() == [], (ev(f"{M}.status"), notes()))
    ev(f"()=>{{{M}.config.plhd=true;{M}.config.plhdEvents=true;{M}.save();}}")
    # REVIEW
    sw.build(f, plhd=[GH(status="REVIEW", han="30/07/2027")]); sync()
    chk("REVIEW: không sinh mốc nào", notes() == [] and [g[1] for g in gen()] == ["held", "held"], gen())
    sw.build(f, plhd=[GH(status="CONFIRMED", han="15/06/2027")]); sync()
    chk("CONFIRMED nhưng thiếu số/ngày thật: không sinh", notes() == [] and all(g[1] == "held" for g in gen()), gen())
    # CONFIRMED đủ chứng cứ
    sw.build(f, plhd=[GH(so="01-DEMO/PLHĐ", ngay="20/04/2027", status="CONFIRMED", han="15/06/2027")]); sync(False)
    chk("có preview trước, chưa ghi vào dữ liệu", ev(f"!!{M}.pending") and notes() == [])
    if shots: ev("()=>{document.getElementById('excelLiveOverlay').classList.add('open');document.getElementById('xlPlhd').scrollIntoView();}"); pg.wait_for_timeout(250); pg.screenshot(path=f"{shots}/plhd_events.png"); ev("()=>document.getElementById('excelLiveOverlay').classList.remove('open')")
    ev(f"{M}.apply()"); wait(f"!{M}.busy&&!{M}.pending"); n1 = notes()
    chk("1 phụ lục → đúng 2 mốc: Ký 20/04/2027, Hạn 15/06/2027", [x[:3] for x in n1] == [["PLHD_GH|01|DEADLINE", "15/06/2027", "dated"], ["PLHD_GH|01|SIGNED", "20/04/2027", "dated"]], n1)
    ids = [x[3] for x in n1]
    ev(f"id=>{{const D={T}.Data,n=D.notes.find(x=>x.id===id);D.upsert({{...n,tags:[...n.tags,'cua-toi']}});D.relations.push({{id:'rr',fromId:id,toId:D.notes[0].id,type:'Liên quan'}});D.save();}}", ids[0])
    sw.build(f, plhd=[GH(inst="09", status="REVIEW"), GH(so="01-DEMO/PLHĐ-SĐ", ngay="22/04/2027", status="CONFIRMED", han="20/06/2027")]); sync(); n2 = notes()
    chk("đổi ngày, số và dòng: giữ nguyên ID", [x[3] for x in n2] == ids and [x[1] for x in n2] == ["20/06/2027", "22/04/2027"], n2)
    chk("tag riêng và quan hệ của tôi còn nguyên", ev(f"id=>{{const D={T}.Data;return D.notes.find(n=>n.id===id).tags.includes('cua-toi')&&D.relations.some(r=>r.id==='rr'&&r.fromId===id)}}", ids[0]))
    for _ in range(10): sync()
    chk("10 lần đồng bộ lại: không thêm mốc", [x[3] for x in notes()] == ids)
    # chuyển sang T17_EVENTS: trùng
    P = [GH(so="01-DEMO/PLHĐ-SĐ", ngay="22/04/2027", status="CONFIRMED", han="20/06/2027")]
    E = [dict(doc="PLHD_GH", inst="01", kind="SIGNED", so="01-DEMO/PLHĐ-SĐ", ngay="22/04/2027")]
    sw.build(f, plhd=P, events=E); sync(); n3 = notes()
    chk("T17_EVENTS có dòng giống hệt: một node, vẫn ID cũ, nguồn T17_EVENTS", [x[3] for x in n3] == ids and n3[1][4] == "SOURCE" and ["SIGNED", "same", ""] in gen(), (n3, gen()))
    E[0]["ngay"] = "25/04/2027"; sw.build(f, plhd=P, events=E); sync()
    chk("khác ngày: báo xung đột, mặc định giữ T17_EVENTS", ["SIGNED", "conflict", "events"] in gen() and notes()[1][1] == "25/04/2027" and len(notes()) == 2, (gen(), notes()))
    ev(f"()=>{{{M}.render();document.querySelector('[data-plhd-pick]').value='plhd';document.querySelector('[data-plhd-pick]').dispatchEvent(new Event('change',{{bubbles:true}}));}}"); sync()
    chk("người dùng chọn PLHĐ: ngày theo PLHĐ, vẫn một node, ID cũ", notes()[1][1] == "22/04/2027" and [x[3] for x in notes()] == ids, notes())
    ev(f"()=>{{{M}.config.plhdPick={{}};{M}.save();}}")
    E2 = [dict(doc="PLHD_GH", inst="01", kind="SIGNED", so="x", ngay="22/04/2027", status="REVIEW", flag="NO")]
    sw.build(f, plhd=P, events=E2); sync(False); chk("T17_EVENTS cùng khóa đang REVIEW: coi là xung đột, không tự nhập", ["SIGNED", "conflict", "events"] in gen(), gen()); ev(f"{M}.cancelPreview()")
    # báo cáo
    sw.build(f, plhd=P + [GH(inst="02", status="REVIEW", han="30/07/2027"), dict(doc="PLHD_GH", inst="03", so="s", ngay="01/05/2027", status="CONFIRMED", han="01/07/2027", hd="HĐ-KHAC"), dict(doc="CV_BA", inst="01", so="05-DEMO/CV", ngay="10/04/2027", status="CONFIRMED")]); sync()
    chk("sai số HĐ: không sinh; công văn B→A: sinh mốc Nộp", not any("|03|" in x[0] for x in notes()) and any(x[0] == "CV_BA|01|SUBMITTED" for x in notes()), notes())
    ev(f"{M}.render()")
    with pg.expect_download() as d: ev("()=>document.getElementById('xlPlhdReport').click()")
    rp = os.path.join(tmp, "bc.xlsx"); d.value.save_as(rp); wb = openpyxl.load_workbook(rp); ws = wb["T17_EVENTS"]
    chk("báo cáo 4 sheet, T17_EVENTS đúng 20 cột", wb.sheetnames == ["Ket_qua", "Doi_chieu_PLHD", "T17_EVENTS", "Cot_nhap_tay"] and [c.value for c in ws[1]] == sw.EV, wb.sheetnames)
    v = {r[4].value: r[6].value for r in ws.iter_rows(min_row=2) if r[2].value == "PLHD_GH"}
    chk("ngày trong báo cáo là ngày Excel đúng", str(v.get("SIGNED"))[:10] == "2027-04-22" and str(v.get("DEADLINE"))[:10] == "2027-06-20", v)
    # vòng kín: dán bảng T17_EVENTS của báo cáo vào workbook → app đọc ra đúng các mốc cũ
    E3 = [dict(doc=r[2].value, inst=r[3].value, kind=r[4].value, so=r[5].value, ngay=r[6].value.strftime("%d/%m/%Y")) for r in ws.iter_rows(min_row=2)]; before = sorted(x[3] for x in notes())
    sw.build(f, plhd=[], events=E3); sync(); chk("dán báo cáo sang T17_EVENTS: cùng ID, không nhân đôi", sorted(x[3] for x in notes()) == before and all(x[4] == "SOURCE" for x in notes()), notes())
    # nguồn hỏng
    sw.build(f, plhd=P); sync(); keep = notes(); wb = openpyxl.load_workbook(f); wb["PLHĐ"]["U5"] = "Sai tên cột"; wb.save(f); sync()
    chk("PLHĐ mất header: dừng đọc, giữ dữ liệu cũ", notes() == keep and "PLHĐ thiếu header" in ev(f"{M}.status"), ev(f"{M}.status"))
    chk("không lỗi JS", not errs, errs[:2])
print(f"{ok} đạt, {bad} lỗi"); sys.exit(1 if bad else 0)
