/* ========================= Stage (PR-02a) =========================
   1) Màu hình thoi theo GIAI ĐOẠN dự án: hai nhánh Tư vấn / Xây lắp (+ Chung), mỗi nhánh có hai chặng:
        "Chọn thầu → Hợp đồng": QĐ duyệt nhiệm vụ KS-TK (Tư vấn) | QĐ duyệt TKDT (Xây lắp) → KHT → TBMT/HSMT → Mở thầu
                                → Đánh giá HSDT → KQ lựa chọn nhà thầu → Hợp đồng      (nhạt → đậm, Hợp đồng đậm nhất)
        "Thực hiện hợp đồng":   Phụ lục → Xuất/nhập kho → Nghiệm thu → Nghiệm thu hoàn thành → Thanh toán → Quyết toán → Bảo hành
   Nhận diện bằng từ khóa trên tiêu đề (rồi tag/nhóm), sửa được; nhánh (Tư vấn/Xây lắp) lấy từ chính note,
   nếu không có thì theo đa số của cùng Group/Swimlane. Gán tay: note.stage = "<nhánh>:<giai đoạn>" (vd "xl:c7").
   2) Mật độ: Chuẩn | Tự động (thu nhỏ quá ngưỡng thì chỉ còn hình thoi) | Luôn chỉ hình thoi, kích thước và khoảng cách chỉnh được.
   Cài đặt lưu riêng (Store pref hoặc localStorage), không đổi schema dữ liệu; chỉ thêm note.stage khi gán tay.
*/
const Stage={
  KEY:'t17timeline_stage_v1',
  TRACKS:[{id:'tv',name:'Tư vấn'},{id:'xl',name:'Xây lắp'},{id:'ch',name:'Chung / khác'}],
  PHASES:[{id:'pre',name:'Chọn thầu → Hợp đồng'},{id:'post',name:'Thực hiện hợp đồng'}],
  /* Thứ tự khai báo = thứ tự "sâu dần" trong từng chặng (idx 0..6). */
  STAGES:[
    {id:'s1tv',phase:'pre',idx:0,only:'tv',name:'QĐ duyệt nhiệm vụ KS, thiết kế',short:'NV KS-TK',kw:['nhiem vu khao sat','nhiem vu thiet ke','nhiem vu tu van','duyet nhiem vu','nhiem vu']},
    {id:'s1xl',phase:'pre',idx:0,only:'xl',name:'QĐ duyệt TKDT',short:'TKDT',kw:['tkdt','thiet ke du toan','thiet ke bvtc','thiet ke ban ve thi cong','du toan','thiet ke ky thuat','ho so thiet ke']},
    {id:'c2',phase:'pre',idx:1,name:'QĐ duyệt KH lựa chọn nhà thầu (KHT)',short:'KHT',kw:['ke hoach lua chon nha thau','khlcnt','kht','ke hoach thau','ke hoach lcnt','ke hoach dau thau']},
    {id:'c3',phase:'pre',idx:2,name:'Thông báo mời thầu / HSMT',short:'TBMT/HSMT',kw:['moi thau','hsmt','tbmt','e-tbmt','phat hanh ho so','dang tai thong bao']},
    {id:'c4',phase:'pre',idx:3,name:'Đóng/mở thầu',short:'Mở thầu',kw:['mo thau','dong thau','nop ho so','hsdt']},
    {id:'c5',phase:'pre',idx:4,name:'Đánh giá HSDT',short:'Đánh giá',kw:['danh gia','xet thau','thuong thao']},
    {id:'c6',phase:'pre',idx:5,name:'QĐ phê duyệt KQ lựa chọn nhà thầu',short:'KQLCNT',kw:['ket qua lua chon nha thau','kqlcnt','ket qua lcnt','ket qua dau thau','phe duyet ket qua','trung thau','thong bao ket qua']},
    {id:'c7',phase:'pre',idx:6,name:'Hợp đồng',short:'Hợp đồng',kw:['hop dong','hd','ky ket']},
    {id:'p1',phase:'post',idx:0,name:'Phụ lục / điều chỉnh hợp đồng',short:'Phụ lục',kw:['phu luc','dieu chinh hop dong','bo sung hop dong','dieu chinh tien do']},
    {id:'p2',phase:'post',idx:1,name:'Xuất / nhập kho vật tư',short:'Xuất nhập kho',kw:['xuat kho','nhap kho','xuat nhap kho','phieu xuat','phieu nhap','cap vat tu','vat tu a cap','nhap vat tu','xuat vat tu','nhap thiet bi']},
    {id:'p3',phase:'post',idx:2,name:'Nghiệm thu (giai đoạn, khối lượng)',short:'Nghiệm thu',kw:['nghiem thu','khoi luong']},
    {id:'p4',phase:'post',idx:3,name:'Nghiệm thu hoàn thành',short:'NT hoàn thành',kw:['nghiem thu hoan thanh','hoan thanh cong trinh','nghiem thu dua vao','nghiem thu tong the','ban giao dua vao su dung']},
    {id:'p5',phase:'post',idx:4,name:'Thanh toán',short:'Thanh toán',kw:['thanh toan','tam ung']},
    {id:'p6',phase:'post',idx:5,name:'Quyết toán / thanh lý',short:'Quyết toán',kw:['quyet toan','thanh ly']},
    {id:'p7',phase:'post',idx:6,name:'Bảo hành',short:'Bảo hành',kw:['bao hanh']}
  ],
  TRACK_KW:{tv:['tu van','khao sat','nhiem vu','giam sat','tvgs'],xl:['xay lap','thi cong','tkdt','du toan','xay dung','bvtc']},
  PALETTES:[
    {id:'xd-cam',name:'Xanh dương – Cam',c:{tv_pre:'#1d4f91',tv_post:'#0f8f8f',xl_pre:'#c2570c',xl_post:'#2f855a',ch_pre:'#5f6b7a',ch_post:'#7c8794'}},
    {id:'tim-luc',name:'Tím – Xanh lá',c:{tv_pre:'#5b3fa8',tv_post:'#b0378a',xl_pre:'#2f7d32',xl_post:'#a3761a',ch_pre:'#5f6b7a',ch_post:'#7c8794'}},
    {id:'mu-mau',name:'Thân thiện mù màu (Okabe–Ito)',c:{tv_pre:'#0072b2',tv_post:'#cc79a7',xl_pre:'#d55e00',xl_post:'#009e73',ch_pre:'#666666',ch_post:'#8a8a8a'}},
    {id:'do-xanh',name:'Navy – Đỏ gạch (in đen trắng)',c:{tv_pre:'#14365d',tv_post:'#4a6fa5',xl_pre:'#9b1c1c',xl_post:'#6b4423',ch_pre:'#444b55',ch_post:'#6b7380'}},
    {id:'toi-gian',name:'Tối giản xanh – xám',c:{tv_pre:'#2b6cb0',tv_post:'#4299a8',xl_pre:'#4a5568',xl_post:'#718096',ch_pre:'#8a94a3',ch_post:'#a3acb8'}}
  ],
  defaults:{colorByStage:false,paletteId:'auto',custom:null,depthMin:.28,density:'normal',size:12,gap:2,autoBelow:.75,legend:true,kw:{},trackKw:{}},
  cfg:null,version:1,_c:new WeakMap(),_group:new Map(),_kwc:null,
  fold:s=>Entity.fold(s),
  /* ---------- cài đặt ---------- */
  normalize(x){
    x=x&&typeof x==='object'?x:{};const d=this.defaults,o={...d,kw:{},trackKw:{},custom:null};
    for(const k of['colorByStage','legend'])if(typeof x[k]==='boolean')o[k]=x[k];
    if(['normal','auto','micro'].includes(x.density))o.density=x.density;
    const num=(k,lo,hi)=>{if(typeof x[k]==='number'&&Number.isFinite(x[k]))o[k]=U.clamp(x[k],lo,hi);};
    num('depthMin',.05,.7);num('size',6,20);num('gap',0,10);num('autoBelow',.05,8);
    o.size=Math.round(o.size);o.gap=Math.round(o.gap);
    const ids=new Set(this.PALETTES.map(p=>p.id));
    o.paletteId=(x.paletteId==='auto'||x.paletteId==='custom'||ids.has(x.paletteId))?x.paletteId:'auto';
    if(x.custom&&typeof x.custom==='object'){const base=this.PALETTES[0].c,c={};for(const k of Object.keys(base))c[k]=U.normalizeHex(x.custom[k],base[k]);o.custom=c;}
    if(o.paletteId==='custom'&&!o.custom)o.paletteId='auto';
    const stIds=new Set(this.STAGES.map(s=>s.id));
    for(const [k,v] of Object.entries(x.kw||{}))if(stIds.has(k)&&Array.isArray(v))o.kw[k]=v.map(s=>String(s).trim().slice(0,60)).filter(Boolean).slice(0,40);
    for(const t of['tv','xl'])if(Array.isArray(x.trackKw?.[t]))o.trackKw[t]=x.trackKw[t].map(s=>String(s).trim().slice(0,60)).filter(Boolean).slice(0,40);
    return o;
  },
  load(){let x=null;try{x=Store.mode==='file'?Store.prefGet(this.KEY):JSON.parse(localStorage.getItem(this.KEY)||'null');}catch{}this.cfg=this.normalize(x);},
  save(){if(Store.readOnly||!Instance.owner)return;try{if(Store.mode==='file')Store.prefSet(this.KEY,this.cfg);else localStorage.setItem(this.KEY,JSON.stringify(this.cfg));}catch(e){U.toast('Không lưu được cài đặt giai đoạn: '+e.message);}},
  /* ---------- màu ---------- */
  isDark(){try{return Appearance.active()&&Portable.luminance(Appearance.palette()[1])<.4;}catch{return false;}},
  themePaletteId(){return 'xd-cam';},
  paletteColors(){
    const c=this.cfg;if(c.paletteId==='custom'&&c.custom)return c.custom;
    const id=c.paletteId==='auto'?this.themePaletteId():c.paletteId;
    return (this.PALETTES.find(p=>p.id===id)||this.PALETTES[0]).c;
  },
  paletteName(){const c=this.cfg;if(c.paletteId==='custom')return'Tùy chỉnh';const id=c.paletteId==='auto'?this.themePaletteId():c.paletteId;return(this.PALETTES.find(p=>p.id===id)||this.PALETTES[0]).name;},
  mix(a,b,t){return Appearance.mix(a,b,t);},
  /* t = 0 (nông, nhạt) … 1 (sâu, đậm) */
  color(track,phase,t){
    const base=this.paletteColors()[`${track}_${phase}`]||'#6b7280',dark=this.isDark();
    const bg=dark?Appearance.palette()[1]:'#ffffff',deep=dark?this.mix(base,'#ffffff',.38):base,m=this.cfg.depthMin+(1-this.cfg.depthMin)*U.clamp(t,0,1);
    return this.mix(bg,deep,m);
  },
  unclassifiedColor(){const dark=this.isDark(),bg=dark?Appearance.palette()[1]:'#ffffff';return this.mix(bg,this.paletteColors().ch_pre,.35);},
  stageOf(id){return this.STAGES.find(s=>s.id===id)||null;},
  /* các giai đoạn hiển thị của một (nhánh, chặng): 7 ô, mỗi ô một giai đoạn */
  slots(track,phase){
    return this.STAGES.filter(s=>s.phase===phase&&(!s.only||s.only===track||(track==='ch'&&s.only==='xl')));
  },
  /* ---------- nhận diện ---------- */
  compiled(){
    if(this._kwc&&this._kwc.v===this.version)return this._kwc;
    const mk=list=>list.map(k=>{const f=this.fold(k);return f?{k:f,re:f.length<=3?new RegExp('(^|[^a-z0-9])'+f.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^a-z0-9]|$)'):null}:null;}).filter(Boolean);
    const stages=new Map(),tracks={};
    for(const s of this.STAGES)stages.set(s.id,mk(this.cfg.kw[s.id]||s.kw));
    for(const t of['tv','xl'])tracks[t]=mk(this.cfg.trackKw[t]||this.TRACK_KW[t]);
    /* Duyệt từ giai đoạn sâu → nông để cụm từ cụ thể ("nghiệm thu hoàn thành") thắng cụm chung ("nghiệm thu"). */
    const order=[...this.STAGES.filter(s=>s.phase==='post').reverse(),...this.STAGES.filter(s=>s.phase==='pre').reverse()];
    return this._kwc={v:this.version,stages,tracks,order};
  },
  hit(ft,list){let n=0;for(const e of list)if(e.re?e.re.test(ft):ft.includes(e.k))n++;return n;},
  matchStage(text,track){
    const C=this.compiled(),ft=this.fold(text);if(!ft)return null;
    for(const s of C.order){
      if(s.only&&track&&track!=='ch'&&s.only!==track)continue;
      if(this.hit(ft,C.stages.get(s.id)))return s.id;
    }
    return null;
  },
  entry(n){
    const sig=n.title+'\u0001'+n.group+'\u0001'+n.tags.join(',')+'\u0001'+(n.content?n.content.length:0);
    let e=this._c.get(n);
    if(!e||e.sig!==sig||e.v!==this.version){
      const C=this.compiled(),ft=this.fold(n.title+' '+n.tags.join(' ')+' '+n.group+' '+String(n.content||'').slice(0,200)),tv=this.hit(ft,C.tracks.tv),xl=this.hit(ft,C.tracks.xl);
      e={sig,v:this.version,own:tv>xl?'tv':xl>tv?'xl':null,res:null,rt:null};this._c.set(n,e);
    }
    return e;
  },
  /* Gom nhánh theo Group/Swimlane (đa số). Gọi đầu mỗi lần rebuild. */
  prepare(){
    const votes=new Map();
    for(const n of Data.notes){const o=this.entry(n).own;if(!o)continue;const g=n.group||'';let v=votes.get(g);if(!v)votes.set(g,v={tv:0,xl:0});v[o]++;}
    this._group=new Map();for(const [g,v] of votes)if(v.tv!==v.xl)this._group.set(g,v.tv>v.xl?'tv':'xl');
  },
  of(n){
    const e=this.entry(n),man=/^(tv|xl|ch):(s1tv|s1xl|c[2-7]|p[1-7])$/.test(n.stage||'')?n.stage:'',track=man?man.split(':')[0]:(e.own||this._group.get(n.group||'')||'ch');
    const key=man+'|'+track;
    if(e.res&&e.rt===key)return e.res;
    let sid=man?man.split(':')[1]:(this.matchStage(n.title,track)||this.matchStage(n.tags.join(' ')+' '+n.group,track)),res;
    if(sid&&!man){const s=this.stageOf(sid);if(s.only&&s.only!==track&&track!=='ch')sid=null;}
    const st=sid?this.stageOf(sid):null;
    if(st){
      if(st.only&&track==='ch')track=st.only;   /* không rõ nhánh nhưng giai đoạn đầu chỉ có ở một nhánh */
      const t=st.idx/6,tr=this.TRACKS.find(x=>x.id===track);
      res={track,phase:st.phase,stage:st.id,t,color:this.color(track,st.phase,t),label:`${tr.name} · ${st.name}`,src:man?'manual':'auto'};
    }else res={track,phase:null,stage:null,t:0,color:this.unclassifiedColor(),label:'Chưa phân loại giai đoạn',src:'none'};
    e.res=res;e.rt=key;return res;
  },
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
  /* ---------- chú giải ---------- */
  stats(){
    const out=new Map();let none=0;
    for(const n of Data.notes){const r=this.of(n);if(!r.stage){none++;continue;}const k=r.track+':'+r.stage;out.set(k,(out.get(k)||0)+1);}
    return{counts:out,none,total:Data.notes.length};
  },
  legendHtml(){
    const used=new Set();for(const it of Timeline.layout){const r=this.of(it.n);if(r.stage)used.add(r.track+':'+r.phase);}
    const rows=[];
    for(const t of this.TRACKS)for(const ph of this.PHASES){
      if(!used.has(t.id+':'+ph.id))continue;const sl=this.slots(t.id,ph.id);
      rows.push(`<div class="sl-row"><span class="sl-name">${U.esc(t.name)} · ${ph.id==='pre'?'Chọn thầu':'Thực hiện HĐ'}</span><span class="sl-ramp">${sl.map(s=>`<i title="${U.esc(s.name)}" style="background:${this.color(t.id,ph.id,s.idx/6)}"></i>`).join('')}</span><span class="sl-ends">${U.esc(sl[0].short)} → ${U.esc(sl[sl.length-1].short)}</span></div>`);
    }
    return rows.join('');
  },
  syncLegend(){
    const el=U.$('#stageLegend');if(!el)return;
    const on=this.cfg.colorByStage&&this.cfg.legend&&(this.micro()||document.body.dataset.nodeStyle==='diamond');
    const html=on?this.legendHtml():'';el.innerHTML=html?`<b>Giai đoạn</b>${html}<span class="sl-note">nhạt → đậm: nông → sâu</span>`:'';el.hidden=!html;
  },
  /* ---------- hộp thoại ---------- */
  init(){
    this.load();this.initTip();
    const ov=U.$('#stageOverlay');if(!ov)return;
    U.$('#btnStages').onclick=()=>this.open();U.$('#stageClose').onclick=()=>this.close();
    ov.onclick=e=>{if(e.target===ov)this.close();};
    const set=(k,v)=>{this.cfg[k]=v;this.changed(k==='density'||k==='size'||k==='gap'||k==='autoBelow');};
    U.$('#stColor').onchange=e=>{set('colorByStage',e.target.checked);if(e.target.checked)this.ensureDiamond();};
    U.$('#stLegend').onchange=e=>set('legend',e.target.checked);
    U.$('#stPalette').onchange=e=>{const v=e.target.value;this.cfg.paletteId=v;if(v!=='custom')this.cfg.custom=this.cfg.custom;this.changed();};
    U.$('#stDepth').oninput=e=>{this.cfg.depthMin=(+e.target.value)/100;this.changed();};
    U.$('#stDensity').onchange=e=>{set('density',e.target.value);if(e.target.value!=='normal')this.ensureDiamond();};
    U.$('#stSize').oninput=e=>set('size',+e.target.value);U.$('#stGap').oninput=e=>set('gap',+e.target.value);
    U.$('#stAuto').onchange=e=>{const v=parseFloat(String(e.target.value).replace(',','.'));if(Number.isFinite(v))set('autoBelow',U.clamp(v,.05,8));};
    U.$('#stageRamps').addEventListener('input',e=>{const i=e.target.closest('input[type=color][data-key]');if(!i)return;this.editColor(i.dataset.key,i.value);});
    U.$('#stageKwBody').addEventListener('change',e=>{
      const t=e.target.closest('textarea[data-kw]');if(!t)return;const list=t.value.split(/[,\n;]/).map(s=>s.trim()).filter(Boolean),id=t.dataset.kw;
      if(id.startsWith('track:'))this.cfg.trackKw[id.slice(6)]=list;else this.cfg.kw[id]=list;this.changed();
    });
    U.$('#stageKwBody').addEventListener('click',e=>{const b=e.target.closest('[data-reset]');if(!b)return;const id=b.dataset.reset;if(id==='all'){this.cfg.kw={};this.cfg.trackKw={};}else if(id.startsWith('track:'))delete this.cfg.trackKw[id.slice(6)];else delete this.cfg.kw[id];this.changed();});
    U.$('#stKwReset').onclick=()=>{this.cfg.kw={};this.cfg.trackKw={};this.changed();};
    U.$('#stReset').onclick=()=>{if(!confirm('Đặt lại toàn bộ cài đặt giai đoạn và mật độ về mặc định?'))return;this.cfg=this.normalize(null);this.changed(true);};
    const ds=U.$('#densitySel');if(ds){ds.onchange=()=>{this.cfg.density=ds.value;if(ds.value!=='normal')this.ensureDiamond();this.changed(true);};}
    this.syncDom();this.initEditor();this.syncToolbar();
  },
  ensureDiamond(){if(!Appearance.cfg.enabled||Appearance.cfg.style!=='diamond'){Appearance.cfg=Appearance.normalize({...Appearance.cfg,enabled:true,style:'diamond'});Appearance.apply();U.toast('Đã bật giao diện toàn cục, kiểu node Hình thoi');}},
  editColor(key,hex){
    if(this.cfg.paletteId!=='custom'||!this.cfg.custom){this.cfg.custom={...this.paletteColors()};this.cfg.paletteId='custom';}
    this.cfg.custom[key]=U.normalizeHex(hex,this.cfg.custom[key]);this.changed(false,true);
  },
  open(){U.$('#stageOverlay').classList.add('open');this.render();},
  close(){U.$('#stageOverlay').classList.remove('open');},
  changed(relayout=false,keepDialog=false){
    this.version++;this._kwc=null;this.save();this.syncToolbar();
    if(U.$('#stageOverlay').classList.contains('open'))this.render(keepDialog);
    if(Timeline.vp){if(relayout)Timeline.rebuild();else Timeline.renderVisible();}
    this.refreshEditorAuto();
  },
  syncToolbar(){const ds=U.$('#densitySel');if(ds)ds.value=this.cfg.density;},
  render(keepRamps=false){
    const c=this.cfg;
    U.$('#stColor').checked=c.colorByStage;U.$('#stLegend').checked=c.legend;
    U.$('#stPalette').innerHTML=`<option value="auto"${c.paletteId==='auto'?' selected':''}>Theo theme (${U.esc(this.PALETTES.find(p=>p.id===this.themePaletteId()).name)})</option>`+this.PALETTES.map(p=>`<option value="${p.id}"${c.paletteId===p.id?' selected':''}>${U.esc(p.name)}</option>`).join('')+(c.custom?`<option value="custom"${c.paletteId==='custom'?' selected':''}>Tùy chỉnh</option>`:'');
    U.$('#stDepth').value=String(Math.round(c.depthMin*100));U.$('#stDepthV').textContent=Math.round(c.depthMin*100)+'%';
    U.$('#stDensity').value=c.density;U.$('#stSize').value=String(c.size);U.$('#stSizeV').textContent=c.size+' px';U.$('#stGap').value=String(c.gap);U.$('#stGapV').textContent=c.gap+' px';
    if(document.activeElement!==U.$('#stAuto'))U.$('#stAuto').value=String(c.autoBelow);
    U.$('#stAutoRow').style.display=c.density==='auto'?'':'none';
    const pal=this.paletteColors(),cell=(t,ph,s)=>`<div class="st-cell" title="${U.esc(s.name)}"><i style="background:${this.color(t.id,ph.id,s.idx/6)}"></i><span>${U.esc(s.short)}</span></div>`;
    U.$('#stageRamps').innerHTML=this.TRACKS.map(t=>this.PHASES.map(ph=>{
      const key=`${t.id}_${ph.id}`;
      return `<div class="st-row"><div class="st-label"><b>${U.esc(t.name)}</b> <span class="muted">${U.esc(ph.name)}</span></div><input type="color" data-key="${key}" value="${pal[key]}" title="Màu đậm nhất của hàng này"><div class="st-ramp">${this.slots(t.id,ph.id).map(s=>cell(t,ph,s)).join('')}</div></div>`;}).join('')).join('');
    const st=this.stats();
    U.$('#stageStats').innerHTML=this.TRACKS.map(t=>{const tot=[...st.counts].filter(([k])=>k.startsWith(t.id+':')).reduce((s,[,v])=>s+v,0);return tot?`<span class="st-chip"><b>${U.esc(t.name)}</b> ${tot}</span>`:'';}).join('')+`<span class="st-chip warn"><b>Chưa phân loại</b> ${st.none}</span><span class="muted">/ ${st.total} note</span>`;
    const un=Data.notes.filter(n=>!this.of(n).stage).slice(0,8);
    U.$('#stageUnk').innerHTML=un.length?'Ví dụ chưa nhận diện: '+un.map(n=>`<a href="#" data-note="${U.esc(n.id)}">${U.esc(n.title)}</a>`).join(' · ')+'. Gán tay trong khung soạn thảo (mục Giai đoạn dự án) hoặc thêm từ khóa bên dưới.':'';
    U.$('#stageUnk').onclick=e=>{const a=e.target.closest('a[data-note]');if(!a)return;e.preventDefault();this.close();Timeline.focusNote(a.dataset.note,true);};
    const kwRow=(id,name,list,isTrack)=>`<tr><td><b>${U.esc(name)}</b></td><td><textarea rows="2" data-kw="${id}">${U.esc(list.join(', '))}</textarea></td><td><button class="btn small" data-reset="${id}">Mặc định</button></td></tr>`;
    U.$('#stageKwBody').innerHTML=this.TRACKS.filter(t=>t.id!=='ch').map(t=>kwRow('track:'+t.id,`Nhánh ${t.name}`,c.trackKw[t.id]||this.TRACK_KW[t.id])).join('')+this.STAGES.map(s=>kwRow(s.id,(s.phase==='pre'?'Chọn thầu · ':'Thực hiện · ')+s.name,c.kw[s.id]||s.kw)).join('');
  },
  /* ---------- khung soạn thảo ---------- */
  initEditor(){
    const sel=U.$('#fStage');if(!sel)return;
    let h='<option value="">Tự động theo tiêu đề</option>';
    for(const t of this.TRACKS)for(const ph of this.PHASES){
      h+=`<optgroup label="${U.esc(t.name)} · ${ph.id==='pre'?'Chọn thầu → Hợp đồng':'Thực hiện hợp đồng'}">`+this.slots(t.id,ph.id).map(s=>`<option value="${t.id}:${s.id}">${U.esc(s.name)}</option>`).join('')+'</optgroup>';
    }
    sel.innerHTML=h;
    sel.onchange=()=>{Editor.stage=sel.value;this.refreshEditorAuto();Editor.onChange();};
  },
  refreshEditorAuto(){
    const el=U.$('#fStageAuto');if(!el||!U.$('#fStage'))return;
    const n=Data.notes.find(x=>x.id===Editor.id);
    if(!n){el.textContent='';return;}
    const r=this.of({...n,stage:Editor.stage||''});el.innerHTML=r.stage?`<i class="en-dot" style="background:${r.color}"></i>${U.esc(r.label)}${r.src==='manual'?' (gán tay)':''}`:'Chưa nhận diện được: chọn thủ công hoặc thêm từ khóa';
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
{const san=Data.sanitize.bind(Data);Data.sanitize=function(n){const a=san(n);if(/^(tv|xl|ch):(s1tv|s1xl|c[2-7]|p[1-7])$/.test(n?.stage||''))a.stage=n.stage;return a;};}
Editor.stage='';
{const open=Editor.open.bind(Editor),nw=Editor.new.bind(Editor);
 Editor.open=function(...a){const ok=open(...a);if(ok){const n=Data.notes.find(x=>x.id===this.id);this.stage=n?.stage||'';const s=U.$('#fStage');if(s)s.value=this.stage;this.snapshot=this.serialize();Stage.refreshEditorAuto();this.onChange();}return ok;};
 Editor.new=function(){this.stage='';const s=U.$('#fStage');if(s)s.value='';const r=nw();Stage.refreshEditorAuto();return r;};}
{const init=App.init.bind(App);App.init=function(){init();try{Stage.init();Timeline.rebuild();}catch(e){console.error('Stage.init',e);}};}
{const ap=Appearance.apply.bind(Appearance);Appearance.apply=function(...a){Stage.version++;Stage._kwc=null;return ap(...a);};}
