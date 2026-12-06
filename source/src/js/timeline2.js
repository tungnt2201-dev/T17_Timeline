/* ========================= Timeline 2 (v3.16) =========================
   • Thanh thời lượng: sự kiện Khoảng (DURATION) vẽ thanh dài đúng Start→End của dữ liệu; Đang diễn ra (OPEN_ENDED)
     vẽ đến hôm nay, đầu phải mờ; Hạn (DEADLINE) có cờ ⚑. Lane đã chừa đủ chỗ cho thanh (rebuild dùng span).
   • Lọc theo đối tượng (gồm cả đơn vị trực thuộc) và Làn theo đối tượng của một loại.
     Một sự kiện gắn nhiều đối tượng cùng loại: nằm ở làn của đối tượng ĐẦU TIÊN (chưa nhân nhiều làn – ghi rõ giới hạn).
*/
const TimelineX={
  entityFilter:'',
  todayDn(){const t=new Date();return TimeCore.dn(t.getFullYear(),t.getMonth()+1,t.getDate());},
  filterSet(){if(!this.entityFilter||!Entity.get(this.entityFilter))return null;return new Set([this.entityFilter,...Entity.descendants(this.entityFilter)]);},
  paintBars(){
    const w=Timeline.world;if(!w)return;
    for(const b of w.querySelectorAll('.time-bar,.time-flag'))b.remove();
    const p=Timeline.displayProfile(),micro=Timeline.micro?.(),frag=document.createDocumentFragment(),today=this.todayDn();
    for(const card of w.querySelectorAll('.note-card')){
      const it=Timeline.itemMap.get(card.dataset.id);if(!it||!it.span)continue;const t=it.n.time,k=t?.kind;
      if(k!=='DURATION'&&k!=='OPEN_ENDED'&&k!=='DEADLINE')continue;
      const top=micro?it.y+micro.size/2-3:it.y+(p.h||40)+3;
      let color='#6b8aa8';try{if(Stage.cfg?.colorByStage)color=Stage.of(it.n).color;else if(it.n.background_color)color=Appearance.mix(it.n.background_color,'#2f4f6f',.55);}catch{}
      if(k==='DEADLINE'){const f=document.createElement('div');f.className='time-flag';f.textContent='⚑';f.style.left=`${it.x-5}px`;f.style.top=`${top-6}px`;f.title=`Hạn: ${TimeCore.format(t.start)}`;frag.appendChild(f);continue;}
      const days=k==='OPEN_ENDED'?Math.max(1,today-it.span.start):it.span.endEx-it.span.start;
      const bar=document.createElement('div');bar.className='time-bar'+(k==='OPEN_ENDED'?' open':'')+(it.span.uncertain?' uncertain':'');
      bar.style.left=`${it.x}px`;bar.style.top=`${top}px`;bar.style.width=`${Math.max(3,days*Timeline.pxDay)}px`;bar.style.setProperty('--bc',color);
      bar.title=k==='OPEN_ENDED'?`${TimeCore.format(t.start)} → nay (${days} ngày)`:`${TimeCore.format(t.start)} → ${TimeCore.format(t.end)} · ${days} ngày`;
      bar.dataset.id=it.n.id;frag.appendChild(bar);
    }
    w.appendChild(frag);
  },
  renderFilter(){
    const sel=U.$('#entityFilterSel');if(!sel)return;
    if(this.entityFilter&&!Entity.get(this.entityFilter))this.entityFilter='';
    sel.innerHTML='<option value="">Đối tượng: tất cả</option>'+Entity.ordered().map(({e,depth})=>`<option value="${U.esc(e.id)}"${e.id===this.entityFilter?' selected':''}>${'· '.repeat(depth)}${U.esc(e.shortName||e.name)}</option>`).join('');
    sel.classList.toggle('active',!!this.entityFilter);
  },
  init(){const sel=U.$('#entityFilterSel');if(sel)sel.onchange=()=>{this.entityFilter=sel.value;Timeline.rebuild();Timeline.fitAll?.();this.renderFilter();};this.renderFilter();}
};
/* lọc theo đối tượng: dữ liệu không đổi, chỉ bớt sự kiện đưa vào bố cục */
{const dated=Timeline.dated.bind(Timeline);Timeline.dated=function(){const a=dated(),f=TimelineX.filterSet();return f?a.filter(x=>x.n.entityLinks?.some(l=>f.has(l.entityId))):a;};}
/* làn theo đối tượng của một loại */
{const lv=Timeline.laneValue.bind(Timeline);Timeline.laneValue=function(n){if(this.viewMode.startsWith('entity:')){const tid=this.viewMode.slice(7);for(const l of n.entityLinks||[]){const e=Entity.get(l.entityId);if(e&&e.typeId===tid)return e.shortName||e.name;}return '(chưa gắn)';}return lv(n);};}
{const ro=Timeline.renderViewOptions.bind(Timeline);Timeline.renderViewOptions=function(){const want=this.viewMode;ro();const sel=U.$('#viewMode');if(!sel)return;for(const t of Data.entityTypes){if(!Data.entities.some(e=>e.typeId===t.id))continue;const o=document.createElement('option');o.value='entity:'+t.id;o.textContent='Làn theo: '+t.name;sel.appendChild(o);}if(want.startsWith('entity:')&&[...sel.options].some(o=>o.value===want)){this.viewMode=want;sel.value=want;}};}
{const rv=Timeline.renderVisible.bind(Timeline);Timeline.renderVisible=function(){const r=rv();try{TimelineX.paintBars();}catch(e){console.warn('paintBars',e);}return r;};}
{const rf=App.refresh.bind(App);App.refresh=function(...a){const r=rf(...a);try{TimelineX.renderFilter();}catch{}return r;};}
{const init=App.init.bind(App);App.init=function(){init();try{TimelineX.init();}catch(e){console.error('TimelineX.init',e);}};}

/* v3.17 — khoảng cách node tuỳ chỉnh, ẩn/hiện biểu tượng thư mục, pan tự do 2 chiều */
Object.assign(Timeline,{rowPx:null,colGap:12,showFolder:true});
{const prevMin=Timeline.minLaneGap.bind(Timeline);
 Timeline.autoRowGap=function(p=this.displayProfile()){return prevMin(p);};
 Timeline.minLaneGap=function(p=this.displayProfile()){return Number.isFinite(this.rowPx)&&this.rowPx>0?this.rowPx:prevMin(p);};}
TimelineX.initSpacing=function(){
  const T=Timeline,num=(k,d)=>{const v=parseFloat(localStorage.getItem(k));return Number.isFinite(v)?v:d;};
  T.rowPx=num('t17timeline_row_px',null);T.colGap=num('t17timeline_col_gap',12);T.showFolder=localStorage.getItem('t17timeline_show_folder')!=='0';
  const row=U.$('#spRow'),col=U.$('#spCol'),fb=U.$('#btnToggleFolder');if(!row||!col||!fb)return;
  const sync=()=>{row.value=T.rowPx==null?'':T.rowPx;col.value=T.colGap;fb.classList.toggle('active',T.showFolder);fb.innerHTML=`${U.icon(T.showFolder?'check':'x')}${T.showFolder?'Hiện':'Ẩn'}`;fb.setAttribute('aria-pressed',String(T.showFolder));};
  const setRow=v=>{T.rowPx=v==null||!(v>0)?null:U.clamp(Math.round(v),12,400);try{T.rowPx==null?localStorage.removeItem('t17timeline_row_px'):localStorage.setItem('t17timeline_row_px',T.rowPx);}catch{}T.laneGap=T.rowPx??T.minLaneGap();sync();T.rebuild();};
  row.onchange=()=>setRow(row.value===''?null:+row.value);
  U.$('#spRowAuto').onclick=()=>setRow(null);
  const presets=()=>{const keep=T.rowPx;T.rowPx=null;const auto=T.autoRowGap(),h=T.displayProfile().h;T.rowPx=keep;const gon=Math.min(h+4,Math.round(auto*.8));return{gon,sat:Math.min(Math.round(h*.55),Math.round(gon*.75))};};U.$('#spRowCompact').onclick=()=>setRow(presets().gon);U.$('#spRowTight').onclick=()=>setRow(presets().sat);
  col.onchange=()=>{T.colGap=U.clamp(Math.round(+col.value||0),0,200);try{localStorage.setItem('t17timeline_col_gap',T.colGap);}catch{}sync();T.rebuild();};
  fb.onclick=()=>{T.showFolder=!T.showFolder;try{localStorage.setItem('t17timeline_show_folder',T.showFolder?'1':'0');}catch{}sync();T.renderVisible();};
  sync();if(T.rowPx!=null)T.laneGap=T.rowPx;
};
{const init=App.init.bind(App);App.init=function(){init();try{TimelineX.initSpacing();Timeline.rebuild();}catch(e){console.error('initSpacing',e);}};}
/* pan tự do: nút giữa chuột kéo được cả khi bấm trúng node */
{const start=()=>{const T=Timeline;T.vp.addEventListener('mousedown',e=>{if(e.button!==1)return;e.preventDefault();T.hideQuickbar();T.dragging=true;T.lastX=e.clientX;T.lastY=e.clientY;T.vp.classList.add('dragging');},true);};
 const init=App.init.bind(App);App.init=function(){init();try{start();}catch(e){console.error('pan',e);}};}

/* v3.17 — minimap đồng bộ làn (2 chiều) + công tắc */
Object.assign(Timeline,{miniSync:true});
{const flat=Timeline.renderMinimap.bind(Timeline);
 Timeline.miniIs2D=function(){const wh=parseFloat(this.world.style.height)||0;return !!this.miniSync&&wh>this.vp.clientHeight*1.05;};
 Timeline.renderMinimap=function(){
  if(!this.minDate||!this.maxDate||!this.layout||!this.layout.length){const c0=U.$('#minimapCanvas');if(c0){const x=c0.getContext('2d');x.save();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c0.width,c0.height);x.restore();}return;}
  const bar=U.$('#minimapBar');const on=this.miniIs2D();if(bar)bar.classList.toggle('sync',on);
  if(!on){const c=U.$('#minimapCanvas');if(c&&c.height>40*(window.devicePixelRatio||1)){c.height=32;}return flat();}
  const c=U.$('#minimapCanvas');if(!c||!this.minDate||!this.maxDate)return;
  const rr=c.getBoundingClientRect(),dpr=window.devicePixelRatio||1,w=Math.max(10,Math.floor(rr.width)),h=68;
  if(c.width!==Math.floor(w*dpr)||c.height!==Math.floor(h*dpr)){c.width=Math.floor(w*dpr);c.height=Math.floor(h*dpr);}
  const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const wh=parseFloat(this.world.style.height)||this.vp.scrollHeight,days=Math.max(1,U.dayDiff(this.maxDate,this.minDate));
  (this.groupBands||[]).forEach((b,i)=>{const y=b.y/wh*h,bh=Math.max(1,b.height/wh*h);if(i%2===0){ctx.fillStyle='rgba(120,150,175,.10)';ctx.fillRect(0,y,w,bh);}ctx.fillStyle='rgba(120,150,175,.35)';ctx.fillRect(0,y,w,.5);});
  const cw=3,ch=3,cols=Math.ceil(w/cw),rows=Math.ceil(h/ch),g=new Uint16Array(cols*rows),bad=new Uint8Array(cols*rows);
  for(const it of this.layout){const cx=Math.min(cols-1,Math.max(0,Math.floor(U.dayDiff(it.d,this.minDate)/days*w/cw))),cy=Math.min(rows-1,Math.max(0,Math.floor((it.y||0)/wh*h/ch))),k=cy*cols+cx;g[k]++;if(RuleEngine.byNote.has(it.n.id))bad[k]=Math.max(bad[k],RuleEngine.severityOf(it.n.id)==='error'?2:1);}
  const mx=Math.max(1,...g);
  for(let k=0;k<g.length;k++){if(!g[k])continue;const x=(k%cols)*cw,y=Math.floor(k/cols)*ch;ctx.fillStyle=bad[k]===2?'#c9534f':bad[k]===1?'#d49a2a':`rgba(77,127,159,${.35+.65*Math.min(1,g[k]/Math.max(2,mx*.5))})`;ctx.fillRect(x,y,cw-.5,ch-.5);}
  const L=U.clamp((-this.panX)/(days*this.pxDay),0,1),R=U.clamp((this.vp.clientWidth-this.panX)/(days*this.pxDay),0,1),T=U.clamp(this.vp.scrollTop/wh,0,1),B=U.clamp((this.vp.scrollTop+this.vp.clientHeight)/wh,0,1);
  const bx=L*w,bw=Math.max(4,(R-L)*w),by=T*h,bh=Math.max(4,(B-T)*h);
  ctx.fillStyle='rgba(73,126,161,.14)';ctx.fillRect(bx,by,bw,bh);ctx.strokeStyle='#4d7f9f';ctx.lineWidth=1;ctx.strokeRect(bx+.5,by+.5,bw-1,bh-1);
 };}
TimelineX.initMinimap=function(){
  const T=Timeline,c=U.$('#minimapCanvas'),btn=U.$('#miniSyncBtn');if(!c||!btn)return;
  try{T.miniSync=localStorage.getItem('t17timeline_mini_sync')!=='0';}catch{}
  const sync=()=>{btn.classList.toggle('active',T.miniSync);btn.setAttribute('aria-pressed',String(T.miniSync));btn.textContent=T.miniSync?'Làn: đồng bộ':'Làn: tắt';};
  btn.onclick=()=>{T.miniSync=!T.miniSync;try{localStorage.setItem('t17timeline_mini_sync',T.miniSync?'1':'0');}catch{}sync();T.renderMinimap();};
  const go=e=>{if(!T.minDate||!T.maxDate)return;const r=c.getBoundingClientRect(),days=U.dayDiff(T.maxDate,T.minDate),rx=U.clamp((e.clientX-r.left)/r.width,0,1);
    T.panX=T.vp.clientWidth/2-days*rx*T.pxDay;T.world.style.transform=`translateX(${T.panX}px)`;
    if(T.miniIs2D()){const wh=parseFloat(T.world.style.height)||T.vp.scrollHeight,ry=U.clamp((e.clientY-r.top)/r.height,0,1);T.vp.scrollTop=U.clamp(ry*wh-T.vp.clientHeight/2,0,Math.max(0,wh-T.vp.clientHeight));}
    T.renderVisible();};
  c.onclick=null;let drag=false;
  c.addEventListener('pointerdown',e=>{if(e.button!==0)return;T.hideQuickbar();drag=true;try{c.setPointerCapture(e.pointerId);}catch{}go(e);});
  c.addEventListener('pointermove',e=>{if(drag)go(e);});
  const end=e=>{drag=false;try{c.releasePointerCapture(e.pointerId);}catch{}};c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
  sync();T.renderMinimap();
};
{const init=App.init.bind(App);App.init=function(){init();try{TimelineX.initMinimap();}catch(e){console.error('initMinimap',e);}};}

/* v3.17 — kéo / giãn thanh thời lượng + ô "Số ngày" */
TimelineX.setSpan=function(id,start,end){
  const n=Data.notes.find(x=>x.id===id);if(!n)return false;
  if(n.excel){U.toast('Note từ Excel: sửa ngày ở file nguồn');return false;}
  const time=TimeCore.normalize({...n.time,kind:'DURATION',start,end});
  if(TimeCore.validate(time).some(x=>x.severity==='error')){U.toast('Khoảng thời gian không hợp lệ');return false;}
  Data.upsert({...n,time,date_tag:TimeCore.legacyDateTag(time),updated_at:new Date().toISOString()});App.refresh();return true;
};
TimelineX.bindBars=function(){
  const w=Timeline.world;if(!w||w._barBound)return;w._barBound=true;
  w.addEventListener('mousedown',e=>{
    const bar=e.target.closest?.('.time-bar');if(!bar||e.button!==0||bar.classList.contains('open'))return;
    const id=bar.dataset.id,n=Data.notes.find(x=>x.id===id);if(!n||n.time?.kind!=='DURATION')return;
    e.stopPropagation();e.preventDefault();
    if(n.excel){U.toast('Note từ Excel: sửa ngày ở file nguồn');return;}
    if(TimeCore.precisionOf(n.time.start)!=='day'||TimeCore.precisionOf(n.time.end)!=='day'){U.toast('Ngày chỉ có tháng/năm: sửa trong form');return;}
    const mode=e.target.classList.contains('tb-l')?'l':e.target.classList.contains('tb-r')?'r':'m',x0=e.clientX,s0=n.time.start,e0=n.time.end,px=Timeline.pxDay,L0=parseFloat(bar.style.left),W0=parseFloat(bar.style.width);
    const tip=document.createElement('div');tip.className='time-drag-tip';document.body.appendChild(tip);bar.classList.add('dragging');let dd=0,ns=s0,ne=e0;
    const calc=ev=>{dd=Math.round((ev.clientX-x0)/px);ns=s0;ne=e0;
      if(mode==='m'){ns=TimeCore.addDays(s0,dd);ne=TimeCore.addDays(e0,dd);}
      else if(mode==='l'){ns=TimeCore.addDays(s0,dd);if(TimeCore.toDn(ns)>TimeCore.toDn(e0))ns=e0;}
      else{ne=TimeCore.addDays(e0,dd);if(TimeCore.toDn(ne)<TimeCore.toDn(s0))ne=s0;}
      const days=TimeCore.toDn(ne)-TimeCore.toDn(ns)+1;
      bar.style.left=`${L0+(TimeCore.toDn(ns)-TimeCore.toDn(s0))*px}px`;bar.style.width=`${Math.max(3,days*px)}px`;
      tip.textContent=`${TimeCore.format(ns)} → ${TimeCore.format(ne)} · ${days} ngày`;tip.style.left=`${ev.clientX+12}px`;tip.style.top=`${ev.clientY-30}px`;};
    const move=ev=>calc(ev),up=ev=>{document.removeEventListener('mousemove',move);document.removeEventListener('mouseup',up);tip.remove();bar.classList.remove('dragging');
      if(ns!==s0||ne!==e0)TimelineX.setSpan(id,ns,ne);else{bar.style.left=`${L0}px`;bar.style.width=`${W0}px`;}};
    document.addEventListener('mousemove',move);document.addEventListener('mouseup',up);calc(e);
  },true);
};
{const paint=TimelineX.paintBars.bind(TimelineX);TimelineX.paintBars=function(){paint();this.bindBars();
  for(const b of Timeline.world.querySelectorAll('.time-bar:not(.open)')){const n=Data.notes.find(x=>x.id===b.dataset.id);if(n?.time?.kind!=='DURATION'||b.querySelector('.tb-h'))continue;b.insertAdjacentHTML('beforeend','<i class="tb-h tb-l"></i><i class="tb-h tb-r"></i>');}};}
TimelineX.initDays=function(){
  const d=U.$('#fTimeDays'),s=U.$('#fDate'),e=U.$('#fDateEnd');if(!d||!s||!e)return;
  const refresh=()=>{const ps=TimeCore.parse(s.value.trim()),pe=TimeCore.parse(e.value.trim());
    if(ps&&pe&&TimeCore.precisionOf(ps.iso)==='day'&&TimeCore.precisionOf(pe.iso)==='day'){const n=TimeCore.toDn(pe.iso)-TimeCore.toDn(ps.iso)+1;if(document.activeElement!==d)d.value=n>0?n:'';}else if(document.activeElement!==d)d.value='';};
  d.addEventListener('input',()=>{const ps=TimeCore.parse(s.value.trim()),n=Math.trunc(+d.value);if(!ps||!(n>=1)||TimeCore.precisionOf(ps.iso)!=='day')return;
    e.value=TimeCore.format(TimeCore.addDays(ps.iso,n-1));e.dispatchEvent(new Event('input',{bubbles:true}));});
  s.addEventListener('input',refresh);e.addEventListener('input',refresh);
  const sy=Editor.syncTimeUI.bind(Editor);Editor.syncTimeUI=function(){sy();refresh();};
  d.readOnly=false;
};
{const init=App.init.bind(App);App.init=function(){init();try{TimelineX.initDays();}catch(er){console.error('initDays',er);}};}

/* v3.17 — bật/tắt từng trường trên thẻ */
Timeline.cardFields={date:true,group:true,extra:true,tags:true,content:true};
Timeline.cf=function(k){return this.cardFields[k]!==false;};
TimelineX.initCardFields=function(){
  const T=Timeline,box=U.$('#cardFieldsCtl');if(!box)return;
  try{const r=JSON.parse(localStorage.getItem('t17timeline_card_fields')||'null');if(r&&typeof r==='object')for(const k of Object.keys(T.cardFields))if(typeof r[k]==='boolean')T.cardFields[k]=r[k];}catch{}
  const inputs=[...box.querySelectorAll('input[data-cf]')],draw=()=>inputs.forEach(i=>i.checked=T.cf(i.dataset.cf));
  const save=()=>{try{localStorage.setItem('t17timeline_card_fields',JSON.stringify(T.cardFields));}catch{}draw();T.renderVisible();};
  inputs.forEach(i=>i.onchange=()=>{T.cardFields[i.dataset.cf]=i.checked;save();});
  U.$('#cfTitleOnly').onclick=()=>{for(const k of Object.keys(T.cardFields))T.cardFields[k]=false;save();};
  U.$('#cfAll').onclick=()=>{for(const k of Object.keys(T.cardFields))T.cardFields[k]=true;save();};
  draw();
};
{const init=App.init.bind(App);App.init=function(){init();try{TimelineX.initCardFields();Timeline.renderVisible();}catch(er){console.error('initCardFields',er);}};}

/* v3.17 — Cỡ giao diện riêng. Ctrl+cuộn / Ctrl +/- ngoài Timeline KHÔNG còn phóng trang trình duyệt (làm méo/chật vùng thao tác);
   thay bằng cỡ giao diện 90–130% chỉ áp cho thanh trên, panel soạn thảo và thanh công cụ; Timeline vẫn Ctrl+cuộn để phóng thời gian. */
const UiScale={min:.9,max:1.3,step:.05,z:1,
  init(){document.querySelectorAll('#dataMenu,#displayMenu,#tagFilterPop').forEach(el=>{if(el.parentElement!==document.body)document.body.appendChild(el);});let v=1;try{v=parseFloat(localStorage.getItem('t17timeline_ui_zoom'));}catch{}this.set(Number.isFinite(v)?v:1,false);
    const $=id=>U.$(id);if($('#uizMinus')){$('#uizMinus').onclick=()=>this.nudge(-1);$('#uizPlus').onclick=()=>this.nudge(1);$('#uizReset').onclick=()=>this.set(1);}
    window.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key;
      if(k==='0'||k==='Numpad0'){this.set(1);return;}
      if(k==='+'||k==='='||k==='Add'){e.preventDefault();this.nudge(1);}else if(k==='-'||k==='_'||k==='Subtract'){e.preventDefault();this.nudge(-1);}},true);
    let last=0;window.addEventListener('wheel',e=>{if(!e.ctrlKey)return;if(e.target.closest?.('#viewport'))return;e.preventDefault();const t=Date.now();if(t-last<90)return;last=t;this.nudge(e.deltaY<0?1:-1);},{passive:false,capture:true});
    window.addEventListener('resize',()=>this.fit());},
  nudge(d){this.set(Math.round((this.z+d*this.step)*100)/100);},
  set(z,save=true){this.z=U.clamp(Math.round(z*100)/100,this.min,this.max);document.documentElement.style.setProperty('--uiz',String(this.z));
    const v=U.$('#uizVal');if(v)v.textContent=Math.round(this.z*100)+'%';if(save){try{localStorage.setItem('t17timeline_ui_zoom',String(this.z));}catch{}}
    this.fit();if(save)U.toast(`Cỡ giao diện ${Math.round(this.z*100)}% (giới hạn 90–130%)`);},
  fit(){requestAnimationFrame(()=>{const tb=document.querySelector('.topbar');if(tb)document.documentElement.style.setProperty('--topbar-h',tb.getBoundingClientRect().height+'px');
    try{Timeline.minDate&&Timeline.renderVisible();}catch{}});}
};
{const init=App.init.bind(App);App.init=function(){init();try{UiScale.init();}catch(er){console.error('UiScale',er);}};}

/* v3.17 — Excel Live: ngày sai KHÔNG chặn việc đọc. Dòng vẫn được nạp đủ; ô ngày sai ghi lại nguyên văn + vị trí ô,
   hiện ở "Cần soát". Người dùng sửa ngày (chỉ trong T17) hoặc bỏ qua (ẩn trong T17). File Excel không bao giờ bị ghi. */
const ExcelReview={
  showIgnored:false,
  items(){return Data.notes.filter(n=>n.excel&&(n.excel.syncStatus==='invalid'||n.excel.syncStatus==='ignored'||(n.excel.review?.date&&n.excel.issue)));},
  canWrite(){if(Store.readOnly||!Instance.owner){U.toast('Chỉ bản đang giữ quyền ghi mới sửa được');return false;}return true;},
  patch(id,fn){if(!this.canWrite())return false;const i=Data.notes.findIndex(n=>n.id===id);if(i<0)return false;const n=Data.notes[i],ex={...n.excel};fn(ex,n);const next=Data.sanitize({...n,excel:ex,date_tag:ex._date??n.date_tag});delete next.excel._date;Data.notes[i]=next;Data.save();App.refresh();ExcelSourceManager.render();return true;},
  setDate(id,text){const d=U.parseDate(String(text||'').trim());if(!d){U.toast('Ngày cần dạng dd/mm/yyyy');return false;}const iso=U.fmtDate(d);return this.patch(id,ex=>{ex.review={for:ex.issue?.raw??'',date:iso};ex.syncStatus='dated';ex._date=iso;ex.generatedTags=(ex.generatedTags||[]).filter(t=>t!=='Ngày sai');});},
  ignore(id){return this.patch(id,ex=>{ex.review={for:ex.issue?.raw??'',ignored:true};ex.syncStatus='ignored';});},
  restore(id){return this.patch(id,ex=>{ex.review=null;ex.syncStatus='invalid';});},
  render(){
    const box=U.$('#xlReview');if(!box)return;const all=this.items(),shown=all.filter(n=>this.showIgnored||n.excel.syncStatus!=='ignored');
    const open=all.filter(n=>n.excel.syncStatus==='invalid').length,snap=ExcelSourceManager.last?.issues||[];
    const pend=!!ExcelSourceManager.pending;const attached=new Set(all.map(n=>n.excel.issue?.cell));const extra=(pend?(ExcelSourceManager.pending.snapshot?.issues||snap):snap).filter(x=>!attached.has(x.cell));
    const nEl=U.$('#xlReviewN');if(nEl)nEl.textContent=open||extra.length?`(${open+extra.length})`:'';
    const top=U.$('#excelLiveTop');if(top)top.textContent=open?`Excel Live ⚠${open}`:'Excel Live';
    const row=n=>{const x=n.excel,is=x.issue||{},st=x.syncStatus;const stText=st==='invalid'?'<b class="xr-bad">Ngày sai – chưa lên Timeline</b>':st==='ignored'?'<span class="muted">Đã bỏ qua trong T17</span>':'<span class="xr-ok">Đã sửa trong T17: '+U.esc(x.review?.date?TimeCore.format(x.review.date):'')+'</span>';
      return `<tr data-id="${U.esc(n.id)}"><td>${U.esc(n.title)}<div class="muted">${U.esc(x.values?.['Số TTr']||'')} · ${U.esc(x.values?.['Số gói thầu']||'')}</div></td><td><code>${U.esc(is.cell||x.sourceCell||'')}</code></td><td><code>${is.raw===''?'(trống)':U.esc(is.raw??'')}</code><div class="muted">${U.esc(is.msg||'')}</div></td><td>${stText}</td><td class="xr-act">${st==='ignored'||st==='dated'?'<button class="btn small" data-xr="restore">Hoàn lại</button>':`<input class="xr-in" placeholder="dd/mm/yyyy" aria-label="Ngày đúng"><button class="btn small primary" data-xr="fix">Sửa ngày (T17)</button><button class="btn small danger" data-xr="ignore" title="Chỉ ẩn trong T17, Excel không đổi">Bỏ qua</button>`}<button class="btn small" data-xr="open">Mở note</button></td></tr>`;};
    const ex=extra.map(x=>`<tr><td>${U.esc(x.label||x.header||'')}<div class="muted">${U.esc(x.submission||'')} · ${U.esc(x.package||'')}</div></td><td><code>${U.esc(x.cell)}</code></td><td><code>${x.raw===''?'(trống)':U.esc(x.raw)}</code><div class="muted">${U.esc(x.msg||'')}</div></td><td colspan="2" class="muted">${pend?'Đang xem trước: bấm “Xác nhận cập nhật” để đưa dòng này vào danh sách xử lý (Excel không bị ghi).':'Ô sai nhưng sự kiện khác cùng nhóm đã có ngày hợp lệ; chỉ cảnh báo.'}</td></tr>`).join('');
    box.innerHTML=(shown.length||ex?`<table class="xr-table"><thead><tr><th>Hồ sơ</th><th>Ô trong Excel</th><th>Giá trị đọc được / lý do</th><th>Trạng thái</th><th>Việc làm</th></tr></thead><tbody>${shown.map(row).join('')}${ex}</tbody></table>`:'<p class="muted">Không có dòng nào cần soát.</p>')
      +`<label class="muted"><input type="checkbox" id="xrShowIgn"${this.showIgnored?' checked':''}> Hiện cả mục đã bỏ qua (${all.filter(n=>n.excel.syncStatus==='ignored').length})</label><p class="muted">Dòng có ngày sai vẫn được đọc đủ và nằm ở Danh sách / Chưa xếp lịch, gắn tag <b>Ngày sai</b>. Sửa ngày hay bỏ qua chỉ áp dụng trong T17; file Excel không bao giờ bị ghi. Khi bạn sửa ô trong Excel và lưu, lần đọc sau tự cập nhật.</p>`;
    const ck=U.$('#xrShowIgn');if(ck)ck.onchange=()=>{this.showIgnored=ck.checked;this.render();};
    box.onclick=e=>{const b=e.target.closest('[data-xr]');if(!b)return;const tr=b.closest('tr'),id=tr?.dataset.id;if(!id)return;const k=b.dataset.xr;
      if(k==='fix')this.setDate(id,tr.querySelector('.xr-in').value);else if(k==='ignore')this.ignore(id);else if(k==='restore')this.restore(id);else if(k==='open'){U.$('#excelLiveOverlay').classList.remove('open');Editor.open(id,true);}};
  }
};
{const r=ExcelSourceManager.render.bind(ExcelSourceManager);ExcelSourceManager.render=function(){r();try{ExcelReview.render();}catch(e){console.error('ExcelReview',e);}};}

/* v3.16.3 — dữ liệu trống (xóa database/quên dữ liệu): rebuild thoát sớm nên minimap cũ còn nguyên → vẽ lại (xóa) minimap. */
{const rb=Timeline.rebuild;Timeline.rebuild=function(...a){const r=rb.apply(this,a);try{if(!this.layout||!this.layout.length)this.renderMinimap();}catch(e){console.error('minimap-clear',e);}return r;};}
/* v3.16.3 — bỏ khung gợi ý gốc của trình duyệt (khung trắng, ngắn) trên thẻ node: đã có khung tối đầy đủ #hoverTip.
   Nội dung title được giữ ở data-tip; tooltip của nút con (vd. biểu tượng thư mục) không bị ảnh hưởng. */
document.addEventListener('mouseover',e=>{const c=e.target.closest?.('.note-card');if(c&&c.hasAttribute('title')){if(c.title&&!c.dataset.tip)c.dataset.tip=c.title;c.removeAttribute('title');}},true);
