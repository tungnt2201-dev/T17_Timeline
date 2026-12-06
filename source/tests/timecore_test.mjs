// TC02 – kiểm thử đơn vị TimeCore (Node ≥ 18, không cần trình duyệt).
// Dùng: node tests/timecore_test.mjs   (đặt TZ khác để chứng minh không phụ thuộc múi giờ: TZ=America/New_York node ...)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/js/timecore.js'), 'utf8');
const TC = new Function(src + ';return TimeCore;')();
let ok = 0, bad = 0;
const eq = (name, got, exp) => { const g = JSON.stringify(got), e = JSON.stringify(exp); if (g === e) ok++; else { bad++; console.log('FAIL', name, '\n  got ', g, '\n  want', e); } };

// Lịch: số ngày và chiều ngược
eq('dn 1970-01-01', TC.dn(1970, 1, 1), 0);
eq('dn 2000-03-01', TC.dn(2000, 3, 1), 11017);
let roundtrip = true;
for (let z = TC.dn(1899, 12, 1); z < TC.dn(2101, 1, 1); z += 7) { const c = TC.civil(z); if (TC.dn(c.y, c.m, c.d) !== z) { roundtrip = false; break; } }
eq('civil ↔ dn 1899–2100', roundtrip, true);
eq('năm nhuận 2028', TC.isLeap(2028), true); eq('1900 không nhuận', TC.isLeap(1900), false); eq('2000 nhuận', TC.isLeap(2000), true);

// Phân tích chuỗi
eq('dd/mm/yyyy', TC.parse('17/10/2026'), { iso: '2026-10-17', precision: 'day' });
eq('d/m/yyyy', TC.parse('2/1/2027'), { iso: '2027-01-02', precision: 'day' });
eq('yyyy-mm-dd', TC.parse('2027-01-31'), { iso: '2027-01-31', precision: 'day' });
eq('29/02/2028 hợp lệ', TC.parse('29/02/2028'), { iso: '2028-02-29', precision: 'day' });
eq('29/02/2027 không hợp lệ', TC.parse('29/02/2027'), null);
eq('31/04/2026 không hợp lệ', TC.parse('31/04/2026'), null);
eq('tháng 10/2026 → precision tháng, không bịa ngày 01', TC.parse('Tháng 10/2026'), { iso: '2026-10', precision: 'month' });
eq('10/2026', TC.parse('10/2026'), { iso: '2026-10', precision: 'month' });
eq('T3/2027', TC.parse('T3/2027'), { iso: '2027-03', precision: 'month' });
eq('năm 2026', TC.parse('năm 2026'), { iso: '2026', precision: 'year' });
eq('rỗng', TC.parse('  '), null); eq('null', TC.parse(null), null); eq('rác', TC.parse('sắp tới'), null);
eq('13/2026 sai', TC.parse('13/2026'), null);

// Hiển thị VN
eq('format ngày', TC.format('2027-01-31'), '31/01/2027');
eq('format tháng', TC.format('2026-10'), '10/2026');
eq('label tháng', TC.label('2026-10'), 'Tháng 10/2026');

// Khoảng & đếm ngày (TC02: duration 27/10–30/10 inclusive)
eq('inclusive 27/10–30/10 = 4 ngày', TC.inclusiveDays('2026-10-27', '2026-10-30'), 4);
eq('elapsed 27/10–30/10 = 3', TC.elapsedDays('2026-10-27', '2026-10-30'), 3);
eq('cùng ngày inclusive = 1', TC.inclusiveDays('2026-10-17', '2026-10-17'), 1);
eq('TC11: hạn gốc 31/01/2027 → đề xuất 30/07/2027 = 180 ngày', TC.elapsedDays('2027-01-31', '2027-07-30'), 180);
eq('TC11: hạn TTr 30/03/2027 → 30/07/2027 = 122 ngày', TC.elapsedDays('2027-03-30', '2027-07-30'), 122);
eq('HĐ ký 02/11/2026 + 90 ngày = 31/01/2027', TC.addDays('2026-11-02', 90), '2027-01-31');
eq('qua 29/02/2028', TC.addDays('2028-02-28', 2), '2028-03-01');
eq('range tháng 02/2028 = 29 ngày', (r => r.endEx - r.start)(TC.range('2028-02')), 29);
eq('range năm 2028 = 366 ngày', (r => r.endEx - r.start)(TC.range('2028')), 366);

// Excel 1900 / 1904
eq('Excel 1900: 1 = 01/01/1900', TC.fromExcelSerial(1), '1900-01-01');
eq('Excel 1900: 59 = 28/02/1900', TC.fromExcelSerial(59), '1900-02-28');
eq('Excel 1900: 60 = 29/02/1900 không tồn tại → null', TC.fromExcelSerial(60), null);
eq('Excel 1900: 61 = 01/03/1900', TC.fromExcelSerial(61), '1900-03-01');
eq('Excel 1900: 46312 = 17/10/2026', TC.fromExcelSerial(46312), '2026-10-17');
eq('Excel 1900: phần giờ không làm nhảy ngày', TC.fromExcelSerial(46312.99), '2026-10-17');
eq('Excel 1904: 0 = 01/01/1904', TC.fromExcelSerial(0, true), '1904-01-01');
eq('Excel 1904: 44850 = 17/10/2026', TC.fromExcelSerial(44850, true), '2026-10-17');
eq('Excel 0 hệ 1900 → null', TC.fromExcelSerial(0), null);

// normalize: dữ liệu cũ
eq('cũ: ngày hợp lệ → POINT', TC.normalize(null, '17/10/2026'), { kind: 'POINT', start: '2026-10-17', end: null, precision: 'day', endPrecision: 'day', layer: 'actual' });
eq('cũ: 01/01/1990 → UNSCHEDULED + cờ', TC.normalize(null, '01/01/1990'), { kind: 'UNSCHEDULED', start: null, end: null, precision: 'day', endPrecision: 'day', layer: 'actual', legacyPlaceholder: true });
eq('cũ: rỗng → UNSCHEDULED', TC.normalize(null, '').kind, 'UNSCHEDULED');
eq('cũ: rác → giữ raw', TC.normalize(null, 'quý 4/2026').raw, 'quý 4/2026');
eq('cũ: tháng → precision month', TC.normalize(null, '10/2026').precision, 'month');
eq('DURATION thiếu end → OPEN_ENDED', TC.normalize({ kind: 'DURATION', start: '2026-10-27' }).kind, 'OPEN_ENDED');
eq('POINT có end → bỏ end', TC.normalize({ kind: 'POINT', start: '2026-10-27', end: '2026-10-30' }).end, null);
eq('kind lạ → POINT', TC.normalize({ kind: 'X', start: '2026-10-27' }).kind, 'POINT');
eq('forecast giữ riêng', TC.normalize({ kind: 'DEADLINE', start: '2027-01-31', forecast: { end: '30/07/2027', status: 'review' } }).forecast, { start: null, end: '2027-07-30', status: 'REVIEW' });
const t1 = TC.normalize({ kind: 'DURATION', start: '2026-10-27', end: '2026-10-30', layer: 'plan' });
eq('normalize lũy đẳng', TC.normalize(t1), t1);

// legacyDateTag
eq('date_tag ngày', TC.legacyDateTag(t1), '27/10/2026');
eq('date_tag tháng → rỗng (không bịa ngày 01)', TC.legacyDateTag(TC.normalize(null, '10/2026')), '');

// span & validate
eq('span duration inclusive → endEx', (s => s.endEx - s.start)(TC.span(t1)), 4);
eq('span 1 ngày', (s => s.endEx - s.start)(TC.span(TC.normalize(null, '17/10/2026'))), 1);
eq('span tháng uncertain', TC.span(TC.normalize(null, '10/2026')).uncertain, true);
eq('span chưa xếp lịch = null', TC.span(TC.normalize(null, '')), null);
eq('end<start → lỗi', TC.validate(TC.normalize({ kind: 'DURATION', start: '2026-10-30', end: '2026-10-27' })).map(x => x.code), ['END_BEFORE_START']);
eq('cùng ngày hợp lệ', TC.validate(TC.normalize({ kind: 'DURATION', start: '2026-10-30', end: '2026-10-30' })), []);

// Không phụ thuộc múi giờ
eq('toLocalDate giữ ngày', TC.fromLocalDate(TC.toLocalDate('2026-03-08')), '2026-03-08');
eq('describe duration', TC.describe(t1), '27/10/2026 → 30/10/2026 · 4 ngày');

console.log(`\n${ok}/${ok + bad} passed  (TZ=${process.env.TZ || Intl.DateTimeFormat().resolvedOptions().timeZone})`);
process.exit(bad ? 1 : 0);
