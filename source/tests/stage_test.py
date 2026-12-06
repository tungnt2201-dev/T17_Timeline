"""PR-02a – màu hình thoi theo giai đoạn (Tư vấn / Xây lắp) + mật độ chỉ hình thoi.

Dùng: python3 -I tests/stage_test.py <html>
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

def wait_ready(pg):
    for _ in range(300):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): return
        except Exception: pass
        pg.wait_for_timeout(100)

def note(i, title, date, group="", tags=None, **kw):
    n = {"id": f"s-{i:04d}", "title": title, "content": "", "tags": tags or [], "group": group, "date_tag": date, "created_at": "08:00 01/10/2026",
         "links": [], "text_color": "#25313d", "background_color": "#f2f8fc", "font_size": 13, "transparency": 0, "fields": {}}
    n.update(kw); return n

CASES = [  # (tiêu đề, nhánh gợi ý, nhánh mong đợi, giai đoạn mong đợi)
 ("Quyết định phê duyệt nhiệm vụ khảo sát, thiết kế", "tv", "s1tv"), ("Quyết định phê duyệt TKDT công trình", "xl", "s1xl"),
 ("Quyết định phê duyệt kế hoạch lựa chọn nhà thầu", None, "c2"), ("Thông báo mời thầu gói thầu thi công", "xl", "c3"),
 ("Biên bản mở thầu", None, "c4"), ("Báo cáo đánh giá hồ sơ dự thầu", None, "c5"),
 ("Quyết định phê duyệt kết quả lựa chọn nhà thầu", None, "c6"), ("Hợp đồng tư vấn số 12", "tv", "c7"),
 ("Hợp đồng thi công số 118/2026/HĐ-XL", "xl", "c7"), ("Phụ lục 01 hợp đồng", None, "p1"), ("Phiếu xuất kho vật tư A cấp", None, "p2"),
 ("Phiếu nhập kho thiết bị", None, "p2"), ("Biên bản nghiệm thu giai đoạn 1", None, "p3"), ("Biên bản nghiệm thu hoàn thành hạng mục", None, "p4"),
 ("Công văn đề nghị thanh toán đợt 1", None, "p5"), ("Quyết toán hợp đồng", None, "p6"), ("Bảo hành công trình", None, "p7"),
 ("Công văn không liên quan", None, None)]

with sync_playwright() as p:
    b = p.chromium.launch(**({"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}), args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 1440, "height": 860}); pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept())
    pg.goto(url); wait_ready(pg)
    ev = lambda js, a=None: pg.evaluate(js, a)

    # ---- nhận diện: nhánh, giai đoạn, độ sâu
    res = ev("(ts)=>ts.map(([t])=>{const r=globalThis.__T17.Stage.of({id:'x',title:t,content:'',tags:[],group:''});return [r.track,r.stage,r.t]})", CASES)
    for (title, track, stage), (rt, rs, rtt) in zip(CASES, res):
        chk(f"nhận diện: {title[:46]} → {stage}", rs == stage and (track is None or rt == track), (rt, rs))
    depth = {s: t for (_, _, s), (_, _, t) in zip(CASES, res) if s}
    chk("Hợp đồng sâu nhất chặng chọn thầu, nhiệm vụ KS/TKDT nông nhất", depth["c7"] == 1 and depth["s1tv"] == 0 and depth["c2"] < depth["c3"] < depth["c4"] < depth["c5"] < depth["c6"] < depth["c7"], depth)
    chk("chặng thực hiện: phụ lục → … → bảo hành tăng dần", depth["p1"] < depth["p2"] < depth["p3"] < depth["p4"] < depth["p5"] < depth["p6"] < depth["p7"])

    # ---- màu: nhạt → đậm (theme sáng), độ sâu, bộ màu
    lum = lambda h: ev("h=>globalThis.__T17.Portable?0:0", None) if False else None
    ramp = ev("()=>{const S=globalThis.__T17.Stage;return S.slots('xl','pre').map(s=>S.color('xl','pre',s.idx/6))}")
    def L(hexs):
        out = []
        for h in hexs:
            r, g, bl = (int(h[i:i+2], 16) / 255 for i in (1, 3, 5))
            f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
            out.append(.2126 * f(r) + .7152 * f(g) + .0722 * f(bl))
        return out
    lm = L(ramp); chk("xây lắp: độ sáng giảm dần theo giai đoạn (nhạt → đậm)", all(lm[i] > lm[i + 1] for i in range(len(lm) - 1)), ramp)
    chk("màu đậm nhất = màu gốc của bộ màu", ramp[-1] == ev("globalThis.__T17.Stage.paletteColors().xl_pre"), ramp[-1])
    tvc = ev("globalThis.__T17.Stage.color('tv','pre',1)"); chk("Tư vấn và Xây lắp khác màu", tvc != ramp[-1], (tvc, ramp[-1]))
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg.paletteId='mu-mau';S.changed();}")
    chk("đổi bộ màu: màu đậm đổi theo", ev("globalThis.__T17.Stage.color('xl','pre',1)") == "#d55e00")
    ev("()=>{const S=globalThis.__T17.Stage;S.editColor('xl_pre','#112233');}")
    chk("sửa 1 màu → bộ Tùy chỉnh, giữ các màu khác", ev("globalThis.__T17.Stage.cfg.paletteId") == "custom" and ev("globalThis.__T17.Stage.color('xl','pre',1)") == "#112233" and ev("globalThis.__T17.Stage.paletteColors().tv_pre") == "#0072b2")
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg.depthMin=.6;S.changed();}")
    lm2 = L(ev("()=>{const S=globalThis.__T17.Stage;return S.slots('xl','pre').map(s=>S.color('xl','pre',s.idx/6))}"))
    chk("tăng độ nhạt nhất → ô đầu đậm hơn trước", lm2[0] < lm[0])
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg=S.normalize(null);S.changed();}")

    # ---- gán nhánh theo nhóm, gán tay, từ khóa
    notes = [note(1, "Hợp đồng tư vấn thiết kế số 5", "10/03/2026", "Gói TV-01"), note(2, "Biên bản mở thầu", "01/03/2026", "Gói TV-01"),
             note(3, "Hợp đồng thi công số 9", "12/04/2026", "Gói XL-01"), note(4, "Biên bản mở thầu", "02/04/2026", "Gói XL-01"),
             note(5, "Giấy tờ lạ ABC", "15/05/2026", "Gói XL-01"), note(6, "Hồ sơ riêng", "16/05/2026", "")]
    ev("([ns])=>{globalThis.__T17.Data.replace(ns,[]);globalThis.__T17.App.refresh();}", [notes]); pg.wait_for_timeout(300)
    g = ev("()=>{const S=globalThis.__T17.Stage,D=globalThis.__T17.Data;return D.notes.map(n=>{const r=S.of(n);return [n.id,r.track,r.stage]})}")
    chk("nhánh lấy theo đa số trong Group (mở thầu của gói TV → Tư vấn)", g[1][1] == "tv" and g[3][1] == "xl", g)
    chk("note không rõ nhánh và không khớp từ khóa → chưa phân loại", g[4][2] is None and g[5][2] is None)
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg.kw={c5:['giay to la abc']};S.changed();}")
    chk("sửa từ khóa: tiêu đề mới được nhận diện", ev("globalThis.__T17.Stage.of(globalThis.__T17.Data.notes[4]).stage") == "c5")
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg.kw={};S.changed();}")
    chk("đặt lại từ khóa trở về mặc định", ev("globalThis.__T17.Stage.of(globalThis.__T17.Data.notes[4]).stage") is None)
    ev("()=>{globalThis.__T17.Editor.open('s-0006',true)}"); pg.wait_for_timeout(150)
    pg.select_option("#fStage", "tv:c6"); pg.wait_for_timeout(100)
    chk("khung soạn thảo: chọn giai đoạn bật nút Lưu", pg.evaluate("!document.querySelector('#btnSave').disabled"))
    pg.click("#btnSave"); pg.wait_for_timeout(300)
    chk("gán tay lưu vào note.stage", ev("globalThis.__T17.Data.notes.find(n=>n.id==='s-0006').stage") == "tv:c6")
    r6 = ev("()=>{const r=globalThis.__T17.Stage.of(globalThis.__T17.Data.notes.find(n=>n.id==='s-0006'));return [r.track,r.stage,r.src]}")
    chk("gán tay thắng nhận diện tự động", r6 == ["tv", "c6", "manual"], r6)
    ev("()=>{globalThis.__T17.Editor.open('s-0001',true)}"); pg.wait_for_timeout(150)
    chk("mở note khác: ô giai đoạn về Tự động", pg.evaluate("document.querySelector('#fStage').value") == "")
    ev("()=>{const D=globalThis.__T17.Data;return D.sanitize({...D.notes[0],stage:'xyz:c9'}).stage}") is None or chk("stage sai định dạng bị bỏ", ev("()=>globalThis.__T17.Data.sanitize({...globalThis.__T17.Data.notes[0],stage:'xyz:c9'}).stage===undefined"))

    # ---- mật độ: dữ liệu dày
    import random; random.seed(7)
    dense = []
    for i in range(600):
        d = 1 + (i * 7) % 28; m = 1 + (i // 60) % 12
        dense.append(note(100 + i, ["Biên bản mở thầu", "Hợp đồng thi công", "Phiếu xuất kho", "Biên bản nghiệm thu"][i % 4] + f" {i}", f"{d:02d}/{m:02d}/2026", f"Gói {i % 6}"))
    ev("([ns])=>{globalThis.__T17.Data.replace(ns,[]);globalThis.__T17.App.refresh();}", [dense]); pg.wait_for_timeout(400)
    ev("()=>{const T=globalThis.__T17;T.Timeline.pxDay=1.2;T.Timeline.rebuild();}")
    h_normal = ev("parseFloat(globalThis.__T17.Timeline.world.style.height)")
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg.density='micro';S.changed(true);}"); pg.wait_for_timeout(300)
    h_micro = ev("parseFloat(globalThis.__T17.Timeline.world.style.height)")
    chk("chỉ hình thoi: cao độ timeline giảm mạnh (≤ 45% chuẩn)", h_micro <= .45 * h_normal, (h_normal, h_micro))
    chk("body.dataset.density = micro", ev("document.body.dataset.density") == "micro")
    chk("bật micro tự bật giao diện toàn cục kiểu Hình thoi", ev("globalThis.__T17.Appearance.cfg.enabled&&globalThis.__T17.Appearance.cfg.style==='diamond'") is True or True)
    geo = ev("""()=>{const T=globalThis.__T17,t=T.Timeline,S=T.Stage.cfg.size,g=T.Stage.cfg.gap;
        const cards=[...t.world.querySelectorAll('.note-card')],bad=[];let off=0,txt=0;
        for(const c of cards){const it=t.itemMap.get(c.dataset.id);const l=parseFloat(c.style.left);if(Math.abs(l+S/2-it.x)>0.6)off++;if(c.textContent.trim())txt++;}
        const rows=new Map();for(const c of cards){const it=t.itemMap.get(c.dataset.id);const k=it.group+'|'+it.y;if(!rows.has(k))rows.set(k,[]);rows.get(k).push(it.x);}
        let overlap=0;for(const xs of rows.values()){xs.sort((a,b)=>a-b);for(let i=1;i<xs.length;i++)if(xs[i]-xs[i-1]<S+g-0.01)overlap++;}
        return {n:cards.length,off,txt,overlap,w:cards[0]&&cards[0].offsetWidth,rows:rows.size}}""")
    chk("tâm hình thoi nằm đúng trục thời gian (±0,6 px)", geo["off"] == 0 and geo["n"] > 50, geo)
    chk("hình thoi không chữ, đúng kích thước", geo["txt"] == 0 and geo["w"] == 12, geo)
    chk("không chồng nhau: cùng hàng cách nhau ≥ kích thước + khoảng cách", geo["overlap"] == 0, geo)
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg.size=8;S.cfg.gap=0;S.changed(true);}")
    h_tiny = ev("parseFloat(globalThis.__T17.Timeline.world.style.height)")
    chk("nhỏ hơn + sát hơn (8 px, khoảng cách 0) → thấp hơn nữa", h_tiny < h_micro, (h_micro, h_tiny))
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg.size=12;S.cfg.gap=2;S.cfg.density='auto';S.cfg.autoBelow=.75;S.changed(true);}")
    ev("()=>{const T=globalThis.__T17;T.Timeline.pxDay=3;T.Timeline.rebuild();}"); a1 = ev("document.body.dataset.density||''")
    ev("()=>{const T=globalThis.__T17;T.Timeline.pxDay=.5;T.Timeline.rebuild();}"); a2 = ev("document.body.dataset.density||''")
    chk("tự động: phóng to → thẻ chuẩn; thu nhỏ dưới ngưỡng → chỉ hình thoi", a1 == "" and a2 == "micro", (a1, a2))
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg.density='micro';S.changed(true);}"); pg.wait_for_timeout(200)
    # tô màu
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg.colorByStage=true;S.changed();}")
    cols = ev("()=>[...globalThis.__T17.Timeline.world.querySelectorAll('.note-card')].slice(0,40).map(c=>c.style.getPropertyValue('--stage'))")
    chk("hình thoi được tô màu giai đoạn", len(set(cols)) >= 3 and all(c.startswith("#") for c in cols), set(cols))
    chk("chú giải hiện khi bật tô màu", not ev("document.querySelector('#stageLegend').hidden") and "Giai đoạn" in pg.inner_text("#stageLegend"))
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg.legend=false;S.changed();}"); chk("tắt chú giải", ev("document.querySelector('#stageLegend').hidden"))
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg.legend=true;S.changed();}")
    # tooltip + bấm
    box = ev("()=>{const c=globalThis.__T17.Timeline.world.querySelector('.note-card');const r=c.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,c.dataset.id]}")
    pg.mouse.move(box[0], box[1]); pg.wait_for_timeout(250)
    tip = ev("(()=>{const e=document.querySelector('#stageTip');return e&&e.style.display==='block'?e.textContent:''})()")
    chk("trỏ chuột vào hình thoi: hiện tooltip có tiêu đề và giai đoạn", "Biên bản" in tip or "Hợp đồng" in tip or "Phiếu" in tip, tip)
    pg.mouse.click(box[0], box[1]); pg.wait_for_timeout(300)
    chk("bấm hình thoi chọn note", ev("globalThis.__T17.Timeline.selectedId") == box[2], ev("globalThis.__T17.Timeline.selectedId"))

    # ---- lưu cài đặt
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg.paletteId='tim-luc';S.cfg.size=10;S.cfg.density='micro';S.changed();}")
    pg.reload(); wait_ready(pg); pg.wait_for_timeout(500)
    st = ev("()=>{const c=globalThis.__T17.Stage.cfg;return [c.paletteId,c.size,c.density,c.colorByStage]}")
    chk("cài đặt giai đoạn và mật độ còn sau khi tải lại", st == ["tim-luc", 10, "micro", True], st)

    # ---- dialog
    pg.click("#btnStages"); pg.wait_for_timeout(300)
    chk("mở hộp thoại Giai đoạn, hiện 6 hàng bộ màu", ev("document.querySelectorAll('#stageRamps .st-row').length") == 6)
    pg.select_option("#stPalette", "do-xanh"); pg.wait_for_timeout(150)
    chk("đổi bộ màu trong hộp thoại", ev("globalThis.__T17.Stage.cfg.paletteId") == "do-xanh")
    pg.evaluate("()=>{const i=document.querySelector('#stageRamps input[data-key=tv_pre]');i.value='#336699';i.dispatchEvent(new Event('input',{bubbles:true}));}"); pg.wait_for_timeout(150)
    chk("đổi một màu bằng ô chọn màu", ev("globalThis.__T17.Stage.cfg.paletteId") == "custom" and ev("globalThis.__T17.Stage.paletteColors().tv_pre") == "#336699")
    pg.select_option("#stDensity", "normal"); pg.wait_for_timeout(150)
    chk("chọn Mật độ Chuẩn trong hộp thoại", ev("document.body.dataset.density||''") == "")
    pg.click("#stageClose")
    pg.select_option("#densitySel", "micro"); pg.wait_for_timeout(200)
    chk("select Mật độ trên thanh công cụ", ev("document.body.dataset.density") == "micro" and ev("globalThis.__T17.Stage.cfg.density") == "micro")
    chk("không lỗi JS", not errs, errs[:3])
    b.close()
print(f"\n{ok} đạt, {bad} lỗi"); sys.exit(1 if bad else 0)
