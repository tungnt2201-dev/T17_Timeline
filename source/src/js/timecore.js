/* ========================= TimeCore (schema 8) =========================
   Mô hình thời gian thuần – không dùng Date/múi giờ cho ngày thuần túy, nên không lệch ngày khi đổi timezone/DST.
   Ngày được biểu diễn bằng chuỗi ISO theo độ chính xác:
     day   : "YYYY-MM-DD"      month : "YYYY-MM"      year : "YYYY"
   Không bao giờ bịa ngày 01 cho dữ liệu dạng tháng/năm; khi cần vẽ, range() trả về cả khoảng [đầu, cuối+1).
   Quy ước khoảng: người dùng nhập ngày kết thúc INCLUSIVE (hết ngày đó); bộ máy vẽ dùng endExclusive = end + 1.
   elapsedDays = end - start (chênh lệch ngày); inclusiveDays = end - start + 1 (đếm cả hai đầu).
   Đối tượng note.time:
     { kind, start, end, precision, endPrecision, layer, baseline?, forecast?, raw?, legacyPlaceholder? }
     kind      : POINT | DURATION | DEADLINE | OPEN_ENDED | UNSCHEDULED
     start/end : ISO theo precision/endPrecision; end chỉ có với DURATION
     layer     : actual | plan | forecast – ý nghĩa của mốc chính (mặc định actual với dữ liệu cũ)
     baseline/forecast: {start,end,precision,status?} – lưu riêng, không ghi đè mốc chính
     raw       : chuỗi ngày gốc không hiểu được (giữ lại, không đoán)
*/
const TimeCore={
  KINDS:['POINT','DURATION','DEADLINE','OPEN_ENDED','UNSCHEDULED'],
  LAYERS:['actual','plan','forecast'],
  KIND_LABEL:{POINT:'Mốc',DURATION:'Khoảng thời gian',DEADLINE:'Hạn',OPEN_ENDED:'Đang diễn ra',UNSCHEDULED:'Chưa xếp lịch'},
  LEGACY_PLACEHOLDER:'01/01/1990',
  MIN_YEAR:1000,MAX_YEAR:9999,
  pad(n,w=2){return String(n).padStart(w,'0');},
  isLeap(y){return (y%4===0&&y%100!==0)||y%400===0;},
  daysInMonth(y,m){return [31,this.isLeap(y)?29:28,31,30,31,30,31,31,30,31,30,31][m-1];},
  /* Số ngày kể từ 01/01/1970 (thuật toán days_from_civil, H. Hinnant) – số nguyên, không phụ thuộc múi giờ */
  dn(y,m,d){y-=m<=2?1:0;const era=Math.floor(y/400),yoe=y-era*400,doy=Math.floor((153*(m+(m>2?-3:9))+2)/5)+d-1,doe=yoe*365+Math.floor(yoe/4)-Math.floor(yoe/100)+doy;return era*146097+doe-719468;},
  civil(z){z+=719468;const era=Math.floor(z/146097),doe=z-era*146097,yoe=Math.floor((doe-Math.floor(doe/1460)+Math.floor(doe/36524)-Math.floor(doe/146096))/365),doy=doe-(365*yoe+Math.floor(yoe/4)-Math.floor(yoe/100)),mp=Math.floor((5*doy+2)/153),d=doy-Math.floor((153*mp+2)/5)+1,m=mp+(mp<10?3:-9);return {y:yoe+era*400+(m<=2?1:0),m,d};},
  validYMD(y,m,d){return Number.isInteger(y)&&y>=this.MIN_YEAR&&y<=this.MAX_YEAR&&Number.isInteger(m)&&m>=1&&m<=12&&(d===undefined||(Number.isInteger(d)&&d>=1&&d<=this.daysInMonth(y,m)));},
  iso(y,m,d){return d===undefined?(m===undefined?String(y):`${y}-${this.pad(m)}`):`${y}-${this.pad(m)}-${this.pad(d)}`;},
  precisionOf(iso){const s=String(iso||'');return /^\d{4}-\d{2}-\d{2}$/.test(s)?'day':/^\d{4}-\d{2}$/.test(s)?'month':/^\d{4}$/.test(s)?'year':null;},
  /* Phân tích chuỗi người dùng/Excel. Trả {iso,precision} hoặc null. Chấp nhận:
     dd/mm/yyyy, d/m/yyyy, dd-mm-yyyy, dd.mm.yyyy, yyyy-mm-dd, mm/yyyy, "tháng 10/2026", "T10/2026", yyyy-mm, yyyy, "năm 2026". */
  parse(v){
    if(v===null||v===undefined)return null;
    if(typeof v==='object'&&v.iso)return this.precisionOf(v.iso)?{iso:v.iso,precision:this.precisionOf(v.iso)}:null;
    let s=String(v).trim().toLowerCase().replace(/\s+/g,' ');if(!s)return null;
    s=s.replace(/^(ngày|ngay)\s+/,'').replace(/^(tháng|thang|t)\s*/,'m').replace(/^(năm|nam)\s+/,'');
    let m;
    if((m=s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/))){const d=+m[1],mo=+m[2],y=+m[3];return this.validYMD(y,mo,d)?{iso:this.iso(y,mo,d),precision:'day'}:null;}
    if((m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))){const y=+m[1],mo=+m[2],d=+m[3];return this.validYMD(y,mo,d)?{iso:this.iso(y,mo,d),precision:'day'}:null;}
    if((m=s.match(/^m?(\d{1,2})[\/.\-](\d{4})$/))){const mo=+m[1],y=+m[2];return this.validYMD(y,mo)?{iso:this.iso(y,mo),precision:'month'}:null;}
    if((m=s.match(/^(\d{4})-(\d{1,2})$/))){const y=+m[1],mo=+m[2];return this.validYMD(y,mo)?{iso:this.iso(y,mo),precision:'month'}:null;}
    if((m=s.match(/^(\d{4})$/))){const y=+m[1];return this.validYMD(y,1)?{iso:String(y),precision:'year'}:null;}
    return null;
  },
  /* Hiển thị kiểu Việt Nam: 17/10/2026 · 10/2026 · 2026 */
  format(iso){const p=this.precisionOf(iso);if(!p)return '';const [y,m,d]=iso.split('-');return p==='day'?`${d}/${m}/${y}`:p==='month'?`${m}/${y}`:y;},
  label(iso){const p=this.precisionOf(iso);return p==='month'?'Tháng '+this.format(iso):p==='year'?'Năm '+iso:this.format(iso);},
  /* Khoảng ngày [startDn, endExclusiveDn) mà một mốc ISO bao phủ */
  range(iso){const p=this.precisionOf(iso);if(!p)return null;const [y,m,d]=iso.split('-').map(Number);
    if(p==='day'){const a=this.dn(y,m,d);return {start:a,endEx:a+1};}
    if(p==='month')return {start:this.dn(y,m,1),endEx:this.dn(y,m,1)+this.daysInMonth(y,m)};
    return {start:this.dn(y,1,1),endEx:this.dn(y+1,1,1)};},
  toDn(iso){return this.range(iso)?.start??null;},
  fromDn(z){const c=this.civil(z);return this.iso(c.y,c.m,c.d);},
  addDays(iso,n){const z=this.toDn(iso);return z===null||this.precisionOf(iso)!=='day'?null:this.fromDn(z+Math.trunc(n));},
  /* Date địa phương 00:00 – chỉ để nối với mã vẽ cũ dùng Date */
  toLocalDate(iso){const z=this.toDn(iso);if(z===null)return null;const c=this.civil(z);return new Date(c.y,c.m-1,c.d);},
  fromLocalDate(d){return d instanceof Date&&!isNaN(d)?this.iso(d.getFullYear(),d.getMonth()+1,d.getDate()):null;},
  elapsedDays(a,b){const x=this.toDn(a),y=this.toDn(b);return x===null||y===null?null:y-x;},
  inclusiveDays(a,b){const e=this.elapsedDays(a,b);return e===null?null:e+1;},
  /* Ngày Excel → ISO. Hệ 1900 có lỗi kế thừa Lotus: serial 60 là ngày 29/02/1900 không tồn tại → trả null (không đoán).
     Hệ 1904: serial 0 = 01/01/1904. Phần thập phân (giờ) bị bỏ, không làm tròn sang ngày sau. */
  fromExcelSerial(v,date1904=false){const n=Number(v);if(!Number.isFinite(n))return null;const s=Math.floor(n);
    if(date1904){if(s<0)return null;return this.fromDn(this.dn(1904,1,1)+s);}
    if(s<1||s===60)return null;return this.fromDn(this.dn(1899,12,31)+(s<60?s:s-1));},
  /* Chuẩn hóa note.time từ dữ liệu bất kỳ (schema ≤7 chỉ có date_tag). Không bao giờ bịa ngày; ngày không hiểu → raw + UNSCHEDULED. */
  normalize(t,legacyDate){
    const out={kind:'POINT',start:null,end:null,precision:'day',endPrecision:'day',layer:'actual'};
    const src=t&&typeof t==='object'?t:null;
    if(src){
      if(this.KINDS.includes(src.kind))out.kind=src.kind;
      if(this.LAYERS.includes(src.layer))out.layer=src.layer;
      const ps=this.parse(src.start),pe=this.parse(src.end);
      if(ps){out.start=ps.iso;out.precision=ps.precision;}
      if(pe){out.end=pe.iso;out.endPrecision=pe.precision;}
      if(typeof src.raw==='string'&&src.raw.trim())out.raw=src.raw.trim().slice(0,100);
      if(src.legacyPlaceholder===true)out.legacyPlaceholder=true;
      for(const k of ['baseline','forecast']){const b=src[k];if(b&&typeof b==='object'){const bs=this.parse(b.start),be=this.parse(b.end);if(bs||be){out[k]={start:bs?.iso??null,end:be?.iso??null};const st=String(b.status||'').toUpperCase();if(['REVIEW','CONFIRMED','CANCELLED','SUPERSEDED','DRAFT'].includes(st))out[k].status=st;}}}
    }else{
      const raw=String(legacyDate??'').trim();
      if(!raw||raw===this.LEGACY_PLACEHOLDER){out.kind='UNSCHEDULED';if(raw)out.legacyPlaceholder=true;}
      else{const p=this.parse(raw);if(p){out.start=p.iso;out.precision=p.precision;}else{out.kind='UNSCHEDULED';out.raw=raw.slice(0,100);}}
    }
    if(!out.start&&out.kind!=='UNSCHEDULED')out.kind='UNSCHEDULED';
    if(out.kind==='UNSCHEDULED'){out.start=null;out.end=null;}
    if(out.kind!=='DURATION'){out.end=null;}
    else if(!out.end)out.kind='OPEN_ENDED';
    if(!out.end)out.endPrecision='day';
    return out;
  },
  /* Chuỗi date_tag tương thích ngược: chỉ có giá trị khi mốc chính là NGÀY cụ thể; tháng/năm/chưa xếp lịch → '' */
  legacyDateTag(t){return t&&t.kind!=='UNSCHEDULED'&&t.precision==='day'&&t.start?this.format(t.start):'';},
  /* Khoảng vẽ của mốc chính: {start, endEx, open, uncertain} theo số ngày; null nếu chưa xếp lịch */
  span(t){if(!t||t.kind==='UNSCHEDULED'||!t.start)return null;const a=this.range(t.start);if(!a)return null;
    if(t.kind==='DURATION'&&t.end){const b=this.range(t.end);return {start:a.start,endEx:Math.max(a.start+1,b?b.endEx:a.endEx),open:false,uncertain:t.precision!=='day'||t.endPrecision!=='day'};}
    return {start:a.start,endEx:a.endEx,open:t.kind==='OPEN_ENDED',uncertain:t.precision!=='day'};},
  /* Kiểm tra chất lượng (QUALITY) – không sửa dữ liệu, chỉ trả danh sách vấn đề */
  validate(t){const out=[];if(!t)return out;
    if(t.kind==='DURATION'&&t.start&&t.end){const a=this.range(t.start),b=this.range(t.end);if(a&&b&&b.endEx<=a.start)out.push({code:'END_BEFORE_START',severity:'error',msg:'Ngày kết thúc trước ngày bắt đầu'});}
    if(t.raw)out.push({code:'UNPARSED_DATE',severity:'warning',msg:`Ngày gốc không hiểu được: "${t.raw}"`});
    if(t.legacyPlaceholder)out.push({code:'LEGACY_PLACEHOLDER',severity:'info',msg:`Ngày giữ chỗ ${this.LEGACY_PLACEHOLDER} từ phiên bản cũ đã được chuyển sang Chưa xếp lịch`});
    for(const k of ['baseline','forecast']){const b=t[k];if(b?.start&&b?.end){const x=this.range(b.start),y=this.range(b.end);if(x&&y&&y.endEx<=x.start)out.push({code:'END_BEFORE_START_'+k.toUpperCase(),severity:'error',msg:`${k}: kết thúc trước bắt đầu`});}}
    return out;},
  /* Mô tả ngắn để hiển thị trên thẻ/tooltip, kiểu VN */
  describe(t){if(!t||t.kind==='UNSCHEDULED')return t?.raw?`Chưa xếp lịch (gốc: ${t.raw})`:'Chưa xếp lịch';
    const a=this.label(t.start);
    if(t.kind==='DURATION'&&t.end){const n=t.precision==='day'&&t.endPrecision==='day'?this.inclusiveDays(t.start,t.end):null;return `${a} → ${this.label(t.end)}${n!==null?` · ${n} ngày`:''}`;}
    if(t.kind==='DEADLINE')return 'Hạn '+a;
    if(t.kind==='OPEN_ENDED')return `Từ ${a} → (chưa kết thúc)`;
    return a;}
};
