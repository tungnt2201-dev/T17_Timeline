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
  /* Hồi trùng id (di chứng lỗi Merge ≤ v3.16.6: nhập lại cùng file tạo thêm hồi rỗng) được gộp lại khi đọc. */
  sanitize(x){const out={sections:[]},seen=new Set(),byId=new Map();
    for(const s of Array.isArray(x?.sections)?x.sections:[]){const name=String(s?.name??'').trim().slice(0,80)||'Hồi',id=String(s?.id||U.uuid());let t=byId.get(id);if(!t){t={id,name,items:[]};byId.set(id,t);out.sections.push(t);}
      for(const v of Array.isArray(s?.items)?s.items:[]){const k=String(v);if(!k||seen.has(k))continue;seen.add(k);t.items.push(k);}}
    return out;},
  /* Gộp b (file nhập) vào a (đang có). Cùng hồi = cùng id, hoặc cùng tên khi id khác nhau. Sự kiện đã có chỗ kể thì GIỮ chỗ đang có;
     sự kiện mới chèn ngay sau sự kiện đứng trước nó trong file nhập. Nhập lại cùng file: không đổi gì. */
  merge(a,b){if(!b?.sections?.length)return a;const out=this.sanitize(a),src=this.sanitize(b),seen=new Set(out.sections.flatMap(s=>s.items)),used=new Set();
    for(const s of src.sections){let t=out.sections.find(x=>x.id===s.id)||out.sections.find(x=>!used.has(x.id)&&!src.sections.some(y=>y.id===x.id)&&Entity.fold(x.name)===Entity.fold(s.name));
      if(!t){t={id:s.id,name:s.name,items:[]};out.sections.push(t);}used.add(t.id);let prev=null;
      for(const id of s.items){if(!seen.has(id)){seen.add(id);const i=prev===null?-1:t.items.indexOf(prev);if(i<0)t.items.push(id);else t.items.splice(i+1,0,id);}prev=id;}}
    return out;},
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
  tab:'sheet',sheet:'',filterType:'',q:'',asOf:'',root:'',rootIds:'',depth:2,withEvents:false,mindMode:'orbit',narr:'',role:'',onlyLinked:true,withDesc:false,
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
    const m=e.target.closest('[data-mind]');if(m){this.root=m.dataset.mind;this.setRoots([m.dataset.mind]);this.tab='mind';this.render();return;}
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
    const mx=e.target.closest('[data-mindexp]');if(mx){this.exportGraph(mx.dataset.mindexp);return;}
    const mm=e.target.closest('[data-mindmode]');if(mm){this.mindMode=mm.dataset.mindmode;this.render();return;}
    const od=e.target.closest('[data-orbitdepth]');if(od){this.depth=+od.dataset.orbitdepth;this.render();return;}
    const ox=e.target.closest('[data-orbitdel]');if(ox){e.preventDefault();this.setRoots(this.orbitRoots().filter(x=>x!==ox.dataset.orbitdel));this.render();return;}
    const on=e.target.closest('[data-orbit]');if(on){const id=on.dataset.orbit,cur=this.orbitRoots();this.setRoots(e.shiftKey?(cur.includes(id)?(cur.length>1?cur.filter(x=>x!==id):cur):[...cur,id]):[id]);this.render();return;}
    const opt=e.target.closest('[data-opt]');if(opt){this[opt.dataset.opt]=!this[opt.dataset.opt];this.render();return;}
  },
  onChange(e){
    if(e.target.id==='vwRole')this.role=e.target.value;
    if(e.target.id==='vwRoot'){this.root=e.target.value;this.setRoots([e.target.value]);this.render();}
    if(e.target.id==='vwOrbitAdd'&&e.target.value){this.setRoots([...this.orbitRoots(),e.target.value]);this.render();}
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
    const d0=notes[0].d,d1=notes[notes.length-1].d,span=Math.max(1,d1-d0);
    /* khoảng trống dài giữa hai ngày có sự kiện được nén thành đoạn "⋯" cố định; phần còn lại giữ tỷ lệ thật */
    const days=[...new Set(notes.map(x=>x.d))],GAP=Math.max(60,span*0.2),BRK=54,brk=[];
    for(let i=1;i<days.length;i++)if(days[i]-days[i-1]>GAP)brk.push({a:days[i-1],b:days[i]});
    const kept=span-brk.reduce((t,g)=>t+(g.b-g.a),0),mind=Math.min(...days.slice(1).map((d,i)=>d-days[i]).filter(v=>v>0&&v<=GAP),9999);
    const px=Math.max((vw-L-R-brk.length*BRK)/Math.max(1,kept),Math.min(40,16/Math.max(1,mind)));
    const X=d=>{let x=L+(d-d0)*px;for(const g of brk){if(d>=g.b)x-=((g.b-g.a)*px-BRK);else if(d>g.a)x-=(d-g.a)*px-BRK*(d-g.a)/(g.b-g.a);}return x;};
    const W=X(d1)+R,H=top+used.length*row+30,Y=new Map(used.map((e,i)=>[e.id,top+i*row+row/2]));
    let s=`<svg class="vw-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
    /* trục: bước nhãn chọn theo số px mỗi tháng (≥ 78px giữa hai nhãn); nhãn cuối bước 12 tháng là năm */
    const inGap=d=>brk.some(g=>d>g.a&&d<g.b),mpx=px*30.44,stepM=[1,2,3,6,12,24,60].find(k=>k*mpx>=78)||120;
    const c0=TimeCore.civil(d0);let y=c0.y,m=c0.m,lastX=-1e9;
    for(let k=0;k<2400;k++){const dd=TimeCore.dn(y,m,1);if(dd>d1)break;
      if(dd>=d0&&!inGap(dd)&&((y*12+m-1)%stepM===0||dd===d0)){const x=X(dd);if(x-lastX>=60||dd===d0){lastX=x;s+=`<line x1="${x}" y1="${top-14}" x2="${x}" y2="${H-20}" class="vw-grid"/><text x="${x+3}" y="${top-18}" class="vw-ax">${stepM>=12?y:String(m).padStart(2,'0')+'/'+y}</text>`;}}
      m++;if(m>12){m=1;y++;}}
    for(const g of brk){const xa=X(g.a),xb=X(g.b),mx=(xa+xb)/2,mo=Math.round((g.b-g.a)/30.44),lab=mo>=24?`${Math.round(mo/12)} năm`:`${mo} tháng`;
      {const xb2=xb+6,lb=this.dateLabel(g.b);s+=`<line x1="${xb}" y1="${top-14}" x2="${xb}" y2="${H-20}" class="vw-grid"/><text x="${xb2}" y="${top-18}" class="vw-ax">${lb}</text>`;}
      s+=`<rect x="${xa+8}" y="${top-14}" width="${xb-xa-16}" height="${H-20-(top-14)}" class="vw-gapband"/><text x="${mx}" y="${top-18}" text-anchor="middle" class="vw-ax">⋯ ${lab} ⋯</text>`;}
    for(const e of used){const ys=Y.get(e.id),my=notes.filter(x=>x.n.entityLinks.some(l=>l.entityId===e.id)),c=this.typeColor(e);
      s+=`<text x="${L-12}" y="${ys+4}" text-anchor="end" class="vw-lbl" data-mind="${U.esc(e.id)}">${U.esc((e.shortName||e.name).slice(0,30))}</text>`;
      s+=`<line x1="${X(my[0].d)}" y1="${ys}" x2="${X(my[my.length-1].d)}" y2="${ys}" stroke="${c}" stroke-width="6" stroke-linecap="round" opacity=".85"/>`;}
    for(const {n,d} of notes){const ys=n.entityLinks.map(l=>Y.get(l.entityId)).filter(v=>v!==undefined);if(!ys.length)continue;const x=X(d),a=Math.min(...ys),b=Math.max(...ys),tip=`${this.dateLabel(d)} · ${n.title}\n${n.entityLinks.map(l=>(Entity.get(l.entityId)?.name||'')+(l.role?` (${l.role})`:'')).join(', ')}`;
      s+=`<g class="vw-station" data-goto="${U.esc(n.id)}" data-tip="${U.esc(tip)}">${b>a?`<rect x="${x-5}" y="${a-6}" width="10" height="${b-a+12}" rx="5" class="vw-hub"/>`:''}${ys.map(v=>`<circle cx="${x}" cy="${v}" r="5.5" fill="#fff" stroke="${this.stageColor(n)}" stroke-width="3"/>`).join('')}</g>`;}
    s+='</svg>';
    this.el('vwBody').innerHTML=`<div class="vw-bar"><span class="muted">Mỗi đối tượng là một tuyến; mỗi sự kiện là một ga, nối các tuyến cùng tham gia. Viền ga = màu loại hồ sơ. Bấm ga để mở trên Timeline, bấm tên tuyến để mở Mindmap.</span></div><div class="vw-scroll vw-pad">${s}</div>`;
  },
  /* =================== MINDMAP: đối tượng gốc → cấp dưới, quan hệ, thuộc tính, sự kiện =================== */
  renderMind(){return this.mindMode==='tree'?this.renderMindTree():this.mindMode==='doll'?this.renderDoll():this.mindMode==='braid'?this.renderBraid():this.renderOrbit();},
  renderMindTree(){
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
    this.el('vwBody').innerHTML=`<div class="vw-bar"><label>Gốc <select id="vwRoot">${opts}</select></label>${pr?`<button class="btn small" data-mindgo2="${U.esc(pr.id)}">↑ ${U.esc(pr.name)}</button>`:''}${this.mindSwitch()}<span class="muted">Bấm một đối tượng để lấy làm gốc; bấm sự kiện để mở trên Timeline.</span></div><div class="vw-scroll vw-pad">${s}</div>`;
    this.el('vwBody').querySelectorAll('[data-mindgo],[data-mindgo2]').forEach(g=>g.addEventListener('click',()=>{this.root=g.dataset.mindgo||g.dataset.mindgo2;this.setRoots([this.root]);this.render();}));
  },
  mindSwitch(){return `<span class="vw-seg"><button class="btn small${!['tree','doll','braid'].includes(this.mindMode)?' active':''}" data-mindmode="orbit">Quỹ đạo</button><button class="btn small${this.mindMode==='doll'?' active':''}" data-mindmode="doll">Lồng nhau</button><button class="btn small${this.mindMode==='braid'?' active':''}" data-mindmode="braid">Dải đan</button><button class="btn small${this.mindMode==='tree'?' active':''}" data-mindmode="tree">Cây</button></span> <span class="vw-seg" title="Xuất hình đang xem (không gồm thanh điều khiển)"><button class="btn small" data-mindexp="svg">Xuất SVG</button><button class="btn small" data-mindexp="png">Xuất PNG</button></span>`;},
  /* ---- Đồ thị quỹ đạo (PR đồ thị bước 1): nhiều gốc, độ sâu 1–3; bố cục xác định (không ngẫu nhiên), không ghi dữ liệu ---- */
  orbitRoots(){const ok=id=>!!Entity.get(id);let r=String(this.rootIds||'').split(',').filter(ok);if(!r.length){const id=ok(this.root)?this.root:(this.shownEntities()[0]?.e||Data.entities[0]).id;r=[id];}r=[...new Set(r)];this.setRoots(r);return r;},
  setRoots(a){this.rootIds=a.join(',');this.root=a[0]||this.root;},
  /* BFS từ các gốc: trả {nodes:Map id→{e,ring,parent}, edges:[{a,b,hier}]} – chỉ quan hệ còn hiệu lực tại ngày xem */
  orbitGraph(roots,depth,d){
    const live=g=>(!g.from||g.from<=d)&&(!g.to||d<=g.to);
    const nb=id=>{const out=[];for(const r of Entity.relationsOf(id)){if(!r.other)continue;if(r.edge.kind!==Entity.KIND_CHILD&&!live(r.edge))continue;out.push({o:r.other,hier:r.edge.kind===Entity.KIND_CHILD});}
      return out.sort((x,y)=>(x.o.name||'').localeCompare(y.o.name||'','vi')||x.o.id.localeCompare(y.o.id));};
    const nodes=new Map();roots.forEach((id,i)=>nodes.set(id,{e:Entity.get(id),ring:0,parent:null,root:i}));
    let front=[...roots];for(let k=1;k<=depth;k++){const nx=[];for(const id of front)for(const {o} of nb(id))if(!nodes.has(o.id)){nodes.set(o.id,{e:o,ring:k,parent:id,root:nodes.get(id).root});nx.push(o.id);}front=nx;}
    const edges=[],seen=new Set();for(const id of nodes.keys())for(const {o,hier} of nb(id)){if(!nodes.has(o.id))continue;const k=[id,o.id].sort().join('|');if(seen.has(k))continue;seen.add(k);edges.push({a:id,b:o.id,hier});}
    return {nodes,edges};
  },
  renderOrbit(){
    if(!Data.entities.length)return this.empty('Chưa có đối tượng.');
    const roots=this.orbitRoots(),depth=Math.min(3,Math.max(1,this.depth|0||2)),d=this.day();
    const {nodes,edges}=this.orbitGraph(roots,depth,d);
    /* trọng lượng nút = số sự kiện gắn với đối tượng */
    const wt=id=>Entity.noteCount(id),rad=(id,ring)=>Math.min(26,(ring===0?12:6)+3.2*Math.sqrt(wt(id)));
    /* cây khung (parent) → số lá để chia cung góc theo tỷ lệ */
    const kids=new Map();for(const [id,n] of nodes)if(n.parent){if(!kids.has(n.parent))kids.set(n.parent,[]);kids.get(n.parent).push(id);}
    const key=id=>(nodes.get(id).e.name||'');for(const a of kids.values())a.sort((x,y)=>key(x).localeCompare(key(y),'vi')||x.localeCompare(y));
    const leaves=id=>{const k=kids.get(id);return k?k.reduce((s,c)=>s+leaves(c),0):1;};
    const RING=96,multi=roots.length>1,R0=multi?Math.max(56,roots.length*22):0;
    const pos=new Map(),span=(id,a0,a1)=>{const n=nodes.get(id);const k=kids.get(id)||[];const tot=k.reduce((s,c)=>s+leaves(c),0)||1;let a=a0;
      for(const c of k){const w=(a1-a0)*leaves(c)/tot,mid=a+w/2,r=R0+nodes.get(c).ring*RING;pos.set(c,{a:mid,r,x:0,y:0,a0:a,a1:a+w});span(c,a,a+w);a+=w;}};
    if(!multi){pos.set(roots[0],{a:0,r:0,x:0,y:0,a0:0,a1:2*Math.PI});span(roots[0],-Math.PI/2,1.5*Math.PI);}
    else{const tot=roots.reduce((s,id)=>s+leaves(id),0);let a=-Math.PI/2;for(const id of roots){const w=2*Math.PI*leaves(id)/tot;pos.set(id,{a:a+w/2,r:R0,x:0,y:0,a0:a,a1:a+w});span(id,a,a+w);a+=w;}}
    let maxR=0;for(const [id,p] of pos){p.x=Math.cos(p.a)*p.r;p.y=Math.sin(p.a)*p.r;maxR=Math.max(maxR,p.r+rad(id,nodes.get(id).ring)+70);}
    const ev=this.withEvents?new Map([...nodes.keys()].map(id=>[id,this.dated(Entity.notesOf(id)).slice(0,5)])):new Map();
    const used=Math.max(...[...nodes.values()].map(n=>n.ring)),ringR=R0+used*RING+36,S=Math.max(320,2*(Math.max(maxR,ringR)+(this.withEvents?40:0))),C=S/2;
    let s=`<svg class="vw-svg vw-orbit" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">`;
    for(let k=1;k<=used;k++)s+=`<circle cx="${C}" cy="${C}" r="${R0+k*RING}" class="vw-ring"/>`;
    if(multi)s+=`<circle cx="${C}" cy="${C}" r="${R0}" class="vw-ring"/>`;
    for(const k of Array.from({length:used},(_,i)=>i+1))s+=`<text x="${C+4}" y="${C-(R0+k*RING)-4}" class="vw-ax">vòng ${k}</text>`;
    for(const g of edges){const p=pos.get(g.a),q=pos.get(g.b),sp=nodes.get(g.a).parent===g.b||nodes.get(g.b).parent===g.a;
      s+=`<line x1="${C+p.x}" y1="${C+p.y}" x2="${C+q.x}" y2="${C+q.y}" class="vw-oedge${g.hier?' hier':''}${sp?'':' cross'}"/>`;}
    for(const [id,p] of pos){const list=ev.get(id)||[];list.forEach((x,i)=>{const n=list.length,w=Math.max(0.35,Math.min(1.6,(p.a1-p.a0)*0.8)),a=p.a+(i-(n-1)/2)*(w/Math.max(n,1)),r0=rad(id,nodes.get(id).ring),ex=p.x+Math.cos(a)*(r0+26),ey=p.y+Math.sin(a)*(r0+26),tip=`${this.dateLabel(x.d)} · ${x.n.title}`;
      s+=`<line x1="${C+p.x}" y1="${C+p.y}" x2="${C+ex}" y2="${C+ey}" class="vw-oevl"/><g class="vw-oev" data-goto="${U.esc(x.n.id)}" data-tip="${U.esc(tip)}"><rect x="${C+ex-4}" y="${C+ey-4}" width="8" height="8" transform="rotate(45 ${C+ex} ${C+ey})" style="fill:${this.stageColor(x.n)}"/></g>`;});}
    for(const [id,p] of pos){const n=nodes.get(id),e=n.e,r=rad(id,n.ring),col=this.typeColor(e),isRoot=n.ring===0,lbl=this.clip(e.shortName||e.name,150),below=Math.sin(p.a)>=-0.2||isRoot;
      const tip=`${e.name}${Entity.type(e.typeId)?` · ${Entity.type(e.typeId).name}`:''}\n${wt(id)} sự kiện · vòng ${n.ring}`;
      s+=`<g class="vw-on${isRoot?' vw-root':''}" data-orbit="${U.esc(id)}" data-tip="${U.esc(tip)}"><circle cx="${C+p.x}" cy="${C+p.y}" r="${r}" style="--c:${col}"/>`+(isRoot&&r>=14?`<text x="${C+p.x}" y="${C+p.y+4}" text-anchor="middle" class="vw-in">${U.esc(this.clip(e.shortName||e.name,r*2.4))}</text>`:`<text x="${C+p.x}" y="${C+p.y+r+13}" text-anchor="middle">${U.esc(lbl)}</text>`)+`</g>`;}
    s+='</svg>';
    const opts=Entity.ordered().map(({e,depth:dp})=>`<option value="${U.esc(e.id)}">${'· '.repeat(dp)}${U.esc(e.name)}</option>`).join('');
    const chips=roots.map(id=>`<span class="vw-chip">${U.esc(Entity.get(id).shortName||Entity.get(id).name)}${roots.length>1?` <a href="#" data-orbitdel="${U.esc(id)}" title="Bỏ gốc này">×</a>`:''}</span>`).join('');
    const dbtn=[1,2,3].map(k=>`<button class="btn small${depth===k?' active':''}" data-orbitdepth="${k}">${k}</button>`).join('');
    this.el('vwBody').innerHTML=`<div class="vw-bar">${this.mindSwitch()}<span>Gốc: ${chips}</span><label>Thêm gốc <select id="vwOrbitAdd"><option value="">—</option>${opts}</select></label><span class="vw-seg">Độ sâu ${dbtn}</span><label class="st-check"><input type="checkbox" data-opt="withEvents"${this.withEvents?' checked':''}> Sự kiện</label><span class="muted">${nodes.size} đối tượng · bấm nút để lấy làm gốc duy nhất, Shift+bấm để thêm/bỏ gốc.</span></div><div class="vw-scroll vw-pad">${s}</div>`;
    const sc=this.el('vwBody').querySelector('.vw-scroll');if(sc){sc.scrollLeft=Math.max(0,C-sc.clientWidth/2);sc.scrollTop=Math.max(0,C-sc.clientHeight/2);}
  },
  /* ---- Búp bê lồng nhau (bước 2): "Trực thuộc" = vòng tròn chứa vòng tròn; quan hệ chéo = sợi chỉ đứt nét. Bố cục xác định, không ghi dữ liệu ---- */
  renderDoll(){
    if(!Data.entities.length)return this.empty('Chưa có đối tượng.');
    const roots=this.orbitRoots(),d=this.day(),MAXD=4;
    const seen=new Set(),build=(e,lv)=>{seen.add(e.id);const n={e,lv,kids:[],r:0,x:0,y:0};
      if(lv<MAXD)for(const c of Entity.childrenOf(e.id,d).slice().sort((a,b)=>(a.name||'').localeCompare(b.name||'','vi')||a.id.localeCompare(b.id)))if(!seen.has(c.id))n.kids.push(build(c,lv+1));return n;};
    const forest=roots.map(id=>build(Entity.get(id),0));
    /* đối tượng ngoài nhánh nhưng có quan hệ chéo còn hiệu lực với nhánh → vòng nhỏ đứng riêng */
    const liveE=g=>(!g.from||g.from<=d)&&(!g.to||d<=g.to),extIds=new Set();
    for(const g of Data.entityEdges){if(g.kind===Entity.KIND_CHILD||!liveE(g))continue;const a=seen.has(g.parentId),b=seen.has(g.childId);if(a&&!b&&Entity.get(g.childId))extIds.add(g.childId);else if(b&&!a&&Entity.get(g.parentId))extIds.add(g.parentId);}
    const ext=[...extIds].map(id=>Entity.get(id)).sort((a,b)=>(a.name||'').localeCompare(b.name||'','vi')||a.id.localeCompare(b.id)).slice(0,24).map(e=>({e,lv:0,kids:[],r:0,x:0,y:0,ext:true}));
    forest.push(...ext);
    const leafR=n=>Math.min(32,18+3.2*Math.sqrt(Entity.noteCount(n.e.id)));
    /* xếp các vòng tròn con theo xoắn ốc cố định, lấy vị trí đầu tiên không chạm */
    const pack=list=>{const pl=[];const sorted=list.slice().sort((a,b)=>b.r-a.r);
      for(const c of sorted){if(!pl.length){c.x=0;c.y=0;pl.push(c);continue;}
        for(let t=0;;t++){const ang=t*2.399963,rr=4*Math.sqrt(t)*8+ (sorted[0].r),x=Math.cos(ang)*rr,y=Math.sin(ang)*rr;if(pl.every(o=>Math.hypot(o.x-x,o.y-y)>=o.r+c.r+6)){c.x=x;c.y=y;pl.push(c);break;}}}
      const cx=pl.reduce((s,c)=>s+c.x*c.r,0)/pl.reduce((s,c)=>s+c.r,0),cy=pl.reduce((s,c)=>s+c.y*c.r,0)/pl.reduce((s,c)=>s+c.r,0);
      for(const c of pl){c.x-=cx;c.y-=cy;}return Math.max(...pl.map(c=>Math.hypot(c.x,c.y)+c.r));};
    const size=n=>{if(!n.kids.length){n.r=leafR(n);return;}n.kids.forEach(size);n.r=pack(n.kids)+10+(n.kids.length?18:0);};
    forest.forEach(size);
    const top={kids:forest};let TR=0;if(forest.length>1){TR=pack(forest);}else{forest[0].x=0;forest[0].y=0;TR=forest[0].r;}
    const S=Math.max(320,2*(TR+30)),C=S/2,abs=new Map();
    const place=(n,ox,oy)=>{n.ax=ox+n.x;n.ay=oy+n.y;abs.set(n.e.id,n);n.kids.forEach(k=>place(k,n.ax,n.ay));};forest.forEach(n=>place(n,0,0));
    let s=`<svg class="vw-svg vw-doll" width="${S}" height="${S}" viewBox="${-C} ${-C} ${S} ${S}">`;
    const draw=n=>{const col=this.typeColor(n.e),cont=n.kids.length>0,tip=`${n.e.name}${Entity.type(n.e.typeId)?` · ${Entity.type(n.e.typeId).name}`:''}\n${Entity.noteCount(n.e.id)} sự kiện`;
      s+=`<g class="vw-dl${cont?' cont':''}${n.lv===0&&!n.ext?' vw-root':''}${n.ext?' ext':''}" data-orbit="${U.esc(n.e.id)}" data-tip="${U.esc(tip)}"><circle cx="${n.ax}" cy="${n.ay}" r="${n.r}" style="--c:${col};--o:${.16+.1*Math.min(n.lv,3)}"/>`+
        (cont?`<text x="${n.ax}" y="${n.ay-n.r+14}" text-anchor="middle">${U.esc(this.clip(n.e.shortName||n.e.name,Math.max(n.r*2.1,90)))}</text>`:(this.textW(n.e.shortName||n.e.name)<=n.r*1.8?`<text x="${n.ax}" y="${n.ay+4}" text-anchor="middle">${U.esc(n.e.shortName||n.e.name)}</text>`:`<text x="${n.ax}" y="${n.ay+n.r+14}" text-anchor="middle">${U.esc(this.clip(n.e.shortName||n.e.name,150))}</text>`))+`</g>`;n.kids.forEach(draw);};
    forest.forEach(draw);
    /* sợi chỉ: quan hệ không phải trực thuộc, còn hiệu lực tại ngày xem, hai đầu đều đang hiện */
    const live=g=>(!g.from||g.from<=d)&&(!g.to||d<=g.to),drawn=new Set();let nthreads=0;
    for(const g of Data.entityEdges){if(g.kind===Entity.KIND_CHILD||!live(g))continue;const a=abs.get(g.parentId),b=abs.get(g.childId);if(!a||!b)continue;const k=[g.parentId,g.childId].sort().join('|');if(drawn.has(k))continue;drawn.add(k);nthreads++;
      const mx=(a.ax+b.ax)/2,my=(a.ay+b.ay)/2,dx=b.ax-a.ax,dy=b.ay-a.ay,len=Math.hypot(dx,dy)||1,bend=Math.min(60,len*.25);
      s+=`<path d="M${a.ax} ${a.ay} Q${mx-dy/len*bend} ${my+dx/len*bend} ${b.ax} ${b.ay}" class="vw-thread" data-tip="${U.esc(`${a.e.name} — ${Entity.relLabel(g.kind,'out')} — ${b.e.name}`)}"/>`;}
    s+='</svg>';
    const opts=Entity.ordered().map(({e,depth:dp})=>`<option value="${U.esc(e.id)}">${'· '.repeat(dp)}${U.esc(e.name)}</option>`).join('');
    const chips=roots.map(id=>`<span class="vw-chip">${U.esc(Entity.get(id).shortName||Entity.get(id).name)}${roots.length>1?` <a href="#" data-orbitdel="${U.esc(id)}" title="Bỏ gốc này">×</a>`:''}</span>`).join('');
    this.el('vwBody').innerHTML=`<div class="vw-bar">${this.mindSwitch()}<span>Gốc: ${chips}</span><label>Thêm gốc <select id="vwOrbitAdd"><option value="">—</option>${opts}</select></label><span class="muted">${abs.size} đối tượng · vòng lớn chứa đơn vị trực thuộc; sợi đứt nét = quan hệ khác. Bấm để lấy làm gốc, Shift+bấm để thêm/bỏ.</span></div><div class="vw-scroll vw-pad">${s}</div>`;
    this.dollStat={nodes:abs.size,threads:nthreads};
  },
  /* ---- Dải đan bện (bước 3): mỗi đối tượng là một sợi chạy theo thời gian, các sợi chập lại ở sự kiện chung; thanh trượt "Tại ngày" ---- */
  renderBraid(){
    if(!Data.entities.length)return this.empty('Chưa có đối tượng.');
    const roots=this.orbitRoots(),d=this.day(),g=this.orbitGraph(roots,1,d);
    const order=[...g.nodes.values()].sort((a,b)=>a.ring-b.ring||(a.e.name||'').localeCompare(b.e.name||'','vi')||a.e.id.localeCompare(b.e.id));
    const strands=[];for(const n of order){const ev=this.dated(Entity.notesOf(n.e.id));if(ev.length)strands.push({e:n.e,ring:n.ring,ev});}
    const shown=strands.slice(0,14),ids=new Set(shown.map(x=>x.e.id));
    const bag=new Map();for(const st of shown)for(const x of st.ev){if(!bag.has(x.n.id))bag.set(x.n.id,{n:x.n,d:x.d,who:[]});bag.get(x.n.id).who.push(st.e.id);}
    const events=[...bag.values()].sort((a,b)=>a.d-b.d||a.n.title.localeCompare(b.n.title,'vi'));
    if(!events.length)return this.empty('Các đối tượng đang chọn chưa có sự kiện có ngày. Gắn sự kiện ở tab Quan hệ hoặc trong khung soạn thảo.');
    const vw=Math.max(900,this.el('vwBody').clientWidth-30),L=150,R=50,top=52,row=46,d0=events[0].d,d1=events[events.length-1].d,span=Math.max(1,d1-d0);
    const days=[...new Set(events.map(x=>x.d))],gap=Math.min(...days.slice(1).map((v,i)=>v-days[i]),9999),px=Math.max((vw-L-R)/span,Math.min(40,18/Math.max(1,gap))),W=L+R+span*px,H=top+shown.length*row+40;
    const X=v=>L+(v-d0)*px,lane=new Map(shown.map((x,i)=>[x.e.id,top+i*row+row/2])),col=new Map(shown.map(x=>[x.e.id,this.typeColor(x.e)]));
    /* điểm đi qua của từng sợi: tại sự kiện chung → tụ về trung bình các làn, lệch nhẹ để các sợi không chồng khít */
    const pts=new Map(shown.map(x=>[x.e.id,[]]));
    for(const ev of events){const ys=ev.who.map(id=>lane.get(id)),m=ys.reduce((a,b)=>a+b,0)/ys.length,k=ev.who.length;ev.who.slice().sort((a,b)=>lane.get(a)-lane.get(b)).forEach((id,i)=>{const y=k>1?m+(i-(k-1)/2)*5:lane.get(id);pts.get(id).push({x:X(ev.d),y,ev});});ev.cy=m;}
    let s=`<svg class="vw-svg vw-braid" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
    const step=Math.max(1,Math.ceil(span/Math.max(1,(W-L-R)/110)));
    s+=`<line x1="${L}" y1="${H-26}" x2="${W-R}" y2="${H-26}" class="vw-grid"/>`;
    for(let v=d0;v<=d1;v+=step)s+=`<text x="${X(v)}" y="${H-10}" class="vw-ax" text-anchor="middle">${this.dateLabel(v)}</text>`;
    shown.forEach((st,i)=>{const y=lane.get(st.e.id);s+=`<line x1="${L}" y1="${y}" x2="${W-R}" y2="${y}" class="vw-lane"/><text x="${L-12}" y="${y+4}" text-anchor="end" class="vw-lbl" data-orbit="${U.esc(st.e.id)}">${U.esc(this.clip(st.e.shortName||st.e.name,130))}</text>`;});
    for(const st of shown){const P=pts.get(st.e.id);let dd=`M${P[0].x-10} ${P[0].y} L${P[0].x} ${P[0].y} `,px0=P[0].x,py=P[0].y;
      for(const q of P.slice(1)){const mx=(px0+q.x)/2;dd+=`C${mx} ${py} ${mx} ${q.y} ${q.x} ${q.y} `;px0=q.x;py=q.y;}
      dd+=`L${px0+10} ${py}`;
      s+=`<path d="${dd}" class="vw-strand" style="stroke:${col.get(st.e.id)}"/>`;}
    for(const ev of events){const k=ev.who.length,x=X(ev.d),ys=ev.who.map(id=>lane.get(id)),m=ev.cy,col0=this.stageColor(ev.n),tip=`${this.dateLabel(ev.d)} · ${ev.n.title}\n${ev.who.map(id=>Entity.get(id).shortName||Entity.get(id).name).join(', ')}`;
      s+=`<g class="vw-bev" data-d="${ev.d}" data-goto="${U.esc(ev.n.id)}" data-tip="${U.esc(tip)}">${k>1?`<rect x="${x-6}" y="${m-(k-1)*2.5-8}" width="12" height="${(k-1)*5+16}" rx="6" class="vw-hub"/>`:''}${ev.who.map((id,i)=>`<circle cx="${x}" cy="${k>1?m+(i-(k-1)/2)*5:lane.get(id)}" r="${k>1?3.2:5}" style="stroke:${col0}"/>`).join('')}</g>`;}
    const nowD=Math.min(d1,Math.max(d0,TimeCore.toDn(d)??d0));
    s+=`<line id="vwNow" x1="${X(nowD)}" y1="${top-14}" x2="${X(nowD)}" y2="${H-26}" class="vw-now"/>`;
    s+='</svg>';
    const opts=Entity.ordered().map(({e,depth:dp})=>`<option value="${U.esc(e.id)}">${'· '.repeat(dp)}${U.esc(e.name)}</option>`).join('');
    const chips=roots.map(id=>`<span class="vw-chip">${U.esc(Entity.get(id).shortName||Entity.get(id).name)}${roots.length>1?` <a href="#" data-orbitdel="${U.esc(id)}" title="Bỏ gốc này">×</a>`:''}</span>`).join('');
    this.el('vwBody').innerHTML=`<div class="vw-bar">${this.mindSwitch()}<span>Gốc: ${chips}</span><label>Thêm gốc <select id="vwOrbitAdd"><option value="">—</option>${opts}</select></label><label class="vw-slide">Tại ngày <input type="range" id="vwSlide" min="${d0}" max="${d1}" value="${nowD}"> <b id="vwSlideLbl">${this.dateLabel(nowD)}</b></label><span class="muted">${shown.length} sợi · ${events.length} sự kiện · chấm đặc = đã xảy ra, rỗng = sau ngày xem.</span></div><div class="vw-scroll vw-pad">${s}</div>`;
    const body=this.el('vwBody'),sl=body.querySelector('#vwSlide'),paint=v=>{const now=body.querySelector('#vwNow');if(now){now.setAttribute('x1',X(v));now.setAttribute('x2',X(v));}
      body.querySelector('#vwSlideLbl').textContent=this.dateLabel(v);body.querySelectorAll('.vw-bev').forEach(g=>g.classList.toggle('future',+g.dataset.d>v));};
    paint(nowD);
    sl.addEventListener('input',()=>paint(+sl.value));
    sl.addEventListener('change',()=>{this.asOf=TimeCore.fromDn(+sl.value);this.render();});
  },
  /* ---- Xuất hình đồ thị (SVG / PNG): sao chép SVG đang vẽ, nhúng kiểu đã tính để mở được ở nơi khác; nền trắng; không đọc/ghi dữ liệu ---- */
  graphSvgString(){
    const src=this.el('vwBody')?.querySelector('svg.vw-svg');if(!src)return null;
    const clone=src.cloneNode(true),a=[src,...src.querySelectorAll('*')],b=[clone,...clone.querySelectorAll('*')];
    const props=['fill','fill-opacity','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','stroke-opacity','opacity','font-size','font-weight','font-family','text-anchor','paint-order'];
    a.forEach((el,i)=>{const cs=getComputedStyle(el),t=b[i];let st='';for(const k of props){const v=cs.getPropertyValue(k);if(v)st+=`${k}:${v};`;}t.setAttribute('style',st);t.removeAttribute('class');t.removeAttribute('data-tip');t.removeAttribute('data-goto');t.removeAttribute('data-orbit');t.removeAttribute('data-d');});
    const vb=(src.getAttribute('viewBox')||`0 0 ${src.getAttribute('width')} ${src.getAttribute('height')}`).split(/\s+/).map(Number);
    clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width',vb[2]);clone.setAttribute('height',vb[3]);
    const bg=document.createElementNS('http://www.w3.org/2000/svg','rect');bg.setAttribute('x',vb[0]);bg.setAttribute('y',vb[1]);bg.setAttribute('width',vb[2]);bg.setAttribute('height',vb[3]);bg.setAttribute('fill','#ffffff');clone.insertBefore(bg,clone.firstChild);
    return {xml:'<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(clone),w:vb[2],h:vb[3]};
  },
  async graphBlob(fmt){
    const g=this.graphSvgString();if(!g)return null;
    if(fmt==='svg')return new Blob([g.xml],{type:'image/svg+xml'});
    const scale=Math.min(2,4096/Math.max(g.w,g.h)),url=URL.createObjectURL(new Blob([g.xml],{type:'image/svg+xml;charset=utf-8'}));
    try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(Error('Không dựng được ảnh từ SVG'));i.src=url;});
      const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(g.w*scale));cv.height=Math.max(1,Math.round(g.h*scale));const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(img,0,0,cv.width,cv.height);
      return await new Promise((res,rej)=>cv.toBlob(b=>b?res(b):rej(Error('Không tạo được PNG')),'image/png'));}finally{URL.revokeObjectURL(url);}
  },
  async exportGraph(fmt){
    try{const blob=await this.graphBlob(fmt);if(!blob){U.toast('Không có hình để xuất');return;}const d=new Date(),ymd=`${d.getFullYear()}${U.pad(d.getMonth()+1)}${U.pad(d.getDate())}`,mode={orbit:'quydao',doll:'longnhau',braid:'dandan',tree:'cay'}[this.mindMode]||'quydao';
      await U.downloadBlob(blob,`T17_dothi_${mode}_${ymd}.${fmt}`);}catch(e){U.toast('Lỗi xuất hình: '+String(e.message||e));}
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
