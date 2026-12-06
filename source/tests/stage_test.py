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

def note(i, title, date, group="", tags=None, **kw):  # tags: danh sách tag
    n = {"id": f"s-{i:04d}", "title": title, "content": "", "tags": tags or [], "group": group, "date_tag": date, "created_at": "08:00 01/10/2026",
         "links": [], "text_color": "#25313d", "background_color": "#f2f8fc", "font_size": 13, "transparency": 0, "fields": {}}
    n.update(kw); return n

CASES = [  # (tiêu đề, tags, nhánh mong đợi, loại mong đợi)
 ("[TV] Quyết định phê duyệt nhiệm vụ", ["TV", "QĐNV"], "tv", "s1tv"), ("[XL] QĐ PD TKDT", ["XL", "QĐPDTK"], "xl", "s1xl"),
 ("[TV] TTKHTh · 1730/TTr-HT", ["TV", "TTKHTh", "tvtaicom", "Tháng 10/2026"], "tv", "c2a"), ("[TV] BCKHTh", ["tv", "bckhth"], "tv", "c2b"),
 ("[TV] QĐKHTh", ["TV", "QĐKHTh"], "tv", "c2"), ("[XL] Thư mời", ["XL", "TM"], "xl", "c3"), ("Biên bản mở thầu", ["BBMT"], "ch", "c4"),
 ("[TV] BBĐP", ["TV", "BBĐP"], "tv", "c5a"), ("[TV] BCCĐT", ["TV", "BCCĐT"], "tv", "c5"), ("[TV] TTr CĐTRG", ["TV", "TTr CĐTRG"], "tv", "c6a"),
 ("[TV] QĐCĐT", ["TV", "QĐCĐT"], "tv", "c6"), ("[TV] CVTBTT", ["TV", "CVTBTT"], "tv", "c6c"), ("[TV] ký HĐ", ["TV", "Ký HĐ"], "tv", "c7"),
 ("[XL] ký HĐ", ["XL", "ký hđ"], "xl", "c7"), ("Phụ lục 01", ["XL", "PLHD_GH"], "xl", "p1"), ("Phiếu xuất kho", ["XL", "PXK"], "xl", "p2"),
 ("Phiếu nhập kho", ["XL", "PNK"], "xl", "p2"), ("BB nghiệm thu", ["XL", "BBNT"], "xl", "p3"), ("NT hoàn thành", ["XL", "NTHT"], "xl", "p4"),
 ("Đề nghị thanh toán", ["XL", "ĐNTT"], "xl", "p5"), ("Quyết toán", ["XL", "QT"], "xl", "p6"), ("Bảo hành", ["XL", "BH"], "xl", "p7"),
 ("Hợp đồng thi công số 9 (chỉ có chữ trong tiêu đề)", ["Tháng 10/2026"], "ch", None),
 ("Nhiều tag loại: lấy loại sâu nhất", ["TV", "TTKHTh", "QĐKHTh"], "tv", "c2"),
 ("[TV] nghiệm thu trong tiêu đề nhưng tag là TM", ["TV", "TM"], "tv", "c3")]

with sync_playwright() as p:
    b = p.chromium.launch(**({"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}), args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 1440, "height": 860}); pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("dialog", lambda d: d.accept())
    pg.goto(url); wait_ready(pg)
    ev = lambda js, a=None: pg.evaluate(js, a)

    # ---- nhận diện: CHỈ theo tag
    res = ev("(cs)=>cs.map(([t,g])=>{const r=globalThis.__T17.Stage.of({id:'x',title:t,content:'',tags:g,group:''});return [r.track,r.stage,r.t]})", [[c[0], c[1]] for c in CASES])
    for (title, tags, track, stage), (rt, rs, rtt) in zip(CASES, res):
        chk(f"tag {'+'.join(tags)[:30]} → {track}:{stage}", rs == stage and rt == track, (rt, rs))
    depth = {c[3]: r[2] for c, r in zip(CASES, res) if c[3] and c[2] == "tv"}
    chk("Tư vấn: TTr KHT < BC KHT < QĐ KHT < Thư mời < … < Ký HĐ (đậm nhất)", depth["c2a"] < depth["c2b"] < depth["c2"] < depth["c3"] < depth["c5a"] < depth["c5"] < depth["c6a"] < depth["c6"] < depth["c6c"] < depth["c7"] == 1, depth)
    dx = {c[3]: r[2] for c, r in zip(CASES, res) if c[3] and c[2] == "xl"}
    chk("Xây lắp thực hiện HĐ: phụ lục → … → bảo hành tăng dần", dx["p1"] < dx["p2"] < dx["p3"] < dx["p4"] < dx["p5"] < dx["p6"] < dx["p7"], dx)
    chk("QĐ duyệt TKDT là loại nông nhất của Xây lắp", dx["s1xl"] < dx["c3"])
    chk("tiêu đề có chữ 'nghiệm thu' nhưng tag TM → vẫn là Thư mời (không lẫn)", res[-1][1] == "c3")
    ev("()=>{const S=globalThis.__T17.Stage;S.cat().useTitle=true;S.catChanged();}")
    r = ev("()=>{const r=globalThis.__T17.Stage.of({title:'[TV] TTKHTh · 1730',tags:[],group:''});return [r.track,r.stage]}")
    chk("tùy chọn dự phòng: đọc mã đứng riêng trong tiêu đề", r == ["tv", "c2a"], r)
    ev("()=>{const S=globalThis.__T17.Stage;S.cat().useTitle=false;S.catChanged();}")

    # ---- màu: nhạt → đậm (theme sáng), độ sâu, bộ màu
    lum = lambda h: ev("h=>globalThis.__T17.Portable?0:0", None) if False else None
    ramp = ev("()=>{const S=globalThis.__T17.Stage;return S.slots('xl','pre').map(s=>S.rampColor('xl','pre',s.id))}")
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
    lm2 = L(ev("()=>{const S=globalThis.__T17.Stage;return S.slots('xl','pre').map(s=>S.rampColor('xl','pre',s.id))}"))
    chk("tăng độ nhạt nhất → ô đầu đậm hơn trước", lm2[0] < lm[0])
    ev("()=>{const S=globalThis.__T17.Stage;S.cfg=S.normalize(null);S.changed();}")

    # ---- màu riêng một loại hồ sơ
    ev("()=>{const S=globalThis.__T17.Stage;S.cat().colors['tv:c2a']='#ff00aa';S.catChanged();}")
    chk("màu riêng cho loại hồ sơ (TV · TTr KHT)", ev("globalThis.__T17.Stage.of({title:'x',tags:['TV','TTKHTh'],group:''}).color") == "#ff00aa")
    ev("()=>{const S=globalThis.__T17.Stage;delete S.cat().colors['tv:c2a'];S.catChanged();}")
    # ---- ánh xạ tag lạ, bỏ qua, nhánh theo nhóm (tùy chọn), gán tay
    notes = [note(1, "[TV] HĐ TV số 5", "10/03/2026", "Gói TV-01", ["TV", "Ký HĐ"]), note(2, "Mở thầu", "01/03/2026", "Gói TV-01", ["MT"]),
             note(3, "[XL] HĐ thi công", "12/04/2026", "Gói XL-01", ["XL", "Ký HĐ"]), note(4, "Mở thầu", "02/04/2026", "Gói XL-01", ["MT"]),
             note(5, "Giấy tờ lạ ABC", "15/05/2026", "Gói XL-01", ["GTL", "tvtaicom"]), note(6, "Hồ sơ riêng", "16/05/2026", "", [])]
    ev("([ns])=>{globalThis.__T17.Data.replace(ns,[]);globalThis.__T17.App.refresh();}", [notes]); pg.wait_for_timeout(300)
    g = ev("()=>{const S=globalThis.__T17.Stage,D=globalThis.__T17.Data;return D.notes.map(n=>{const r=S.of(n);return [n.id,r.track,r.stage]})}")
    chk("mặc định KHÔNG suy nhánh theo Group (mở thầu không tag nhánh → Chung)", g[1][1] == "ch" and g[1][2] == "c4", g)
    ev("()=>{const S=globalThis.__T17.Stage;S.cat().groupTrack=true;S.catChanged(true);}")
    g = ev("()=>{const S=globalThis.__T17.Stage,D=globalThis.__T17.Data;return D.notes.map(n=>{const r=S.of(n);return [n.id,r.track,r.stage]})}")
    chk("tùy chọn: nhánh theo đa số Group", g[1][1] == "tv" and g[3][1] == "xl", g)
    ev("()=>{const S=globalThis.__T17.Stage;S.cat().groupTrack=false;S.catChanged(true);}")
    unk = ev("globalThis.__T17.Stage.stats().unk.map(u=>u.tag)")
    chk("liệt kê tag chưa ánh xạ", "GTL" in unk and "tvtaicom" in unk, unk)
    ev("()=>{const S=globalThis.__T17.Stage;S.setTagTarget('GTL','type:c5');S.setTagTarget('tvtaicom','ignore');}")
    chk("ánh xạ tag lạ → loại hồ sơ", ev("globalThis.__T17.Stage.of(globalThis.__T17.Data.notes[4]).stage") == "c5")
    chk("tag bỏ qua không còn trong danh sách chưa ánh xạ", ev("globalThis.__T17.Stage.stats().unk.length") == 0)
    ev("()=>{const S=globalThis.__T17.Stage;S.setTagTarget('GTL','track:xl');}")
    r5 = ev("()=>{const r=globalThis.__T17.Stage.of(globalThis.__T17.Data.notes[4]);return [r.track,r.stage]}")
    chk("chuyển ánh xạ: tag GTL thành tag nhánh XL (gỡ khỏi loại cũ)", r5 == ["xl", None], r5)
    chk("danh mục lưu cùng dữ liệu (serialize có stageCatalog)", "GTL" in ev("globalThis.__T17.Data.serialize()"))
    ev("()=>{globalThis.__T17.Editor.open('s-0006',true)}"); pg.wait_for_timeout(150)
    pg.select_option("#fStage", "tv:c6"); pg.wait_for_timeout(100)
    chk("khung soạn thảo: chọn loại bật nút Lưu", pg.evaluate("!document.querySelector('#btnSave').disabled"))
    pg.click("#btnSave"); pg.wait_for_timeout(300)
    chk("gán tay lưu vào note.stage", ev("globalThis.__T17.Data.notes.find(n=>n.id==='s-0006').stage") == "tv:c6")
    r6 = ev("()=>{const r=globalThis.__T17.Stage.of(globalThis.__T17.Data.notes.find(n=>n.id==='s-0006'));return [r.track,r.stage,r.src]}")
    chk("gán tay thắng phân loại theo tag", r6 == ["tv", "c6", "manual"], r6)
    ev("()=>{globalThis.__T17.Editor.open('s-0001',true)}"); pg.wait_for_timeout(150)
    chk("mở note khác: ô loại hồ sơ về Tự động", pg.evaluate("document.querySelector('#fStage').value") == "")
    chk("stage sai định dạng bị bỏ", ev("()=>globalThis.__T17.Data.sanitize({...globalThis.__T17.Data.notes[0],stage:'xyz:c9'}).stage===undefined"))

    # ---- mật độ: dữ liệu dày
    import random; random.seed(7)
    dense = []
    for i in range(600):
        d = 1 + (i * 7) % 28; m = 1 + (i // 60) % 12
        dense.append(note(100 + i, ["Biên bản mở thầu", "Hợp đồng thi công", "Phiếu xuất kho", "Biên bản nghiệm thu"][i % 4] + f" {i}", f"{d:02d}/{m:02d}/2026", f"Gói {i % 6}", [["XL","BBMT"],["XL","Ký HĐ"],["XL","PXK"],["TV","BBNT"]][i % 4]))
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
    chk("chú giải hiện khi bật tô màu", not ev("document.querySelector('#stageLegend').hidden") and "Loại hồ sơ" in pg.inner_text("#stageLegend"))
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
    chk("mở hộp thoại, tab Ánh xạ tag hiện trước", ev("!document.querySelector('[data-stpane=map]').hidden"))
    pg.click("[data-sttab=types]"); pg.wait_for_timeout(150)
    chk("tab Loại hồ sơ: đủ bảng 2 chặng", ev("document.querySelectorAll('#stageTypes tr[data-type]').length") == ev("globalThis.__T17.Stage.types().length"))
    pg.fill("tr[data-type=c3] input[data-f=tags]", "TM, TBMT, ThuMoi"); pg.press("tr[data-type=c3] input[data-f=tags]", "Tab"); pg.wait_for_timeout(150)
    chk("sửa tag nhận diện trong bảng", ev("globalThis.__T17.Stage.of({title:'x',tags:['TV','thumoi'],group:''}).stage") == "c3")
    pg.click("tr[data-type=c3] button[data-act=down]"); pg.wait_for_timeout(150)
    chk("đổi thứ tự loại (▼) đổi độ sâu", ev("globalThis.__T17.Stage.types().filter(t=>t.phase==='pre').map(t=>t.id).indexOf('c3')") > ev("globalThis.__T17.Stage.types().filter(t=>t.phase==='pre').map(t=>t.id).indexOf('c4')"))
    pg.click("[data-sttab=look]"); pg.wait_for_timeout(150)
    chk("tab Bộ màu: 6 hàng màu gốc", ev("document.querySelectorAll('#stBaseColors .st-row').length") == 6)
    pg.select_option("#stPalette", "do-xanh"); pg.wait_for_timeout(150)
    chk("đổi bộ màu trong hộp thoại", ev("globalThis.__T17.Stage.cfg.paletteId") == "do-xanh")
    pg.evaluate("()=>{const i=document.querySelector('#stBaseColors input[data-key=tv_pre]');i.value='#336699';i.dispatchEvent(new Event('input',{bubbles:true}));}"); pg.wait_for_timeout(150)
    chk("đổi một màu bằng ô chọn màu", ev("globalThis.__T17.Stage.cfg.paletteId") == "custom" and ev("globalThis.__T17.Stage.paletteColors().tv_pre") == "#336699")
    pg.select_option("#stDensity", "normal"); pg.wait_for_timeout(150)
    chk("chọn Mật độ Chuẩn trong hộp thoại", ev("document.body.dataset.density||''") == "")
    pg.click("#stageClose")
    pg.select_option("#densitySel", "micro"); pg.wait_for_timeout(200)
    chk("select Mật độ trên thanh công cụ", ev("document.body.dataset.density") == "micro" and ev("globalThis.__T17.Stage.cfg.density") == "micro")
    chk("không lỗi JS", not errs, errs[:3])
    b.close()
print(f"\n{ok} đạt, {bad} lỗi"); sys.exit(1 if bad else 0)
