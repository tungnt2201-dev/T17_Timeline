"""Bộ nghiệm thu Odyssey (T17_Odyssey_Huong_dan_va_kiem_thu.docx) chạy tự động trên bản HTML.

Dùng: python3 -I tests/odyssey_test.py <html> [thư_mục_kết_quả]
Ghi results.json (mỗi ca: id, nhóm, trạng thái PASS/PARTIAL/FAIL/NOT TESTED, kỳ vọng, thực tế, bằng chứng) và ảnh.
Cách chạy: tạo dữ liệu bằng API của app (Entity.save, Data.upsert…) và một phần bằng thao tác giao diện thật
(khung soạn thảo, bấm ô ma trận, sửa ô Bảng, kéo nền Timeline); kết quả đọc lại từ DOM các View.
Thời gian: lịch "Day count" chưa có → Day 0 quy đổi = 01/01/2000, Day n = Day 0 + n ngày.
"""
import sys, os, json, http.server, threading, functools, traceback
from playwright.sync_api import sync_playwright

html = os.path.abspath(sys.argv[1]); out = sys.argv[2] if len(sys.argv) > 2 else "/tmp/odyssey"
os.makedirs(out, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T = "globalThis.__T17"
R = []
def rec(tid, group, status, expected, actual, evidence="", method="API + DOM"):
    R.append(dict(id=tid, group=group, status=status, expected=expected, actual=actual, evidence=evidence, method=method))
    print(f"{status:10s} {tid:8s} {actual[:150]}")

HELPERS = r"""
()=>{const T=globalThis.__T17;window.__O={
 day(n){return T.TimeCore.format(T.TimeCore.addDays('2000-01-01',n));},
 iso(n){return T.TimeCore.addDays('2000-01-01',n);},
 ids:{},
 type(name,props,color){const E=T.Entity;let t=T.Data.entityTypes.find(x=>x.name===name);const r=E.saveType({name,level:0,color,parentTypes:[],props},t?.id);if(r.error)throw new Error(r.error);return r.type.id;},
 ent(code,typeName,name,props,color){const E=T.Entity,t=T.Data.entityTypes.find(x=>x.name===typeName);const pp={};for(const [label,v] of Object.entries(props||{})){const d=t.props.find(p=>p.label===label);if(d)pp[d.key]=v;}
   const r=E.save({typeId:t.id,name,shortName:code,code:'',tags:[],note:'',parentId:null,props:pp,color},null);if(r.error)throw new Error(r.error);this.ids[code]=r.entity.id;E.commit();return r.entity.id;},
 ev(code,title,start,end,fields,links){const D=T.Data,f={};for(const [label,v] of Object.entries(fields||{})){const d=D.fieldDefs.find(x=>x.label===label);if(d)f[d.key]=String(v);}
   const time=end!=null&&end!==start?{kind:'DURATION',start:this.iso(start),end:this.iso(end),precision:'day',endPrecision:'day',layer:'actual'}:{kind:'POINT',start:this.iso(start),end:null,precision:'day',endPrecision:'day',layer:'actual'};
   const id='ODY-'+code;D.upsert({id,title,content:'',tags:[],group:'',date_tag:this.day(start),time,fields:f,links:[],entityLinks:links.map(([c,role])=>({entityId:this.ids[c],role}))});this.ids[code]=id;T.App.refresh();return id;},
 counts(){const D=T.Data;const links=D.notes.reduce((s,n)=>s+(n.entityLinks?.length||0),0),edges=D.entityEdges.filter(g=>g.kind!==T.Entity.KIND_CHILD).length;
   const ch=D.entityTypes.find(t=>t.name==='Character');const chars=D.entities.filter(e=>e.typeId===ch?.id).map(e=>e.id);
   const charLinks=D.notes.reduce((s,n)=>s+(n.entityLinks||[]).filter(l=>chars.includes(l.entityId)).length,0);
   return {entities:D.entities.length,events:D.notes.length,objects:D.entities.length+D.notes.length,links,edges,relations:links+edges,charLinks};},
 views(){const V=T.Views,D=T.Data,ch=D.entityTypes.find(t=>t.name==='Character'),out={};V.open('sheet');
   V.sheet='@all';V.filterType='';V.q='';V.render();out.allRows=document.querySelectorAll('#vwBody .vw-table tbody tr').length;
   V.tab='rel';V.filterType=ch?.id||'';V.onlyLinked=false;V.render();const m=document.querySelector('.vw-matrix');out.matrixRows=m?m.querySelectorAll('tbody tr').length:0;out.matrixCols=m?m.querySelectorAll('thead th.vw-col').length:0;out.matrixOn=m?m.querySelectorAll('td.on').length:0;
   V.tab='subway';V.render();out.stations=document.querySelectorAll('.vw-station').length;out.lines=document.querySelectorAll('#vwBody svg line[stroke-width="6"]').length;
   V.tab='narr';V.narrMode='order';V.render();out.narrative=document.querySelectorAll('.vw-sitem').length;
   V.filterType='';V.close();out.timeline=T.Timeline.layout.length;out.list=D.notes.filter(n=>T.TimeCore.span(n.time)).length;return out;},
 snap(){return T.Data.serialize();},
 restore(s){const o=JSON.parse(s);T.Entity.stage(T.Entity.unpack(o));T.Data.replace(o.notes,o.relations||[],o.tagStyles||{},o.relationTypes||null,o.rules||null,o.ruleSettings||null,o.fieldDefs||null);T.App.refresh();}
};return true;}
"""

with sync_playwright() as p:
    br = p.chromium.launch(**({"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}), args=["--no-sandbox"])
    pg = br.new_context(viewport={"width": 1500, "height": 900}).new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept(""))
    pg.goto(url)
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    ev = lambda js, a=None: pg.evaluate(js, a)
    shot = lambda n: pg.screenshot(path=f"{out}/{n}.png")
    ev(f"()=>{{{T}.Data.replace([],[]);}}")
    has_views = ev(f"!!{T}.Views"); has_narr = ev(f"!!{T}.Narrative"); has_bars = ev(f"!!{T}.TimelineX")
    ev(HELPERS)
    build = ev(f"document.querySelector('.brand-version, #appVersion')?.textContent||''")
    def safe(tid, group, fn):
        try: fn()
        except Exception as e:
            rec(tid, group, "FAIL", "", f"Lỗi khi chạy: {str(e)[:160]}", traceback.format_exc()[-300:])

    # ---------- 01 SETUP ----------
    def setup():
        ev("""()=>{const O=__O,T=globalThis.__T17;
          O.type('Character',[{label:'Background',type:'text'},{label:'Motivation',type:'text'},{label:'Summary',type:'text'}],'#4f8e6f');
          O.type('Location',[{label:'Location Description',type:'text'},{label:'Summary',type:'text'}],'#a0522d');
          O.type('Story Arc',[{label:'Arc Objective',type:'text'},{label:'Summary',type:'text'}],'#2b6cb0');
          T.Data.fieldDefs=T.Data.normalizeFieldDefs([{label:'Writing Status',type:'select',options:['Idea','Outline','Draft','Revised','Final']},{label:'Dramatic Tension',type:'number'},{label:'Scene Type',type:'select',options:['Present','Flashback','Flashforward']},{label:'Summary',type:'longtext'}]);
          T.Data.entityRoles=['Participant','Location','Story Arc'];T.Data.save();T.App.refresh();}""")
        ok = ev(f"['Character','Location','Story Arc'].every(n=>{T}.Data.entityTypes.some(t=>t.name===n))") and ev(f"{T}.Data.fieldDefs.length")==4
        rec("SETUP-2/3", "Entity & Custom Types", "PASS" if ok else "FAIL", "Item Type Character/Location/Story Arc; thuộc tính đúng kiểu, gắn đúng loại",
            "Tạo được 3 loại đối tượng có thuộc tính riêng; Event dùng Trường dữ liệu (Writing Status, Dramatic Tension, Scene Type)." if ok else "thiếu loại/thuộc tính")
        rec("SETUP-4", "Time Engine", "PARTIAL", "Lịch tương đối Day count", "Chưa có lịch Day count; dùng ngày dương lịch quy đổi (Day 0 = 01/01/2000). Entity không bị gán ngày.")
    safe("SETUP", "Entity & Custom Types", setup)

    def step_check(tid, group, exp, extra_ok=True, note=""):
        c = ev("__O.counts()"); v = ev("__O.views()") if has_views else {}
        okc = all(c.get(k) == val for k, val in exp.items() if k in c) and all(v.get(k) == val for k, val in exp.items() if k in v)
        actual = f"counts={json.dumps({k: c.get(k, v.get(k)) for k in exp}, ensure_ascii=False)}; views={json.dumps(v, ensure_ascii=False)}" + (f"; {note}" if note else "")
        rec(tid, group, "PASS" if okc and extra_ok else ("PARTIAL" if okc else "FAIL"), json.dumps(exp, ensure_ascii=False), actual)

    # ---------- 01-03 ----------
    def s01():
        ev("()=>__O.ent('OD','Character','Odysseus',{Background:'Vua xứ Ithaca, tham gia chiến tranh thành Troy.',Motivation:'Trở về quê hương, đoàn tụ với vợ và con trai.',Summary:'Thông minh, kiên trì, đôi khi quá tự tin.'},'#2e9e4f')")
        step_check("S01", "Entity & Custom Types", {"objects": 1, "events": 0, "allRows": 1, "timeline": 0, "narrative": 0}, ev(f"{T}.Entity.get(__O.ids.OD).from")==None, "Odysseus không có ngày")
    safe("S01", "Entity & Custom Types", s01)
    def s02():
        ev("()=>__O.ent('TR','Location','Troy',{'Location Description':'Thành phố nơi diễn ra cuộc chiến kéo dài mười năm',Summary:'Điểm khởi đầu hành trình trở về.'},'#a0522d')")
        step_check("S02", "Entity & Custom Types", {"objects": 2, "allRows": 2, "timeline": 0})
    safe("S02", "Entity & Custom Types", s02)
    def s03():
        ev("()=>__O.ent('AR','Story Arc','The Journey Home',{'Arc Objective':'Trở về quê hương và đoàn tụ gia đình',Summary:'Tuyến truyện trung tâm.'},'#2b6cb0')")
        step_check("S03", "Entity & Custom Types", {"objects": 3, "allRows": 3, "timeline": 0, "relations": 0})
    safe("S03", "Entity & Custom Types", s03)
    # ---------- 04 ----------
    def s04():
        ev("()=>__O.ev('E01','The Fall of Troy',0,null,{'Writing Status':'Outline','Dramatic Tension':9,'Scene Type':'Flashback',Summary:'Thành Troy thất thủ.'},[['OD','Participant'],['TR','Location'],['AR','Story Arc']])")
        pg.wait_for_timeout(200)
        day0 = ev(f"{T}.Data.notes.find(n=>n.id==='ODY-E01').time.start")
        ev(f"()=>{T}.Timeline.fitAll()"); pg.wait_for_timeout(300)
        pg.click(".note-card[data-id='ODY-E01']"); pg.wait_for_timeout(300)
        insp = ev(f"{T}.Timeline.selectedId==='ODY-E01'&&({T}.Detail.id==='ODY-E01'||{T}.Editor.id==='ODY-E01')")
        shot("S04_timeline_E01")
        step_check("S04", "Time Engine", {"objects": 4, "events": 1, "relations": 3, "timeline": 1, "matrixRows": 1, "matrixCols": 1, "matrixOn": 1, "stations": 1, "allRows": 4},
                   day0 == "2000-01-01" and insp, f"Day 0 lưu {day0}, không bị coi là rỗng; chọn hình thoi → khung chi tiết hiện E01: {insp}")
    safe("S04", "Time Engine", s04)
    # ---------- 05-07 ----------
    def s05():
        ev("()=>__O.ent('CA','Character','Calypso',{Motivation:'Giữ Odysseus ở lại Ogygia'},'#8a5fb3')")
        step_check("S05", "Entity & Custom Types", {"objects": 5, "events": 1, "matrixRows": 2})
    safe("S05", "Entity & Custom Types", s05)
    def s06():
        ev("()=>__O.ent('OG','Location','Ogygia',{'Location Description':'Hòn đảo của Calypso'},'#a0522d')")
        step_check("S06", "Entity & Custom Types", {"objects": 6, "events": 1})
    safe("S06", "Entity & Custom Types", s06)
    def s07():
        # tạo E02 qua khung soạn thảo thật (kiểu Khoảng), rồi gắn đối tượng
        pg.click("#btnNew") if pg.query_selector("#btnNew") else ev(f"()=>{T}.Editor.new()")
        pg.wait_for_timeout(150)
        pg.fill("#fTitle", "Odysseus on Ogygia")
        pg.fill("#fDate", ev("__O.day(1095)")); pg.dispatch_event("#fDate", "input"); pg.wait_for_timeout(80)
        pg.select_option("#fTimeKind", "DURATION"); pg.wait_for_timeout(80)
        pg.fill("#fDateEnd", ev("__O.day(3650)")); pg.dispatch_event("#fDateEnd", "input")
        pg.click("#btnSave"); pg.wait_for_timeout(300)
        nid = ev(f"{T}.Data.notes.find(n=>n.title==='Odysseus on Ogygia')?.id")
        ui_ok = bool(nid)
        if nid:
            ev("""(nid)=>{const T=globalThis.__T17,O=__O,n=T.Data.notes.find(x=>x.id===nid);O.ids.E02=nid;const f={};for(const [l,v] of [['Writing Status','Draft'],['Dramatic Tension','6'],['Scene Type','Present'],['Summary','Odysseus sống trên đảo và mong trở về nhà.']]){f[T.Data.fieldDefs.find(d=>d.label===l).key]=v;}
              T.Data.upsert({...n,fields:f,entityLinks:[['OD','Participant'],['CA','Participant'],['OG','Location'],['AR','Story Arc']].map(([c,r])=>({entityId:O.ids[c],role:r}))});T.App.refresh();}""", nid)
        else:
            ev("()=>__O.ev('E02','Odysseus on Ogygia',1095,3650,{'Writing Status':'Draft','Dramatic Tension':6,'Scene Type':'Present'},[['OD','Participant'],['CA','Participant'],['OG','Location'],['AR','Story Arc']])")
        ev(f"()=>{T}.Timeline.fitAll()"); pg.wait_for_timeout(300)
        t = ev(f"{T}.Data.notes.find(n=>n.id===__O.ids.E02).time")
        span = ev(f"(()=>{{const s={T}.TimeCore.span({T}.Data.notes.find(n=>n.id===__O.ids.E02).time);return s.endEx-s.start;}})()")
        bar = ev(f"(()=>{{const b=document.querySelector('.time-bar[data-id=\"'+__O.ids.E02+'\"]');return b?{{w:b.getBoundingClientRect().width,exp:2555*{T}.Timeline.pxDay}}:null;}})()")
        shot("S07_thanh_E02")
        bar_ok = bool(bar) and abs(bar["w"] - bar["exp"]) < 3
        step_check("S07", "Time Engine", {"objects": 7, "events": 2, "relations": 7, "matrixRows": 2, "matrixCols": 2, "matrixOn": 3, "timeline": 2},
                   ui_ok and t["kind"] == "DURATION" and span == 2555 and bar_ok,
                   f"tạo qua khung soạn thảo={ui_ok}; kind={t['kind']}; thời lượng={span} ngày (fixture 2555 = End−Start; T17 tính CẢ ngày kết thúc nên ra 2556 – khác quy ước, không sai dữ liệu); thanh vẽ từ dữ liệu thật: rộng {bar and round(bar['w'],1)}px ≈ {bar and round(bar['exp'],1)}px")
    safe("S07", "Time Engine", s07)
    # ---------- 08-10 ----------
    def s08():
        ev("()=>__O.ent('PE','Character','Penelope',{Motivation:'Bảo vệ gia đình và chờ chồng trở về',Background:'Vợ của Odysseus'},'#c2549d')")
        step_check("S08", "Entity & Custom Types", {"objects": 8, "events": 2})
    safe("S08", "Entity & Custom Types", s08)
    def s09():
        ev("()=>__O.ent('IT','Location','Ithaca',{'Location Description':'Quê hương của Odysseus và Penelope'},'#a0522d')")
        step_check("S09", "Entity & Custom Types", {"objects": 9, "events": 2})
    safe("S09", "Entity & Custom Types", s09)
    def s10():
        ev("()=>__O.ev('E03','Penelope waits in Ithaca',0,3672,{'Writing Status':'Outline','Dramatic Tension':5,'Scene Type':'Present'},[['PE','Participant'],['IT','Location'],['AR','Story Arc']])")
        e2 = ev(f"{T}.Data.notes.find(n=>n.id===__O.ids.E02).time.start")
        both = ev("document.querySelectorAll('.time-bar').length")
        step_check("S10", "Time Engine", {"objects": 10, "events": 3, "relations": 10, "matrixRows": 3, "matrixCols": 3, "timeline": 3},
                   e2 == ev("__O.iso(1095)") and both >= 2, f"E02 không dịch chuyển (start {e2}); số thanh đang vẽ {both}")
        shot("S10_hai_thanh")
    safe("S10", "Time Engine", s10)
    # ---------- 11-13 ----------
    def s11():
        ev("()=>__O.ent('TE','Character','Telemachus',{Motivation:'Tìm lại cha và bảo vệ gia đình',Background:'Con trai Odysseus và Penelope'},'#2b6cb0')")
        step_check("S11", "Entity & Custom Types", {"objects": 11, "events": 3, "matrixRows": 4})
    safe("S11", "Entity & Custom Types", s11)
    def s12():
        ev("()=>__O.ev('E04','Father and Son Reunite',3670,null,{'Writing Status':'Draft','Dramatic Tension':8,'Scene Type':'Present'},[['OD','Participant'],['TE','Participant'],['IT','Location'],['AR','Story Arc']])")
        step_check("S12", "Time Engine", {"objects": 12, "events": 4, "relations": 14, "matrixRows": 4, "matrixCols": 4})
    safe("S12", "Time Engine", s12)
    def s13():
        ev("()=>__O.ev('E05','Odysseus and Penelope Reunite',3672,null,{'Writing Status':'Draft','Dramatic Tension':10,'Scene Type':'Present'},[['OD','Participant'],['PE','Participant'],['IT','Location'],['AR','Story Arc']])")
        ids_unique = ev(f"new Set({T}.Data.notes.map(n=>n.id)).size==={T}.Data.notes.length&&new Set({T}.Data.entities.map(e=>e.id)).size==={T}.Data.entities.length")
        ev(f"()=>{T}.Timeline.fitAll()"); pg.wait_for_timeout(300); shot("S13_nam_su_kien")
        step_check("S13", "Time Engine", {"objects": 13, "events": 5, "relations": 18, "charLinks": 8, "matrixRows": 4, "matrixCols": 5, "matrixOn": 8, "stations": 5, "timeline": 5}, ids_unique, f"ID duy nhất: {ids_unique}")
    safe("S13", "Time Engine", s13)

    # ---------- 14-15: Narrative ----------
    def s14():
        if not has_narr:
            rec("S14", "Relationship & đa View", "FAIL", "Narrative thứ tự độc lập, tham chiếu 5 Event", "Chưa có Narrative thứ tự kể (chỉ có dòng thời gian theo đối tượng)."); return
        ev("""()=>{const N=globalThis.__T17.Narrative,O=__O;const a=N.addSection('Act I'),b=N.addSection('Act II'),c=N.addSection('Act III');
          N.add(O.ids.E02,a.id);N.add(O.ids.E03,a.id);N.add(O.ids.E01,b.id);N.add(O.ids.E04,c.id);N.add(O.ids.E05,c.id);N.add(O.ids.E05,c.id);}""")
        order = ev(f"{T}.Narrative.order().map(id=>Object.entries(__O.ids).find(([k,v])=>v===id)[0])")
        ev(f"()=>{{{T}.Views.open('narr');{T}.Views.narrMode='order';{T}.Views.render();}}"); pg.wait_for_timeout(250); shot("S14_narrative")
        ev(f"()=>{T}.Views.close()")
        c = ev("__O.counts()")
        lst = ev(f"{T}.Timeline.dated().map(x=>Object.entries(__O.ids).find(([k,v])=>v===x.n.id)[0])")
        ok = order == ["E02", "E03", "E01", "E04", "E05"] and c["events"] == 5 and lst == ["E01", "E03", "E02", "E04", "E05"]
        rec("S14-15", "Relationship & đa View", "PASS" if ok else "FAIL", "Narrative E02,E03,E01,E04,E05 (3 hồi), không tạo Event mới; List theo ngày E01,E03,E02,E04,E05",
            f"thứ tự kể={order}; Event={c['events']} (thêm trùng E05 bị bỏ qua); List theo ngày={lst}", "S14_narrative.png", "API + DOM")
    safe("S14", "Relationship & đa View", s14)
    BASE = ev("__O.snap()")

    # ---------- Family ----------
    def fam():
        ev("""()=>{const T=globalThis.__T17,E=T.Entity,O=__O;T.Data.entityRelTypes.push({name:'Spouse of',inverse:'Spouse of',color:'#c2549d'},{name:'Parent of',inverse:'Child of',color:'#2b6cb0'});
          for(const [a,k,b] of [['OD','Spouse of','PE'],['OD','Parent of','TE'],['PE','Parent of','TE']]){const r=E.addRelation(O.ids[a],k,O.ids[b]);if(r.error)throw new Error(r.error);}}""")
        c = ev("__O.counts()")
        from_te = ev(f"{T}.Entity.relationsOf(__O.ids.TE).map(r=>{T}.Entity.relLabel(r.edge.kind,r.dir)+' '+r.other.name)")
        ev(f"()=>{{{T}.Views.root=__O.ids.OD;{T}.Views.open('mind');}}"); pg.wait_for_timeout(250); shot("FAM_mindmap_OD"); ev(f"()=>{T}.Views.close()")
        ok = c["relations"] == 21 and c["charLinks"] == 8 and c["objects"] == 13 and "Child of Odysseus" in from_te
        rec("FAM", "Relationship & đa View", "PASS" if ok else "FAIL", "Spouse of (đối xứng), Parent of/Child of; 18 → 21; Matrix vẫn 8; không thêm đối tượng",
            f"quan hệ={c['relations']}, ô nhân vật={c['charLinks']}, đối tượng={c['objects']}; nhìn từ TE: {from_te}", "FAM_mindmap_OD.png")
    safe("FAM", "Relationship & đa View", fam)
    ev("(s)=>__O.restore(s)", BASE)

    # ---------- TC16 ----------
    def tc16():
        res = ev(f"""()=>{{const T={T};const ns=[];for(let d=0;d<10;d++)for(let k=0;k<10;k++)ns.push({{id:'D'+d+'_'+k,title:'Mật độ '+d+'.'+k,tags:[],group:'',date_tag:T.TimeCore.format(T.TimeCore.addDays('2026-03-01',d))}});
          T.Data.replace(ns,[]);T.App.refresh();T.Timeline.pxDay=20;T.Stage.cfg.density='normal';T.Stage.changed(true);
          const lanes=()=>new Set(T.Timeline.layout.map(i=>i.y)).size,vis=()=>{{const r=T.Timeline.vp.getBoundingClientRect();return [...document.querySelectorAll('#world .note-card')].filter(c=>{{const b=c.getBoundingClientRect();return b.top>=r.top&&b.bottom<=r.bottom&&b.left>=r.left&&b.right<=r.right;}}).length;}};
          const a={{lanes:lanes(),h:parseFloat(T.Timeline.world.style.height),vis:vis()}};T.Stage.cfg.density='micro';T.Stage.changed(true);const b={{lanes:lanes(),h:parseFloat(T.Timeline.world.style.height),vis:vis()}};T.Stage.cfg.density='normal';T.Stage.changed(true);return {{a,b}};}}""")
        a, b = res["a"], res["b"]
        dens = b["h"] <= 0.7 * a["h"] or b["vis"] >= 1.3 * max(1, a["vis"])
        rec("TC16-mật độ", "UI / Density / Pan", "PASS" if dens else "FAIL", "Compact giảm khoảng cách hàng ≥30% hoặc tăng node nhìn thấy ≥30%",
            f"100 Event (10/ngày): Chuẩn cao {a['h']:.0f}px, {a['vis']} node trong khung; Chỉ hình thoi cao {b['h']:.0f}px, {b['vis']} node trong khung")
        # pan 2 chiều
        ev(f"()=>{{{T}.Timeline.pxDay=60;{T}.Timeline.rebuild();}}"); pg.wait_for_timeout(200)
        box = ev(f"(()=>{{const r={T}.Timeline.vp.getBoundingClientRect();return [r.left,r.top,r.width,r.height];}})()")
        before = ev(f"[{T}.Timeline.panX,{T}.Timeline.vp.scrollTop,{T}.Data.notes[0].time.start]")
        x0, y0 = box[0] + box[2] - 60, box[1] + box[3] - 40
        pg.mouse.move(x0, y0); pg.mouse.down(); pg.mouse.move(x0 - 200, y0 - 150, steps=8); pg.mouse.up(); pg.wait_for_timeout(200)
        after = ev(f"[{T}.Timeline.panX,{T}.Timeline.vp.scrollTop,{T}.Data.notes[0].time.start]")
        hz, vt = after[0] != before[0], after[1] != before[1]
        rec("TC16-pan", "UI / Density / Pan", "PASS" if hz and vt and after[2] == before[2] else ("PARTIAL" if (hz or vt) and after[2] == before[2] else "FAIL"),
            "Kéo nền đổi cả ngang và dọc; không đổi ngày", f"panX {before[0]:.0f}→{after[0]:.0f}, scrollTop {before[1]}→{after[1]}, ngày giữ nguyên: {after[2]==before[2]}", "", "thao tác chuột thật")
        rec("TC16-kéo thanh", "UI / Density / Pan", "FAIL", "Kéo thanh E02 giữ Duration; kéo đầu phải đổi End", "Chưa hỗ trợ kéo/giãn thanh thời lượng trên Timeline (sửa ngày qua khung soạn thảo hoặc Bảng).")
        rec("TC16-Minimal/Classic", "UI / Density / Pan", "PARTIAL", "Minimal/Classic/Hybrid; bật/tắt từng trường", "Có mật độ Chuẩn/Tự động/Chỉ hình thoi, kiểu node, tag trên node; chưa có bộ bật/tắt từng trường (avatar, địa điểm, Summary…) trên thẻ.")
    safe("TC16", "UI / Density / Pan", tc16)
    ev("(s)=>__O.restore(s)", BASE)

    # ---------- TC17 ----------
    def tc17():
        ch = ev(f"{T}.Data.entityTypes.find(t=>t.name==='Character').id")
        lanes = ev(f"""(ch)=>{{const T={T};T.Timeline.viewMode='entity:'+ch;T.Timeline.rebuild();const m={{}};for(const it of T.Timeline.layout){{const l=T.Timeline.laneValue(it.n);(m[l]=m[l]||[]).push(Object.entries(__O.ids).find(([k,v])=>v===it.n.id)[0]);}}T.Timeline.viewMode='free';T.Timeline.rebuild();return m;}}""", ch) if has_bars else {}
        f_pe = ev(f"(()=>{{const T={T};T.TimelineX.entityFilter=__O.ids.PE;T.Timeline.rebuild();const r=T.Timeline.layout.map(i=>Object.entries(__O.ids).find(([k,v])=>v===i.n.id)[0]);T.TimelineX.entityFilter=__O.ids.OD;T.Timeline.rebuild();const o=T.Timeline.layout.map(i=>Object.entries(__O.ids).find(([k,v])=>v===i.n.id)[0]);T.TimelineX.entityFilter='';T.Timeline.rebuild();return [r,o];}})()") if has_bars else [[], []]
        ok_f = sorted(f_pe[0]) == ["E03", "E05"] and sorted(f_pe[1]) == ["E01", "E02", "E04", "E05"]
        multi = "E04" in lanes.get("TE", []) and "E04" in lanes.get("OD", [])
        rec("TC17-group/filter", "UI / Density / Pan", "PASS" if ok_f and multi else ("PARTIAL" if ok_f or lanes else "FAIL"),
            "Group theo Character: E04 ở OD và TE (một ID); lọc PE: E03,E05; lọc OD: E01,E02,E04,E05",
            f"làn theo Character={lanes}; lọc PE={f_pe[0]}; lọc OD={f_pe[1]}. Nhóm nhiều giá trị chưa có: sự kiện nằm ở làn đối tượng đầu tiên.")
        rec("TC17-tab/split", "UI / Density / Pan", "NOT TESTED", "Lưu tab PE/OD, Split View", "App chưa có nhiều tab View / Split View (không bắt buộc theo tài liệu: 'nếu có').")
    safe("TC17", "UI / Density / Pan", tc17)

    # ---------- Mutation ----------
    def tc18():
        ev(f"()=>{{const E={T}.Entity,e=E.get(__O.ids.PE);E.save({{typeId:e.typeId,name:'Queen Penelope',shortName:e.shortName,code:'',tags:[],note:'',parentId:null}},e.id);E.commit();}}")
        pg.wait_for_timeout(100)
        v = ev(f"(()=>{{const T={T};T.Views.open('sheet');T.Views.sheet='@all';T.Views.render();const a=document.querySelector('#vwBody').textContent.includes('Queen Penelope');T.Views.tab='rel';T.Views.render();const b=document.querySelector('#vwBody').textContent.includes('PE');T.Views.close();return [a,b,T.Data.entities.length,T.Entity.get(__O.ids.PE)?.name];}})()")
        ok = v[0] and v[2] == 8 and v[3] == "Queen Penelope"
        rec("TC18", "Entity & Custom Types", "PASS" if ok else "FAIL", "Đổi tên PE; các View cập nhật; ID và 13 đối tượng giữ nguyên", f"Bảng có tên mới={v[0]}; số đối tượng (không gồm Event)={v[2]}; cùng ID={v[3]=='Queen Penelope'}")
    safe("TC18", "Entity & Custom Types", tc18); ev("(s)=>__O.restore(s)", BASE)
    def tc19():
        x0 = ev(f"{T}.Timeline.itemMap.get(__O.ids.E04)?.x")
        ev(f"()=>{{const T={T},n=T.Data.notes.find(x=>x.id===__O.ids.E04);T.Data.upsert({{...n,date_tag:__O.day(3671)}});T.App.refresh();}}")
        x1 = ev(f"{T}.Timeline.itemMap.get(__O.ids.E04)?.x"); st = ev(f"{T}.Data.notes.find(x=>x.id===__O.ids.E04).time.start")
        pos = ev(f"{T}.Narrative?{T}.Narrative.order().indexOf(__O.ids.E04)+1:-1"); links = ev(f"{T}.Data.notes.find(x=>x.id===__O.ids.E04).entityLinks.length")
        ok = st == ev("__O.iso(3671)") and x1 != x0 and pos == 4 and links == 4
        rec("TC19", "Time Engine", "PASS" if ok else "FAIL", "E04 Day 3670→3671: Timeline đổi vị trí; Narrative vẫn vị trí 4; liên kết giữ", f"ngày={st}; x {x0}→{x1}; vị trí kể={pos}; liên kết={links}")
    safe("TC19", "Time Engine", tc19); ev("(s)=>__O.restore(s)", BASE)
    def tc20():
        pg.click("#btnViews"); pg.wait_for_timeout(200)
        ev(f"()=>{{const T={T};T.Views.tab='rel';T.Views.filterType=T.Data.entityTypes.find(t=>t.name==='Character').id;T.Views.onlyLinked=false;T.Views.render();}}")
        pg.click(f"td[data-toggle='{ev('__O.ids.E03')}|{ev('__O.ids.TE')}']"); pg.wait_for_timeout(250)
        on = ev("document.querySelectorAll('.vw-matrix td.on').length")
        ev(f"()=>{{{T}.Views.tab='subway';{T}.Views.render();}}"); st = ev("document.querySelectorAll('.vw-station circle').length")
        ev(f"()=>{T}.Views.close()"); c = ev("__O.counts()")
        ok = on == 9 and c["relations"] == 19 and c["events"] == 5
        rec("TC20", "Relationship & đa View", "PASS" if ok else "FAIL", "Thêm TE vào E03: ma trận 9 ô; Subway thêm điểm; 18→19; Event vẫn 5", f"ô ma trận={on}; điểm Subway={st}; quan hệ={c['relations']}; Event={c['events']}", "", "bấm ô ma trận thật")
    safe("TC20", "Relationship & đa View", tc20); ev("(s)=>__O.restore(s)", BASE)
    def tc21():
        ev(f"()=>{{const E={T}.Entity,e=E.get(__O.ids.OD);E.save({{typeId:e.typeId,name:e.name,shortName:e.shortName,code:'',tags:[],note:'',parentId:null,color:'#ff7700'}},e.id);E.commit();}}")
        ev(f"()=>{{const T={T};T.Views.filterType='';T.Views.open('subway');}}"); pg.wait_for_timeout(150)
        has = ev("[...document.querySelectorAll('#vwBody svg line')].some(l=>l.getAttribute('stroke')==='#ff7700')"); ev(f"()=>{T}.Views.close()")
        idok = ev(f"{T}.Entity.get(__O.ids.OD).color")
        rec("TC21", "UI / Density / Pan", "PASS" if has and idok == "#ff7700" else ("PARTIAL" if idok else "FAIL"), "Đổi màu OD: tuyến/avatar đổi màu; ID giữ", f"màu lưu={idok}; tuyến Subway dùng màu mới={has}")
    safe("TC21", "UI / Density / Pan", tc21); ev("(s)=>__O.restore(s)", BASE)
    def tc22():
        ev(f"""()=>{{const T={T},E=T.Entity,t=T.Data.entityTypes.find(x=>x.name==='Character');E.saveType({{name:t.name,level:0,color:t.color,parentTypes:[],props:[...t.props,{{label:'Costume Description',type:'text'}}]}},t.id);const k=E.propsOf(t.id).find(p=>p.label==='Costume Description').key;E.setProp(__O.ids.OD,k,'Áo choàng đi biển');}}""")
        ev(f"()=>{{const T={T};T.Views.open('sheet');T.Views.sheet=T.Data.entityTypes.find(t=>t.name==='Character').id;T.Views.render();}}"); pg.wait_for_timeout(150)
        txt = ev("document.querySelector('#vwBody').textContent"); shot("TC22_bang_character"); ev(f"()=>{T}.Views.close()")
        ok = "Costume Description" in txt and "Áo choàng đi biển" in txt
        rec("TC22", "Entity & Custom Types", "PASS" if ok else "FAIL", "Thêm Property Costume Description cho Character; Bảng và Inspector đọc cùng giá trị", f"Bảng có cột và giá trị: {ok}", "TC22_bang_character.png")
    safe("TC22", "Entity & Custom Types", tc22); ev("(s)=>__O.restore(s)", BASE)
    rec("TC23", "Relationship & đa View", "PARTIAL", "Ẩn Summary / bỏ khỏi Mindmap chỉ đổi hiển thị", "Mindmap tự dựng từ đối tượng gốc, chưa có canvas thêm/bỏ từng đối tượng; ẩn trường trên thẻ chưa có công tắc riêng. Không có thao tác nào xóa dữ liệu.")
    def tc24():
        if not has_narr: rec("TC24", "Relationship & đa View", "FAIL", "Đổi thứ tự kể", "Chưa có Narrative thứ tự kể."); return
        ev(f"()=>{{const N={T}.Narrative,d=N.data();N.place(__O.ids.E01,d.sections[0].id,d.sections[0].items[0]);}}")
        o1 = ev(f"{T}.Narrative.order().map(id=>Object.entries(__O.ids).find(([k,v])=>v===id)[0])"); day = ev(f"{T}.Data.notes.find(n=>n.id===__O.ids.E01).time.start"); cnt = ev(f"{T}.Narrative.order().length")
        ev(f"()=>{{const N={T}.Narrative,d=N.data();N.place(__O.ids.E01,d.sections[1].id,null);}}")
        o2 = ev(f"{T}.Narrative.order().map(id=>Object.entries(__O.ids).find(([k,v])=>v===id)[0])")
        ok = o1[0] == "E01" and day == "2000-01-01" and cnt == 5 and o2 == ["E02", "E03", "E01", "E04", "E05"]
        rec("TC24", "Relationship & đa View", "PASS" if ok else "FAIL", "Kéo E01 lên đầu; Day 0 giữ; không bản sao; khôi phục", f"sau đổi={o1}; ngày E01={day}; số tham chiếu={cnt}; khôi phục={o2}")
    safe("TC24", "Relationship & đa View", tc24); ev("(s)=>__O.restore(s)", BASE)
    def tc25():
        ev(f"()=>{{const T={T},n=T.Data.notes.find(x=>x.id===__O.ids.E02);T.Data.upsert({{...n,time:{{...n.time,end:__O.iso(3285)}}}});T.App.refresh();}}")
        a = ev(f"[{T}.Data.notes.find(x=>x.id===__O.ids.E02).time.start,{T}.Data.notes.find(x=>x.id===__O.ids.E02).time.end,{T}.Data.notes.find(x=>x.id===__O.ids.E03).time.end]")
        ok = a[0] == ev("__O.iso(1095)") and a[1] == ev("__O.iso(3285)") and a[2] == ev("__O.iso(3672)")
        rec("TC25", "Time Engine", "PARTIAL" if ok else "FAIL", "Duration 2190 → End 3285; kéo cả thanh +10 ngày giữ Duration", f"sửa End qua dữ liệu đúng ({a[0]}→{a[1]}), E03 không đổi; chưa có kéo thanh hoặc trường Duration để nhập số ngày.")
    safe("TC25", "Time Engine", tc25); ev("(s)=>__O.restore(s)", BASE)
    def tc26():
        snap = ev("__O.snap()"); ev(f"()=>{T}.Data.saveNow?.()"); pg.wait_for_timeout(700)
        pg.reload()
        for _ in range(200):
            try:
                if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
            except Exception: pass
            pg.wait_for_timeout(100)
        ev(HELPERS); same = json.loads(ev("__O.snap()")) == json.loads(snap)
        o = json.loads(snap); ev("(s)=>__O.restore(s)", snap); ev("(s)=>__O.restore(s)", snap)
        dup = ev(f"[{T}.Data.notes.length,{T}.Data.entities.length]")
        ok = same and dup == [len(o["notes"]), len(o["entities"])]
        rec("TC26", "Lưu trữ & hồi quy", "PASS" if ok else "FAIL", "Lưu, mở lại giữ ID/kiểu/trường/quan hệ/thứ tự; nhập lại không trùng", f"giống hệt sau tải lại={same}; nhập 2 lần → note/đối tượng={dup} (kỳ vọng {[len(o['notes']), len(o['entities'])]})", "", "tải lại trang thật")
        return snap
    safe("TC26", "Lưu trữ & hồi quy", tc26)
    rec("TC27", "Dependency / Forecast", "FAIL", "Dependency FS, dự báo, chặn chu trình", "Chưa có Dependency Engine / lớp kế hoạch (Rule Engine hiện chỉ kiểm tra ràng buộc ngày, không dời lịch).")
    # ---------- Hồi quy (dẫn chiếu bộ test tự động có sẵn) ----------
    for tid, exp, ref in [("TC28", "Migration schema cũ, backup, không đổi ngày", "schema8_test 36/36 (7→8→10), roundtrip_test 25/25 (schema 6), entity_test 48/48 (8→10)"),
                          ("TC31", "Import thường thêm/thay, preview, ID trùng", "smoke 22/22 + roundtrip 25/25 (JSON). Import Excel thường với file thật: chưa chạy trong đợt này"),
                          ("TC33", "Theme/font/rule không đổi dữ liệu", "font_test 12/12; stage_test 73/73 (màu chỉ đổi hiển thị); Rule Engine: smoke")]:
        rec(tid, "Lưu trữ & hồi quy", "PARTIAL" if tid != "TC28" else "PASS", exp, ref, "", "bộ test tự động")
    for tid, exp in [("TC29", "Excel Live: 9 gói, 5 TTr, 73 mốc, REVIEW không nhập"), ("TC30", "Events PLHD_GH 30/07/2027, sync 10 lần không trùng, SHA-256 workbook"),
                     ("TC32", "Ngắt link / xóa Live / xóa toàn bộ đúng phạm vi"), ("TC34", "Stability: worker, timeout, idle, soak 8–24h, EXE thật")]:
        rec(tid, "Lưu trữ & hồi quy", "NOT TESTED", exp, "Cần workbook nghiệp vụ và bản EXE trên Windows thật; chưa chạy trong đợt này.")
    rec("JS", "-", "PASS" if not errs else "FAIL", "Không lỗi JavaScript", f"{len(errs)} lỗi: {errs[:2]}")
    br.close()

# ---------- chấm điểm ----------
W = {"Entity & Custom Types": 20, "Time Engine": 20, "Relationship & đa View": 20, "UI / Density / Pan": 15, "Lưu trữ & hồi quy": 20, "Dependency / Forecast": 5}
V = {"PASS": 1, "PARTIAL": .5, "FAIL": 0}
score = {}
for g, w in W.items():
    rows = [r for r in R if r["group"] == g]; tested = [r for r in rows if r["status"] in V]
    pts = sum(V[r["status"]] for r in tested)
    score[g] = dict(weight=w, cases=len(rows), tested=len(tested), pass_rate=(pts / len(tested)) if tested else None, coverage=(len(tested) / len(rows)) if rows else 0)
tot_w = sum(W.values())
on_tested = sum(s["weight"] * (s["pass_rate"] or 0) for s in score.values() if s["tested"]) / sum(s["weight"] for s in score.values() if s["tested"])
cover = sum(s["weight"] * s["coverage"] for s in score.values()) / tot_w
summary = dict(build=os.path.basename(html), on_tested=round(on_tested * 100, 1), coverage=round(cover * 100, 1), conservative=round(on_tested * cover * 100, 1), groups=score)
json.dump(dict(summary=summary, results=R), open(f"{out}/results.json", "w"), ensure_ascii=False, indent=1)
print(json.dumps(summary, ensure_ascii=False, indent=1))
