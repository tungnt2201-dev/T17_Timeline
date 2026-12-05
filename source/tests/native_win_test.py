"""Kiểm thử Native API trên Windows với binary Neutralino thật (chạy trong GitHub Actions windows-latest).

Không mở cửa sổ WebView2: chạy EXE ở --mode=cloud (server chỉ phục vụ app), rồi dùng Microsoft Edge
(Playwright channel="msedge") nạp app để gọi Native API của chính tiến trình T17Timeline.exe.
Kiểm tra: thư mục data cạnh EXE (đường dẫn tiếng Việt + khoảng trắng), atomic save + .prev, backup,
file cấu hình tách riêng, giữ dữ liệu/Theme sau khi khởi động lại, khóa ghi giữa 2 tiến trình,
commandAllowList chặn lệnh ngoài danh sách, chặn ký tự nguy hiểm trong đường dẫn.

Usage: python native_win_test.py <portable_dir>
"""
import sys, os, json, shutil, subprocess, time, socket, tempfile
from playwright.sync_api import sync_playwright

src = os.path.abspath(sys.argv[1])
base = os.path.join(tempfile.gettempdir(), "T17 Thử nghiệm", "Ứng dụng v3.15")
shutil.rmtree(os.path.dirname(base), ignore_errors=True)
shutil.copytree(src, base)
exe = os.path.join(base, "T17Timeline.exe")
results = []
def check(name, ok, info=""):
    results.append((name, bool(ok)))
    print(("PASS " if ok else "FAIL ") + name + (f" — {info}" if info != "" else ""), flush=True)

def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p

def start(port):
    return subprocess.Popen([exe, "--mode=cloud", f"--port={port}", "--logging-enabled=false"], cwd=os.path.dirname(base))

def wait(pg, expr, timeout=30):
    end = time.time() + timeout
    while time.time() < end:
        try:
            if pg.evaluate(expr): return True
        except Exception:
            pass
        time.sleep(0.2)
    raise TimeoutError(expr)

T = "globalThis.__T17"
def open_app(p, port):
    b = p.chromium.launch(channel="msedge", headless=True)
    pg = b.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("dialog", lambda d: d.accept())
    for _ in range(50):
        try:
            pg.goto(f"http://127.0.0.1:{port}/", timeout=3000); break
        except Exception:
            time.sleep(0.3)
    wait(pg, f"{T} && {T}.ready && {T}.Instance.settled", 40)
    return b, pg, errs

with sync_playwright() as p:
    port = free_port(); proc = start(port)
    try:
        b, pg, errs = open_app(p, port)
        mode = pg.evaluate(f"[{T}.Store.mode,{T}.Store.native,{T}.Store.dir,{T}.Store.dataLocation,globalThis.NL_VERSION]")
        print("store:", mode)
        check("Store dùng file JSON (native)", mode[0] == "file" and mode[1], mode)
        data_dir = os.path.join(base, "data")
        check("data\\ nằm cạnh EXE (đường dẫn tiếng Việt, khoảng trắng)", os.path.isdir(data_dir) and mode[3] == "portable", data_dir)
        pg.evaluate(f"""()=>{{const {{Data,App}}={T};Data.upsert(Data.sanitize({{id:'w1',title:'Tờ trình Ứng dụng',date_tag:'05/12/2026',tags:['Thử'],group:'Nhóm'}}));App.refresh();}}""")
        pg.evaluate(f"{T}.Store.flushAll()"); time.sleep(0.8)
        f = os.path.join(data_dir, "t17_data.json")
        ok = os.path.isfile(f) and any(n["id"] == "w1" for n in json.load(open(f, encoding="utf-8"))["notes"])
        check("Atomic save ghi t17_data.json", ok)
        pg.evaluate(f"""()=>{{const {{Data,App}}={T};Data.upsert(Data.sanitize({{id:'w2',title:'Quyết định',date_tag:'06/12/2026'}}));App.refresh();}}""")
        pg.evaluate(f"{T}.Store.flushAll()"); time.sleep(0.8)
        check("Giữ bản tốt trước đó t17_data.json.prev", os.path.isfile(f + ".prev"))
        check("Không để lại file tạm", not [x for x in os.listdir(data_dir) if ".tmp-" in x], os.listdir(data_dir))
        check("Backup tự động trong data\\backups", any(x.startswith("t17_data_") for x in os.listdir(os.path.join(data_dir, "backups"))))
        pg.evaluate(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize({{...A.cfg,enabled:true,theme:'modernNight'}});A.apply();}}")
        pg.evaluate(f"{T}.Portable.flushPrefs()"); time.sleep(0.8)
        check("Cấu hình theme_settings.json", os.path.isfile(os.path.join(data_dir, "theme_settings.json")) and "modernNight" in open(os.path.join(data_dir, "theme_settings.json"), encoding="utf-8").read())
        # commandAllowList: lệnh ngoài danh sách bị chặn
        blocked = pg.evaluate("Neutralino.os.execCommand('whoami').then(()=>'ran',e=>e.code||String(e))")
        check("commandAllowList chặn lệnh ngoài danh sách", blocked != "ran", blocked)
        inj = pg.evaluate(f"{T}.U.safeLocalPath('C:\\\\Windows\\\" & calc')")
        check("Chặn ký tự nguy hiểm trong đường dẫn", inj == "", inj)
        st = pg.evaluate("Neutralino.filesystem.getStats(" + json.dumps(base) + ").then(s=>s.isDirectory)")
        check("getStats đường dẫn Unicode", st is True)
        # Khóa ghi: tiến trình thứ hai cùng thư mục dữ liệu
        port2 = free_port(); proc2 = start(port2)
        try:
            b2 = p.chromium.launch(channel="msedge", headless=True); pg2 = b2.new_page(); pg2.on("dialog", lambda d: d.accept())
            for _ in range(50):
                try: pg2.goto(f"http://127.0.0.1:{port2}/", timeout=3000); break
                except Exception: time.sleep(0.3)
            wait(pg2, "document.querySelector('.instance-overlay') || (globalThis.__T17 && __T17.Instance.settled)", 40)
            conflict = pg2.evaluate("!!document.querySelector('.instance-overlay')")
            check("Tiến trình thứ hai bị chặn quyền ghi (hiện hộp chọn)", conflict)
            if conflict:
                pg2.click(".instance-overlay [data-c=view]"); time.sleep(0.5)
                check("Tiến trình thứ hai mở chế độ chỉ xem", pg2.evaluate(f"{T}.Store.readOnly===true"))
            b2.close()
        finally:
            proc2.kill()
        check("Không có lỗi JavaScript", not errs, errs[:3])
        pg.evaluate(f"{T}.Instance.release()"); b.close()
    finally:
        proc.kill(); proc.wait(10)
    time.sleep(1)
    # Khởi động lại: dữ liệu + theme giữ nguyên
    port = free_port(); proc = start(port)
    try:
        b, pg, errs = open_app(p, port)
        check("Sau khởi động lại: note còn nguyên", pg.evaluate(f"{T}.Data.notes.some(n=>n.id==='w1')&&{T}.Data.notes.some(n=>n.id==='w2')"))
        check("Sau khởi động lại: theme giữ nguyên", pg.evaluate(f"{T}.Appearance.cfg.theme==='modernNight' && {T}.Appearance.cfg.enabled"))
        b.close()
    finally:
        proc.kill(); proc.wait(10)
    # Database hỏng: không ghi đè, khôi phục từ .prev
    open(os.path.join(base, "data", "t17_data.json"), "w", encoding="utf-8").write("{hỏng")
    port = free_port(); proc = start(port)
    try:
        b, pg, errs = open_app(p, port)
        rec = pg.evaluate(f"[{T}.Store.recoveredFrom,{T}.Data.notes.length]")
        check("DB hỏng: tự khôi phục từ bản tốt trước đó", bool(rec[0]) and rec[1] >= 1, rec)
        check("DB hỏng: giữ lại bản hỏng trong backups", any("corrupt" in x for x in os.listdir(os.path.join(base, "data", "backups"))))
        b.close()
    finally:
        proc.kill(); proc.wait(10)

fails = [r for r in results if not r[1]]
print(f"\n{len(results)-len(fails)}/{len(results)} passed")
sys.exit(1 if fails else 0)
