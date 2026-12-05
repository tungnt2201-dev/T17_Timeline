"""Screenshot UI surfaces per theme. Usage: python3 -I shots.py <html> <xlsx> <outdir> [themes,comma]"""
import sys, os, http.server, threading, functools
from playwright.sync_api import sync_playwright
html, xlsx, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]), sys.argv[3]
themes = sys.argv[4].split(",") if len(sys.argv) > 4 else ["dark"]
os.makedirs(out, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T = "globalThis.__T17"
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
    pg = b.new_page(viewport={"width": 1440, "height": 860})
    pg.on("dialog", lambda d: d.accept())
    pg.goto(url)
    wait(pg,f"{T} && {T}.ready && {T}.Instance.settled", timeout=20000)
    pg.set_input_files("#xlFile", xlsx)
    wait(pg,f"!!{T}.ExcelSourceManager.pending", timeout=30000)
    pg.evaluate(f"{T}.ExcelSourceManager.apply()")
    wait(pg,f"!{T}.ExcelSourceManager.busy && !{T}.ExcelSourceManager.pending", timeout=30000)
    pg.evaluate("document.querySelectorAll('.modal-overlay.open').forEach(o=>o.classList.remove('open'))")
    for th in themes:
        pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,enabled:true,theme:'{th}'}});A.apply();{T}.Timeline.fitAll();}}")
        pg.wait_for_timeout(400)
        pg.screenshot(path=f"{out}/{th}_main.png")
        n = pg.evaluate(f"{T}.Data.notes.find(n=>n.excel&&n.links?.length)?.id")
        if n:
            pg.evaluate(f"{T}.Detail.open('{n}')"); pg.wait_for_timeout(300)
            pg.screenshot(path=f"{out}/{th}_detail.png"); pg.evaluate(f"{T}.Detail.close()")
        for sel, name in [("#excelLiveOverlay", "excel"), ("#appearanceOverlay", "studio"), ("#stabilityOverlay", "perf")]:
            if name == "excel": pg.evaluate(f"{T}.ExcelSourceManager.render()")
            if name == "studio": pg.evaluate(f"{T}.Appearance.show()")
            pg.evaluate(f"document.querySelector('{sel}').classList.add('open')"); pg.wait_for_timeout(250)
            pg.screenshot(path=f"{out}/{th}_{name}.png")
            pg.evaluate(f"document.querySelector('{sel}').classList.remove('open')")
        # open each top-level overlay that exists
        ids = pg.evaluate("[...document.querySelectorAll('.modal-overlay')].map(o=>o.id).filter(Boolean)")
        for oid in ids:
            if oid in ("excelLiveOverlay", "appearanceOverlay", "stabilityOverlay"): continue
            pg.evaluate(f"document.getElementById('{oid}').classList.add('open')"); pg.wait_for_timeout(200)
            pg.screenshot(path=f"{out}/{th}_ov_{oid}.png")
            pg.evaluate(f"document.getElementById('{oid}').classList.remove('open')")
    print("overlays:", ids)
    b.close()
srv.shutdown()
