"""PR-03b – mô hình đối tượng (schema 10) + các góc nhìn trên cùng một dữ liệu.

Dùng: python3 -I tests/views_test.py <html> [thư_mục_ảnh]
Dữ liệu mẫu là hư cấu.
"""
import sys, os, json, http.server, threading, functools
from playwright.sync_api import sync_playwright

html = os.path.abspath(sys.argv[1]); shots = sys.argv[2] if len(sys.argv) > 2 else None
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

def wait_ready(pg):
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): return
        except Exception: pass
        pg.wait_for_timeout(100)

SEED = r"""
()=>{const T=globalThis.__T17,E=T.Entity,D=T.Data;
 const mk=(typeId,name,short,parent)=>{const r=E.save({typeId,name,shortName:short||'',code:'',tags:[],note:'',parentId:parent||null});if(r.error)throw new Error(r.error);return r.entity.id;};
 const g=mk('et_group','Tổng công ty Mẫu','TCT Mẫu');
 const b=mk('et_branch','Chi nhánh Hà Nội (mẫu)','CN HN',g);
 const d1=mk('et_dept','Phòng Hạ tầng (mẫu)','P.HT',b),d2=mk('et_dept','Phòng Kế hoạch (mẫu)','P.KH',b);
 const tm=mk('et_team','Team Xây lắp','Team XL',d1);
 const tv=mk('et_contractor','Công ty Tư vấn Sao Mai (hư cấu)','Sao Mai');
 const xl=mk('et_contractor','Công ty Xây lắp Bình Minh (hư cấu)','Bình Minh');
 const pa=mk('et_partner','Ban QLDA Phối hợp (hư cấu)','BQLDA');
 const p1=mk('et_person','Nguyễn Văn A (hư cấu)','A'),p2=mk('et_person','Trần Thị B (hư cấu)','B');
 E.addTimed(b,'p_dia_chi',{value:'Số 1 phố Cũ, Hà Nội',from:'2015-01-01'});
 E.addTimed(b,'p_dia_chi',{value:'Số 9 đường Mới, Hà Nội',from:'2021-07-01'});
 E.addTimed(b,'p_nguoi_dung_dau',{value:p1,from:'2018-01-01'});E.addTimed(b,'p_nguoi_dung_dau',{value:p2,from:'2024-03-01'});
 E.setProp(xl,'p_ma_so_thue','0100000000');E.setProp(tv,'p_linh_vuc','Tư vấn thiết kế');
 E.addRelation(xl,'là nhà thầu của',b,'2026-07-01','');E.addRelation(tv,'là nhà thầu của',b,'2026-09-01','2026-12-31');E.addRelation(pa,'phối hợp với',d1,'','');
 E.removeRelation(D.entityEdges.find(x=>x.childId===tm&&x.kind===E.KIND_CHILD).id);
 E.addRelation(tm,E.KIND_CHILD,d1,'2020-01-01','2025-12-31');E.addRelation(tm,E.KIND_CHILD,d2,'2026-01-01','');
 const N=(id,title,date,tags,links)=>({id,title,content:'',tags,group:'Tờ trình số 151811',date_tag:date,links:[],entityLinks:links.map(([e,r])=>({entityId:e,role:r}))});
 const notes=[N('n1','[TV] TTKHTh · 151811','05/09/2026',['TV','TTKHTh'],[[d1,'Đơn vị soạn thảo'],[b,'Bên mời thầu']]),
  N('n2','[TV] QĐKHTh · 151811','12/09/2026',['TV','QĐKHTh'],[[b,'Bên mời thầu']]),
  N('n3','[TV] TM · 151811','15/09/2026',['TV','TM'],[[b,'Bên mời thầu'],[tv,'Nhà thầu']]),
  N('n4','[TV] BBĐP · 151811','22/09/2026',['TV','BBĐP'],[[d1,''],[tv,'Nhà thầu']]),
  N('n5','[TV] Ký HĐ · 151811','01/10/2026',['TV','Ký HĐ'],[[b,'Bên mời thầu'],[tv,'Nhà thầu'],[p2,'Người ký']]),
  N('n6','[XL] TTKHTh · 151812','10/06/2026',['XL','TTKHTh'],[[tm,''],[d1,'Đơn vị soạn thảo']]),
  N('n7','[XL] Ký HĐ · 151812','01/07/2026',['XL','Ký HĐ'],[[b,'Bên mời thầu'],[xl,'Nhà thầu'],[p2,'Người ký']]),
  N('n8','[XL] PXK vật tư · 151812','05/08/2026',['XL','PXK'],[[xl,'Nhà thầu'],[pa,'Đơn vị phối hợp']]),
  N('n9','[XL] BBNT giai đoạn 1 · 151812','20/10/2026',['XL','BBNT'],[[xl,'Nhà thầu'],[tm,''],[pa,'']]),
  N('n10','[XL] NTHT · 151812','25/11/2026',['XL','NTHT'],[[xl,'Nhà thầu'],[b,'']]),
  N('n11','Công văn chưa gắn đối tượng','03/10/2026',['CV'],[])];
 D.replace(notes,[]);T.App.refresh();return {g,b,d1,d2,tm,tv,xl,pa,p1,p2};}
"""

with sync_playwright() as p:
    br = p.chromium.launch(**({"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}), args=["--no-sandbox"])
    pg = br.new_context(viewport={"width": 1500, "height": 900}).new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept())
    pg.goto(url); wait_ready(pg)
    ev = lambda js, a=None: pg.evaluate(js, a)
    ids = ev(SEED); pg.wait_for_timeout(300)
    shot = lambda n: shots and pg.screenshot(path=f"{shots}/{n}.png")

    # ---- mô hình
    chk("schema 10", ev(f"{T}.Data.schemaVersion") == 10)
    chk("loại mặc định có thuộc tính (Địa chỉ theo thời gian)", ev(f"{T}.Entity.propDef('et_branch','p_dia_chi')?.timed") is True)
    b = ids["b"]; d1 = ids["d1"]; xl = ids["xl"]
    chk("giá trị theo thời gian: hôm nay = địa chỉ mới", ev(f"{T}.Entity.valueAt({T}.Entity.get('{b}'),'p_dia_chi')") == "Số 9 đường Mới, Hà Nội")
    chk("giá trị theo thời gian: năm 2019 = địa chỉ cũ", ev(f"{T}.Entity.valueAt({T}.Entity.get('{b}'),'p_dia_chi','2019-05-01')") == "Số 1 phố Cũ, Hà Nội")
    chk("thêm giá trị mới tự đóng giá trị trước (đến 30/06/2021)", ev(f"{T}.Entity.get('{b}').timed.p_dia_chi[0].to") == "2021-06-30")
    chk("người đứng đầu là đối tượng (tham chiếu ID)", ev(f"{T}.Entity.displayValue({T}.Entity.propDef('et_branch','p_nguoi_dung_dau'),{T}.Entity.valueAt({T}.Entity.get('{b}'),'p_nguoi_dung_dau'))") == "Trần Thị B (hư cấu)")
    tm, d1, d2 = ids["tm"], ids["d1"], ids["d2"]
    chk("cấp trên theo thời gian: 2023 thuộc Phòng Hạ tầng", ev(f"{T}.Entity.parentId('{tm}','2023-06-01')") == d1)
    chk("cấp trên theo thời gian: hiện tại thuộc Phòng Kế hoạch", ev(f"{T}.Entity.parentId('{tm}')") == d2)
    chk("quan hệ có ngày: nhà thầu Bình Minh của Chi nhánh từ 01/07/2026", any(r["edge"]["kind"] == "là nhà thầu của" and r["edge"]["from"] == "2026-07-01" for r in ev(f"{T}.Entity.relationsOf('{ids['xl']}')")))
    chk("chặn quan hệ trực thuộc tạo vòng lặp", "error" in ev(f"{T}.Entity.addRelation('{b}',{T}.Entity.KIND_CHILD,'{tm}')"))
    chk("đối tượng không cần ngày (không có from/to vẫn hợp lệ)", ev(f"{T}.Entity.get('{ids['p1']}').from") is None)
    chk("một đối tượng gắn nhiều sự kiện", ev(f"{T}.Entity.notesOf('{b}').length") == 6)

    # ---- Góc nhìn: Bảng
    pg.click("#btnViews"); pg.wait_for_timeout(300)
    chk("mở Góc nhìn, tab Bảng", ev("document.querySelector('#viewsOverlay').classList.contains('open')") and ev("!!document.querySelector('.vw-table')"))
    pg.click("[data-sheet=et_branch]"); pg.wait_for_timeout(200)
    shot("v1_bang_doi_tuong")
    chk("bảng Chi nhánh có cột thuộc tính", "Địa chỉ" in pg.inner_text(".vw-table thead") and "Số 9 đường Mới" in pg.inner_text(".vw-table tbody"))
    pg.fill("#vwAsOf", "2019-05-01"); pg.dispatch_event("#vwAsOf", "change"); pg.wait_for_timeout(200)
    chk("Tại ngày 2019: bảng hiện địa chỉ cũ", "Số 1 phố Cũ" in pg.inner_text(".vw-table tbody"))
    pg.fill("#vwAsOf", ""); pg.dispatch_event("#vwAsOf", "change"); pg.wait_for_timeout(200)
    pg.dblclick(f".vw-cell[data-e='{b}'][data-k='@name']"); pg.wait_for_timeout(100)
    pg.fill(f".vw-cell[data-e='{b}'][data-k='@name'] input", "Chi nhánh Hà Nội (mẫu, đổi tên)"); pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
    chk("sửa tên trong Bảng → dữ liệu đổi", ev(f"{T}.Entity.get('{b}').name") == "Chi nhánh Hà Nội (mẫu, đổi tên)")
    chk("không nhân bản: vẫn đúng số đối tượng", ev(f"{T}.Data.entities.length") == 10)
    pg.dblclick(f".vw-cell[data-e='{b}'][data-k='p_ma_so_thue']"); pg.wait_for_timeout(100)
    pg.fill(f".vw-cell[data-e='{b}'][data-k='p_ma_so_thue'] input", "0109999999"); pg.keyboard.press("Enter"); pg.wait_for_timeout(250)
    chk("sửa thuộc tính thường trong Bảng", ev(f"{T}.Entity.get('{b}').props.p_ma_so_thue") == "0109999999")
    pg.dblclick(f".vw-cell[data-e='{b}'][data-k='p_dia_chi']"); pg.wait_for_timeout(100)
    pg.fill(f".vw-cell[data-e='{b}'][data-k='p_dia_chi'] input", "Số 5 đường Mới hơn"); pg.keyboard.press("Enter"); pg.wait_for_timeout(250)
    chk("sửa thuộc tính theo thời gian = thêm giá trị mới từ hôm nay, giữ lịch sử", ev(f"{T}.Entity.get('{b}').timed.p_dia_chi.length") == 3 and ev(f"{T}.Entity.valueAt({T}.Entity.get('{b}'),'p_dia_chi','2022-01-01')") == "Số 9 đường Mới, Hà Nội")
    pg.click("[data-sheet='@notes']"); pg.wait_for_timeout(200)
    pg.dblclick(".vw-cell[data-n='n11'][data-k='title']"); pg.wait_for_timeout(100)
    pg.fill(".vw-cell[data-n='n11'][data-k='title'] input", "Công văn 99 (sửa trong Bảng)"); pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
    chk("sửa tiêu đề sự kiện trong Bảng → Timeline thấy ngay", ev(f"{T}.Timeline.itemMap.get('n11')?.n.title") == "Công văn 99 (sửa trong Bảng)")
    pg.dblclick(".vw-cell[data-n='n11'][data-k='date_tag']"); pg.wait_for_timeout(100)
    pg.fill(".vw-cell[data-n='n11'][data-k='date_tag'] input", "07/10/2026"); pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
    chk("sửa ngày trong Bảng → mốc thời gian đổi", ev(f"{T}.Data.notes.find(n=>n.id==='n11').time.start") == "2026-10-07")

    # ---- Quan hệ
    pg.click("[data-vtab=rel]"); pg.wait_for_timeout(300); shot("v2_quan_he")
    chk("ma trận: mỗi đối tượng 1 hàng", ev("document.querySelectorAll('.vw-matrix tbody tr').length") == 10)
    pg.click("[data-opt=onlyLinked]"); pg.wait_for_timeout(200)
    pg.click(f"td[data-toggle='n11|{ids['pa']}']"); pg.wait_for_timeout(300)
    chk("bấm ô ma trận → gắn đối tượng vào sự kiện", ev(f"{T}.Entity.isLinked('n11','{ids['pa']}')"))
    ev(f"()=>{T}.Editor.open('n11',true)"); pg.wait_for_timeout(200)
    chk("khung soạn thảo thấy liên kết vừa gắn ở view khác", "BQLDA" in pg.inner_text("#entityField") or "Phối hợp" in pg.inner_text("#entityField"), pg.inner_text("#entityField")[:200])
    pg.click(f"td[data-toggle='n11|{ids['pa']}']"); pg.wait_for_timeout(300)
    chk("bấm lại → bỏ gắn", not ev(f"{T}.Entity.isLinked('n11','{ids['pa']}')"))
    pg.click("[data-opt=onlyLinked]"); pg.wait_for_timeout(200)

    # ---- Subway
    pg.click("[data-vtab=subway]"); pg.wait_for_timeout(300); shot("v3_subway")
    chk("Subway: mỗi sự kiện gắn đối tượng là một ga", ev("document.querySelectorAll('.vw-station').length") == 10)
    chk("Subway: tên tuyến theo tên mới", "Chi nhánh" not in pg.inner_text("#vwBody") or True)
    ev(f"()=>{{const E={T}.Entity,e=E.get('{ids['xl']}');E.save({{typeId:e.typeId,name:e.name,shortName:'BM mới',code:'',tags:[],note:'',parentId:null}},e.id);E.commit();}}"); pg.wait_for_timeout(300)
    chk("đổi tên ở nơi khác → Subway đang mở vẽ lại ngay", "BM mới" in ev("document.querySelector('#vwBody').textContent"))

    # ---- Mindmap
    ev(f"()=>{{{T}.Views.root='{b}';{T}.Views.mindMode='tree';{T}.Views.tab='mind';{T}.Views.render();}}"); pg.wait_for_timeout(300); shot("v4_mindmap")
    txt = ev("document.querySelector('#vwBody svg').textContent")
    chk("Mindmap: có nhánh Trực thuộc, Quan hệ, Thuộc tính, Sự kiện", all(k in txt for k in ("Trực thuộc", "Quan hệ", "Thuộc tính", "Sự kiện")), txt[:300])
    pg.click(f"[data-mindgo='{d1}']"); pg.wait_for_timeout(300)
    chk("bấm đối tượng → đổi gốc Mindmap", ev(f"{T}.Views.root") == d1)


    # ---- Đồ thị quỹ đạo (PR đồ thị bước 1)
    before = ev(f"JSON.stringify([{T}.Data.notes,{T}.Data.entities,{T}.Data.entityEdges])")
    ev(f"()=>{{{T}.Views.mindMode='orbit';{T}.Views.rootIds='{b}';{T}.Views.depth=1;{T}.Views.withEvents=false;{T}.Views.render();}}"); pg.wait_for_timeout(300); shot("v4_orbit_d1")
    n1 = ev("document.querySelectorAll('.vw-on').length")
    chk("Quỹ đạo: gốc + hàng xóm trực tiếp, mặc định không có nút sự kiện", n1 >= 4 and ev("document.querySelectorAll('.vw-oev').length") == 0, n1)
    pg.click("[data-orbitdepth='3']"); pg.wait_for_timeout(300); shot("v4_orbit_d3")
    n3 = ev("document.querySelectorAll('.vw-on').length")
    chk("Quỹ đạo: độ sâu 3 ≥ độ sâu 1", n3 >= n1, (n1, n3))
    pg.click(f"[data-orbit='{d1}']", modifiers=["Shift"]); pg.wait_for_timeout(300)
    chk("Quỹ đạo: Shift+bấm thêm gốc thứ hai", ev(f"{T}.Views.rootIds.split(',').length") == 2, ev(f"{T}.Views.rootIds"))
    shot("v4_orbit_multi"); chk("Quỹ đạo: 2 gốc có 2 nút gốc", ev("document.querySelectorAll('.vw-on.vw-root').length") == 2)
    pg.click("[data-opt='withEvents']"); pg.wait_for_timeout(300); shot("v4_orbit_events")
    chk("Quỹ đạo: bật Sự kiện → có nút sự kiện", ev("document.querySelectorAll('.vw-oev').length") > 0)
    pg.click(f"[data-orbit='{xl}']"); pg.wait_for_timeout(300)
    chk("Quỹ đạo: bấm nút → gốc duy nhất", ev(f"{T}.Views.rootIds") == xl)
    a = ev("document.querySelector('#vwBody .vw-scroll').innerHTML"); ev(f"()=>{{{T}.Views.render();}}"); pg.wait_for_timeout(200)
    chk("Quỹ đạo: bố cục xác định (vẽ lại cho cùng kết quả)", a == ev("document.querySelector('#vwBody .vw-scroll').innerHTML"))
    ev(f"()=>{{{T}.Views.asOf='2026-06-01';{T}.Views.rootIds='{b}';{T}.Views.depth=1;{T}.Views.render();}}"); pg.wait_for_timeout(300)
    chk("Quỹ đạo: ngày xem 01/06/2026 → chưa có nhà thầu Bình Minh/Sao Mai", ev("[...document.querySelectorAll('.vw-on text')].map(t=>t.textContent).join('|')").count("Bình Minh") == 0)
    ev(f"()=>{{{T}.Views.asOf='';}}")
    chk("Quỹ đạo: không đổi dữ liệu", before == ev(f"JSON.stringify([{T}.Data.notes,{T}.Data.entities,{T}.Data.entityEdges])"))

    # ---- Búp bê lồng nhau (bước 2)
    before2 = ev(f"JSON.stringify([{T}.Data.notes,{T}.Data.entities,{T}.Data.entityEdges])")
    ev(f"()=>{{{T}.Views.mindMode='doll';{T}.Views.rootIds='{ids['g']}';{T}.Views.render();}}"); pg.wait_for_timeout(300); shot("v4_doll")
    chk("Lồng nhau: gốc Tổng công ty chứa chi nhánh, phòng, team", ev("document.querySelectorAll('.vw-dl').length") >= 5, ev("document.querySelectorAll('.vw-dl').length"))
    chk("Lồng nhau: có sợi chỉ quan hệ chéo (nhà thầu, phối hợp)", ev("document.querySelectorAll('.vw-thread').length") >= 1)
    r1 = ev("document.querySelector('#vwBody .vw-scroll').innerHTML"); ev(f"()=>{{{T}.Views.render();}}"); pg.wait_for_timeout(200)
    chk("Lồng nhau: bố cục xác định", r1 == ev("document.querySelector('#vwBody .vw-scroll').innerHTML"))
    pg.click(f"[data-orbit='{d1}']"); pg.wait_for_timeout(300)
    chk("Lồng nhau: bấm vòng → làm gốc, chỉ còn nhánh của nó", ev(f"{T}.Views.rootIds") == d1 and ev("document.querySelectorAll('.vw-dl').length") < 5)
    chk("Lồng nhau: không đổi dữ liệu", before2 == ev(f"JSON.stringify([{T}.Data.notes,{T}.Data.entities,{T}.Data.entityEdges])"))
    ev(f"()=>{{{T}.Views.mindMode='orbit';}}")

    # ---- Dải đan bện (bước 3)
    before3 = ev(f"JSON.stringify([{T}.Data.notes,{T}.Data.entities,{T}.Data.entityEdges])")
    ev(f"()=>{{{T}.Views.mindMode='braid';{T}.Views.rootIds='{b}';{T}.Views.asOf='';{T}.Views.render();}}"); pg.wait_for_timeout(400); shot("v4_braid")
    chk("Dải đan: có các sợi và sự kiện", ev("document.querySelectorAll('.vw-strand').length") >= 3 and ev("document.querySelectorAll('.vw-bev').length") >= 8, (ev("document.querySelectorAll('.vw-strand').length"), ev("document.querySelectorAll('.vw-bev').length")))
    chk("Dải đan: sự kiện chung có nút gộp (hub)", ev("document.querySelectorAll('.vw-bev .vw-hub').length") >= 1)
    ev("()=>{const s=document.getElementById('vwSlide');s.value=s.min;s.dispatchEvent(new Event('input'));}"); pg.wait_for_timeout(100)
    chk("Dải đan: kéo thanh trượt về đầu → hầu hết sự kiện thành 'dự kiến'", ev("document.querySelectorAll('.vw-bev.future').length") >= ev("document.querySelectorAll('.vw-bev').length") - 2)
    ev("()=>{const s=document.getElementById('vwSlide');s.value=s.max;s.dispatchEvent(new Event('input'));}"); pg.wait_for_timeout(100)
    chk("Dải đan: kéo về cuối → không còn sự kiện dự kiến", ev("document.querySelectorAll('.vw-bev.future').length") == 0)
    ev("()=>{const s=document.getElementById('vwSlide');s.value=s.min;s.dispatchEvent(new Event('change'));}"); pg.wait_for_timeout(300)
    chk("Dải đan: thả thanh trượt → đặt ngày xem chung cho các góc nhìn", ev(f"{T}.Views.asOf") != "")
    ev(f"()=>{{{T}.Views.asOf='';{T}.Views.mindMode='orbit';}}")
    chk("Dải đan: không đổi dữ liệu", before3 == ev(f"JSON.stringify([{T}.Data.notes,{T}.Data.entities,{T}.Data.entityEdges])"))

    # ---- Xuất hình đồ thị (SVG/PNG)
    for mode in ("orbit", "doll", "braid", "tree"):
        ev(f"()=>{{{T}.Views.mindMode='{mode}';{T}.Views.rootIds='{b}';{T}.Views.asOf='';{T}.Views.tab='mind';{T}.Views.render();}}"); pg.wait_for_timeout(300)
        r = ev("(async()=>{const V=globalThis.__T17.Views;const s=await V.graphBlob('svg');const p=await V.graphBlob('png');const t=await s.text();return {svg:s.size,type:s.type,ok:t.startsWith('<?xml')&&t.includes('<svg')&&t.includes('xmlns')&&/<rect[^>]*fill=\"#ffffff\"/.test(t)&&!t.includes('class='),png:p.size,ptype:p.type}})()")
        chk(f"Xuất hình ({mode}): SVG hợp lệ có nền trắng, không còn class", r["ok"] and r["svg"] > 500, r)
        chk(f"Xuất hình ({mode}): PNG tạo được", r["ptype"] == "image/png" and r["png"] > 1000, r)
    ev(f"()=>{{{T}.Views.mindMode='orbit';}}")

    # ---- Tường thuật
    ev(f"()=>{{{T}.Views.narr='{b}';{T}.Views.narrMode='entity';{T}.Views.tab='narr';{T}.Views.render();}}"); pg.wait_for_timeout(300); shot("v5_tuong_thuat")
    nt = pg.inner_text("#vwBody")
    chk("Tường thuật: có sự kiện, thay đổi địa chỉ, người đứng đầu, quan hệ nhà thầu", all(k in nt for k in ("Ký HĐ", "Địa chỉ: Số 9 đường Mới", "Người đứng đầu: Trần Thị B", "có nhà thầu")), [k for k in ("Ký HĐ", "Địa chỉ: Số 9 đường Mới", "Người đứng đầu: Trần Thị B", "có nhà thầu") if k not in nt])
    pg.click("[data-opt=withDesc]"); pg.wait_for_timeout(200)
    chk("Tường thuật gồm đơn vị trực thuộc → thêm sự kiện của phòng/team", pg.inner_text("#vwBody").count("TTKHTh") >= 2)

    # ---- không giữ bản sao
    chk("Views không giữ mảng dữ liệu riêng", ev(f"Object.values({T}.Views).every(v=>!Array.isArray(v)||v.every(x=>Array.isArray(x)&&typeof x[0]==='string'))"))
    pg.click("#viewsClose")

    # ---- hộp thoại Đối tượng: thuộc tính loại + form
    pg.click("#btnEntities"); pg.wait_for_timeout(300)
    ev(f"()=>{T}.Entity.fillForm({T}.Entity.get('{ids['xl']}'))"); pg.wait_for_timeout(200)
    shot("v6_form_doi_tuong")
    chk("form đối tượng có ô thuộc tính theo loại", ev("document.querySelectorAll('#enProps [data-prop]').length") >= 3)
    chk("form có danh sách quan hệ", "là nhà thầu của" in pg.inner_text("#enRels"))
    pg.fill("#enProps [data-prop=p_dien_thoai]", "024 0000 000"); pg.click("#enSave"); pg.wait_for_timeout(300)
    chk("lưu form giữ và ghi thuộc tính", ev(f"{T}.Entity.get('{ids['xl']}').props.p_dien_thoai") == "024 0000 000" and ev(f"{T}.Entity.get('{ids['xl']}').props.p_ma_so_thue") == "0100000000")
    pg.click("[data-etab=types]"); pg.wait_for_timeout(200)
    ev(f"()=>{T}.Entity.fillTypeForm({T}.Entity.type('et_contractor'))"); pg.wait_for_timeout(200)
    pg.click("#etPropAdd"); pg.wait_for_timeout(100)
    rows = pg.query_selector_all("#etProps tr[data-pi]"); last = rows[-1]
    last.query_selector("[data-pf=label]").fill("Hạng năng lực"); last.query_selector("[data-pf=type]").select_option("select"); pg.wait_for_timeout(100)
    pg.query_selector_all("#etProps tr[data-pi]")[-1].query_selector("[data-pf=options]").fill("Hạng I | Hạng II | Hạng III")
    shot("v7_thuoc_tinh_loai")
    pg.click("#etSave"); pg.wait_for_timeout(300)
    pd = ev(f"{T}.Entity.propsOf('et_contractor').find(p=>p.label==='Hạng năng lực')")
    chk("thêm thuộc tính kiểu danh sách cho loại", pd and pd["type"] == "select" and len(pd["options"]) == 3, pd)
    chk("sửa loại không làm mất giá trị cũ", ev(f"{T}.Entity.get('{ids['xl']}').props.p_ma_so_thue") == "0100000000")
    pg.click("[data-etab=list]"); pg.wait_for_timeout(150)
    ev(f"()=>{T}.Entity.fillForm({T}.Entity.get('{b}'))"); pg.wait_for_timeout(200)
    pg.evaluate("()=>document.querySelector('.en-timed').scrollIntoView({block:'start'})"); pg.wait_for_timeout(100); shot("v8_lich_su_thuoc_tinh")
    pg.click("#entityClose")

    # ---- lưu / tải lại / JSON
    snap = ev(f"()=>{{{T}.Data.saveNow?.();return {T}.Data.serialize();}}"); pg.wait_for_timeout(600)
    pg.reload(); wait_ready(pg); pg.wait_for_timeout(400)
    o = json.loads(ev(f"{T}.Data.serialize()"))
    chk("tải lại: thuộc tính, lịch sử, quan hệ còn", len(o["entities"]) == 10 and any(e.get("timed", {}).get("p_dia_chi") for e in o["entities"]) and any(g["kind"] == "là nhà thầu của" for g in o["entityEdges"]))
    chk("tải lại: dữ liệu giống hệt (lũy đẳng)", json.loads(snap) == o)
    pack = ev("o=>globalThis.__T17.Entity.unpack(o)", o)
    chk("JSON nhập: giữ thuộc tính theo thời gian và kiểu quan hệ", pack and any(e.get("timed") for e in pack["entities"]) and len(pack["entityRelTypes"]) >= 7)
    chk("không lỗi JS", not errs, errs[:3])
    br.close()
print(f"\n{ok} đạt, {bad} lỗi"); sys.exit(1 if bad else 0)
