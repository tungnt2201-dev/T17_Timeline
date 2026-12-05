"""TC01 (baseline): dữ liệu đi qua serialize → replace → serialize không mất/đổi gì.

Dùng: python3 -I tests/roundtrip_test.py <html>
Kiểm tra trên dữ liệu tổng hợp đủ loại trường: ID, tiêu đề/nội dung Unicode, tag + màu tag, group, custom field,
liên kết, màu/cỡ chữ/trong suốt, quan hệ, loại quan hệ tùy chỉnh, quy tắc (kể cả rule cặp), ngày nghỉ.
Chạy hai lần liên tiếp để kiểm tra tính lũy đẳng (idempotent). Đây là cổng an toàn trước mọi migration schema.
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
    print(("PASS " if cond else "FAIL ") + name, info if not cond else ""); ok += bool(cond); bad += not cond

FIXTURE = {
 "schemaVersion": 6,
 "notes": [
  {"id": "a-001", "title": "Tờ trình 1234/TTr-SYN – gói TV & XL", "content": "Dòng 1\nDòng 2 \"ngoặc\" <b>không phải HTML</b>",
   "tags": ["Tờ trình", "Ưu tiên"], "group": "Chủ trương", "date_tag": "17/10/2026", "created_at": "08:30 17/10/2026",
   "links": [{"url": "https://example.org/a", "name": "Nguồn"}], "text_color": "#112233", "background_color": "#ddeeff",
   "font_size": 17, "transparency": 25, "fields": {"cf_so_vb": "1234/TTr-SYN"}},
  {"id": "a-002", "title": "QĐ phê duyệt", "content": "", "tags": ["Quyết định"], "group": "", "date_tag": "29/02/2028",
   "created_at": "09:00 01/03/2028", "links": [], "text_color": "#25313d", "background_color": "#f2f8fc", "font_size": 13, "transparency": 0, "fields": {}},
  {"id": "a-003", "title": "Hợp đồng 9999-HĐ/SYN", "content": "Giá trị: 1.234.567.890 đồng", "tags": ["Hợp đồng"], "group": "Hợp đồng",
   "date_tag": "31/12/2099", "created_at": "10:00 02/11/2026", "links": [], "text_color": "#25313d", "background_color": "#f9f0df",
   "font_size": 8, "transparency": 90, "fields": {"cf_so_vb": "9999-HĐ/SYN"}}],
 "relations": [{"id": "r-1", "fromId": "a-001", "toId": "a-002", "type": "Phê duyệt", "note": "QĐ phê duyệt TTr"},
               {"id": "r-2", "fromId": "a-002", "toId": "a-003", "type": "Căn cứ riêng", "note": ""}],
 "tagStyles": {"Tờ trình": {"color": "#abcdef"}},
 "relationTypes": None,  # dùng mặc định + loại tự thêm từ quan hệ
 "rules": None,
 "ruleSettings": {"holidays": ["01/01/2027", "02/09/2027"]},
 "fieldDefs": [{"key": "cf_so_vb", "label": "Số văn bản", "type": "text", "options": [], "showOnCard": True}],
}

with sync_playwright() as p:
    b = p.chromium.launch(**({"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}), args=["--no-sandbox"])
    pg = b.new_page()
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(url)
    for _ in range(200):
        try:
            if pg.evaluate(f"!!({T}&&{T}.ready&&{T}.Instance.settled)"): break
        except Exception: pass
        pg.wait_for_timeout(100)
    js = f"""fx=>{{const D={T}.Data;
      const rules=D.defaultRules().concat([D.sanitizeRule({{name:'Cặp thử',mode:'pair',aId:'a-001',bId:'a-003',min:0,max:120,unit:'calendar',severity:'warning'}})].filter(Boolean));
      D.replace(fx.notes,fx.relations,fx.tagStyles,null,rules,fx.ruleSettings,fx.fieldDefs);
      const s1=D.serialize();const o=JSON.parse(s1);
      D.replace(o.notes,o.relations,o.tagStyles,o.relationTypes,o.rules,o.ruleSettings,o.fieldDefs);
      const s2=D.serialize();const o2=JSON.parse(s2);
      D.replace(o2.notes,o2.relations,o2.tagStyles,o2.relationTypes,o2.rules,o2.ruleSettings,o2.fieldDefs);
      return {{s1,s2,s3:D.serialize(),rules:D.rules.length}};}}"""
    r = pg.evaluate(js, FIXTURE)
    o1 = json.loads(r["s1"])
    chk("lần 1 → lần 2 giống hệt (byte)", r["s1"] == r["s2"])
    chk("lần 2 → lần 3 giống hệt (lũy đẳng)", r["s2"] == r["s3"])
    ids = [n["id"] for n in o1["notes"]]
    chk("giữ nguyên ID và thứ tự note", ids == ["a-001", "a-002", "a-003"], ids)
    n1 = {n["id"]: n for n in o1["notes"]}
    for k in ["title", "content", "tags", "group", "date_tag", "created_at", "links", "text_color", "background_color", "font_size", "transparency", "fields"]:
        src = FIXTURE["notes"][0][k]
        chk(f"note a-001 giữ trường {k}", n1["a-001"][k] == src, (n1["a-001"][k], src))
    chk("ngày nhuận 29/02/2028 giữ nguyên", n1["a-002"]["date_tag"] == "29/02/2028")
    chk("cỡ chữ biên 8 và trong suốt 90 giữ nguyên", n1["a-003"]["font_size"] == 8 and n1["a-003"]["transparency"] == 90)
    chk("quan hệ giữ ID, đầu mút, loại, ghi chú", [(x["id"], x["fromId"], x["toId"], x["type"], x["note"]) for x in o1["relations"]] ==
        [("r-1", "a-001", "a-002", "Phê duyệt", "QĐ phê duyệt TTr"), ("r-2", "a-002", "a-003", "Căn cứ riêng", "")])
    chk("loại quan hệ tự thêm 'Căn cứ riêng' được tạo", any(t["name"] == "Căn cứ riêng" for t in o1["relationTypes"]))
    chk("màu tag giữ nguyên", o1["tagStyles"].get("Tờ trình", {}).get("color") == "#abcdef")
    chk("rule cặp tham chiếu ID cũ còn nguyên", any(x.get("mode") == "pair" and x.get("aId") == "a-001" and x.get("bId") == "a-003" for x in o1["rules"]))
    chk("ngày nghỉ giữ nguyên", o1["ruleSettings"]["holidays"] == ["01/01/2027", "02/09/2027"], o1["ruleSettings"])
    chk("định nghĩa trường giữ nguyên", o1["fieldDefs"] == FIXTURE["fieldDefs"], o1["fieldDefs"])
    chk("schemaVersion có mặt", isinstance(o1.get("schemaVersion"), int), o1.get("schemaVersion"))
    chk("không lỗi JS", not errs, errs[:3])
    b.close()
srv.shutdown()
print(f"\n{ok}/{ok+bad} passed")
sys.exit(1 if bad else 0)
