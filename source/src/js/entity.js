/* ========================= Entity (schema 9, PR-03a) =========================
   Đối tượng kiểu Aeon Timeline: tổ chức nhiều cấp (Tập đoàn/Tổng công ty → Chi nhánh → Phòng/Ban → Team),
   nhà thầu, đơn vị phối hợp, cá nhân. Tên đơn vị do người dùng nhập; app chỉ cung cấp các loại/cấp (sửa được).
   Dữ liệu (thêm vào schema 9, không đổi dữ liệu cũ):
     Data.entityTypes [{id,name,level,color,parentTypes[]}]   level 1..9 = cấp; 0 = không phân cấp
     Data.entities    [{id,typeId,name,shortName,code,tags[],note,created_at}]
     Data.entityEdges [{id,parentId,childId,kind,from,to}]     from/to = null: luôn đúng (PR-03b sẽ dùng ngày)
     Data.entityRoles [string]                                 vai trò khi gắn vào văn bản
     note.entityLinks [{entityId,role}]                        chỉ có khi note có gắn đối tượng
   Cấu trúc cây lưu bằng cạnh (edge) ngay từ đầu để PR-03b thêm từ ngày/đến ngày mà không phải đổi dữ liệu.
*/
const Entity={
  KIND_CHILD:'trực thuộc',
  fold(s){return String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();},
  defaultProps(kind){
    const P=(label,type,timed,refType)=>({label,type,timed:!!timed,refType:refType||''});
    if(kind==='org')return[P('Mã số thuế','text'),P('Địa chỉ','text',true),P('Người đứng đầu','entity',true,'et_person'),P('Điện thoại','text'),P('Email','text')];
    if(kind==='firm')return[P('Mã số thuế','text'),P('Địa chỉ','text',true),P('Người đại diện','entity',true,'et_person'),P('Điện thoại','text'),P('Lĩnh vực','text')];
    if(kind==='person')return[P('Chức vụ','text',true),P('Đơn vị công tác','entity',true),P('Điện thoại','text'),P('Email','text')];
    return[];
  },
  defaultTypes(){
    return [
      {id:'et_group',name:'Tập đoàn / Tổng công ty',level:1,color:'#2f6fb0',parentTypes:[],props:this.defaultProps('org')},
      {id:'et_branch',name:'Chi nhánh / Đơn vị trực thuộc',level:2,color:'#3a8f7b',parentTypes:['et_group'],props:this.defaultProps('org')},
      {id:'et_dept',name:'Phòng / Ban',level:3,color:'#b58a2a',parentTypes:['et_branch','et_group'],props:this.defaultProps('org')},
      {id:'et_team',name:'Team / Nhóm',level:4,color:'#8a5fb3',parentTypes:['et_dept'],props:this.defaultProps('org')},
      {id:'et_contractor',name:'Nhà thầu',level:0,color:'#c06a3a',parentTypes:['et_contractor','et_group'],props:this.defaultProps('firm')},
      {id:'et_partner',name:'Đơn vị phối hợp',level:0,color:'#5b8aa6',parentTypes:['et_partner','et_group'],props:this.defaultProps('firm')},
      {id:'et_person',name:'Cá nhân',level:0,color:'#7a7f86',parentTypes:[],props:this.defaultProps('person')}
    ];
  },
  defaultRoles(){return ['Bên mời thầu','Nhà thầu','Đơn vị phối hợp','Đơn vị soạn thảo','Người ký','Người phụ trách'];},
  /* ---------- làm sạch dữ liệu ---------- */
  sanitizeType(t){
    const name=String(t?.name??'').trim().slice(0,60);if(!name)return null;
    const lv=Math.round(Number(t?.level));
    return{id:String(t?.id||'et_'+U.uuid().slice(0,8)),name,level:Number.isFinite(lv)?U.clamp(lv,0,9):0,
      color:U.normalizeHex(t?.color,'#6489a7'),parentTypes:[...new Set((Array.isArray(t?.parentTypes)?t.parentTypes:[]).map(String))],props:this.sanitizeProps(t?.props)};
  },
  normalizeTypes(arr){
    const out=[],ids=new Set();
    for(const raw of Array.isArray(arr)?arr:[]){const t=this.sanitizeType(raw);if(!t||ids.has(t.id))continue;ids.add(t.id);out.push(t);}
    for(const t of out)t.parentTypes=t.parentTypes.filter(id=>ids.has(id));
    return out;
  },
  sanitizeEntity(e){
    const name=String(e?.name??'').trim().slice(0,200);if(!name)return null;
    return{id:String(e?.id||U.uuid()),typeId:String(e?.typeId??''),name,shortName:String(e?.shortName??'').trim().slice(0,60),
      code:String(e?.code??'').trim().slice(0,60),tags:U.splitTags(e?.tags),note:String(e?.note??'').slice(0,2000),
      created_at:e?.created_at?String(e.created_at):U.nowString(),
      color:/^#[0-9a-f]{6}$/i.test(e?.color||'')?e.color.toLowerCase():'',props:this.sanitizeValues(e?.props),timed:this.sanitizeTimed(e?.timed),from:this.isoOrNull(e?.from),to:this.isoOrNull(e?.to)};
  },
  /* ---------- schema 10: thuộc tính tùy chỉnh theo loại, giá trị theo thời gian ---------- */
  PROP_TYPES:['text','longtext','number','date','select','entity','url','bool'],
  isoOrNull(v){const s=String(v??'').trim();if(!s)return null;if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;const m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m)return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;if(/^\d{4}$/.test(s))return s+'-01-01';return null;},
  sanitizeProps(arr){
    const out=[],keys=new Set();
    for(const p of Array.isArray(arr)?arr:[]){
      const label=String(p?.label??'').trim().slice(0,60);if(!label)continue;
      let key=String(p?.key||'').toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,40);if(!/^p_/.test(key))key='p_'+(this.fold(label).replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,36)||'prop');
      while(keys.has(key))key+='_';keys.add(key);
      const type=this.PROP_TYPES.includes(p?.type)?p.type:'text';
      out.push({key,label,type,timed:p?.timed===true,options:type==='select'?[...new Set((Array.isArray(p?.options)?p.options:String(p?.options??'').split(/[|\n,]/)).map(x=>String(x).trim()).filter(Boolean))].slice(0,100):[],refType:type==='entity'?String(p?.refType||''):''});
    }
    return out.slice(0,40);
  },
  sanitizeValues(o){const out={};if(o&&typeof o==='object')for(const[k,v]of Object.entries(o)){if(!/^p_[a-z0-9_]{1,40}$/.test(k))continue;const s=String(v??'').trim().slice(0,2000);if(s)out[k]=s;}return out;},
  sanitizeTimed(o){
    const out={};if(!o||typeof o!=='object')return out;
    for(const[k,arr]of Object.entries(o)){if(!/^p_[a-z0-9_]{1,40}$/.test(k)||!Array.isArray(arr))continue;
      const list=arr.map(x=>({id:String(x?.id||U.uuid()),value:String(x?.value??'').trim().slice(0,2000),from:this.isoOrNull(x?.from),to:this.isoOrNull(x?.to),noteId:String(x?.noteId??'')})).filter(x=>x.value);
      list.sort((a,b)=>String(a.from||'').localeCompare(String(b.from||'')));if(list.length)out[k]=list.slice(0,200);}
    return out;
  },
  covers(x,d){return(!x.from||x.from<=d)&&(!x.to||x.to>=d);},
  today(){const t=new Date();return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;},
  /* Giá trị thuộc tính tại ngày d (mặc định hôm nay). Thuộc tính theo thời gian: lấy mục bao phủ d có ngày bắt đầu muộn nhất. */
  valueAt(e,key,d){
    if(!e)return'';const list=e.timed?.[key];
    if(list?.length){d=d||this.today();let best=null;for(const x of list)if(this.covers(x,d)&&(!best||String(x.from||'')>=String(best.from||'')))best=x;return best?best.value:'';}
    return e.props?.[key]??'';
  },
  relTypes(){return Data.entityRelTypes?.length?Data.entityRelTypes:this.defaultRelTypes();},
  defaultRelTypes(){return[{name:this.KIND_CHILD,inverse:'có đơn vị trực thuộc',color:'#6f88a0'},{name:'là nhà thầu của',inverse:'có nhà thầu',color:'#c06a3a'},{name:'phối hợp với',inverse:'phối hợp với',color:'#5b8aa6'},{name:'hợp tác với',inverse:'hợp tác với',color:'#4f8e6f'},{name:'sáp nhập vào',inverse:'tiếp nhận',color:'#9a75a8'},{name:'đổi tên thành',inverse:'tên cũ là',color:'#8d7b68'},{name:'thuộc dự án',inverse:'gồm',color:'#b28a55'}];},
  sanitizeRelTypes(arr){const out=[];for(const t of Array.isArray(arr)?arr:[]){const name=String(t?.name??'').trim().slice(0,40);if(!name||out.some(x=>this.fold(x.name)===this.fold(name)))continue;out.push({name,inverse:String(t?.inverse??name).trim().slice(0,40)||name,color:U.normalizeHex(t?.color,'#6489a7')});}if(!out.some(x=>x.name===this.KIND_CHILD))out.unshift(this.defaultRelTypes()[0]);return out;},
  sanitizeEdge(e){
    const p=String(e?.parentId??''),c=String(e?.childId??'');if(!p||!c||p===c)return null;
    return{id:String(e?.id||U.uuid()),parentId:p,childId:c,kind:String(e?.kind||this.KIND_CHILD).trim().slice(0,40)||this.KIND_CHILD,from:this.isoOrNull(e?.from),to:this.isoOrNull(e?.to),note:String(e?.note??'').trim().slice(0,300)};
  },
  sanitizeLinks(arr){
    const out=[],seen=new Set();
    for(const x of Array.isArray(arr)?arr:[]){const id=String(x?.entityId??'').trim();if(!id)continue;const role=String(x?.role??'').trim().slice(0,60),k=id+'|'+role;if(seen.has(k))continue;seen.add(k);out.push({entityId:id,role});}
    return out;
  },
  /* Gán trạng thái đối tượng từ một object JSON (đọc từ kho/nhập). Thiếu → mặc định, KHÔNG xóa gì của note. */
  setState(o){
    const types=this.normalizeTypes(o?.entityTypes);
    Data.entityTypes=types.length?types:this.normalizeTypes(this.defaultTypes());
    /* dữ liệu trước schema 10: loại mặc định chưa có thuộc tính → gắn bộ thuộc tính mặc định (không đổi giá trị nào) */
    if(!(Number(o?.schemaVersion)>=10)){const defs=this.normalizeTypes(this.defaultTypes());for(const t of Data.entityTypes)if(!t.props.length){const d=defs.find(x=>x.id===t.id);if(d)t.props=d.props;}}
    const typeIds=new Set(Data.entityTypes.map(t=>t.id)),ids=new Set();
    Data.entities=(Array.isArray(o?.entities)?o.entities:[]).map(x=>this.sanitizeEntity(x)).filter(e=>{if(!e||ids.has(e.id))return false;ids.add(e.id);return true;});
    for(const e of Data.entities)if(!typeIds.has(e.typeId))e.typeId=Data.entityTypes.find(t=>t.level===0)?.id||Data.entityTypes[0].id;
    Data.entityEdges=(Array.isArray(o?.entityEdges)?o.entityEdges:[]).map(x=>this.sanitizeEdge(x)).filter(e=>e&&ids.has(e.parentId)&&ids.has(e.childId));
    this.dropCycles();
    const roles=(Array.isArray(o?.entityRoles)?o.entityRoles:[]).map(s=>String(s).trim().slice(0,60)).filter(Boolean);
    Data.entityRoles=roles.length?[...new Set(roles)]:this.defaultRoles();
    if(typeof Stage!=='undefined')Data.stageCatalog=Stage.normalizeCatalog(o?.stageCatalog);
    Data.narrative=Narrative.sanitize(o?.narrative);
    Data.entityRelTypes=Array.isArray(o?.entityRelTypes)&&o.entityRelTypes.length?this.sanitizeRelTypes(o.entityRelTypes):this.defaultRelTypes();
    for(const g of Data.entityEdges)if(!Data.entityRelTypes.some(t=>t.name===g.kind))Data.entityRelTypes.push({name:g.kind,inverse:g.kind,color:'#6489a7'});
  },
  pack(){return{entityTypes:Data.entityTypes,entities:Data.entities,entityEdges:Data.entityEdges,entityRoles:Data.entityRoles,entityRelTypes:Data.entityRelTypes,stageCatalog:Data.stageCatalog,narrative:Data.narrative};},
  /* File JSON nhập có dữ liệu đối tượng? Trả về gói đã làm sạch, hoặc null. */
  unpack(obj){
    if(!obj||typeof obj!=='object'||Array.isArray(obj))return null;
    if(!(Array.isArray(obj.entities)||Array.isArray(obj.entityTypes)||obj.stageCatalog||obj.narrative))return null;
    const keep={t:Data.entityTypes,e:Data.entities,g:Data.entityEdges,r:Data.entityRoles,s:Data.stageCatalog,k:Data.entityRelTypes,n:Data.narrative};
    this.setState(obj);const pack={...this.pack(),hasCatalog:!!obj.stageCatalog};
    Data.entityTypes=keep.t;Data.entities=keep.e;Data.entityEdges=keep.g;Data.entityRoles=keep.r;Data.stageCatalog=keep.s;Data.entityRelTypes=keep.k;Data.narrative=keep.n;if(!obj.narrative)pack.narrative=keep.n;if(!pack.hasCatalog)pack.stageCatalog=keep.s;return pack;
  },
  staged:null,stage(p){this.staged=p||null;},
  /* Gộp gói nhập vào dữ liệu hiện tại theo id (chế độ merge). */
  mergePack(p){
    const tm=new Map(Data.entityTypes.map(t=>[t.id,t]));for(const t of p.entityTypes||[])tm.set(t.id,t);
    const em=new Map(Data.entities.map(e=>[e.id,e]));for(const e of p.entities||[])em.set(e.id,e);
    const gm=new Map(Data.entityEdges.map(e=>[e.id,e]));for(const e of p.entityEdges||[])gm.set(e.id,e);
    const sc=p.hasCatalog?p.stageCatalog:Data.stageCatalog;
    this.setState({entityTypes:[...tm.values()],entities:[...em.values()],entityEdges:[...gm.values()],entityRoles:[...Data.entityRoles,...(p.entityRoles||[])],entityRelTypes:[...Data.entityRelTypes,...(p.entityRelTypes||[])],stageCatalog:sc,narrative:Narrative.merge(Data.narrative,p.narrative)});
  },
  /* ---------- truy vấn ---------- */
  type(id){return Data.entityTypes.find(t=>t.id===id)||null;},
  get(id){return Data.entities.find(e=>e.id===id)||null;},
  label(e){return e?(e.shortName?`${e.name} (${e.shortName})`:e.name):'(đã xóa)';},
  parentId(childId,d){d=d||this.today();let best=null;for(const g of Data.entityEdges)if(g.childId===childId&&g.kind===this.KIND_CHILD&&this.covers(g,d)&&(!best||String(g.from||'')>String(best.from||'')))best=g;return best?.parentId||null;},
  parentOf(childId){return this.get(this.parentId(childId));},
  childrenOf(id,d){return [...new Set(Data.entityEdges.filter(g=>g.parentId===id&&g.kind===this.KIND_CHILD).map(g=>g.childId))].filter(c=>this.parentId(c,d)===id).map(c=>this.get(c)).filter(Boolean);},
  ancestors(id){const out=[],seen=new Set([id]);let cur=this.parentId(id);while(cur&&!seen.has(cur)){seen.add(cur);out.push(cur);cur=this.parentId(cur);}return out;},
  descendants(id){const out=new Set(),st=[id];while(st.length){const x=st.pop();for(const c of this.childrenOf(x))if(!out.has(c.id)){out.add(c.id);st.push(c.id);}}return out;},
  depth(id){return this.ancestors(id).length;},
  path(id){return [...this.ancestors(id).reverse(),id].map(x=>this.get(x)?.name).filter(Boolean).join(' › ');},
  wouldCycle(childId,parentId){return !!parentId&&(parentId===childId||this.ancestors(parentId).includes(childId));},
  allowedParent(childTypeId,parentTypeId){return !!this.type(childTypeId)?.parentTypes.includes(parentTypeId);},
  /* Danh sách đối tượng có thể làm cấp trên của một đối tượng thuộc loại typeId (loại trừ chính nó và con cháu). */
  parentCandidates(typeId,selfId){
    const t=this.type(typeId);if(!t)return[];const bad=selfId?this.descendants(selfId):new Set();
    return Data.entities.filter(e=>e.id!==selfId&&!bad.has(e.id)&&t.parentTypes.includes(e.typeId));
  },
  dropCycles(){
    const seenChild=new Set();Data.entityEdges=Data.entityEdges.filter(g=>{if(g.kind!==this.KIND_CHILD||g.from||g.to)return true;if(seenChild.has(g.childId))return false;seenChild.add(g.childId);return true;});
    for(const g of [...Data.entityEdges]){if(g.kind!==this.KIND_CHILD)continue;if(this.ancestors(g.parentId).includes(g.childId))Data.entityEdges=Data.entityEdges.filter(x=>x!==g);}
  },
  usageOfType(id){return Data.entities.filter(e=>e.typeId===id).length;},
  noteCount(id){let n=0;for(const x of Data.notes)if(x.entityLinks?.some(l=>l.entityId===id))n++;return n;},
  notesOf(id){return Data.notes.filter(x=>x.entityLinks?.some(l=>l.entityId===id));},
  /* Thứ tự hiển thị: cây (cha trước con), cùng cấp xếp theo cấp loại rồi tên tiếng Việt. */
  ordered(filter=null){
    const cmp=(a,b)=>((this.type(a.typeId)?.level||99)-(this.type(b.typeId)?.level||99))||a.name.localeCompare(b.name,'vi');
    const kids=new Map(),roots=[];
    for(const e of Data.entities){const p=this.parentId(e.id);if(p&&this.get(p)){if(!kids.has(p))kids.set(p,[]);kids.get(p).push(e);}else roots.push(e);}
    const out=[],walk=(e,d)=>{out.push({e,depth:d});for(const c of (kids.get(e.id)||[]).sort(cmp))walk(c,d+1);};
    for(const r of roots.sort(cmp))walk(r,0);
    return filter?out.filter(x=>filter(x.e)):out;
  },
  /* ---------- thao tác ---------- */
  duplicate(typeId,name,exceptId){const k=this.fold(name);return Data.entities.find(e=>e.id!==exceptId&&e.typeId===typeId&&this.fold(e.name)===k)||null;},
  validateEntity(v,exceptId){
    if(!v.name.trim())return'Tên đối tượng là bắt buộc.';
    if(!this.type(v.typeId))return'Chọn loại đối tượng.';
    const d=this.duplicate(v.typeId,v.name,exceptId);if(d)return`Đã có đối tượng cùng loại và cùng tên: “${d.name}”.`;
    if(v.parentId){
      const p=this.get(v.parentId);if(!p)return'Đơn vị cấp trên không tồn tại.';
      if(!this.allowedParent(v.typeId,p.typeId))return`Loại “${this.type(v.typeId).name}” không được trực thuộc loại “${this.type(p.typeId)?.name}”. Sửa trong tab Loại & cấp.`;
      if(exceptId&&this.wouldCycle(exceptId,v.parentId))return'Không thể chọn cấp trên là chính nó hoặc đơn vị trực thuộc nó (tạo vòng lặp).';
    }
    return null;
  },
  setParent(childId,parentId){
    Data.entityEdges=Data.entityEdges.filter(g=>!(g.childId===childId&&g.kind===this.KIND_CHILD&&!g.from&&!g.to));
    if(parentId)Data.entityEdges.push(this.sanitizeEdge({parentId,childId,kind:this.KIND_CHILD}));
  },
  save(v,id=null){
    const err=this.validateEntity(v,id);if(err)return{error:err};
    let e=id?this.get(id):null;
    const base={id:e?.id||U.uuid(),typeId:v.typeId,name:v.name,shortName:v.shortName,code:v.code,tags:v.tags,note:v.note,created_at:e?.created_at,
      color:v.color!==undefined?v.color:e?.color,props:v.props??e?.props,timed:v.timed??e?.timed,from:v.from!==undefined?v.from:e?.from,to:v.to!==undefined?v.to:e?.to};
    const clean=this.sanitizeEntity(base);
    if(e)Object.assign(e,clean);else{e=clean;Data.entities.push(e);}
    this.setParent(e.id,v.parentId||null);Data.save();return{entity:e};
  },
  remove(id){
    const kids=this.childrenOf(id);if(kids.length)return{error:`Còn ${kids.length} đơn vị trực thuộc. Chuyển hoặc xóa chúng trước.`};
    Data.entities=Data.entities.filter(e=>e.id!==id);Data.entityEdges=Data.entityEdges.filter(g=>g.parentId!==id&&g.childId!==id);
    let n=0;for(const x of Data.notes)if(x.entityLinks?.some(l=>l.entityId===id)){x.entityLinks=x.entityLinks.filter(l=>l.entityId!==id);if(!x.entityLinks.length)delete x.entityLinks;n++;}
    Data.save();return{notes:n};
  },
  saveType(v,id=null){
    const name=String(v.name||'').trim();if(!name)return{error:'Tên loại là bắt buộc.'};
    if(Data.entityTypes.some(t=>t.id!==id&&this.fold(t.name)===this.fold(name)))return{error:'Đã có loại trùng tên.'};
    const old=id?this.type(id):null;
    const t=this.sanitizeType({id:old?.id,name,level:v.level,color:v.color,parentTypes:v.parentTypes,props:v.props??old?.props});
    t.parentTypes=t.parentTypes.filter(x=>x===t.id||Data.entityTypes.some(y=>y.id===x));
    if(old)Object.assign(old,t);else Data.entityTypes.push(t);
    Data.entityTypes.sort((a,b)=>((a.level||99)-(b.level||99))||a.name.localeCompare(b.name,'vi'));
    Data.save();return{type:old||t};
  },
  removeType(id){
    const n=this.usageOfType(id);if(n)return{error:`Đang có ${n} đối tượng thuộc loại này.`};
    if(Data.entityTypes.length<=1)return{error:'Phải còn ít nhất một loại.'};
    Data.entityTypes=Data.entityTypes.filter(t=>t.id!==id);for(const t of Data.entityTypes)t.parentTypes=t.parentTypes.filter(x=>x!==id);
    Data.save();return{};
  },
  saveRoles(text){
    const roles=[...new Set(String(text||'').split(/\r?\n/).map(s=>s.trim().slice(0,60)).filter(Boolean))];
    Data.entityRoles=roles.length?roles:this.defaultRoles();Data.save();return Data.entityRoles.length;
  },
  /* ---------- giao diện: quản lý ---------- */
  tab:'list',editing:null,editingType:null,
  els(){return this._e||(this._e={ov:U.$('#entityOverlay'),body:U.$('#entityBody'),summary:U.$('#entitySummary')});},
  init(){
    const ov=U.$('#entityOverlay');if(!ov)return;
    U.$('#btnEntities').onclick=()=>this.open();U.$('#entityClose').onclick=()=>this.close();
    ov.onclick=e=>{if(e.target===ov)this.close();};
    ov.querySelectorAll('[data-etab]').forEach(b=>b.onclick=()=>{this.tab=b.dataset.etab;this.render();});
    U.$('#enSave').onclick=()=>this.submit();U.$('#enCancel').onclick=()=>this.resetForm();
    U.$('#enType').onchange=()=>this.fillParents();
    U.$('#enFilterType').onchange=()=>this.renderList();U.$('#enSearch').oninput=()=>this.renderList();
    U.$('#entityListBody').addEventListener('click',e=>{
      const b=e.target.closest('[data-en]');if(!b)return;const id=b.dataset.id;
      if(b.dataset.en==='edit')this.fillForm(this.get(id));
      if(b.dataset.en==='del')this.confirmRemove(id);
      if(b.dataset.en==='notes'){const n=this.notesOf(id)[0];if(n){this.close();Timeline.focusNote(n.id,true);}}
    });
    U.$('#enLinked').addEventListener('click',e=>{const a=e.target.closest('a[data-note]');if(!a)return;e.preventDefault();this.close();Timeline.focusNote(a.dataset.note,true);});
    U.$('#etSave').onclick=()=>this.submitType();U.$('#etCancel').onclick=()=>this.resetTypeForm();
    U.$('#entityTypeBody').addEventListener('click',e=>{
      const b=e.target.closest('[data-et]');if(!b)return;const id=b.dataset.id;
      if(b.dataset.et==='edit')this.fillTypeForm(this.type(id));
      if(b.dataset.et==='del'&&confirm(`Xóa loại “${this.type(id)?.name}”?`)){const r=this.removeType(id);if(r.error)alert(r.error);else{this.resetTypeForm();this.afterChange();}}
    });
    U.$('#etRolesSave').onclick=()=>{const n=this.saveRoles(U.$('#etRoles').value);U.toast(`Đã lưu ${n} vai trò`);this.afterChange();};
    U.$('#entityTreeBody').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(!b)return;this.tab='list';this.render();this.fillForm(this.get(b.dataset.id));});
    this.initEditor();
  },
  open(){Timeline.hideQuickbar?.();U.$('#hoverTip')?.classList.remove('open');U.$('#entityOverlay').classList.add('open');this.render();},
  close(){U.$('#entityOverlay').classList.remove('open');},
  afterChange(){this.render();this.renderEditor();try{App.refresh();}catch{}},
  render(){
    const ov=U.$('#entityOverlay');
    ov.querySelectorAll('[data-etab]').forEach(b=>b.classList.toggle('active',b.dataset.etab===this.tab));
    for(const k of['list','tree','types'])U.$('#entityTab_'+k).classList.toggle('open',k===this.tab);
    const types=Data.entityTypes,tOpt=(sel,all)=>(all?`<option value="">${all}</option>`:'')+types.map(t=>`<option value="${U.esc(t.id)}"${t.id===sel?' selected':''}>${t.level?`C${t.level} · `:''}${U.esc(t.name)}</option>`).join('');
    const cur=U.$('#enType').value;U.$('#enType').innerHTML=tOpt(cur||types[0]?.id);
    const fv=U.$('#enFilterType').value;U.$('#enFilterType').innerHTML=tOpt(fv,'Mọi loại');
    this.fillParents(this.editing?this.parentId(this.editing):U.$('#enParent').value);
    U.$('#entitySummary').textContent=`${Data.entities.length} đối tượng · ${types.length} loại`;
    if(this.tab==='list')this.renderList();if(this.tab==='tree')this.renderTree();if(this.tab==='types')this.renderTypes();
  },
  fillParents(sel){
    const typeId=U.$('#enType').value,list=this.parentCandidates(typeId,this.editing),keep=sel!==undefined?sel:U.$('#enParent').value;
    const t=this.type(typeId),hint=t&&!t.parentTypes.length?'(loại này không có cấp trên)':'— không có —';
    U.$('#enParent').innerHTML=`<option value="">${hint}</option>`+list.map(e=>`<option value="${U.esc(e.id)}"${e.id===keep?' selected':''}>${U.esc(this.path(e.id))} · ${U.esc(this.type(e.typeId)?.name||'')}</option>`).join('');
    U.$('#enParent').disabled=!t||!t.parentTypes.length;
  },
  readForm(){return{typeId:U.$('#enType').value,name:U.$('#enName').value,shortName:U.$('#enShort').value,code:U.$('#enCode').value,tags:U.$('#enTags').value,note:U.$('#enNote').value,parentId:U.$('#enParent').disabled?null:U.$('#enParent').value||null};},
  fillForm(e){
    if(!e)return;this.editing=e.id;U.$('#enType').value=e.typeId;U.$('#enName').value=e.name;U.$('#enShort').value=e.shortName;U.$('#enCode').value=e.code;U.$('#enTags').value=e.tags.join(', ');U.$('#enNote').value=e.note;
    this.fillParents(this.parentId(e.id)||'');U.$('#enSave').textContent='Lưu thay đổi';U.$('#enCancel').style.display='';
    const notes=this.notesOf(e.id);
    U.$('#enLinked').innerHTML=notes.length?`<b>Văn bản liên kết (${notes.length})</b> `+notes.slice(0,12).map(n=>`<a href="#" data-note="${U.esc(n.id)}">${U.esc(n.title)}</a> <span class="muted">${U.esc(n.entityLinks.filter(l=>l.entityId===e.id).map(l=>l.role).filter(Boolean).join(', '))}</span>`).join(' · ')+(notes.length>12?' …':''):'<span class="muted">Chưa gắn vào văn bản nào.</span>';
    U.$('#enName').focus();
  },
  resetForm(){this.editing=null;for(const id of['enName','enShort','enCode','enTags','enNote'])U.$('#'+id).value='';U.$('#enSave').textContent='＋ Thêm đối tượng';U.$('#enCancel').style.display='none';U.$('#enLinked').innerHTML='';this.fillParents('');},
  submit(){
    const v=this.readForm(),was=this.editing,r=this.save(v,was);
    if(r.error){alert(r.error);return;}
    U.toast(was?'Đã cập nhật đối tượng':'Đã thêm đối tượng');this.resetForm();this.afterChange();
  },
  confirmRemove(id){
    const e=this.get(id);if(!e)return;const n=this.noteCount(id);
    if(!confirm(`Xóa “${e.name}”?${n?`\nĐối tượng đang gắn vào ${n} văn bản; liên kết sẽ bị gỡ.`:''}`))return;
    const r=this.remove(id);if(r.error){alert(r.error);return;}
    if(this.editing===id)this.resetForm();
    Editor.entityLinks=(Editor.entityLinks||[]).filter(l=>l.entityId!==id);this.afterChange();U.toast('Đã xóa đối tượng');
  },
  renderList(){
    const ft=U.$('#enFilterType').value,q=this.fold(U.$('#enSearch').value);
    const rows=this.ordered(e=>(!ft||e.typeId===ft)&&(!q||this.fold([e.name,e.shortName,e.code,e.tags.join(' ')].join(' ')).includes(q)));
    const flat=!!(ft||q);
    U.$('#entityListBody').innerHTML=rows.length?rows.map(({e,depth})=>{
      const t=this.type(e.typeId),p=this.parentOf(e.id),n=this.noteCount(e.id);
      return `<tr><td><span class="en-indent" style="padding-left:${flat?0:depth*18}px"><i class="en-dot" style="background:${U.esc(t?.color||'#888')}"></i><b>${U.esc(e.name)}</b>${e.shortName?` <span class="muted">(${U.esc(e.shortName)})</span>`:''}</span></td>`+
        `<td>${U.esc(t?.name||'')}${t?.level?` <span class="muted">· cấp ${t.level}</span>`:''}</td><td>${p?U.esc(p.name):'<span class="muted">—</span>'}</td><td>${U.esc(e.code)}</td>`+
        `<td>${n?`<a href="#" data-en="notes" data-id="${U.esc(e.id)}">${n}</a>`:'0'}</td>`+
        `<td><button class="btn small" data-en="edit" data-id="${U.esc(e.id)}">Sửa</button> <button class="btn small danger" data-en="del" data-id="${U.esc(e.id)}">Xóa</button></td></tr>`;
    }).join(''):`<tr><td colspan="6" class="muted en-empty">${Data.entities.length?'Không có đối tượng khớp bộ lọc.':'Chưa có đối tượng. Chọn loại, nhập tên đơn vị rồi bấm Thêm. Tên đơn vị do anh nhập; loại và cấp có thể chỉnh ở tab “Loại &amp; cấp”.'}</td></tr>`;
  },
  renderTree(){
    const rows=this.ordered();
    U.$('#entityTreeBody').innerHTML=rows.length?rows.map(({e,depth})=>{const t=this.type(e.typeId),n=this.noteCount(e.id);
      return `<div class="en-node" data-id="${U.esc(e.id)}" style="margin-left:${depth*22}px"><i class="en-dot" style="background:${U.esc(t?.color||'#888')}"></i><b>${U.esc(e.name)}</b> <span class="muted">${U.esc(t?.name||'')}${t?.level?` · cấp ${t.level}`:''}${n?` · ${n} văn bản`:''}</span></div>`;}).join(''):'<div class="muted en-empty">Chưa có đối tượng.</div>';
  },
  renderTypes(){
    const ts=Data.entityTypes;
    U.$('#entityTypeBody').innerHTML=ts.map(t=>`<tr><td>${t.level?`Cấp ${t.level}`:'<span class="muted">Không phân cấp</span>'}</td><td><i class="en-dot" style="background:${U.esc(t.color)}"></i><b>${U.esc(t.name)}</b></td><td>${t.parentTypes.length?t.parentTypes.map(id=>U.esc(this.type(id)?.name||'?')).join('; '):'<span class="muted">—</span>'}</td><td>${this.usageOfType(t.id)}</td><td><button class="btn small" data-et="edit" data-id="${U.esc(t.id)}">Sửa</button> <button class="btn small danger" data-et="del" data-id="${U.esc(t.id)}">Xóa</button></td></tr>`).join('');
    const box=U.$('#etParents'),sel=new Set(this.editingType?this.type(this.editingType)?.parentTypes||[]:[]);
    box.innerHTML=ts.map(t=>`<label class="rule-type-chip" style="--c:${U.esc(t.color)}"><input type="checkbox" value="${U.esc(t.id)}"${sel.has(t.id)?' checked':''}>${U.esc(t.name)}</label>`).join('');
    if(document.activeElement!==U.$('#etRoles'))U.$('#etRoles').value=Data.entityRoles.join('\n');
  },
  fillTypeForm(t){
    if(!t)return;this.editingType=t.id;U.$('#etName').value=t.name;U.$('#etLevel').value=String(t.level);U.$('#etColor').value=t.color;
    U.$('#etSave').textContent='Lưu thay đổi';U.$('#etCancel').style.display='';this.renderTypes();U.$('#etName').focus();
  },
  resetTypeForm(){this.editingType=null;U.$('#etName').value='';U.$('#etLevel').value='0';U.$('#etColor').value='#6489a7';U.$('#etSave').textContent='＋ Thêm loại';U.$('#etCancel').style.display='none';this.renderTypes();},
  submitType(){
    const parentTypes=[...U.$('#etParents').querySelectorAll('input:checked')].map(i=>i.value);
    const was=this.editingType,r=this.saveType({name:U.$('#etName').value,level:U.$('#etLevel').value,color:U.$('#etColor').value,parentTypes},was);
    if(r.error){alert(r.error);return;}
    this.afterChange();
    if(was){U.toast('Đã cập nhật loại');this.resetTypeForm();}
    else{U.toast('Đã thêm loại – tiếp tục thêm thuộc tính, xong bấm “Lưu thay đổi”');this.fillTypeForm(r.type);const b=U.$('#etPropAdd');if(b)b.focus();}
  },
  /* ---------- giao diện: gắn đối tượng vào note (khung soạn thảo + chi tiết) ---------- */
  initEditor(){
    const add=U.$('#enkAdd');if(!add)return;
    /* datalist chỉ gợi ý các mục khớp giá trị đang có → khi bấm vào ô, tạm xóa để thấy đủ vai trò; rời ô mà không chọn thì khôi phục */
    {const rf=U.$('#enkRole');if(rf){const show=()=>{if(rf.value){rf.dataset.prev=rf.value;rf.value='';}};rf.addEventListener('focus',show);rf.addEventListener('mousedown',show);rf.addEventListener('blur',()=>{if(!rf.value&&rf.dataset.prev)rf.value=rf.dataset.prev;delete rf.dataset.prev;});}}
    add.onclick=()=>{
      const id=U.$('#enkEntity').value,role=U.$('#enkRole').value.trim();
      if(!id){U.toast('Chọn đối tượng cần gắn');return;}
      Editor.entityLinks=this.sanitizeLinks([...(Editor.entityLinks||[]),{entityId:id,role}]);{const rf=U.$('#enkRole');if(rf){rf.value='';delete rf.dataset.prev;}}this.renderEditor();Editor.onChange();
    };
    U.$('#enkChips').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;Editor.entityLinks=(Editor.entityLinks||[]).filter((_,i)=>i!==+b.dataset.rm);this.renderEditor();Editor.onChange();});
    U.$('#enkManage').onclick=e=>{e.preventDefault();this.open();};
  },
  renderEditor(){
    const chips=U.$('#enkChips');if(!chips)return;
    const links=Editor.entityLinks||[];
    chips.innerHTML=links.length?links.map((l,i)=>{const e=this.get(l.entityId),t=this.type(e?.typeId);
      return `<span class="en-chip${e?'':' gone'}" style="--c:${U.esc(t?.color||'#888')}">${l.role?`<em>${U.esc(l.role)}</em> `:''}${U.esc(this.label(e))}<button type="button" data-rm="${i}" title="Gỡ">×</button></span>`;}).join(''):'<span class="muted">Chưa gắn đối tượng.</span>';
    const sel=U.$('#enkEntity'),cur=sel.value;
    const groups=Data.entityTypes.map(t=>({t,list:Data.entities.filter(e=>e.typeId===t.id).sort((a,b)=>a.name.localeCompare(b.name,'vi'))})).filter(g=>g.list.length);
    sel.innerHTML='<option value="">Chọn đối tượng…</option>'+groups.map(g=>`<optgroup label="${U.esc(g.t.name)}">${g.list.map(e=>`<option value="${U.esc(e.id)}"${e.id===cur?' selected':''}>${U.esc(this.label(e))}</option>`).join('')}</optgroup>`).join('');
    const dl=U.$('#enkRoles');dl.innerHTML=Data.entityRoles.map(r=>`<option value="${U.esc(r)}">`).join('');
    U.$('#enkEmpty').hidden=!!Data.entities.length;
  },
  detailHtml(n){
    const links=(n.entityLinks||[]).filter(l=>this.get(l.entityId));if(!links.length)return'';
    return `<div class="entity-info"><b>Đối tượng (${links.length})</b>${links.map(l=>{const e=this.get(l.entityId),t=this.type(e.typeId),p=this.parentOf(e.id);
      return `<div class="en-row"><i class="en-dot" style="background:${U.esc(t?.color||'#888')}"></i>${l.role?`<em>${U.esc(l.role)}</em> `:''}<b>${U.esc(this.label(e))}</b> <span class="muted">${U.esc(t?.name||'')}${p?` · thuộc ${U.esc(p.name)}`:''}</span></div>`;}).join('')}</div>`;
  }
};
/* ---------- nối vào dữ liệu: lưu, tải, nhập, xuất ---------- */
Data.entityTypes=Entity.defaultTypes();Data.entityRoles=Entity.defaultRoles();Data.entities=Data.entities||[];Data.entityEdges=Data.entityEdges||[];
{const san=Data.sanitize.bind(Data);Data.sanitize=function(n){const a=san(n);const l=Entity.sanitizeLinks(n?.entityLinks);if(l.length)a.entityLinks=l;return a;};}
Data.serialize=function(){return JSON.stringify({schemaVersion:this.schemaVersion,notes:this.notes,relations:this.relations,tagStyles:this.tagStyles,relationTypes:this.relationTypes,rules:this.rules,ruleSettings:this.ruleSettings,fieldDefs:this.fieldDefs,entityTypes:this.entityTypes,entities:this.entities,entityEdges:this.entityEdges,entityRoles:this.entityRoles,entityRelTypes:this.entityRelTypes,stageCatalog:this.stageCatalog,narrative:this.narrative});};
{const load=Data.load.bind(Data);Data.load=function(){const r=load();let o=null;try{const raw=Store.readRaw(this.KEY);o=raw?JSON.parse(raw):null;}catch{o=null;}Entity.setState(o&&!Array.isArray(o)?o:null);return r;};}
{const rep=Data.replace.bind(Data),mer=Data.merge.bind(Data);
 Data.replace=function(...a){const p=Entity.staged;Entity.staged=null;if(p)Entity.setState(p);return rep(...a);};
 Data.merge=function(...a){const p=Entity.staged;Entity.staged=null;if(p)Entity.mergePack(p);return mer(...a);};}
{const sx=Data.searchText.bind(Data);Data.searchText=function(n){let s=sx(n);if(n.entityLinks?.length)s+=' '+n.entityLinks.map(l=>(Entity.get(l.entityId)?.name||'')+' '+l.role).join(' ').toLowerCase();return s;};}
/* Editor giữ danh sách liên kết đối tượng của note đang sửa */
Editor.entityLinks=[];
{const open=Editor.open.bind(Editor),nw=Editor.new.bind(Editor);
 Editor.open=function(...a){const ok=open(...a);if(ok){const n=Data.notes.find(x=>x.id===this.id);this.entityLinks=Entity.sanitizeLinks(n?.entityLinks);this.snapshot=this.serialize();Entity.renderEditor();this.onChange();}return ok;};
 Editor.new=function(){this.entityLinks=[];const r=nw();Entity.renderEditor();return r;};}
{const dopen=Detail.open.bind(Detail);Detail.open=function(id){dopen(id);const n=Data.notes.find(x=>x.id===id);if(!n)return;const h=Entity.detailHtml(n);if(h)U.$('#drawerBody').insertAdjacentHTML('beforeend',h);};}
{const init=App.init.bind(App);App.init=function(){init();try{Entity.init();Entity.renderEditor();}catch(e){console.error('Entity.init',e);}};}
