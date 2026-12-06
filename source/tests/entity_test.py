"""PR-03a – Đối tượng (schema 9): loại/cấp, cây tổ chức, gắn vào văn bản, lưu/tải, nhập/xuất JSON, migration 8 → 9.

Dùng: python3 -I tests/entity_test.py <html>
Phủ TC16 (cây 4 cấp, chặn vòng lặp, luật loại cha), TC20 (gắn nhiều đối tượng + vai trò, xóa đối tượng đang gắn),
và các bất biến: dữ liệu cũ không đổi khi nâng 8 → 9, JSON vòng đi vòng về không mất đối tượng.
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

def note(i, date="17/10/2026", **kw):
    n = {"id": f"e-{i:03d}", "title": f"Văn bản {i}", "content": "", "tags": ["Mẫu"], "group": "", "date_tag": date,
         "created_at": "08:00 01/10/2026", "links": [], "text_color": "#25313d", "background_color": "#f2f8fc", "font_size": 13, "transparency": 0, "fields": {}}
    n.update(kw); return n

SCHEMA8 = {"schemaVersion": 8, "notes": [note(1), note(2, "10/2026"), note(3, "")],
           "relations": [{"id": "r1", "fromId": "e-001", "toId": "e-002", "type": "Căn cứ", "note": ""}],
           "tagStyles": {}, "rules": [], "ruleSettings": {"holidays": []}, "fieldDefs": []}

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
    raw8 = json.dumps(SCHEMA8, ensure_ascii=False)
    pg.evaluate("([k,v])=>{localStorage.clear();localStorage.setItem(k,v);}", [key, raw8])
    pg.reload(); wait_ready(pg); pg.wait_for_timeout(400)

    # ---- Migration 8 → 9: dữ liệu cũ không đổi
    st = pg.evaluate(f"()=>{{const D={T}.Data;return {{ver:D.schemaVersion,ids:D.notes.map(n=>n.id),dates:D.notes.map(n=>n.date_tag),kinds:D.notes.map(n=>n.time.kind),links:D.notes.some(n=>n.entityLinks),types:D.entityTypes.map(t=>t.name),ents:D.entities.length,roles:D.entityRoles.length,rels:D.relations.length}}}}")
    chk("schema 10 sau khi nạp dữ liệu schema 8", st["ver"] == 10, st["ver"])
    chk("note, ngày, quan hệ giữ nguyên", st["ids"] == ["e-001", "e-002", "e-003"] and st["dates"] == ["17/10/2026", "", ""] and st["rels"] == 1, st)
    chk("7 loại mặc định, 0 đối tượng, có vai trò", len(st["types"]) == 7 and st["ents"] == 0 and st["roles"] >= 5, st)
    chk("note không có entityLinks khi chưa gắn", st["links"] is False)
    chk("mở không ghi lại kho (idempotent)", pg.evaluate("([k])=>localStorage.getItem(k)", [key]) == raw8)
    types = pg.evaluate(f"{T}.Data.entityTypes.map(t=>[t.id,t.level])")
    chk("4 cấp tổ chức + 3 loại không phân cấp", [l for _, l in types] == [1, 2, 3, 4, 0, 0, 0], types)

    # ---- TC16: cây 4 cấp, luật loại cha, vòng lặp
    mk = lambda typeId, name, parent=None: pg.evaluate(f"([t,n,p])=>{T}.Entity.save({{typeId:t,name:n,shortName:'',code:'',tags:'',note:'',parentId:p}})", [typeId, name, parent])
    g = mk("et_group", "Tập đoàn Mẫu A"); chk("thêm cấp 1", "entity" in g, g)
    gid = g["entity"]["id"]
    br = mk("et_branch", "Chi nhánh Mẫu Hà Nội", gid); brid = br["entity"]["id"]
    dp = mk("et_dept", "Phòng Hạ tầng mẫu", brid); dpid = dp["entity"]["id"]
    tm = mk("et_team", "Team Xây lắp mẫu", dpid); tmid = tm["entity"]["id"]
    chk("cây 4 cấp tạo được", all("entity" in x for x in (br, dp, tm)), [br, dp, tm])
    path = pg.evaluate(f"{T}.Entity.path('{tmid}')")
    chk("đường dẫn từ gốc đến team", path == "Tập đoàn Mẫu A › Chi nhánh Mẫu Hà Nội › Phòng Hạ tầng mẫu › Team Xây lắp mẫu", path)
    r = mk("et_team", "Team trực thuộc sai loại", brid); chk("chặn Team trực thuộc Chi nhánh (sai luật loại cha)", "error" in r, r)
    r = mk("et_group", "Tập đoàn trực thuộc Phòng", dpid); chk("chặn Tập đoàn trực thuộc Phòng", "error" in r, r)
    cyc = pg.evaluate(f"{T}.Entity.save({{typeId:'et_group',name:'Tập đoàn Mẫu A',shortName:'',code:'',tags:'',note:'',parentId:'{tmid}'}},'{gid}')")
    chk("chặn vòng lặp cha–con", "error" in cyc, cyc)
    cyc2 = pg.evaluate(f"{T}.Entity.save({{typeId:'et_dept',name:'Phòng Hạ tầng mẫu',shortName:'',code:'',tags:'',note:'',parentId:'{tmid}'}},'{dpid}')")
    chk("chặn chọn cấp trên là đơn vị trực thuộc chính nó", "error" in cyc2, cyc2)
    dup = mk("et_group", "  tập đoàn mẫu a "); chk("chặn trùng tên cùng loại (không phân biệt hoa/thường)", "error" in dup, dup)
    dup2 = mk("et_partner", "Tập đoàn Mẫu A"); chk("cho phép trùng tên khác loại", "entity" in dup2, dup2)
    ctr = mk("et_contractor", "Công ty Thi công Mẫu"); chk("nhà thầu không phân cấp", "entity" in ctr, ctr)
    ctr2 = mk("et_contractor", "Công ty con Mẫu", ctr["entity"]["id"]); chk("nhà thầu công ty con trực thuộc công ty mẹ", "entity" in ctr2, ctr2)
    dl = pg.evaluate(f"{T}.Entity.remove('{brid}')"); chk("chặn xóa đơn vị còn đơn vị trực thuộc", "error" in dl, dl)
    order = pg.evaluate(f"{T}.Entity.ordered().map(x=>[x.e.name,x.depth])")
    chk("thứ tự cây: cha trước con, thụt theo cấp", order[0] == ["Tập đoàn Mẫu A", 0] and order[1][1] == 1 and order[2][1] == 2 and order[3][1] == 3, order)

    # ---- loại/cấp
    tr = pg.evaluate(f"{T}.Entity.removeType('et_group')"); chk("chặn xóa loại đang có đối tượng", "error" in tr, tr)
    nt = pg.evaluate(f"{T}.Entity.saveType({{name:'Ban dự án',level:3,color:'#aa5500',parentTypes:['et_branch']}})")
    chk("thêm loại mới", "type" in nt, nt)
    chk("chặn trùng tên loại", "error" in pg.evaluate(f"{T}.Entity.saveType({{name:'ban dự án',level:3,color:'#000000',parentTypes:[]}})"))
    ntid = nt["type"]["id"]
    chk("xóa loại không dùng", pg.evaluate(f"{T}.Entity.removeType('{ntid}')") == {})
    chk("loại cha tham chiếu loại đã xóa được dọn", all(ntid not in t for t in pg.evaluate(f"{T}.Data.entityTypes.map(t=>t.parentTypes)")))

    # ---- TC20: gắn nhiều đối tượng + vai trò qua giao diện soạn thảo
    pg.evaluate(f"{T}.Editor.open('e-001',true)"); pg.wait_for_timeout(200)
    pg.select_option("#enkEntity", ctr["entity"]["id"]); pg.fill("#enkRole", "Nhà thầu"); pg.click("#enkAdd")
    pg.select_option("#enkEntity", dpid); pg.fill("#enkRole", "Đơn vị soạn thảo"); pg.click("#enkAdd")
    pg.select_option("#enkEntity", dpid); pg.fill("#enkRole", "Đơn vị soạn thảo"); pg.click("#enkAdd")
    chk("hai liên kết, trùng bị bỏ", pg.evaluate(f"{T}.Editor.entityLinks.length") == 2)
    chk("nút Lưu bật khi chỉ đổi liên kết đối tượng", pg.evaluate("!document.querySelector('#btnSave').disabled"))
    pg.click("#btnSave"); pg.wait_for_timeout(300)
    lk = pg.evaluate(f"{T}.Data.notes.find(n=>n.id==='e-001').entityLinks")
    chk("liên kết được lưu vào note", lk == [{"entityId": ctr["entity"]["id"], "role": "Nhà thầu"}, {"entityId": dpid, "role": "Đơn vị soạn thảo"}], lk)
    pg.evaluate(f"{T}.Editor.open('e-002',true)"); pg.wait_for_timeout(150)
    chk("mở note khác: danh sách liên kết sạch", pg.evaluate(f"{T}.Editor.entityLinks.length") == 0 and pg.evaluate("document.querySelectorAll('#enkChips .en-chip').length") == 0)
    pg.evaluate(f"{T}.Editor.open('e-001',true)"); pg.wait_for_timeout(150)
    chk("mở lại note: hiện 2 chip", pg.evaluate("document.querySelectorAll('#enkChips .en-chip').length") == 2)
    pg.evaluate(f"{T}.Detail.open('e-001')"); pg.wait_for_timeout(150)
    chk("khung chi tiết liệt kê đối tượng và cấp trên", "Công ty Thi công Mẫu" in pg.inner_text("#drawerBody") and "thuộc Chi nhánh Mẫu Hà Nội" in pg.inner_text("#drawerBody"))
    pg.evaluate(f"{T}.Detail.close()")
    chk("tìm kiếm theo tên đối tượng", pg.evaluate(f"{T}.Data.searchText({T}.Data.notes[0])").find("công ty thi công mẫu") >= 0)
    chk("đếm văn bản của đối tượng", pg.evaluate(f"{T}.Entity.noteCount('{dpid}')") == 1)

    # ---- lưu/tải vòng tròn
    pg.evaluate(f"{T}.Data.save()"); pg.wait_for_timeout(800)
    snap = pg.evaluate(f"{T}.Data.serialize()")
    pg.reload(); wait_ready(pg); pg.wait_for_timeout(400)
    snap2 = pg.evaluate(f"{T}.Data.serialize()")
    if snap != snap2:
        a, b = json.loads(snap), json.loads(snap2)
        print("DIFF keys", [k for k in set(a) | set(b) if a.get(k) != b.get(k)])
        for k in [k for k in set(a) | set(b) if a.get(k) != b.get(k)]: print(k, json.dumps(a.get(k), ensure_ascii=False)[:600], "\n  ->", json.dumps(b.get(k), ensure_ascii=False)[:600])
    chk("tải lại: dữ liệu giống hệt (lũy đẳng)", snap == snap2, "khác sau reload")
    chk("tải lại: cây và liên kết còn", pg.evaluate(f"{T}.Entity.path('{tmid}')").count("›") == 3 and len(pg.evaluate(f"{T}.Data.notes[0].entityLinks")) == 2)

    # ---- JSON xuất/nhập
    exp = json.loads(snap2)
    chk("JSON có đủ trường đối tượng", all(k in exp for k in ("entityTypes", "entities", "entityEdges", "entityRoles")) and exp["schemaVersion"] == 10)
    pg.evaluate(f"{T}.Data.replace([],[])"); chk("sau thay thế bằng dữ liệu rỗng: đối tượng còn (chỉ note bị thay)", pg.evaluate(f"{T}.Data.entities.length") > 0)
    pack = pg.evaluate("o=>globalThis.__T17.Entity.unpack(o)", exp)
    chk("unpack tạo gói, không đổi dữ liệu hiện tại", pack and len(pack["entities"]) == len(exp["entities"]) and pg.evaluate(f"{T}.Data.entities.length") == len(exp["entities"]))
    pg.evaluate("([o,p])=>{const T=globalThis.__T17;T.Data.entities=[];T.Data.entityEdges=[];T.Entity.stage(p);T.Data.replace(o.notes,o.relations);}", [exp, pack])
    chk("nhập JSON chế độ thay thế khôi phục đối tượng + cây", pg.evaluate(f"{T}.Data.entities.length") == len(exp["entities"]) and pg.evaluate(f"{T}.Entity.path('{tmid}')").count("›") == 3)
    before = pg.evaluate(f"{T}.Data.entities.length")
    pg.evaluate("([o,p])=>{const T=globalThis.__T17;T.Entity.stage(p);T.Data.merge(o.notes,o.relations);}", [exp, pack])
    chk("nhập chế độ gộp không nhân đôi đối tượng", pg.evaluate(f"{T}.Data.entities.length") == before, pg.evaluate(f"{T}.Data.entities.length"))
    old_json = {"notes": [note(9)], "relations": []}
    chk("JSON cũ không có đối tượng → unpack null (không xóa gì)", pg.evaluate("o=>globalThis.__T17.Entity.unpack(o)", old_json) is None)

    # ---- dữ liệu hỏng
    bad_state = {"entityTypes": [{"id": "x", "name": "Loại X", "level": 99, "parentTypes": ["x", "không-có"]}], "entities": [{"id": "a", "typeId": "không-có", "name": "A"}, {"id": "a", "typeId": "x", "name": "Trùng id"}, {"name": ""}],
                 "entityEdges": [{"parentId": "a", "childId": "a"}, {"parentId": "a", "childId": "zzz"}]}
    out = pg.evaluate("o=>{const T=globalThis.__T17;const k=T.Entity.unpack(o);return k}", bad_state)
    chk("làm sạch: cấp bị kẹp 0..9, bỏ id trùng/tên rỗng/cạnh hỏng, loại không tồn tại → loại mặc định",
        out and out["entityTypes"][0]["level"] == 9 and out["entityTypes"][0]["parentTypes"] == ["x"] and len(out["entities"]) == 1 and out["entities"][0]["typeId"] == "x" and out["entityEdges"] == [], out)

    # ---- xóa đối tượng gỡ liên kết
    pg.evaluate(f"{T}.Entity.remove('{ctr2['entity']['id']}')")
    r = pg.evaluate(f"{T}.Entity.remove('{ctr['entity']['id']}')"); chk("xóa đối tượng đang gắn: gỡ liên kết khỏi note", r.get("notes") == 1 and pg.evaluate(f"{T}.Data.notes[0].entityLinks.length") == 1, r)

    # ---- giao diện quản lý mở được, 3 tab không lỗi
    pg.click("#btnEntities"); pg.wait_for_timeout(200)
    chk("mở màn hình Đối tượng", pg.evaluate("document.querySelector('#entityOverlay').classList.contains('open')"))
    for tab in ("tree", "types", "list"):
        pg.click(f"[data-etab={tab}]"); pg.wait_for_timeout(120)
        chk(f"tab {tab} hiển thị", pg.evaluate(f"document.querySelector('#entityTab_{tab}').classList.contains('open')"))
    pg.fill("#enName", "Đơn vị gõ tay"); pg.select_option("#enType", "et_partner"); pg.click("#enSave"); pg.wait_for_timeout(150)
    chk("thêm đối tượng bằng form", pg.evaluate(f"{T}.Data.entities.some(e=>e.name==='Đơn vị gõ tay')"))
    pg.click("#entityClose")
    chk("không lỗi JS", not errs, errs[:3])
    b.close()
print(f"\n{ok} đạt, {bad} lỗi"); sys.exit(1 if bad else 0)
