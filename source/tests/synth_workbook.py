"""Workbook TỔNG HỢP (dữ liệu bịa) đúng khuôn HDCP / T17_INPUT / T17_EVENTS / PLHĐ – dùng cho kiểm thử và ảnh hướng dẫn.
Không chứa hồ sơ thật nên được phép nằm trong kho. Dùng: python3 -I tests/synth_workbook.py <file.xlsx>, hoặc import build()."""
import sys, re, os, datetime as dt
from openpyxl import Workbook
from openpyxl.utils import column_index_from_string as ci
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'js', 'app.js'), encoding='utf-8').read()
A = SRC[SRC.index('const HDCPAdapter={'):]
lst = lambda k, t: [None if x == 'null' else x.strip("'") for x in re.findall(r"null|'[^']*'", re.search(k + r":\[(.*?)\]", t).group(1))]
HEAD, COLS = lst('headers', A), lst('columns', A)
SH = dict(re.findall(r"(\w+):'([^']*)'", re.search(r"sourceHeaders:\{(.*?)\}", A).group(1)))
EV = lst('headers', SRC[SRC.index('const EventsAdapter={'):])
PL = ['DocType','Số gói thầu','InstanceID','Số VB thực tế','Số VB hiển thị / dự kiến','Ngày văn bản','Status','Trích yếu / nội dung chung','Số VB liên quan','Tên viết tắt TTr','Số HĐ','Đơn vị thi công','Ngày ký HĐ gốc','Hạn HĐ gốc','Giá trị HĐ gốc sau VAT (đ)','Hạn TTr','SourceRow','Hồ sơ ID','Kiểm tra','Hạn trước điều chỉnh (nếu khác hạn gốc)','Hạn mới','Số ngày tăng / giảm']
D = lambda s: dt.datetime.strptime(s, '%d/%m/%Y') if s else None
XL, TV = 'DEMO01/XL-CĐT/KT2027', 'DEMO02/TV-CĐT/KT2027'
HD = '01-DEMO/HĐXL/2027'
def build(path, plhd=(), events=()):
    """plhd: list dict (doc, inst, so, ngay, status, han, pkg, hd); events: list dict (doc, inst, kind, so, ngay, status, flag)"""
    wb = Workbook(); h = wb.active; h.title = 'HDCP'; t = wb.create_sheet('T17_INPUT')
    for i, x in enumerate(HEAD): t.cell(1, i + 1, x)
    for c, x in SH.items(): h.cell(1, ci(c), x)
    for i in range(11): h.cell(1, ci(COLS[21 + i]), 'Ngày ' + HEAD[21 + i])
    h.cell(1, ci('AN'), 'Số QĐPDTK gộp-wr')
    rows = [dict(TT=1, AU=XL, dates=['11/01/2027','12/01/2027','13/01/2027','15/01/2027','18/01/2027','20/01/2027','21/01/2027','22/01/2027','25/01/2027','26/01/2027','28/01/2027'], CD=HD, BN='Công ty Xây lắp Mẫu A'),
            dict(TT=2, AU=TV, dates=['04/01/2027','05/01/2027','05/01/2027','06/01/2027','07/01/2027','07/01/2027','08/01/2027','08/01/2027','08/01/2027',None,'09/01/2027'], CD='02-DEMO/HĐTV/2027', BN='Công ty Tư vấn Mẫu B')]
    for k, r in enumerate(rows):
        n = 5 + k
        for c, v in dict(A=r['TT'], B=r['TT'], AU=r['AU'], L='Tờ trình số 01-DEMO/TTr-HT', E='Tuyến cáp mẫu D01 - D02', F=90, J='01/2027', M=D('04/01/2027'), N=D('30/06/2027'), O='Tuyến cáp mẫu D01-D02', BN=r['BN'], CD=r['CD'], BK='15-DEMO/QĐ', BM='26-DEMO/QĐ', AN='11-DEMO/QĐ').items(): h.cell(n, ci(c), v)
        for i, d in enumerate(r['dates']): h.cell(n, ci(COLS[21 + i]), D(d))
    e = wb.create_sheet('T17_EVENTS')
    for i, x in enumerate(EV): e.cell(1, i + 1, x)
    for k, x in enumerate(events):
        pkg = x.get('pkg', XL); v = {'EventID': '|'.join(['SOURCE', pkg, x['doc'], x['inst'], x['kind']]), 'Số gói thầu': pkg, 'DocType': x['doc'], 'InstanceID': x['inst'], 'EventKind': x['kind'], 'Số văn bản': x.get('so'), 'Ngày': D(x.get('ngay')), 'Nội dung': 'Dòng tổng hợp', 'Status': x.get('status', 'CONFIRMED'), 'DataOrigin': 'SOURCE', 'Import': x.get('flag', 'YES'), 'Số HĐ': HD}
        for i, c in enumerate(EV): e.cell(2 + k, i + 1, v.get(c))
    p = wb.create_sheet('PLHĐ')
    for i, x in enumerate(PL): p.cell(5, i + 1, x)
    for k, x in enumerate(plhd):
        pkg = x.get('pkg', XL); hd = x.get('hd', HD); han = D(x.get('han')); goc = D('30/04/2027'); key = x.get('key', '|'.join([pkg, x['doc'], x['inst']]))
        v = [x['doc'], pkg, x['inst'], x.get('so'), x.get('so') or f"{x['inst']}/{x['doc']}/{hd}", D(x.get('ngay')), x.get('status', 'REVIEW'), x.get('nd', 'Phụ lục mẫu'), None, 'Tuyến cáp mẫu', hd, 'Công ty Xây lắp Mẫu A', D('28/01/2027'), goc, 1000000000, D('30/06/2027'), 5, key, None, None, han, (han - goc).days if han else None]
        for i, c in enumerate(v): p.cell(6 + k, i + 1, c)
    for ws in wb:
        for row in ws.iter_rows():
            for c in row:
                if isinstance(c.value, dt.datetime): c.number_format = 'dd/mm/yyyy'
    wb.save(path); return path
if __name__ == '__main__':
    build(sys.argv[1], plhd=[dict(doc='PLHD_GH', inst='01', so='01-DEMO/PLHĐ', ngay='20/04/2027', status='CONFIRMED', han='15/06/2027', nd='Gia hạn thời gian thực hiện hợp đồng'), dict(doc='PLHD_GH', inst='02', status='REVIEW', han='30/07/2027', nd='Đề xuất gia hạn lần 2')])
