"""Chụp ảnh cho bộ HDSD từ app thật, dữ liệu MẪU (bịa). Dùng: python3 -I docs/hdsd/shots.py <html> <thư_mục_ảnh>"""
import sys, os, json, http.server, threading, functools, tempfile, importlib.util
from playwright.sync_api import sync_playwright
here = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('sw', os.path.join(here, '..', '..', 'source', 'tests', 'synth_workbook.py')); sw = importlib.util.module_from_spec(sp); sp.loader.exec_module(sw)
html, out = os.path.abspath(sys.argv[1]), sys.argv[2]; os.makedirs(out, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"; T = "globalThis.__T17"
E = lambda i, t, n, s="", c="", **k: dict(id=i, typeId=t, name=n, shortName=s, code=c, **k)
def N(i, t, d, tags, g, links, kind="POINT", end=None, content="", layer="actual", **k):
    iso = "-".join(reversed(d.split("/"))) if d else None
    return dict(id=i, title=t, content=content, tags=tags, group=g, date_tag=d if kind != "UNSCHEDULED" else "", links=k.pop("hl", []), fields=k.pop("fields", {}), created_at="08:30 " + (d or "15/12/2026"),
                time=dict(kind=kind if d else "UNSCHEDULED", start=iso, end="-".join(reversed(end.split("/"))) if end else None, layer=layer), entityLinks=[dict(entityId=a, role=b) for a, b in links], **k)
D = dict(schemaVersion=10, entityTypes=None, entities=[
    E("g", "et_group", "Tổng công ty Mẫu", "TCT"), E("b", "et_branch", "Chi nhánh Hà Nội Mẫu", "CNHN", props={}), E("p", "et_dept", "Phòng Hạ tầng", "P.HT"),
    E("a", "et_contractor", "Công ty Xây lắp Mẫu A", "XL-A", "0100000001"), E("t", "et_contractor", "Công ty Tư vấn Mẫu B", "TV-B", "0100000002"), E("k", "et_person", "Nguyễn Văn Mẫu", "NVM")],
    entityEdges=[dict(id="x1", parentId="g", childId="b", kind="trực thuộc"), dict(id="x2", parentId="b", childId="p", kind="trực thuộc"), dict(id="x3", parentId="a", childId="b", kind="là nhà thầu của", **{"from": "2026-10-20"})],
    notes=[
    N("n1", "Tờ trình chủ trương tuyến cáp D01-D02", "05/10/2026", ["XL", "TTr chủ trương"], "Chủ trương", [("p", "Đơn vị soạn thảo"), ("b", "Bên mời thầu")], content="Xin chủ trương kiên cố tuyến cáp D01-D02.", fields={"cf_ptr": "Nguyễn Văn Mẫu"}),
    N("n2", "QĐ phê duyệt TKDT", "16/10/2026", ["XL", "QĐPDTK"], "Chủ trương", [("b", "Bên mời thầu"), ("t", "Tư vấn thiết kế")], content="Phê duyệt thiết kế bản vẽ thi công và dự toán.", hl=[dict(name="Thư mục hồ sơ", url="H:\\HoSo\\D01-D02")], fields={"cf_ptr": "Nguyễn Văn Mẫu", "cf_gt": "980000000"}),
    N("n3", "QĐ phê duyệt KHLCNT", "20/10/2026", ["XL", "QĐKHTh"], "LCNT", [("b", "Bên mời thầu"), ("p", "Đơn vị soạn thảo")]),
    N("n4", "Thư mời chỉ định thầu", "22/10/2026", ["XL", "TM"], "LCNT", [("b", "Bên mời thầu"), ("a", "Nhà thầu")]),
    N("n5", "Biên bản đàm phán", "27/10/2026", ["XL", "BBĐP"], "LCNT", [("a", "Nhà thầu"), ("p", "Đơn vị phối hợp")]),
    N("n6", "QĐ chỉ định thầu", "26/10/2026", ["XL", "QĐCĐT"], "LCNT", [("b", "Bên mời thầu"), ("a", "Nhà thầu")], content="Ngày ký đang sớm hơn biên bản đàm phán (ví dụ vi phạm quy tắc)."),
    N("n7", "Ký hợp đồng xây lắp", "03/11/2026", ["XL", "Ký HĐ"], "Hợp đồng", [("b", "Bên mời thầu"), ("a", "Nhà thầu"), ("k", "Người ký")], fields={"cf_gt": "950000000", "cf_ptr": "Trần Thị Mẫu"}),
    N("n8", "Thi công tuyến cáp", "10/11/2026", ["XL", "Thi công"], "Hợp đồng", [("a", "Nhà thầu")], kind="DURATION", end="05/01/2027"),
    N("n9", "Hạn hợp đồng", "31/01/2027", ["XL", "Hạn HĐ"], "Hợp đồng", [("a", "Nhà thầu")], kind="DEADLINE"),
    N("n10", "Hợp đồng tư vấn thiết kế", "08/10/2026", ["TV", "Ký HĐ"], "Hợp đồng", [("b", "Bên mời thầu"), ("t", "Nhà thầu")]),
    N("n11", "Giám sát tác giả", "10/11/2026", ["TV"], "Hợp đồng", [("t", "Nhà thầu")], kind="OPEN_ENDED"),
    N("n12", "Biên bản nghiệm thu giai đoạn 1", "", ["XL", "BBNT"], "Hợp đồng", [("a", "Nhà thầu")]), N("n13", "Công văn đề nghị tạm ứng", "", ["XL", "Tạm ứng"], "Hợp đồng", [("a", "Nhà thầu")])],
    relations=[dict(id="r1", fromId="n1", toId="n2", type="Căn cứ"), dict(id="r2", fromId="n2", toId="n3", type="Căn cứ"), dict(id="r3", fromId="n5", toId="n6", type="Căn cứ"), dict(id="r4", fromId="n6", toId="n7", type="Căn cứ")],
    rules=[dict(id="q1", name="QĐ chỉ định thầu không sớm hơn biên bản đàm phán", enabled=True, mode="pair", severity="error", aId="n6", bId="n5", min=0, max=None, unit="calendar"), dict(id="q2", name="Căn cứ không muộn hơn văn bản dùng nó", enabled=True, mode="date", severity="warning", a=dict(kind="any", value=""), b=dict(kind="any", value=""), relTypes=["Căn cứ"], min=None, max=0, unit="calendar")],
    fieldDefs=[dict(key="cf_ptr", label="Người phụ trách", type="text", card=True), dict(key="cf_gt", label="Giá trị (đồng)", type="number")],
    narrative=dict(sections=[dict(id="s1", name="Chuẩn bị", items=["n1", "n2", "n3"]), dict(id="s2", name="Chọn nhà thầu", items=["n4", "n5", "n6", "n7"])]))
del D["entityTypes"]
with sync_playwright() as p:
    br = p.chromium.launch(args=["--no-sandbox"]); pg = br.new_context(viewport={"width": 1260, "height": 800}, device_scale_factor=1.6, accept_downloads=True, locale="vi-VN", timezone_id="Asia/Saigon").new_page()
    pg.on("dialog", lambda d: d.accept()); pg.on("pageerror", lambda e: print("JSERR", e))
    pg.goto(url); ev = pg.evaluate
    for _ in range(100):
        try:
            if ev(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    pg.add_style_tag(content="#toast{display:none!important}")
    def sh(n, sel=None, w=250):
        pg.wait_for_timeout(w); ev("()=>document.getElementById('toast')?.classList.remove('show')")
        if sel is None and pg.locator(".modal-overlay.open").count() and n not in FULL: sel = ".modal-overlay.open .modal"
        try: (pg.locator(sel).first if sel else pg).screenshot(path=f"{out}/{n}.png")
        except Exception as e: print("ẢNH LỖI", n, str(e)[:160])
    FULL = ()
    def shut(): ev("()=>{document.querySelectorAll('.modal-overlay.open,.menu.open,.popover.open').forEach(o=>o.classList.remove('open'));document.getElementById('tagFilterPop').classList.add('hidden')}")
    def step(n, f):
        try: f()
        except Exception as e: print("BƯỚC LỖI", n, str(e)[:200])
    sh("empty")
    pg.set_input_files("#fileJson", files=[dict(name="mau.json", mimeType="application/json", buffer=json.dumps(D).encode())]); sh("import_json", w=500)
    ev(f"{T}.App.applyImport('replace')"); pg.wait_for_timeout(500); shut(); ev(f"{T}.Timeline.fitAll()"); sh("main", w=600)
    def editor(): ev(f"{T}.Editor.open('n2',true)"); sh("editor_top", "#editor"); ev("()=>document.querySelector('#fStage').scrollIntoView({block:'start'})"); sh("editor_mid", "#editor"); ev("()=>{const d=document.querySelector('#textColor').closest('details');if(d)d.open=true;document.querySelector('#textColor').scrollIntoView({block:'center'})}"); sh("editor_low", "#editor"); ev(f"{T}.Editor.open('n8',true)"); ev("()=>document.querySelector('#fTimeDays').scrollIntoView({block:'center'})"); sh("editor_span", "#editor"); ev(f"{T}.Editor.new()")
    step("editor", editor)
    def color(): ev(f"{T}.Editor.open('n2',true)"); ev("()=>document.querySelector('#bgColor').scrollIntoView({block:'center'})"); ev("()=>{const d=document.querySelector('#bgColor').closest('details');if(d)d.open=true;document.querySelector('#bgColor').scrollIntoView({block:'center'})}"); pg.click("#bgColor", timeout=4000); sh("color"); pg.keyboard.press("Escape"); ev(f"{T}.Editor.new()")
    step("color", color)
    def uns(): pg.click("#btnUnscheduled"); sh("unscheduled"); shut()
    step("uns", uns)
    def browse(): pg.click("#btnBrowse"); sh("browse"); shut()
    step("browse", browse)
    def detail(): ev(f"{T}.Detail.open('n7')"); sh("detail"); ev(f"{T}.Detail.close()")
    step("detail", detail)
    def hover(): c = pg.locator(".note-card").nth(3).bounding_box(); pg.mouse.move(c["x"] + 40, c["y"] + 20); sh("hover", w=700); pg.mouse.move(5, 5)
    step("hover", hover)
    def quick(): pg.locator(".note-card").nth(2).click(); sh("quickbar", w=400); ev(f"{T}.Editor.new()"); ev(f"()=>{{{T}.Timeline.selectedId=null;{T}.Timeline.hideQuickbar();{T}.Timeline.renderVisible();}}")
    step("quick", quick)
    def disp(): pg.click("#btnDisplayMenu"); sh("display"); shut()
    step("disp", disp)
    def filt(): pg.click("#btnTagFilter"); sh("filter"); shut()
    step("filt", filt)
    def lanes(): pg.select_option("#viewMode", "group"); ev(f"{T}.Timeline.fitAll()"); sh("lanes", w=500); pg.select_option("#viewMode", "free")
    step("lanes", lanes)
    def dens(): pg.select_option("#densitySel", index=1); ev(f"{T}.Timeline.fitAll()"); sh("density", w=600); pg.select_option("#densitySel", index=0); pg.wait_for_timeout(300)
    step("dens", dens)
    def entf(): pg.select_option("#entityFilterSel", "t"); sh("entfilter", w=500); pg.select_option("#entityFilterSel", ""); ev(f"{T}.Timeline.fitAll()")
    step("entf", entf)
    def search(): pg.fill("#timelineSearch", "hợp đồng"); sh("search", w=500); pg.fill("#timelineSearch", ""); pg.wait_for_timeout(300)
    step("search", search)
    for b, n in [("#btnTagManager", "tags"), ("#btnRelations", "relations"), ("#btnRules", "rules"), ("#btnFields", "fields"), ("#btnStages", "stages1"), ("#btnEntities", "ent_list"), ("#btnHelp", "help")]:
        def f(): pg.click(b); sh(n); shut()
        step(n, f)
    def rel2(): pg.click("#btnRelations"); pg.click("#relTypeSetup"); sh("rel_types"); shut()
    step("rel2", rel2)
    def rule2(): pg.click("#btnRules"); pg.locator("#ruleOverlay button", has_text="Vi phạm").first.click(); sh("violations"); shut()
    step("rule2", rule2)
    def stg(): pg.click("#btnStages"); pg.click('[data-sttab="types"]'); sh("stages2"); pg.click('[data-sttab="look"]'); sh("stages3"); shut()
    step("stg", stg)
    def ent(): pg.click("#btnEntities"); pg.locator("#entityOverlay button", has_text="Sơ đồ cây").first.click(); sh("ent_tree"); pg.locator("#entityOverlay button", has_text="Loại & cấp").first.click(); sh("ent_types"); pg.locator("#entityOverlay button", has_text="Danh sách").first.click(); pg.locator("#entityOverlay button", has_text="Sửa").nth(3).click(); sh("ent_edit"); shut()
    step("ent", ent)
    def views():
        ev(f"()=>{{const V={T}.Views;V.asOf='2026-12-01';V.open('sheet');}}"); sh("v_sheet"); 
        pg.click('[data-sheet="et_contractor"]'); sh("v_sheet2"); pg.click('[data-sheet="@notes"]'); sh("v_sheet3")
        for t in ["rel", "subway"]: pg.click(f'[data-vtab="{t}"]'); sh("v_" + t)
        pg.click('[data-vtab="mind"]'); ev(f"()=>{{{T}.Views.setRoots(['b']);{T}.Views.render();}}")
        for m in ["orbit", "doll", "braid", "tree"]: pg.click(f'[data-mindmode="{m}"]'); sh("m_" + m, w=400)
        pg.click('[data-vtab="narr"]'); sh("v_narr"); shut()
    step("views", views)
    def narr(): ev(f"{T}.Views.open('narr')"); pg.locator("#vwBody button", has_text="Theo đối tượng").first.click(); ev(f"()=>{{{T}.Views.narr='a';{T}.Views.render();}}"); sh("v_narr2"); shut()
    step("narr", narr)
    def theme(): pg.click("#appearanceTop"); sh("theme_menu"); shut(); ev(f"{T}.Appearance.show()"); sh("theme_studio"); shut()
    step("theme", theme)
    def dark(): ev(f"()=>{{const A={T}.Appearance;window.__c=JSON.stringify(A.cfg);A.cfg=A.normalize({{...A.cfg,enabled:true,theme:'dark'}});A.apply();{T}.Timeline.fitAll();}}"); sh("theme_dark", w=600); ev(f"()=>{{const A={T}.Appearance;A.cfg=A.normalize(JSON.parse(window.__c));A.apply();{T}.Timeline.fitAll();}}"); pg.wait_for_timeout(400)
    step("dark", dark)
    def perf(): ev("()=>document.querySelector('#stabilityOverlay').classList.add('open')"); sh("perf"); shut()
    step("perf", perf)
    def data(): pg.click("#btnDataMenu"); sh("data_menu"); shut(); pg.click("#btnDataMenu"); pg.click("#btnDataCenter"); sh("data_center", w=500); shut()
    step("data", data)
    # ----- mô phỏng -----
    def sim():
        ev(f"()=>{{{T}.Views.asOf='';{T}.Views.open('sim');}}"); pg.click('[data-sim="new"]'); pg.fill('[data-nf="name"]', "Gói XL tuyến cáp D03-D04"); pg.fill('[data-nf="start"]', "04/01/2027"); pg.fill('[data-nf="due"]', "15/07/2027"); sh("sim_new"); pg.click('[data-sim="create"]'); sh("sim_start", w=500)
        i = ev(f"{T}.Data.notes.find(n=>n.title==='QĐ phê duyệt KHLCNT'&&n.time.layer==='plan').id"); l = pg.locator(f'[data-simdrag="{i}"]').bounding_box(); q = ev(f"{T}.Sim._px"); x, y = l["x"] + l["width"] / 2, l["y"] + l["height"] / 2
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + q * 15, y, steps=5); pg.mouse.move(x + q * 30, y, steps=5); sh("sim_drag"); pg.mouse.up(); sh("sim_result"); 
        pg.click('[data-simtab="dep"]'); sh("sim_dep"); pg.click('[data-simtab="why"]')
        ev(f"()=>{{const D={T}.Data;for(const t of ['Ký hợp đồng','Thi công']){{const n=D.notes.find(n=>n.title===t&&n.time.layer==='plan');D.upsert({{...n,time:{{...n.time,layer:'actual'}}}});}}const S={T}.Sim;S.asOf='2027-05-01';S.moves={{}};const n=D.notes.find(n=>n.title==='Thi công');S.setMove(n.id,{T}.TimeCore.toDn('2027-07-20'));}}"); sh("sim_running", w=400)
        pg.check("#simTl"); shut(); pg.select_option("#entityFilterSel", ev(f"{T}.Sim.pkg.slice(2)")); ev(f"()=>{{const T={T}.Timeline;T.fitAll();}}"); sh("sim_timeline", w=700); ev(f"()=>{{{T}.Sim.onTimeline=false;{T}.Sim.moves={{}};{T}.Sim.asOf='';{T}.Timeline.rebuild();}}"); pg.select_option("#entityFilterSel", "")
    step("sim", sim)
    # ----- Excel -----
    def imp():
        import openpyxl
        f = os.path.join(tempfile.mkdtemp(), "danh_sach.xlsx"); wb = openpyxl.Workbook(); ws = wb.active; ws.title = "Notes"
        for r in [["STT", "Title", "Content", "Tags", "Date", "Hyperlink", "Date Created", "Group"], [1, "Công văn số 12", "Đề nghị bàn giao mặt bằng", "XL, Công văn", "12/11/2026", "", "", "Hợp đồng"], [2, "Biên bản bàn giao mặt bằng", "", "XL, Biên bản", "14/11/2026", "", "", "Hợp đồng"], [3, "", "Dòng thiếu tiêu đề", "", "", "", "", ""]]: ws.append(r)
        wb.save(f); pg.set_input_files("#fileXlsx", f); sh("import_xlsx", w=900); shut(); ev(f"{T}.App.closeImportPreview()")
    step("imp", imp)
    def live():
        f = os.path.join(tempfile.mkdtemp(), "HDCP_mau.xlsx")
        sw.build(f, plhd=[dict(doc="PLHD_GH", inst="01", so="01-DEMO/PLHĐ", ngay="20/04/2027", status="CONFIRMED", han="15/06/2027", nd="Gia hạn lần 1"), dict(doc="PLHD_GT", inst="01", so="02-DEMO/PLHĐ", ngay="22/04/2027", status="CONFIRMED", nd="Điều chỉnh giá trị"), dict(doc="PLHD_GH", inst="02", status="REVIEW", han="30/07/2027", nd="Đề xuất gia hạn lần 2")], events=[dict(doc="PLHD_GT", inst="01", kind="SIGNED", so="02-DEMO/PLHĐ", ngay="25/04/2027")])
        import openpyxl; wb = openpyxl.load_workbook(f); wb["HDCP"][sw.COLS[31] + "6"] = "31/02/2027"; wb.save(f)
        M = T + ".ExcelSourceManager"; pg.set_input_files("#xlFile", f); pg.wait_for_timeout(1200); sh("xl_preview")
        ev(f"()=>{{const c={M}.config;c.plhd=true;c.plhdEvents=true;{M}.save();{M}.cancelPreview();}}"); pg.wait_for_timeout(200); pg.set_input_files("#xlFile", f); pg.wait_for_timeout(1200)
        ev("()=>document.getElementById('xlReview').previousElementSibling.scrollIntoView()"); sh("xl_review"); ev("()=>document.getElementById('xlPlhd').scrollIntoView()"); sh("xl_plhd"); ev(f"{M}.apply()"); pg.wait_for_timeout(1200); shut()
        ev(f"()=>{{const S={T}.Sim;S.asOf='2027-01-14';S.setPkg('x:'+{T}.HDCPAdapter.key({json.dumps(sw.XL)}));{T}.Views.open('sim');S.suggest();S.render();}}"); 
        i = ev(f"{T}.Data.notes.find(n=>n.excel?.docType==='QDKHTH'&&n.excel.packageType==='XL').id"); ev(f"i=>{T}.Sim.setMove(i,{T}.TimeCore.toDn('2027-01-25'))", i); sh("sim_excel", w=400); shut()
    step("live", live)
    br.close()
# cắt khoảng trắng thừa ở đáy các hộp thoại
import numpy as np
from PIL import Image
for f in os.listdir(out):
    if not f.endswith('.png'): continue
    im = Image.open(f"{out}/{f}").convert("RGB"); a = np.asarray(im.convert("L")).astype(int); h, w = a.shape
    if f.startswith(("v_", "m_", "ent_", "rel", "tags", "fields", "viol", "xl_", "import", "data_center", "perf", "stages", "browse")):
        k = a[: h - 70, int(w * .04): int(w * .96)]; rows = np.where(k.max(1) - k.min(1) > 25)[0]
        if len(rows) and rows[-1] < h - 170: im = im.crop((0, 0, w, min(h, rows[-1] + 45)))
    im.quantize(200, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(f"{out}/{f}")
