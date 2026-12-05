"""Đo hiệu năng T17 Timeline với dữ liệu tổng hợp (synthetic, không chứa dữ liệu nghiệp vụ).

Dùng:  python3 -I tests/bench.py <html> [n1,n2,...] [--theme] [--json out.json]
Mặc định: 1000,5000,10000,20000 note; 10 % có quan hệ; 1 cụm 1200 note cùng ngày (TC04).

Đo mỗi cỡ:
  load_ms      : Data.replace + App.refresh + fitAll (dựng layout + vẽ lần đầu)
  (mọi phép đo gồm cả dàn trang: đọc offsetHeight để buộc trình duyệt tính style/layout)
  zoom p50/p95 : 30 lần zoom in/out quanh tâm (mỗi lần = rebuild + render)
  pan  p50/p95 : 40 bước pan ngang (renderVisible)
  search p50/p95: 12 truy vấn gõ vào ô tìm kiếm (updateSearchResults + renderVisible)
  select_ms    : chọn 1 node (focusNote)
  dom          : số phần tử trong #world sau khi fitAll / sau zoom gần
  heap_mb      : performance.memory.usedJSHeapSize (Chromium)
Kết quả chỉ có giá trị trên máy đo; luôn ghi kèm thông tin máy.
"""
import sys, os, json, time, random, platform, http.server, threading, functools, statistics
from playwright.sync_api import sync_playwright

args = [a for a in sys.argv[1:] if not a.startswith("--")]
html = os.path.abspath(args[0])
sizes = [int(x) for x in (args[1] if len(args) > 1 else "1000,5000,10000,20000").split(",")]
use_theme = "--theme" in sys.argv
out_json = sys.argv[sys.argv.index("--json") + 1] if "--json" in sys.argv else None

TAGS = ["Tờ trình", "Quyết định", "Hợp đồng", "Biên bản", "Công văn", "Phụ lục", "Thông báo", "Báo cáo"]
GROUPS = ["Chủ trương", "LCNT", "Hợp đồng", "Thực hiện", "Nghiệm thu", ""]

def synth(n, seed=17):
    """Sinh n note giả lập trong 3 năm; 1 cụm 1200 note cùng ngày 15/06/2027 nếu n >= 2400."""
    rnd = random.Random(seed)
    notes, rels = [], []
    for i in range(n):
        if n >= 2400 and i < 1200:
            d, m, y = 15, 6, 2027
        else:
            day = rnd.randrange(0, 365 * 3)
            t = time.gmtime(1767225600 + day * 86400)  # 01/01/2026
            d, m, y = t.tm_mday, t.tm_mon, t.tm_year
        tag = rnd.choice(TAGS)
        notes.append({
            "id": f"syn-{i:06d}", "title": f"{tag} số {rnd.randrange(1000, 999999)}/SYN-{i}",
            "content": "Nội dung mẫu tổng hợp " + " ".join(rnd.choice(["gói thầu", "hồ sơ", "phê duyệt", "điều chỉnh", "tiến độ"]) for _ in range(6)),
            "tags": [tag] + ([rnd.choice(TAGS)] if rnd.random() < .3 else []),
            "group": rnd.choice(GROUPS), "date_tag": f"{d:02d}/{m:02d}/{y}",
            "background_color": rnd.choice(["#e7f1f8", "#eef5e8", "#f9f0df", "#f6e9ee", "#ecebfd"]),
            "text_color": "#25313d", "font_size": 13, "transparency": 0, "links": []})
    for i in range(n // 10):
        a, b = rnd.randrange(n), rnd.randrange(n)
        if a != b:
            rels.append({"id": f"rel-{i}", "fromId": f"syn-{a:06d}", "toId": f"syn-{b:06d}", "type": "Liên quan"})
    return notes, rels

def pct(xs, p):
    xs = sorted(xs)
    return round(xs[min(len(xs) - 1, int(round(p / 100 * (len(xs) - 1))))], 1)

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T = "globalThis.__T17"
machine = {"platform": platform.platform(), "cpu": platform.processor() or platform.machine(), "cores": os.cpu_count()}
try:
    for line in open("/proc/cpuinfo"):
        if line.startswith("model name"):
            machine["cpu"] = line.split(":", 1)[1].strip(); break
except Exception:
    pass
results = {"machine": machine, "date": time.strftime("%d/%m/%Y %H:%M"), "theme": use_theme, "runs": []}

with sync_playwright() as p:
    br = p.chromium.launch(**({"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}),
                           args=["--no-sandbox", "--enable-precise-memory-info"])
    results["browser"] = br.version
    for n in sizes:
        pg = br.new_page(viewport={"width": 1440, "height": 860})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("dialog", lambda d: d.accept())
        pg.goto(url)
        for _ in range(300):
            try:
                if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
            except Exception: pass
            pg.wait_for_timeout(100)
        notes, rels = synth(n)
        pg.evaluate("d=>{globalThis.__benchData=d}", {"notes": notes, "rels": rels})
        if use_theme:
            pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,enabled:true,theme:'clean',style:'diamond'}});A.apply(false);}}")
        load = pg.evaluate(f"""()=>{{const t=performance.now();const {{notes,rels}}=globalThis.__benchData;
            {T}.Data.replace(notes,rels);{T}.App.refresh();{T}.Timeline.fitAll();void document.body.offsetHeight;return performance.now()-t;}}""")
        pg.wait_for_timeout(300)
        dom_fit = pg.evaluate("document.querySelectorAll('#world *').length")
        zoom = pg.evaluate(f"""()=>{{const T={T}.Timeline,r=[];for(let i=0;i<30;i++){{const t=performance.now();T.zoom(i<15?1.32:1/1.32);void document.body.offsetHeight;r.push(performance.now()-t);}}return r;}}""")
        pg.evaluate(f"()=>{{const T={T}.Timeline;for(let i=0;i<8;i++)T.zoom(1.32);}}")
        dom_zoom = pg.evaluate("document.querySelectorAll('#world *').length")
        pan = pg.evaluate(f"""()=>{{const T={T}.Timeline,r=[];for(let i=0;i<40;i++){{const t=performance.now();T.panX-=120;T.renderVisible();T.world.style.transform=`translateX(${{T.panX}}px)`;void document.body.offsetHeight;r.push(performance.now()-t);}}return r;}}""")
        search = pg.evaluate(f"""()=>{{const s=document.querySelector('#timelineSearch'),r=[];for(const q of ['h','hợ','hợp','hợp đ','quyết','qu','12','syn-1','tiến độ','gói thầu','x','']){{const t=performance.now();s.value=q;s.dispatchEvent(new Event('input'));void document.body.offsetHeight;r.push(performance.now()-t);}}return r;}}""")
        sel = pg.evaluate(f"""()=>{{const T={T}.Timeline,id='syn-'+String(Math.floor({n}/2)).padStart(6,'0');const t=performance.now();T.focusNote?.(id,true);void document.body.offsetHeight;return performance.now()-t;}}""")
        heap = pg.evaluate("performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null")
        lanes = pg.evaluate(f"{T}.Timeline.laneCount")
        run = {"n": n, "relations": len(rels), "load_ms": round(load, 1),
               "zoom_p50": pct(zoom, 50), "zoom_p95": pct(zoom, 95), "pan_p50": pct(pan, 50), "pan_p95": pct(pan, 95),
               "search_p50": pct(search, 50), "search_p95": pct(search, 95), "select_ms": round(sel, 1),
               "dom_fit": dom_fit, "dom_zoom": dom_zoom, "heap_mb": heap, "lanes": lanes, "errors": errs[:3]}
        results["runs"].append(run)
        print(json.dumps(run, ensure_ascii=False), flush=True)
        pg.close()
    br.close()
srv.shutdown()
print("\nMáy đo:", json.dumps(machine, ensure_ascii=False), "| Chromium", results["browser"])
print(f"{'N':>7} {'load':>8} {'zoom p95':>9} {'pan p95':>8} {'search p95':>11} {'DOM':>6} {'heap MB':>8}")
for r in results["runs"]:
    print(f"{r['n']:>7} {r['load_ms']:>8} {r['zoom_p95']:>9} {r['pan_p95']:>8} {r['search_p95']:>11} {r['dom_zoom']:>6} {str(r['heap_mb']):>8}")
if out_json:
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=1)
