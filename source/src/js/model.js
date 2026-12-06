/* ========================= Model (schema 10, PR-03b) – mô hình hướng đối tượng =========================
   MỘT cơ sở dữ liệu, nhiều góc nhìn:
     • Đối tượng (Data.entities): thuộc một Loại (Data.entityTypes); ID duy nhất; thuộc tính tùy chỉnh theo loại
       (type.props), giá trị thường (e.props) hoặc THEO THỜI GIAN (e.timed[key] = [{value,from,to,noteId}]);
       có thể có khoảng tồn tại (e.from/e.to). Không bắt buộc có ngày.
     • Quan hệ giữa đối tượng (Data.entityEdges, kind = Data.entityRelTypes[].name), có thể có từ ngày/đến ngày.
       "trực thuộc" là quan hệ cấp trên – cấp dưới (cây tổ chức, đổi cấp trên theo thời gian được).
     • Sự kiện / văn bản (Data.notes) gắn với nhiều đối tượng qua note.entityLinks [{entityId,role}].
   Mọi thao tác ghi đi qua các hàm dưới đây → Data.save() → App.refresh(): Timeline, Bảng, Quan hệ, Subway, Mindmap,
   Tường thuật, hộp thoại Đối tượng và khung soạn thảo cùng đọc lại từ đúng một nguồn; không sao chép dữ liệu giữa các view.
*/
Object.assign(Entity,{
  fmt(iso){try{return iso?TimeCore.format(iso):'';}catch{return iso||'';}},
  commit(){Data.save();try{App.refresh();}catch(e){console.warn('App.refresh',e);}},
  colorOf(e){return e?.color||this.type(e?.typeId)?.color||'#888';},
  propsOf(typeId){return this.type(typeId)?.props||[];},
  propDef(typeId,key){return this.propsOf(typeId).find(p=>p.key===key)||null;},
  /* hiển thị giá trị: thuộc tính kiểu "entity" lưu ID → hiện tên */
  displayValue(def,v){if(!v)return'';if(def?.type==='entity')return this.get(v)?.name||'(đã xóa)';if(def?.type==='bool')return v==='1'||v==='true'?'Có':'Không';if(def?.type==='date')return TimeCore?.legacyDateTag?.({kind:'POINT',start:v,precision:'day'})||v;return v;},
  setProp(id,key,value){const e=this.get(id);if(!e)return false;const v=String(value??'').trim().slice(0,2000);if(v)e.props[key]=v;else delete e.props[key];this.commit();return true;},
  addTimed(id,key,x){const e=this.get(id);if(!e)return null;const item={id:U.uuid(),value:String(x?.value??'').trim().slice(0,2000),from:this.isoOrNull(x?.from),to:this.isoOrNull(x?.to),noteId:String(x?.noteId??'')};if(!item.value)return null;
    if(x?.closePrev!==false&&item.from){for(const o of e.timed[key]||[])if(!o.to&&(!o.from||o.from<item.from))o.to=TimeCore.addDays(item.from,-1)||item.from;}
    (e.timed[key]=e.timed[key]||[]).push(item);e.timed[key].sort((a,b)=>String(a.from||'').localeCompare(String(b.from||'')));this.commit();return item;},
  updateTimed(id,key,itemId,patch){const e=this.get(id),it=e?.timed?.[key]?.find(x=>x.id===itemId);if(!it)return false;if('value' in patch)it.value=String(patch.value??'').trim().slice(0,2000);if('from' in patch)it.from=this.isoOrNull(patch.from);if('to' in patch)it.to=this.isoOrNull(patch.to);if('noteId' in patch)it.noteId=String(patch.noteId||'');if(!it.value)e.timed[key]=e.timed[key].filter(x=>x!==it);if(!e.timed[key]?.length)delete e.timed[key];this.commit();return true;},
  removeTimed(id,key,itemId){const e=this.get(id);if(!e?.timed?.[key])return false;e.timed[key]=e.timed[key].filter(x=>x.id!==itemId);if(!e.timed[key].length)delete e.timed[key];this.commit();return true;},
  /* ---------- quan hệ ---------- */
  relLabel(kind,dir){const t=this.relTypes().find(x=>x.name===kind);return dir==='in'?(t?.inverse||kind):kind;},
  relationsOf(id){const out=[];for(const g of Data.entityEdges){if(g.parentId===id&&g.kind!==this.KIND_CHILD)out.push({edge:g,dir:'out',other:this.get(g.childId)});else if(g.childId===id&&g.kind!==this.KIND_CHILD)out.push({edge:g,dir:'in',other:this.get(g.parentId)});else if(g.kind===this.KIND_CHILD&&g.childId===id)out.push({edge:g,dir:'up',other:this.get(g.parentId)});else if(g.kind===this.KIND_CHILD&&g.parentId===id)out.push({edge:g,dir:'down',other:this.get(g.childId)});}return out.filter(x=>x.other);},
  /* thêm quan hệ: fromId --kind--> toId. Với "trực thuộc": fromId = cấp dưới, toId = cấp trên (đọc tự nhiên "A trực thuộc B"). */
  addRelation(fromId,kind,toId,from,to,note){
    if(!this.get(fromId)||!this.get(toId)||fromId===toId)return{error:'Chọn hai đối tượng khác nhau.'};
    kind=String(kind||'').trim();if(!kind)return{error:'Chọn kiểu quan hệ.'};
    const f=this.isoOrNull(from),t=this.isoOrNull(to);if(f&&t&&f>t)return{error:'Từ ngày phải trước đến ngày.'};
    if(kind===this.KIND_CHILD){
      const a=this.get(fromId),b=this.get(toId);
      if(!this.allowedParent(a.typeId,b.typeId))return{error:`Loại “${this.type(a.typeId)?.name}” không được trực thuộc loại “${this.type(b.typeId)?.name}”.`};
      if(this.wouldCycle(fromId,toId))return{error:'Quan hệ này tạo vòng lặp cấp trên – cấp dưới.'};
      const g=this.sanitizeEdge({parentId:toId,childId:fromId,kind,from:f,to:t,note});Data.entityEdges.push(g);this.commit();return{edge:g};
    }
    if(!this.relTypes().some(x=>x.name===kind))Data.entityRelTypes.push({name:kind,inverse:kind,color:'#6489a7'});
    const g=this.sanitizeEdge({parentId:fromId,childId:toId,kind,from:f,to:t,note});Data.entityEdges.push(g);this.commit();return{edge:g};
  },
  removeRelation(edgeId){const n=Data.entityEdges.length;Data.entityEdges=Data.entityEdges.filter(g=>g.id!==edgeId);if(Data.entityEdges.length!==n){this.commit();return true;}return false;},
  /* ---------- sự kiện ↔ đối tượng ---------- */
  isLinked(noteId,entityId){return !!Data.notes.find(n=>n.id===noteId)?.entityLinks?.some(l=>l.entityId===entityId);},
  linkNote(noteId,entityId,role=''){const n=Data.notes.find(x=>x.id===noteId);if(!n||!this.get(entityId))return false;n.entityLinks=this.sanitizeLinks([...(n.entityLinks||[]),{entityId,role}]);this.commit();return true;},
  unlinkNote(noteId,entityId){const n=Data.notes.find(x=>x.id===noteId);if(!n?.entityLinks)return false;n.entityLinks=n.entityLinks.filter(l=>l.entityId!==entityId);if(!n.entityLinks.length)delete n.entityLinks;this.commit();return true;},
  toggleLink(noteId,entityId,role=''){return this.isLinked(noteId,entityId)?this.unlinkNote(noteId,entityId):this.linkNote(noteId,entityId,role);},
  /* ---------- giao diện: thuộc tính trong form đối tượng ---------- */
  propInput(def,val,attrs){
    const a=attrs,v=U.esc(val||'');
    if(def.type==='longtext')return `<textarea ${a} rows="2">${v}</textarea>`;
    if(def.type==='select')return `<select ${a}><option value=""></option>${def.options.map(o=>`<option${o===val?' selected':''}>${U.esc(o)}</option>`).join('')}</select>`;
    if(def.type==='entity'){const list=Data.entities.filter(e=>!def.refType||e.typeId===def.refType).sort((x,y)=>x.name.localeCompare(y.name,'vi'));return `<select ${a}><option value=""></option>${list.map(e=>`<option value="${U.esc(e.id)}"${e.id===val?' selected':''}>${U.esc(this.label(e))}</option>`).join('')}</select>`;}
    if(def.type==='bool')return `<select ${a}><option value=""></option><option value="1"${val==='1'?' selected':''}>Có</option><option value="0"${val==='0'?' selected':''}>Không</option></select>`;
    if(def.type==='date')return `<input type="date" ${a} value="${v}">`;
    if(def.type==='number')return `<input type="text" inputmode="decimal" ${a} value="${v}">`;
    return `<input type="text" ${a} value="${v}">`;
  },
  renderFormProps(){
    const box=U.$('#enProps');if(!box)return;const typeId=U.$('#enType').value,e=this.editing?this.get(this.editing):null,defs=this.propsOf(typeId);
    box.dataset.for=(this.editing||'new')+'|'+typeId;
    const keep=this._draft||{};
    const plain=defs.filter(d=>!d.timed),timed=defs.filter(d=>d.timed);
    let h=`<div class="en-pgrid">${plain.map(d=>`<label>${U.esc(d.label)}${this.propInput(d,keep[d.key]??e?.props?.[d.key]??'',`data-prop="${d.key}"`)}</label>`).join('')}
      <label>Màu riêng<span class="en-colrow"><input type="color" data-life="color" value="${U.esc(e?.color||this.type(typeId)?.color||'#6489a7')}"><label class="st-check"><input type="checkbox" data-life="usecolor"${e?.color?' checked':''}> dùng</label></span></label>
      <label>Tồn tại từ<input type="date" data-life="from" value="${U.esc(e?.from||'')}"></label><label>đến<input type="date" data-life="to" value="${U.esc(e?.to||'')}"></label></div>`;
    if(timed.length){
      h+=`<div class="en-timed"><b>Thuộc tính theo thời gian</b> <span class="muted">(mỗi giá trị có từ ngày – đến ngày; để trống “đến” = đến nay)</span>`;
      for(const d of timed){
        const list=e?.timed?.[d.key]||[];
        h+=`<div class="en-tline" data-tkey="${d.key}"><span class="en-tlabel">${U.esc(d.label)}</span><div class="en-tlist">${list.map(x=>`<span class="en-tv" data-item="${x.id}">${U.esc(this.displayValue(d,x.value))} <em>${x.from?U.esc(this.fmt(x.from)):'…'} → ${x.to?U.esc(this.fmt(x.to)):'nay'}</em><button class="btn small" data-tdel="${x.id}" title="Xóa giá trị này">×</button></span>`).join('')||'<span class="muted">chưa có</span>'}</div>`+
          (e?`<span class="en-tadd">${this.propInput(d,'',`data-tval="${d.key}"`)}<input type="date" data-tfrom="${d.key}" title="Từ ngày"><input type="date" data-tto="${d.key}" title="Đến ngày (trống = đến nay)"><button class="btn small" data-tadd="${d.key}">＋ Thêm</button></span>`:'<span class="muted">Lưu đối tượng trước rồi thêm giá trị theo thời gian.</span>')+`</div>`;
      }
      h+='</div>';
    }
    box.innerHTML=h;
  },
  readFormProps(){
    const box=U.$('#enProps');if(!box||!box.dataset.for)return{};
    const props={...(this.editing?this.get(this.editing)?.props:{})};
    for(const el of box.querySelectorAll('[data-prop]')){const v=String(el.value||'').trim();if(v)props[el.dataset.prop]=v;else delete props[el.dataset.prop];}
    const from=box.querySelector('[data-life=from]')?.value||null,to=box.querySelector('[data-life=to]')?.value||null;
    const color=box.querySelector('[data-life=usecolor]')?.checked?box.querySelector('[data-life=color]').value:'';
    return{props,from,to,color};
  },
  renderRels(){
    const box=U.$('#enRels');if(!box)return;const e=this.editing?this.get(this.editing):null;
    if(!e){box.innerHTML='';return;}
    const rels=this.relationsOf(e.id),kinds=this.relTypes();
    const lab=r=>r.dir==='up'?'trực thuộc':r.dir==='down'?'có đơn vị trực thuộc':this.relLabel(r.edge.kind,r.dir);
    const others=Data.entities.filter(x=>x.id!==e.id).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
    box.innerHTML=`<b>Quan hệ với đối tượng khác (${rels.length})</b>
      <div class="en-rlist">${rels.map(r=>`<div class="en-rel"><i class="en-dot" style="background:${U.esc(this.type(r.other.typeId)?.color||'#888')}"></i><span class="muted">${U.esc(e.name)}</span> <em>${U.esc(lab(r))}</em> <b>${U.esc(r.other.name)}</b> <span class="muted">${r.edge.from||r.edge.to?`${this.fmt(r.edge.from)||'…'} → ${this.fmt(r.edge.to)||'nay'}`:''}${r.edge.note?' · '+U.esc(r.edge.note):''}</span><button class="btn small" data-rdel="${r.edge.id}" title="Xóa quan hệ">×</button></div>`).join('')||'<span class="muted">chưa có</span>'}</div>
      <div class="en-radd"><span class="muted">${U.esc(e.name)}</span><input id="enRelKind" list="enRelKinds" placeholder="kiểu quan hệ (chọn hoặc gõ mới)" value="${U.esc(kinds[1]?.name||'')}"><datalist id="enRelKinds">${kinds.map(k=>`<option value="${U.esc(k.name)}">`).join('')}</datalist><select id="enRelTo"><option value="">— đối tượng —</option>${others.map(x=>`<option value="${U.esc(x.id)}">${U.esc(this.label(x))}</option>`).join('')}</select><input type="date" id="enRelFrom" title="Từ ngày"><input type="date" id="enRelTo2" title="Đến ngày"><button class="btn small" id="enRelAdd">＋ Thêm quan hệ</button></div>`;
  },
  initModelUI(){
    const ov=U.$('#entityOverlay');if(!ov||this._modelUI)return;this._modelUI=true;
    U.$('#enType').addEventListener('change',()=>{this._draft=this.collectDraft();this.renderFormProps();});
    U.$('#enProps').addEventListener('click',e=>{
      const id=this.editing;if(!id)return;
      const del=e.target.closest('[data-tdel]');if(del){const key=del.closest('[data-tkey]').dataset.tkey;this.removeTimed(id,key,del.dataset.tdel);this.renderFormProps();this.render();return;}
      const add=e.target.closest('[data-tadd]');if(add){const key=add.dataset.tadd,box=U.$('#enProps');const r=this.addTimed(id,key,{value:box.querySelector(`[data-tval="${key}"]`).value,from:box.querySelector(`[data-tfrom="${key}"]`).value,to:box.querySelector(`[data-tto="${key}"]`).value});if(!r){alert('Nhập giá trị trước khi thêm.');return;}this.renderFormProps();}
    });
    U.$('#enRels').addEventListener('click',e=>{
      const id=this.editing;if(!id)return;
      const del=e.target.closest('[data-rdel]');if(del){if(confirm('Xóa quan hệ này?')){this.removeRelation(del.dataset.rdel);this.renderRels();this.fillParents(this.parentId(id)||'');}return;}
      if(e.target.id==='enRelAdd'){const kind=U.$('#enRelKind').value.trim();if(kind&&!this.relTypes().some(x=>x.name===kind)){const inv=prompt(`Kiểu quan hệ mới “${kind}”. Tên chiều ngược (vd “là con của” cho “là cha/mẹ của”); để trống nếu đối xứng (vd “vợ/chồng của”):`,'');if(inv===null)return;Data.entityRelTypes.push({name:kind.slice(0,40),inverse:(inv.trim()||kind).slice(0,40),color:'#6489a7'});}const r=this.addRelation(id,kind,U.$('#enRelTo').value,U.$('#enRelFrom').value,U.$('#enRelTo2').value);if(r.error){alert(r.error);return;}this.renderRels();this.fillParents(this.parentId(id)||'');}
    });
    U.$('#etProps').addEventListener('click',e=>{
      if(e.target.id==='etPropAdd'){const rows=this.readTypeProps()||[];rows.push({label:'',type:'text',timed:false});this.renderTypeProps(rows);}
      const d=e.target.closest('[data-pdel]');if(d){const rows=this.readTypeProps()||[];rows.splice(+d.dataset.pdel,1);this.renderTypeProps(rows);}
    });
    U.$('#etProps').addEventListener('change',e=>{if(e.target.dataset.pf==='type'){const rows=this.readTypeProps();this.renderTypeProps(rows);}});
  },
  collectDraft(){const out={};for(const el of U.$('#enProps')?.querySelectorAll('[data-prop]')||[])if(el.value)out[el.dataset.prop]=el.value;return out;},
  /* ---------- giao diện: thuộc tính của loại ---------- */
  renderTypeProps(rows){
    const box=U.$('#etProps');if(!box)return;const types=Data.entityTypes;
    rows=rows||(this.editingType?this.type(this.editingType)?.props:[])||[];
    box.dataset.for=this.editingType||'new';
    const tsel=(v)=>`<select data-pf="type">${[['text','Chữ'],['longtext','Đoạn văn'],['number','Số'],['date','Ngày'],['select','Danh sách chọn'],['entity','Đối tượng khác'],['url','Liên kết'],['bool','Có / Không']].map(([k,l])=>`<option value="${k}"${k===v?' selected':''}>${l}</option>`).join('')}</select>`;
    box.innerHTML=`<b>Thuộc tính của loại</b> <span class="muted">(mỗi đối tượng thuộc loại này sẽ có các ô này; “theo thời gian” = lưu nhiều giá trị kèm từ ngày – đến ngày, ví dụ địa chỉ, giám đốc)</span>
      <table class="en-ptable"><thead><tr><th>Tên thuộc tính</th><th>Kiểu</th><th>Theo thời gian</th><th>Lựa chọn / loại tham chiếu</th><th></th></tr></thead><tbody>${rows.map((p,i)=>`<tr data-pi="${i}" data-key="${U.esc(p.key||'')}"><td><input data-pf="label" value="${U.esc(p.label||'')}" placeholder="Ví dụ: Địa chỉ"></td><td>${tsel(p.type||'text')}</td><td><input type="checkbox" data-pf="timed"${p.timed?' checked':''}></td><td>${p.type==='select'?`<input data-pf="options" value="${U.esc((p.options||[]).join(' | '))}" placeholder="A | B | C">`:p.type==='entity'?`<select data-pf="refType"><option value="">Mọi loại</option>${types.map(t=>`<option value="${t.id}"${t.id===p.refType?' selected':''}>${U.esc(t.name)}</option>`).join('')}</select>`:'<span class="muted">—</span>'}</td><td><button class="btn small" data-pdel="${i}">×</button></td></tr>`).join('')}</tbody></table>
      <button class="btn small" id="etPropAdd">＋ Thêm thuộc tính</button>`;
  },
  readTypeProps(){
    const box=U.$('#etProps');if(!box||!box.dataset.for)return null;
    return [...box.querySelectorAll('tr[data-pi]')].map(tr=>({key:tr.dataset.key||undefined,label:tr.querySelector('[data-pf=label]').value,type:tr.querySelector('[data-pf=type]').value,timed:tr.querySelector('[data-pf=timed]').checked,options:tr.querySelector('[data-pf=options]')?.value||'',refType:tr.querySelector('[data-pf=refType]')?.value||''}));
  }
});
/* nối vào hộp thoại Đối tượng (form đọc/ghi thêm thuộc tính; giữ nguyên hành vi cũ) */
{const rf=Entity.readForm.bind(Entity);Entity.readForm=function(){const v=rf(),p=this.readFormProps();return{...v,...p};};}
{const ff=Entity.fillForm.bind(Entity);Entity.fillForm=function(e){this._draft=null;ff(e);this.renderFormProps();this.renderRels();};}
{const rs=Entity.resetForm.bind(Entity);Entity.resetForm=function(){this._draft=null;rs();this.renderFormProps();this.renderRels();};}
{const ft=Entity.fillTypeForm.bind(Entity);Entity.fillTypeForm=function(t){ft(t);this.renderTypeProps();};}
{const rt=Entity.resetTypeForm.bind(Entity);Entity.resetTypeForm=function(){rt();this.renderTypeProps([]);};}
{const st=Entity.submitType.bind(Entity);Entity.submitType=function(){const rows=this.readTypeProps(),was=this.editingType;const sv=this.saveType;if(rows){this.saveType=function(v,id){return sv.call(this,{...v,props:rows.filter(r=>String(r.label).trim())},id);};}try{return st();}finally{this.saveType=sv;}};}
{const ini=Entity.init.bind(Entity);Entity.init=function(){ini();try{this.initModelUI();this.renderFormProps();this.renderTypeProps([]);}catch(e){console.error('Model UI',e);}};}
{const op=Entity.open.bind(Entity);Entity.open=function(){op();this.renderFormProps();this.renderRels();};}
/* tìm kiếm: tên đối tượng + giá trị thuộc tính hiện tại */
{const sx=Data.searchText.bind(Data);Data.searchText=function(n){let s=sx(n);for(const l of n.entityLinks||[]){const e=Entity.get(l.entityId);if(e)s+=' '+[e.shortName,e.code,...Object.values(e.props||{})].join(' ').toLowerCase();}return s;};}
