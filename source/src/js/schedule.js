/* ========================= Schedule – phụ thuộc giữa các mốc và mô phỏng tiến độ Gói thầu =========================
   Data.schedule = {deps:[{id,fromId,toId,type,lag,unit}], scenarios:[{id,name,pkg,mode,asOf,moves:{noteId:ISO},created_at}]}
     type: FS (xong → bắt đầu) · SS (bắt đầu → bắt đầu) · FF (xong → xong) · SF (bắt đầu → xong); lag âm/dương; unit: cal | work (trừ T7, CN, ngày nghỉ trong Quy tắc).
   Nguyên tắc: Sched.compute() là hàm thuần, KHÔNG sửa note. Kết quả mô phỏng chỉ nằm trong Sim (bộ nhớ) tới khi người dùng lưu phương án
   (chỉ lưu vị trí kéo) hoặc bấm Áp dụng (chỉ đổi mốc dự kiến nhập tay). Không đổi: ngày thực tế, hạn chính thức, mọi note từ Excel.
*/
const Sched={
  TYPES:{FS:'Xong → Bắt đầu',SS:'Bắt đầu → Bắt đầu',FF:'Xong → Xong',SF:'Bắt đầu → Xong'},
  data(){if(!Data.schedule)Data.schedule={deps:[],scenarios:[]};return Data.schedule;},
  sanitize(x){
    const out={deps:[],scenarios:[]},pairs=new Set();
    for(const d of Array.isArray(x?.deps)?x.deps:[]){const a=String(d?.fromId||''),b=String(d?.toId||'');if(!a||!b||a===b)continue;const type=this.TYPES[d?.type]?d.type:'FS',k=a+'\n'+b+'\n'+type;if(pairs.has(k))continue;
      if(this.path(out.deps,b,a))continue;/* tạo vòng → bỏ */pairs.add(k);const lag=Math.trunc(Number(d?.lag));out.deps.push({id:String(d?.id||U.uuid()),fromId:a,toId:b,type,lag:Number.isFinite(lag)?U.clamp(lag,-3650,3650):0,unit:d?.unit==='work'?'work':'cal'});}
    const ids=new Set();
    for(const s of Array.isArray(x?.scenarios)?x.scenarios:[]){const id=String(s?.id||U.uuid()),name=String(s?.name??'').trim().slice(0,80);if(!name||!s?.pkg||ids.has(id))continue;ids.add(id);const moves={};for(const [k,v] of Object.entries(s.moves||{}))if(TimeCore.precisionOf(v)==='day')moves[k]=v;
      out.scenarios.push({id,name,pkg:String(s.pkg),mode:s.mode==='push'?'push':'keep',asOf:TimeCore.precisionOf(s.asOf)==='day'?s.asOf:'',moves,created_at:String(s.created_at||U.nowString())});}
    return out;},
  merge(a,b){if(!b)return a;const by=(k,x,y)=>{const m=new Map((x||[]).map(v=>[v.id,v]));for(const v of y||[])m.set(v.id,v);return [...m.values()];};return this.sanitize({deps:by('deps',a?.deps,b.deps),scenarios:by('s',a?.scenarios,b.scenarios)});},
  /* có đường đi from → … → to theo phụ thuộc không? trả về mảng id hoặc null */
  path(deps,from,to){const next=new Map();for(const d of deps){if(!next.has(d.fromId))next.set(d.fromId,[]);next.get(d.fromId).push(d.toId);}
    const prev=new Map([[from,null]]),q=[from];while(q.length){const x=q.shift();if(x===to){const p=[];for(let y=x;y!==null;y=prev.get(y))p.unshift(y);return p;}for(const y of next.get(x)||[])if(!prev.has(y)){prev.set(y,x);q.push(y);}}return null;},
  title(id){const n=Data.notes.find(x=>x.id===id);return n?Sim.short(n):'(mốc đã xóa)';},
  check(d,skipId){const deps=this.data().deps.filter(x=>x.id!==skipId);if(!d.fromId||!d.toId)return 'Chọn đủ hai mốc.';if(d.fromId===d.toId)return 'Một mốc không thể phụ thuộc chính nó.';
    if(deps.some(x=>x.fromId===d.fromId&&x.toId===d.toId&&x.type===d.type))return 'Phụ thuộc này đã có.';
    const p=this.path(deps,d.toId,d.fromId);if(p)return 'Không thêm được vì tạo vòng: '+[d.fromId,...p].map(i=>this.title(i)).join(' → ')+'.';return '';},
  add(d){const e=this.check(d);if(e)return{error:e};const x=this.sanitize({deps:[d]}).deps[0];this.data().deps.push(x);Data.save();return{dep:x};},
  update(id,patch){const d=this.data().deps.find(x=>x.id===id);if(!d)return{error:'Không thấy phụ thuộc'};const n={...d,...patch},e=this.check(n,id);if(e)return{error:e};Object.assign(d,this.sanitize({deps:[n]}).deps[0]);Data.save();return{dep:d};},
  removeDep(id){const s=this.data();s.deps=s.deps.filter(x=>x.id!==id);Data.save();},
  /* bỏ tham chiếu tới note không còn (gọi khi xóa) */
  prune(){const ok=new Set(Data.notes.map(n=>n.id)),s=this.data();s.deps=s.deps.filter(d=>ok.has(d.fromId)&&ok.has(d.toId));for(const c of s.scenarios)for(const k of Object.keys(c.moves))if(!ok.has(k))delete c.moves[k];},
  remap(map){if(!map?.size)return false;const f=i=>map.get(i)||i,s=this.data();this.data();Data.schedule=this.sanitize({deps:s.deps.map(d=>({...d,fromId:f(d.fromId),toId:f(d.toId)})),scenarios:s.scenarios.map(c=>({...c,moves:Object.fromEntries(Object.entries(c.moves).map(([k,v])=>[f(k),v]))}))});return true;},
  /* ---------- lịch làm việc (dn = số ngày từ 01/01/1970, thứ Năm) ---------- */
  holidays(){return new Set((Data.ruleSettings?.holidays||[]).map(h=>TimeCore.parse(h)).filter(p=>p?.precision==='day').map(p=>TimeCore.toDn(p.iso)));},
  isWork(z,hol){const w=((z+4)%7+7)%7;return w!==0&&w!==6&&!hol.has(z);},
  shift(z,n,unit,hol){if(unit!=='work')return z+n;let k=Math.abs(n),g=0;const st=n<0?-1:1;while(k>0&&g++<40000){z+=st;if(this.isWork(z,hol))k--;}return z;},
  workBetween(a,b,hol){const s=b>=a?1:-1;let n=0;for(let z=Math.min(a,b)+1;z<=Math.max(a,b);z++)if(this.isWork(z,hol))n++;return s*n;},
  /* ---------- note → mốc của mô phỏng ----------
     lock: null (dời được) | 'actual' (đã xảy ra) | 'official' (hạn chính thức); running: đã bắt đầu, chỉ ngày kết thúc dời được */
  item(n,asOf){
    const t=n.time||{},x={id:n.id,title:Sim.short(n),excel:!!n.excel,layer:t.layer||'actual',kind:t.kind,known:false,lock:null,running:false,s:null,e:null,why:''};
    const dl=t.kind==='DEADLINE'||!!n.excel?.deadline;x.deadline=dl;
    if(n.excel&&n.excel.syncStatus!=='dated'){x.why=n.excel.syncStatus==='invalid'?'Ngày trong Excel sai, cần soát':'Excel chưa có ngày';return x;}
    if(!t.start||t.kind==='UNSCHEDULED'){x.why='Chưa xếp lịch';return x;}
    if(t.precision!=='day'||(t.kind==='DURATION'&&t.endPrecision!=='day')){x.why='Mới biết '+(t.precision==='year'||t.endPrecision==='year'?'năm':'tháng')+', chưa có ngày cụ thể';return x;}
    if(t.kind==='OPEN_ENDED'){x.why='Đang diễn ra, chưa có ngày kết thúc';return x;}
    x.s=TimeCore.toDn(t.start);x.e=t.kind==='DURATION'?TimeCore.toDn(t.end):x.s;x.known=true;
    if(dl&&x.layer==='actual')x.lock='official';
    else if(x.layer==='actual'&&x.e<=asOf)x.lock='actual';
    else if(x.layer==='actual'&&x.s<=asOf)x.running=true;
    x.late=!x.lock&&x.e<asOf;/* dự kiến đã qua ngày chốt mà chưa ghi thực tế */
    return x;},
  /* Tính dự báo. items: Sched.item[], deps, moves {id:dn đích} (điểm neo = ngày bắt đầu; mốc đang chạy = ngày kết thúc),
     mode 'keep' (giữ khoảng cách đang có) | 'push' (chỉ đẩy khi hết đệm). Trả Map id → kết quả. Không sửa đầu vào. */
  compute(items,deps,moves={},mode='keep',hol=new Set()){
    const by=new Map(items.map(i=>[i.id,i])),inc=new Map(items.map(i=>[i.id,[]])),out=new Map(items.map(i=>[i.id,[]])),deg=new Map(items.map(i=>[i.id,0]));
    for(const d of deps)if(by.has(d.fromId)&&by.has(d.toId)){inc.get(d.toId).push(d);out.get(d.fromId).push(d);deg.set(d.toId,deg.get(d.toId)+1);}
    const q=items.filter(i=>!deg.get(i.id)).map(i=>i.id),order=[];while(q.length){const id=q.shift();order.push(id);for(const d of out.get(id)){deg.set(d.toId,deg.get(d.toId)-1);if(!deg.get(d.toId))q.push(d.toId);}}
    const R=new Map();for(const i of items)if(!order.includes(i.id))R.set(i.id,{id:i.id,s:i.s,e:i.e,shift:0,state:'unknown',cycle:true,cons:[],unknown:[],driver:null});
    for(const id of order){
      const it=by.get(id),len=it.known?it.e-it.s:0,cons=[],unknown=[];
      for(const d of inc.get(id)){const p=R.get(d.fromId),pi=by.get(d.fromId);if(!p||!pi.known){unknown.push(d);continue;}
        const useEnd=d.type==='FS'||d.type==='FF',toEnd=d.type==='FF'||d.type==='SF',a=useEnd?p.e:p.s,a0=useEnd?pi.e:pi.s,raw=this.shift(a,d.lag,d.unit,hol);
        const c={dep:d,anchor:a,anchor0:a0,toEnd,raw,rawS:toEnd?raw-len:raw};
        if(it.known){const t0=toEnd?it.e:it.s;c.slack=t0-raw;
          let keep=raw;if(a===a0)keep=Math.max(raw,t0);else keep=Math.max(raw,d.unit==='work'?this.shift(a,this.workBetween(a0,t0,hol),'work',hol):a+(t0-a0));c.keepS=toEnd?keep-len:keep;}
        cons.push(c);}
      const r={id,s:it.s,e:it.e,shift:0,state:'still',cons,unknown,driver:null,over:0,slack:null,own:null};R.set(id,r);
      if(!it.known){r.state='unknown';if(cons.length&&!unknown.length)r.earliest=Math.max(...cons.map(c=>c.raw));continue;}
      const worst=l=>l.reduce((m,c)=>!m||c.rawS>m.rawS?c:m,null);
      if(it.lock){r.state=it.lock;const w=cons.reduce((m,c)=>!m||c.slack<m.slack?c:m,null);if(w){r.driver=w;r.slack=w.slack;r.over=Math.max(0,-w.slack);}continue;}
      const own=Number.isInteger(moves[id])?moves[id]:null;
      if(it.running){/* đã khởi động: ngày bắt đầu là thực tế, chỉ ngày kết thúc dời */
        const st=cons.filter(c=>!c.toEnd&&c.slack<0),en=cons.filter(c=>c.toEnd);r.startConflict=st[0]||null;let e=own!==null?Math.max(own,it.s):it.e,w=null;
        for(const c of en){const v=own===null&&mode==='keep'?c.keepS+len:c.raw;if(v>e){e=v;w=c;}}
        r.e=e;r.own=own;r.driver=w;r.shift=e-it.e;r.state=w?'moved':own!==null&&own!==it.e?'dragged':'still';r.dragged=own!==null&&own!==it.e;continue;}
      const val=c=>own!==null||mode==='push'?c.rawS:c.keepS;let s,w=null;
      if(own!==null)s=own;else if(mode==='keep'&&cons.length&&!unknown.length)s=-Infinity;else s=it.s;
      for(const c of cons)if(val(c)>s){s=val(c);w=c;}
      r.own=own;r.dragged=own!==null&&own!==it.s;r.s=s;r.e=s+len;r.shift=s-it.s;r.driver=w||worst(cons);
      r.state=r.dragged?(w?'pushed':'dragged'):r.shift?'moved':'still';
      if(r.state==='still'&&cons.length)r.slack=Math.min(...cons.map(c=>it.s-c.rawS));
      r.free=cons.length?s-Math.max(...cons.map(c=>c.rawS)):null;
    }
    return R;},
  chain(R,id){const out=[id];let r=R.get(id),g=0;while(r?.driver&&g++<500){const f=r.driver.dep.fromId,p=R.get(f);if(!p||(!p.shift&&!p.dragged))break;out.unshift(f);if(p.state==='dragged')break;r=p;}return out;},
  fmt(z){return z===null||z===undefined?'—':TimeCore.format(TimeCore.fromDn(z));},
  sg(n){return (n>0?'+':'')+n+' ngày';},
  depText(c,by){const d=c.dep,a=by.get(d.fromId).title,lag=d.lag?` ${d.lag>0?'cộng':'trừ'} ${Math.abs(d.lag)} ngày${d.unit==='work'?' làm việc':''}`:'',w={FS:'xong',SS:'bắt đầu',FF:'xong',SF:'bắt đầu'}[d.type];return `«${a}» ${w} ${this.fmt(c.anchor)}${lag}`;},
  /* Lời giải thích bằng tiếng Việt cho một mốc */
  explain(it,r,R,by,mode){
    const F=z=>this.fmt(z),L=[];
    if(r.cycle)return ['Nằm trong vòng phụ thuộc nên không tính được.'];
    if(r.state==='unknown'){L.push(`Chưa đủ dữ liệu: ${it.why}. App không đoán ngày.`);if(r.earliest!==undefined)L.push(`Theo các phụ thuộc, sớm nhất là ${F(r.earliest)}.`);return L;}
    const need=c=>`${c.toEnd?'kết thúc':'bắt đầu'} không sớm hơn ${F(c.raw)}`;
    if(it.lock==='actual'){L.push(`Giữ nguyên: đã có ngày thực tế ${F(it.e)}.`);if(r.over)L.push(`Lưu ý: ngày này sớm hơn phụ thuộc ${r.over} ngày (${this.depText(r.driver,by)}). Kiểm tra lại phụ thuộc hoặc ngày ghi nhận.`);}
    else if(it.lock==='official'){L.push(`Giữ nguyên: hạn chính thức ${F(it.e)}.`);if(r.driver)L.push(r.over?`Dự báo vượt hạn ${r.over} ngày vì ${this.depText(r.driver,by)}.`:`Còn ${r.slack} ngày so với dự báo (${this.depText(r.driver,by)}).`);}
    else if(r.state==='dragged')L.push(`${it.running?'Ngày kết thúc được':'Được'} kéo ${this.sg(r.shift)}, tới ${F(it.running?r.e:r.s)}.`);
    else if(r.state==='pushed')L.push(`Được kéo tới ${F(r.own)} nhưng phải ở ${F(r.s)}: cần ${need(r.driver)} vì ${this.depText(r.driver,by)}.`);
    else if(r.state==='moved'){const c=r.driver,moved=c.anchor!==c.anchor0;
      if(!moved)L.push(`Dịch ${this.sg(r.shift)} dù chưa kéo gì: kế hoạch gốc đang sớm hơn phụ thuộc (${this.depText(c,by)}).`);
      else{const v=c.toEnd?r.e:r.s;L.push(`Dịch ${this.sg(r.shift)} theo «${by.get(c.dep.fromId).title}» (${F(c.anchor0)} → ${F(c.anchor)}).`);L.push(v===c.raw?`Phụ thuộc ${c.dep.type}: cần ${need(c)}.`:`Giữ khoảng cách đang có với mốc đó (phụ thuộc ${c.dep.type} chỉ cần ${need(c)}).`);}
      const ch=this.chain(R,it.id);if(ch.length>2)L.push('Chuỗi: '+ch.map(i=>by.get(i).title).join(' → ')+'.');}
    else{const mv=r.cons.filter(c=>c.anchor!==c.anchor0);
      if(mv.length)L.push(mode==='push'&&r.slack!==null?`Không dịch: vẫn còn đệm ${r.slack} ngày sau các mốc đứng trước.`:`Không dịch: đang do «${by.get(r.driver.dep.fromId).title}» quyết định.`);
      else L.push(r.cons.length?'Không dịch: các mốc đứng trước không đổi.':'Không dịch: không phụ thuộc mốc nào.');}
    if(it.running)L.push(`Đã bắt đầu ${F(it.s)} (thực tế), chỉ ngày kết thúc thay đổi.`);
    if(r.startConflict)L.push(`Lưu ý: bắt đầu sớm hơn phụ thuộc ${-r.startConflict.slack} ngày (${this.depText(r.startConflict,by)}).`);
    if(it.late)L.push('Đã qua ngày chốt mà chưa ghi ngày thực tế.');
    if(r.unknown.length)L.push('Chưa xét được: '+r.unknown.map(d=>`«${by.get(d.fromId)?.title}»`).join(', ')+' chưa có ngày.');
    return L;}
};

/* Mẫu vòng đời gói thầu. Số ngày CHỈ LÀ VÍ DỤ để sửa, không phải thời hạn theo quy định. [tên, tag, số ngày sau mốc trước, độ dài] */
const PackageTemplates=[
  {id:'open',name:'Đấu thầu rộng rãi',rows:[['QĐ phê duyệt TKDT','QĐPDTK',0],['QĐ phê duyệt KHLCNT','QĐKHTh',7],['Phê duyệt HSMT','HSMT',10],['Đăng tải, phát hành HSMT','TBMT',2],['Đóng thầu, mở thầu','MT',20],['Báo cáo đánh giá HSDT','BCĐG',10],['Tờ trình kết quả LCNT','TTKQ',3],['QĐ phê duyệt kết quả LCNT','QĐKQ',5],['Thông báo trúng thầu','CVTBTT',1],['Ký hợp đồng','Ký HĐ',10],['Khởi công','Khởi công',5],['Thi công','Thi công',0,90],['Nghiệm thu hoàn thành','NTHT',7]]},
  {id:'direct',name:'Chỉ định thầu',rows:[['QĐ phê duyệt TKDT','QĐPDTK',0],['Tờ trình KHLCNT','TTKHTh',1],['BC thẩm định KHLCNT','BCKHTh',1],['QĐ phê duyệt KHLCNT','QĐKHTh',2],['Thư mời','TM',2],['Biên bản đàm phán','BBĐP',2],['BC kết quả chỉ định thầu','BCCĐT',1],['QĐ chỉ định thầu','QĐCĐT',2],['Thông báo trúng thầu','CVTBTT',1],['Ký hợp đồng','Ký HĐ',2],['Khởi công','Khởi công',3],['Thi công','Thi công',0,60],['Nghiệm thu hoàn thành','NTHT',7]]}
];

const Sim={
  pkg:'',mode:'keep',asOf:'',moves:{},scen:'',onTimeline:false,form:null,undo:null,tab:'why',sel:'',
  short(n){return n.excel?(n.excel.label||n.title):n.title;},
  asOfDn(){return TimeCore.toDn(this.asOf||Entity.today());},
  can(){return !Store.readOnly&&(typeof Instance==='undefined'||Instance.owner);},
  /* ---------- gói thầu và mốc của gói ---------- */
  isPkgType(t){return /^goi thau/.test(Entity.fold(t?.name));},
  packages(){
    const ent=Data.entities.map(e=>({k:'e:'+e.id,name:e.name,pkg:this.isPkgType(Entity.type(e.typeId)),n:Entity.noteCount(e.id)})),x=new Map();
    for(const n of Data.notes)if(n.excel?.scope==='package'&&n.excel.packageKey&&n.excel.syncStatus!=='orphan'&&!x.has(n.excel.packageKey))x.set(n.excel.packageKey,{k:'x:'+n.excel.packageKey,name:(n.excel.values?.['Số gói thầu']||n.excel.packageKey)+(n.excel.values?.['Tên viết tắt TTr']?' · '+n.excel.values['Tên viết tắt TTr']:'')});
    return{pkgs:ent.filter(e=>e.pkg),excel:[...x.values()].sort((a,b)=>a.name.localeCompare(b.name,'vi')),others:ent.filter(e=>!e.pkg&&e.n>1)};},
  notesOf(k=this.pkg){
    const live=n=>!n.excel||!['orphan','ignored'].includes(n.excel.syncStatus),byX=key=>{const own=Data.notes.filter(n=>n.excel?.scope==='package'&&n.excel.packageKey===key&&live(n)),sk=new Set(own.map(n=>n.excel.submissionKey));return own.concat(Data.notes.filter(n=>n.excel?.scope==='submission'&&sk.has(n.excel.submissionKey)&&live(n)));};
    if(k.startsWith('x:'))return byX(k.slice(2));
    const id=k.slice(2),e=Entity.get(id);if(!e)return[];const out=new Map(Data.notes.filter(n=>n.entityLinks?.some(l=>l.entityId===id)&&live(n)).map(n=>[n.id,n]));
    /* đối tượng Gói thầu có mã = số gói trong Excel → lấy luôn các mốc Excel của gói đó */
    if(e.code)for(const n of byX(HDCPAdapter.key(e.code)))out.set(n.id,n);return[...out.values()];},
  state(){
    const as=this.asOfDn(),items=this.notesOf().map(n=>Sched.item(n,as)),ids=new Set(items.map(i=>i.id)),deps=Sched.data().deps.filter(d=>ids.has(d.fromId)&&ids.has(d.toId));
    const topo=new Map(items.map((i,k)=>[i.id,k])),mv={};for(const [k,v] of Object.entries(this.moves))if(ids.has(k))mv[k]=v;
    items.sort((a,b)=>(a.known?a.s:1e9)-(b.known?b.s:1e9)||a.deadline-b.deadline||(a.known?a.e-b.e:0)||(Sched.path(deps,b.id,a.id)?1:Sched.path(deps,a.id,b.id)?-1:0)||topo.get(a.id)-topo.get(b.id));
    const by=new Map(items.map(i=>[i.id,i])),R=Sched.compute(items,deps,mv,this.mode,Sched.holidays());return{items,deps,R,by};},
  setMove(id,dn){const st=this.state(),it=st.by.get(id);if(!it||!it.known)return U.toast('Mốc chưa có ngày cụ thể nên chưa mô phỏng được');if(it.lock)return U.toast(it.lock==='actual'?'Mốc đã có ngày thực tế, không dời được':'Hạn chính thức, không dời được');
    if(dn===(it.running?it.e:it.s))delete this.moves[id];else this.moves[id]=dn;this.scen='';this.refresh();},
  nudge(id,days){const st=this.state(),it=st.by.get(id),r=st.R.get(id);if(it)this.setMove(id,(it.running?r.e:r.s)+days);},
  reset(){this.moves={};this.scen='';this.refresh();},
  refresh(){if(Views.isOpen()&&Views.tab==='sim')Views.render();if(this.onTimeline)Timeline.rebuild();},
  setPkg(k){if(k===this.pkg)return;this.pkg=k;this.moves={};this.scen='';this.form=null;this.sel='';this.undo=null;this.refresh();},
  /* ---------- vẽ ---------- */
  render(){
    const P=this.packages(),all=[...P.pkgs,...P.excel,...P.others];if(!all.some(p=>p.k===this.pkg)){this.pkg=all[0]?.k||'';this.moves={};this.scen='';}
    const g=(l,a)=>a.length?`<optgroup label="${l}">${a.map(p=>`<option value="${U.esc(p.k)}"${p.k===this.pkg?' selected':''}>${U.esc(p.name)}</option>`).join('')}</optgroup>`:'',dis=this.can()?'':' disabled',body=Views.el('vwBody');
    let h=`<div class="vw-bar sim-bar"><label>Gói thầu <select id="simPkg">${g('Đối tượng Gói thầu',P.pkgs)}${g('Gói từ Excel Live',P.excel)}${g('Đối tượng khác',P.others)}</select></label><button class="btn small" data-sim="new"${dis}>＋ Gói mới từ mẫu</button>`;
    if(this.form?.k==='new'){body.innerHTML=h+'</div>'+this.newForm();this.bind(body);return;}
    if(!this.pkg){body.innerHTML=h+'</div><div class="vw-empty">Chưa có gói thầu. Bấm “＋ Gói mới từ mẫu”, hoặc đồng bộ Excel Live, hoặc gắn các mốc vào một đối tượng loại Gói thầu.</div>';this.bind(body);return;}
    const S=this.state(),n=[...S.R.values()].filter(r=>r.shift).length,over=S.items.filter(i=>i.lock==='official'&&S.R.get(i.id).over),sc=Sched.data().scenarios.filter(s=>s.pkg===this.pkg),dirty=Object.keys(this.moves).length>0;
    h+=`<span class="vw-seg"><button class="btn small${this.mode==='keep'?' active':''}" data-simmode="keep" title="Mốc sau dịch theo, giữ nguyên khoảng cách đang có">Giữ khoảng cách</button><button class="btn small${this.mode==='push'?' active':''}" data-simmode="push" title="Mốc sau chỉ dịch khi hết đệm">Chỉ đẩy khi chạm</button></span>
      <label title="Mốc ghi Thực tế có ngày từ ngày chốt trở về trước được coi là đã xảy ra và bị khóa">Ngày chốt <input type="text" id="simAsOf" class="sim-d" value="${TimeCore.format(this.asOf||Entity.today())}" placeholder="dd/mm/yyyy"></label>
      <button class="btn small" data-sim="reset"${dirty?'':' disabled'}>Đặt lại</button>
      <label><input type="checkbox" id="simTl"${this.onTimeline?' checked':''}> Hiện trên Timeline</label>
      <select id="simScen" title="Phương án đã lưu"><option value="">Phương án…</option>${sc.map(s=>`<option value="${U.esc(s.id)}"${s.id===this.scen?' selected':''}>${U.esc(s.name)}</option>`).join('')}</select>
      <button class="btn small" data-sim="save"${dirty&&this.can()?'':' disabled'}>Lưu phương án</button>${this.scen?`<button class="btn small" data-sim="delscen"${dis}>Xóa phương án</button>`:''}
      <button class="btn small" data-sim="apply"${dirty&&this.can()?'':' disabled'}>Áp dụng…</button>${this.undo?`<button class="btn small" data-sim="undo"${dis}>Hoàn tác áp dụng</button>`:''}
      <button class="btn small" data-sim="xlsx">Xuất Excel</button><button class="btn small" data-mindexp="svg">Xuất SVG</button><button class="btn small" data-mindexp="png">Xuất PNG</button></div>`;
    h+=`<div class="sim-sum${over.length?' bad':''}" id="simSum">${over.length?over.map(i=>`Vượt hạn «${U.esc(i.title)}» <b>${S.R.get(i.id).over} ngày</b>`).join(' · ')+(n?` · ${n} mốc dịch`:''):dirty||n?`${n} mốc dịch, không vượt hạn chính thức nào`:'Kéo một hình thoi màu xanh để thử. Dữ liệu gốc không đổi.'}</div>`;
    h+=`<div class="vw-scroll sim-chart">${this.chart(S)}</div><div class="sim-tabs"><button class="btn small${this.tab==='why'?' active':''}" data-simtab="why">Vì sao từng mốc dịch</button><button class="btn small${this.tab==='dep'?' active':''}" data-simtab="dep">Phụ thuộc (${S.deps.length})</button></div><div class="vw-scroll sim-low">${this.tab==='dep'?this.depTable(S,dis):this.whyTable(S)}</div>`;
    const keep=body.querySelector('.sim-low')?.scrollTop||0,ks=body.querySelector('.sim-chart')?.scrollTop||0;body.innerHTML=h;const lo=body.querySelector('.sim-low');if(lo)lo.scrollTop=keep;const c=body.querySelector('.sim-chart');if(c)c.scrollTop=ks;this.bind(body);},
  chart(S){
    const known=S.items.filter(i=>i.known);if(!known.length)return '<div class="vw-empty">Gói này chưa có mốc nào có ngày cụ thể.</div>';
    const lab=250,right=150,rh=25,top=34,W=Math.max(900,(Views.el('vwBody').clientWidth||1200)-34),z=[];for(const i of known){const r=S.R.get(i.id);z.push(i.s,i.e,r.s,r.e);}
    let a=Math.min(...z),b=Math.max(...z);const pad=Math.max(3,Math.round((b-a)*.03));a-=pad;b+=pad;const px=(W-lab-right)/(b-a),X=d=>lab+(d-a)*px,H=top+S.items.length*rh+10;this._px=px;
    let g='',ax='';const c0=TimeCore.civil(a);let y=c0.y,m=c0.m,last=-1e9;for(let k=0;k<600;k++){m++;if(m>12){m=1;y++;}const d=TimeCore.dn(y,m,1);if(d>b)break;const x=X(d);ax+=`<line class="vw-grid" x1="${x}" x2="${x}" y1="${top-6}" y2="${H-6}"/>`;if(x-last>58){ax+=`<text class="vw-ax" x="${x+3}" y="${top-12}">${String(m).padStart(2,'0')}/${y}</text>`;last=x;}}
    const ad=this.asOfDn();if(ad>=a&&ad<=b)ax+=`<line class="sim-now" x1="${X(ad)}" x2="${X(ad)}" y1="${top-6}" y2="${H-6}"/><text class="sim-nowt" x="${X(ad)+4}" y="10">Ngày chốt ${Sched.fmt(ad)}</text>`;
    const row=new Map(S.items.map((i,k)=>[i.id,top+k*rh+rh/2]));let links='';
    for(const d of S.deps){const p=S.R.get(d.fromId),t=S.R.get(d.toId);if(!S.by.get(d.fromId).known||!S.by.get(d.toId).known)continue;const x1=X(d.type==='FS'||d.type==='FF'?p.e:p.s),x2=X(d.type==='FF'||d.type==='SF'?t.e:t.s),y1=row.get(d.fromId),y2=row.get(d.toId),hot=t.driver?.dep===d&&(t.shift||t.over)&&(p.shift||p.dragged),s=y2>y1?1:-1;links+=`<path class="sim-link${hot?' hot':''}" d="M${x1},${y1+7*s} V${y2-11*s} H${x2} V${y2-7*s}"/>`;}
    const dia=(x,y,r,cls)=>`<path class="${cls}" d="M${x},${y-r} L${x+r},${y} L${x},${y+r} L${x-r},${y} Z"/>`;
    for(const i of S.items){const r=S.R.get(i.id),yy=row.get(i.id),t=i.title.length>36?i.title.slice(0,35)+'…':i.title,mv=r.shift!==0;
      g+=`<g class="sim-row${i.id===this.sel?' sel':''}" data-simrow="${U.esc(i.id)}"><rect class="sim-hit" x="0" y="${yy-rh/2}" width="${W}" height="${rh}"/><text class="sim-lbl" x="8" y="${yy+4}">${U.esc(t)}<title>${U.esc(i.title)}</title></text>`;
      if(!i.known){g+=`<text class="sim-unk" x="${lab+4}" y="${yy+4}">Chưa đủ dữ liệu: ${U.esc(i.why)}</text></g>`;continue;}
      const cls=i.lock==='official'?'official'+(r.over?' over':''):i.lock==='actual'?'actual':mv?'moved':'plan';
      if(mv){if(i.e>i.s)g+=`<rect class="sim-base" x="${X(i.s)}" y="${yy-5}" width="${Math.max(2,(i.e-i.s+1)*px)}" height="10" rx="2"/>`;else g+=dia(X(i.s),yy,6,'sim-base');g+=`<line class="sim-move" x1="${X(i.running?i.e:i.s)}" x2="${X(i.running?r.e:r.s)}" y1="${yy}" y2="${yy}"/>`;}
      const grab=i.lock?'':` data-simdrag="${U.esc(i.id)}" tabindex="0" role="slider" aria-label="${U.esc(i.title)}" aria-valuetext="${Sched.fmt(r.s)}"`;
      if(i.lock==='official'){const x=X(i.s);g+=`<g class="sim-m ${cls}"><line x1="${x}" x2="${x}" y1="${yy-10}" y2="${yy+10}"/><path d="M${x},${yy-10} h13 l-4,4.5 l4,4.5 h-13 Z"/></g>`;}
      else if(i.e>i.s)g+=`<g class="sim-m ${cls}"${grab}><rect x="${X(r.s)}" y="${yy-7}" width="${Math.max(4,(r.e-r.s+1)*px)}" height="14" rx="3"/></g>`;
      else g+=`<g class="sim-m ${cls}"${grab}>${dia(X(r.s),yy,8,'')}</g>`;
      const tx=X(Math.max(r.e+(i.e>i.s?1:0),i.e))+14;g+=`<text class="sim-date" x="${tx}" y="${yy+4}">${i.e>i.s?Sched.fmt(r.s)+' – ':''}${Sched.fmt(r.e)}${mv?` <tspan class="sim-sh">${r.shift>0?'+':''}${r.shift}</tspan>`:''}${r.over&&i.lock==='official'?` <tspan class="sim-bad">vượt ${r.over}</tspan>`:''}</text></g>`;}
    return `<svg class="vw-svg sim-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${ax}${links}${g}</svg><div class="sim-legend"><span><i class="k plan"></i>Dự kiến, kéo được</span><span><i class="k moved"></i>Dự báo sau khi dịch</span><span><i class="k base"></i>Vị trí gốc</span><span><i class="k actual"></i>Đã có ngày thực tế, khóa</span><span><i class="k off"></i>Hạn chính thức, khóa</span></div>`;},
  STATE:{dragged:'Kéo tay',pushed:'Kéo tay, bị đẩy',moved:'Dịch theo',still:'Không đổi',actual:'Thực tế, khóa',official:'Hạn chính thức',unknown:'Chưa đủ dữ liệu'},
  whyTable(S){return `<table class="vw-table sim-why"><thead><tr><th>Mốc</th><th>Ngày gốc</th><th>Dự báo</th><th>Lệch (ngày)</th><th>Trạng thái</th><th>Vì sao</th></tr></thead><tbody>${S.items.map(i=>{const r=S.R.get(i.id),dr=(s,e)=>s===null?'—':(e>s?Sched.fmt(s)+' – ':'')+Sched.fmt(e);
    return `<tr data-simrow="${U.esc(i.id)}" class="${i.id===this.sel?'sel ':''}${i.lock==='official'&&r.over?'bad':r.shift?'mv':''}"><td><b>${U.esc(i.title)}</b>${i.excel?' <span class="muted">Excel</span>':''}</td><td>${dr(i.s,i.e)}</td><td>${dr(r.s,r.e)}</td><td>${i.known&&!i.lock?`<input type="number" class="sim-n" data-simnum="${U.esc(i.id)}" value="${r.shift}" step="1" aria-label="Số ngày lệch của ${U.esc(i.title)}">`:i.lock==='official'&&r.over?`<b class="sim-bad">vượt ${r.over}</b>`:'0'}</td><td>${this.STATE[r.state]}</td><td class="sim-r">${Sched.explain(i,r,S.R,S.by,this.mode).map(x=>U.esc(x)).join(' ')}</td></tr>`;}).join('')}</tbody></table>`;},
  depTable(S,dis){const opt=(sel)=>S.items.map(i=>`<option value="${U.esc(i.id)}"${i.id===sel?' selected':''}>${U.esc(i.title)}</option>`).join(''),ty=s=>Object.entries(Sched.TYPES).map(([k,v])=>`<option value="${k}"${k===s?' selected':''}>${k} · ${v}</option>`).join(''),un=s=>`<option value="cal"${s!=='work'?' selected':''}>ngày lịch</option><option value="work"${s==='work'?' selected':''}>ngày làm việc</option>`;
    return `<div class="sim-dep"><div class="vw-bar"><select id="sdFrom"${dis}><option value="">Mốc đứng trước…</option>${opt('')}</select><select id="sdType"${dis}>${ty('FS')}</select><select id="sdTo"${dis}><option value="">Mốc đứng sau…</option>${opt('')}</select><label>Trễ <input type="number" id="sdLag" class="sim-n" value="0" step="1"${dis}></label><select id="sdUnit"${dis}>${un('cal')}</select><button class="btn small primary" data-sim="adddep"${dis}>＋ Thêm</button><button class="btn small" data-sim="suggest"${dis} title="Nối các mốc có ngày thành chuỗi FS theo thứ tự ngày, nối mốc cuối với hạn chính thức">Gợi ý theo thứ tự ngày</button></div>
      <table class="vw-table"><thead><tr><th>Mốc đứng trước</th><th>Kiểu</th><th>Mốc đứng sau</th><th>Trễ</th><th>Đơn vị</th><th></th></tr></thead><tbody>${S.deps.map(d=>`<tr data-dep="${U.esc(d.id)}"><td>${U.esc(S.by.get(d.fromId).title)}</td><td><select data-depk="type"${dis}>${ty(d.type)}</select></td><td>${U.esc(S.by.get(d.toId).title)}</td><td><input type="number" class="sim-n" data-depk="lag" value="${d.lag}" step="1"${dis}></td><td><select data-depk="unit"${dis}>${un(d.unit)}</select></td><td><button class="btn small" data-depdel="${U.esc(d.id)}"${dis}>Xóa</button></td></tr>`).join('')||'<tr><td colspan="6" class="muted">Chưa có phụ thuộc. Thêm từng dòng, hoặc bấm “Gợi ý theo thứ tự ngày” rồi sửa lại.</td></tr>'}</tbody></table></div>`;},
  /* ---------- gói mới từ mẫu ---------- */
  newForm(){const f=this.form;if(!f.rows)f.rows=PackageTemplates.find(t=>t.id===f.tpl).rows.map(r=>[...r]);const inp=(k,v,ph='',ty='text')=>`<input type="${ty}" data-nf="${k}" value="${U.esc(v||'')}" placeholder="${ph}">`;
    return `<div class="vw-scroll sim-new"><div class="sim-grid"><label>Tên gói thầu ${inp('name',f.name,'Bắt buộc')}</label><label>Số gói (mã) ${inp('code',f.code,'Trùng số gói trong Excel thì tự lấy mốc Excel')}</label><label>Quy trình <select data-nf="tpl">${PackageTemplates.map(t=>`<option value="${t.id}"${t.id===f.tpl?' selected':''}>${t.name}</option>`).join('')}</select></label><label>Ngày mốc đầu (dự kiến) ${inp('start',f.start,'dd/mm/yyyy')}</label><label>Hạn chính thức, nếu đã có ${inp('due',f.due,'dd/mm/yyyy')}</label></div>
      <p class="sim-note">Số ngày bên dưới chỉ là ví dụ để sửa, không phải thời hạn theo quy định đấu thầu.</p>
      <table class="vw-table"><thead><tr><th>Dùng</th><th>Mốc</th><th>Tag</th><th>Sau mốc trước (ngày)</th><th>Kéo dài (ngày)</th></tr></thead><tbody>${f.rows.map((r,i)=>`<tr><td><input type="checkbox" data-nr="${i}|on"${r.off?'':' checked'}></td><td><input type="text" data-nr="${i}|0" value="${U.esc(r[0])}"></td><td><input type="text" data-nr="${i}|1" value="${U.esc(r[1])}"></td><td><input type="number" min="0" class="sim-n" data-nr="${i}|2" value="${r[2]}"${i?'':' disabled'}></td><td><input type="number" min="0" class="sim-n" data-nr="${i}|3" value="${r[3]||''}" placeholder="mốc"></td></tr>`).join('')}</tbody></table>
      <div class="vw-bar" style="margin-top:10px"><button class="btn primary" data-sim="create">Tạo gói</button><button class="btn" data-sim="cancelnew">Hủy</button></div></div>`;},
  create(f){
    const name=String(f.name||'').trim(),st=TimeCore.parse(f.start),due=f.due?TimeCore.parse(f.due):null,rows=(f.rows||PackageTemplates.find(t=>t.id===f.tpl).rows).filter(r=>!r.off&&String(r[0]).trim());
    if(!name)return{error:'Nhập tên gói thầu.'};if(!st||st.precision!=='day')return{error:'Ngày mốc đầu phải là dd/mm/yyyy.'};if(f.due&&(!due||due.precision!=='day'))return{error:'Hạn chính thức phải là dd/mm/yyyy.'};if(rows.length<2)return{error:'Cần ít nhất hai mốc.'};
    let type=Data.entityTypes.find(t=>this.isPkgType(t)),made=null;if(!type){made=Entity.sanitizeType({id:'et_package',name:'Gói thầu',level:0,color:'#0f766e',parentTypes:[],props:[{label:'Hình thức LCNT',type:'text'},{label:'Giá gói thầu',type:'text'}]});type=made;}
    if(Entity.duplicate(type.id,name))return{error:'Đã có gói thầu cùng tên.'};if(made)Data.entityTypes.push(made);
    const ent=Entity.sanitizeEntity({id:U.uuid(),typeId:type.id,name,code:f.code||''});Data.entities.push(ent);if(!Data.entityRoles.includes('Gói thầu'))Data.entityRoles.push('Gói thầu');
    let z=TimeCore.toDn(st.iso),prev=null,first=true;const deps=Sched.data().deps,mk=(title,tag,time)=>{const n=Data.sanitize({id:U.uuid(),title,content:'',tags:[tag].filter(Boolean),group:name,time,date_tag:TimeCore.legacyDateTag(time),links:[],entityLinks:[{entityId:ent.id,role:'Gói thầu'}],created_at:U.nowString()});Data.notes.push(n);return n;},dep=(a,b,type,lag)=>deps.push({id:U.uuid(),fromId:a,toId:b,type,lag,unit:'cal'});
    for(const r of rows){const lag=first?0:Math.max(0,Math.trunc(+r[2]||0)),len=Math.max(0,Math.trunc(+r[3]||0)),s=z+lag,e=len>1?s+len-1:s,time=TimeCore.normalize({kind:len>1?'DURATION':'POINT',start:TimeCore.fromDn(s),end:len>1?TimeCore.fromDn(e):null,layer:'plan'}),n=mk(String(r[0]).trim(),String(r[1]||'').trim(),time);if(prev)dep(prev,n.id,'FS',lag);prev=n.id;z=e;first=false;}
    if(due){const n=mk('Hạn hoàn thành theo hợp đồng','Hạn HĐ',TimeCore.normalize({kind:'DEADLINE',start:due.iso,layer:'actual'}));dep(prev,n.id,'FF',0);}
    Data.save();App.refresh();return{entity:ent};},
  /* Gợi ý: mốc có ngày nối FS theo ngày (lag 0); mốc cuối nối FF với từng hạn. Chỉ thêm, không sửa phụ thuộc đang có. */
  suggest(){const S=this.state(),ms=S.items.filter(i=>i.known&&!i.deadline),dl=S.items.filter(i=>i.known&&i.deadline);let n=0;const t=(a,b,ty)=>{if(!Sched.check({fromId:a,toId:b,type:ty})){Sched.data().deps.push({id:U.uuid(),fromId:a,toId:b,type:ty,lag:0,unit:'cal'});n++;}};
    for(let i=1;i<ms.length;i++)if(ms[i].s>=ms[i-1].e)t(ms[i-1].id,ms[i].id,'FS');else t(ms[i-1].id,ms[i].id,'SS');if(ms.length){const last=ms.reduce((m,x)=>x.e>=m.e?x:m);for(const d of dl)t(last.id,d.id,'FF');}if(n)Data.save();return n;},
  /* ---------- lưu phương án, áp dụng, hoàn tác, xuất ---------- */
  saveScen(name){name=String(name||'').trim();if(!name)return null;const s=Sched.data(),old=s.scenarios.find(x=>x.pkg===this.pkg&&x.name===name),o={id:old?.id||U.uuid(),name,pkg:this.pkg,mode:this.mode,asOf:this.asOf||Entity.today(),moves:Object.fromEntries(Object.entries(this.moves).map(([k,v])=>[k,TimeCore.fromDn(v)])),created_at:U.nowString()};if(old)Object.assign(old,o);else s.scenarios.push(o);Data.save();this.scen=o.id;return o;},
  loadScen(id){const s=Sched.data().scenarios.find(x=>x.id===id);if(!s){this.scen='';return;}this.mode=s.mode;this.asOf=s.asOf;this.moves=Object.fromEntries(Object.entries(s.moves).map(([k,v])=>[k,TimeCore.toDn(v)]));this.scen=id;},
  applyPlan(){const S=this.state(),ch=S.items.filter(i=>i.known&&!i.lock&&S.R.get(i.id).shift);return{S,ok:ch.filter(i=>!i.excel),skip:ch.filter(i=>i.excel)};},
  apply(){const {S,ok}=this.applyPlan();if(!ok.length)return 0;this.undo=ok.map(i=>{const n=Data.notes.find(x=>x.id===i.id);return{id:i.id,time:n.time,date_tag:n.date_tag};});
    for(const i of ok){const k=Data.notes.findIndex(x=>x.id===i.id),n=Data.notes[k],r=S.R.get(i.id),dur=n.time.kind==='DURATION',time=TimeCore.normalize({...n.time,start:TimeCore.fromDn(r.s),end:dur?TimeCore.fromDn(r.e):null,baseline:n.time.baseline||{start:n.time.start,end:n.time.end}});Data.notes[k]=Data.sanitize({...n,time,date_tag:TimeCore.legacyDateTag(time),updated_at:new Date().toISOString()});}
    this.moves={};this.scen='';Data.save();App.refresh();return ok.length;},
  undoApply(){if(!this.undo)return;for(const u of this.undo){const k=Data.notes.findIndex(x=>x.id===u.id);if(k>=0)Data.notes[k]=Data.sanitize({...Data.notes[k],time:u.time,date_tag:u.date_tag});}this.undo=null;Data.save();App.refresh();},
  workbook(){const S=this.state(),D=z=>z===null?'':{t:'n',v:z+25569,z:'dd/mm/yyyy'},wb=XLSX.utils.book_new(),sh=(rows,w,n)=>{const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=w.map(wch=>({wch}));XLSX.utils.book_append_sheet(wb,ws,n);};
    sh([['Mốc','Bắt đầu gốc','Kết thúc gốc','Bắt đầu dự báo','Kết thúc dự báo','Lệch (ngày)','Vượt hạn (ngày)','Trạng thái','Nguồn','Vì sao'],...S.items.map(i=>{const r=S.R.get(i.id);return[i.title,D(i.s),D(i.e),D(r.s),D(r.e),r.shift,i.lock==='official'&&r.over||'',this.STATE[r.state],i.excel?'Excel':'Nhập tay',Sched.explain(i,r,S.R,S.by,this.mode).join(' ')];})],[36,13,13,14,14,11,14,18,10,90],'Mo_phong');
    sh([['Mốc đứng trước','Kiểu','Mốc đứng sau','Trễ','Đơn vị'],...S.deps.map(d=>[S.by.get(d.fromId).title,d.type,S.by.get(d.toId).title,d.lag,d.unit==='work'?'ngày làm việc':'ngày lịch'])],[36,8,36,8,16],'Phu_thuoc');return wb;},
  /* ---------- thao tác ---------- */
  bind(body){
    const on=(id,ev,f)=>{const e=body.querySelector('#'+id);if(e)e.addEventListener(ev,f);};
    on('simPkg','change',e=>this.setPkg(e.target.value));on('simAsOf','change',e=>{const p=TimeCore.parse(e.target.value);if(e.target.value.trim()&&p?.precision!=='day'){U.toast('Ngày chốt phải là dd/mm/yyyy');return this.refresh();}this.asOf=p?.iso||'';this.refresh();});on('simTl','change',e=>{this.onTimeline=e.target.checked;Timeline.rebuild();if(this.onTimeline)U.toast('Đã bật lớp dự báo trên Timeline. Kéo hình thoi rỗng để thử.');});on('simScen','change',e=>{if(e.target.value)this.loadScen(e.target.value);else this.reset();this.refresh();});
    const svg=body.querySelector('.sim-svg');if(svg){svg.addEventListener('pointerdown',e=>{const g=e.target.closest('[data-simdrag]');if(g&&e.button===0){e.preventDefault();this.drag(g.dataset.simdrag,e,this._px,g);}});svg.addEventListener('keydown',e=>{const g=e.target.closest('[data-simdrag]');if(!g||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();e.stopPropagation();const id=g.dataset.simdrag;this.nudge(id,(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?7:1));[...document.querySelectorAll('[data-simdrag]')].find(x=>x.dataset.simdrag===id)?.focus();});}
  },
  drag(id,e,px,el){const S=this.state(),it=S.by.get(id),r=S.R.get(id),z0=it.running?r.e:r.s,x0=e.clientX;let dd=0;const tip=document.createElement('div');tip.className='time-drag-tip';document.body.append(tip);
    const mv=ev=>{dd=Math.round((ev.clientX-x0)/px);el.style.transform=it.running?'':`translateX(${dd*px}px)`;const base=it.running?it.e:it.s;tip.textContent=`${Sched.fmt(z0+dd)} · lệch ${Sched.sg(z0+dd-base)}`;tip.style.left=`${ev.clientX+12}px`;tip.style.top=`${ev.clientY-30}px`;};
    const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);tip.remove();el.style.transform='';this.sel=id;if(dd)this.setMove(id,z0+dd);else this.refresh();};
    addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);mv(e);},
  async onClick(e){
    const rw=e.target.closest('[data-simrow]');if(rw&&!e.target.closest('input,button')&&!e.target.closest('[data-simdrag]')){this.sel=rw.dataset.simrow;Views.render();return;}
    const md=e.target.closest('[data-simmode]');if(md){this.mode=md.dataset.simmode;this.refresh();return;}const tb=e.target.closest('[data-simtab]');if(tb){this.tab=tb.dataset.simtab;Views.render();return;}
    const dl=e.target.closest('[data-depdel]');if(dl){Sched.removeDep(dl.dataset.depdel);this.refresh();return;}
    const b=e.target.closest('[data-sim]');if(!b||b.disabled)return;const a=b.dataset.sim;
    if(a==='new'){this.form={k:'new',tpl:'open',name:'',code:'',start:TimeCore.format(Entity.today()),due:''};Views.render();}
    else if(a==='cancelnew'){this.form=null;Views.render();}
    else if(a==='create'){const r=this.create(this.form);if(r.error)return alert(r.error);this.form=null;this.setPkg('e:'+r.entity.id);Views.render();U.toast('Đã tạo gói thầu, các mốc ở lớp dự kiến');}
    else if(a==='reset')this.reset();
    else if(a==='save'){const cur=Sched.data().scenarios.find(s=>s.id===this.scen),nm=prompt('Tên phương án (trùng tên sẽ ghi đè):',cur?.name||'Phương án '+(Sched.data().scenarios.filter(s=>s.pkg===this.pkg).length+1));if(nm&&this.saveScen(nm)){U.toast('Đã lưu phương án. Ngày của các mốc không đổi.');Views.render();}}
    else if(a==='delscen'){const s=Sched.data();if(confirm('Xóa phương án này?')){s.scenarios=s.scenarios.filter(x=>x.id!==this.scen);this.scen='';Data.save();Views.render();}}
    else if(a==='apply'){const {ok,skip}=this.applyPlan();if(!ok.length)return alert(skip.length?`${skip.length} mốc dịch đều lấy từ Excel nên không áp dụng được. Hãy lưu phương án, hoặc sửa ngày trong Excel.`:'Không có mốc nào dịch.');if(!confirm(`Đổi ngày dự kiến của ${ok.length} mốc nhập tay theo dự báo?\nNgày cũ được giữ làm kế hoạch gốc (baseline).${skip.length?`\n${skip.length} mốc từ Excel giữ nguyên.`:''}\nNgày thực tế và hạn chính thức không đổi.`))return;const n=this.apply();Views.render();U.toast(`Đã đổi ngày dự kiến của ${n} mốc`);}
    else if(a==='undo'){this.undoApply();Views.render();U.toast('Đã trả lại ngày trước khi áp dụng');}
    else if(a==='adddep'){const v=i=>U.$('#'+i).value,r=Sched.add({fromId:v('sdFrom'),toId:v('sdTo'),type:v('sdType'),lag:+v('sdLag'),unit:v('sdUnit')});if(r.error)return alert(r.error);this.refresh();}
    else if(a==='suggest'){const n=this.suggest();this.refresh();U.toast(n?`Đã thêm ${n} phụ thuộc gợi ý, hãy soát lại`:'Không có phụ thuộc mới để gợi ý');}
    else if(a==='xlsx'){if(!(await IO.ensureXlsx()))return;U.saveWorkbook(this.workbook(),'T17_Mo_phong_tien_do.xlsx');}},
  onChange(e){
    const t=e.target;if(t.dataset.simnum){const S=this.state(),i=S.by.get(t.dataset.simnum),v=Math.trunc(+t.value);if(Number.isFinite(v)){this.sel=i.id;this.setMove(i.id,(i.running?i.e:i.s)+v);}return true;}
    if(t.dataset.depk){const id=t.closest('[data-dep]').dataset.dep,r=Sched.update(id,{[t.dataset.depk]:t.dataset.depk==='lag'?+t.value:t.value});if(r.error)alert(r.error);this.refresh();return true;}
    if(t.dataset.nf){this.form[t.dataset.nf]=t.value;if(t.dataset.nf==='tpl'){this.form.rows=null;Views.render();}return true;}
    if(t.dataset.nr){const [i,k]=t.dataset.nr.split('|'),r=this.form.rows[+i];if(k==='on')r.off=!t.checked;else r[+k]=+k>=2?+t.value:t.value;return true;}
    return /^(sim|sd)/.test(t.id||'');},
  /* ---------- lớp dự báo trên Timeline chính ---------- */
  end(){if(!this.onTimeline||!this.pkg)return null;let m=null;for(const r of this.state().R.values())if(r.e!==null&&(m===null||r.e>m))m=r.e;return m===null?null:TimeCore.toLocalDate(TimeCore.fromDn(m));},
  paint(){const w=Timeline.world;if(!w)return;for(const x of w.querySelectorAll('.sim-ghost,.sim-gline'))x.remove();let bar=U.$('#simBanner');if(!this.onTimeline||!this.pkg||!Timeline.minDate){bar?.remove();return;}
    if(!bar){bar=document.createElement('div');bar.id='simBanner';bar.innerHTML='<span></span><button class="btn small" data-b="open">Mở bảng mô phỏng</button><button class="btn small" data-b="off">Tắt lớp dự báo</button>';Timeline.vp.parentElement.append(bar);bar.onclick=e=>{const b=e.target.closest('[data-b]')?.dataset.b;if(b==='open')Views.open('sim');if(b==='off'){this.onTimeline=false;Timeline.rebuild();if(Views.isOpen())Views.render();}};}
    const S=this.state(),px=Timeline.pxDay,m0=TimeCore.toDn(TimeCore.fromLocalDate(Timeline.minDate)),fr=document.createDocumentFragment(),name=this.packages(),nm=[...name.pkgs,...name.excel,...name.others].find(p=>p.k===this.pkg)?.name||'';
    const over=S.items.filter(i=>i.lock==='official').map(i=>S.R.get(i.id).over).reduce((a,b)=>Math.max(a,b),0);bar.firstElementChild.textContent=`Mô phỏng «${nm}»: ${[...S.R.values()].filter(r=>r.shift).length} mốc dịch${over?`, vượt hạn ${over} ngày`:''}. Dữ liệu gốc không đổi.`;
    for(const i of S.items){if(!i.known||i.lock)continue;const it=Timeline.itemMap.get(i.id);if(!it)continue;const r=S.R.get(i.id),z=i.running?r.e:r.s,z0=i.running?i.e:i.s,x=(z-m0)*px,x0=(z0-m0)*px,y=(it.y||0)-15;
      if(z!==z0){const l=document.createElement('div');l.className='sim-gline';l.style.cssText=`left:${Math.min(x,x0)}px;top:${y+6}px;width:${Math.abs(x-x0)}px`;fr.append(l);}
      const g=document.createElement('div');g.className='sim-ghost'+(z!==z0?' mv':'');g.dataset.simghost=i.id;g.style.cssText=`left:${x-6}px;top:${y}px`;g.innerHTML=`<i></i>${z!==z0?`<span>${Sched.fmt(z)} (${z>z0?'+':''}${z-z0})</span>`:''}`;g.title=i.title+'\n'+Sched.explain(i,r,S.R,S.by,this.mode).join('\n');fr.append(g);}
    w.append(fr);if(!w._simBound){w._simBound=true;w.addEventListener('pointerdown',e=>{const g=e.target.closest?.('.sim-ghost');if(!g||e.button!==0)return;e.preventDefault();e.stopPropagation();this.drag(g.dataset.simghost,e,Timeline.pxDay,g);},true);w.addEventListener('mousedown',e=>{if(e.target.closest?.('.sim-ghost')){e.stopPropagation();e.preventDefault();}},true);}}
};

/* ---------- nối vào app ---------- */
Views.TABS.push(['sim','Mô phỏng gói thầu']);Views.renderSim=()=>Sim.render();
{const r=Views.render.bind(Views);Views.render=function(){const s=this.tab==='sim';for(const id of ['vwType','vwSearch'])this.el(id).style.display=s?'none':'';if(!s||!this.isOpen())return r();for(const b of this.el('vwTabs').querySelectorAll('[data-vtab]'))b.classList.toggle('active',b.dataset.vtab==='sim');this.el('vwAsOfWrap').style.display='none';try{Sim.render();}catch(e){console.error('Sim',e);this.empty('Lỗi khi vẽ mô phỏng: '+U.esc(e.message));}};
 const c=Views.onClick.bind(Views);Views.onClick=function(e){if(this.tab==='sim'&&!e.target.closest('[data-mindexp]'))return Sim.onClick(e);return c(e);};
 const h=Views.onChange.bind(Views);Views.onChange=function(e){if(this.tab==='sim'){Sim.onChange(e);return;}return h(e);};}
Data.schedule=Data.schedule||{deps:[],scenarios:[]};
{const st=Entity.setState.bind(Entity),pk=Entity.pack.bind(Entity),mg=Entity.mergePack.bind(Entity),un=Entity.unpack.bind(Entity);
 Entity.setState=function(o){st(o);Data.schedule=Sched.sanitize(o?.schedule);};
 Entity.pack=function(){return{...pk(),schedule:Data.schedule};};
 Entity.unpack=function(o){const keep=Data.schedule,p=un(o);Data.schedule=keep;if(p)p.schedule=Sched.sanitize(o?.schedule);return p;};
 Entity.mergePack=function(p){const s=Sched.merge(Data.schedule,p?.schedule);mg(p);Data.schedule=s;};
 const ser=Data.serialize.bind(Data);Data.serialize=function(){const s=ser();return s.slice(0,-1)+',"schedule":'+JSON.stringify(this.schedule)+'}';};
 const rm=Data.remove.bind(Data);Data.remove=function(id){const s=Sched.data();s.deps=s.deps.filter(d=>d.fromId!==id&&d.toId!==id);for(const c of s.scenarios)delete c.moves[id];return rm(id);};
 const cm=SyncCommitter.commit.bind(SyncCommitter);SyncCommitter.commit=async function(plan){const r=await cm(plan);if(Sched.remap(plan.redirect))await Data.saveNow();return r;};}
{const rv=Timeline.renderVisible.bind(Timeline);Timeline.renderVisible=function(){const r=rv();try{Sim.paint();}catch(e){console.warn('Sim.paint',e);}return r;};
 const re=TimelineX.reviewEnd.bind(TimelineX);TimelineX.reviewEnd=function(){const a=re();let b=null;try{b=Sim.end();}catch{}return !a?b:!b?a:a>b?a:b;};}
