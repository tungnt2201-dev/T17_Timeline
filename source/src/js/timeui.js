/* ========================= Time UI (schema 8, PR-01) =========================
   - Nâng cấp dữ liệu cũ (schema ≤7) lên schema 8: sao lưu bản gốc NGUYÊN VĂN một lần, báo cáo số note chuyển đổi.
     Không ghi file ngay khi mở: dữ liệu chỉ được lưu ở schema 8 khi có thao tác lưu tiếp theo (mở lại vẫn cho cùng kết quả).
   - Hộp "Chưa xếp lịch": danh sách note không có ngày/không hiểu ngày; bấm để mở trong khung soạn thảo.
   - Hiển thị mô tả thời gian (khoảng, hạn, tháng) trên thẻ, tooltip và khung chi tiết.
*/
const TimeMigration={
  FLAG:'t17_schema8_backup',FLAG9:'t17_schema9_backup',report:null,
  done(f=this.FLAG){try{return Store.mode==='file'?!!Store.prefGet?.(f):!!localStorage.getItem(f);}catch{return false;}},
  mark(v,f=this.FLAG){try{if(Store.mode==='file')Store.prefSet?.(f,v);else localStorage.setItem(f,JSON.stringify(v));}catch(e){console.warn('TimeMigration.mark',e);}},
  /* raw: chuỗi JSON gốc đọc từ kho; ver: schemaVersion gốc */
  async after(raw,ver){
    const r={from:ver,to:Data.schemaVersion,notes:Data.notes.length,unscheduled:0,placeholder:0,unparsed:0,month:0,year:0,at:new Date().toISOString()};
    for(const n of Data.notes){const t=n.time;if(!t)continue;if(t.kind==='UNSCHEDULED')r.unscheduled++;if(t.legacyPlaceholder)r.placeholder++;if(t.raw)r.unparsed++;if(t.precision==='month')r.month++;if(t.precision==='year')r.year++;}
    /* ≤7 → bản sao lưu "schema8" (đổi cách hiểu ngày); đúng 8 → "schema9" (chỉ thêm đối tượng, không đổi dữ liệu cũ) */
    const tag=ver<8?8:Data.schemaVersion,flag=ver<8?this.FLAG:(Data.schemaVersion===9?this.FLAG9:`t17_schema${Data.schemaVersion}_backup`);
    this.report=r;if(this.done(flag))return r;
    let where='';
    try{
      if(Store.mode==='file'&&typeof Portable!=='undefined'&&Store.backupDir){where=`${Store.backupDir}/before_schema${tag}_${Store.stamp()}.json`;await Portable.writeAtomic(where,raw);}
      else{const k=`t17timeline_backup_schema${ver}`;if(!localStorage.getItem(k))localStorage.setItem(k,raw);where='localStorage:'+k;}
    }catch(e){console.warn('TimeMigration backup',e);where='';}
    if(where){this.mark({...r,backup:where},flag);console.info('[T17] schema',ver,'→',Data.schemaVersion,r,where);
      if(ver<8&&(r.placeholder||r.unparsed))U.toast(`Đã nâng cấp dữ liệu (schema ${ver} → ${Data.schemaVersion}): ${r.placeholder+r.unparsed} note chưa có ngày thật được chuyển vào “Chưa xếp lịch”. Bản gốc đã sao lưu.`);}
    return r;}
};
{const load=Data.load.bind(Data);Data.load=function(){let raw=null,ver=null;try{raw=Store.readRaw(this.KEY);if(raw){const o=JSON.parse(raw);ver=Array.isArray(o)?5:Number(o?.schemaVersion)||6;}}catch{raw=null;}
 const r=load();if(raw&&ver<this.schemaVersion)Promise.resolve().then(()=>TimeMigration.after(raw,ver)).catch(e=>console.warn(e));return r;};}

const TimeUI={
  unscheduled(){return Data.notes.filter(n=>!TimeCore.span(n.time));},
  init(){
    const bar=U.$('.timeline-toolbar');if(!bar||U.$('#btnUnscheduled'))return;
    const b=document.createElement('button');b.id='btnUnscheduled';b.className='btn';b.type='button';b.title='Note chưa có ngày (không vẽ trên trục). Bấm để xem và gán ngày.';
    bar.append(b);const pop=document.createElement('div');pop.id='unscheduledPop';pop.className='menu unscheduled-pop';document.body.append(pop);
    b.onclick=e=>{e.stopPropagation();this.drawPop();const r=b.getBoundingClientRect();pop.classList.toggle('open');pop.style.top=`${r.bottom+6}px`;pop.style.left=`${Math.max(8,Math.min(r.left,innerWidth-pop.offsetWidth-8))}px`;};
    document.addEventListener('click',e=>{if(!e.target.closest('#unscheduledPop')&&!e.target.closest('#btnUnscheduled'))pop.classList.remove('open');});
    pop.addEventListener('click',e=>{const it=e.target.closest('[data-open]');if(!it)return;pop.classList.remove('open');Editor.open(it.dataset.open);});
    this.sync();},
  sync(){const b=U.$('#btnUnscheduled');if(!b)return;/* rẻ: layout chỉ chứa note có ngày → hiệu số = số note chưa xếp lịch */const n=Math.max(0,Data.notes.length-(Timeline.layout?.length||0));if(n===this._last)return;this._last=n;b.innerHTML=`<svg class="ic"><use href="#i-calendar"/></svg>Chưa xếp lịch${n?` <span class="count-badge">${n}</span>`:''}`;b.classList.toggle('has-items',n>0);},
  drawPop(){const pop=U.$('#unscheduledPop'),list=this.unscheduled().sort((a,b)=>a.title.localeCompare(b.title,'vi')),rep=TimeMigration.report;
    pop.innerHTML=`<div class="menu-label">Chưa xếp lịch · ${list.length} note</div>${rep&&(rep.placeholder||rep.unparsed)?`<div class="th-note">Từ dữ liệu cũ: ${rep.placeholder} note mang ngày giữ chỗ 01/01/1990, ${rep.unparsed} note có ngày không hiểu được.</div>`:''}`+
    (list.length?list.slice(0,300).map(n=>`<button data-open="${U.esc(n.id)}"><span class="un-title">${U.esc(n.title||'(chưa có tiêu đề)')}</span><span class="un-meta">${U.esc(n.time?.raw?'gốc: '+n.time.raw:n.time?.legacyPlaceholder?'ngày giữ chỗ cũ':(n.excel?'Excel Live':'chưa nhập ngày'))}</span></button>`).join('')+(list.length>300?`<div class="th-note">… và ${list.length-300} note khác (xem Danh sách)</div>`:''):'<div class="th-note">Không có note nào. Mọi note đều có ngày.</div>');}
};
/* Mô tả thời gian trên thẻ & tooltip: thay date_tag (rỗng với tháng/năm) bằng TimeCore.describe khi cần */
{const rv=Timeline.renderVisible.bind(Timeline);Timeline.renderVisible=function(){const r=rv();try{
  const prof=this.displayProfile(),showDate=prof.meta&&(!Appearance.active()||Appearance.cfg.showDate);
  for(const c of this.world.querySelectorAll('.note-card')){const it=this.itemMap.get(c.dataset.id),t=it?.n?.time;if(!t||(t.kind==='POINT'&&t.precision==='day'))continue;
    const d=TimeCore.describe(t);let m=c.querySelector('.note-meta');if(!m&&showDate){m=document.createElement('div');m.className='note-meta';c.querySelector('.note-title')?.after(m);}if(m&&showDate){const dt=it.n.date_tag;m.textContent=dt&&m.textContent.startsWith(dt)?d+m.textContent.slice(dt.length):(m.textContent?d+' · '+m.textContent:d);}
    c.title=c.title.replace(/^(.*\n)(.*)\n/,`$1${d}\n`);c.dataset.kind=t.kind;if(t.precision!=='day')c.dataset.uncertain='1';}
  TimeUI.sync();}catch(e){console.warn('TimeUI.render',e);}return r;};}
{const open=Detail.open?.bind(Detail);if(open)Detail.open=function(id){const r=open(id);try{const n=Data.notes.find(x=>x.id===id),el=U.$('#drawerBody .muted');if(n&&el&&el.firstChild&&n.time&&!(n.time.kind==='POINT'&&n.time.precision==='day'))el.firstChild.textContent=el.firstChild.textContent.replace(/^[^·]*·/,TimeCore.describe(n.time)+' ·');}catch{}return r;};}
{const init=App.init.bind(App);App.init=function(){init();try{TimeUI.init();}catch(e){console.error('TimeUI.init',e);}};}
