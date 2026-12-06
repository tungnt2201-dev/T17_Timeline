"""Kiểm thử logic lưu trữ Native (Store/Portable) bằng Neutralino giả lập trong trình duyệt.

Không thay thế kiểm thử EXE thật (native_win_test.py); dùng để kiểm tra nhanh trên Linux/CI:
atomic save + .prev, tách file cấu hình, chuyển ui_prefs.json cũ, DB hỏng → khôi phục, ghi lỗi giữ DB cũ,
khóa ghi, thư mục data không ghi được → hỏi người dùng, chặn lệnh / đường dẫn nguy hiểm.
Usage: python -I mock_native_test.py <html>
"""
import sys, os, json, http.server, threading, functools
from playwright.sync_api import sync_playwright

html = os.path.abspath(sys.argv[1])
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
APP = "C:/T17 Thử nghiệm/Ứng dụng"

MOCK = r"""
(()=>{
 const seed = %SEED%;
 const files = new Map(Object.entries(seed.files||{}));
 const dirs = new Set(seed.dirs||[]);
 const calls = []; globalThis.__mock = {files, dirs, calls, failWrite: seed.failWrite||null, readonlyDirs: seed.readonlyDirs||[], dialogs: seed.dialogs||{}};
 const norm = p => String(p).replace(/\\/g,'/').replace(/\/+$/,'');
 const parent = p => norm(p).replace(/\/[^\/]*$/,'');
 const err = (code,msg) => Object.assign(new Error(msg||code),{code});
 const ro = p => __mock.readonlyDirs.some(d => norm(p).startsWith(norm(d)));
 const mkParents = p => { let d = parent(p); while (d && !dirs.has(d)) { dirs.add(d); d = parent(d); } };
 Object.assign(globalThis, {NL_OS:'Windows', NL_PATH:'%APP%', NL_CWD:'%APP%', NL_PORT:1, NL_TOKEN:'t', NL_PID:4242, NL_VERSION:'6.11.0', NL_CVERSION:'6.11.0'});
 globalThis.Neutralino = {
  init(){ setTimeout(()=>this._ready&&this._ready(),0); },
  events:{ on(ev,fn){ if(ev==='ready') Neutralino._ready=fn; return Promise.resolve(); } },
  app:{ exit(){ calls.push(['exit']); return Promise.resolve(); } },
  clipboard:{ writeText(t){ calls.push(['clip',t]); return Promise.resolve(); } },
  window:{},
  os:{
   getEnv(n){ return Promise.resolve(n==='COMPUTERNAME'?'PC-TEST':''); },
   getPath(n){ return Promise.resolve(n==='data'?'C:/Users/u/AppData/Roaming':'C:/Users/u'); },
   execCommand(c){ calls.push(['exec',c]); const prog=c.trim().split(/\s+/)[0]; if(!['explorer.exe','tasklist','ps'].includes(prog)) return Promise.reject(err('NE_OS_CMDNALW')); const m=c.match(/PID eq (\d+)/); if(m && (seed.alivePids||[]).includes(Number(m[1]))) return Promise.resolve({stdOut:'"t17timeline.exe","'+m[1]+'","Console","1","50,000 K"\r\n',exitCode:0}); return Promise.resolve({stdOut:'INFO: No tasks are running which match the specified criteria.\r\n',exitCode:0}); },
   open(u){ calls.push(['open',u]); return Promise.resolve(); },
   showOpenDialog(){ return Promise.resolve(__mock.dialogs.open||[]); },
   showSaveDialog(){ return Promise.resolve(__mock.dialogs.save||''); },
   showFolderDialog(){ return Promise.resolve(__mock.dialogs.folder||''); }
  },
  filesystem:{
   async getStats(p){ p=norm(p); if(files.has(p)) return {isFile:true,isDirectory:false,size:files.get(p).length,modifiedAt:1}; if(dirs.has(p)) return {isFile:false,isDirectory:true,size:0,modifiedAt:1}; throw err('NE_FS_NOPATHE'); },
   async createDirectory(p){ p=norm(p); if(ro(p)) throw err('NE_FS_DIRCRER'); mkParents(p+'/x'); dirs.add(p); },
   async readFile(p){ p=norm(p); if(!files.has(p)) throw err('NE_FS_FILRDER'); return files.get(p); },
   async readBinaryFile(p){ p=norm(p); if(!files.has(p)) throw err('NE_FS_FILRDER'); return new TextEncoder().encode(files.get(p)).buffer; },
   async writeFile(p,d){ p=norm(p); if(ro(p)) throw err('NE_FS_FILWRER','read-only'); if(__mock.failWrite && new RegExp(__mock.failWrite).test(p)) throw err('NE_FS_FILWRER','disk full'); if(!dirs.has(parent(p))) throw err('NE_FS_FILWRER','no dir'); files.set(p,String(d)); },
   async writeBinaryFile(p,d){ return this.writeFile(p,'[binary]'); },
   async remove(p){ p=norm(p); if(!files.delete(p)&&!dirs.delete(p)) throw err('NE_FS_RMDIRER'); },
   async copy(a,b){ a=norm(a);b=norm(b); if(!files.has(a)) throw err('NE_FS_COPYERR'); if(ro(b)) throw err('NE_FS_COPYERR'); files.set(b,files.get(a)); },
   async move(a,b){ a=norm(a);b=norm(b); if(!files.has(a)) throw err('NE_FS_MOVEERR'); if(ro(b)) throw err('NE_FS_MOVEERR'); files.set(b,files.get(a)); files.delete(a); calls.push(['move',a,b]); },
   async readDirectory(p){ p=norm(p); const out=[]; for(const f of files.keys()) if(parent(f)===p) out.push({entry:f.slice(p.length+1),type:'FILE'}); for(const d of dirs) if(parent(d)===p) out.push({entry:d.slice(p.length+1),type:'DIRECTORY'}); return out; }
  }
 };
})();
"""

results = []
def check(name, ok, info=""):
    results.append((name, bool(ok))); print(("PASS " if ok else "FAIL ") + name + (f" — {info}" if info != "" else ""), flush=True)

def wait(pg, expr, timeout=20):
    import time
    end = time.time() + timeout
    while time.time() < end:
        try:
            if pg.evaluate(expr): return True
        except Exception: pass
        pg.wait_for_timeout(100)
    raise TimeoutError(expr)

T = "globalThis.__T17"
def boot(b, seed, dialogs=None):
    ctx = b.new_context(); pg = ctx.new_page(); errs = []; msgs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    def dlg(d):
        msgs.append(d.message)
        ans = (dialogs or {}).get(d.type, True)
        d.accept() if ans else d.dismiss()
    pg.on("dialog", dlg)
    pg.add_init_script(MOCK.replace("%SEED%", json.dumps(seed, ensure_ascii=False)).replace("%APP%", APP))
    pg.goto(url); wait(pg, f"{T} && {T}.ready && {T}.Instance.settled")
    return ctx, pg, errs, msgs

def dump(pg): return pg.evaluate("({files:Object.fromEntries(__mock.files),dirs:[...__mock.dirs]})")
D = APP + "/data"
with sync_playwright() as p:
    b = p.chromium.launch(**({"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}), args=["--no-sandbox"])
    # 1) Lần chạy đầu: thư mục data cạnh EXE, cấu hình cũ ui_prefs.json được tách file
    legacy = {"ls:t17timeline_appearance_v315": json.dumps({"settings": {"enabled": True, "theme": "paper"}, "presets": {}}), "ls:t17timeline_stability_v315": json.dumps({"idle": False}), "ls:t17timeline_excel_source_v1": json.dumps({"id": "src1", "mode": "native", "path": "I:/x.xlsx", "name": "x.xlsx"}), "ls:t17timeline_excel_source_v1_snapshot": json.dumps({"id": "other"}), "cardBoundsV315": {"mode": "default"}}
    seed = {"dirs": [APP, D], "files": {D + "/ui_prefs.json": json.dumps(legacy)}}
    ctx, pg, errs, msgs = boot(b, seed)
    st = pg.evaluate(f"[{T}.Store.mode,{T}.Store.dir,{T}.Store.dataLocation]")
    check("Store native, data cạnh EXE", st[0] == "file" and st[1] == D and st[2] == "portable", st)
    pg.evaluate(f"{T}.Portable.flushPrefs()"); fs = dump(pg)["files"]
    check("Chuyển ui_prefs.json → file cấu hình tách riêng", all(D + "/" + f in fs for f in ["theme_settings.json", "performance_settings.json", "excel_sources.json", "preferences.json", "cache/excel_snapshot.json"]) and D + "/ui_prefs.migrated.json" in fs, sorted(k.replace(D + "/", "") for k in fs))
    check("Theme cũ được áp dụng sau chuyển", pg.evaluate(f"{T}.Appearance.cfg.theme==='paper' && {T}.Appearance.cfg.enabled"))
    check("Snapshot Excel không nằm trong preferences.json", "_snapshot" not in fs.get(D + "/preferences.json", "") and "paper" in fs[D + "/theme_settings.json"])
    # 2) Atomic save + .prev
    pg.evaluate(f"()=>{{const {{Data,App}}={T};Data.upsert(Data.sanitize({{id:'a1',title:'Note A',date_tag:'01/12/2026'}}));App.refresh();}}")
    pg.evaluate(f"{T}.Store.flushAll()")
    pg.evaluate(f"()=>{{const {{Data,App}}={T};Data.upsert(Data.sanitize({{id:'a2',title:'Note B',date_tag:'02/12/2026'}}));App.refresh();}}")
    pg.evaluate(f"{T}.Store.flushAll()")
    fs = dump(pg)["files"]
    main = json.loads(fs[D + "/t17_data.json"]); prev = json.loads(fs[D + "/t17_data.json.prev"])
    check("Atomic save: file chính có note mới", {n["id"] for n in main["notes"]} >= {"a1", "a2"})
    check("Atomic save: .prev là bản trước đó", {n["id"] for n in prev["notes"]} == {"a1"})
    check("Atomic save: ghi qua file tạm rồi rename", any(c[0] == "move" and ".tmp-" in c[1] and c[2] == D + "/t17_data.json" for c in pg.evaluate("__mock.calls")))
    check("Không để lại file tạm", not [k for k in fs if ".tmp-" in k])
    check("Backup đầu phiên", any(k.startswith(D + "/backups/t17_data_") for k in fs))
    # 3) Ghi lỗi: database cũ nguyên vẹn
    pg.evaluate("__mock.failWrite='t17_data\\\\.json\\\\.tmp'")
    before = dump(pg)["files"][D + "/t17_data.json"]
    pg.evaluate(f"()=>{{const {{Data,App}}={T};Data.upsert(Data.sanitize({{id:'a3',title:'Note C',date_tag:'03/12/2026'}}));App.refresh();}}")
    pg.evaluate(f"{T}.Store.flush()"); pg.wait_for_timeout(300)
    check("Ghi lỗi: DB cũ giữ nguyên, trạng thái lỗi", dump(pg)["files"][D + "/t17_data.json"] == before and pg.evaluate(f"{T}.Store.dirty===true") and any("database cũ vẫn nguyên vẹn" in m for m in msgs))
    pg.evaluate("__mock.failWrite=null"); pg.evaluate(f"{T}.Store.flushAll()")
    check("Ghi lại thành công sau khi hết lỗi", "a3" in dump(pg)["files"][D + "/t17_data.json"])
    # 4) Chặn lệnh / đường dẫn
    r = pg.evaluate(f"(async()=>{{const U={T}.U;await U.openLocalPath('C:\\\\HoSo\\\\run.bat');await U.openNative('javascript:alert(1)',false);await U.openNative('https://example.com',false);await U.openLocalPath('C:\\\\a%TEMP%\\\\b');return __mock.calls.filter(c=>c[0]==='exec'||c[0]==='open');}})()")
    check("Không chạy .bat; không mở javascript:; mở https; chặn %", not any(c[0] == "open" and str(c[1]).endswith("run.bat") for c in r) and not any("javascript" in str(c) for c in r) and any(c == ["open", "https://example.com/"] for c in r) and not any("%TEMP%" in str(c) for c in r), r)
    r = pg.evaluate(f"(async()=>{{__mock.files.set('{APP}/HoSo/Gói 1/a.pdf','x');__mock.dirs.add('{APP}/HoSo');__mock.dirs.add('{APP}/HoSo/Gói 1');__mock.calls.length=0;await {T}.U.openLocalPath('.\\\\HoSo\\\\Gói 1');return __mock.calls;}})()")
    check("Đường dẫn tương đối tiếng Việt mở bằng os.open", any(c[0] == "open" and "HoSo" in c[1] and "Gói 1" in c[1] for c in r), r)
    # 5) Dữ liệu & sao lưu: khôi phục backup
    pg.evaluate(f"{T}.Portable.showDataPanel()"); pg.wait_for_timeout(300)
    check("Panel hiển thị đường dẫn database", "t17_data.json" in pg.evaluate("document.querySelector('#dcBody').textContent"))
    pg.evaluate(f"{T}.Instance.release()"); snap = dump(pg); ctx.close()
    check("Thoát sạch: gỡ khóa ghi", D + "/.t17.lock" not in snap["files"])
    # 6) Khởi động lại: dữ liệu + cấu hình còn
    ctx, pg, errs, msgs = boot(b, snap)
    check("Khởi động lại: note còn", pg.evaluate(f"['a1','a2','a3'].every(id=>{T}.Data.notes.some(n=>n.id===id))"))
    check("Khởi động lại: theme còn", pg.evaluate(f"{T}.Appearance.cfg.theme==='paper'"))
    check("Khởi động lại: nguồn Excel còn", pg.evaluate(f"{T}.ExcelSourceManager.config?.id==='src1'"))
    check("Khóa ghi data/.t17.lock", D + "/.t17.lock" in dump(pg)["files"])
    snap = dump(pg); ctx.close()
    # 6b) Crash để lại khóa cũ (>15 s, PID không còn) → tự lấy lại quyền ghi
    lk = json.loads(snap["files"][D + "/.t17.lock"]); lk["ts"] -= 60000; snap["files"][D + "/.t17.lock"] = json.dumps(lk)
    ctx, pg, errs, msgs = boot(b, snap)
    check("Khóa sót sau crash tự hết hạn", pg.evaluate(f"{T}.Instance.owner && !{T}.Store.readOnly"))
    pg.evaluate(f"{T}.Instance.release()"); snap = dump(pg); ctx.close()
    # 6c) Crash rồi mở lại NGAY (khóa còn mới), cùng máy, PID cũ không còn chạy → lấy quyền ghi ngay
    lk = json.loads(snap["files"][D + "/.t17.lock"]) if D + "/.t17.lock" in snap["files"] else {"id": "old"}
    snap["files"][D + "/.t17.lock"] = json.dumps({"id": "crashed", "ts": 9999999999999, "pid": 777, "machine": "PC-TEST"})
    ctx, pg, errs, msgs = boot(b, snap)
    check("Crash vừa xong, cùng máy, PID đã tắt: lấy quyền ghi ngay", pg.evaluate(f"{T}.Instance.owner && !{T}.Store.readOnly"))
    pg.evaluate(f"{T}.Instance.release()"); snap = dump(pg); ctx.close()
    # 6d) Khóa mới của MÁY KHÁC (ổ mạng dùng chung) → không giành quyền dù PID không thấy trên máy này
    s2 = dict(snap); s2["files"] = dict(snap["files"]); s2["files"][D + "/.t17.lock"] = json.dumps({"id": "remote", "ts": 9999999999999, "pid": 777, "machine": "PC-KHAC"})
    ctx = b.new_context(); pg = ctx.new_page(); pg.on("dialog", lambda d: d.accept())
    pg.add_init_script(MOCK.replace("%SEED%", json.dumps(s2, ensure_ascii=False)).replace("%APP%", APP))
    pg.goto(url); wait(pg, "!!document.querySelector('.instance-overlay')")
    check("Khóa của máy khác vẫn được tôn trọng", True)
    ctx.close()
    # 6e) Cùng máy, PID còn chạy → bị chặn
    s3 = dict(snap); s3["files"] = dict(snap["files"]); s3["alivePids"] = [888]; s3["files"][D + "/.t17.lock"] = json.dumps({"id": "live", "ts": 9999999999999, "pid": 888, "machine": "PC-TEST"})
    ctx = b.new_context(); pg = ctx.new_page(); pg.on("dialog", lambda d: d.accept())
    pg.add_init_script(MOCK.replace("%SEED%", json.dumps(s3, ensure_ascii=False)).replace("%APP%", APP))
    pg.goto(url); wait(pg, "!!document.querySelector('.instance-overlay')")
    check("Cùng máy, tiến trình còn chạy: chặn quyền ghi", True)
    ctx.close()
    # 7) DB hỏng → khôi phục từ .prev, giữ bản hỏng
    snap["files"][D + "/t17_data.json"] = "{hỏng"
    snap["files"].pop(D + "/.t17.lock", None)
    ctx, pg, errs, msgs = boot(b, snap)
    rec = pg.evaluate(f"[{T}.Store.recoveredFrom,{T}.Data.notes.length,{T}.Store.readOnly]")
    fs = dump(pg)["files"]
    check("DB hỏng: khôi phục từ t17_data.json.prev", rec[0] == "t17_data.json.prev" and rec[1] >= 2 and not rec[2], rec)
    check("DB hỏng: giữ bản hỏng trong backups", any("t17_data_corrupt_" in k for k in fs))
    ctx.close()
    # 8) DB hỏng và không có bản tốt → chỉ xem, không ghi đè
    seed = {"dirs": [APP, D, D + "/backups"], "files": {D + "/t17_data.json": "{hỏng"}}
    ctx, pg, errs, msgs = boot(b, seed)
    check("DB hỏng không có backup: mở chỉ xem", pg.evaluate(f"{T}.Store.readOnly===true"))
    pg.evaluate(f"()=>{{const {{Data,App}}={T};Data.upsert(Data.sanitize({{id:'x',title:'x',date_tag:'01/12/2026'}}));}}"); pg.evaluate(f"{T}.Store.flush()"); pg.wait_for_timeout(200)
    check("DB hỏng không có backup: file hỏng không bị ghi đè", dump(pg)["files"][D + "/t17_data.json"] == "{hỏng")
    ctx.close()
    # 9) Thiếu DB nhưng có backup → hỏi khôi phục
    seed = {"dirs": [APP, D, D + "/backups"], "files": {D + "/backups/t17_data_20261201_101010.json": json.dumps({"schemaVersion": 7, "notes": [{"id": "r1", "title": "Từ backup", "date_tag": "01/12/2026"}]})}}
    ctx, pg, errs, msgs = boot(b, seed)
    pg.wait_for_timeout(1500)
    check("Thiếu DB: hỏi khôi phục từ backup", any("Không thấy file database" in m for m in msgs), msgs[-1:] if msgs else "")
    ctx.close()
    # 10) Thư mục cạnh EXE chỉ đọc → hỏi, dùng AppData khi đồng ý
    seed = {"dirs": [APP], "files": {}, "readonlyDirs": [APP]}
    ctx, pg, errs, msgs = boot(b, seed)
    st = pg.evaluate(f"[{T}.Store.dir,{T}.Store.dataLocation]")
    check("Không ghi được cạnh EXE: hỏi rồi dùng AppData", any("Không có quyền ghi" in m for m in msgs) and st[0].startswith("C:/Users/u/AppData/Roaming/T17Timeline/data") and st[1] == "appdata", st)
    check("Ghi nhớ lựa chọn thư mục dữ liệu", "C:/Users/u/AppData/Roaming/T17Timeline/portable_location.json" in dump(pg)["files"])
    pg.evaluate(f"{T}.Instance.release()"); snap = dump(pg); snap["readonlyDirs"] = [APP]; ctx.close()
    ctx, pg, errs, msgs = boot(b, snap)
    check("Lần sau dùng lựa chọn đã đồng ý, không hỏi lại", not any("Không có quyền ghi" in m for m in msgs) and pg.evaluate(f"{T}.Store.dataLocation")=="appdata", [pg.evaluate(f"[{T}.Store.dir,{T}.Store.dataLocation]"), msgs[:2]])
    ctx.close()
    # 11) Hai cửa sổ cùng thư mục: cửa sổ sau bị chặn quyền ghi
    seed = {"dirs": [APP, D], "files": {D + "/.t17.lock": json.dumps({"id": "other", "ts": 9999999999999, "pid": 1})}}
    ctx = b.new_context(); pg = ctx.new_page(); pg.on("dialog", lambda d: d.accept())
    pg.add_init_script(MOCK.replace("%SEED%", json.dumps(seed)).replace("%APP%", APP).replace("Date.now()", "Date.now()"))
    pg.goto(url); wait(pg, "!!document.querySelector('.instance-overlay')")
    pg.click(".instance-overlay [data-c=view]"); wait(pg, f"{T}.Instance.settled")
    check("Khóa đang hoạt động: cửa sổ thứ hai chỉ xem", pg.evaluate(f"{T}.Store.readOnly===true && !{T}.Instance.owner"))
    ctx.close()
    # 12) Schema 7 → 8 trên file: sao lưu bản gốc nguyên văn vào backups/, không ghi đè DB khi chỉ mở
    raw7 = json.dumps({"schemaVersion": 7, "notes": [{"id": "s1", "title": "Có ngày", "date_tag": "17/10/2026"}, {"id": "s2", "title": "Giữ chỗ", "date_tag": "01/01/1990"}]}, ensure_ascii=False)
    seed = {"dirs": [APP, D, D + "/backups"], "files": {D + "/t17_data.json": raw7}}
    ctx, pg, errs, msgs = boot(b, seed); pg.wait_for_timeout(400)
    fs = dump(pg)["files"]
    bk = [k for k in fs if k.startswith(D + "/backups/before_schema8_")]
    check("Schema 8 (file): sao lưu bản gốc nguyên văn vào backups/", len(bk) == 1 and fs[bk[0]] == raw7, sorted(k.replace(D + "/", "") for k in fs))
    check("Schema 8 (file): DB gốc chưa bị ghi khi chỉ mở app", fs[D + "/t17_data.json"] == raw7)
    check("Schema 8 (file): note giữ chỗ → Chưa xếp lịch", pg.evaluate(f"{T}.Data.notes.find(n=>n.id==='s2').time.kind") == "UNSCHEDULED")
    pg.evaluate(f"{T}.Portable.flushPrefs()"); pg.evaluate(f"{T}.Instance.release()"); snap = dump(pg); ctx.close()
    ctx, pg, errs, msgs = boot(b, snap); pg.wait_for_timeout(400)
    check("Schema 8 (file): mở lại không tạo thêm bản sao lưu", len([k for k in dump(pg)["files"] if k.startswith(D + "/backups/before_schema8_")]) == 1)
    pg.evaluate(f"()=>{{const {{Data}}={T};Data.upsert(Data.sanitize({{id:'s3',title:'Mới',date_tag:'18/10/2026'}}));}}"); pg.evaluate(f"{T}.Store.flushAll()")
    check("Schema 10 (file): lần lưu sau ghi schemaVersion 10", json.loads(dump(pg)["files"][D + "/t17_data.json"])["schemaVersion"] == 10)
    ctx.close()
    b.close()
srv.shutdown()
fails = [r for r in results if not r[1]]
print(f"\n{len(results)-len(fails)}/{len(results)} passed")
sys.exit(1 if fails else 0)
