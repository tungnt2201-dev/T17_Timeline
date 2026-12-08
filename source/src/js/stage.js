/* ========================= Stage v2 (PR-02b) – màu hình thoi theo LOẠI HỒ SƠ, nhận diện bằng TAG =========================
   Nguyên tắc: phân loại dựa vào TAG của note (so khớp NGUYÊN tag, không dấu, không phân biệt hoa/thường, bỏ khoảng trắng/dấu chấm),
   không đoán theo chữ rải rác trong tiêu đề/nội dung → tránh lẫn lộn.
     • Nhánh: tag thuộc danh sách nhánh (mặc định TV → Tư vấn, XL → Xây lắp).
     • Loại hồ sơ: tag thuộc danh sách tag của một loại (vd TV + TTKHTh = Tờ trình KH lựa chọn nhà thầu của Tư vấn).
       Nhiều tag loại hồ sơ trên cùng một note → lấy loại SÂU nhất.
     • Độ đậm = vị trí của loại hồ sơ trong chặng (Chọn thầu → Hợp đồng | Thực hiện hợp đồng): đầu chặng nhạt, cuối chặng đậm.
     • Gán tay một note: note.stage = "<nhánh>:<id loại>".
   Danh mục loại hồ sơ + tag nhánh + tag bỏ qua + màu riêng từng loại là DỮ LIỆU (Data.stageCatalog, lưu cùng file, đi theo JSON);
   bộ màu, độ nhạt, mật độ là cài đặt máy (Stage.cfg).
*/
const Stage={
  KEY:'t17timeline_stage_v1',
  TRACKS:[{id:'tv',name:'Tư vấn'},{id:'xl',name:'Xây lắp'},{id:'ch',name:'Chung / khác'}],
  PHASES:[{id:'pre',name:'Chọn thầu → Hợp đồng',short:'Chọn thầu'},{id:'post',name:'Thực hiện hợp đồng',short:'Thực hiện HĐ'}],
  /* Danh mục mặc định (thứ tự = nông → sâu trong chặng). Sửa được trong hộp thoại; tag do bạn đặt thì thêm vào cột Tag. */
  DEFAULT_TYPES:[
    {id:'ct',phase:'pre',only:'',name:'Chủ trương (tờ trình / QĐ)',short:'Chủ trương',tags:['TTrCT','TTr chủ trương','QĐCT','QĐ chủ trương','Chủ trương']},
    {id:'s1tv',phase:'pre',only:'tv',name:'QĐ duyệt nhiệm vụ KS, thiết kế',short:'NV KS-TK',tags:['QĐNV','QĐPDNV','NVKS','NVTK','Nhiệm vụ']},
    {id:'s1xl',phase:'pre',only:'xl',name:'QĐ duyệt TKDT',short:'TKDT',tags:['QĐPDTK','QĐTKDT','QĐPDTKDT','TKDT']},
    {id:'c2a',phase:'pre',only:'',name:'Tờ trình KH lựa chọn nhà thầu',short:'TTr KHT',tags:['TTKHTh','TTrKHT','TTKHT','TTrKHTh']},
    {id:'c2b',phase:'pre',only:'',name:'BC thẩm định KH lựa chọn nhà thầu',short:'BC KHT',tags:['BCKHTh','BCTĐKHT','BCKHT']},
    {id:'c2',phase:'pre',only:'',name:'QĐ duyệt KH lựa chọn nhà thầu',short:'QĐ KHT',tags:['QĐKHTh','QĐKHT','QĐPDKHT','KHLCNT','KHT']},
    {id:'c3',phase:'pre',only:'',name:'Thư mời / TBMT / HSMT',short:'Thư mời',tags:['TM','TBMT','HSMT','HSYC','Thư mời']},
    {id:'c4',phase:'pre',only:'',name:'Mở thầu / nhận HSDT, HSĐX',short:'Mở thầu',tags:['MT','BBMT','Mở thầu','HSDT','HSĐX']},
    {id:'c5a',phase:'pre',only:'',name:'Đàm phán / thương thảo',short:'Đàm phán',tags:['BBĐP','BBTT','Đàm phán','Thương thảo']},
    {id:'c5',phase:'pre',only:'',name:'BC đánh giá / BC chỉ định thầu',short:'BC đánh giá',tags:['BCĐG','BCCĐT','BCKQ','BCĐGHSDT']},
    {id:'c6a',phase:'pre',only:'',name:'Tờ trình KQ / chỉ định thầu',short:'TTr KQ',tags:['TTKQ','TTrKQ','TTrCĐT','TTCĐT','TTr CĐTRG','TTrCĐTRG']},
    {id:'c6b',phase:'pre',only:'',name:'BC thẩm định KQ',short:'BC TĐ KQ',tags:['BCTĐKQ']},
    {id:'c6',phase:'pre',only:'',name:'QĐ duyệt KQ lựa chọn nhà thầu / chỉ định thầu',short:'QĐ KQ',tags:['QĐKQ','QĐCĐT','QĐPDKQ','KQLCNT','QĐKQLCNT']},
    {id:'c6c',phase:'pre',only:'',name:'CV thông báo trúng thầu',short:'TB trúng thầu',tags:['CVTBTT','TBTT','TBKQ']},
    {id:'c7',phase:'pre',only:'',name:'Ký hợp đồng',short:'Hợp đồng',tags:['Ký HĐ','KýHĐ','HĐ','Hợp đồng','KHĐ']},
    {id:'p1',phase:'post',only:'',name:'Phụ lục / điều chỉnh hợp đồng',short:'Phụ lục',tags:['PL','PLHĐ','Phụ lục','PLHD_GH','PLHD_GT','PLHD_ND','PLHD_TONGHOP']},
    {id:'p2',phase:'post',only:'',name:'Xuất / nhập kho vật tư',short:'Xuất nhập kho',tags:['XK','NK','PXK','PNK','Xuất kho','Nhập kho']},
    {id:'p3',phase:'post',only:'',name:'Nghiệm thu (giai đoạn, khối lượng)',short:'Nghiệm thu',tags:['BBNT','NT','Nghiệm thu']},
    {id:'p4',phase:'post',only:'',name:'Nghiệm thu hoàn thành',short:'NT hoàn thành',tags:['NTHT','BBNTHT','Nghiệm thu hoàn thành']},
    {id:'p5',phase:'post',only:'',name:'Thanh toán / tạm ứng',short:'Thanh toán',tags:['ĐNTT','Thanh toán','TU','Tạm ứng']},
    {id:'p6',phase:'post',only:'',name:'Quyết toán / thanh lý',short:'Quyết toán',tags:['QT','QTHĐ','TLHĐ','Quyết toán','Thanh lý']},
    {id:'p7',phase:'post',only:'',name:'Bảo hành',short:'Bảo hành',tags:['BH','BLBH','Bảo hành']}
  ],
  DEFAULT_TRACK_TAGS:{tv:['TV','Tư vấn','TVTK','TVGS'],xl:['XL','Xây lắp']},
  PALETTES:[
    {id:'xd-cam',name:'Xanh dương – Cam',c:{tv_pre:'#1d4f91',tv_post:'#0f8f8f',xl_pre:'#c2570c',xl_post:'#2f855a',ch_pre:'#5f6b7a',ch_post:'#7c8794'}},
    {id:'tim-luc',name:'Tím – Xanh lá',c:{tv_pre:'#5b3fa8',tv_post:'#b0378a',xl_pre:'#2f7d32',xl_post:'#a3761a',ch_pre:'#5f6b7a',ch_post:'#7c8794'}},
    {id:'mu-mau',name:'Thân thiện mù màu (Okabe–Ito)',c:{tv_pre:'#0072b2',tv_post:'#cc79a7',xl_pre:'#d55e00',xl_post:'#009e73',ch_pre:'#666666',ch_post:'#8a8a8a'}},
    {id:'do-xanh',name:'Navy – Đỏ gạch (in đen trắng)',c:{tv_pre:'#14365d',tv_post:'#4a6fa5',xl_pre:'#9b1c1c',xl_post:'#6b4423',ch_pre:'#444b55',ch_post:'#6b7380'}},
    {id:'toi-gian',name:'Tối giản xanh – xám',c:{tv_pre:'#2b6cb0',tv_post:'#4299a8',xl_pre:'#4a5568',xl_post:'#718096',ch_pre:'#8a94a3',ch_post:'#a3acb8'}}
  ],
  defaults:{colorByStage:false,paletteId:'auto',custom:null,depthMin:.28,density:'normal',size:12,gap:2,autoBelow:.75,legend:true},
  cfg:null,version:1,_c:new WeakMap(),_group:new Map(),_idx:null,
  STAGE_RE:/^(tv|xl|ch):[a-z0-9_]{1,40}$/,
  fold:s=>Entity.fold(s),
  /* khóa so khớp tag: không dấu, thường, bỏ mọi ký tự không phải chữ/số */
  key(s){return Entity.fold(s).replace(/[^a-z0-9]+/g,'');},
  /* ---------- cài đặt máy ---------- */
  normalize(x){
    x=x&&typeof x==='object'?x:{};const d=this.defaults,o={...d,custom:null};
    for(const k of['colorByStage','legend'])if(typeof x[k]==='boolean')o[k]=x[k];
    if(['normal','auto','micro'].includes(x.density))o.density=x.density;
    const num=(k,lo,hi)=>{if(typeof x[k]==='number'&&Number.isFinite(x[k]))o[k]=U.clamp(x[k],lo,hi);};
    num('depthMin',.05,.7);num('size',6,20);num('gap',0,10);num('autoBelow',.05,8);
    o.size=Math.round(o.size);o.gap=Math.round(o.gap);
    const ids=new Set(this.PALETTES.map(p=>p.id));
    o.paletteId=(x.paletteId==='auto'||x.paletteId==='custom'||ids.has(x.paletteId))?x.paletteId:'auto';
    if(x.custom&&typeof x.custom==='object'){const base=this.PALETTES[0].c,c={};for(const k of Object.keys(base))c[k]=U.normalizeHex(x.custom[k],base[k]);o.custom=c;}
    if(o.paletteId==='custom'&&!o.custom)o.paletteId='auto';
    if(x.trackKw&&typeof x.trackKw==='object')o._legacyTrack=x.trackKw;      /* bản PR-02a: từ khóa nhánh → chuyển sang tag nhánh */
    return o;
  },
  load(){let x=null;try{x=Store.mode==='file'?Store.prefGet(this.KEY):JSON.parse(localStorage.getItem(this.KEY)||'null');}catch{}this.cfg=this.normalize(x);},
  save(){if(Store.readOnly||!Instance.owner)return;const{_legacyTrack,...c}=this.cfg;try{if(Store.mode==='file')Store.prefSet(this.KEY,c);else localStorage.setItem(this.KEY,JSON.stringify(c));}catch(e){U.toast('Không lưu được cài đặt giai đoạn: '+e.message);}},
  /* ---------- danh mục (dữ liệu) ---------- */
  cleanTags(a){const out=[],seen=new Set();for(const t of Array.isArray(a)?a:String(a??'').split(/[,;\n]/)){const s=String(t).trim().slice(0,60),k=this.key(s);if(!s||!k||seen.has(k))continue;seen.add(k);out.push(s);}return out.slice(0,60);},
  normalizeCatalog(x){
    x=x&&typeof x==='object'?x:{};const out={docTypes:[],trackTags:{tv:[],xl:[]},ignoreTags:[],colors:{},useTitle:false,groupTrack:false};
    const ids=new Set();
    for(const t of Array.isArray(x.docTypes)?x.docTypes:this.DEFAULT_TYPES){
      const name=String(t?.name??'').trim().slice(0,80);if(!name)continue;
      let id=String(t?.id||'').toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,40)||('d'+U.uuid().slice(0,6).replace(/-/g,''));while(ids.has(id))id+='_';ids.add(id);
      out.docTypes.push({id,name,short:String(t?.short??'').trim().slice(0,24)||name.slice(0,24),phase:t?.phase==='post'?'post':'pre',only:['tv','xl'].includes(t?.only)?t.only:'',tags:this.cleanTags(t?.tags)});
    }
    for(const k of['tv','xl'])out.trackTags[k]=this.cleanTags(x.trackTags?.[k]??this.DEFAULT_TRACK_TAGS[k]);
    out.ignoreTags=this.cleanTags(x.ignoreTags);
    for(const [k,v] of Object.entries(x.colors||{}))if(/^(tv|xl|ch):[a-z0-9_]{1,40}$/.test(k)&&/^#[0-9a-f]{6}$/i.test(v))out.colors[k]=v.toLowerCase();
    out.useTitle=x.useTitle===true;out.groupTrack=x.groupTrack===true;
    return out;
  },
  cat(){if(!Data.stageCatalog)Data.stageCatalog=this.normalizeCatalog(null);return Data.stageCatalog;},
  types(){return this.cat().docTypes;},
  typeOf(id){return this.types().find(t=>t.id===id)||null;},
  /* các loại hồ sơ áp dụng cho một nhánh, theo thứ tự trong chặng */
  slots(track,phase){return this.types().filter(t=>t.phase===phase&&(!t.only||t.only===track||track==='ch'));},
  index(){
    if(this._idx&&this._idx.v===this.version)return this._idx;
    const c=this.cat(),tag=new Map(),track=new Map(),ignore=new Set(),rank=new Map();
    c.docTypes.forEach((t,i)=>{rank.set(t.id,(t.phase==='post'?1000:0)+i);for(const s of t.tags){const k=this.key(s);if(k&&!tag.has(k))tag.set(k,t.id);}});
    for(const tr of['tv','xl'])for(const s of c.trackTags[tr]){const k=this.key(s);if(k&&!track.has(k))track.set(k,tr);}
    for(const s of c.ignoreTags)ignore.add(this.key(s));
    return this._idx={v:this.version,tag,track,ignore,rank};
  },
  /* phân tích tag của note → {track|null, typeId|null, tags chưa ánh xạ[]} */
  read(n){
    const I=this.index();let tr=null,type=null,unk=[];
    const consider=(k,raw,fromTag)=>{if(!k)return;
      if(I.track.has(k)){tr=tr||I.track.get(k);return;}
      if(I.tag.has(k)){const id=I.tag.get(k);if(!type||I.rank.get(id)>I.rank.get(type))type=id;return;}
      if(fromTag&&!I.ignore.has(k))unk.push(raw);};
    for(const t of n.tags||[])consider(this.key(t),t,true);
    if(this.cat().useTitle&&(!tr||!type)){
      const toks=Entity.fold(n.title).split(/[^a-z0-9]+/).filter(Boolean);
      const before={tr,type};
      for(let i=0;i<toks.length;i++){consider(toks[i],'',false);if(i+1<toks.length)consider(toks[i]+toks[i+1],'',false);}
      if(before.tr)tr=before.tr;if(before.type)type=before.type;
    }
    return{tr,type,unk};
  },
  entry(n){
    const sig=n.title+'\u0001'+n.group+'\u0001'+(n.tags||[]).join('\u0002');
    let e=this._c.get(n);
    if(!e||e.sig!==sig||e.v!==this.version){const r=this.read(n);e={sig,v:this.version,own:r.tr,type:r.type,unk:r.unk,res:null,rt:null};this._c.set(n,e);}
    return e;
  },
  /* Nhánh theo đa số trong Group – chỉ khi bật "groupTrack" (mặc định tắt để tránh lẫn). */
  prepare(){
    this._group=new Map();if(!this.cat().groupTrack)return;
    const votes=new Map();
    for(const n of Data.notes){const o=this.entry(n).own;if(!o)continue;const g=n.group||'';let v=votes.get(g);if(!v)votes.set(g,v={tv:0,xl:0});v[o]++;}
    for(const [g,v] of votes)if(v.tv!==v.xl)this._group.set(g,v.tv>v.xl?'tv':'xl');
  },
  of(n){
    const e=this.entry(n),man=this.STAGE_RE.test(n.stage||'')&&this.typeOf(String(n.stage).split(':')[1])?n.stage:'';
    let track=man?man.split(':')[0]:(e.own||this._group.get(n.group||'')||'ch');
    const key=man+'|'+track+'|'+this.version;
    if(e.res&&e.rt===key)return e.res;
    const tid=man?man.split(':')[1]:e.type,t=tid?this.typeOf(tid):null;let res;
    if(t){
      if(t.only&&track==='ch')track=t.only;
      const sl=this.slots(track,t.phase),i=Math.max(0,sl.findIndex(x=>x.id===t.id)),tt=sl.length>1?i/(sl.length-1):1,tr=this.TRACKS.find(x=>x.id===track);
      res={track,phase:t.phase,stage:t.id,t:tt,color:this.color(track,t.phase,tt,t.id),label:`${tr.name} · ${t.name}`,src:man?'manual':'tag'};
    }else res={track,phase:null,stage:null,t:0,color:this.unclassifiedColor(track),label:track==='ch'?'Chưa phân loại (không có tag loại hồ sơ)':`${this.TRACKS.find(x=>x.id===track).name} · chưa có tag loại hồ sơ`,src:'none'};
    e.res=res;e.rt=key;return res;
  },
  /* ---------- màu ---------- */
  isDark(){try{return Appearance.active()&&Portable.luminance(Appearance.palette()[1])<.4;}catch{return false;}},
  themePaletteId(){return 'xd-cam';},
  paletteColors(){
    const c=this.cfg;if(c.paletteId==='custom'&&c.custom)return c.custom;
    const id=c.paletteId==='auto'?this.themePaletteId():c.paletteId;
    return (this.PALETTES.find(p=>p.id===id)||this.PALETTES[0]).c;
  },
  mix(a,b,t){return Appearance.mix(a,b,t);},
  /* t = 0 (nông, nhạt) … 1 (sâu, đậm). Có màu riêng cho loại hồ sơ (colors["tv:c2a"]) thì dùng màu đó. */
  color(track,phase,t,typeId){
    const own=typeId&&this.cat().colors[`${track}:${typeId}`];if(own)return own;
    const base=this.paletteColors()[`${track}_${phase}`]||'#6b7280',dark=this.isDark();
    const bg=dark?Appearance.palette()[1]:'#ffffff',deep=dark?this.mix(base,'#ffffff',.38):base,m=this.cfg.depthMin+(1-this.cfg.depthMin)*U.clamp(t,0,1);
    return this.mix(bg,deep,m);
  },
  unclassifiedColor(track){const dark=this.isDark(),bg=dark?Appearance.palette()[1]:'#ffffff';return this.mix(bg,track==='ch'?this.paletteColors().ch_pre:this.paletteColors()[track+'_pre'],.22);},
  rampColor(track,phase,typeId){const sl=this.slots(track,phase),i=sl.findIndex(x=>x.id===typeId);return this.color(track,phase,sl.length>1?i/(sl.length-1):1,typeId);},
  /* ---------- mật độ ---------- */
  micro(){
    const c=this.cfg;if(!c)return null;
    if(c.density==='micro'||(c.density==='auto'&&Timeline.pxDay<c.autoBelow))return{size:c.size,gap:c.gap,row:c.size+c.gap,head:24};
    return null;
  },
  syncDom(){
    const m=this.micro(),b=document.body;
    if(m){b.dataset.density='micro';b.style.setProperty('--ms',m.size+'px');}else{delete b.dataset.density;}
  },
  /* ---------- vẽ ---------- */
  paint(){
    const w=Timeline.world,c=this.cfg;if(!w||!c)return;
    const micro=!!this.micro(),colored=c.colorByStage&&(micro||document.body.dataset.nodeStyle==='diamond');
    if(!micro&&!colored)return;
    for(const card of w.querySelectorAll('.note-card')){
      const it=Timeline.itemMap.get(card.dataset.id);if(!it)continue;
      if(micro){card.textContent='';card.classList.add('micro-card');}
      let tip=card.title;
      if(colored){const r=this.of(it.n);card.style.borderColor=r.color;card.style.setProperty('--stage',r.color);card.dataset.stage=r.stage?r.track+':'+r.stage:'';tip=`${r.label}\n${tip}`;}
      card.title=micro?'':tip;card.dataset.tip=tip;
    }
  },
  tipEl:null,
  initTip(){
    const w=Timeline.world;if(!w||this.tipEl)return;
    const el=this.tipEl=document.createElement('div');el.id='stageTip';el.className='stage-tip';document.body.appendChild(el);
    w.addEventListener('mouseover',e=>{const c=e.target.closest?.('.micro-card');if(!c){el.style.display='none';return;}el.textContent=c.dataset.tip||'';el.style.display='block';this.moveTip(e);});
    w.addEventListener('mousemove',e=>{if(el.style.display==='block')this.moveTip(e);});
    w.addEventListener('mouseleave',()=>{el.style.display='none';});
  },
  moveTip(e){const el=this.tipEl,x=Math.min(e.clientX+14,innerWidth-el.offsetWidth-8),y=Math.min(e.clientY+16,innerHeight-el.offsetHeight-8);el.style.left=Math.max(4,x)+'px';el.style.top=Math.max(4,y)+'px';},
  /* ---------- thống kê ---------- */
  stats(){
    const counts=new Map(),unk=new Map();let none=0,noTrack=0;
    for(const n of Data.notes){
      const r=this.of(n),e=this.entry(n);
      if(r.stage){const k=r.track+':'+r.stage;counts.set(k,(counts.get(k)||0)+1);}else none++;
      if(r.track==='ch')noTrack++;
      for(const t of e.unk){const k=this.key(t);let u=unk.get(k);if(!u)unk.set(k,u={tag:t,n:0,ex:''});u.n++;if(!u.ex)u.ex=n.title;}
    }
    return{counts,none,noTrack,total:Data.notes.length,unk:[...unk.values()].sort((a,b)=>b.n-a.n||a.tag.localeCompare(b.tag,'vi'))};
  },
  countType(id){let n=0;for(const [k,v] of this.stats().counts)if(k.endsWith(':'+id))n+=v;return n;},
  legendHtml(){
    const used=new Set();for(const it of Timeline.layout){const r=this.of(it.n);if(r.stage)used.add(r.track+':'+r.phase);}
    const rows=[];
    for(const t of this.TRACKS)for(const ph of this.PHASES){
      if(!used.has(t.id+':'+ph.id))continue;const sl=this.slots(t.id,ph.id);if(!sl.length)continue;
      rows.push(`<div class="sl-row"><span class="sl-name">${U.esc(t.name)} · ${ph.short}</span><span class="sl-ramp">${sl.map(s=>`<i title="${U.esc(s.name)}" style="background:${this.rampColor(t.id,ph.id,s.id)}"></i>`).join('')}</span><span class="sl-ends">${U.esc(sl[0].short)} → ${U.esc(sl[sl.length-1].short)}</span></div>`);
    }
    return rows.join('');
  },
  syncLegend(){
    const el=U.$('#stageLegend');if(!el)return;
    const on=this.cfg.colorByStage&&this.cfg.legend&&(this.micro()||document.body.dataset.nodeStyle==='diamond');
    const html=on?this.legendHtml():'';el.innerHTML=html?`<b>Loại hồ sơ</b>${html}<span class="sl-note">nhạt → đậm: nông → sâu</span>`:'';el.hidden=!html;
  },
  /* ---------- sửa danh mục ---------- */
  catChanged(relayout=false){this.version++;this._idx=null;Data.save();this.changed(relayout,true);},
  setTagTarget(tag,target){
    const c=this.cat(),k=this.key(tag),strip=a=>a.filter(s=>this.key(s)!==k);
    for(const t of c.docTypes)t.tags=strip(t.tags);c.trackTags.tv=strip(c.trackTags.tv);c.trackTags.xl=strip(c.trackTags.xl);c.ignoreTags=strip(c.ignoreTags);
    if(target==='track:tv'||target==='track:xl')c.trackTags[target.slice(6)].push(tag);
    else if(target==='ignore')c.ignoreTags.push(tag);
    else if(target.startsWith('type:')){const t=this.typeOf(target.slice(5));if(t)t.tags.push(tag);}
    this.catChanged();
  },
  moveType(id,dir){const a=this.cat().docTypes,i=a.findIndex(t=>t.id===id);if(i<0)return;let j=i+dir;while(j>=0&&j<a.length&&a[j].phase!==a[i].phase)j+=dir;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];this.catChanged();},
  addType(phase){const a=this.cat().docTypes,t={id:'d'+U.uuid().replace(/-/g,'').slice(0,7),phase,only:'',name:'Loại hồ sơ mới',short:'Mới',tags:[]};let at=-1;a.forEach((x,i)=>{if(x.phase===phase)at=i;});a.splice(at+1,0,t);this.catChanged();},
  removeType(id){const t=this.typeOf(id);if(!t)return;const n=this.countType(id);if(!confirm(`Xóa loại hồ sơ “${t.name}”?${n?`\n${n} note đang thuộc loại này sẽ thành “chưa phân loại” (note không bị xóa).`:''}`))return;const c=this.cat();c.docTypes=c.docTypes.filter(x=>x.id!==id);for(const k of Object.keys(c.colors))if(k.endsWith(':'+id))delete c.colors[k];this.catChanged();},
  /* ---------- hộp thoại ---------- */
  init(){
    this.load();this.cat();
    if(this.cfg._legacyTrack){const c=this.cat();for(const tr of['tv','xl']){const v=this.cfg._legacyTrack[tr];if(Array.isArray(v)&&v.length)c.trackTags[tr]=this.cleanTags([...v,...c.trackTags[tr]]);}delete this.cfg._legacyTrack;this.save();}
    this.initTip();
    const ov=U.$('#stageOverlay');if(!ov)return;
    U.$('#btnStages').onclick=()=>this.open();U.$('#stageClose').onclick=()=>this.close();
    ov.onclick=e=>{if(e.target===ov)this.close();};
    for(const b of ov.querySelectorAll('[data-sttab]'))b.onclick=()=>{this.tab=b.dataset.sttab;this.render();};
    const set=(k,v,re)=>{this.cfg[k]=v;this.changed(re);};
    U.$('#stColor').onchange=e=>{set('colorByStage',e.target.checked);if(e.target.checked)this.ensureDiamond();};
    U.$('#stLegend').onchange=e=>set('legend',e.target.checked);
    U.$('#stPalette').onchange=e=>{this.cfg.paletteId=e.target.value;this.changed();};
    U.$('#stDepth').oninput=e=>{this.cfg.depthMin=(+e.target.value)/100;this.changed();};
    U.$('#stDensity').onchange=e=>{set('density',e.target.value,true);if(e.target.value!=='normal')this.ensureDiamond();else this.restoreDiamond();};
    U.$('#stSize').oninput=e=>set('size',+e.target.value,true);U.$('#stGap').oninput=e=>set('gap',+e.target.value,true);
    U.$('#stAuto').onchange=e=>{const v=parseFloat(String(e.target.value).replace(',','.'));if(Number.isFinite(v))set('autoBelow',U.clamp(v,.05,8),true);};
    U.$('#stUseTitle').onchange=e=>{this.cat().useTitle=e.target.checked;this.catChanged();};
    U.$('#stGroupTrack').onchange=e=>{this.cat().groupTrack=e.target.checked;this.catChanged(true);};
    for(const tr of['tv','xl'])U.$('#stTrack_'+tr).onchange=e=>{this.cat().trackTags[tr]=this.cleanTags(e.target.value);this.catChanged();};
    U.$('#stBaseColors').addEventListener('input',e=>{const i=e.target.closest('input[type=color][data-key]');if(i)this.editColor(i.dataset.key,i.value);});
    const body=U.$('#stageTypes');
    body.addEventListener('change',e=>{
      const row=e.target.closest('[data-type]');if(!row)return;const t=this.typeOf(row.dataset.type);if(!t)return;const f=e.target.dataset.f;
      if(f==='name'){t.name=e.target.value.trim().slice(0,80)||t.name;}
      else if(f==='short'){t.short=e.target.value.trim().slice(0,24)||t.short;}
      else if(f==='only'){t.only=e.target.value;}
      else if(f==='tags'){const list=this.cleanTags(e.target.value);const c=this.cat(),ks=new Set(list.map(s=>this.key(s)));for(const o of c.docTypes)if(o!==t)o.tags=o.tags.filter(s=>!ks.has(this.key(s)));c.ignoreTags=c.ignoreTags.filter(s=>!ks.has(this.key(s)));t.tags=list;}
      else if(f==='color'){this.cat().colors[`${e.target.dataset.track}:${t.id}`]=e.target.value.toLowerCase();}
      else return;
      this.catChanged();
    });
    body.addEventListener('click',e=>{
      const b=e.target.closest('button[data-act]');if(!b)return;const id=b.closest('[data-type]')?.dataset.type;
      if(b.dataset.act==='up')this.moveType(id,-1);else if(b.dataset.act==='down')this.moveType(id,1);
      else if(b.dataset.act==='del')this.removeType(id);
      else if(b.dataset.act==='uncolor'){const c=this.cat().colors;delete c['tv:'+id];delete c['xl:'+id];delete c['ch:'+id];this.catChanged();}
      else if(b.dataset.act==='add')this.addType(b.dataset.phase);
    });
    U.$('#stageUnmapped').addEventListener('change',e=>{const s=e.target.closest('select[data-tag]');if(s&&s.value)this.setTagTarget(s.dataset.tag,s.value);});
    U.$('#stageUnk').onclick=e=>{const a=e.target.closest('a[data-note]');if(!a)return;e.preventDefault();this.close();Timeline.focusNote(a.dataset.note,true);};
    U.$('#stReset').onclick=()=>{if(!confirm('Đặt lại bộ màu, độ nhạt và mật độ về mặc định? (Danh mục loại hồ sơ giữ nguyên)'))return;this.cfg=this.normalize(null);this.changed(true);};
    U.$('#stCatReset').onclick=()=>{if(!confirm('Đặt lại DANH MỤC loại hồ sơ, tag nhánh, tag bỏ qua và màu riêng về mặc định? Mọi ánh xạ tag bạn đã làm sẽ mất.'))return;Data.stageCatalog=this.normalizeCatalog(null);this.catChanged(true);};
    const ds=U.$('#densitySel');if(ds){ds.onchange=()=>{this.cfg.density=ds.value;if(ds.value!=='normal')this.ensureDiamond();else this.restoreDiamond();this.changed(true);};}
    this.syncDom();this.initEditor();this.syncToolbar();
  },
  tab:'map',
  ensureDiamond(){if(!Appearance.cfg.enabled||Appearance.cfg.style!=='diamond'){if(!this._prevApp)this._prevApp=JSON.stringify(Appearance.cfg);Appearance.cfg=Appearance.normalize({...Appearance.cfg,enabled:true,style:'diamond'});Appearance.apply();U.toast('Đã bật giao diện toàn cục, kiểu node Hình thoi');}},
  editColor(key,hex){
    if(this.cfg.paletteId!=='custom'||!this.cfg.custom){this.cfg.custom={...this.paletteColors()};this.cfg.paletteId='custom';}
    this.cfg.custom[key]=U.normalizeHex(hex,this.cfg.custom[key]);this.changed(false,true);
  },
  open(){U.$('#stageOverlay').classList.add('open');this.render();},
  close(){U.$('#stageOverlay').classList.remove('open');},
  changed(relayout=false,fromCat=false){
    this.version++;this._idx=null;this.save();this.syncToolbar();
    if(U.$('#stageOverlay').classList.contains('open'))this.render();
    if(Timeline.vp){if(relayout)Timeline.rebuild();else Timeline.renderVisible();}
    if(fromCat)this.initEditor();
    this.refreshEditorAuto();
  },
  /* trả mật độ về chuẩn (và không tô màu theo giai đoạn) → trả giao diện toàn cục về như trước khi tự bật Hình thoi */
  restoreDiamond(){if(this._prevApp&&this.cfg.density==='normal'&&!this.cfg.colorByStage){try{Appearance.cfg=Appearance.normalize(JSON.parse(this._prevApp));Appearance.apply();U.toast('Đã trả giao diện node về như trước');}catch{}this._prevApp=null;}},
  syncToolbar(){const ds=U.$('#densitySel');if(ds)ds.value=this.cfg.density;},
  targetOptions(sel=''){
    const c=this.cat(),o=(v,l)=>`<option value="${v}"${v===sel?' selected':''}>${U.esc(l)}</option>`;
    let h=o('','— chọn để ánh xạ —')+o('track:tv','Nhánh: Tư vấn')+o('track:xl','Nhánh: Xây lắp')+o('ignore','Bỏ qua (không phải loại hồ sơ / nhánh)');
    for(const ph of this.PHASES)h+=`<optgroup label="Loại hồ sơ · ${ph.name}">`+c.docTypes.filter(t=>t.phase===ph.id).map(t=>o('type:'+t.id,t.name+(t.only?` (chỉ ${t.only.toUpperCase()})`:''))).join('')+'</optgroup>';
    return h;
  },
  render(){
    const c=this.cfg,cat=this.cat(),ov=U.$('#stageOverlay');
    for(const b of ov.querySelectorAll('[data-sttab]'))b.classList.toggle('active',b.dataset.sttab===this.tab);
    for(const p of ov.querySelectorAll('[data-stpane]'))p.hidden=p.dataset.stpane!==this.tab;
    U.$('#stColor').checked=c.colorByStage;U.$('#stLegend').checked=c.legend;
    U.$('#stUseTitle').checked=cat.useTitle;U.$('#stGroupTrack').checked=cat.groupTrack;
    for(const tr of['tv','xl'])if(document.activeElement!==U.$('#stTrack_'+tr))U.$('#stTrack_'+tr).value=cat.trackTags[tr].join(', ');
    const st=this.stats();
    U.$('#stageStats').innerHTML=this.TRACKS.map(t=>{const tot=[...st.counts].filter(([k])=>k.startsWith(t.id+':')).reduce((s,[,v])=>s+v,0);return tot?`<span class="st-chip"><b>${U.esc(t.name)}</b> ${tot}</span>`:'';}).join('')+`<span class="st-chip warn"><b>Chưa có loại hồ sơ</b> ${st.none}</span><span class="st-chip warn"><b>Chưa rõ nhánh</b> ${st.noTrack}</span><span class="muted">/ ${st.total} note</span>`;
    U.$('#stageUnmapped').innerHTML=st.unk.length?`<table class="st-table"><thead><tr><th>Tag chưa ánh xạ</th><th>Số note</th><th>Ví dụ</th><th>Gán thành</th></tr></thead><tbody>${st.unk.slice(0,80).map(u=>`<tr><td><b>${U.esc(u.tag)}</b></td><td>${u.n}</td><td class="muted st-ex">${U.esc(u.ex)}</td><td><select data-tag="${U.esc(u.tag)}">${this.targetOptions()}</select></td></tr>`).join('')}</tbody></table>`:'<div class="muted st-hint">Mọi tag đều đã được ánh xạ hoặc bỏ qua.</div>';
    const un=Data.notes.filter(n=>!this.of(n).stage).slice(0,8);
    U.$('#stageUnk').innerHTML=un.length?'Note chưa có tag loại hồ sơ: '+un.map(n=>`<a href="#" data-note="${U.esc(n.id)}">${U.esc(n.title)}</a>`).join(' · ')+'. Thêm tag cho note, ánh xạ tag ở bảng trên, hoặc gán tay trong khung soạn thảo.':'';
    /* bảng loại hồ sơ */
    const cnt=st.counts,num=id=>[...cnt].filter(([k])=>k.endsWith(':'+id)).reduce((s,[,v])=>s+v,0);
    const sw=(tr,ph,t)=>{if(t.only&&t.only!==tr)return '<span class="st-na">—</span>';const col=this.rampColor(tr,ph,t.id),own=!!cat.colors[`${tr}:${t.id}`];return `<label class="st-sw${own?' own':''}" title="${own?'Màu riêng (bấm ⟲ để bỏ)':'Màu theo dải; bấm để đặt màu riêng'}"><i style="background:${col}"></i><input type="color" data-f="color" data-track="${tr}" value="${col}"></label>`;};
    U.$('#stageTypes').innerHTML=this.PHASES.map(ph=>`<div class="st-phase"><div class="st-phead"><b>${ph.name}</b><span class="muted">trên xuống = nông → sâu (nhạt → đậm)</span><button class="btn small" data-act="add" data-phase="${ph.id}">＋ Thêm loại</button></div>
      <table class="st-table st-types"><thead><tr><th></th><th>Loại hồ sơ</th><th>Viết tắt</th><th>Nhánh</th><th>Tag nhận diện (ngăn cách bằng dấu phẩy)</th><th>TV</th><th>XL</th><th>Note</th><th></th></tr></thead><tbody>
      ${cat.docTypes.filter(t=>t.phase===ph.id).map(t=>`<tr data-type="${t.id}"><td class="st-mv"><button class="btn small" data-act="up" title="Lên (nông hơn)">▲</button><button class="btn small" data-act="down" title="Xuống (sâu hơn)">▼</button></td>
        <td><input data-f="name" value="${U.esc(t.name)}"></td><td><input data-f="short" class="st-short" value="${U.esc(t.short)}"></td>
        <td><select data-f="only"><option value=""${!t.only?' selected':''}>Cả hai</option><option value="tv"${t.only==='tv'?' selected':''}>Chỉ TV</option><option value="xl"${t.only==='xl'?' selected':''}>Chỉ XL</option></select></td>
        <td><input data-f="tags" class="st-tags" value="${U.esc(t.tags.join(', '))}"></td><td>${sw('tv',ph.id,t)}</td><td>${sw('xl',ph.id,t)}</td><td class="st-num">${num(t.id)||''}</td>
        <td class="st-mv"><button class="btn small" data-act="uncolor" title="Bỏ màu riêng, dùng màu theo dải">⟲</button><button class="btn small" data-act="del" title="Xóa loại">✕</button></td></tr>`).join('')}</tbody></table></div>`).join('');
    /* bộ màu */
    U.$('#stPalette').innerHTML=`<option value="auto"${c.paletteId==='auto'?' selected':''}>Theo theme (${U.esc(this.PALETTES.find(p=>p.id===this.themePaletteId()).name)})</option>`+this.PALETTES.map(p=>`<option value="${p.id}"${c.paletteId===p.id?' selected':''}>${U.esc(p.name)}</option>`).join('')+(c.custom?`<option value="custom"${c.paletteId==='custom'?' selected':''}>Tùy chỉnh</option>`:'');
    U.$('#stDepth').value=String(Math.round(c.depthMin*100));U.$('#stDepthV').textContent=Math.round(c.depthMin*100)+'%';
    const pal=this.paletteColors();
    U.$('#stBaseColors').innerHTML=this.TRACKS.map(t=>this.PHASES.map(ph=>{const key=`${t.id}_${ph.id}`,sl=this.slots(t.id,ph.id);return `<div class="st-row"><div class="st-label"><b>${U.esc(t.name)}</b> <span class="muted">${ph.short}</span></div><input type="color" data-key="${key}" value="${pal[key]}" title="Màu đậm nhất (cuối chặng)"><div class="st-mini">${sl.map(s=>`<i title="${U.esc(s.name)}" style="background:${this.rampColor(t.id,ph.id,s.id)}"></i>`).join('')}</div></div>`;}).join('')).join('');
    U.$('#stDensity').value=c.density;U.$('#stSize').value=String(c.size);U.$('#stSizeV').textContent=c.size+' px';U.$('#stGap').value=String(c.gap);U.$('#stGapV').textContent=c.gap+' px';
    if(document.activeElement!==U.$('#stAuto'))U.$('#stAuto').value=String(c.autoBelow);
    U.$('#stAutoRow').style.display=c.density==='auto'?'':'none';
  },
  /* ---------- khung soạn thảo ---------- */
  initEditor(){
    const sel=U.$('#fStage');if(!sel)return;const cur=sel.value;
    let h='<option value="">Tự động theo tag</option>';
    for(const t of this.TRACKS)for(const ph of this.PHASES){const sl=this.slots(t.id,ph.id);if(!sl.length)continue;
      h+=`<optgroup label="${U.esc(t.name)} · ${ph.name}">`+sl.map(s=>`<option value="${t.id}:${s.id}">${U.esc(s.name)}</option>`).join('')+'</optgroup>';}
    sel.innerHTML=h;sel.value=cur;
    sel.onchange=()=>{Editor.stage=sel.value;this.refreshEditorAuto();Editor.onChange();};
  },
  refreshEditorAuto(){
    const el=U.$('#fStageAuto');if(!el||!U.$('#fStage'))return;
    const n=Data.notes.find(x=>x.id===Editor.id);
    const tags=U.splitTags?U.splitTags(U.$('#fTags')?.value??''):[];
    const probe={...(n||{title:U.$('#fTitle')?.value||'',group:'',tags:[]}),tags:(Editor.tags&&Array.isArray(Editor.tags))?Editor.tags:(n?.tags||tags),stage:Editor.stage||''};
    const r=this.of(probe);el.innerHTML=r.stage?`<i class="en-dot" style="background:${r.color}"></i>${U.esc(r.label)}${r.src==='manual'?' (gán tay)':' (theo tag)'}`:'Chưa có tag loại hồ sơ: thêm tag (vd TTKHTh, QĐKHTh, Ký HĐ) hoặc chọn thủ công';
  }
};
/* ---------- nối vào app ---------- */
Stage.cfg=Stage.normalize(null);
Timeline.ox=8;
Timeline.micro=function(){return Stage.micro();};
{const dp=Timeline.displayProfile.bind(Timeline);
 Timeline.displayProfile=function(){const p=dp(),m=Stage.micro();return m?{...p,level:0,w:m.size,h:m.size,font:7,title:1,content:0,meta:false,tags:0,compact:true}:p;};}
{const rb=Timeline.rebuild.bind(Timeline);Timeline.rebuild=function(){Stage.prepare();Stage.syncDom();const m=Stage.micro();this.ox=m?-Math.round(m.size/2):8;return rb();};}
{const rv=Timeline.renderVisible.bind(Timeline);Timeline.renderVisible=function(){const r=rv();try{Stage.paint();Stage.syncLegend();}catch(e){console.warn('Stage.paint',e);}return r;};}
{const san=Data.sanitize.bind(Data);Data.sanitize=function(n){const a=san(n);if(Stage.STAGE_RE.test(n?.stage||''))a.stage=n.stage;return a;};}
Editor.stage='';
{const open=Editor.open.bind(Editor),nw=Editor.new.bind(Editor);
 Editor.open=function(...a){const ok=open(...a);if(ok){const n=Data.notes.find(x=>x.id===this.id);this.stage=n?.stage||'';const s=U.$('#fStage');if(s)s.value=this.stage;this.snapshot=this.serialize();Stage.refreshEditorAuto();this.onChange();}return ok;};
 Editor.new=function(){this.stage='';const s=U.$('#fStage');if(s)s.value='';const r=nw();Stage.refreshEditorAuto();return r;};}
{const init=App.init.bind(App);App.init=function(){init();try{Stage.init();Timeline.rebuild();}catch(e){console.error('Stage.init',e);}};}
{const ap=Appearance.apply.bind(Appearance);Appearance.apply=function(...a){Stage.version++;Stage._idx=null;return ap(...a);};}
/* Dữ liệu thay đổi (nhập, Excel Live, sửa tag…) → làm mới chỉ số tag */
{const rf=App.refresh.bind(App);App.refresh=function(...a){Stage._idx=null;Stage.version++;const r=rf(...a);try{if(U.$('#stageOverlay')?.classList.contains('open'))Stage.render();}catch{}return r;};}
{const rt=Editor.renderTags.bind(Editor);Editor.renderTags=function(...a){const r=rt(...a);try{Stage.refreshEditorAuto();}catch{}return r;};}
