"""PR-01 – Time Core (schema 8): nâng cấp dữ liệu cũ, khung soạn thảo, culling khoảng dài, nhập Excel thường.

Dùng: python3 -I tests/schema8_test.py <html>
TC01 (migration), TC02 (hiển thị/tính ngày qua giao diện), một phần TC04 (khoảng giao viewport), TC14 (import thường).
"""
import sys, os, json, http.server, threading, functools
from playwright.sync_api import sync_playwright

html = os.path.abspath(sys.argv[1])
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T = "globalThis.__T17"
ok = bad = 0
def chk(name, cond, info=""):
    global ok, bad
    print(("PASS " if cond else "FAIL ") + name, "" if cond else info); ok += bool(cond); bad += not cond

def note(i, date, **kw):
    n = {"id": f"m-{i:03d}", "title": f"Văn bản {i}", "content": "", "tags": ["Mẫu"], "group": "", "date_tag": date,
         "created_at": "08:00 01/10/2026", "links": [], "text_color": "#25313d", "background_color": "#f2f8fc", "font_size": 13, "transparency": 0, "fields": {}}
    n.update(kw); return n

LEGACY = {"schemaVersion": 7, "notes": [
    note(1, "17/10/2026"), note(2, "01/01/1990"), note(3, "10/2026"), note(4, "quý 4/2026"), note(5, "29/02/2028"), note(6, "02/11/2026")],
    "relations": [{"id": "r1", "fromId": "m-001", "toId": "m-006", "type": "Căn cứ", "note": ""},
                  {"id": "r2", "fromId": "m-002", "toId": "m-006", "type": "Căn cứ", "note": ""}],
    "tagStyles": {}, "rules": [], "ruleSettings": {"holidays": []}, "fieldDefs": []}
RAW = json.dumps(LEGACY, ensure_ascii=False)

def wait_ready(pg):
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): return
        except Exception: pass
        pg.wait_for_timeout(100)

with sync_playwright() as p:
    b = p.chromium.launch(**({"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}), args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 1440, "height": 860})
    pg = ctx.new_page(); errs = []; dialogs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("dialog", lambda d: (dialogs.append(d.message), d.accept()))
    pg.goto(url); wait_ready(pg)
    key = pg.evaluate(f"{T}.Data.KEY")
    pg.evaluate("([k,v])=>{localStorage.clear();localStorage.setItem(k,v);}", [key, RAW])
    pg.reload(); wait_ready(pg); pg.wait_for_timeout(400)

    # ---- TC01: migration schema 7 → 8
    st = pg.evaluate(f"()=>{{const D={T}.Data;return {{ids:D.notes.map(n=>n.id),ver:D.schemaVersion,t:Object.fromEntries(D.notes.map(n=>[n.id,{{...n.time,dt:n.date_tag}}])),rels:D.relations.map(r=>r.id)}}}}")
    chk("schema 10 sau khi nạp dữ liệu schema 7 (nâng qua 8)", st["ver"] == 10, st["ver"])
    chk("giữ nguyên ID và thứ tự", st["ids"] == [f"m-{i:03d}" for i in range(1, 7)], st["ids"])
    chk("giữ nguyên quan hệ", st["rels"] == ["r1", "r2"], st["rels"])
    t = st["t"]
    chk("ngày thường → POINT, date_tag giữ", t["m-001"]["kind"] == "POINT" and t["m-001"]["start"] == "2026-10-17" and t["m-001"]["dt"] == "17/10/2026", t["m-001"])
    chk("01/01/1990 → Chưa xếp lịch + cờ ngày giữ chỗ", t["m-002"]["kind"] == "UNSCHEDULED" and t["m-002"].get("legacyPlaceholder") is True and t["m-002"]["dt"] == "", t["m-002"])
    chk("10/2026 → precision tháng, không bịa ngày 01", t["m-003"]["precision"] == "month" and t["m-003"]["start"] == "2026-10" and t["m-003"]["dt"] == "", t["m-003"])
    chk("ngày không hiểu → giữ chuỗi gốc", t["m-004"]["kind"] == "UNSCHEDULED" and t["m-004"].get("raw") == "quý 4/2026", t["m-004"])
    chk("29/02/2028 giữ nguyên", t["m-005"]["start"] == "2028-02-29")
    bk = pg.evaluate("localStorage.getItem('t17timeline_backup_schema7')")
    chk("sao lưu bản gốc NGUYÊN VĂN (byte)", bk == RAW)
    chk("chưa ghi đè dữ liệu gốc khi chỉ mở app", pg.evaluate(f"localStorage.getItem('{key}')") == RAW)
    rep = pg.evaluate(f"{T}.TimeMigration?.report")
    chk("báo cáo migration: 2 chưa xếp lịch, 1 giữ chỗ, 1 không hiểu, 1 tháng", rep and rep["unscheduled"] == 2 and rep["placeholder"] == 1 and rep["unparsed"] == 1 and rep["month"] == 1, rep)
    s1 = pg.evaluate(f"{T}.Data.serialize()")
    pg.reload(); wait_ready(pg); pg.wait_for_timeout(300)
    chk("mở lại lần 2 cho cùng kết quả (lũy đẳng)", pg.evaluate(f"{T}.Data.serialize()") == s1)
    o = json.loads(s1)
    pg.evaluate(f"o=>{{const D={T}.Data;D.replace(o.notes,o.relations,o.tagStyles,o.relationTypes,o.rules,o.ruleSettings,o.fieldDefs);}}", o)
    chk("schema 8 → serialize → replace giống hệt", pg.evaluate(f"{T}.Data.serialize()") == s1)

    # ---- Timeline: trục không còn kéo về 1990; tháng vẫn được vẽ; chưa xếp lịch không vẽ
    pg.evaluate(f"()=>{{{T}.App.refresh();{T}.Timeline.fitAll();}}"); pg.wait_for_timeout(200)
    mind0 = pg.evaluate(f"{T}.Timeline.minDate.getFullYear()")
    mind = pg.evaluate(f"{T}.Timeline.minDate.getFullYear()")
    chk("trục thời gian bắt đầu năm 2026 (không phải 1990)", mind == 2026, mind)
    chk("4 note được vẽ (2 chưa xếp lịch bị loại)", pg.evaluate(f"{T}.Timeline.layout.length") == 4)
    chk("nút Chưa xếp lịch hiện số 2", "2" in pg.inner_text("#btnUnscheduled"), pg.inner_text("#btnUnscheduled"))
    pg.click("#btnUnscheduled"); pg.wait_for_timeout(150)
    pop = pg.inner_text("#unscheduledPop")
    chk("hộp Chưa xếp lịch liệt kê cả hai note + lý do", "Văn bản 2" in pop and "Văn bản 4" in pop and "quý 4/2026" in pop, pop)
    pg.click("#unscheduledPop [data-open='m-004']"); pg.wait_for_timeout(150)
    chk("bấm mục → mở khung soạn thảo với chuỗi gốc", pg.input_value("#fDate") == "quý 4/2026")
    pg.evaluate(f"()=>{{const T={T}.Timeline;T.pxDay=8;T.rebuild();T.focusNote?.('m-003',false);}}"); pg.wait_for_timeout(150)
    meta3 = pg.evaluate("document.querySelector('.note-card[data-id=\"m-003\"] .note-meta')?.textContent||''")
    chk("thẻ tháng hiển thị 'Tháng 10/2026'", "Tháng 10/2026" in meta3, meta3)
    rr = pg.evaluate(f"()=>{{const R={T}.RuleEngine;R.evaluate?.();return (R.issues||[]).map(i=>i.noteIds||[]).flat()}}")
    chk("Rule Engine không báo lỗi cho note chưa xếp lịch", "m-002" not in rr, rr)

    # ---- Khung soạn thảo: tạo khoảng thời gian
    pg.evaluate(f"{T}.Editor.new()")
    pg.fill("#fTitle", "Thi công gói XL (thử)"); pg.fill("#fDate", "27/10/2026")
    pg.select_option("#fTimeKind", "DURATION")
    chk("chọn Khoảng thời gian → hiện ô Ngày kết thúc", pg.is_visible("#fDateEnd"))
    pg.fill("#fDateEnd", "30/10/2026"); pg.wait_for_timeout(100)
    chk("dòng mô tả: 27/10/2026 → 30/10/2026 · 4 ngày", "4 ngày" in pg.inner_text("#fTimeInfo"), pg.inner_text("#fTimeInfo"))
    pg.click("#btnSave"); pg.wait_for_timeout(250)
    d = pg.evaluate(f"()=>{{const n={T}.Data.notes.find(x=>x.title==='Thi công gói XL (thử)');return n&&{{...n.time,dt:n.date_tag,id:n.id}}}}")
    chk("lưu DURATION 27/10–30/10, date_tag = ngày bắt đầu", d and d["kind"] == "DURATION" and d["start"] == "2026-10-27" and d["end"] == "2026-10-30" and d["dt"] == "27/10/2026", d)
    w = pg.evaluate(f"()=>{{const T={T}.Timeline,it=T.itemMap.get('{d['id'] if d else ''}');return it?it.w/T.pxDay:null}}")
    chk("độ dài logic trên trục = 4 ngày (endExclusive)", w is not None and abs(w - 4) < 1e-6, w)
    # end < start
    pg.evaluate(f"{T}.Editor.open('{d['id'] if d else ''}',true)")
    chk("mở lại hiển thị đúng kiểu và ngày kết thúc", pg.input_value("#fTimeKind") == "DURATION" and pg.input_value("#fDateEnd") == "30/10/2026")
    n_before = pg.evaluate(f"JSON.stringify({T}.Data.notes.find(x=>x.id==='{d['id'] if d else ''}').time)")
    pg.fill("#fDateEnd", "20/10/2026"); dialogs.clear(); pg.click("#btnSave"); pg.wait_for_timeout(200)
    chk("kết thúc trước bắt đầu → báo lỗi, không lưu", any("kết thúc trước" in m for m in dialogs) and pg.evaluate(f"JSON.stringify({T}.Data.notes.find(x=>x.id==='{d['id'] if d else ''}').time)") == n_before, dialogs)
    # để trống ngày → Chưa xếp lịch
    pg.evaluate(f"{T}.Editor.new()"); pg.fill("#fTitle", "Hồ sơ chưa có ngày"); pg.fill("#fDate", ""); pg.click("#btnSave"); pg.wait_for_timeout(200)
    u = pg.evaluate(f"()=>{{const n={T}.Data.notes.find(x=>x.title==='Hồ sơ chưa có ngày');return n&&{{k:n.time.kind,dt:n.date_tag}}}}")
    chk("để trống ngày → lưu được, Chưa xếp lịch, date_tag rỗng (không 01/01/1990)", u == {"k": "UNSCHEDULED", "dt": ""}, u)
    # nhập tháng
    pg.evaluate(f"{T}.Editor.new()"); pg.fill("#fTitle", "Dự kiến LCNT"); pg.fill("#fDate", "tháng 3/2027"); pg.click("#btnSave"); pg.wait_for_timeout(200)
    mth = pg.evaluate(f"()=>{{const n={T}.Data.notes.find(x=>x.title==='Dự kiến LCNT');return n&&[n.time.start,n.time.precision,n.date_tag]}}")
    chk("nhập 'tháng 3/2027' → 2027-03, precision tháng", mth == ["2027-03", "month", ""], mth)
    # ngày sai
    pg.evaluate(f"{T}.Editor.new()"); pg.fill("#fTitle", "Sai ngày"); pg.fill("#fDate", "31/02/2027"); dialogs.clear(); pg.click("#btnSave"); pg.wait_for_timeout(200)
    chk("31/02/2027 → báo lỗi, không lưu", dialogs and not pg.evaluate(f"{T}.Data.notes.some(x=>x.title==='Sai ngày')"), dialogs)

    # ---- TC04 (một phần): khoảng dài bắt đầu ngoài viewport vẫn được vẽ
    pg.evaluate(f"""()=>{{const D={T}.Data,arr=[{{id:'long',title:'Khoảng dài cả năm',date_tag:'01/01/2026',time:{{kind:'DURATION',start:'2026-01-01',end:'2026-12-31'}}}}];
      for(let i=0;i<200;i++)arr.push({{id:'p'+i,title:'Mốc '+i,date_tag:String(1+i%28).padStart(2,'0')+'/'+String(1+i%12).padStart(2,'0')+'/2026'}});D.replace(arr,[]);{T}.App.refresh();
      const T={T}.Timeline;T.pxDay=20;T.rebuild();const it=T.itemMap.get('long');T.panX=-(it.x+180*T.pxDay);T.renderVisible();}}""")
    pg.wait_for_timeout(150)
    vis = pg.evaluate(f"()=>{{const T={T}.Timeline,it=T.itemMap.get('long');return {{inDom:!!T.world.querySelector('.note-card[data-id=\"long\"]'),startX:it.x+T.panX,endX:it.x+it.w+T.panX,vw:T.vp.clientWidth}}}}")
    chk("khoảng 01/01–31/12 bắt đầu ngoài màn hình vẫn có trong DOM", vis["inDom"] and vis["startX"] < 0 < vis["endX"], vis)

    # ---- TC14: import Excel thường – dòng thiếu ngày được nhận, tháng giữ precision, có Time Kind/End Date
    r = pg.evaluate(f"""()=>{{const res={T}.IO.rowsToNotes([
        {{Title:'Có ngày',Date:'17/10/2026'}},{{Title:'Không ngày',Date:''}},{{Title:'Theo tháng',Date:'10/2026'}},
        {{Title:'Khoảng',Date:'27/10/2026','Time Kind':'DURATION','End Date':'30/10/2026'}},{{Title:'Sai',Date:'abc'}}]);
        return {{notes:res.notes.map(n=>[n.title,n.time.kind,n.time.start,n.time.end,n.date_tag]),errors:res.errors,fields:res.fieldDefs.map(d=>d.label)}}}}""")
    chk("import: 4 dòng hợp lệ, 1 lỗi rõ ràng", len(r["notes"]) == 4 and len(r["errors"]) == 1 and "abc" in r["errors"][0], r)
    chk("import: thiếu ngày → Chưa xếp lịch", ["Không ngày", "UNSCHEDULED", None, None, ""] in r["notes"], r["notes"])
    chk("import: 10/2026 → tháng", ["Theo tháng", "POINT", "2026-10", None, ""] in r["notes"], r["notes"])
    chk("import: Time Kind + End Date → DURATION", ["Khoảng", "DURATION", "2026-10-27", "2026-10-30", "27/10/2026"] in r["notes"], r["notes"])
    chk("import: cột Time Kind/End Date không thành trường tùy chỉnh", not any(x in ("Time Kind", "End Date") for x in r["fields"]), r["fields"])
    chk("không lỗi JS", not errs, errs[:3])
    b.close()
srv.shutdown()
print(f"\n{ok}/{ok+bad} passed")
sys.exit(1 if bad else 0)
