"""Smoke / regression harness for T17 Timeline (browser mode).
Usage: python3 -I smoke.py <html_path> <xlsx_path|-> [screenshot_dir]
Excel Live checks run only when a workbook (HDCP / T17_INPUT / T17_EVENTS) is given; business workbooks are not stored in the repo.
"""
import sys, os, json, http.server, threading, functools, time
from playwright.sync_api import sync_playwright

html = os.path.abspath(sys.argv[1])
xlsx = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2] != "-" and os.path.exists(sys.argv[2]) else None
shots = sys.argv[3] if len(sys.argv) > 3 else None
root = os.path.dirname(html)
Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
Handler.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"

results, errors, external = [], [], []
def check(name, ok, info=""):
    results.append((name, bool(ok), info))
    print(("PASS " if ok else "FAIL ") + name + (" — " + str(info) if info else ""))

def wait(pg, expr, timeout=20000):
    import time as _t
    end = _t.time() + timeout / 1000
    while True:
        try:
            if pg.evaluate(expr): return True
        except Exception:
            pass
        if _t.time() > end: raise TimeoutError("wait: " + expr[:120])
        pg.wait_for_timeout(100)

with sync_playwright() as p:
    b = p.chromium.launch(**({"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}), args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1500, "height": 900})
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" and "404" not in m.text else None)
    pg.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    pg.on("dialog", lambda d: d.accept("XOA") if d.type == "prompt" else d.accept())
    def req(r):
        if not r.url.startswith(("http://127.0.0.1", "data:", "blob:", "about:", "chrome-extension:")):
            external.append(r.url)
    pg.on("request", req)
    pg.goto(url)
    wait(pg,"globalThis.__T17 && __T17.ready && __T17.Instance.settled", timeout=20000)
    check("app ready", True)
    T = "globalThis.__T17"
    # --- Timeline core
    n0 = pg.evaluate(f"{T}.Data.notes.length")
    pg.evaluate(f"""()=>{{const {{Data}}={T};Data.upsert(Data.sanitize({{id:'t1',title:'Tờ trình thử',date_tag:'05/12/2026',content:'Nội dung <b>x</b>',tags:['A','B'],group:'G1'}}));
      Data.upsert(Data.sanitize({{id:'t2',title:'Quyết định thử',date_tag:'20/12/2026',tags:['B'],group:'G1'}}));{T}.App.refresh();}}""")
    check("create notes", pg.evaluate(f"{T}.Data.notes.length") == n0 + 2)
    check("html escaped in card", pg.evaluate("!document.querySelector('#world b')||!document.querySelector('#world').innerHTML.includes('<b>x</b>')"))
    pg.wait_for_timeout(500)
    check("cards rendered", pg.evaluate("document.querySelectorAll('#world .note-card').length") >= 1)
    # --- Theme Studio
    for th in pg.evaluate(f"Object.keys({T}.Appearance.themes)") + ["system"]:
        pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,enabled:true,theme:'{th}'}});A.apply();}}")
    for st in ["soft", "solid", "outline", "flat"]:
        pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,style:'{st}'}});A.apply();}}")
    check("themes/styles apply without error", not errors, errors[-3:])
    if shots:
        os.makedirs(shots, exist_ok=True)
        for th in pg.evaluate(f"Object.keys({T}.Appearance.themes)"):
            pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,enabled:true,theme:'{th}',style:'soft'}});A.apply();{T}.Timeline.fitAll();}}")
            pg.wait_for_timeout(300)
            pg.screenshot(path=f"{shots}/theme_{th}.png")
        pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,theme:'light'}});A.apply();}}")
    # --- Excel Live (manual mode)
    if not xlsx: print("SKIP Excel Live checks (no workbook given)")
    if xlsx:
        pg.set_input_files("#xlFile", xlsx)
        wait(pg,f"{T}.ExcelSourceManager.pending || /Lỗi|Không cập nhật/.test({T}.ExcelSourceManager.status)", timeout=30000)
        st = pg.evaluate(f"{T}.ExcelSourceManager.status")
        counts = pg.evaluate(f"{T}.ExcelSourceManager.pending?.counts")
        check("excel live preview", counts is not None, f"{st} {counts}")
        warnings = pg.evaluate(f"{T}.ExcelSourceManager.last?.warnings||[]")
        print("  warnings:", len(warnings), warnings[:5])
        pg.evaluate(f"{T}.ExcelSourceManager.apply()")
        wait(pg,f"!{T}.ExcelSourceManager.busy && !{T}.ExcelSourceManager.pending", timeout=30000)
        live = pg.evaluate(f"{T}.Data.notes.filter(n=>n.excel).length")
        check("excel live committed", live > 0, f"{live} live notes; status={pg.evaluate(T+'.ExcelSourceManager.status')}")
        ids1 = pg.evaluate(f"{T}.Data.notes.filter(n=>n.excel).map(n=>n.id).sort().join('|')")
        # re-sync 10 times -> no duplicates
        for i in range(10):
            pg.set_input_files("#xlFile", xlsx)
            wait(pg,f"!{T}.ExcelSourceManager.busy", timeout=30000)
            if pg.evaluate(f"!!{T}.ExcelSourceManager.pending"):
                pg.evaluate(f"{T}.ExcelSourceManager.apply()")
                wait(pg,f"!{T}.ExcelSourceManager.busy && !{T}.ExcelSourceManager.pending", timeout=30000)
        ids2 = pg.evaluate(f"{T}.Data.notes.filter(n=>n.excel).map(n=>n.id).sort().join('|')")
        check("10x resync: stable IDs, no duplicates", ids1 == ids2, f"{len(ids1.split('|'))} vs {len(ids2.split('|'))}")
        # personal note preserved
        pg.evaluate(f"""()=>{{const {{Data,Editor}}={T};const n=Data.notes.find(n=>n.excel);Editor.open(n.id,true);Editor.els.fContent.value='Ghi chú riêng';Editor.save?.();}}""")
        pg.set_input_files("#xlFile", xlsx)
        wait(pg,f"!{T}.ExcelSourceManager.busy", timeout=30000)
        if pg.evaluate(f"!!{T}.ExcelSourceManager.pending"):
            pg.evaluate(f"{T}.ExcelSourceManager.apply()")
            wait(pg,f"!{T}.ExcelSourceManager.busy", timeout=30000)
        kept = pg.evaluate(f"{T}.Data.notes.some(n=>n.excel&&n.content.includes('Ghi chú riêng'))")
        check("manual note text kept after sync", kept)
    # --- TC05: ordinary Excel import keeps Excel Live notes
    import tempfile, openpyxl
    tmpd = tempfile.mkdtemp()
    wbp = os.path.join(tmpd, "ordinary.xlsx"); wb = openpyxl.Workbook(); ws = wb.active; ws.title = "Notes"
    ws.append(["STT", "Title", "Content", "Tags", "Date", "Hyperlink", "Date Created"])
    for i in range(1, 6): ws.append([i, f"Note thường {i}", "Nội dung tiếng Việt có dấu", "A, B", f"{i:02d}/11/2026", "", ""])
    wb.save(wbp)
    live_before = pg.evaluate(f"{T}.Data.notes.filter(n=>n.excel).length")
    total_before = pg.evaluate(f"{T}.Data.notes.length")
    pg.evaluate("document.querySelectorAll('.modal-overlay.open').forEach(o=>o.classList.remove('open'))")
    pg.set_input_files("#fileXlsx", wbp)
    wait(pg, "document.querySelector('#importOverlay').classList.contains('open')", 30000)
    pg.evaluate(f"{T}.App.applyImport('merge')"); pg.wait_for_timeout(800)
    check("TC05 ordinary import merge", pg.evaluate(f"{T}.Data.notes.filter(n=>n.normalExcel).length") == 5 and pg.evaluate(f"{T}.Data.notes.filter(n=>n.excel).length") == live_before, pg.evaluate(f"{T}.Data.notes.length"))
    pg.set_input_files("#fileXlsx", wbp)
    wait(pg, "document.querySelector('#importOverlay').classList.contains('open')", 30000)
    pg.evaluate(f"{T}.App.applyImport('replace')"); pg.wait_for_timeout(800)
    check("TC05 replace ordinary keeps live notes", pg.evaluate(f"{T}.Data.notes.filter(n=>n.excel).length") == live_before and pg.evaluate(f"{T}.Data.notes.filter(n=>!n.excel).length") == 5)
    # --- TC02: JSON export -> import (replace) roundtrip
    raw0 = json.loads(pg.evaluate(f"{T}.Data.serialize()"))
    jp = os.path.join(tmpd, "export.json"); open(jp, "w", encoding="utf-8").write(json.dumps(raw0, ensure_ascii=False))
    pg.set_input_files("#fileJson", jp)
    wait(pg, "document.querySelector('#importOverlay').classList.contains('open')", 30000)
    pg.evaluate(f"{T}.App.applyImport('replace')"); pg.wait_for_timeout(1000)
    raw1 = json.loads(pg.evaluate(f"{T}.Data.serialize()"))
    same = all(len(raw0.get(k) or []) == len(raw1.get(k) or []) for k in ["notes", "relations", "rules", "fieldDefs"])
    check("TC02 JSON roundtrip counts", same, {k: (len(raw0.get(k) or []), len(raw1.get(k) or [])) for k in ["notes", "relations", "rules", "fieldDefs"]})
    check("TC02 Excel metadata survives JSON", sum(1 for n in raw1["notes"] if n.get("excel")) == sum(1 for n in raw0["notes"] if n.get("excel")))
    if xlsx:
        import shutil
        xm = os.path.join(tmpd, "DRAFT_copy.xlsm"); shutil.copy(xlsx, xm)
        pg.evaluate("document.querySelectorAll('.modal-overlay.open').forEach(o=>o.classList.remove('open'))")
        pg.set_input_files("#xlFile", xm)
        wait(pg, f"!{T}.ExcelSourceManager.busy && ({T}.ExcelSourceManager.pending || /Đã đồng bộ|Không đổi|Lỗi|Không cập nhật/.test({T}.ExcelSourceManager.status))", 30000)
        check(".xlsm read by Excel Live", not pg.evaluate(f"/Lỗi|Không cập nhật/.test({T}.ExcelSourceManager.status)"), pg.evaluate(f"{T}.ExcelSourceManager.status"))
    # --- Ordinary JSON export/import roundtrip
    raw = pg.evaluate(f"{T}.Data.serialize()")
    d = json.loads(raw)
    check("serialize schema", isinstance(d.get("notes"), list), f"schemaVersion={d.get('schemaVersion')}")
    # --- Security: link opening
    check("no external network requests", not external, external[:5])
    if shots:
        pg.evaluate(f"{T}.Timeline.fitAll()"); pg.wait_for_timeout(400)
        pg.screenshot(path=f"{shots}/excel_live.png")
    # --- v3.15p additions (skipped automatically on the original build)
    if pg.evaluate(f"!!{T}.Portable"):
        th = pg.evaluate(f"Object.keys({T}.Appearance.themes)")
        check("new minimal/modern themes", all(k in th for k in ["minimal","minimalDark","modern","modernNight"]), th)
        pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,enabled:true,theme:'minimalDark'}});A.apply();}}")
        check("dark detection by luminance", pg.evaluate("document.body.classList.contains('t17-dark') && document.body.dataset.taTheme==='minimalDark'"))
        pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,enabled:true,theme:'modern'}});A.apply();}}")
        check("light theme not dark", pg.evaluate("!document.body.classList.contains('t17-dark')"))
        pg.evaluate("document.querySelectorAll('.modal-overlay.open').forEach(o=>o.classList.remove('open'))")
        pg.click("#appearanceTop"); pg.wait_for_timeout(150)
        check("quick theme menu opens", pg.evaluate("document.querySelector('#themeQuickMenu').classList.contains('open') && document.querySelectorAll('#themeQuickMenu [data-th]').length>=13"))
        pg.click("#themeQuickMenu [data-th=nord]"); pg.wait_for_timeout(150)
        check("quick menu applies theme", pg.evaluate(f"{T}.Appearance.cfg.theme==='nord' && {T}.Appearance.cfg.enabled"))
        pg.evaluate(f"{T}.Portable.showDataPanel()"); pg.wait_for_timeout(300)
        check("data panel renders", pg.evaluate("document.querySelector('#dataCenterOverlay').classList.contains('open') && /note/.test(document.querySelector('#dcBody').textContent)"))
        if shots: pg.screenshot(path=f"{shots}/data_panel.png")
        pg.evaluate("document.querySelector('#dataCenterOverlay').classList.remove('open')")
        cases = ["javascript:alert(1)", "https://example.com/a b", "ms-msdt:/id", "mailto:a@b.c", "C:\\a\\b", "C:\\a%PATH%", "C:\\a\"&calc", "\\\\srv\\share\\Hồ sơ (A&B)", "C:\\x\\run.bat", "C:\\x\\a.pdf"]
        sec = pg.evaluate("([c])=>{const U=globalThis.__T17.U;return [U.safeUrl(c[0]),U.safeUrl(c[1]),U.safeUrl(c[2]),U.safeUrl(c[3]),U.safeLocalPath(c[4]),U.safeLocalPath(c[5]),U.safeLocalPath(c[6]),U.safeLocalPath(c[7]),U.blockedExt.test(c[8]),U.blockedExt.test(c[9])]}", [cases])
        check("URL/path sanitizer", sec[0]=="" and sec[1].startswith("https://") and sec[2]=="" and sec[3].startswith("mailto:") and sec[4] and not sec[5] and not sec[6] and sec[7] and sec[8] and not sec[9], sec)
        check("xlsm accepted by Excel Live picker", pg.evaluate("document.querySelector('#xlFile').accept.includes('.xlsm')"))
        if xlsx: check("Excel parsed in Web Worker", pg.evaluate(f"{T}.Stability.metrics.worker")=="Live Worker", pg.evaluate(f"{T}.Stability.metrics.worker"))
        check("worker core generated", pg.evaluate(f"(()=>{{try{{return document.getElementById('sheetjs-bundle')&&{T}.ExcelWorker.supported()}}catch(e){{return false}}}})()"))
        check("CSP meta present", pg.evaluate("!!document.querySelector('meta[http-equiv=Content-Security-Policy]')"))
    extra = pg.evaluate("globalThis.__extraChecks ? __extraChecks() : []")
    for name, ok, info in extra:
        check(name, ok, info)
    check("no console errors", not errors, errors[:8])
    b.close()
srv.shutdown()
fails = [r for r in results if not r[1]]
print(f"\n{len(results)-len(fails)}/{len(results)} passed")
sys.exit(1 if fails else 0)
