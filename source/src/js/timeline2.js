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
