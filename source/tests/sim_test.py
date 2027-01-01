"""Mô phỏng tiến độ gói thầu – nghiệm thu trọn một gói từ phê duyệt đến nghiệm thu. Dùng: python3 -I tests/sim_test.py <html> [thư_mục_ảnh]"""
import sys, os, json, hashlib, http.server, threading, functools, tempfile, importlib.util
from datetime import date, timedelta
from playwright.sync_api import sync_playwright
import openpyxl
sp = importlib.util.spec_from_file_location('sw', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'synth_workbook.py')); sw = importlib.util.module_from_spec(sp); sp.loader.exec_module(sw)
html = os.path.abspath(sys.argv[1]); shots = sys.argv[2] if len(sys.argv) > 2 else None
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.dirname(html)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/{os.path.basename(html)}"
T = "globalThis.__T17"; S = T + ".Sim"; ok = bad = 0
def chk(n, c, i=""):
    global ok, bad
    print(("PASS " if c else "FAIL ") + n, "" if c else i); ok += bool(c); bad += not c
F = lambda d: d.strftime("%d/%m/%Y")
with sync_playwright() as p:
    br = p.chromium.launch(args=["--no-sandbox"]); pg = br.new_context(viewport={"width": 1500, "height": 950}, accept_downloads=True).new_page(); errs = []; dlg = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("dialog", lambda d: (dlg.append(d.message), d.accept(d.default_value if d.type == "prompt" else None)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "accounts.google" not in m.text and "Failed to load" not in m.text else None)
    pg.goto(url); ev = pg.evaluate
    def ready():
        for _ in range(100):
            try:
                if ev(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): return
            except Exception: pass
            pg.wait_for_timeout(100)
    ready()
    st = lambda: {x["t"]: x for x in ev(f"""()=>{{const s={S}.state(),Q={T}.Sched;return s.items.map(i=>{{const r=s.R.get(i.id);return{{id:i.id,t:i.title,b0:Q.fmt(i.s),e0:Q.fmt(i.e),b:Q.fmt(r.s),e:Q.fmt(r.e),shift:r.shift,state:r.state,over:r.over,slack:r.slack,why:Q.explain(i,r,s.R,s.by,{S}.mode).join(' ')}}}})}}""")}
    db = lambda: hashlib.sha256(ev(f"{T}.Data.serialize()").encode()).hexdigest()
    move = lambda i, d: ev(f"([i,d])=>{S}.setMove(i,{T}.TimeCore.toDn({T}.TimeCore.parse(d).iso))", [i, d])
    # ===== A. Tạo gói qua giao diện: 13 mốc từ phê duyệt đến nghiệm thu + hạn chính thức =====
    pg.click("#btnViews"); pg.click('[data-vtab="sim"]'); pg.click('[data-sim="new"]')
    pg.fill('[data-nf="name"]', "Gói XL mẫu"); pg.fill('[data-nf="start"]', "04/01/2027"); pg.fill('[data-nf="due"]', "15/07/2027")
    if shots: pg.screenshot(path=f"{shots}/sim_new.png")
    pg.click('[data-sim="create"]'); pg.wait_for_timeout(300)
    # đáp án tính tay bằng Python: mốc sau = kết thúc mốc trước + số ngày
    lag = [0, 7, 10, 2, 20, 10, 3, 5, 1, 10, 5, 0, 7]; z = date(2027, 1, 4); exp = []
    for k, l in enumerate(lag):
        s = z + timedelta(l); e = s + timedelta(89) if k == 11 else s; exp.append((s, e)); z = e
    a = st(); names = list(a)
    chk("tạo đủ 13 mốc + 1 hạn, đúng ngày tính tay", len(a) == 14 and [(a[n]["b"], a[n]["e"]) for n in names[:12]] == [(F(s), F(e)) for s, e in exp[:12]] and a["Nghiệm thu hoàn thành"]["e"] == F(exp[12][0]), [(n, a[n]["b"]) for n in names])
    chk("chưa kéo gì: không mốc nào dịch", all(x["shift"] == 0 for x in a.values()))
    slack0 = (date(2027, 7, 15) - exp[12][0]).days
    chk(f"còn đệm {slack0} ngày tới hạn chính thức", a["Hạn hoàn thành theo hợp đồng"]["slack"] == slack0, a["Hạn hoàn thành theo hợp đồng"])
    # ===== B. TC1: dời mốc phê duyệt +N =====
    h0 = db(); A0 = names[0]; move(a[A0]["id"], "18/01/2027"); b = st()
    chk("dời phê duyệt +14: mọi mốc sau dịch đúng 14 ngày", all(b[n]["shift"] == 14 for n in names if n != "Hạn hoàn thành theo hợp đồng"), {n: b[n]["shift"] for n in b})
    chk("mỗi mốc dịch đều có lời giải thích nêu mốc kéo theo và ngày cũ → mới", all("Dịch +14 ngày theo «" in b[n]["why"] and "→" in b[n]["why"] for n in names[1:12]), b[names[3]]["why"])
    chk("giải thích có chuỗi nguyên nhân về mốc đã kéo", "Chuỗi: QĐ phê duyệt TKDT →" in b["Nghiệm thu hoàn thành"]["why"], b["Nghiệm thu hoàn thành"]["why"])
    dl = b["Hạn hoàn thành theo hợp đồng"]
    chk("hạn chính thức đứng yên, báo còn đệm / vượt đúng số ngày", dl["e"] == "15/07/2027" and (dl["over"] or -dl["slack"]) == 14 - slack0, dl)
    move(a[A0]["id"], F(date(2027, 1, 4) + timedelta(slack0 + 9))); dl = st()["Hạn hoàn thành theo hợp đồng"]
    chk("dời quá đệm 9 ngày → cảnh báo vượt hạn đúng 9 ngày, hạn không đổi", dl["over"] == 9 and dl["e"] == "15/07/2027" and "vượt hạn 9 ngày" in dl["why"], dl)
    pg.wait_for_timeout(100); chk("băng cảnh báo hiện trên màn hình", "Vượt hạn" in pg.inner_text("#simSum") and "9 ngày" in pg.inner_text("#simSum"))
    if shots: pg.screenshot(path=f"{shots}/sim_over.png")
    chk("mô phỏng không đổi một byte nào trong dữ liệu", db() == h0)
    pg.click('[data-sim="reset"]'); chk("Đặt lại: về đúng kế hoạch gốc", {n: x["b"] for n, x in st().items()} == {n: x["b"] for n, x in a.items()} and db() == h0)
    # lặp lại cho cùng kết quả
    r = []
    for _ in range(3): move(a[A0]["id"], "29/01/2027"); r.append(json.dumps(st(), sort_keys=True)); ev(f"{S}.reset()")
    chk("chạy lại cùng thao tác cho cùng kết quả", len(set(r)) == 1)
    # ===== C. kéo chuột thật trên biểu đồ =====
    el = pg.locator(f'[data-simdrag="{a[A0]["id"]}"]'); bx = el.bounding_box(); px = ev(f"{S}._px"); x, y = bx["x"] + bx["width"] / 2, bx["y"] + bx["height"] / 2
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + px * 5, y, steps=5); pg.mouse.move(x + px * 10, y, steps=5); tip = pg.inner_text(".time-drag-tip")
    if shots: pg.screenshot(path=f"{shots}/sim_drag.png")
    pg.mouse.up(); pg.wait_for_timeout(150)
    chk("kéo chuột +10 ngày: mốc và 12 mốc sau dịch +10", st()["Nghiệm thu hoàn thành"]["shift"] == 10 and "14/01/2027" in tip, (tip, st()["Nghiệm thu hoàn thành"]["shift"]))
    pg.locator(f'[data-simdrag="{a[A0]["id"]}"]').focus(); pg.keyboard.press("ArrowRight"); pg.keyboard.press("Shift+ArrowLeft")
    chk("phím ← → (±1), Shift (±7): 10 + 1 − 7 = 4", st()[A0]["shift"] == 4, st()[A0]["shift"]); ev(f"{S}.reset()")
    # ===== D. chế độ Chỉ đẩy khi chạm =====
    kh, hs = a["QĐ phê duyệt KHLCNT"]["id"], a["Phê duyệt HSMT"]["id"]
    ev(f"()=>{{const Q={T}.Sched,d=Q.data().deps.find(d=>d.fromId==='{kh}'&&d.toId==='{hs}');Q.update(d.id,{{lag:4}});{S}.mode='push';}}")
    move(kh, F(exp[1][0] + timedelta(5))); c = st()
    chk("đệm 6 ngày, dời 5: mốc sau đứng yên và nói rõ còn đệm 1", c["Phê duyệt HSMT"]["shift"] == 0 and "còn đệm 1 ngày" in c["Phê duyệt HSMT"]["why"], c["Phê duyệt HSMT"])
    move(kh, F(exp[1][0] + timedelta(8))); c = st(); chk("dời 8: mốc sau bị đẩy đúng 2 ngày", c["Phê duyệt HSMT"]["shift"] == 2 and c["Nghiệm thu hoàn thành"]["shift"] == 2, c["Phê duyệt HSMT"])
    move(hs, F(exp[2][0] - timedelta(5))); c = st(); chk("kéo ngược quá phụ thuộc: bị đẩy lại, giải thích vì sao", c["Phê duyệt HSMT"]["state"] == "pushed" and "nhưng phải ở" in c["Phê duyệt HSMT"]["why"], c["Phê duyệt HSMT"])
    ev(f"()=>{{{S}.mode='keep';{S}.reset();}}"); move(a[A0]["id"], F(exp[0][0] - timedelta(3))); chk("Giữ khoảng cách: kéo mốc đầu sớm 3 ngày → mốc sau sớm 3 ngày", st()["Nghiệm thu hoàn thành"]["shift"] == -3)
    ev(f"{S}.reset()")
    # ===== E. ngày thực tế =====
    ky = a["Ký hợp đồng"]["id"]
    ev(f"id=>{{const D={T}.Data,n=D.notes.find(x=>x.id===id);D.upsert({{...n,time:{{...n.time,layer:'actual'}}}});{S}.asOf='2027-04-01';}}", ky)
    move(a[A0]["id"], "25/01/2027"); c = st()
    chk("mốc đã có ngày thực tế không dịch, có giải thích", c["Ký hợp đồng"]["shift"] == 0 and c["Ký hợp đồng"]["state"] == "actual" and "đã có ngày thực tế" in c["Ký hợp đồng"]["why"], c["Ký hợp đồng"])
    chk("mốc sau ngày thực tế không bị kéo theo", c["Khởi công"]["shift"] == 0 and c["Nghiệm thu hoàn thành"]["shift"] == 0)
    chk("phụ thuộc mâu thuẫn với thực tế được cảnh báo", c["Ký hợp đồng"]["over"] == 21 and "Kiểm tra lại" in c["Ký hợp đồng"]["why"], c["Ký hợp đồng"])
    ev(f"{S}.reset()"); move(ky, "01/06/2027"); chk("không cho kéo mốc thực tế và hạn chính thức", ev(f"Object.keys({S}.moves).length") == 0); move(a["Hạn hoàn thành theo hợp đồng"]["id"], "01/12/2027"); chk("… hạn chính thức cũng bị từ chối", ev(f"Object.keys({S}.moves).length") == 0)
    # thi công đang chạy: chỉ ngày kết thúc dời
    tc = a["Thi công"]["id"]; ev(f"id=>{{const D={T}.Data,n=D.notes.find(x=>x.id===id);D.upsert({{...n,time:{{...n.time,layer:'actual'}}}});{S}.asOf='2027-05-01';}}", tc)
    move(tc, F(exp[11][1] + timedelta(12))); c = st()
    chk("thi công đang chạy: bắt đầu giữ, kết thúc +12, nghiệm thu +12", c["Thi công"]["b"] == F(exp[11][0]) and c["Thi công"]["e"] == F(exp[11][1] + timedelta(12)) and c["Nghiệm thu hoàn thành"]["shift"] == 12, c["Thi công"])
    # ===== F. phương án, áp dụng, hoàn tác =====
    before = ev(f"JSON.stringify({T}.Data.notes)"); ev(f"{S}.saveScen('Chậm thi công')")
    chk("lưu phương án: không đổi note nào", ev(f"JSON.stringify({T}.Data.notes)") == before)
    sid = ev(f"{S}.scen"); ev(f"{S}.reset()"); ev(f"id=>{S}.loadScen(id)", sid); chk("mở lại phương án: cùng kết quả", st()["Nghiệm thu hoàn thành"]["shift"] == 12)
    pg.wait_for_timeout(50); ev(f"{T}.Views.render()"); pg.click('[data-sim="apply"]'); pg.wait_for_timeout(200)
    nt = ev(f"{T}.Data.notes.find(n=>n.title==='Nghiệm thu hoàn thành').time")
    chk("áp dụng: ngày dự kiến mới, ngày cũ thành baseline", nt["start"] == str(exp[12][0] + timedelta(12)) and nt["baseline"]["start"] == str(exp[12][0]), nt)
    chk("áp dụng: ngày thực tế và hạn chính thức không đổi", ev(f"[{T}.Data.notes.find(n=>n.title==='Ký hợp đồng').time.start,{T}.Data.notes.find(n=>n.title==='Hạn hoàn thành theo hợp đồng').time.start]") == [str(exp[9][0]), "2027-07-15"])
    pg.click('[data-sim="undo"]'); pg.wait_for_timeout(100); chk("hoàn tác áp dụng: trả lại đúng từng ngày", ev(f"JSON.stringify({T}.Data.notes.map(n=>[n.id,n.time]))") == json.dumps([[n["id"], n["time"]] for n in json.loads(before)], ensure_ascii=False, separators=(",", ":")))
    # ===== G. vòng phụ thuộc, thiếu dữ liệu, ngày làm việc =====
    r = ev(f"([a,b])=>{T}.Sched.add({{fromId:a,toId:b,type:'FS',lag:0}})", [a["Nghiệm thu hoàn thành"]["id"], a[A0]["id"]])
    chk("chặn vòng phụ thuộc, nêu đường vòng", "tạo vòng" in r.get("error", "") and "→" in r["error"], r)
    ev(f"id=>{{const D={T}.Data,n=D.notes.find(x=>x.id===id);D.upsert({{...n,time:{{kind:'POINT',start:'2027-02',layer:'plan'}},date_tag:''}});{S}.asOf='';}}", hs); c = st()
    chk("mốc chỉ biết tháng → Chưa đủ dữ liệu, không đoán", c["Phê duyệt HSMT"]["state"] == "unknown" and "không đoán ngày" in c["Phê duyệt HSMT"]["why"], c["Phê duyệt HSMT"])
    move(a[A0]["id"], "25/01/2027"); c = st(); chk("mốc sau mốc thiếu ngày: giữ nguyên và nói rõ chưa xét được", c["Đăng tải, phát hành HSMT"]["shift"] == 0 and "Chưa xét được" in c["Đăng tải, phát hành HSMT"]["why"], c["Đăng tải, phát hành HSMT"]); ev(f"{S}.reset()")
    w = ev(f"""()=>{{const Q={T}.Sched,C={T}.TimeCore,d=s=>C.toDn(s),h=new Set([d('2027-01-01')]);return [Q.fmt(Q.shift(d('2026-12-31'),1,'work',h)),Q.fmt(Q.shift(d('2027-01-08'),5,'work',h)),Q.fmt(Q.shift(d('2027-01-11'),-1,'work',h)),Q.workBetween(d('2026-12-31'),d('2027-01-11'),h)]}}""")
    chk("ngày làm việc: bỏ T7, CN và ngày nghỉ", w == ["04/01/2027", "15/01/2027", "08/01/2027", 6], w)
    ty = ev(f"""()=>{{const Q={T}.Sched,I=(id,s,e)=>({{id,title:id,s,e,known:true,lock:null}}),o={{}};for(const t of ['FS','SS','FF','SF']){{const R=Q.compute([I('a',10,20),I('b',30,34)],[{{id:'d',fromId:'a',toId:'b',type:t,lag:2,unit:'cal'}}],{{a:50}},'push');o[t]=[R.get('b').s,R.get('b').e];}}return o}}""")
    chk("bốn kiểu FS/SS/FF/SF đúng công thức", ty == {"FS": [62, 66], "SS": [52, 56], "FF": [58, 62], "SF": [48, 52]}, ty)
    # so với bộ tính độc lập (điểm bất động) trên 200 mạng ngẫu nhiên
    dif = ev(f"""()=>{{const Q={T}.Sched;let seed=7;const rnd=n=>(seed=(seed*1103515245+12345)&0x7fffffff)%n;let bad=0;for(let t=0;t<200;t++){{const n=4+rnd(9),it=[],dp=[];for(let i=0;i<n;i++){{const s=i*5+rnd(6);it.push({{id:'n'+i,title:'n'+i,s,e:s+rnd(5),known:true,lock:rnd(7)===0?'actual':null}});}}for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(rnd(3)===0)dp.push({{id:i+'_'+j,fromId:'n'+i,toId:'n'+j,type:['FS','SS','FF','SF'][rnd(4)],lag:rnd(5)-1,unit:'cal'}});
      const mv={{n0:it[0].s+rnd(30)}};if(it[0].lock)delete mv.n0;const R=Q.compute(it,dp,mv,'push');const v=Object.fromEntries(it.map(x=>[x.id,mv[x.id]??x.s])),L=Object.fromEntries(it.map(x=>[x.id,x.e-x.s]));let ch=true;while(ch){{ch=false;for(const d of dp){{const a=d.fromId,b=d.toId,x=it.find(q=>q.id===b);if(x.lock)continue;const pa=(d.type[0]==='F'?v[a]+L[a]:v[a])+d.lag,need=d.type[1]==='S'?pa:pa-L[b];if(v[b]<need){{v[b]=need;ch=true;}}}}}}for(const x of it)if(R.get(x.id).s!==v[x.id])bad++;}}return bad}}""")
    chk("200 mạng ngẫu nhiên khớp bộ tính độc lập", dif == 0, dif)
    # ===== H. lưu, tải lại, JSON, quên =====
    nd = ev(f"{T}.Data.schedule.deps.length"); pg.wait_for_timeout(600); pg.reload(); ready(); chk("tải lại trang: giữ phụ thuộc và phương án, không giữ mô phỏng dở", ev(f"[{T}.Data.schedule.deps.length,{T}.Data.schedule.scenarios.length,Object.keys({S}.moves).length]") == [nd, 1, 0])
    js = ev(f"JSON.stringify({{schemaVersion:10,notes:{T}.Data.notes,...{T}.Entity.pack()}})")
    def imp(mode):
        pg.set_input_files("#fileJson", files=[dict(name="x.json", mimeType="application/json", buffer=js.encode())]); pg.wait_for_timeout(400); ev(f"m=>{T}.App.applyImport(m)", mode); pg.wait_for_timeout(300)
    imp("merge"); imp("merge"); chk("JSON Merge 2 lần: phụ thuộc và phương án không nhân đôi", ev(f"[{T}.Data.schedule.deps.length,{T}.Data.schedule.scenarios.length]") == [nd, 1])
    ev(f"id=>{T}.Data.remove(id)", ky); chk("xóa mốc: phụ thuộc liên quan được gỡ", ev(f"{T}.Data.schedule.deps.length") == nd - 2)
    with pg.expect_download(): ev("()=>{window.prompt=()=>'XOA';window.confirm=()=>true;}"); ev(f"{T}.ExcelSourceManager.forget('all')")
    pg.wait_for_timeout(500); chk("Quên toàn bộ: sạch cả phụ thuộc và phương án", ev(f"[{T}.Data.schedule.deps.length,{T}.Data.schedule.scenarios.length]") == [0, 0])
    # ===== I. gói từ Excel Live =====
    f = os.path.join(tempfile.mkdtemp(), "mau.xlsx"); sw.build(f); hx = hashlib.sha256(open(f, "rb").read()).hexdigest()
    pg.set_input_files("#xlFile", f); pg.wait_for_timeout(800); ev(f"{T}.ExcelSourceManager.apply()"); pg.wait_for_timeout(800)
    ev("()=>document.getElementById('excelLiveOverlay').classList.remove('open')"); ev(f"()=>{{{S}.asOf='2027-01-14';{S}.setPkg('x:'+{T}.HDCPAdapter.key({json.dumps(sw.XL)}));{T}.Views.open('sim');}}")
    c = st(); chk("gói Excel: đủ 11 hồ sơ + tờ trình + hạn TTr", len(c) == 13, list(c)); hn = db()
    ns = ev(f"{S}.suggest()"); pg.wait_for_timeout(50); c = st(); chk("gợi ý phụ thuộc theo ngày, nối mốc cuối vào hạn TTr", ns == 12 and c["Hạn TTr"]["slack"] == (date(2027, 6, 30) - date(2027, 1, 28)).days, (ns, c["Hạn TTr"]))
    nx = ev(f"JSON.stringify({T}.Data.notes)"); move(c["QĐKHTh"]["id"], "22/01/2027"); c = st()
    chk("mốc Excel trước ngày chốt khóa, sau ngày chốt dời trong mô phỏng", c["QĐPDTK"]["state"] == "actual" and c["ký HĐ"]["shift"] == 7, {k: (v["state"], v["shift"]) for k, v in c.items()})
    dlg.clear(); ev(f"{T}.Views.render()"); pg.click('[data-sim="apply"]'); pg.wait_for_timeout(100)
    chk("áp dụng bị từ chối với mốc Excel; note Excel không đổi", any("lấy từ Excel" in d for d in dlg) and ev(f"JSON.stringify({T}.Data.notes)") == nx, dlg)
    if shots: pg.screenshot(path=f"{shots}/sim_excel.png")
    # lớp dự báo trên Timeline
    pg.check("#simTl"); pg.click("#viewsClose"); ev(f"{T}.Timeline.fitAll()"); pg.wait_for_timeout(500)
    chk("Timeline: có lớp dự báo và băng thông báo", pg.locator(".sim-ghost.mv").count() >= 5 and "Dữ liệu gốc không đổi" in pg.inner_text("#simBanner"))
    if shots: pg.screenshot(path=f"{shots}/sim_timeline.png")
    g = pg.locator(".sim-ghost.mv").last; i2 = g.get_attribute("data-simghost"); s0 = ev(f"i=>{S}.state().R.get(i).shift", i2); bx = g.bounding_box(); q = ev(f"{T}.Timeline.pxDay"); k = max(3, round(40 / q))
    pg.mouse.move(bx["x"] + 5, bx["y"] + 6); pg.mouse.down(); pg.mouse.move(bx["x"] + 5 + q * k, bx["y"] + 6, steps=6); pg.mouse.up(); pg.wait_for_timeout(200)
    chk("kéo ngay trên Timeline chính", ev(f"i=>{S}.state().R.get(i).shift", i2) == s0 + k, (s0, k, ev(f"i=>{S}.state().R.get(i).shift", i2)))
    pg.click('#simBanner [data-b="off"]'); chk("tắt lớp dự báo: Timeline sạch", pg.locator(".sim-ghost,#simBanner").count() == 0)
    chk("SHA-256 workbook Excel không đổi", hashlib.sha256(open(f, "rb").read()).hexdigest() == hx)
    ev(f"{T}.Views.open('sim')")
    with pg.expect_download() as d: pg.click('[data-sim="xlsx"]')
    o = os.path.join(tempfile.mkdtemp(), "o.xlsx"); d.value.save_as(o); wb = openpyxl.load_workbook(o); chk("xuất Excel: 2 sheet, có cột Vì sao", wb.sheetnames == ["Mo_phong", "Phu_thuoc"] and wb["Mo_phong"]["J1"].value == "Vì sao" and wb["Mo_phong"].max_row == 14)
    chk("không lỗi JS", not errs, errs[:3])
print(f"{ok} đạt, {bad} lỗi"); sys.exit(1 if bad else 0)
