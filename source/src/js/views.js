/* ========================= Views (PR-03b) – các góc nhìn trên CÙNG một cơ sở dữ liệu =========================
   Bảng (Spreadsheet) · Quan hệ (Relationship) · Subway · Mindmap · Tường thuật (Narrative).
   Không view nào giữ bản sao dữ liệu: mỗi lần vẽ đều đọc Data.notes / Data.entities / Data.entityEdges; mọi sửa đổi gọi
   Entity.* hoặc Data.upsert rồi App.refresh() → Timeline và các view khác vẽ lại ngay.
*/
/* ========================= Narrative – thứ tự kể độc lập với thời gian =========================
   Data.narrative = {sections:[{id,name,items:[noteId]}]}. Chỉ lưu THAM CHIẾU tới sự kiện (không tạo bản sao);
   mỗi sự kiện xuất hiện tối đa một lần. Đổi thứ tự kể không đổi ngày; đổi ngày không đổi thứ tự kể.
*/
const Narrative={
  sanitize(x){const out={sections:[]},seen=new Set();
    for(const s of Array.isArray(x?.sections)?x.sections:[]){const name=String(s?.name??'').trim().slice(0,80)||'Hồi';const items=[];for(const id of Array.isArray(s?.items)?s.items:[]){const k=String(id);if(!k||seen.has(k))continue;seen.add(k);items.push(k);}out.sections.push({id:String(s?.id||U.uuid()),name,items});}
    return out;},
  merge(a,b){if(!b?.sections?.length)return a;return this.sanitize({sections:[...(a?.sections||[]),...b.sections]});},
  data(){if(!Data.narrative)Data.narrative={sections:[]};return Data.narrative;},
  all(){return this.data().sections.flatMap(s=>s.items);},
  has(id){return this.all().includes(id);},
  commit(){Data.save();App.refresh();},
  addSection(name){const s={id:U.uuid(),name:String(name||'').trim()||`Hồi ${this.data().sections.length+1}`,items:[]};this.data().sections.push(s);this.commit();return s;},
  renameSection(id,name){const s=this.data().sections.find(x=>x.id===id);if(s){s.name=String(name||'').trim().slice(0,80)||s.name;this.commit();}},
  removeSection(id){const d=this.data();d.sections=d.sections.filter(x=>x.id!==id);this.commit();},
  moveSection(id,dir){const a=this.data().sections,i=a.findIndex(x=>x.id===id),j=i+dir;if(i<0||j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];this.commit();},
  add(noteId,sectionId){if(!Data.notes.some(n=>n.id===noteId)||this.has(noteId))return false;const d=this.data();let s=d.sections.find(x=>x.id===sectionId)||d.sections[d.sections.length-1];if(!s){s={id:U.uuid(),name:'Hồi 1',items:[]};d.sections.push(s);}s.items.push(noteId);this.commit();return true;},
  remove(noteId){for(const s of this.data().sections)s.items=s.items.filter(x=>x!==noteId);this.commit();},
  /* đặt noteId vào section, trước beforeId (null = cuối) */
  place(noteId,sectionId,beforeId){const d=this.data(),to=d.sections.find(x=>x.id===sectionId);if(!to)return;for(const s of d.sections)s.items=s.items.filter(x=>x!==noteId);const i=beforeId?to.items.indexOf(beforeId):-1;if(i<0)to.items.push(noteId);else to.items.splice(i,0,noteId);this.commit();},
  move(noteId,dir){const flat=[];for(const s of this.data().sections)for(const id of s.items)flat.push([s,id]);const i=flat.findIndex(x=>x[1]===noteId),j=i+dir;if(i<0||j<0||j>=flat.length)return;const [sa]=flat[i],[sb,idb]=flat[j];
    if(sa===sb){const a=sa.items,x=a.indexOf(noteId),y=a.indexOf(idb);[a[x],a[y]]=[a[y],a[x]];this.commit();}else this.place(noteId,sb.id,dir<0?idb:(sb.items[sb.items.indexOf(idb)+1]||null));},
  order(){return this.all().filter(id=>Data.notes.some(n=>n.id===id));}
};
{const rm=Data.remove.bind(Data);Data.remove=function(id){const r=rm(id);try{for(const s of Narrative.data().sections)s.items=s.items.filter(x=>x!==id);}catch{}return r;};}
const Views={
  tab:'sheet',sheet:'',filterType:'',q:'',asOf:'',root:'',narr:'',role:'',onlyLinked:true,withDesc:false,
  TABS:[['sheet','Bảng'],['rel','Quan hệ'],['subway','Subway'],['mind','Mindmap'],['narr','Tường thuật']],
  el(id){return U.$('#'+id);},
  open(tab){if(tab)this.tab=tab;Timeline.hideQuickbar?.();this.el('viewsOverlay').classList.add('open');this.render();},
  close(){this.el('viewsOverlay').classList.remove('open');this.hideTip();},
  isOpen(){return this.el('viewsOverlay')?.classList.contains('open');},
  init(){
    const ov=this.el('viewsOverlay');if(!ov)return;
    this.el('btnViews').onclick=()=>this.open();this.el('viewsClose').onclick=()=>this.close();
    this.el('vwTabs').innerHTML=this.TABS.map(([k,l])=>`<button class="btn small" data-vtab="${k}">${l}</button>`).join('');
    this.el('vwTabs').onclick=e=>{const b=e.target.closest('[data-vtab]');if(b){this.tab=b.dataset.vtab;this.render();}};
    this.el('vwType').onchange=e=>{this.filterType=e.target.value;this.render();};
    this.el('vwSearch').oninput=e=>{this.q=e.target.value;clearTimeout(this._qt);this._qt=setTimeout(()=>this.render(),120);};
    this.el('vwAsOf').onchange=e=>{this.asOf=e.target.value;this.render();};
    const body=this.el('vwBody');
    body.addEventListener('click',e=>this.onClick(e));body.addEventListener('dblclick',e=>this.onDbl(e));body.addEventListener('change',e=>this.onChange(e));
    body.addEventListener('mouseover',e=>{const t=e.target.closest('[data-tip]');if(t)this.showTip(t.dataset.tip,e);else this.hideTip();});
    body.addEventListener('mousemove',e=>{if(this._tip?.style.display==='block')this.moveTip(e);});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&this.isOpen()&&!this._editing)this.close();});
  },
  /* ---------- dữ liệu dùng chung ---------- */
  day(){return this.asOf||Entity.today();},
  shownEntities(){
    const q=Entity.fold(this.q);
    return Entity.ordered(e=>(!this.filterType||e.typeId===this.filterType)&&(!q||Entity.fold([e.name,e.shortName,e.code,...Object.values(e.props||{})].join(' ')).includes(q)));
  },
  dn(n){const s=TimeCore.span(n.time);if(!s||n.time?.legacyPlaceholder)return null;return s.start;},
  dated(notes){return notes.map(n=>({n,d:this.dn(n)})).filter(x=>x.d!==null).sort((a,b)=>a.d-b.d||a.n.title.localeCompare(b.n.title,'vi'));},
  dateLabel(d){return d===null?'':TimeCore.format(TimeCore.fromDn(d));},
  stageColor(n){try{return Stage.of(n).color;}catch{return '#9aa5b1';}},
  typeColor(e){return Entity.colorOf(e);},
  render(){
    if(!this.isOpen())return;
    for(const b of this.el('vwTabs').querySelectorAll('[data-vtab]'))b.classList.toggle('active',b.dataset.vtab===this.tab);
    const ts=this.el('vwType');ts.innerHTML=`<option value="">Mọi loại đối tượng</option>`+Data.entityTypes.map(t=>`<option value="${t.id}"${t.id===this.filterType?' selected':''}>${U.esc(t.name)}</option>`).join('');
    this.el('vwAsOfWrap').style.display=this.tab==='sheet'||this.tab==='mind'?'':'none';
    const f={sheet:'renderSheet',rel:'renderRel',subway:'renderSubway',mind:'renderMind',narr:'renderNarr'}[this.tab];
    try{this[f]();}catch(e){console.error('Views',e);this.el('vwBody').innerHTML=`<div class="vw-empty">Lỗi khi vẽ góc nhìn: ${U.esc(e.message)}</div>`;}
  },
  empty(msg){this.el('vwBody').innerHTML=`<div class="vw-empty">${msg}</div>`;},
  /* =================== BẢNG =================== */
  renderSheet(){
    const sheets=[['@all','Tất cả',Data.entities.length+Data.notes.length],...Data.entityTypes.map(t=>[t.id,t.name,Entity.usageOfType(t.id)]),['@notes','Sự kiện / văn bản',Data.notes.length]];
    if(!sheets.some(s=>s[0]===this.sheet))this.sheet=sheets[0][0];
    let h=`<div class="vw-sheets">${sheets.map(([k,l,n])=>`<button class="btn small${k===this.sheet?' active':''}" data-sheet="${k}">${U.esc(l)} <span class="muted">${n}</span></button>`).join('')}</div>`;
    if(this.sheet==='@notes'){this.el('vwBody').innerHTML=h+this.notesSheet();return;}
    if(this.sheet==='@all'){this.el('vwBody').innerHTML=h+this.allSheet();return;}
    const t=Entity.type(this.sheet),defs=t?.props||[],d=this.day();
    const q=Entity.fold(this.q);
    const rows=Entity.ordered(e=>e.typeId===this.sheet&&(!q||Entity.fold([e.name,e.shortName,e.code,...Object.values(e.props||{})].join(' ')).includes(q)));
    const cell=(e,key,val,disp,cls='')=>`<td class="vw-cell${cls}" data-e="${U.esc(e.id)}" data-k="${key}" title="Bấm đúp để sửa">${U.esc(disp??val??'')}</td>`;
    h+=`<div class="vw-scroll"><table class="vw-table"><thead><tr><th>Tên</th><th>Viết tắt</th><th>Mã</th><th>Trực thuộc</th>${defs.map(p=>`<th>${U.esc(p.label)}${p.timed?' <span class="vw-clock" title="Theo thời gian – hiển thị giá trị tại ngày đang xem">⏱</span>':''}</th>`).join('')}<th>Sự kiện</th><th></th></tr></thead><tbody>`+
      rows.map(({e,depth})=>{const par=Entity.parentOf(e.id),n=Entity.noteCount(e.id);
        return `<tr><td class="vw-cell" data-e="${U.esc(e.id)}" data-k="@name" style="padding-left:${8+depth*16}px"><i class="en-dot" style="background:${this.typeColor(e)}"></i><b>${U.esc(e.name)}</b></td>`+
          cell(e,'@short',e.shortName)+cell(e,'@code',e.code)+`<td class="vw-cell vw-sel" data-e="${U.esc(e.id)}" data-k="@parent">${U.esc(par?.name||'')}</td>`+
          defs.map(p=>{const v=Entity.valueAt(e,p.key,d),cnt=e.timed?.[p.key]?.length||0;return cell(e,p.key,v,Entity.displayValue(p,v)+(p.timed&&cnt>1?` ·${cnt}`:''),p.timed?' vw-timed':'');}).join('')+
          `<td class="vw-num"><a href="#" data-narr="${U.esc(e.id)}" title="Xem tường thuật">${n||''}</a></td><td><button class="btn small" data-mind="${U.esc(e.id)}" title="Mở Mindmap">◎</button></td></tr>`;}).join('')+
      `</tbody></table></div><div class="vw-foot"><button class="btn small" data-add-entity="${U.esc(this.sheet)}">＋ Thêm ${U.esc(t?.name||'đối tượng')}</button><span class="muted">Bấm đúp vào ô để sửa (Enter lưu, Esc hủy). Cột ⏱ theo thời gian: hiện giá trị tại ngày đang xem; sửa = thêm giá trị mới từ ngày đó.</span></div>`;
    this.el('vwBody').innerHTML=h;
  },
  sid(id){return `<code class="vw-id" title="${U.esc(id)}">${U.esc(String(id).slice(0,8))}</code>`;},
  allSheet(){
    const q=Entity.fold(this.q);
    const ents=Entity.ordered(e=>!q||Entity.fold(e.name+' '+e.shortName).includes(q)).map(({e})=>`<tr><td>${this.sid(e.id)}</td><td><i class="en-dot" style="background:${this.typeColor(e)}"></i>${U.esc(Entity.type(e.typeId)?.name||'')}</td><td><b>${U.esc(e.name)}</b></td><td class="muted">${e.from||e.to?U.esc(Entity.fmt(e.from)+' → '+(Entity.fmt(e.to)||'nay')):'không ngày'}</td><td class="vw-num">${Entity.noteCount(e.id)||''}</td></tr>`);
    const evs=this.dated(Data.notes.filter(n=>!q||Entity.fold(n.title).includes(q))).map(({n,d})=>`<tr><td>${this.sid(n.id)}</td><td><i class="vw-dia" style="background:${this.stageColor(n)}"></i>Sự kiện${n.time?.kind==='DURATION'?' (khoảng)':''}</td><td><b>${U.esc(n.title)}</b></td><td class="muted">${U.esc(this.dateLabel(d))}${n.time?.kind==='DURATION'&&n.time.end?' → '+U.esc(TimeCore.format(n.time.end)):''}</td><td class="vw-num">${(n.entityLinks||[]).length||''}</td></tr>`);
    return `<div class="vw-scroll"><table class="vw-table"><thead><tr><th>ID</th><th>Loại</th><th>Tên</th><th>Thời gian</th><th>Liên kết</th></tr></thead><tbody>${ents.join('')}${evs.join('')}</tbody></table></div><div class="vw-foot"><span class="muted">${ents.length} đối tượng · ${evs.length} sự kiện có ngày · cùng một dữ liệu với Timeline.</span></div>`;
  },
  notesSheet(){
    const q=this.q.trim().toLowerCase(),list=Data.notes.filter(n=>!q||Data.searchText(n).includes(q));
    const rows=this.dated(list).concat(list.filter(n=>this.dn(n)===null).map(n=>({n,d:null}))).slice(0,500);
    const fd=Data.fieldDefs.filter(f=>f.type!=='longtext');
    return `<div class="vw-scroll"><table class="vw-table"><thead><tr><th></th><th>ID</th><th>Tiêu đề</th><th>Ngày</th><th>Đến ngày</th><th>Group</th><th>Tags</th>${fd.map(f=>`<th>${U.esc(f.label)}</th>`).join('')}<th>Loại hồ sơ</th><th>Đối tượng</th></tr></thead><tbody>`+
      rows.map(({n})=>{const st=Stage.of(n);return `<tr><td><i class="vw-dia" style="background:${st.color}"></i></td><td>${this.sid(n.id)}</td><td class="vw-cell" data-n="${U.esc(n.id)}" data-k="title">${U.esc(n.title)}</td><td class="vw-cell" data-n="${U.esc(n.id)}" data-k="date_tag">${U.esc(n.date_tag||'')}</td><td class="vw-cell" data-n="${U.esc(n.id)}" data-k="end">${n.time?.kind==='DURATION'&&n.time.end?U.esc(TimeCore.format(n.time.end)):''}</td><td class="vw-cell" data-n="${U.esc(n.id)}" data-k="group">${U.esc(n.group||'')}</td><td class="vw-cell" data-n="${U.esc(n.id)}" data-k="tags">${U.esc(n.tags.join(', '))}</td>${fd.map(f=>`<td class="vw-cell" data-n="${U.esc(n.id)}" data-k="f:${f.key}">${U.esc(n.fields?.[f.key]||'')}</td>`).join('')}<td class="muted">${st.stage?U.esc(st.label):''}</td><td>${(n.entityLinks||[]).map(l=>{const e=Entity.get(l.entityId);return e?`<span class="vw-chip" style="--c:${this.typeColor(e)}">${U.esc(e.shortName||e.name)}${l.role?` <em>${U.esc(l.role)}</em>`:''}</span>`:'';}).join('')}</td></tr>`;}).join('')+
      `</tbody></table></div><div class="vw-foot"><span class="muted">${rows.length<list.length?`Hiện 500/${list.length} – thu hẹp bằng ô tìm. `:''}Bấm đúp để sửa tiêu đề, ngày (dd/mm/yyyy), group, tags. Gắn đối tượng: dùng tab Quan hệ.</span></div>`;
  },
  onDbl(e){
    const c=e.target.closest('.vw-cell');if(!c||this._editing)return;
    if(c.dataset.n)return this.editNoteCell(c);
    const ent=Entity.get(c.dataset.e),k=c.dataset.k;if(!ent)return;
    if(k==='@parent'){const t=Entity.type(ent.typeId),cands=Entity.parentCandidates(ent.typeId,ent.id);
      return this.inlineEdit(c,`<select><option value="">(không)</option>${cands.map(x=>`<option value="${U.esc(x.id)}"${x.id===Entity.parentId(ent.id)?' selected':''}>${U.esc(x.name)}</option>`).join('')}</select>`,v=>{const r=Entity.save({typeId:ent.typeId,name:ent.name,shortName:ent.shortName,code:ent.code,tags:ent.tags,note:ent.note,parentId:v||null},ent.id);if(r.error)alert(r.error);else Entity.commit();});}
    if(k.startsWith('@')){const f={'@name':'name','@short':'shortName','@code':'code'}[k];
      return this.inlineEdit(c,`<input type="text" value="${U.esc(ent[f]||'')}">`,v=>{const r=Entity.save({typeId:ent.typeId,name:f==='name'?v:ent.name,shortName:f==='shortName'?v:ent.shortName,code:f==='code'?v:ent.code,tags:ent.tags,note:ent.note,parentId:Entity.parentId(ent.id)},ent.id);if(r.error)alert(r.error);else Entity.commit();});}
    const def=Entity.propDef(ent.typeId,k);if(!def)return;
    const cur=Entity.valueAt(ent,k,this.day());
    this.inlineEdit(c,Entity.propInput(def,cur,''),v=>{
      if(!def.timed)return Entity.setProp(ent.id,k,v);
      if(v===cur)return;
      if(!v){alert('Giá trị theo thời gian: muốn kết thúc giá trị hiện tại hãy sửa “đến ngày” trong hộp thoại Đối tượng.');return this.render();}
      Entity.addTimed(ent.id,k,{value:v,from:this.day()});
    });
  },
  editNoteCell(c){
    const n=Data.notes.find(x=>x.id===c.dataset.n),k=c.dataset.k;if(!n)return;
    const cur=k==='tags'?n.tags.join(', '):k==='end'?(n.time?.kind==='DURATION'&&n.time.end?TimeCore.format(n.time.end):''):k.startsWith('f:')?(n.fields?.[k.slice(2)]||''):(n[k]||'');
    this.inlineEdit(c,`<input type="text" value="${U.esc(cur)}">`,v=>{
      const x={...n};
      if(k==='title'){if(!v.trim()){alert('Tiêu đề là bắt buộc.');return this.render();}x.title=v.trim();}
      else if(k==='tags')x.tags=U.splitTags(v);
      else if(k==='date_tag'){if(v&&!TimeCore.parse(v)){alert('Ngày không hợp lệ (dd/mm/yyyy, mm/yyyy hoặc yyyy).');return this.render();}x.date_tag=v.trim();}
      else if(k==='end'){if(!v.trim()){x.time={...n.time,kind:'POINT',end:null};}else{const pe=TimeCore.parse(v);if(!pe){alert('Ngày kết thúc không hợp lệ.');return this.render();}if(pe.iso<n.time.start){alert('Ngày kết thúc phải sau ngày bắt đầu.');return this.render();}x.time={...n.time,kind:'DURATION',end:pe.iso,endPrecision:pe.precision};}}
      else if(k.startsWith('f:'))x.fields={...(n.fields||{}),[k.slice(2)]:v.trim()};
      else x[k]=v.trim();
      Data.upsert(x);App.refresh();
    });
  },
  inlineEdit(cell,html,commit){
    this._editing=true;const old=cell.innerHTML;cell.innerHTML=html;cell.classList.add('editing');
    const inp=cell.querySelector('input,select,textarea');inp.focus();inp.select?.();
    let done=false;const finish=ok=>{if(done)return;done=true;this._editing=false;if(ok){const v=String(inp.value??'').trim();cell.classList.remove('editing');commit(v);if(this.isOpen())this.render();}else{cell.innerHTML=old;cell.classList.remove('editing');}};
    inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&inp.tagName!=='TEXTAREA'){e.preventDefault();finish(true);}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish(false);}});
    inp.addEventListener('blur',()=>finish(true));if(inp.tagName==='SELECT')inp.addEventListener('change',()=>finish(true));
  },
  onClick(e){
    const sh=e.target.closest('[data-sheet]');if(sh){this.sheet=sh.dataset.sheet;this.render();return;}
    const add=e.target.closest('[data-add-entity]');if(add){const t=add.dataset.addEntity;let i=1,name;do name=`${Entity.type(t)?.name.split('/')[0].trim()||'Đối tượng'} mới ${i++}`;while(Entity.duplicate(t,name));const r=Entity.save({typeId:t,name,shortName:'',code:'',tags:[],note:'',parentId:null});if(r.error)alert(r.error);else Entity.commit();return;}
    const m=e.target.closest('[data-mind]');if(m){this.root=m.dataset.mind;this.tab='mind';this.render();return;}
    const nr=e.target.closest('[data-narr]');if(nr){e.preventDefault();this.narr=nr.dataset.narr;this.tab='narr';this.render();return;}
    const go=e.target.closest('[data-goto]');if(go){e.preventDefault();this.close();Timeline.focusNote(go.dataset.goto,true);return;}
    const tg=e.target.closest('[data-toggle]');if(tg){const [nid,eid]=tg.dataset.toggle.split('|');Entity.toggleLink(nid,eid,this.el('vwRole')?.value||'');return;}
    const nm=e.target.closest('[data-narrmode]');if(nm){this.narrMode=nm.dataset.narrmode;this.render();return;}
    if(e.target.closest('[data-nsec-add]')){Narrative.addSection();return;}
    if(e.target.closest('[data-nadd]')){const id=this.el('vwNarrAdd')?.value;if(!id){alert('Chọn một sự kiện.');return;}Narrative.add(id,this.el('vwNarrSec')?.value);return;}
    const nmv=e.target.closest('[data-nmv]');if(nmv){const [id,dir]=nmv.dataset.nmv.split('|');Narrative.move(id,+dir);return;}
    const nd=e.target.closest('[data-ndel]');if(nd){Narrative.remove(nd.dataset.ndel);return;}
    const sm=e.target.closest('[data-secmv]');if(sm){const [id,dir]=sm.dataset.secmv.split('|');Narrative.moveSection(id,+dir);return;}
    const sd=e.target.closest('[data-secdel]');if(sd){if(confirm('Xóa hồi này? Các sự kiện trong hồi chỉ bị bỏ khỏi thứ tự kể, không bị xóa.'))Narrative.removeSection(sd.dataset.secdel);return;}
    const opt=e.target.closest('[data-opt]');if(opt){this[opt.dataset.opt]=!this[opt.dataset.opt];this.render();return;}
  },
  onChange(e){
    if(e.target.id==='vwRole')this.role=e.target.value;
    if(e.target.id==='vwRoot'){this.root=e.target.value;this.render();}
    if(e.target.id==='vwNarr'){this.narr=e.target.value;this.render();}
  },
  /* =================== QUAN HỆ (ma trận đối tượng × sự kiện theo thời gian) =================== */
  renderRel(){
    const ents=this.shownEntities();if(!ents.length)return this.empty('Chưa có đối tượng nào (hoặc bộ lọc không khớp). Thêm ở hộp thoại Đối tượng hoặc tab Bảng.');
    const ids=new Set(ents.map(x=>x.e.id));
    let notes=this.dated(Data.notes);
    if(this.onlyLinked)notes=notes.filter(x=>x.n.entityLinks?.some(l=>ids.has(l.entityId)));
    const total=notes.length;notes=notes.slice(-400);
    const roles=Data.entityRoles||[];
    let h=`<div class="vw-bar"><label class="st-check"><input type="checkbox" data-opt="onlyLinked"${this.onlyLinked?' checked':''}> Chỉ sự kiện đã gắn với đối tượng đang hiện</label><label>Vai trò khi gắn <select id="vwRole"><option value="">(không)</option>${roles.map(r=>`<option${r===this.role?' selected':''}>${U.esc(r)}</option>`).join('')}</select></label><span class="muted">Bấm ô để gắn / bỏ gắn. ${total>400?`Hiện 400 sự kiện gần nhất / ${total}.`:''}</span></div>`;
    if(!notes.length){this.el('vwBody').innerHTML=h+'<div class="vw-empty">Chưa có sự kiện nào gắn với các đối tượng này. Bỏ chọn “Chỉ sự kiện đã gắn” để gắn từ đầu.</div>';return;}
    const linkMap=new Map();for(const {n} of notes)for(const l of n.entityLinks||[])linkMap.set(n.id+'|'+l.entityId,l.role||'✓');
    let lastM='';
    h+=`<div class="vw-scroll"><table class="vw-matrix"><thead><tr><th class="vw-corner">Đối tượng \\ Sự kiện →</th>${notes.map(({n,d})=>{const lbl=this.dateLabel(d),m=lbl.slice(3),nm=m!==lastM;lastM=m;return `<th class="vw-col${nm?' vw-newm':''}" data-tip="${U.esc(lbl+' · '+n.title)}"><div class="vw-vt"><i class="vw-dia" style="background:${this.stageColor(n)}"></i>${U.esc(lbl)}<span>${U.esc(n.title.slice(0,34))}</span></div></th>`;}).join('')}</tr></thead><tbody>`+
      ents.map(({e,depth})=>`<tr><th class="vw-rowh" style="padding-left:${6+depth*14}px"><i class="en-dot" style="background:${this.typeColor(e)}"></i>${U.esc(e.shortName||e.name)}</th>${notes.map(({n})=>{const r=linkMap.get(n.id+'|'+e.id);return `<td data-toggle="${U.esc(n.id)}|${U.esc(e.id)}" class="${r?'on':''}" data-tip="${U.esc((r?`${e.name} — ${r==='✓'?'đã gắn':r}`:`Gắn ${e.name}`)+' · '+n.title)}">${r?`<b style="background:${this.typeColor(e)}"></b>`:''}</td>`;}).join('')}</tr>`).join('')+
      `</tbody></table></div>`;
    this.el('vwBody').innerHTML=h;
  },
  /* =================== SUBWAY: mỗi đối tượng một tuyến, sự kiện là ga =================== */
  renderSubway(){
    const ents=this.shownEntities().map(x=>x.e),ids=new Set(ents.map(e=>e.id));
    const notes=this.dated(Data.notes).filter(x=>x.n.entityLinks?.some(l=>ids.has(l.entityId)));
    const used=ents.filter(e=>notes.some(x=>x.n.entityLinks.some(l=>l.entityId===e.id)));
    if(!used.length)return this.empty('Chưa có sự kiện có ngày gắn với đối tượng. Gắn ở tab Quan hệ hoặc trong khung soạn thảo (mục Đối tượng).');
    const vw=Math.max(900,this.el('vwBody').clientWidth-30),L=210,R=40,top=46,row=34;
    const d0=notes[0].d,d1=notes[notes.length-1].d,span=Math.max(1,d1-d0),minPx=(vw-L-R)/span;
    /* tránh ga chồng nhau: tối thiểu 16px giữa hai ngày khác nhau */
    const days=[...new Set(notes.map(x=>x.d))];let px=Math.max(minPx,Math.min(40,16/Math.max(1,Math.min(...days.slice(1).map((d,i)=>d-days[i]).filter(v=>v>0),9999))));
    const W=L+R+span*px,H=top+used.length*row+30,X=d=>L+(d-d0)*px,Y=new Map(used.map((e,i)=>[e.id,top+i*row+row/2]));
    let s=`<svg class="vw-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
    /* trục tháng */
    const c0=TimeCore.civil(d0);let y=c0.y,m=c0.m;
    for(let k=0;k<400;k++){const dd=TimeCore.dn(y,m,1);if(dd>d1)break;if(dd>=d0){const x=X(dd);s+=`<line x1="${x}" y1="${top-14}" x2="${x}" y2="${H-20}" class="vw-grid"/><text x="${x+3}" y="${top-18}" class="vw-ax">${String(m).padStart(2,'0')}/${y}</text>`;}m++;if(m>12){m=1;y++;}}
    for(const e of used){const ys=Y.get(e.id),my=notes.filter(x=>x.n.entityLinks.some(l=>l.entityId===e.id)),c=this.typeColor(e);
      s+=`<text x="${L-12}" y="${ys+4}" text-anchor="end" class="vw-lbl" data-mind="${U.esc(e.id)}">${U.esc((e.shortName||e.name).slice(0,30))}</text>`;
      s+=`<line x1="${X(my[0].d)}" y1="${ys}" x2="${X(my[my.length-1].d)}" y2="${ys}" stroke="${c}" stroke-width="6" stroke-linecap="round" opacity=".85"/>`;}
    for(const {n,d} of notes){const ys=n.entityLinks.map(l=>Y.get(l.entityId)).filter(v=>v!==undefined);if(!ys.length)continue;const x=X(d),a=Math.min(...ys),b=Math.max(...ys),tip=`${this.dateLabel(d)} · ${n.title}\n${n.entityLinks.map(l=>(Entity.get(l.entityId)?.name||'')+(l.role?` (${l.role})`:'')).join(', ')}`;
      s+=`<g class="vw-station" data-goto="${U.esc(n.id)}" data-tip="${U.esc(tip)}">${b>a?`<rect x="${x-5}" y="${a-6}" width="10" height="${b-a+12}" rx="5" class="vw-hub"/>`:''}${ys.map(v=>`<circle cx="${x}" cy="${v}" r="5.5" fill="#fff" stroke="${this.stageColor(n)}" stroke-width="3"/>`).join('')}</g>`;}
    s+='</svg>';
    this.el('vwBody').innerHTML=`<div class="vw-bar"><span class="muted">Mỗi đối tượng là một tuyến; mỗi sự kiện là một ga, nối các tuyến cùng tham gia. Viền ga = màu loại hồ sơ. Bấm ga để mở trên Timeline, bấm tên tuyến để mở Mindmap.</span></div><div class="vw-scroll vw-pad">${s}</div>`;
  },
  /* =================== MINDMAP: đối tượng gốc → cấp dưới, quan hệ, thuộc tính, sự kiện =================== */
  renderMind(){
    if(!Data.entities.length)return this.empty('Chưa có đối tượng.');
    if(!Entity.get(this.root))this.root=(this.shownEntities()[0]?.e||Data.entities[0]).id;
    const root=Entity.get(this.root),d=this.day();
    const node=(label,o={})=>({label,kids:[],...o});
    const ent=(e,depth,seen)=>{const t=Entity.type(e.typeId),n=node(e.shortName||e.name,{kind:'entity',id:e.id,color:t?.color});if(depth>=2||seen.has(e.id))return n;seen.add(e.id);
      const kids=Entity.childrenOf(e.id,d);if(kids.length){const g=node(`Trực thuộc (${kids.length})`,{kind:'group'});g.kids=kids.slice(0,30).map(k=>ent(k,depth+1,seen));n.kids.push(g);}
      if(depth===0){
        const rels=Entity.relationsOf(e.id).filter(r=>r.dir==='in'||r.dir==='out'||r.dir==='up');
        if(rels.length){const g=node(`Quan hệ (${rels.length})`,{kind:'group'});g.kids=rels.map(r=>node(`${r.dir==='up'?'trực thuộc':Entity.relLabel(r.edge.kind,r.dir)} → ${r.other.shortName||r.other.name}${r.edge.from||r.edge.to?` (${Entity.fmt(r.edge.from)||'…'}→${Entity.fmt(r.edge.to)||'nay'})`:''}`,{kind:'entity',id:r.other.id,color:this.typeColor(r.other)}));n.kids.push(g);}
        const defs=t?.props||[],vals=defs.map(p=>[p,Entity.valueAt(e,p.key,d)]).filter(([,v])=>v);
        if(vals.length){const g=node('Thuộc tính',{kind:'group'});g.kids=vals.map(([p,v])=>node(`${p.label}: ${Entity.displayValue(p,v)}`,{kind:'prop'}));n.kids.push(g);}
        const ev=this.dated(Entity.notesOf(e.id));
        if(ev.length){const by=new Map();for(const x of ev){const st=Stage.of(x.n),k=st.stage?st.label:'Khác';if(!by.has(k))by.set(k,[]);by.get(k).push(x);}
          const g=node(`Sự kiện (${ev.length})`,{kind:'group'});g.kids=[...by].map(([k,list])=>{const s=node(`${k} (${list.length})`,{kind:'group',color:this.stageColor(list[0].n)});s.kids=list.slice(0,8).map(x=>node(`${this.dateLabel(x.d)} · ${x.n.title.slice(0,46)}`,{kind:'note',id:x.n.id,color:this.stageColor(x.n)}));return s;});n.kids.push(g);}
      }
      return n;};
    const tree=ent(root,0,new Set());
    const pr=Entity.parentOf(root.id);
    /* bố cục: cây ngang, lá cách 26px */
    const LH=26,CW=240;let leaf=0;const place=(n,depth)=>{n.x=20+depth*CW;if(!n.kids.length){n.y=30+leaf*LH;leaf++;}else{n.kids.forEach(k=>place(k,depth+1));n.y=(n.kids[0].y+n.kids[n.kids.length-1].y)/2;}};
    place(tree,0);
    const all=[];const walk=n=>{all.push(n);n.kids.forEach(walk);};walk(tree);
    const W=Math.max(...all.map(n=>n.x))+CW+40,H=30+leaf*LH+20;
    let s=`<svg class="vw-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
    for(const n of all)for(const k of n.kids){const x1=n.x+Math.min(200,this.textW(n.label))+10,x2=k.x-4,mx=(x1+x2)/2;s+=`<path d="M${x1} ${n.y} C${mx} ${n.y},${mx} ${k.y},${x2} ${k.y}" class="vw-link" stroke="${k.color||'#b6c2cf'}"/>`;}
    for(const n of all){const root=n===tree,w=Math.min(200,this.textW(n.label)*(root?1.2:1))+12,attr=n.kind==='entity'&&!root?`data-mindgo="${U.esc(n.id)}"`:n.kind==='note'?`data-goto="${U.esc(n.id)}"`:'';
      s+=`<g class="vw-mn vw-mn-${n.kind}${root?' vw-root':''}" ${attr}><rect x="${n.x-4}" y="${n.y-11}" width="${w}" height="22" rx="${n.kind==='entity'?11:5}" style="${n.color?`--c:${n.color}`:''}"/><text x="${n.x+2}" y="${n.y+4}">${U.esc(this.clip(n.label,200))}</text></g>`;}
    s+='</svg>';
    const opts=Entity.ordered().map(({e,depth})=>`<option value="${U.esc(e.id)}"${e.id===root.id?' selected':''}>${'· '.repeat(depth)}${U.esc(e.name)}</option>`).join('');
    this.el('vwBody').innerHTML=`<div class="vw-bar"><label>Gốc <select id="vwRoot">${opts}</select></label>${pr?`<button class="btn small" data-mindgo2="${U.esc(pr.id)}">↑ ${U.esc(pr.name)}</button>`:''}<span class="muted">Bấm một đối tượng để lấy làm gốc; bấm sự kiện để mở trên Timeline.</span></div><div class="vw-scroll vw-pad">${s}</div>`;
    this.el('vwBody').querySelectorAll('[data-mindgo],[data-mindgo2]').forEach(g=>g.addEventListener('click',()=>{this.root=g.dataset.mindgo||g.dataset.mindgo2;this.render();}));
  },
  textW(s){return Math.round(String(s).length*6.6);},
  clip(s,w){const n=Math.floor(w/6.6);return s.length>n?s.slice(0,n-1)+'…':s;},
  /* =================== TƯỜNG THUẬT: câu chuyện theo thời gian của một đối tượng =================== */
  narrSwitch(){return `<span class="vw-seg"><button class="btn small${this.narrMode==='order'?' active':''}" data-narrmode="order">Thứ tự kể</button><button class="btn small${this.narrMode==='entity'?' active':''}" data-narrmode="entity">Theo đối tượng</button></span>`;},
  renderStory(){
    const d=Narrative.data(),byId=new Map(Data.notes.map(n=>[n.id,n]));let k=0;
    const q=this.q.trim().toLowerCase(),cand=this.dated(Data.notes.filter(n=>!Narrative.has(n.id)&&(!q||Data.searchText(n).includes(q)))).slice(0,400);
    let h=`<div class="vw-bar">${this.narrSwitch()}<span class="muted">Thứ tự kể độc lập với ngày: kéo thả hoặc ▲▼ để đổi; chỉ lưu tham chiếu, không tạo sự kiện mới.</span><button class="btn small" data-nsec-add="1">＋ Thêm hồi</button></div>`;
    h+=`<div class="vw-bar"><label>Thêm sự kiện có sẵn <select id="vwNarrAdd"><option value="">— chọn sự kiện (${cand.length}) —</option>${cand.map(({n,d})=>`<option value="${U.esc(n.id)}">${U.esc(this.dateLabel(d))} · ${U.esc(n.title.slice(0,80))}</option>`).join('')}</select></label><label>vào <select id="vwNarrSec">${d.sections.map(s=>`<option value="${s.id}">${U.esc(s.name)}</option>`).join('')||'<option value="">Hồi 1 (tạo mới)</option>'}</select></label><button class="btn small" data-nadd="1">＋ Thêm</button></div>`;
    h+=`<div class="vw-scroll vw-pad vw-story">`+(d.sections.length?d.sections.map((s,si)=>`<div class="vw-sec" data-sec="${s.id}"><div class="vw-sech"><input class="vw-secname" data-secname="${s.id}" value="${U.esc(s.name)}"><span class="muted">${s.items.length} sự kiện</span><button class="btn small" data-secmv="${s.id}|-1" title="Lên">▲</button><button class="btn small" data-secmv="${s.id}|1" title="Xuống">▼</button><button class="btn small" data-secdel="${s.id}" title="Xóa hồi (sự kiện không bị xóa)">✕</button></div>`+
      s.items.map(id=>{const n=byId.get(id);if(!n)return'';k++;const dn=this.dn(n),st=Stage.of(n);return `<div class="vw-sitem" draggable="true" data-nid="${U.esc(id)}" data-sec="${s.id}"><span class="vw-sno">${k}</span><i class="vw-dia" style="background:${st.color}"></i><span class="vw-date">${dn===null?'chưa có ngày':U.esc(this.dateLabel(dn))}</span><a href="#" data-goto="${U.esc(id)}"><b>${U.esc(n.title)}</b></a><span class="spacer"></span><button class="btn small" data-nmv="${U.esc(id)}|-1">▲</button><button class="btn small" data-nmv="${U.esc(id)}|1">▼</button><button class="btn small" data-ndel="${U.esc(id)}" title="Bỏ khỏi thứ tự kể (không xóa sự kiện)">✕</button></div>`;}).join('')+`<div class="vw-sdrop" data-sec="${s.id}">thả vào cuối “${U.esc(s.name)}”</div></div>`).join(''):'<div class="vw-empty">Chưa có hồi nào. Bấm “＋ Thêm hồi” hoặc thêm trực tiếp một sự kiện (tự tạo Hồi 1).</div>')+`</div>`;
    this.el('vwBody').innerHTML=h;
    const body=this.el('vwBody');
    body.querySelectorAll('[data-secname]').forEach(i=>i.addEventListener('change',()=>Narrative.renameSection(i.dataset.secname,i.value)));
    body.querySelectorAll('.vw-sitem').forEach(r=>{r.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',r.dataset.nid);r.classList.add('dragging');});r.addEventListener('dragend',()=>r.classList.remove('dragging'));});
    body.querySelectorAll('.vw-sitem,.vw-sdrop').forEach(t=>{t.addEventListener('dragover',e=>{e.preventDefault();t.classList.add('over');});t.addEventListener('dragleave',()=>t.classList.remove('over'));t.addEventListener('drop',e=>{e.preventDefault();const id=e.dataTransfer.getData('text/plain');if(id&&id!==t.dataset.nid)Narrative.place(id,t.dataset.sec,t.dataset.nid||null);});});
  },
  narrMode:'order',
  renderNarr(){
    if(this.narrMode==='order')return this.renderStory();
    if(!Data.entities.length)return this.empty('Chưa có đối tượng.');
    if(!Entity.get(this.narr))this.narr=(this.shownEntities()[0]?.e||Data.entities[0]).id;
    const e=Entity.get(this.narr),ids=new Set([e.id,...(this.withDesc?Entity.descendants(e.id):[])]);
    const items=[];
    for(const {n,d} of this.dated(Data.notes.filter(n=>n.entityLinks?.some(l=>ids.has(l.entityId)))))items.push({d,kind:'note',n});
    const defs=Entity.type(e.typeId)?.props||[];
    for(const p of defs)for(const x of e.timed?.[p.key]||[])if(x.from)items.push({d:TimeCore.toDn(x.from),kind:'prop',text:`${p.label}: ${Entity.displayValue(p,x.value)}`});
    for(const r of Entity.relationsOf(e.id)){if(r.edge.from)items.push({d:TimeCore.toDn(r.edge.from),kind:'rel',text:`Bắt đầu: ${r.dir==='up'?'trực thuộc':r.dir==='down'?'có đơn vị trực thuộc':Entity.relLabel(r.edge.kind,r.dir)} ${r.other.name}`});if(r.edge.to)items.push({d:TimeCore.toDn(r.edge.to),kind:'rel',text:`Kết thúc: ${r.dir==='up'?'trực thuộc':Entity.relLabel(r.edge.kind,r.dir)} ${r.other.name}`});}
    if(e.from)items.push({d:TimeCore.toDn(e.from),kind:'life',text:'Bắt đầu tồn tại / thành lập'});if(e.to)items.push({d:TimeCore.toDn(e.to),kind:'life',text:'Kết thúc / giải thể'});
    items.sort((a,b)=>a.d-b.d);
    const opts=Entity.ordered().map(({e:x,depth})=>`<option value="${U.esc(x.id)}"${x.id===e.id?' selected':''}>${'· '.repeat(depth)}${U.esc(x.name)}</option>`).join('');
    let prev=null,lastY=null,h='';
    for(const it of items){const lbl=this.dateLabel(it.d),yr=lbl.slice(-4);if(yr!==lastY){h+=`<div class="vw-year">${yr}</div>`;lastY=yr;}
      const gap=prev!==null&&it.d>prev?`<span class="vw-gap">+${it.d-prev} ngày</span>`:'';prev=it.d;
      if(it.kind==='note'){const n=it.n,st=Stage.of(n),roles=n.entityLinks.filter(l=>ids.has(l.entityId)).map(l=>(l.entityId!==e.id?Entity.get(l.entityId)?.shortName||Entity.get(l.entityId)?.name:'')+(l.role?` ${l.role}`:'')).filter(s=>s.trim()),others=n.entityLinks.filter(l=>!ids.has(l.entityId)).map(l=>Entity.get(l.entityId)).filter(Boolean);
        h+=`<div class="vw-step">${gap}<span class="vw-date">${U.esc(lbl)}</span><i class="vw-dia" style="background:${st.color}"></i><a href="#" data-goto="${U.esc(n.id)}"><b>${U.esc(n.title)}</b></a>${st.stage?` <span class="muted">${U.esc(st.label)}</span>`:''}${roles.length?` <em>${U.esc(roles.join(', '))}</em>`:''}${others.length?`<div class="vw-with">cùng: ${others.map(o=>`<span class="vw-chip" style="--c:${this.typeColor(o)}">${U.esc(o.shortName||o.name)}</span>`).join('')}</div>`:''}</div>`;}
      else h+=`<div class="vw-step vw-${it.kind}">${gap}<span class="vw-date">${U.esc(lbl)}</span><i class="vw-mark">●</i>${U.esc(it.text)}</div>`;}
    this.el('vwBody').innerHTML=`<div class="vw-bar">${this.narrSwitch()}<label>Đối tượng <select id="vwNarr">${opts}</select></label><label class="st-check"><input type="checkbox" data-opt="withDesc"${this.withDesc?' checked':''}> Gồm cả đơn vị trực thuộc</label><span class="muted">${items.length} mốc: sự kiện, thay đổi thuộc tính, quan hệ.</span></div><div class="vw-scroll vw-pad vw-narr">${h||'<div class="vw-empty">Chưa có mốc nào.</div>'}</div>`;
  },
  /* ---------- tooltip ---------- */
  showTip(t,e){let el=this._tip;if(!el){el=this._tip=document.createElement('div');el.className='stage-tip';document.body.appendChild(el);}el.textContent=t;el.style.display='block';this.moveTip(e);},
  moveTip(e){const el=this._tip;el.style.left=Math.max(4,Math.min(e.clientX+14,innerWidth-el.offsetWidth-8))+'px';el.style.top=Math.max(4,Math.min(e.clientY+16,innerHeight-el.offsetHeight-8))+'px';},
  hideTip(){if(this._tip)this._tip.style.display='none';}
};
/* một nguồn thay đổi: mọi App.refresh() vẽ lại góc nhìn đang mở */
{const rf=App.refresh.bind(App);App.refresh=function(...a){const r=rf(...a);try{if(Views.isOpen()&&!Views._editing)Views.render();if(U.$('#entityOverlay')?.classList.contains('open'))Entity.render();}catch(e){console.warn('Views.refresh',e);}return r;};}
{const init=App.init.bind(App);App.init=function(){init();try{Views.init();}catch(e){console.error('Views.init',e);}};}
