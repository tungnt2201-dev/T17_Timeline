(()=>{"use strict";
/* ========================= Utilities ========================= */
/*@worker:begin*/
const U={
  $:s=>document.querySelector(s),
  esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));},
  uuid(){return globalThis.crypto?.randomUUID?.()||`n_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,10)}`;},
  clamp(v,a,b){return Math.max(a,Math.min(b,v));},
  pad(n){return String(n).padStart(2,"0");},
  nowString(){const d=new Date();return `${this.pad(d.getHours())}:${this.pad(d.getMinutes())} ${this.pad(d.getDate())}/${this.pad(d.getMonth()+1)}/${d.getFullYear()}`;},
  defaultDate(){return "01/01/1990";},
  defaultCreated(){return "00:00 01/01/1990";},
  excelSerialParts(v){const n=Number(v);if(!Number.isFinite(n))return null;const ms=Math.round(n*86400000),d=new Date(Date.UTC(1899,11,30)+ms);return{y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate(),H:d.getUTCHours(),M:d.getUTCMinutes(),S:d.getUTCSeconds()};},
  normalizeCreated(v){if(v===null||v===undefined||String(v).trim()==="")return this.defaultCreated();if(typeof v==="number"){let p=null;if(globalThis.XLSX?.SSF)p=XLSX.SSF.parse_date_code(v);p=p||this.excelSerialParts(v);if(p)return `${this.pad(p.H||0)}:${this.pad(p.M||0)} ${this.pad(p.d)}/${this.pad(p.m)}/${p.y}`;}if(v instanceof Date&&!isNaN(v))return `${this.pad(v.getHours())}:${this.pad(v.getMinutes())} ${this.pad(v.getDate())}/${this.pad(v.getMonth()+1)}/${v.getFullYear()}`;const s=String(v).trim();let m=s.match(/^(\d{1,2}):(\d{2})\s+(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m){const hh=+m[1],mi=+m[2],d=new Date(+m[5],+m[4]-1,+m[3]);if(hh<24&&mi<60&&d.getFullYear()==+m[5]&&d.getMonth()==+m[4]-1&&d.getDate()==+m[3])return `${this.pad(hh)}:${this.pad(mi)} ${this.pad(+m[3])}/${this.pad(+m[4])}/${m[5]}`;}const d=this.parseDate(s);if(d)return `00:00 ${this.fmtDate(d)}`;return null;},
  parseDate(v){if(v instanceof Date&&!isNaN(v))return new Date(v.getFullYear(),v.getMonth(),v.getDate());if(typeof v!=="string")return null;const s=v.trim();let m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m){const d=new Date(+m[3],+m[2]-1,+m[1]);return d.getFullYear()==+m[3]&&d.getMonth()==+m[2]-1&&d.getDate()==+m[1]?d:null;}m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(m){const d=new Date(+m[1],+m[2]-1,+m[3]);return d.getFullYear()==+m[1]&&d.getMonth()==+m[2]-1&&d.getDate()==+m[3]?d:null;}return null;},
  fmtDate(d){return d?`${this.pad(d.getDate())}/${this.pad(d.getMonth()+1)}/${d.getFullYear()}`:"";},
  normalizeImportedDate(v){if(v===null||v===undefined||v==="")return this.defaultDate();if(typeof v==="number"){let p=null;if(globalThis.XLSX?.SSF)p=XLSX.SSF.parse_date_code(v);p=p||this.excelSerialParts(v);if(p)return `${this.pad(p.d)}/${this.pad(p.m)}/${p.y}`;}const d=this.parseDate(v);return d?this.fmtDate(d):String(v).trim();},
  dayDiff(a,b){return (a-b)/86400000;},
  workDiff(a,b,hol){const sign=a>=b?1:-1,from=sign>0?b:a,to=sign>0?a:b;const d=new Date(from.getFullYear(),from.getMonth(),from.getDate());let n=0,guard=0;while(d<to&&guard++<40000){d.setDate(d.getDate()+1);const w=d.getDay();if(w!==0&&w!==6&&!hol.has(this.fmtDate(d)))n++;}return sign*n;},
  icon(name){return `<svg class="ic"><use href="#i-${name}"/></svg>`;},
  isPlaceholderDate(v){const s=String(v??"").trim();return !s||s===this.defaultDate();},
  splitTags(v){if(Array.isArray(v))return [...new Set(v.map(x=>String(x).trim()).filter(Boolean))];return [...new Set(String(v??"").split(",").map(x=>x.trim()).filter(Boolean))];},
  normalizeHex(v,fallback){const s=String(v??"").trim();return /^#[0-9a-f]{6}$/i.test(s)?s.toLowerCase():fallback;},
  cleanWindowsPath(v){let s=String(v??"").trim().replace(/^['"]|['"]$/g,"");if(/^file:\/\//i.test(s)){try{s=decodeURIComponent(new URL(s).pathname).replace(/^\/([A-Za-z]:)/,"$1");}catch{}}if(/^[A-Za-z]:\//.test(s))s=s.replace(/\//g,"\\");return s;},
  isWindowsPath(v){const s=this.cleanWindowsPath(v);return /^[A-Za-z]:[\\/]/.test(s)||/^\\\\[^\\]+\\[^\\]+/.test(s);},
  explorerHref(v){const s=this.cleanWindowsPath(v);return `t17folder://open?path=${encodeURIComponent(s)}&v=2`;},
  normalizeHref(v){let s=String(v??"").trim();if(!s)return "";if(this.isWindowsPath(s))return this.explorerHref(s);if(/^[a-z][a-z0-9+.-]*:/i.test(s))return s.replace(/ /g,"%20");return s.replace(/ /g,"%20");},
  isNative(){return !!(globalThis.Neutralino&&typeof Store!=="undefined"&&Store.native);},
  /* v3.15p — chỉ mở đường dẫn/URL an toàn. Không ghép chuỗi tùy ý vào cmd.exe. */
  unsafePathChars:/[\x00-\x1f\x7f"%<>|*?]/,
  blockedExt:/\.(exe|com|bat|cmd|ps1|psm1|psd1|vbs|vbe|js|jse|wsf|wsh|msi|msp|mst|scr|pif|cpl|hta|lnk|reg|jar|inf|scf|url|appref-ms|application|gadget|msc|ws|sct|chm|dll|ocx|sys|drv)$/i,
  safeUrl(v){const s=String(v??"").trim();if(!/^(https?:\/\/|mailto:)/i.test(s))return "";try{const u=new URL(s);return /^(https?:|mailto:)$/.test(u.protocol)?u.href:"";}catch{return "";}},
  safeLocalPath(v){const s=String(v??"").trim();if(!s||s.length>1024||this.unsafePathChars.test(s.replace(/^[A-Za-z]:/,"").replace(/^\\\\\?\\/,"")))return "";return s;},
  async openNative(target,isPath=true){
    const N=globalThis.Neutralino;let t=String(target||"").trim();if(!t)return;
    try{
      if(isPath){const p=this.safeLocalPath(t);if(!p){alert(`Đường dẫn chứa ký tự không được phép, không mở:\n${t}`);return;}if(this.blockedExt.test(p.replace(/[\\/]+$/,""))){await this.runExplorer(p,true);return;}await N.os.open(p);return;}
      const u=this.safeUrl(t);if(!u){alert(`Chỉ mở liên kết http, https hoặc mailto.\nĐã chặn: ${t}`);return;}
      await N.os.open(u);
    }catch(e){alert(`Không mở được:\n${t}\n\n${e?.message||e}`);}
  },
  isRelPath(v){return /^\.{1,2}[\\/]/.test(String(v??"").trim());},
  isLocalPath(v){return this.isWindowsPath(v)||this.isRelPath(v);},
  looksLikeFile(v){return /\.[A-Za-z0-9]{1,6}$/.test(String(v??"").trim().replace(/[\\/]+$/,""));},
  /* đường dẫn tương đối (.\HoSo\Goi41) tính theo thư mục chứa file .exe — tiện khi mang cả bộ hồ sơ + app đi nơi khác */
  resolveLocalPath(v){let s=this.cleanWindowsPath(v);if(this.isRelPath(s)&&typeof Store!=="undefined"){const win=globalThis.NL_OS==="Windows",sep=win?"\\":"/",base=Store.displayPath(Store.appDir||""),unc=/^[\\/]{2}/.test(base),abs=!win&&base.startsWith("/");
    const out=[];for(const p of (base+"/"+s).split(/[\\/]+/)){if(!p||p===".")continue;if(p===".."){if(out.length>1)out.pop();continue;}out.push(p);}s=(unc?sep+sep:abs?"/":"")+out.join(sep);}return s;},
  /* Thư mục: os.open (ShellExecute, không qua cmd.exe). Chọn file trong Explorer: explorer.exe /select với đường dẫn đã kiểm tra. */
  async runExplorer(p,select=false){const N=globalThis.Neutralino;let t=this.safeLocalPath(p);if(!t)throw Error("Đường dẫn chứa ký tự không được phép");if(!/^[A-Za-z]:\\?$/.test(t))t=t.replace(/[\\/]+$/,"");if(/^[A-Za-z]:$/.test(t))t+="\\";
    const parent=t.replace(/[\\/][^\\/]*$/,"")||t;
    if(!select&&this.blockedExt.test(t))select=true;
    if(globalThis.NL_OS!=="Windows"){await N.os.open(select?parent:t);return;}
    if(!select&&this.blockedExt.test(t))select=true; /* không bao giờ "mở" file chương trình/script: chỉ chọn trong Explorer */
    if(!select){await N.os.open(t);return;}
    try{await N.os.execCommand(`explorer.exe /select,"${t}"`,{background:true});}catch{await N.os.open(parent);}},
  async openLocalPath(raw,select=false){
    const N=globalThis.Neutralino,p=this.resolveLocalPath(raw);let st=null;
    if(!this.safeLocalPath(p)){alert(`Đường dẫn chứa ký tự không được phép, không mở:\n${p}`);return;}
    try{st=await N.filesystem.getStats(p);}catch{st=null;}
    try{
      if(!st){if(!confirm(`Không tìm thấy:\n${p}\n\nCó thể ổ mạng / VPN chưa kết nối, hoặc thư mục đã bị đổi tên, di chuyển.\nVẫn thử mở bằng Windows Explorer?`))return;await this.runExplorer(p,false);return;}
      if(select||st.isDirectory){await this.runExplorer(p,select&&!st.isDirectory);return;}
      if(this.blockedExt.test(p)){this.toast("File chương trình / script: chỉ hiển thị trong Explorer, không chạy");await this.runExplorer(p,true);return;}
      try{await N.os.open(p);}catch{await this.runExplorer(p,true);}
    }catch(e){alert(`Không mở được:\n${p}\n\n${e?.message||e}`);}
  },
  openContainingFolder(v){const raw=String(v??"").trim();if(!raw)return;if(this.isNative()){this.openLocalPath(raw,true);return;}this.openLink(raw.replace(/[\\/][^\\/]*$/,""));},
  openLink(v){const raw=String(v??"").trim();if(!raw)return;if(this.isNative()){if(this.isLocalPath(raw)){this.openLocalPath(raw);return;}let h=this.normalizeHref(raw);if(!/^[a-z][a-z0-9+.-]*:/i.test(h))h=/^[\w-]+(\.[\w-]+)+(\/|$)/.test(h)?`https://${h}`:h;this.openNative(h,false);return;}if(this.isWindowsPath(raw)){const s=this.cleanWindowsPath(raw);window.location.href=this.explorerHref(s);return;}window.open(this.normalizeHref(raw),"_blank","noopener");},
  lowerBound(arr,x){let lo=0,hi=arr.length;while(lo<hi){const mid=(lo+hi)>>1;if(arr[mid].x<x)lo=mid+1;else hi=mid;}return lo;},
  highlight(v,q){const text=this.esc(v),needle=String(q||"").trim();if(!needle)return text;const re=new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"ig");return text.replace(re,m=>`<mark>${m}</mark>`);},
  saveWorkbook(wb,name){const out=XLSX.write(wb,{bookType:"xlsx",type:"array"});return this.downloadBlob(new Blob([out],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),name);},
  async downloadBlob(blob,name){if(this.isNative())return this.saveNative(blob,name);return this.downloadAnchor(blob,name);},
  async saveNative(blob,name){const N=globalThis.Neutralino,ext=(name.split(".").pop()||"").toLowerCase(),filters=ext==="xlsx"?[{name:"Excel",extensions:["xlsx"]}]:ext==="json"?[{name:"JSON",extensions:["json"]}]:[{name:"Tất cả",extensions:["*"]}];
    let p="";try{const last=Store.prefGet("lastExportDir")||"";p=await N.os.showSaveDialog("Lưu file",{defaultPath:last?`${last}\\${name}`:name,filters});}catch(e){console.warn(e);return this.downloadAnchor(blob,name);}
    if(!p)return;if(!new RegExp(`\\.${ext}$`,"i").test(p))p+=`.${ext}`;
    try{await N.filesystem.writeBinaryFile(p,await blob.arrayBuffer());const d=Store.displayPath(p);Store.prefSet("lastExportDir",d.replace(/[\\/][^\\/]*$/,""));this.toast(`Đã lưu: ${d.split(/[\\/]/).pop()}`);}
    catch(e){alert(`Không lưu được file:\n${p}\n\n${e?.message||e}`);}},
  downloadAnchor(blob,name){const a=document.createElement("a"),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);},
  toast(msg){const e=this.$("#toast");e.textContent=msg;e.classList.add("show");clearTimeout(this._toast);this._toast=setTimeout(()=>e.classList.remove("show"),2200);}
};

/* ========================= Data / Storage ========================= */
/*@include:timecore*/
const Data={
  KEY:"t17timeline_notes_v2",OLD_KEY:"t17timeline_notes_v1",schemaVersion:6,notes:[],relations:[],tagStyles:{},relationTypes:[],rules:[],ruleSettings:{holidays:[]},fieldDefs:[],
  defaultRelationTypes(){return[
    {name:"Căn cứ",verb:"là căn cứ của",color:"#6f88a0",lineStyle:"solid"},
    {name:"Phê duyệt",verb:"phê duyệt",color:"#4f8e6f",lineStyle:"solid"},
    {name:"Thay thế",verb:"thay thế",color:"#b07766",lineStyle:"solid"},
    {name:"Sửa đổi",verb:"sửa đổi",color:"#9a75a8",lineStyle:"dashed"},
    {name:"Bổ sung",verb:"bổ sung",color:"#8f7aa8",lineStyle:"dashed"},
    {name:"Gia hạn",verb:"gia hạn",color:"#b28a55",lineStyle:"dashed"},
    {name:"Hủy bỏ",verb:"hủy bỏ",color:"#b45f5f",lineStyle:"dotted"},
    {name:"Đính chính",verb:"đính chính",color:"#8d7b68",lineStyle:"dotted"},
    {name:"Triển khai",verb:"triển khai/thực hiện",color:"#4f88a8",lineStyle:"solid"},
    {name:"Nghiệm thu",verb:"nghiệm thu",color:"#5d8d7a",lineStyle:"solid"},
    {name:"Thanh toán",verb:"là căn cứ thanh toán cho",color:"#88745e",lineStyle:"solid"},
    {name:"Liên quan",verb:"liên quan đến",color:"#6489a7",lineStyle:"dotted"}
  ];},
  defaultRules(){const R=(name,relTypes,min,max,severity,note="")=>this.sanitizeRule({name,enabled:true,mode:"date",severity,a:{kind:"any"},b:{kind:"any"},relTypes,min,max,unit:"calendar",note});return[
    R("Văn bản căn cứ phải có trước",["Căn cứ","Thanh toán"],null,0,"error","A là căn cứ của B ⇒ Date(A) ≤ Date(B)"),
    R("Phê duyệt không sớm hơn văn bản trình",["Phê duyệt"],0,null,"error","A phê duyệt B ⇒ Date(A) ≥ Date(B)"),
    R("Văn bản điều chỉnh ban hành sau văn bản gốc",["Thay thế","Sửa đổi","Bổ sung","Gia hạn","Hủy bỏ","Đính chính"],0,null,"error","A điều chỉnh B ⇒ Date(A) ≥ Date(B)"),
    R("Triển khai / Nghiệm thu sau văn bản gốc",["Triển khai","Nghiệm thu"],0,null,"warning","A thực hiện/nghiệm thu B ⇒ Date(A) ≥ Date(B)"),
    this.sanitizeRule({name:"Ví dụ: QĐ phê duyệt trong 15 ngày làm việc kể từ Tờ trình",enabled:false,mode:"date",severity:"warning",a:{kind:"tag",value:"Quyết định"},b:{kind:"tag",value:"Tờ trình"},relTypes:["Phê duyệt"],min:0,max:15,unit:"working",note:"Số ngày chỉ là ví dụ – chỉnh theo quy định áp dụng"}),
    this.sanitizeRule({name:"Ví dụ: Hợp đồng phải có văn bản căn cứ",enabled:false,mode:"require",severity:"warning",a:{kind:"tag",value:"Hợp đồng"},b:{kind:"any"},relTypes:["Căn cứ"],direction:"in",note:"B là căn cứ của A"})
  ];},
  sanitizeRule(r){const name=String(r?.name??"").trim().slice(0,120);if(!name)return null;const low=v=>String(v??"").trim().toLowerCase();const num=v=>{if(v===null||v===undefined||String(v).trim()==="")return null;const x=Number(v);return Number.isFinite(x)?Math.round(x):null;};const sel=s=>{const k=low(s?.kind||"any");return{kind:["any","tag","group","title"].includes(k)?k:"any",value:String(s?.value??"").trim().slice(0,200)};};const types=Array.isArray(r?.relTypes)?r.relTypes:String(r?.relTypes??"").split(",");const ev=low(r?.enabled);const enabled=r?.enabled===undefined||r?.enabled===null||ev===""?true:!["0","false","no","không","khong","off","n"].includes(ev);let min=num(r?.min),max=num(r?.max);if(min!=null&&max!=null&&min>max)[min,max]=[max,min];const mode=low(r?.mode),sev=low(r?.severity),unit=low(r?.unit),dir=low(r?.direction);return{id:String(r?.id||U.uuid()),name,enabled,mode:mode==="require"?"require":mode==="pair"?"pair":"date",severity:sev==="warning"?"warning":"error",a:sel(r?.a),b:sel(r?.b),relTypes:[...new Set(types.map(x=>String(x).trim()).filter(Boolean))],min,max,unit:unit==="working"?"working":"calendar",direction:["out","in","any"].includes(dir)?dir:"out",note:String(r?.note??"").trim().slice(0,300),aId:String(r?.aId??"").trim(),bId:String(r?.bId??"").trim()};},
  sanitizeRuleSettings(s){const raw=Array.isArray(s?.holidays)?s.holidays:String(s?.holidays??"").split(/[,;\n]/);const hol=raw.map(x=>typeof x==="number"?x:String(x??"").trim()).filter(x=>x!=="").map(x=>U.normalizeImportedDate(x)).filter(x=>U.parseDate(x));return{holidays:[...new Set(hol)]};},
  slugKey(label){const s=String(label??"").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40)||"field";return `cf_${s}`;},
  uniqueKeyIn(defs,base){let k=base,i=2;while(defs.some(d=>d.key===k))k=`${base}_${i++}`;return k;},
  sanitizeFieldDef(f){const label=String(f?.label??f?.name??"").trim().slice(0,60);if(!label)return null;const t=String(f?.type||"").trim().toLowerCase(),type=["text","longtext","number","date","select"].includes(t)?t:"text";let options=Array.isArray(f?.options)?f.options:String(f?.options??"").split(/\s*[|\n]\s*/);options=[...new Set(options.map(o=>String(o).trim()).filter(Boolean))].slice(0,200);const key=/^cf_[a-z0-9_]{1,60}$/.test(String(f?.key||""))?String(f.key):this.slugKey(label);const sc=String(f?.showOnCard??"").trim().toLowerCase();return{key,label,type,options,showOnCard:f?.showOnCard===true||["1","true","x","có","co","yes"].includes(sc)};},
  normalizeFieldDefs(arr){const out=[];for(const raw of Array.isArray(arr)?arr:[]){const d=this.sanitizeFieldDef(raw);if(!d||out.some(x=>x.label.toLowerCase()===d.label.toLowerCase()))continue;d.key=this.uniqueKeyIn(out,d.key);out.push(d);}return out;},
  sanitizeFields(obj){const out={};if(obj&&typeof obj==="object")for(const[k,v]of Object.entries(obj)){if(!/^cf_[a-z0-9_]{1,60}$/.test(k))continue;const s=String(v??"").trim().slice(0,1000);if(s)out[k]=s;}return out;},
  fieldUsage(key){return this.notes.filter(n=>n.fields?.[key]).length;},
  searchText(n){return [n.title,n.content,n.tags.join(" "),n.group,n.date_tag,...Object.values(n.fields||{})].join(" ").toLowerCase();},
  sanitizeRelationType(t){const name=String(t?.name??t?.type??"").trim().slice(0,40);if(!name)return null;const rawStyle=String(t?.lineStyle??t?.line_style??"solid"),lineStyle=["solid","dashed","dotted"].includes(rawStyle)?rawStyle:"solid";return{name,verb:String(t?.verb??t?.phrase??name.toLowerCase()).trim().slice(0,80)||name.toLowerCase(),color:U.normalizeHex(t?.color,"#6489a7"),lineStyle};},
  normalizeRelationTypes(arr){const out=[];for(const raw of Array.isArray(arr)?arr:[]){const t=this.sanitizeRelationType(raw);if(t&&!out.some(x=>x.name.toLowerCase()===t.name.toLowerCase()))out.push(t);}return out.length?out:this.defaultRelationTypes();},
  relationType(name){const q=String(name||"").toLowerCase();return this.relationTypes.find(t=>t.name.toLowerCase()===q)||this.sanitizeRelationType({name:name||"Liên quan",verb:String(name||"liên quan").toLowerCase(),color:"#6489a7",lineStyle:"solid"});},
  relationTypeUsage(name){const q=String(name||"").toLowerCase();return this.relations.filter(r=>r.type.toLowerCase()===q).length;},
  upsertRelationType(oldName,data){const t=this.sanitizeRelationType(data);if(!t)return false;const old=String(oldName||"").trim();if(old&&old.toLowerCase()!==t.name.toLowerCase()){for(const r of this.relations)if(r.type.toLowerCase()===old.toLowerCase())r.type=t.name;for(const ru of this.rules)ru.relTypes=ru.relTypes.map(x=>x.toLowerCase()===old.toLowerCase()?t.name:x);this.relationTypes=this.relationTypes.filter(x=>x.name.toLowerCase()!==old.toLowerCase());}const i=this.relationTypes.findIndex(x=>x.name.toLowerCase()===t.name.toLowerCase());if(i>=0)this.relationTypes[i]=t;else this.relationTypes.push(t);this.save();return true;},
  deleteRelationType(name){if(this.relationTypeUsage(name)>0)return false;this.relationTypes=this.relationTypes.filter(x=>x.name.toLowerCase()!==String(name).toLowerCase());if(!this.relationTypes.length)this.relationTypes=this.defaultRelationTypes();this.save();return true;},
  sanitize(n){const tr=U.clamp(Number(n?.transparency??0)||0,0,100);let links=[];if(Array.isArray(n?.links))links=n.links.map(x=>typeof x==="string"?{url:x,name:""}:{url:String(x?.url??""),name:String(x?.name??"")}).filter(x=>x.url);const time=Data.sanitizeTime(n);const date=TimeCore.legacyDateTag(time);let created=U.normalizeCreated(n?.created_at??n?.date_created??n?.["Date Created"]);if(!created)created=U.defaultCreated();return{id:String(n?.id||U.uuid()),title:String(n?.title??"").slice(0,100),content:String(n?.content??"").slice(0,2000),tags:U.splitTags(n?.tags),group:String(n?.group??n?.category??"").trim().slice(0,80),date_tag:date,time,created_at:created,updated_at:n?.updated_at?String(n.updated_at):null,links,text_color:U.normalizeHex(n?.text_color||n?.color,"#25313d"),background_color:U.normalizeHex(n?.background_color||n?.fill,"#f2f8fc"),font_size:U.clamp(Number(n?.font_size??n?.fontSize??13)||13,8,24),transparency:tr,fields:this.sanitizeFields(n?.fields)};},
  /* schema 8: note.time là nguồn chính; date_tag (dd/mm/yyyy) là bản sao tương thích ngược.
     Nếu một luồng cũ chỉ ghi date_tag (Excel Live, import Excel thường, mã v3.15) và khác mốc chính → cập nhật mốc chính theo date_tag,
     giữ nguyên kiểu/ngày kết thúc. Ngày giữ chỗ 01/01/1990 không bao giờ ghi đè mốc thật. */
  sanitizeTime(n){const hasT=n?.time&&typeof n.time==='object';const t=TimeCore.normalize(hasT?n.time:null,n?.date_tag??n?.date);if(!hasT)return t;
    const dt=String(n?.date_tag??'').trim();if(dt&&dt!==TimeCore.LEGACY_PLACEHOLDER&&dt!==TimeCore.legacyDateTag(t)){const p=TimeCore.parse(dt);if(p){t.start=p.iso;t.precision=p.precision;delete t.raw;delete t.legacyPlaceholder;if(t.kind==='UNSCHEDULED')t.kind='POINT';return TimeCore.normalize(t);}}
    return t;},
  sanitizeRelation(r){return{id:String(r?.id||U.uuid()),fromId:String(r?.fromId??r?.from_id??""),toId:String(r?.toId??r?.to_id??""),type:String(r?.type??r?.relation_type??"Liên quan").trim().slice(0,40)||"Liên quan",note:String(r?.note??"").trim().slice(0,300)};},
  load(){try{let raw=Store.readRaw(this.KEY);if(!raw){raw=Store.readRaw(this.OLD_KEY);if(raw){const old=JSON.parse(raw);this.notes=(Array.isArray(old)?old:[]).map(x=>this.sanitize(x));this.relations=[];this.tagStyles={};this.relationTypes=this.defaultRelationTypes();this.rules=this.defaultRules();this.ruleSettings={holidays:[]};this.save();return;}}const parsed=raw?JSON.parse(raw):[];const arr=Array.isArray(parsed)?parsed:parsed?.notes;this.notes=(Array.isArray(arr)?arr:[]).map(x=>this.sanitize(x));this.relations=(Array.isArray(parsed?.relations)?parsed.relations:[]).map(x=>this.sanitizeRelation(x)).filter(r=>r.fromId&&r.toId&&r.fromId!==r.toId);this.tagStyles=parsed?.tagStyles&&typeof parsed.tagStyles==="object"?parsed.tagStyles:{};this.relationTypes=this.normalizeRelationTypes(parsed?.relationTypes);this.rules=Array.isArray(parsed?.rules)?parsed.rules.map(x=>this.sanitizeRule(x)).filter(Boolean):this.defaultRules();this.ruleSettings=this.sanitizeRuleSettings(parsed?.ruleSettings);this.fieldDefs=this.normalizeFieldDefs(parsed?.fieldDefs);this.cleanupRelations();}catch(e){console.warn("Cannot load autosave",e);this.notes=[];this.relations=[];this.tagStyles={};this.relationTypes=this.defaultRelationTypes();this.rules=this.defaultRules();this.ruleSettings={holidays:[]};}},
  serialize(){return JSON.stringify({schemaVersion:this.schemaVersion,notes:this.notes,relations:this.relations,tagStyles:this.tagStyles,relationTypes:this.relationTypes,rules:this.rules,ruleSettings:this.ruleSettings,fieldDefs:this.fieldDefs});},
  /* v3.12: không ghi ngay — Store gộp các lần lưu liên tiếp (debounce) rồi ghi một lần */
  save(){Store.schedule();},
  saveNow(){Store.schedule();return Store.flush();},
  cleanupRelations(){const ids=new Set(this.notes.map(n=>n.id));this.relations=this.relations.filter(r=>ids.has(r.fromId)&&ids.has(r.toId)&&r.fromId!==r.toId);if(!Array.isArray(this.relationTypes)||!this.relationTypes.length)this.relationTypes=this.defaultRelationTypes();for(const r of this.relations){if(!this.relationTypes.some(t=>t.name.toLowerCase()===r.type.toLowerCase())){const t=this.sanitizeRelationType({name:r.type,verb:r.type.toLowerCase(),color:"#6489a7",lineStyle:"solid"});if(t)this.relationTypes.push(t);}}},
  upsert(note){const i=this.notes.findIndex(x=>x.id===note.id);if(i>=0)this.notes[i]=this.sanitize(note);else this.notes.push(this.sanitize(note));this.save();},
  remove(id){this.notes=this.notes.filter(x=>x.id!==id);this.relations=this.relations.filter(r=>r.fromId!==id&&r.toId!==id);this.rules=this.rules.filter(r=>r.mode!=="pair"||(r.aId!==id&&r.bId!==id));this.save();},
  replace(arr,relations=[],tagStyles={},relationTypes=null,rules=null,ruleSettings=null,fieldDefs=null){const ids=new Set();this.notes=arr.map(x=>{let n=this.sanitize(x);if(ids.has(n.id))n.id=U.uuid();ids.add(n.id);return n;});this.relations=(relations||[]).map(r=>this.sanitizeRelation(r));this.tagStyles=tagStyles&&typeof tagStyles==="object"?{...tagStyles}:{};this.relationTypes=this.normalizeRelationTypes(relationTypes||this.relationTypes);if(Array.isArray(rules))this.rules=rules.map(x=>this.sanitizeRule(x)).filter(Boolean);if(ruleSettings)this.ruleSettings=this.sanitizeRuleSettings(ruleSettings);if(Array.isArray(fieldDefs))this.fieldDefs=this.normalizeFieldDefs(fieldDefs);this.cleanupRelations();this.save();},
  merge(arr,relations=[],tagStyles={},relationTypes=null,rules=null,ruleSettings=null,fieldDefs=null){const map=new Map(this.notes.map(n=>[n.id,n]));for(const raw of arr){const n=this.sanitize(raw);map.set(n.id,n);}this.notes=[...map.values()];const relMap=new Map(this.relations.map(r=>[r.id,r]));for(const raw of relations||[]){const r=this.sanitizeRelation(raw);relMap.set(r.id,r);}{const seen=new Set();this.relations=[...relMap.values()].filter(r=>{const k=`${r.fromId}|${r.toId}|${String(r.type).toLowerCase()}`;if(seen.has(k))return false;seen.add(k);return true;});}this.tagStyles={...this.tagStyles,...(tagStyles||{})};if(Array.isArray(relationTypes)&&relationTypes.length){const tm=new Map(this.relationTypes.map(t=>[t.name.toLowerCase(),t]));for(const raw of relationTypes){const t=this.sanitizeRelationType(raw);if(t)tm.set(t.name.toLowerCase(),t);}this.relationTypes=[...tm.values()];}if(Array.isArray(rules)&&rules.length){const m=new Map(this.rules.map(r=>[r.name.toLowerCase(),r]));for(const raw of rules){const r=this.sanitizeRule(raw);if(!r)continue;const old=m.get(r.name.toLowerCase());if(old)r.id=old.id;m.set(r.name.toLowerCase(),r);}this.rules=[...m.values()];}if(ruleSettings){const hs=this.sanitizeRuleSettings(ruleSettings).holidays;this.ruleSettings={holidays:[...new Set([...(this.ruleSettings.holidays||[]),...hs])]};}if(Array.isArray(fieldDefs))this.fieldDefs=this.normalizeFieldDefs(fieldDefs);this.cleanupRelations();this.save();},
  allTags(){return[...new Set(this.notes.flatMap(n=>n.tags))].sort((a,b)=>a.localeCompare(b,"vi"));},
  allGroups(){return[...new Set(this.notes.map(n=>n.group).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));},
  tagCount(tag){const q=String(tag).toLowerCase();return this.notes.reduce((n,x)=>n+(x.tags.some(t=>t.toLowerCase()===q)?1:0),0);},
  tagColor(tag){const custom=this.tagStyles?.[tag]?.color;if(/^#[0-9a-f]{6}$/i.test(custom||""))return custom;const pal=["#e7f1f8","#eef5e8","#f9f0df","#f6e9ee","#ecebfd","#e5f3ee","#f3ece8","#eaf0f5","#f1e8f8","#e6f3f3"];let h=0;for(const c of String(tag||""))h=(h*31+c.charCodeAt(0))>>>0;return pal[h%pal.length];},
  setTagColor(tag,color){if(!tag)return;this.tagStyles[tag]={...(this.tagStyles[tag]||{}),color:U.normalizeHex(color,this.tagColor(tag))};this.save();},
  renameTag(oldTag,newTag){oldTag=String(oldTag).trim();newTag=String(newTag).trim();if(!oldTag||!newTag)return false;for(const n of this.notes){const out=[];for(const t of n.tags){const v=t.toLowerCase()===oldTag.toLowerCase()?newTag:t;if(!out.some(x=>x.toLowerCase()===v.toLowerCase()))out.push(v);}n.tags=out;}if(this.tagStyles[oldTag]){this.tagStyles[newTag]={...this.tagStyles[oldTag],...(this.tagStyles[newTag]||{})};delete this.tagStyles[oldTag];}this.save();return true;},
  mergeTag(source,target){return this.renameTag(source,target);},
  deleteTag(tag){for(const n of this.notes)n.tags=n.tags.filter(t=>t.toLowerCase()!==String(tag).toLowerCase());delete this.tagStyles[tag];this.save();},
  addRelation(r){const rel=this.sanitizeRelation(r);if(!rel.fromId||!rel.toId||rel.fromId===rel.toId)return null;const dup=this.relations.find(x=>x.fromId===rel.fromId&&x.toId===rel.toId&&x.type.toLowerCase()===rel.type.toLowerCase());if(dup){dup.note=rel.note||dup.note;this.save();return dup;}this.relations.push(rel);this.cleanupRelations();this.save();return rel;},
  removeRelation(id){this.relations=this.relations.filter(r=>r.id!==id);this.save();},
  relationsFor(id){return this.relations.filter(r=>r.fromId===id||r.toId===id);}
};

/* ========================= Import / Export ========================= */
const IO={
  aliases:{stt:["stt","no","number","số thứ tự","so thu tu"],id:["id","ma","mã"],title:["title","tieu de","tiêu đề","name"],content:["content","noi dung","nội dung","note"],tags:["tags","tag","nhan","nhãn"],group:["group","category","nhom","nhóm","swimlane"],date_tag:["date_tag","date","ngay","ngày"],time_kind:["time kind","time_kind","kieu thoi gian","kiểu thời gian"],date_end:["end date","date_end","ngay ket thuc","ngày kết thúc"],created_at:["created_at","created at","date created","ngay tao","ngày tạo"],updated_at:["updated_at","updated at","ngay sua","ngày sửa"],links_json:["links_json","links","link","hyperlink"],text_color:["text_color","text color","mau chu","màu chữ","color"],background_color:["background_color","background color","mau nen","màu nền","fill","background"],font_size:["font_size","font size","co chu","cỡ chữ"],transparency:["transparency","transparent","do trong suot","độ trong suốt"]},
  relationAliases:{from_stt:["from stt","from_stt","from","tu stt","từ stt"],to_stt:["to stt","to_stt","to","den stt","đến stt"],type:["relation type","type","loai quan he","loại quan hệ"],note:["note","ghi chu","ghi chú"]},
  normKey(s){return String(s??"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");},
  canonicalBy(row,aliases){const out={};for(const[k,v]of Object.entries(row)){const nk=this.normKey(k);let hit=null;for(const[canon,arr]of Object.entries(aliases)){if(arr.some(a=>this.normKey(a)===nk)){hit=canon;break;}}if(hit)out[hit]=v;}return out;},
  canonicalRow(row){return this.canonicalBy(row,this.aliases);},
  parseLinks(v){if(Array.isArray(v))return v;if(v===null||v===undefined||v==="")return[];if(typeof v==="object")return[v];const s=String(v).trim();try{const j=JSON.parse(s);if(Array.isArray(j))return j;}catch{}return s.split(/\s*(?:\||;)\s*/).filter(Boolean).map(part=>{const pos=part.indexOf("::");return pos>0?{name:part.slice(0,pos).trim(),url:part.slice(pos+2).trim()}:{url:part.trim(),name:""};}).filter(x=>x.url);},
  rowsToNotes(rows,defs=null){const notes=[],errors=[],sttMap={};defs=defs||Data.fieldDefs.map(d=>({...d,options:[...d.options]}));const known=new Set(Object.values(this.aliases).flat().map(a=>this.normKey(a))),colDef=new Map();const defFor=col=>{if(colDef.has(col))return colDef.get(col);const nk=this.normKey(col);let d=null;if(String(col).trim()&&!String(col).startsWith("__EMPTY")&&!known.has(nk)){d=defs.find(x=>this.normKey(x.label)===nk||x.key===col)||null;if(!d){d=Data.sanitizeFieldDef({label:String(col).trim(),type:"text"});if(d){d.key=Data.uniqueKeyIn(defs,d.key);defs.push(d);}}}colDef.set(col,d);return d;};rows.forEach((raw,idx)=>{const r=this.canonicalRow(raw),title=String(r.title??"").trim();if(!title){errors.push(`Dòng ${idx+2}: thiếu Title (trường bắt buộc).`);return;}const dRaw=String(r.date_tag??"").trim(),dNorm=dRaw?U.normalizeImportedDate(r.date_tag):"",date=U.parseDate(dNorm)?dNorm:dRaw;if(dRaw&&!U.parseDate(dNorm)&&!TimeCore.parse(dRaw)){errors.push(`Dòng ${idx+2}: Date không hợp lệ: ${dRaw} (dùng dd/mm/yyyy, mm/yyyy, yyyy hoặc để trống = Chưa xếp lịch)`);return;}const eRaw=String(r.date_end??"").trim(),eNorm=eRaw?U.normalizeImportedDate(r.date_end):"",kRaw=String(r.time_kind??"").trim().toUpperCase(),kind=TimeCore.KINDS.includes(kRaw)?kRaw:null,time=date&&(kind||eRaw)?{kind:kind||"DURATION",start:date,end:eRaw?(U.parseDate(eNorm)?eNorm:eRaw):null}:undefined;const created=U.normalizeCreated(r.created_at);if(!created){errors.push(`Dòng ${idx+2}: Date Created không hợp lệ: ${r.created_at}`);return;}const id=String(r.id||U.uuid()),stt=String(r.stt??idx+1).trim()||String(idx+1);const n=Data.sanitize({id,title,content:r.content||"",tags:r.tags,group:r.group||"",date_tag:date,...(time?{time}:{}),created_at:created,updated_at:r.updated_at||null,links:this.parseLinks(r.links_json),text_color:r.text_color,background_color:r.background_color,font_size:r.font_size,transparency:r.transparency,fields:this.rowFields(raw,defFor)});notes.push(n);sttMap[stt]=n.id;});return{notes,errors,totalRows:rows.length,sttMap,fieldDefs:defs};},
  rowFields(raw,defFor){const f={};for(const[col,val]of Object.entries(raw)){if(val===""||val===null||val===undefined)continue;const d=defFor(col);if(!d)continue;f[d.key]=d.type==="date"?U.normalizeImportedDate(val):String(val).trim();}return f;},
  resolveFieldDefs(fileDefs){const defs=Data.fieldDefs.map(d=>({...d,options:[...d.options]})),keyMap={};for(const raw of Array.isArray(fileDefs)?fileDefs:[]){const d=Data.sanitizeFieldDef(raw);if(!d)continue;const hit=defs.find(x=>x.label.toLowerCase()===d.label.toLowerCase());if(hit){keyMap[d.key]=hit.key;continue;}const nk=Data.uniqueKeyIn(defs,d.key);keyMap[d.key]=nk;d.key=nk;defs.push(d);}return{defs,keyMap};},
  readFieldSheet(wb){const fn=wb.SheetNames.find(n=>this.normKey(n)==="fields");if(!fn)return[];return XLSX.utils.sheet_to_json(wb.Sheets[fn],{defval:"",raw:true}).map(r=>({key:r.Key,label:r.Label,type:r.Type,options:r.Options,showOnCard:r["Show On Card"]}));},
  appendFieldSheet(wb,defs){if(!defs?.length)return;const ws=XLSX.utils.json_to_sheet(defs.map(d=>({Key:d.key,Label:d.label,Type:d.type,Options:(d.options||[]).join(" | "),"Show On Card":d.showOnCard?1:0})),{header:["Key","Label","Type","Options","Show On Card"]});ws["!cols"]=[{wch:26},{wch:26},{wch:10},{wch:50},{wch:13}];XLSX.utils.book_append_sheet(wb,ws,"Fields");},
  parseRelationRows(rows,sttMap){const relations=[],errors=[];rows.forEach((raw,idx)=>{const r=this.canonicalBy(raw,this.relationAliases),fs=String(r.from_stt??"").trim(),ts=String(r.to_stt??"").trim();if(!fs&&!ts)return;const fromId=sttMap[fs],toId=sttMap[ts];if(!fromId||!toId){errors.push(`Relations dòng ${idx+2}: không tìm thấy STT nguồn/đích (${fs} → ${ts}).`);return;}if(fromId===toId){errors.push(`Relations dòng ${idx+2}: From và To không được giống nhau.`);return;}relations.push(Data.sanitizeRelation({id:U.uuid(),fromId,toId,type:r.type||"Liên quan",note:r.note||""}));});return{relations,errors};},
  async importJson(file){let obj;try{let txt=await file.text();txt=txt.replace(/^\uFEFF/,"").trim();obj=JSON.parse(txt);}catch(e){return{notes:[],relations:[],tagStyles:{},errors:[`File JSON không hợp lệ: ${e.message||e}`],totalRows:0};}const arr=Array.isArray(obj)?obj:obj?.notes;if(!Array.isArray(arr))return{notes:[],relations:[],tagStyles:{},errors:["JSON phải là mảng note hoặc object có trường notes."],totalRows:0};const notes=[],errors=[];arr.forEach((x,i)=>{if(!String(x?.title??"").trim()){errors.push(`Note ${i+1}: thiếu Title.`);return;}try{notes.push(Data.sanitize(x));}catch(e){errors.push(`Note ${i+1}: ${e.message||e}`);}});const rf=this.resolveFieldDefs(obj?.fieldDefs);for(const n of notes){const f={};for(const[k,v]of Object.entries(n.fields||{}))f[rf.keyMap[k]||k]=v;n.fields=f;}const validIds=new Set(notes.map(n=>n.id));const relations=(Array.isArray(obj?.relations)?obj.relations:[]).map(r=>Data.sanitizeRelation(r)).filter(r=>validIds.has(r.fromId)&&validIds.has(r.toId)&&r.fromId!==r.toId);return{notes,relations,tagStyles:obj?.tagStyles&&typeof obj.tagStyles==="object"?obj.tagStyles:{},relationTypes:Array.isArray(obj?.relationTypes)?obj.relationTypes:[],rules:Array.isArray(obj?.rules)?obj.rules:null,fieldDefs:rf.defs,ruleSettings:obj?.ruleSettings||null,entityPack:Entity.unpack(obj),errors,totalRows:arr.length};},
  exportJson(){const payload={schemaVersion:Data.schemaVersion,exported_at:U.nowString(),notes:Data.notes,relations:Data.relations,tagStyles:Data.tagStyles,relationTypes:Data.relationTypes,rules:Data.rules,ruleSettings:Data.ruleSettings,fieldDefs:Data.fieldDefs,...Entity.pack()};U.downloadBlob(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),"t17timeline-export.json");},
  async ensureXlsx(){if(globalThis.XLSX)return true;alert("Bản build này thiếu thư viện Excel (SheetJS) nên không Export được. Import .xlsx vẫn dùng được nhờ bộ đọc dự phòng.");return false;},
  async importXlsx(file){const ext=String(file?.name||"").split(".").pop().toLowerCase();let res=null;if(globalThis.XLSX){res=await this.importXlsxSheetJS(file);if(res.notes?.length||ext!=="xlsx")return res;}if(ext==="xlsx"){const off=await this.importXlsxOffline(file);if(off.notes?.length||!res)return off;}return res||{notes:[],relations:[],tagStyles:{},relationTypes:[],errors:["Không đọc được file .xls: bản build thiếu thư viện SheetJS. Hãy Save As sang .xlsx rồi import lại."],totalRows:0};},
  async importXlsxSheetJS(file){try{const wb=XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:false});const notesName=wb.SheetNames.find(n=>this.normKey(n)==="notes")||wb.SheetNames[0],ws=wb.Sheets[notesName];const rows=XLSX.utils.sheet_to_json(ws,{defval:"",raw:true});if(!rows.length)return{notes:[],relations:[],tagStyles:{},errors:["Sheet Notes không có dữ liệu."],totalRows:0};const res=this.rowsToNotes(rows,this.resolveFieldDefs(this.readFieldSheet(wb)).defs);let relations=[];const relName=wb.SheetNames.find(n=>this.normKey(n)==="relations");if(relName){const rr=XLSX.utils.sheet_to_json(wb.Sheets[relName],{defval:"",raw:true}),pr=this.parseRelationRows(rr,res.sttMap);relations=pr.relations;res.errors.push(...pr.errors);}const tagStyles={};const tsName=wb.SheetNames.find(n=>this.normKey(n)==="tagstyles");if(tsName){for(const row of XLSX.utils.sheet_to_json(wb.Sheets[tsName],{defval:"",raw:true})){const tag=String(row.Tag??row.tag??"").trim(),color=String(row.Color??row.color??"").trim();if(tag&&/^#[0-9a-f]{6}$/i.test(color))tagStyles[tag]={color:color.toLowerCase()};}}const relationTypes=[];const rtName=wb.SheetNames.find(n=>this.normKey(n)==="relationtypes");if(rtName){for(const row of XLSX.utils.sheet_to_json(wb.Sheets[rtName],{defval:"",raw:true})){const t=Data.sanitizeRelationType({name:row.Name??row.Type??row["Relation Type"],verb:row.Verb??row.Phrase??row["Display Phrase"],color:row.Color,lineStyle:row["Line Style"]??row.LineStyle});if(t)relationTypes.push(t);}}const rs=this.readRuleSheets(wb,res.sttMap);return{...res,relations,tagStyles,relationTypes,rules:rs.rules,ruleSettings:rs.ruleSettings};}catch(e){return{notes:[],relations:[],tagStyles:{},relationTypes:[],errors:[`Không đọc được Excel: ${e.message||e}`],totalRows:0};}},

  async importXlsxOffline(file){
    const ext=String(file?.name||"").split(".").pop().toLowerCase();
    if(ext==="xls")return{notes:[],relations:[],tagStyles:{},relationTypes:[],errors:["Bộ đọc dự phòng chỉ hỗ trợ .xlsx. Hãy Save As sang .xlsx rồi import lại."],totalRows:0};
    try{
      const wb=await this.readXlsxOffline(await file.arrayBuffer()),sheet=name=>wb.sheets.find(x=>this.normKey(x.name)===this.normKey(name))?.rows||null;
      const notesRows=sheet("notes")||wb.sheets[0]?.rows||[];
      if(!notesRows.length)return{notes:[],relations:[],tagStyles:{},relationTypes:[],errors:["Sheet Notes không có dữ liệu."],totalRows:0};
      const fieldRows=sheet("fields")||[],fileDefs=fieldRows.map(r=>({key:r.Key,label:r.Label,type:r.Type,options:r.Options,showOnCard:r["Show On Card"]}));
      const res=this.rowsToNotes(notesRows,this.resolveFieldDefs(fileDefs).defs);
      let relations=[];const rr=sheet("relations");if(rr){const pr=this.parseRelationRows(rr,res.sttMap);relations=pr.relations;res.errors.push(...pr.errors);}
      const tagStyles={};for(const row of sheet("tagstyles")||[]){const tag=String(row.Tag??row.tag??"").trim(),color=String(row.Color??row.color??"").trim();if(tag&&/^#[0-9a-f]{6}$/i.test(color))tagStyles[tag]={color:color.toLowerCase()};}
      const relationTypes=[];for(const row of sheet("relationtypes")||[]){const t=Data.sanitizeRelationType({name:row.Name??row.Type??row["Relation Type"],verb:row.Verb??row.Phrase??row["Display Phrase"],color:row.Color,lineStyle:row["Line Style"]??row.LineStyle});if(t)relationTypes.push(t);}
      let rules=null,ruleSettings=null;const ruleRows=sheet("rules");if(ruleRows)rules=ruleRows.map(row=>Data.sanitizeRule({name:row.Name,enabled:row.Enabled,mode:row.Mode,severity:row.Severity,a:{kind:row["A Kind"],value:row["A Value"]},relTypes:row["Relation Types"],b:{kind:row["B Kind"],value:row["B Value"]},min:row["Min Days"],max:row["Max Days"],unit:row.Unit,direction:row.Direction,note:row.Note,aId:res.sttMap[String(row["A STT"]??"").trim()]||"",bId:res.sttMap[String(row["B STT"]??"").trim()]||""})).filter(Boolean);
      const holidayRows=sheet("holidays");if(holidayRows)ruleSettings={holidays:holidayRows.map(r=>r.Date??r.date??"")};
      return{...res,relations,tagStyles,relationTypes,rules,ruleSettings,offlineXlsx:true};
    }catch(e){return{notes:[],relations:[],tagStyles:{},relationTypes:[],errors:[`Không đọc được Excel offline: ${e.message||e}`],totalRows:0};}
  },
  zipResolve(base,target){if(!target)return"";if(target.startsWith("/"))return target.replace(/^\/+/,"");const parts=(base.split("/").slice(0,-1).concat(target.split("/"))),out=[];for(const x of parts){if(!x||x===".")continue;if(x==="..")out.pop();else out.push(x);}return out.join("/");},
  async unzipXlsxOffline(buffer){
    const bytes=new Uint8Array(buffer),dv=new DataView(buffer);let eocd=-1;
    for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(dv.getUint32(i,true)===0x06054b50){eocd=i;break;}}
    if(eocd<0)throw new Error("File .xlsx không có cấu trúc ZIP hợp lệ.");
    const total=dv.getUint16(eocd+10,true),cdOffset=dv.getUint32(eocd+16,true),map=new Map(),dec=new TextDecoder("utf-8");let p=cdOffset;
    for(let i=0;i<total;i++){
      if(dv.getUint32(p,true)!==0x02014b50)throw new Error("Central directory của .xlsx bị lỗi.");
      const method=dv.getUint16(p+10,true),compSize=dv.getUint32(p+20,true),nameLen=dv.getUint16(p+28,true),extraLen=dv.getUint16(p+30,true),commentLen=dv.getUint16(p+32,true),localOff=dv.getUint32(p+42,true),name=dec.decode(bytes.slice(p+46,p+46+nameLen));
      if(dv.getUint32(localOff,true)!==0x04034b50)throw new Error("Local header của .xlsx bị lỗi.");
      const ln=dv.getUint16(localOff+26,true),le=dv.getUint16(localOff+28,true),start=localOff+30+ln+le,comp=bytes.slice(start,start+compSize);let out;
      if(method===0)out=comp;else if(method===8){if(typeof DecompressionStream==="undefined")throw new Error("Trình duyệt chưa hỗ trợ giải nén .xlsx offline (DecompressionStream). Hãy dùng Chrome/Edge/Firefox mới.");const ds=new DecompressionStream("deflate-raw"),ab=await new Response(new Blob([comp]).stream().pipeThrough(ds)).arrayBuffer();out=new Uint8Array(ab);}else throw new Error(`Phương thức nén .xlsx chưa được hỗ trợ: ${method}`);
      map.set(name,out);p+=46+nameLen+extraLen+commentLen;
    }
    return map;
  },
  xlsxSheetRowsOffline(xml,shared=[]){
    const doc=new DOMParser().parseFromString(xml,"application/xml");if(doc.querySelector("parsererror"))throw new Error("Worksheet XML không hợp lệ.");const matrix=[];
    const T=(el,n)=>el.getElementsByTagNameNS("*",n);for(const row of [...T(doc,"row")]){const arr=[];for(const c of [...T(row,"c")]){const ref=c.getAttribute("r")||"A",letters=(ref.match(/[A-Z]+/i)||["A"])[0].toUpperCase();let col=0;for(const ch of letters)col=col*26+(ch.charCodeAt(0)-64);col--;const type=c.getAttribute("t")||"",v=T(c,"v")[0]?.textContent??"";let value="";if(type==="s")value=shared[Number(v)]??"";else if(type==="inlineStr")value=[...T(c,"t")].filter(t=>t.parentNode?.localName!=="rPh").map(t=>t.textContent||"").join("");else if(type==="b")value=v==="1";else if(type==="d")value=String(v).slice(0,10);else if(type==="str")value=v;else if(v!==""&&!Number.isNaN(Number(v)))value=Number(v);else value=v;arr[col]=value;}if(arr.some(v=>v!==undefined&&v!==null&&String(v)!==""))matrix.push(arr);}
    if(!matrix.length)return[];const headers=(matrix.shift()||[]).map(x=>String(x??"").trim());return matrix.map(arr=>{const o={};headers.forEach((h,i)=>{if(h)o[h]=arr[i]??"";});return o;});
  },
  async readXlsxOffline(buffer){
    const zip=await this.unzipXlsxOffline(buffer),dec=new TextDecoder("utf-8"),txt=name=>zip.has(name)?dec.decode(zip.get(name)):"";
    let shared=[];if(zip.has("xl/sharedStrings.xml")){const doc=new DOMParser().parseFromString(txt("xl/sharedStrings.xml"),"application/xml");shared=[...doc.getElementsByTagNameNS("*","si")].map(si=>[...si.getElementsByTagNameNS("*","t")].filter(t=>t.parentNode?.localName!=="rPh").map(t=>t.textContent||"").join(""));}
    const sheets=[];if(zip.has("xl/workbook.xml")){
      const wdoc=new DOMParser().parseFromString(txt("xl/workbook.xml"),"application/xml"),rels=new Map();if(zip.has("xl/_rels/workbook.xml.rels")){const rdoc=new DOMParser().parseFromString(txt("xl/_rels/workbook.xml.rels"),"application/xml");for(const r of [...rdoc.getElementsByTagNameNS("*","Relationship")])rels.set(r.getAttribute("Id"),r.getAttribute("Target")||"");}
      for(const sh of [...wdoc.getElementsByTagNameNS("*","sheet")]){const name=sh.getAttribute("name")||`Sheet${sheets.length+1}`,rid=sh.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id")||sh.getAttribute("r:id")||[...sh.attributes].find(a=>a.localName==="id")?.value||"",target=rels.get(rid)||`worksheets/sheet${sheets.length+1}.xml`,path=this.zipResolve("xl/workbook.xml",target);if(zip.has(path))sheets.push({name,rows:this.xlsxSheetRowsOffline(txt(path),shared)});}
    }
    if(!sheets.length){const names=[...zip.keys()].filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/i.test(n)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));for(let i=0;i<names.length;i++)sheets.push({name:`Sheet${i+1}`,rows:this.xlsxSheetRowsOffline(txt(names[i]),shared)});}
    if(!sheets.length)throw new Error("Không tìm thấy worksheet trong file .xlsx.");return{sheets};
  },
  async exportXlsx(){if(!(await this.ensureXlsx()))return;const idToStt=new Map(Data.notes.map((n,i)=>[n.id,i+1]));const rows=Data.notes.map((n,i)=>({STT:i+1,Title:n.title,Content:n.content,Tags:n.tags.join(", "),Date:n.date_tag||(n.time?.start?TimeCore.format(n.time.start):""),Hyperlink:(n.links||[]).map(l=>l.name?`${l.name}::${l.url}`:l.url).join(" | "),"Date Created":n.created_at,Group:n.group||"",...Object.fromEntries(Data.fieldDefs.map(d=>[d.label,n.fields?.[d.key]||""])),"Text Color":n.text_color,"Background Color":n.background_color,"Font Size":n.font_size,Transparency:n.transparency,"Time Kind":n.time?.kind&&n.time.kind!=="POINT"?n.time.kind:"","End Date":n.time?.end?TimeCore.format(n.time.end):"",ID:n.id}));const headers=["STT","Title","Content","Tags","Date","Hyperlink","Date Created","Group",...Data.fieldDefs.map(d=>d.label),"Text Color","Background Color","Font Size","Transparency","Time Kind","End Date","ID"],ws=XLSX.utils.json_to_sheet(rows,{header:headers});ws["!cols"]=[{wch:7},{wch:32},{wch:58},{wch:28},{wch:14},{wch:45},{wch:22},{wch:24},...Data.fieldDefs.map(()=>({wch:22})),{wch:14},{wch:18},{wch:12},{wch:14},{wch:14},{wch:14},{wch:38}];const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Notes");if(Data.relations.length){const rr=Data.relations.map(r=>({"From STT":idToStt.get(r.fromId)||"","To STT":idToStt.get(r.toId)||"","Relation Type":r.type,Note:r.note||""})).filter(r=>r["From STT"]&&r["To STT"]);const rws=XLSX.utils.json_to_sheet(rr,{header:["From STT","To STT","Relation Type","Note"]});rws["!cols"]=[{wch:12},{wch:12},{wch:20},{wch:48}];XLSX.utils.book_append_sheet(wb,rws,"Relations");}const ts=Data.allTags().map(tag=>({Tag:tag,Color:Data.tagColor(tag)}));if(ts.length){const tws=XLSX.utils.json_to_sheet(ts,{header:["Tag","Color"]});tws["!cols"]=[{wch:28},{wch:14}];XLSX.utils.book_append_sheet(wb,tws,"TagStyles");}if(Data.relationTypes.length){const rtr=Data.relationTypes.map(t=>({Name:t.name,Verb:t.verb,Color:t.color,"Line Style":t.lineStyle}));const rtws=XLSX.utils.json_to_sheet(rtr,{header:["Name","Verb","Color","Line Style"]});rtws["!cols"]=[{wch:22},{wch:32},{wch:14},{wch:14}];XLSX.utils.book_append_sheet(wb,rtws,"RelationTypes");}this.appendFieldSheet(wb,Data.fieldDefs);this.appendRuleSheets(wb,Data.rules,Data.ruleSettings);U.saveWorkbook(wb,"t17timeline-export.xlsx");},
  async exportTemplate(){if(!(await this.ensureXlsx()))return;const rows=[{STT:1,Title:"Tờ trình phê duyệt",Content:"Có thể để trống",Tags:"Tờ trình, LCNT",Date:"20/08/2026",Hyperlink:"H:\\HoSo | https://example.com","Date Created":"09:00 20/08/2026",Group:"Chủ trương","Người phụ trách":"Nguyễn Văn A","Nhà thầu":"","Text Color":"#25313d","Background Color":"#f2f8fc","Font Size":13,Transparency:0},{STT:2,Title:"Quyết định phê duyệt",Content:"",Tags:"Quyết định, LCNT",Date:"22/08/2026",Hyperlink:"","Date Created":"",Group:"Phê duyệt","Người phụ trách":"Nguyễn Văn A","Nhà thầu":"Công ty ABC","Text Color":"","Background Color":"","Font Size":"",Transparency:""}];const ws=XLSX.utils.json_to_sheet(rows,{header:["STT","Title","Content","Tags","Date","Hyperlink","Date Created","Group","Người phụ trách","Nhà thầu","Text Color","Background Color","Font Size","Transparency"]});ws["!cols"]=[{wch:7},{wch:38},{wch:48},{wch:26},{wch:15},{wch:44},{wch:22},{wch:24},{wch:14},{wch:18},{wch:12},{wch:14}];const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Notes");const rws=XLSX.utils.json_to_sheet([{"From STT":1,"To STT":2,"Relation Type":"Phê duyệt",Note:"Ví dụ quan hệ tùy chọn"}],{header:["From STT","To STT","Relation Type","Note"]});XLSX.utils.book_append_sheet(wb,rws,"Relations");const rtws=XLSX.utils.json_to_sheet(Data.defaultRelationTypes().map(t=>({Name:t.name,Verb:t.verb,Color:t.color,"Line Style":t.lineStyle})),{header:["Name","Verb","Color","Line Style"]});XLSX.utils.book_append_sheet(wb,rtws,"RelationTypes");this.appendFieldSheet(wb,[{key:"cf_nguoi_phu_trach",label:"Người phụ trách",type:"text",options:[],showOnCard:true},{key:"cf_nha_thau",label:"Nhà thầu",type:"text",options:[],showOnCard:false}]);this.appendRuleSheets(wb,Data.defaultRules(),{holidays:[]});U.saveWorkbook(wb,"T17_Timeline_Excel_Template_v3.15.xlsx");},
  readRuleSheets(wb,sttMap={}){const out={rules:null,ruleSettings:null};const rn=wb.SheetNames.find(n=>this.normKey(n)==="rules");if(rn){out.rules=XLSX.utils.sheet_to_json(wb.Sheets[rn],{defval:"",raw:true}).map(row=>Data.sanitizeRule({name:row.Name,enabled:row.Enabled,mode:row.Mode,severity:row.Severity,a:{kind:row["A Kind"],value:row["A Value"]},relTypes:row["Relation Types"],b:{kind:row["B Kind"],value:row["B Value"]},min:row["Min Days"],max:row["Max Days"],unit:row.Unit,direction:row.Direction,note:row.Note,aId:sttMap[String(row["A STT"]??"").trim()]||"",bId:sttMap[String(row["B STT"]??"").trim()]||""})).filter(Boolean);}const hn=wb.SheetNames.find(n=>this.normKey(n)==="holidays");if(hn){out.ruleSettings={holidays:XLSX.utils.sheet_to_json(wb.Sheets[hn],{defval:"",raw:true}).map(r=>r.Date??r.date??"")};}return out;},
  appendRuleSheets(wb,rules,settings){const idToStt=new Map(Data.notes.map((n,i)=>[n.id,i+1]));const H=["Name","Enabled","Mode","Severity","A Kind","A Value","Relation Types","B Kind","B Value","Min Days","Max Days","Unit","Direction","Note","A STT","B STT"];const rows=(rules||[]).map(r=>({Name:r.name,Enabled:r.enabled?1:0,Mode:r.mode,Severity:r.severity,"A Kind":r.a.kind,"A Value":r.a.value,"Relation Types":r.relTypes.join(", "),"B Kind":r.b.kind,"B Value":r.b.value,"Min Days":r.min??"","Max Days":r.max??"",Unit:r.unit,Direction:r.direction,Note:r.note||"","A STT":r.mode==="pair"?(idToStt.get(r.aId)||""):"","B STT":r.mode==="pair"?(idToStt.get(r.bId)||""):""}));const ws=XLSX.utils.json_to_sheet(rows,{header:H});ws["!cols"]=[{wch:44},{wch:8},{wch:9},{wch:10},{wch:9},{wch:18},{wch:40},{wch:9},{wch:18},{wch:10},{wch:10},{wch:10},{wch:10},{wch:44}];XLSX.utils.book_append_sheet(wb,ws,"Rules");const hol=settings?.holidays||[];const hws=XLSX.utils.json_to_sheet(hol.map(d=>({Date:d})),{header:["Date"]});hws["!cols"]=[{wch:14}];XLSX.utils.book_append_sheet(wb,hws,"Holidays");}
};

/*@worker:end*/
/* ========================= Editor ========================= */
const Editor={
  id:null,links:[],tags:[],snapshot:"",els:{},
  init(){const ids=["fTitle","fContent","fGroup","fDate","fDateEnd","fTimeKind","fTimeInfo","fDateEndWrap","fCreated","tagInput","linkUrl","linkName","textColor","textColorHex","bgColor","bgColorHex","fontSize","fontSizeNumber","transparency","transparencyNumber","btnSave","btnDelete","createdInfo","editorTitle","editMeta","tagChips","linksList"];ids.forEach(id=>this.els[id]=U.$(`#${id}`));
    [this.els.fTitle,this.els.fContent,this.els.fGroup,this.els.fDate,this.els.fDateEnd,this.els.fCreated,this.els.textColorHex,this.els.bgColorHex].forEach(e=>e.addEventListener("input",()=>this.onChange()));this.els.fTimeKind.addEventListener("change",()=>this.onChange());
    this.els.textColor.addEventListener("input",()=>{this.els.textColorHex.value=this.els.textColor.value;this.onChange();});this.els.bgColor.addEventListener("input",()=>{this.els.bgColorHex.value=this.els.bgColor.value;this.onChange();});this.els.textColorHex.addEventListener("change",()=>this.syncHex("text"));this.els.bgColorHex.addEventListener("change",()=>this.syncHex("bg"));
    const setFont=v=>{v=U.clamp(Number(v)||13,8,24);this.els.fontSize.value=this.els.fontSizeNumber.value=v;U.$("#fontLabel").textContent=`${v}px`;this.onChange();};this.els.fontSize.addEventListener("input",e=>setFont(e.target.value));this.els.fontSizeNumber.addEventListener("input",e=>setFont(e.target.value));
    const setTrans=v=>{v=U.clamp(Number(v)||0,0,100);this.els.transparency.value=this.els.transparencyNumber.value=v;U.$("#transLabel").textContent=`${v}%`;this.onChange();};this.els.transparency.addEventListener("input",e=>setTrans(e.target.value));this.els.transparencyNumber.addEventListener("input",e=>setTrans(e.target.value));
    U.$("#btnAddTag").onclick=()=>this.addTagFromInput();this.els.tagInput.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===","){e.preventDefault();this.addTagFromInput();}});this.els.tagInput.addEventListener("input",e=>{if(e.target.value.includes(",")){const parts=e.target.value.split(",");e.target.value=parts.pop();parts.forEach(x=>this.addTag(x));}this.onChange();});this.els.tagInput.addEventListener("blur",()=>{if(this.els.tagInput.value.trim())this.addTagFromInput();});U.$("#btnAddLink").onclick=()=>this.addLink();if(U.$("#btnPickFolder"))U.$("#btnPickFolder").onclick=()=>this.pickPath("folder");if(U.$("#btnPickFile"))U.$("#btnPickFile").onclick=()=>this.pickPath("file");this.els.linkUrl.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();this.addLink();}});
    U.$("#btnResetStyle").onclick=()=>{this.setStyle("#25313d","#f2f8fc",0,13);this.onChange();};this.els.btnSave.onclick=()=>this.save();this.els.btnDelete.onclick=()=>this.remove();U.$("#btnNew").onclick=U.$("#btnEditorNew").onclick=()=>{if(!this.confirmLeave(null))return;App.showEditor();Detail.close();this.new();this.els.fTitle.focus();};const cf=U.$("#customFields");cf.addEventListener("input",()=>this.onChange());cf.addEventListener("change",()=>this.onChange());cf.addEventListener("click",e=>{if(e.target.closest("[data-open-fields]"))FieldManager.open();});U.$("#btnManageFields").onclick=()=>FieldManager.open();U.$("#editorLinked").addEventListener("click",e=>{const a=e.target.closest("[data-related-id]");if(a){e.preventDefault();Timeline.focusNote(a.dataset.relatedId,true);return;}if(e.target.closest("[data-add-rel]")&&this.id)RelationManager.open(this.id);if(e.target.closest("[data-add-pair]")&&this.id)RuleManager.openPair(this.id,"");const er=e.target.closest("[data-edit-rule]");if(er){const r=Data.rules.find(x=>x.id===er.dataset.editRule);if(r){RuleManager.open("rules");RuleManager.fillForm(r);}}});this.new();},
  /* Đọc ô ngày của khung soạn thảo → note.time (schema 8). Trống = Chưa xếp lịch. Không đoán ngày. */
  readTime(){const old=this.id?Data.notes.find(x=>x.id===this.id)?.time:null,dRaw=this.els.fDate.value.trim(),pd=dRaw?TimeCore.parse(dRaw):null;
    if(dRaw&&!pd)return{error:"Ngày phải là dd/mm/yyyy, mm/yyyy hoặc yyyy (để trống nếu chưa có ngày).",field:this.els.fDate};
    const kind=pd?this.els.fTimeKind.value:"UNSCHEDULED",eRaw=this.els.fDateEnd.value.trim(),pe=kind==="DURATION"&&eRaw?TimeCore.parse(eRaw):null;
    if(kind==="DURATION"&&eRaw&&!pe)return{error:"Ngày kết thúc phải là dd/mm/yyyy, mm/yyyy hoặc yyyy.",field:this.els.fDateEnd};
    const base={...(old||{})};if(pd){delete base.raw;delete base.legacyPlaceholder;}
    const time=TimeCore.normalize({...base,kind,start:pd?.iso||null,end:pe?.iso||null,layer:U.$('#fTimeLayer')?.value||base.layer||'actual'});
    const err=TimeCore.validate(time).find(x=>x.severity==="error");if(err)return{error:err.msg+".",field:this.els.fDateEnd};return{time};},
  syncTimeUI(){const k=this.els.fTimeKind.value,has=!!this.els.fDate.value.trim();this.els.fDateEndWrap.hidden=k!=="DURATION";this.els.fTimeKind.disabled=!has||this.els.fDate.readOnly;const tm=this.readTime();this.els.fTimeInfo.textContent=tm.error?"⚠ "+tm.error:(has?TimeCore.describe(tm.time):"Chưa xếp lịch: note được lưu, nằm trong hộp Chưa xếp lịch, không vẽ trên trục.");this.els.fTimeInfo.classList.toggle("bad",!!tm.error);},
  serialize(){return JSON.stringify({title:this.els.fTitle.value,content:this.els.fContent.value,group:this.els.fGroup.value,date:this.els.fDate.value,dateEnd:this.els.fDateEnd.value,timeKind:this.els.fTimeKind.value,timeLayer:U.$('#fTimeLayer')?.value,created:this.els.fCreated.value,tags:this.tags,pendingTag:this.els.tagInput.value.trim(),links:this.links,text:this.els.textColorHex.value,bg:this.els.bgColorHex.value,font:+this.els.fontSize.value,tr:+this.els.transparency.value,fields:Fields.readEditor(),ent:this.entityLinks||[],st:this.stage||''});},
  onChange(){try{this.syncTimeUI();}catch{}U.$("#titleCount").textContent=this.els.fTitle.value.length;U.$("#contentCount").textContent=this.els.fContent.value.length;if(this.id)this.els.btnSave.disabled=this.serialize()===this.snapshot;},
  syncHex(which){const isText=which==="text",hex=isText?this.els.textColorHex:this.els.bgColorHex,picker=isText?this.els.textColor:this.els.bgColor;hex.value=U.normalizeHex(hex.value,picker.value);picker.value=hex.value;this.onChange();},
  setStyle(text,bg,tr,font=13){this.els.textColor.value=this.els.textColorHex.value=U.normalizeHex(text,"#25313d");this.els.bgColor.value=this.els.bgColorHex.value=U.normalizeHex(bg,"#f2f8fc");tr=U.clamp(Number(tr)||0,0,100);font=U.clamp(Number(font)||13,8,24);this.els.transparency.value=this.els.transparencyNumber.value=tr;this.els.fontSize.value=this.els.fontSizeNumber.value=font;U.$("#transLabel").textContent=`${tr}%`;U.$("#fontLabel").textContent=`${font}px`;},
  new(){this.id=null;this.links=[];this.tags=[];this.els.fTitle.value=this.els.fContent.value=this.els.fGroup.value=this.els.fDate.value=this.els.fDateEnd.value=this.els.fCreated.value=this.els.tagInput.value=this.els.linkUrl.value=this.els.linkName.value="";this.setStyle("#25313d","#f2f8fc",0,13);this.els.fTimeKind.value="POINT";U.$("#fTimeLayer").value="actual";this.renderTags();this.renderLinks();Fields.renderEditor({});this.els.editorTitle.textContent="Note mới";this.els.editMeta.textContent="Tạo mới";this.els.btnSave.textContent="Thêm note";this.els.btnSave.disabled=false;this.els.btnDelete.classList.add("hidden");this.els.createdInfo.textContent="";this.snapshot=this.serialize();this.onChange();this.renderLinked();if(Timeline.world&&Timeline.selectedId){Timeline.selectedId=null;Timeline.hideQuickbar();Timeline.renderVisible();}},
  open(id,force=false){const n=Data.notes.find(x=>x.id===id);if(!n)return false;if(!force&&!this.confirmLeave(id))return false;this.id=n.id;this.els.fTitle.value=n.title;this.els.fContent.value=n.content;this.els.fGroup.value=n.group||"";this.els.fDate.value=n.time?.start?TimeCore.format(n.time.start):(n.time?.raw||"");this.els.fDateEnd.value=n.time?.end?TimeCore.format(n.time.end):"";this.els.fTimeKind.value=["DURATION","DEADLINE","OPEN_ENDED"].includes(n.time?.kind)?n.time.kind:"POINT";U.$("#fTimeLayer").value=n.time?.layer||"actual";this.els.fCreated.value=n.created_at;this.tags=[...n.tags];this.links=n.links.map(x=>({...x}));this.setStyle(n.text_color,n.background_color,n.transparency,n.font_size);this.renderTags();this.renderLinks();Fields.renderEditor(n.fields||{});this.els.editorTitle.textContent=n.title||"(chưa có tiêu đề)";this.els.editMeta.textContent=`Đang sửa · ${TimeCore.describe(n.time)}`;this.els.btnSave.textContent="Lưu thay đổi";this.els.btnDelete.classList.remove("hidden");this.els.createdInfo.innerHTML=`Created: <b>${U.esc(n.created_at)}</b>${n.updated_at?`<br>Updated: <b>${U.esc(n.updated_at)}</b>`:""}`;this.snapshot=this.serialize();this.els.btnSave.disabled=true;this.onChange();this.renderLinked();U.$("#editor").scrollTo({top:0,behavior:"smooth"});return true;},
  pairHtml(id){const pairs=Data.rules.filter(r=>r.mode==="pair"&&(r.aId===id||r.bId===id));const rows=pairs.map(r=>{const st=RuleEngine.pairState(r),isA=r.aId===id,oid=isA?r.bId:r.aId,o=Data.notes.find(n=>n.id===oid);return `<div class="pair-row ${st.cls}"><span class="pair-dot"></span><div class="pair-main"><a href="#" data-related-id="${U.esc(oid)}">${isA?"B":"A"}: ${U.esc(o?.title||"(đã xóa)")}</a><div class="relation-dir-hint">Note này là ${isA?"A":"B"} · ${U.esc(RuleEngine.constraintText(r))}</div><div class="pair-state">${U.esc(st.text)}</div></div><button class="btn small icon-btn" data-edit-rule="${U.esc(r.id)}" title="Sửa ràng buộc">${U.icon("edit")}</button></div>`;}).join("");return `<div class="sec-head" style="margin-top:12px"><span>Ràng buộc ngày riêng (${pairs.length})</span><button class="link-btn" data-add-pair="1">+ Thêm</button></div>${rows||'<div class="empty-hint">Đặt hạn ngày giữa note này và một văn bản cụ thể khác (không cần có quan hệ).</div>'}`;},
  isDirty(){return this.serialize()!==this.snapshot;},
  confirmLeave(targetId){if(targetId&&targetId===this.id)return true;if(!this.isDirty())return true;return confirm("Note đang soạn/sửa có thay đổi chưa lưu.\nBỏ các thay đổi này?");},
  renderLinked(){const box=U.$("#editorLinked");if(!box)return;if(!this.id||!Data.notes.some(n=>n.id===this.id)){box.innerHTML="";box.classList.add("hidden");return;}box.classList.remove("hidden");const id=this.id,rels=Data.relationsFor(id);const rows=rels.map(r=>{const out=r.fromId===id,oid=out?r.toId:r.fromId,o=Data.notes.find(x=>x.id===oid),t=Data.relationType(r.type);return `<a href="#" class="rel-row" data-related-id="${U.esc(oid)}" title="${U.esc(r.note||"")}"><span class="rel-dir">${out?"→":"←"}</span><span class="rel-type" style="background:${t.color}22;color:${t.color}">${U.esc(out?t.verb:r.type)}</span><span class="rel-title">${U.esc(o?.title||"Missing note")}</span><span class="rel-date">${U.esc(o?.date_tag||"")}</span></a>`;}).join("");box.innerHTML=`<div class="sec-head"><span>Quan hệ (${rels.length})</span><button class="link-btn" data-add-rel="1">+ Thêm quan hệ</button></div>${rows||'<div class="empty-hint">Chưa có quan hệ.</div>'}${this.pairHtml(id)}${RuleEngine.detailHtml(id)}<div style="height:8px"></div>`;},
  addTagFromInput(){const raw=this.els.tagInput.value;const incoming=U.splitTags(raw);this.els.tagInput.value="";incoming.forEach(x=>this.addTag(x));this.onChange();return incoming.length;},commitPendingTag(){if(this.els.tagInput.value.trim())this.addTagFromInput();},addTag(t){t=String(t||"").trim();if(t&&!this.tags.some(x=>x.toLowerCase()===t.toLowerCase())){this.tags.push(t);this.renderTags();this.onChange();return true;}return false;},
  renderTags(){this.els.tagChips.innerHTML=this.tags.map((t,i)=>`<span class="tag-chip">${U.esc(t)}<button data-i="${i}" title="Xóa tag">×</button></span>`).join("");this.els.tagChips.querySelectorAll("button").forEach(b=>b.onclick=()=>{this.tags.splice(+b.dataset.i,1);this.renderTags();this.onChange();});},
  async pickPath(kind){if(!U.isNative())return;const N=globalThis.Neutralino;let p="";
    try{const last=Store.prefGet("lastPickDir")||"";if(kind==="folder")p=await N.os.showFolderDialog("Chọn thư mục hồ sơ",last?{defaultPath:last}:{});else{const r=await N.os.showOpenDialog("Chọn file",last?{defaultPath:last}:{});p=Array.isArray(r)?r[0]||"":String(r||"");}}catch(e){console.warn(e);return;}
    if(!p)return;p=Store.displayPath(p);Store.prefSet("lastPickDir",kind==="folder"?p:p.replace(/[\\/][^\\/]*$/,""));
    this.els.linkUrl.value=p;if(!this.els.linkName.value.trim())this.els.linkName.value=p.replace(/[\\/]+$/,"").split(/[\\/]/).pop()||p;this.addLink();U.toast("Đã thêm hyperlink – nhớ bấm Lưu (Ctrl+S)");},
  addLink(){const url=this.els.linkUrl.value.trim();if(!url)return;this.links.push({url,name:this.els.linkName.value.trim()});this.els.linkUrl.value=this.els.linkName.value="";this.renderLinks();this.onChange();},
  renderLinks(){this.els.linksList.innerHTML=this.links.map((l,i)=>`<div class="link-row"><a href="#" class="open-link" data-i="${i}" title="${U.isLocalPath(l.url)?"Mở bằng Windows Explorer":"Mở liên kết"}">${U.icon(U.isLocalPath(l.url)?"folder":"link")}${U.esc(l.name||l.url)}</a><div class="link-actions">${U.isNative()&&U.isLocalPath(l.url)&&U.looksLikeFile(l.url)?`<button class="btn small icon-btn reveal" data-i="${i}" title="Mở thư mục chứa file">${U.icon("folder")}</button>`:""}<button class="btn small copy" data-i="${i}">Copy</button><button class="btn small icon-btn del" data-i="${i}" title="Xóa link">${U.icon("trash")}</button></div></div>`).join("");this.els.linksList.querySelectorAll(".open-link").forEach(a=>a.onclick=e=>{e.preventDefault();U.openLink(this.links[+a.dataset.i].url);});this.els.linksList.querySelectorAll(".reveal").forEach(b=>b.onclick=()=>U.openContainingFolder(this.links[+b.dataset.i].url));this.els.linksList.querySelectorAll(".del").forEach(b=>b.onclick=()=>{this.links.splice(+b.dataset.i,1);this.renderLinks();this.onChange();});this.els.linksList.querySelectorAll(".copy").forEach(b=>b.onclick=()=>navigator.clipboard?.writeText(this.links[+b.dataset.i].url).then(()=>U.toast("Đã copy link")).catch(()=>{}));},
  save(){this.commitPendingTag();const title=this.els.fTitle.value.trim();if(!title){alert("Title là trường bắt buộc.");this.els.fTitle.focus();return;}const tm=this.readTime();if(tm.error){alert(tm.error);(tm.field||this.els.fDate).focus();return;}const time=tm.time,date=TimeCore.legacyDateTag(time);const created=U.normalizeCreated(this.els.fCreated.value);if(!created){alert("Date Created phải là dd/mm/yyyy hoặc HH:mm dd/mm/yyyy.");this.els.fCreated.focus();return;}const fields=Fields.readEditor(),ferr=Fields.validate(fields);if(ferr){alert(ferr);return;}Fields.normalize(fields);const old=this.id?Data.notes.find(x=>x.id===this.id):null;const note=Data.sanitize({id:old?.id||U.uuid(),title,content:this.els.fContent.value,tags:this.tags,group:this.els.fGroup.value.trim(),date_tag:date,time,created_at:created,updated_at:old?U.nowString():null,links:this.links,text_color:this.els.textColorHex.value,background_color:this.els.bgColorHex.value,font_size:+this.els.fontSize.value,transparency:+this.els.transparency.value,fields,entityLinks:this.entityLinks||[],stage:this.stage||''});Data.upsert(note);App.refresh();this.open(note.id,true);U.toast(old?"Đã lưu thay đổi":"Đã thêm note");},
  remove(){if(!this.id)return;if(confirm("Xóa note này?")){const id=this.id;Data.remove(id);this.new();Detail.close();App.refresh();U.toast(`Đã xóa ${id.slice(0,8)}`);}}
};

/* ========================= Panel UI / layout ========================= */
const PanelUI={
  key:"t17timeline_ui_v23",
  state:{editorWidth:330,editorTransparency:0,drawerTransparency:0,drawerX:null,drawerY:116,drawerPinned:false,drawerAutoAvoid:true},
  load(){
    try{Object.assign(this.state,JSON.parse(localStorage.getItem(this.key)||"{}"));}catch{}
    this.state.editorWidth=U.clamp(+this.state.editorWidth||330,260,720);
    this.state.editorTransparency=U.clamp(+this.state.editorTransparency||0,0,100);
    this.state.drawerTransparency=U.clamp(+this.state.drawerTransparency||0,0,100);
  },
  save(){localStorage.setItem(this.key,JSON.stringify(this.state));},
  apply(){
    document.documentElement.style.setProperty("--editor-width",`${this.state.editorWidth}px`);
    document.documentElement.style.setProperty("--editor-alpha",String(1-this.state.editorTransparency/100));
    document.documentElement.style.setProperty("--drawer-alpha",String(1-this.state.drawerTransparency/100));
    const er=U.$("#editorPanelTransparency"),eo=U.$("#editorPanelTransparencyOut"),dr=U.$("#drawerTransparency"),doo=U.$("#drawerTransparencyOut");
    if(er)er.value=this.state.editorTransparency;if(eo)eo.value=`${this.state.editorTransparency}%`;
    if(dr)dr.value=this.state.drawerTransparency;if(doo)doo.value=`${this.state.drawerTransparency}%`;const pin=U.$("#drawerPin"),avoid=U.$("#drawerAutoAvoid");if(pin)pin.classList.toggle("active",!!this.state.drawerPinned);if(avoid)avoid.checked=this.state.drawerAutoAvoid!==false;
    const d=U.$("#detailDrawer");
    if(d&&Number.isFinite(this.state.drawerX)){d.style.left=`${this.state.drawerX}px`;d.style.right="auto";}
    if(d&&Number.isFinite(this.state.drawerY))d.style.top=`${this.state.drawerY}px`;
  },
  clampDrawer(){
    const d=U.$("#detailDrawer");if(!d||!d.classList.contains("open"))return;
    const r=d.getBoundingClientRect(),maxX=Math.max(4,window.innerWidth-r.width-4),maxY=Math.max(58,window.innerHeight-r.height-4);
    let x=Number.isFinite(this.state.drawerX)?this.state.drawerX:r.left,y=Number.isFinite(this.state.drawerY)?this.state.drawerY:r.top;
    x=U.clamp(x,4,maxX);y=U.clamp(y,58,maxY);
    this.state.drawerX=x;this.state.drawerY=y;d.style.left=`${x}px`;d.style.top=`${y}px`;d.style.right="auto";this.save();
  },
  avoidNode(id){if(this.state.drawerPinned||this.state.drawerAutoAvoid===false)return;const d=U.$("#detailDrawer"),card=document.querySelector(`.note-card[data-id="${CSS.escape(id)}"]`);if(!d||!card||!d.classList.contains("open"))return;const cr=card.getBoundingClientRect(),dr=d.getBoundingClientRect();const overlap=!(dr.right<cr.left||dr.left>cr.right||dr.bottom<cr.top||dr.top>cr.bottom);if(!overlap)return;const vr=U.$("#viewport").getBoundingClientRect();let x=cr.left<vr.left+vr.width/2?vr.right-dr.width-18:vr.left+18;x=U.clamp(x,4,window.innerWidth-dr.width-4);const y=U.clamp(cr.top,58,window.innerHeight-dr.height-4);this.state.drawerX=x;this.state.drawerY=y;d.style.left=`${x}px`;d.style.top=`${y}px`;d.style.right="auto";this.save();},
  init(){
    this.load();this.apply();
    const er=U.$("#editorPanelTransparency"),eo=U.$("#editorPanelTransparencyOut");
    er?.addEventListener("input",()=>{this.state.editorTransparency=+er.value;document.documentElement.style.setProperty("--editor-alpha",String(1-this.state.editorTransparency/100));eo.value=`${er.value}%`;});
    er?.addEventListener("change",()=>this.save());
    const dr=U.$("#drawerTransparency"),doo=U.$("#drawerTransparencyOut");
    dr?.addEventListener("input",()=>{this.state.drawerTransparency=+dr.value;document.documentElement.style.setProperty("--drawer-alpha",String(1-this.state.drawerTransparency/100));doo.value=`${dr.value}%`;});
    dr?.addEventListener("change",()=>this.save());
    U.$("#drawerPin")?.addEventListener("click",()=>{this.state.drawerPinned=!this.state.drawerPinned;U.$("#drawerPin").classList.toggle("active",this.state.drawerPinned);this.save();});U.$("#drawerAutoAvoid")?.addEventListener("change",e=>{this.state.drawerAutoAvoid=e.target.checked;this.save();});

    const rz=U.$("#editorResizer");let resizing=false,startX=0,startW=0;
    rz?.addEventListener("pointerdown",e=>{if(e.button!==0)return;resizing=true;startX=e.clientX;startW=this.state.editorWidth;rz.setPointerCapture?.(e.pointerId);rz.classList.add("resizing");document.body.style.cursor="col-resize";e.preventDefault();});
    window.addEventListener("pointermove",e=>{if(!resizing)return;this.state.editorWidth=U.clamp(startW+(e.clientX-startX),260,720);document.documentElement.style.setProperty("--editor-width",`${this.state.editorWidth}px`);Timeline?.scheduleVisible?.();});
    window.addEventListener("pointerup",()=>{if(!resizing)return;resizing=false;rz?.classList.remove("resizing");document.body.style.cursor="";this.save();Timeline?.scheduleVisible?.();});

    const handle=U.$("#drawerDragHandle");let dragging=false,dx=0,dy=0;
    handle?.addEventListener("pointerdown",e=>{if(e.button!==0||e.target.closest("button"))return;const d=U.$("#detailDrawer"),r=d.getBoundingClientRect();dragging=true;dx=e.clientX-r.left;dy=e.clientY-r.top;handle.setPointerCapture?.(e.pointerId);d.style.right="auto";e.preventDefault();});
    window.addEventListener("pointermove",e=>{if(!dragging)return;const d=U.$("#detailDrawer"),w=d.offsetWidth,h=d.offsetHeight;const x=U.clamp(e.clientX-dx,4,Math.max(4,window.innerWidth-w-4)),y=U.clamp(e.clientY-dy,58,Math.max(58,window.innerHeight-h-4));this.state.drawerX=x;this.state.drawerY=y;d.style.left=`${x}px`;d.style.top=`${y}px`;});
    window.addEventListener("pointerup",()=>{if(!dragging)return;dragging=false;this.save();});
    window.addEventListener("resize",()=>this.clampDrawer());
  }
};

/* ========================= Detail Drawer ========================= */
const Detail={id:null,init(){U.$("#drawerClose").onclick=()=>this.close();U.$("#drawerEdit").onclick=()=>{if(!this.id)return;App.showEditor();if(Editor.open(this.id))this.close();};U.$("#drawerBody").addEventListener("click",e=>{const rv=e.target.closest("a[data-reveal-index]");if(rv&&this.id){e.preventDefault();const n=Data.notes.find(x=>x.id===this.id),l=n?.links?.[+rv.dataset.revealIndex];if(l)U.openContainingFolder(l.url);return;}const a=e.target.closest("a[data-link-index]");if(a&&this.id){e.preventDefault();const n=Data.notes.find(x=>x.id===this.id),l=n?.links?.[+a.dataset.linkIndex];if(l)U.openLink(l.url);return;}const rel=e.target.closest("a[data-related-id]");if(rel){e.preventDefault();Timeline.focusNote(rel.dataset.relatedId,true);}});},open(id){const n=Data.notes.find(x=>x.id===id);if(!n)return;this.id=id;U.$("#drawerTitle").textContent=n.title||"(untitled)";const bg=`rgba(${parseInt(n.background_color.slice(1,3),16)},${parseInt(n.background_color.slice(3,5),16)},${parseInt(n.background_color.slice(5,7),16)},${1-n.transparency/100})`,rels=Data.relationsFor(id);const ruleHtml=RuleEngine.detailHtml(id);const relHtml=rels.length?`<div class="relation-info"><b>Relations (${rels.length})</b>${rels.map(r=>{const outgoing=r.fromId===id,otherId=outgoing?r.toId:r.fromId,other=Data.notes.find(x=>x.id===otherId);return `<a href="#" data-related-id="${U.esc(otherId)}">${outgoing?"→":"←"} <span class="rel-type">${U.esc(r.type)}</span> ${U.esc(other?.title||"Missing note")}${r.note?` · ${U.esc(r.note)}`:""}</a>`;}).join("")}</div>`:"";U.$("#drawerBody").innerHTML=`<div class="muted">${U.esc(n.date_tag||"No date")} · Created ${U.esc(n.created_at)}</div>${n.group?`<div class="group-badge">▤ ${U.esc(n.group)}</div>`:""}<div class="drawer-tags">${n.tags.map(t=>`<span class="tag" style="background:${Data.tagColor(t)}">${U.esc(t)}</span>`).join("")}</div><div class="drawer-content">${U.esc(n.content||"")}</div>${Fields.detailHtml(n)}${n.links.length?`<div class="drawer-links"><b>Links</b>${n.links.map((l,i)=>`<a href="#" data-link-index="${i}" title="${U.isLocalPath(l.url)?"Mở bằng Windows Explorer":"Mở liên kết"}">${U.icon(U.isLocalPath(l.url)?"folder":"link")}${U.esc(l.name||l.url)}</a>${U.isNative()&&U.isLocalPath(l.url)&&U.looksLikeFile(l.url)?`<a href="#" class="reveal-link" data-reveal-index="${i}" title="Mở thư mục chứa file">${U.icon("folder")}thư mục chứa</a>`:""}`).join("")}</div>`:""}${ruleHtml}${relHtml}<div style="margin-top:12px;padding:7px;border-radius:7px;background:${bg};color:${U.esc(n.text_color)}">Preview format · transparency ${n.transparency}% · ${n.font_size}px</div>`;U.$("#detailDrawer").classList.add("open");requestAnimationFrame(()=>{PanelUI.clampDrawer();PanelUI.avoidNode(id);});},close(){this.id=null;U.$("#detailDrawer").classList.remove("open");}}

/* ========================= Tag Manager ========================= */
const TagManager={init(){U.$("#btnTagManager").onclick=()=>this.open();U.$("#tagManagerClose").onclick=()=>this.close();U.$("#tagManagerOverlay").onclick=e=>{if(e.target.id==="tagManagerOverlay")this.close();};U.$("#tagManagerBody").addEventListener("click",e=>{const b=e.target.closest("button[data-action]");if(!b)return;const tag=b.dataset.tag;if(b.dataset.action==="rename"){const v=prompt(`Đổi tên tag “${tag}” thành:`,tag);if(v&&v.trim()&&v.trim()!==tag){Data.renameTag(tag,v.trim());App.refresh();this.render();U.toast("Đã đổi tên tag");}}if(b.dataset.action==="merge"){const v=prompt(`Gộp tag “${tag}” vào tag nào?`,"");if(v&&v.trim()&&v.trim().toLowerCase()!==tag.toLowerCase()){Data.mergeTag(tag,v.trim());App.refresh();this.render();U.toast("Đã gộp tag");}}if(b.dataset.action==="delete"&&confirm(`Xóa tag “${tag}” khỏi toàn bộ note?`)){Data.deleteTag(tag);App.refresh();this.render();U.toast("Đã xóa tag");}});U.$("#tagManagerBody").addEventListener("input",e=>{const c=e.target.closest("input[data-tag-color]");if(!c)return;Data.setTagColor(c.dataset.tagColor,c.value);Timeline.renderVisible();Timeline.renderTagFilter();});},open(){Timeline.hideQuickbar?.();U.$("#hoverTip")?.classList.remove("open");U.$("#tagManagerOverlay").classList.add("open");this.render();},close(){U.$("#tagManagerOverlay").classList.remove("open");},render(){const tags=Data.allTags();U.$("#tagManagerSummary").textContent=`${tags.length} tags`;U.$("#tagManagerBody").innerHTML=tags.length?tags.map(t=>`<tr><td><span class="tag" style="background:${Data.tagColor(t)}">${U.esc(t)}</span></td><td class="tag-manager-count">${Data.tagCount(t)}</td><td><input class="tag-stat-color" type="color" data-tag-color="${U.esc(t)}" value="${Data.tagColor(t)}"></td><td><button class="btn small" data-action="rename" data-tag="${U.esc(t)}">Rename</button> <button class="btn small" data-action="merge" data-tag="${U.esc(t)}">Merge</button> <button class="btn small danger" data-action="delete" data-tag="${U.esc(t)}">Delete</button></td></tr>`).join(""):'<tr><td colspan="4" class="muted">Chưa có tag.</td></tr>';}};

/* ========================= Relation Manager ========================= */
const RelationManager={
  prefillFrom:null,editingType:null,
  init(){
    U.$("#btnRelations").onclick=()=>this.open();U.$("#relationClose").onclick=()=>this.close();
    U.$("#relationOverlay").onclick=e=>{if(e.target.id==="relationOverlay")this.close();};
    U.$("#relAdd").onclick=()=>this.add();
    U.$("#relSwap").onclick=()=>{const a=U.$("#relFrom"),b=U.$("#relTo"),v=a.value;a.value=b.value;b.value=v;this.updatePreview();};
    ["relFrom","relTo","relType"].forEach(id=>U.$(`#${id}`).addEventListener("change",()=>this.updatePreview()));
    U.$("#relTypeSetup").onclick=()=>{U.$("#relationTypePanel").classList.toggle("open");this.renderTypes();};
    U.$("#rtSave").onclick=()=>this.saveType();U.$("#rtCancelEdit").onclick=()=>this.cancelTypeEdit();
    U.$("#relationTypeBody").addEventListener("click",e=>{const b=e.target.closest("button[data-rt-action]");if(!b)return;const name=b.dataset.name;if(b.dataset.rtAction==="edit")this.editType(name);if(b.dataset.rtAction==="delete"){const used=Data.relationTypeUsage(name);if(used){alert(`Không thể xóa "${name}" vì đang được dùng bởi ${used} quan hệ.\nHãy đổi/đổi tên loại quan hệ trước.`);return;}if(confirm(`Xóa loại quan hệ "${name}"?`)){Data.deleteRelationType(name);this.render();App.refresh();}}});
    U.$("#relationBody").addEventListener("click",e=>{const b=e.target.closest("button[data-action]");if(!b)return;if(b.dataset.action==="delete"&&confirm("Xóa quan hệ này?")){Data.removeRelation(b.dataset.id);App.refresh();this.render();}if(b.dataset.action==="view"){this.close();Timeline.focusNote(b.dataset.target,true);}if(b.dataset.action==="pair"){this.close();RuleManager.openPair(b.dataset.from,b.dataset.to);}});
  },
  options(selected){return Data.notes.map((n,i)=>`<option value="${U.esc(n.id)}" ${n.id===selected?"selected":""}>${i+1}. ${U.esc(n.title)}${n.group?` [${U.esc(n.group)}]`:""}</option>`).join("");},
  typeOptions(selected){return Data.relationTypes.map(t=>`<option value="${U.esc(t.name)}" ${t.name===selected?"selected":""}>${U.esc(t.name)}</option>`).join("");},
  open(fromId=null){this.prefillFrom=fromId||this.prefillFrom;Timeline.hideQuickbar?.();U.$("#hoverTip")?.classList.remove("open");U.$("#relationOverlay").classList.add("open");this.render();},
  close(){U.$("#relationOverlay").classList.remove("open");this.prefillFrom=null;this.cancelTypeEdit();},
  add(){const fromId=U.$("#relFrom").value,toId=U.$("#relTo").value,type=U.$("#relType").value,note=U.$("#relNote").value.trim();if(!fromId||!toId){alert("Chọn Văn bản A và Văn bản B.");return;}if(fromId===toId){alert("Văn bản A và Văn bản B không được giống nhau.");return;}Data.addRelation({fromId,toId,type,note});U.$("#relNote").value="";App.refresh();this.render();U.toast("Đã thêm quan hệ");},
  updatePreview(){const a=Data.notes.find(n=>n.id===U.$("#relFrom").value),b=Data.notes.find(n=>n.id===U.$("#relTo").value),t=Data.relationType(U.$("#relType").value),p=U.$("#relationPreview");if(!a||!b||!t){p.textContent="Chọn hai văn bản và loại quan hệ để xem trước.";return;}p.innerHTML=`<b>${U.esc(a.title)}</b> — <span class="rel-verb" style="color:${t.color}">${U.esc(t.verb)}</span> → <b>${U.esc(b.title)}</b><div class="relation-dir-hint">Chiều quan hệ được lưu đúng như câu trên. Nếu thấy ngược nghĩa, bấm <b>⇄ Đổi chiều</b>.</div>`;},
  render(){const fromCurrent=this.prefillFrom||U.$("#relFrom")?.value||Data.notes[0]?.id||"",toCurrent=U.$("#relTo")?.value||Data.notes.find(n=>n.id!==fromCurrent)?.id||"",typeCurrent=U.$("#relType")?.value||Data.relationTypes[0]?.name||"Liên quan";U.$("#relFrom").innerHTML=this.options(fromCurrent);U.$("#relTo").innerHTML=this.options(toCurrent);U.$("#relType").innerHTML=this.typeOptions(typeCurrent);if(fromCurrent)U.$("#relFrom").value=fromCurrent;if(toCurrent)U.$("#relTo").value=toCurrent;if(Data.relationTypes.some(t=>t.name===typeCurrent))U.$("#relType").value=typeCurrent;U.$("#relationSummary").textContent=`${Data.relations.length} relations · ${Data.relationTypes.length} types`;const title=id=>Data.notes.find(n=>n.id===id)?.title||"Missing note";U.$("#relationBody").innerHTML=Data.relations.length?Data.relations.map(r=>{const t=Data.relationType(r.type);return `<tr><td class="relation-table-title">${U.esc(title(r.fromId))}</td><td><span class="rel-type" style="background:${t.color}22;color:${t.color}">${U.esc(r.type)}</span><div class="relation-dir-hint">${U.esc(t.verb)}</div></td><td class="relation-table-title">${U.esc(title(r.toId))}</td><td>${U.esc(r.note||"")}</td><td><button class="btn small" data-action="pair" data-from="${U.esc(r.fromId)}" data-to="${U.esc(r.toId)}" title="Đặt ràng buộc ngày riêng cho đúng cặp văn bản này">Ràng buộc ngày</button> <button class="btn small" data-action="view" data-target="${U.esc(r.toId)}">View B</button> <button class="btn small danger" data-action="delete" data-id="${U.esc(r.id)}">Delete</button></td></tr>`;}).join(""):'<tr><td colspan="5" class="muted">Chưa có quan hệ.</td></tr>';this.updatePreview();this.renderTypes();},
  renderTypes(){const body=U.$("#relationTypeBody");if(!body)return;body.innerHTML=Data.relationTypes.map(t=>{const used=Data.relationTypeUsage(t.name),line=t.lineStyle==="dashed"?"dashed":t.lineStyle==="dotted"?"dotted":"";return `<tr><td><span class="rel-type" style="background:${t.color}22;color:${t.color}">${U.esc(t.name)}</span></td><td><b>A</b> — ${U.esc(t.verb)} → <b>B</b></td><td style="color:${t.color}"><span class="relation-line-sample ${line}"></span>${U.esc(t.lineStyle)}</td><td>${used}</td><td><button class="btn small" data-rt-action="edit" data-name="${U.esc(t.name)}">Edit</button> <button class="btn small danger" data-rt-action="delete" data-name="${U.esc(t.name)}">Delete</button></td></tr>`;}).join("");},
  editType(name){const t=Data.relationType(name);this.editingType=t.name;U.$("#rtName").value=t.name;U.$("#rtVerb").value=t.verb;U.$("#rtColor").value=t.color;U.$("#rtLineStyle").value=t.lineStyle;U.$("#rtSave").textContent="Save changes";U.$("#rtCancelEdit").style.display="";},
  cancelTypeEdit(){this.editingType=null;if(U.$("#rtName"))U.$("#rtName").value="";if(U.$("#rtVerb"))U.$("#rtVerb").value="";if(U.$("#rtColor"))U.$("#rtColor").value="#6489a7";if(U.$("#rtLineStyle"))U.$("#rtLineStyle").value="solid";if(U.$("#rtSave"))U.$("#rtSave").textContent="＋ Thêm";if(U.$("#rtCancelEdit"))U.$("#rtCancelEdit").style.display="none";},
  saveType(){const name=U.$("#rtName").value.trim(),verb=U.$("#rtVerb").value.trim(),color=U.$("#rtColor").value,lineStyle=U.$("#rtLineStyle").value;if(!name){alert("Nhập tên loại quan hệ.");return;}if(!verb){alert("Nhập cụm từ hiển thị để câu quan hệ dễ hiểu.");return;}const exists=Data.relationTypes.find(t=>t.name.toLowerCase()===name.toLowerCase());if(exists&&!this.editingType){alert("Loại quan hệ này đã tồn tại. Hãy chọn Edit để sửa.");return;}Data.upsertRelationType(this.editingType,{name,verb,color,lineStyle});const old=this.editingType;this.cancelTypeEdit();App.refresh();this.render();U.toast(old?`Đã cập nhật ${name}`:`Đã thêm loại ${name}`);}
};

/* ========================= Rule Engine (v3.8) =========================
   Quy tắc "date":    với mỗi quan hệ A —[loại]→ B khớp bộ lọc, kiểm tra Δ = Date(A) − Date(B) ∈ [min; max]
   Quy tắc "require": mỗi văn bản khớp A phải có ≥1 quan hệ (đúng loại, đúng chiều) với văn bản khớp B
*/
const RuleEngine={
  issues:[],skipped:[],byNote:new Map(),byReference:new Map(),byAnyNote:new Map(),byRelation:new Map(),links:[],linksByNote:new Map(),_adj:null,_sel:null,
  selValues(sel){const raw=String(sel?.value??"");if(this._sel){const c=this._sel.get(raw);if(c)return c;}const v=raw.split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);if(this._sel)this._sel.set(raw,v);return v;},
  matches(n,sel){
    const kind=sel?.kind||"any";if(kind==="any")return true;
    const vals=this.selValues(sel);if(!vals.length)return true;
    if(kind==="tag")return n.tags.some(t=>vals.includes(t.toLowerCase()));
    if(kind==="group")return vals.includes(String(n.group||"").trim().toLowerCase());
    if(kind==="title"){const t=String(n.title||"").toLowerCase();return vals.some(v=>t.includes(v));}
    return false;
  },
  selLabel(sel){const kind=sel?.kind||"any",v=String(sel?.value||"").trim();if(kind==="any"||!v)return "bất kỳ văn bản";return kind==="tag"?`tag “${v}”`:kind==="group"?`group “${v}”`:`tiêu đề chứa “${v}”`;},
  unit(r){return r.unit==="working"?"ngày làm việc":"ngày";},
  typeMatch(rule,type){return !rule.relTypes.length||rule.relTypes.some(t=>t.toLowerCase()===String(type).toLowerCase());},
  typesLabel(rule){return rule.relTypes.length?rule.relTypes.join(" / "):"mọi loại quan hệ";},
  constraintText(rule){
    const u=this.unit(rule),mn=rule.min,mx=rule.max;
    if(mn==null&&mx==null)return "chưa đặt giới hạn ngày";
    if(mn!=null&&mx!=null){
      if(mn===0&&mx===0)return "A phải cùng ngày với B";
      if(mn===0)return `A cùng ngày hoặc sau B, muộn hơn tối đa ${mx} ${u}`;
      if(mn>0)return `A phải sau B từ ${mn} đến ${mx} ${u}`;
      if(mx===0)return `A cùng ngày hoặc trước B, sớm hơn tối đa ${-mn} ${u}`;
      if(mx<0)return `A phải trước B từ ${-mx} đến ${-mn} ${u}`;
      return `A − B phải trong khoảng ${mn} đến ${mx} ${u}`;
    }
    if(mn!=null){if(mn===0)return "A không được sớm hơn B (cùng ngày hoặc sau)";if(mn>0)return `A phải sau B ít nhất ${mn} ${u}`;return `A không được sớm hơn B quá ${-mn} ${u}`;}
    if(mx===0)return "A không được muộn hơn B (cùng ngày hoặc trước)";if(mx<0)return `A phải trước B ít nhất ${-mx} ${u}`;return `A không được muộn hơn B quá ${mx} ${u}`;
  },
  actualText(d,rule){const u=this.unit(rule);return d===0?"A cùng ngày với B":d>0?`A sau B ${d} ${u}`:`A trước B ${-d} ${u}`;},
  describe(rule){
    if(rule.mode==="pair"){const t=id=>Data.notes.find(n=>n.id===id)?.title||"(chưa chọn / đã xóa)";return `A = “${t(rule.aId)}” · B = “${t(rule.bId)}”: ${this.constraintText(rule)}`;}
    if(rule.mode==="require"){const dir=rule.direction==="out"?"A → B":rule.direction==="in"?"B → A":"chiều bất kỳ";return `Mỗi A = ${this.selLabel(rule.a)} phải có quan hệ ${this.typesLabel(rule)} (${dir}) với B = ${this.selLabel(rule.b)}`;}
    return `Nếu A = ${this.selLabel(rule.a)} —[${this.typesLabel(rule)}]→ B = ${this.selLabel(rule.b)} thì: ${this.constraintText(rule)}`;
  },
  holidaySet(){return new Set(Data.ruleSettings?.holidays||[]);},
  evaluateRule(rule,notes,hol){
    const res={checked:0,issues:[],skipped:[],links:[]};
    if(rule.mode==="pair"){
      const A=notes.get(rule.aId),B=notes.get(rule.bId);
      if(!A||!B){res.skipped.push({rule,severity:"info",noteIds:[],aId:A?.id||null,bId:B?.id||null,relId:null,msg:"Không tìm thấy văn bản A hoặc B (có thể đã bị xóa)"});return res;}
      if(!excelScopeMatch(rule,A,B)){res.skipped.push({rule,severity:"info",noteIds:[],msg:"Ngoài phạm vi Excel đã chọn"});return res;}
      if(rule.min==null&&rule.max==null)return res;
      res.checked=1;const link={rule,aId:A.id,bId:B.id,relId:null,status:"ok"};res.links.push(link);
      if(U.isPlaceholderDate(A.date_tag)||U.isPlaceholderDate(B.date_tag)){res.skipped.push({rule,severity:"info",noteIds:[A.id,B.id],aId:A.id,bId:B.id,relId:null,msg:"Chưa kiểm tra được: thiếu Date (đang dùng 01/01/1990)"});return res;}
      const dA=U.parseDate(A.date_tag),dB=U.parseDate(B.date_tag),d=rule.unit==="working"?U.workDiff(dA,dB,hol):Math.round(U.dayDiff(dA,dB));res.delta=d;
      const rel=Data.relations.find(r=>(r.fromId===A.id&&r.toId===B.id)||(r.fromId===B.id&&r.toId===A.id));
      if((rule.min!=null&&d<rule.min)||(rule.max!=null&&d>rule.max)){link.status=rule.severity;link.relId=null;}
      if((rule.min!=null&&d<rule.min)||(rule.max!=null&&d>rule.max))res.issues.push({rule,severity:rule.severity,noteIds:[A.id,B.id],ownerId:A.id,referenceIds:[B.id],aId:A.id,bId:B.id,relId:rel?.id||null,delta:d,msg:`${this.constraintText(rule)}. Thực tế: ${this.actualText(d,rule)}`});
      return res;
    }
    if(rule.mode==="require"){
      const adj=this._adj||this.relAdjacency();
      for(const n of Data.notes){
        if(!this.matches(n,rule.a)||(rule.excelScope&&rule.excelScope!=="any"&&!n.excel))continue;res.checked++;
        const ok=(adj.get(n.id)||[]).some(r=>{
          if(!this.typeMatch(rule,r.type))return false;let other=null;
          if((rule.direction==="out"||rule.direction==="any")&&r.fromId===n.id)other=r.toId;
          if(!other&&(rule.direction==="in"||rule.direction==="any")&&r.toId===n.id)other=r.fromId;
          const o=other&&notes.get(other);return !!o&&this.matches(o,rule.b)&&excelScopeMatch(rule,n,o);
        });
        if(!ok)res.issues.push({rule,severity:rule.severity,noteIds:[n.id],ownerId:n.id,referenceIds:[],aId:n.id,bId:null,relId:null,msg:`Thiếu quan hệ bắt buộc ${this.typesLabel(rule)} với ${this.selLabel(rule.b)}`});
      }
      return res;
    }
    if(rule.min==null&&rule.max==null)return res;
    for(const r of Data.relations){
      if(!this.typeMatch(rule,r.type))continue;
      const A=notes.get(r.fromId),B=notes.get(r.toId);if(!A||!B)continue;
      if(!this.matches(A,rule.a)||!this.matches(B,rule.b)||!excelScopeMatch(rule,A,B))continue;
      res.checked++;const link={rule,aId:A.id,bId:B.id,relId:r.id,status:"ok"};res.links.push(link);
      if(U.isPlaceholderDate(A.date_tag)||U.isPlaceholderDate(B.date_tag)){res.skipped.push({rule,severity:"info",noteIds:[A.id,B.id],aId:A.id,bId:B.id,relId:r.id,msg:"Chưa kiểm tra được: thiếu Date (đang dùng 01/01/1990)"});continue;}
      const dA=U.parseDate(A.date_tag),dB=U.parseDate(B.date_tag);if(!dA||!dB)continue;
      const d=rule.unit==="working"?U.workDiff(dA,dB,hol):Math.round(U.dayDiff(dA,dB));
      if((rule.min!=null&&d<rule.min)||(rule.max!=null&&d>rule.max))link.status=rule.severity;
      if((rule.min!=null&&d<rule.min)||(rule.max!=null&&d>rule.max))
        res.issues.push({rule,severity:rule.severity,noteIds:[A.id,B.id],ownerId:A.id,referenceIds:[B.id],aId:A.id,bId:B.id,relId:r.id,delta:d,msg:`${this.constraintText(rule)}. Thực tế: ${this.actualText(d,rule)}`});
    }
    return res;
  },
  relAdjacency(){const m=new Map();for(const r of Data.relations){let a=m.get(r.fromId);if(!a)m.set(r.fromId,a=[]);a.push(r);if(r.toId!==r.fromId){let b=m.get(r.toId);if(!b)m.set(r.toId,b=[]);b.push(r);}}return m;},
  evaluate(){
    this.issues=[];this.skipped=[];this.byNote=new Map();this.byReference=new Map();this.byAnyNote=new Map();this.byRelation=new Map();this.links=[];this.linksByNote=new Map();
    const notes=new Map(Data.notes.map(n=>[n.id,n])),hol=this.holidaySet();this._adj=this.relAdjacency();this._sel=new Map();
    try{
    for(const rule of Data.rules||[]){
      if(!rule.enabled)continue;
      const res=this.evaluateRule(rule,notes,hol);
      this.skipped.push(...res.skipped);
      for(const l of res.links){this.links.push(l);for(const id of l.aId===l.bId?[l.aId]:[l.aId,l.bId]){let arr=this.linksByNote.get(id);if(!arr)this.linksByNote.set(id,arr=[]);arr.push(l);}}
      for(const iss of res.issues){
        this.issues.push(iss);
        const owner=iss.ownerId||iss.aId||iss.noteIds?.[0];
        if(owner){if(!this.byNote.has(owner))this.byNote.set(owner,[]);this.byNote.get(owner).push(iss);}
        for(const id of iss.referenceIds||[]){if(!id||id===owner)continue;if(!this.byReference.has(id))this.byReference.set(id,[]);this.byReference.get(id).push(iss);}
        for(const id of iss.noteIds||[]){if(!this.byAnyNote.has(id))this.byAnyNote.set(id,[]);this.byAnyNote.get(id).push(iss);}
        if(iss.relId&&this.byRelation.get(iss.relId)!=="error")this.byRelation.set(iss.relId,iss.severity);
      }
    }
    }finally{this._adj=null;this._sel=null;}
    this.issues.sort((a,b)=>(a.severity==="error"?0:1)-(b.severity==="error"?0:1));
  },
  pairState(rule){if(!rule.enabled)return{cls:"off",text:"đang tắt"};const res=this.evaluateRule(rule,new Map(Data.notes.map(n=>[n.id,n])),this.holidaySet());if(res.skipped.length)return{cls:"skip",text:res.skipped[0].msg};if(!res.checked)return{cls:"skip",text:"chưa đặt giới hạn ngày"};if(res.issues.length)return{cls:rule.severity,text:`Vi phạm – thực tế ${this.actualText(res.delta,rule)}`};return{cls:"ok",text:`Đạt – thực tế ${this.actualText(res.delta,rule)}`};},
  severityOf(id){const l=this.byNote.get(id);return l?.some(i=>i.severity==="error")?"error":"warning";},
  countFor(ruleId){return this.issues.filter(i=>i.rule.id===ruleId).length;},
  sevLabel(s){return s==="error"?"Lỗi":s==="warning"?"Cảnh báo":"Bỏ qua";},
  decorateCard(card,id){
    const own=this.byNote.get(id),refs=this.byReference.get(id);
    if(own?.length){
      const sev=this.severityOf(id);card.classList.add(`rule-${sev}`);
      const bd=document.createElement("span");bd.className=`rule-badge ${sev}`;bd.innerHTML=`${U.icon("alert")}${own.length>1?`<span>${own.length}</span>`:""}`;card.appendChild(bd);
      card.title=`${own.map(i=>`${i.severity==="error"?"⛔":"⚠"} Mốc cần kiểm tra · ${i.rule.name}: ${i.msg}`).join("\n")}\n────────\n${card.title}`;
    }else if(refs?.length){
      card.classList.add("rule-reference");const bd=document.createElement("span");bd.className="rule-ref-badge";bd.textContent=`REF${refs.length>1?` ${refs.length}`:""}`;card.appendChild(bd);
      card.title=`${refs.map(i=>`Tham chiếu cho rule: ${i.rule.name}`).join("\n")}\n────────\n${card.title}`;
    }
  },
  tipHtml(id){const l=this.byAnyNote.get(id);if(!l?.length)return "";return `<div class="tip-rules">${l.slice(0,4).map(i=>{const role=(i.ownerId||i.aId)===id?"Cần kiểm tra":"Tham chiếu";return `${i.severity==="error"?"⛔":"⚠"} <b>${U.esc(i.rule.name)}</b> · ${role}: ${U.esc(i.msg)}`;}).join("<br>")}${l.length>4?`<br>+${l.length-4} rule liên quan`:""}</div>`;},
  detailHtml(id){
    const l=this.byAnyNote.get(id);if(!l?.length)return "";
    return `<div class="rule-info"><b>Rule liên quan (${l.length})</b>${l.map(i=>{
      const isOwner=(i.ownerId||i.aId)===id,otherId=i.aId===id?i.bId:i.aId,o=otherId&&Data.notes.find(x=>x.id===otherId),role=isOwner?"Mốc cần kiểm tra (A)":"Mốc tham chiếu (B)";
      return `<div class="rule-issue ${i.severity}"><div><span class="rule-sev ${i.severity}">${this.sevLabel(i.severity)}</span> <b>${U.esc(i.rule.name)}</b></div><div class="muted">Vai trò node này: <b>${role}</b></div><div>${U.esc(i.msg)}</div>${o?`<a href="#" data-related-id="${U.esc(otherId)}">↳ Node còn lại: ${U.esc(o.title)} (${U.esc(o.date_tag)})</a>`:""}${i.rule.note?`<div class="muted">📎 ${U.esc(i.rule.note)}</div>`:""}</div>`;
    }).join("")}</div>`;
  }
};

/* ========================= Rule Manager (UI) ========================= */
const RuleManager={
  editing:null,tab:"rules",issueFilter:null,
  KIND_OPTS:'<option value="any">Bất kỳ văn bản</option><option value="tag">Theo Tag</option><option value="group">Theo Group</option><option value="title">Tiêu đề chứa</option>',
  FIELDS:["rfExcelScope","rfName","rfMode","rfSeverity","rfAKind","rfAVal","rfBKind","rfBVal","rfMin","rfMax","rfUnit","rfDir","rfNote","rfPairA","rfPairB"],
  init(){
    U.$("#btnRules").onclick=()=>this.open();U.$("#ruleClose").onclick=()=>this.close();
    U.$("#ruleOverlay").onclick=e=>{if(e.target.id==="ruleOverlay")this.close();};
    document.querySelectorAll("[data-rtab]").forEach(b=>b.onclick=()=>this.setTab(b.dataset.rtab));
    U.$("#rfAKind").innerHTML=this.KIND_OPTS;U.$("#rfBKind").innerHTML=this.KIND_OPTS;
    for(const id of this.FIELDS){const el=U.$(`#${id}`);el.addEventListener("input",()=>this.updatePreview());el.addEventListener("change",()=>this.updatePreview());}
    U.$("#rfAKind").addEventListener("change",()=>this.updateValueOptions("A"));U.$("#rfBKind").addEventListener("change",()=>this.updateValueOptions("B"));
    U.$("#rfTypes").addEventListener("change",()=>this.updatePreview());
    U.$("#rfPreset").onchange=e=>{this.applyPreset(e.target.value);e.target.value="";};
    U.$("#rfPairSwap").onclick=()=>{const a=U.$("#rfPairA"),b=U.$("#rfPairB"),v=a.value;a.value=b.value;b.value=v;this.updatePreview();};U.$("#rfSave").onclick=()=>this.save();U.$("#rfCancel").onclick=()=>this.resetForm();
    U.$("#rfResetDefaults").onclick=()=>{if(!confirm("Thêm các quy tắc mẫu? (quy tắc trùng tên sẽ được bỏ qua)"))return;const names=new Set(Data.rules.map(r=>r.name.toLowerCase()));let added=0;for(const r of Data.defaultRules())if(!names.has(r.name.toLowerCase())){Data.rules.push(r);added++;}Data.save();App.refresh();this.render();U.toast(`Đã thêm ${added} quy tắc mẫu`);};
    U.$("#rfHolidaySave").onclick=()=>{Data.ruleSettings=Data.sanitizeRuleSettings({holidays:U.$("#rfHolidays").value});Data.save();App.refresh();this.render();U.toast(`Đã lưu ${Data.ruleSettings.holidays.length} ngày nghỉ`);};
    U.$("#ruleBody").addEventListener("change",e=>{const c=e.target.closest("input[data-rule-toggle]");if(!c)return;const r=Data.rules.find(x=>x.id===c.dataset.ruleToggle);if(r){r.enabled=c.checked;Data.save();App.refresh();this.render();}});
    U.$("#ruleBody").addEventListener("click",e=>{
      const b=e.target.closest("button[data-ra]");if(!b)return;const r=Data.rules.find(x=>x.id===b.dataset.id);if(!r)return;
      if(b.dataset.ra==="edit")this.fillForm(r);
      if(b.dataset.ra==="dup"){const c=Data.sanitizeRule({...r,id:U.uuid(),name:`${r.name} (bản sao)`.slice(0,120),a:{...r.a},b:{...r.b},relTypes:[...r.relTypes]});Data.rules.push(c);Data.save();App.refresh();this.render();this.fillForm(c);}
      if(b.dataset.ra==="del"&&confirm(`Xóa quy tắc "${r.name}"?`)){Data.rules=Data.rules.filter(x=>x.id!==r.id);if(this.editing===r.id)this.resetForm();Data.save();App.refresh();this.render();}
      if(b.dataset.ra==="issues"){this.issueFilter=r.id;this.setTab("issues");}
    });
    U.$("#issueBody").addEventListener("click",e=>{const b=e.target.closest("button[data-go]");if(!b)return;this.close();Timeline.focusNote(b.dataset.go,true);});
    U.$("#issueFilterBar").addEventListener("click",e=>{if(e.target.closest("[data-clear-filter]")){this.issueFilter=null;this.render();}});
    this.resetForm();
  },
  open(tab){Timeline.hideQuickbar?.();U.$("#hoverTip")?.classList.remove("open");if(tab)this.tab=tab;U.$("#ruleOverlay").classList.add("open");this.render();},
  close(){U.$("#ruleOverlay").classList.remove("open");},
  setTab(t){this.tab=t;this.render();},
  typeBoxes(selected){
    const sel=new Set((selected||[]).map(x=>x.toLowerCase())),names=Data.relationTypes.map(t=>t.name);
    for(const s of selected||[])if(!names.some(n=>n.toLowerCase()===s.toLowerCase()))names.push(s);
    U.$("#rfTypes").innerHTML=names.map(n=>{const t=Data.relationType(n);return `<label class="rule-type-chip" style="--c:${t.color}"><input type="checkbox" value="${U.esc(n)}" ${sel.has(n.toLowerCase())?"checked":""}>${U.esc(n)}</label>`;}).join("");
  },
  selectedTypes(){return[...U.$("#rfTypes").querySelectorAll("input:checked")].map(c=>c.value);},
  updateValueOptions(side){
    const kind=U.$(`#rf${side}Kind`).value,input=U.$(`#rf${side}Val`);
    const vals=kind==="tag"?Data.allTags():kind==="group"?Data.allGroups():kind==="title"?[...new Set(Data.notes.map(n=>n.title))].slice(0,300):[];
    U.$(`#ruleValues${side}`).innerHTML=vals.map(v=>`<option value="${U.esc(v)}"></option>`).join("");
    input.disabled=kind==="any";input.placeholder=kind==="any"?"(không cần giá trị)":kind==="title"?"Từ khóa trong tiêu đề, cách nhau dấu phẩy":"Giá trị; nhiều giá trị cách nhau dấu phẩy";
    if(kind==="any")input.value="";
  },
  applyPreset(p){const mn=U.$("#rfMin"),mx=U.$("#rfMax");const map={gte:[0,""],gt:[1,""],lte:["",0],lt:["",-1],same:[0,0],within:[0,(+mx.value>0?mx.value:15)]};if(!map[p])return;[mn.value,mx.value]=map[p];if(U.$("#rfMode").value==="require")U.$("#rfMode").value="date";this.updatePreview();},
  syncMode(){const m=U.$("#rfMode").value;U.$("#rfDateBox").classList.toggle("hidden",m==="require");U.$("#rfReqBox").classList.toggle("hidden",m!=="require");U.$("#rfSentence").classList.toggle("hidden",m==="pair");U.$("#rfPairBox").classList.toggle("hidden",m!=="pair");U.$("#rfName").placeholder=m==="pair"?"Có thể để trống → tự đặt tên theo 2 văn bản":"Ví dụ: QĐ phê duyệt không sớm hơn Tờ trình";},
  pairOptions(){const notes=[...Data.notes].sort((a,b)=>(U.parseDate(a.date_tag)-U.parseDate(b.date_tag))||a.title.localeCompare(b.title,"vi"));for(const id of ["rfPairA","rfPairB"]){const sel=U.$(`#${id}`),cur=sel.value;sel.innerHTML=`<option value="">— chọn văn bản —</option>`+notes.map(n=>`<option value="${U.esc(n.id)}">${U.esc(U.isPlaceholderDate(n.date_tag)?"(chưa có ngày)":n.date_tag)} · ${U.esc(n.title)}</option>`).join("");if(cur&&Data.notes.some(n=>n.id===cur))sel.value=cur;}},
  openPair(aId,bId){this.open("rules");this.resetForm();U.$("#rfMode").value="pair";U.$("#rfPairA").value=aId||"";U.$("#rfPairB").value=bId||"";this.updatePreview();(bId?U.$("#rfPreset"):U.$("#rfPairB")).focus();},
  autoPairName(a,b){const t=id=>Data.notes.find(n=>n.id===id)?.title||"?";const base=`${t(a)} ↔ ${t(b)}`.slice(0,110);let name=base,i=2;while(Data.rules.some(r=>r.id!==this.editing&&r.name.toLowerCase()===name.toLowerCase()))name=`${base} (${i++})`;return name;},
  pairPreview(r,res,unset){const A=Data.notes.find(n=>n.id===r.aId),B=Data.notes.find(n=>n.id===r.bId);let body;if(!A||!B)body=`<div class="bad">Chọn Văn bản A và Văn bản B.</div>`;else if(A.id===B.id)body=`<div class="bad">A và B phải là 2 văn bản khác nhau.</div>`;else if(unset)body=`<div class="bad">Chưa có Δ tối thiểu / tối đa – chọn “Mẫu nhanh” hoặc nhập số ngày.</div>`;else if(res.skipped.length)body=`<div>${U.esc(res.skipped[0].msg)}</div>`;else body=`<div>Hiện tại: A = ${U.esc(A.date_tag)}, B = ${U.esc(B.date_tag)} → ${U.esc(RuleEngine.actualText(res.delta,r))} → ${res.issues.length?'<b class="bad">Vi phạm</b>':'<b class="ok">Đạt</b>'}</div>`;return `<div><span class="rule-sev ${r.severity}">${RuleEngine.sevLabel(r.severity)}</span> ${U.esc(RuleEngine.describe(r))}</div>${body}`;},
  rawForm(){const cur=this.editing&&Data.rules.find(r=>r.id===this.editing);return{id:this.editing||undefined,name:U.$("#rfName").value,enabled:cur?cur.enabled:true,mode:U.$("#rfMode").value,excelScope:U.$("#rfExcelScope").value,severity:U.$("#rfSeverity").value,a:{kind:U.$("#rfAKind").value,value:U.$("#rfAVal").value},b:{kind:U.$("#rfBKind").value,value:U.$("#rfBVal").value},aId:U.$("#rfPairA").value,bId:U.$("#rfPairB").value,relTypes:this.selectedTypes(),min:U.$("#rfMin").value,max:U.$("#rfMax").value,unit:U.$("#rfUnit").value,direction:U.$("#rfDir").value,note:U.$("#rfNote").value};},
  updatePreview(){
    this.syncMode();
    const r=Data.sanitizeRule({...this.rawForm(),name:U.$("#rfName").value.trim()||"(chưa đặt tên)"}),el=U.$("#rfPreview");
    const res=RuleEngine.evaluateRule(r,new Map(Data.notes.map(n=>[n.id,n])),RuleEngine.holidaySet());
    const unset=r.mode!=="require"&&r.min==null&&r.max==null;if(r.mode==="pair"){el.innerHTML=this.pairPreview(r,res,unset);return;}
    el.innerHTML=`<div><span class="rule-sev ${r.severity}">${RuleEngine.sevLabel(r.severity)}</span> ${U.esc(RuleEngine.describe(r))}</div>`+
      (unset?`<div class="bad">Chưa có Δ tối thiểu / tối đa – chọn “Mẫu nhanh” hoặc nhập số ngày.</div>`:
      `<div>Chạy thử trên dữ liệu hiện tại: <b>${res.checked}</b> ${r.mode==="require"?"văn bản khớp A":"cặp quan hệ khớp"} · <b class="${res.issues.length?"bad":"ok"}">${res.issues.length} vi phạm</b>${res.skipped.length?` · ${res.skipped.length} bỏ qua (thiếu Date)`:""}</div>`);
  },
  fillForm(r){
    this.editing=r.id;U.$("#rfExcelScope").value=r.excelScope||"any";U.$("#rfName").value=r.name;U.$("#rfMode").value=r.mode;U.$("#rfSeverity").value=r.severity;
    U.$("#rfAKind").value=r.a.kind;U.$("#rfBKind").value=r.b.kind;this.updateValueOptions("A");this.updateValueOptions("B");U.$("#rfAVal").value=r.a.value;U.$("#rfBVal").value=r.b.value;
    U.$("#rfMin").value=r.min??"";U.$("#rfMax").value=r.max??"";U.$("#rfUnit").value=r.unit;U.$("#rfDir").value=r.direction;U.$("#rfNote").value=r.note||"";
    this.typeBoxes(r.relTypes);this.pairOptions();U.$("#rfPairA").value=r.aId||"";U.$("#rfPairB").value=r.bId||"";U.$("#rfSave").textContent="Lưu thay đổi";U.$("#rfCancel").style.display="";
    if(this.tab!=="rules")this.setTab("rules");this.updatePreview();U.$("#ruleTabRules").scrollTo({top:0,behavior:"smooth"});U.$("#rfName").focus();
  },
  resetForm(){
    this.editing=null;for(const id of ["rfName","rfAVal","rfBVal","rfMin","rfMax","rfNote"])U.$(`#${id}`).value="";
    U.$("#rfExcelScope").value="any";U.$("#rfMode").value="date";U.$("#rfSeverity").value="error";U.$("#rfAKind").value="any";U.$("#rfBKind").value="any";U.$("#rfUnit").value="calendar";U.$("#rfDir").value="out";
    this.typeBoxes([]);this.pairOptions();U.$("#rfPairA").value="";U.$("#rfPairB").value="";this.updateValueOptions("A");this.updateValueOptions("B");U.$("#rfSave").textContent="＋ Thêm quy tắc";U.$("#rfCancel").style.display="none";this.updatePreview();
  },
  save(){
    const raw=this.rawForm(),toNum=v=>String(v).trim()===""?null:Number(v);
    if(raw.mode==="pair"){if(!raw.aId||!raw.bId){alert("Chọn Văn bản A và Văn bản B.");return;}if(raw.aId===raw.bId){alert("Văn bản A và B phải khác nhau.");return;}if(!String(raw.name).trim())raw.name=this.autoPairName(raw.aId,raw.bId);}if(!String(raw.name).trim()){alert("Nhập tên quy tắc.");U.$("#rfName").focus();return;}
    const mn=toNum(raw.min),mx=toNum(raw.max);
    if(raw.mode!=="require"&&mn==null&&mx==null){alert("Nhập ít nhất Δ tối thiểu hoặc Δ tối đa (hoặc chọn Mẫu nhanh).");return;}
    if(mn!=null&&mx!=null&&mn>mx){alert("Δ tối thiểu phải ≤ Δ tối đa.");return;}
    if(raw.mode!=="pair"&&raw.a.kind!=="any"&&!String(raw.a.value).trim()){alert("Nhập giá trị lọc cho Văn bản A (hoặc chọn “Bất kỳ văn bản”).");return;}
    if(raw.mode!=="pair"&&raw.b.kind!=="any"&&!String(raw.b.value).trim()){alert("Nhập giá trị lọc cho Văn bản B (hoặc chọn “Bất kỳ văn bản”).");return;}
    const r=Data.sanitizeRule(raw);
    if(Data.rules.some(x=>x.id!==r.id&&x.name.toLowerCase()===r.name.toLowerCase())){alert("Đã có quy tắc cùng tên.");return;}
    const i=Data.rules.findIndex(x=>x.id===r.id);if(i>=0)Data.rules[i]=r;else Data.rules.push(r);
    Data.save();const was=this.editing;this.resetForm();App.refresh();this.render();U.toast(was?"Đã cập nhật quy tắc":"Đã thêm quy tắc");
  },
  render(){
    document.querySelectorAll("[data-rtab]").forEach(b=>b.classList.toggle("active",b.dataset.rtab===this.tab));
    U.$("#ruleTabRules").classList.toggle("hidden",this.tab!=="rules");U.$("#ruleTabIssues").classList.toggle("hidden",this.tab!=="issues");
    const n=RuleEngine.issues.length;
    U.$("#ruleSummary").textContent=`${Data.rules.filter(r=>r.enabled).length}/${Data.rules.length} quy tắc bật · ${n} vi phạm · ${RuleEngine.byNote.size} node`;
    U.$("#ruleIssueCount").textContent=n?`(${n})`:"";
    this.typeBoxes(this.selectedTypes());this.pairOptions();
    if(document.activeElement!==U.$("#rfHolidays"))U.$("#rfHolidays").value=(Data.ruleSettings.holidays||[]).join(", ");
    U.$("#ruleBody").innerHTML=Data.rules.length?Data.rules.map(r=>{const c=RuleEngine.countFor(r.id);return `<tr class="${r.enabled?"":"rule-off"}"><td><input type="checkbox" data-rule-toggle="${U.esc(r.id)}" ${r.enabled?"checked":""} title="Bật/tắt"></td><td>${r.mode==="pair"?'<span class="rule-kind">2 văn bản</span>':""}<b>${U.esc(r.name)}</b><div class="relation-dir-hint">${U.esc(RuleEngine.describe(r))}${r.unit==="working"&&r.mode==="date"?"":""}</div>${r.note?`<div class="relation-dir-hint">📎 ${U.esc(r.note)}</div>`:""}</td><td><span class="rule-sev ${r.severity}">${RuleEngine.sevLabel(r.severity)}</span></td><td>${r.enabled?(c?`<b style="color:${r.severity==="error"?"#b0413c":"#8a5a00"}">${c}</b>`:"0"):"–"}</td><td><button class="btn small" data-ra="edit" data-id="${U.esc(r.id)}">Edit</button> <button class="btn small" data-ra="dup" data-id="${U.esc(r.id)}">Nhân bản</button> ${c?`<button class="btn small" data-ra="issues" data-id="${U.esc(r.id)}">Xem</button> `:""}<button class="btn small danger" data-ra="del" data-id="${U.esc(r.id)}">Delete</button></td></tr>`;}).join(""):'<tr><td colspan="5" class="muted">Chưa có quy tắc. Bấm “Nạp quy tắc mẫu” hoặc tạo mới ở trên.</td></tr>';
    this.renderIssues();this.updatePreview();
  },
  renderIssues(){
    const f=this.issueFilter,fr=f&&Data.rules.find(r=>r.id===f);
    U.$("#issueFilterBar").innerHTML=fr?`Đang lọc theo quy tắc: <b>${U.esc(fr.name)}</b> <button class="btn small" data-clear-filter="1">× Bỏ lọc</button>`:`Tất cả vi phạm của các quy tắc đang bật. Click “Xem” để nhảy tới node trên Timeline.`;
    const notes=new Map(Data.notes.map(n=>[n.id,n]));
    const cell=id=>{const n=id&&notes.get(id);return n?`<b>${U.esc(n.title)}</b><div class="relation-dir-hint">${U.esc(n.date_tag)}${n.group?` · ${U.esc(n.group)}`:""}</div>`:'<span class="muted">—</span>';};
    const row=(i,cls="")=>`<tr class="${cls}"><td><span class="rule-sev ${i.severity}">${RuleEngine.sevLabel(i.severity)}</span></td><td>${U.esc(i.rule.name)}</td><td>${cell(i.aId)}</td><td>${cell(i.bId)}</td><td>${U.esc(i.msg)}</td><td>${i.aId?`<button class="btn small" data-go="${U.esc(i.aId)}">A</button> `:""}${i.bId?`<button class="btn small" data-go="${U.esc(i.bId)}">B</button>`:""}</td></tr>`;
    const list=RuleEngine.issues.filter(i=>!f||i.rule.id===f),sk=RuleEngine.skipped.filter(i=>!f||i.rule.id===f);
    U.$("#issueBody").innerHTML=(list.length||sk.length)?list.map(i=>row(i)).join("")+sk.map(i=>row(i,"rule-skip")).join(""):'<tr><td colspan="6" class="muted">✓ Không có vi phạm.</td></tr>';
  }
};

/* ========================= Custom Fields (v3.9) ========================= */
const Fields={
  TYPES:{text:"Văn bản ngắn",longtext:"Văn bản dài",number:"Số",date:"Ngày",select:"Danh sách chọn"},
  value(n,key){return String(n?.fields?.[key]??"").trim();},
  filled(n){return Data.fieldDefs.map(d=>({d,v:this.value(n,d.key)})).filter(x=>x.v);},
  cardText(n){return Data.fieldDefs.filter(d=>d.showOnCard).map(d=>this.value(n,d.key)).filter(Boolean).join(" · ");},
  detailHtml(n){const f=this.filled(n);return f.length?`<div class="kv-list">${f.map(({d,v})=>`<div class="kv"><span>${U.esc(d.label)}</span><b>${U.esc(v)}</b></div>`).join("")}</div>`:"";},
  tipHtml(n){const f=this.filled(n);return f.length?`<div class="tip-tags">${f.map(({d,v})=>`${U.esc(d.label)}: ${U.esc(v.length>60?v.slice(0,59)+"…":v)}`).join("<br>")}</div>`:"";},
  suggestions(key){return[...new Set(Data.notes.map(n=>this.value(n,key)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi")).slice(0,300);},
  renderEditor(values){
    const box=U.$("#customFields");if(!box)return;values=values||{};
    if(!Data.fieldDefs.length){box.innerHTML=`<div class="empty-hint">Chưa có trường bổ sung. <button class="link-btn" data-open-fields="1">+ Thêm trường</button><br>Ví dụ: Người phụ trách, Nhà thầu, Số hợp đồng, Giá trị…</div>`;return;}
    box.innerHTML=Data.fieldDefs.map(d=>{
      const raw=String(values[d.key]??""),v=U.esc(raw);let input;
      if(d.type==="longtext")input=`<textarea class="input" data-cf="${d.key}" rows="3">${v}</textarea>`;
      else if(d.type==="select")input=`<select class="input" data-cf="${d.key}"><option value="">—</option>${d.options.map(o=>`<option value="${U.esc(o)}" ${o===raw?"selected":""}>${U.esc(o)}</option>`).join("")}${raw&&!d.options.includes(raw)?`<option value="${v}" selected>${v}</option>`:""}</select>`;
      else if(d.type==="number")input=`<input class="input" type="number" step="any" data-cf="${d.key}" value="${v}">`;
      else if(d.type==="date")input=`<input class="input" data-cf="${d.key}" value="${v}" placeholder="dd/mm/yyyy">`;
      else input=`<input class="input" data-cf="${d.key}" value="${v}" list="dl_${d.key}" autocomplete="off"><datalist id="dl_${d.key}">${this.suggestions(d.key).map(s=>`<option value="${U.esc(s)}"></option>`).join("")}</datalist>`;
      return `<div class="field"><label>${U.esc(d.label)}</label>${input}</div>`;
    }).join("");
  },
  readEditor(){const out={};U.$("#customFields")?.querySelectorAll("[data-cf]").forEach(el=>{const v=el.value.trim();if(v)out[el.dataset.cf]=v;});return out;},
  validate(values){for(const d of Data.fieldDefs){const v=values[d.key];if(!v)continue;if(d.type==="date"&&!U.parseDate(v))return `“${d.label}”: ngày phải theo dạng dd/mm/yyyy.`;if(d.type==="number"&&!Number.isFinite(Number(String(v).replace(/\s/g,""))))return `“${d.label}”: phải là số.`;}return null;},
  normalize(values){for(const d of Data.fieldDefs){const v=values[d.key];if(!v)continue;if(d.type==="date")values[d.key]=U.fmtDate(U.parseDate(v));if(d.type==="number")values[d.key]=String(Number(String(v).replace(/\s/g,"")));}return values;}
};

/* ========================= Field Manager (UI) ========================= */
const FieldManager={
  editing:null,
  init(){
    U.$("#btnFields").onclick=()=>this.open();U.$("#fieldClose").onclick=()=>this.close();
    U.$("#fieldOverlay").onclick=e=>{if(e.target.id==="fieldOverlay")this.close();};
    U.$("#ffType").onchange=()=>this.syncType();U.$("#ffSave").onclick=()=>this.save();U.$("#ffCancel").onclick=()=>this.reset();
    U.$("#ffLabel").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();this.save();}});
    U.$("#fieldBody").addEventListener("click",e=>{
      const b=e.target.closest("button[data-fa]");if(!b)return;const key=b.dataset.key,i=Data.fieldDefs.findIndex(d=>d.key===key);if(i<0)return;const d=Data.fieldDefs[i],a=b.dataset.fa;
      if(a==="edit")this.edit(d);
      if(a==="up"&&i>0){[Data.fieldDefs[i-1],Data.fieldDefs[i]]=[Data.fieldDefs[i],Data.fieldDefs[i-1]];this.commit();}
      if(a==="down"&&i<Data.fieldDefs.length-1){[Data.fieldDefs[i+1],Data.fieldDefs[i]]=[Data.fieldDefs[i],Data.fieldDefs[i+1]];this.commit();}
      if(a==="del"){const used=Data.fieldUsage(key);if(!confirm(used?`Xóa trường “${d.label}” và dữ liệu của trường này trong ${used} note?`:`Xóa trường “${d.label}”?`))return;Data.fieldDefs.splice(i,1);for(const n of Data.notes)if(n.fields)delete n.fields[key];if(Timeline.viewMode===`field:${key}`){Timeline.viewMode="free";localStorage.setItem("t17timeline_view_mode","free");}if(this.editing===key)this.reset();this.commit();U.toast(`Đã xóa trường “${d.label}”`);}
    });
    U.$("#fieldBody").addEventListener("change",e=>{const c=e.target.closest("input[data-card]");if(!c)return;const d=Data.fieldDefs.find(x=>x.key===c.dataset.card);if(d){d.showOnCard=c.checked;this.commit();}});
    this.reset();
  },
  open(){Timeline.hideQuickbar?.();U.$("#fieldOverlay").classList.add("open");this.render();setTimeout(()=>U.$("#ffLabel").focus(),30);},
  close(){U.$("#fieldOverlay").classList.remove("open");},
  syncType(){U.$("#ffOptionsWrap").classList.toggle("hidden",U.$("#ffType").value!=="select");},
  reset(){this.editing=null;U.$("#ffLabel").value="";U.$("#ffType").value="text";U.$("#ffOptions").value="";U.$("#ffCard").checked=false;U.$("#ffSave").textContent="Thêm trường";U.$("#ffCancel").style.display="none";this.syncType();},
  edit(d){this.editing=d.key;U.$("#ffLabel").value=d.label;U.$("#ffType").value=d.type;U.$("#ffOptions").value=d.options.join("\n");U.$("#ffCard").checked=d.showOnCard;U.$("#ffSave").textContent="Lưu thay đổi";U.$("#ffCancel").style.display="";this.syncType();U.$("#ffLabel").focus();},
  save(){
    const label=U.$("#ffLabel").value.trim();if(!label){alert("Nhập tên trường.");U.$("#ffLabel").focus();return;}
    const nk=IO.normKey(label);if(Object.values(IO.aliases).flat().some(a=>IO.normKey(a)===nk)){alert(`“${label}” trùng tên cột có sẵn của app (Title, Tags, Date, Group…). Hãy đặt tên khác.`);return;}
    if(Data.fieldDefs.some(d=>d.key!==this.editing&&d.label.toLowerCase()===label.toLowerCase())){alert("Đã có trường cùng tên.");return;}
    const d=Data.sanitizeFieldDef({label,type:U.$("#ffType").value,options:U.$("#ffOptions").value,showOnCard:U.$("#ffCard").checked});
    if(d.type==="select"&&!d.options.length){alert("Kiểu “Danh sách chọn” cần ít nhất 1 lựa chọn.");return;}
    if(this.editing){d.key=this.editing;const i=Data.fieldDefs.findIndex(x=>x.key===this.editing);if(i>=0)Data.fieldDefs[i]=d;}else{d.key=Data.uniqueKeyIn(Data.fieldDefs,d.key);Data.fieldDefs.push(d);}
    const was=this.editing;this.reset();this.commit();U.toast(was?"Đã cập nhật trường":`Đã thêm trường “${d.label}”`);
  },
  commit(){const clean=!Editor.isDirty(),vals=Fields.readEditor();Data.save();Fields.renderEditor(vals);if(clean)Editor.snapshot=Editor.serialize();Editor.onChange();App.refresh();this.render();},
  render(){
    U.$("#fieldSummary").textContent=`${Data.fieldDefs.length} trường`;
    const n=Data.fieldDefs.length;
    U.$("#fieldBody").innerHTML=n?Data.fieldDefs.map((d,i)=>`<tr><td><b>${U.esc(d.label)}</b><div class="relation-dir-hint">${U.esc(d.key)}</div></td><td>${Fields.TYPES[d.type]}</td><td>${d.type==="select"?U.esc(d.options.join(" · ")):'<span class="muted">—</span>'}</td><td><input type="checkbox" data-card="${d.key}" ${d.showOnCard?"checked":""} title="Hiện giá trị trên card"></td><td>${Data.fieldUsage(d.key)}</td><td><button class="btn small icon-btn" data-fa="up" data-key="${d.key}" title="Lên" ${i===0?"disabled":""}>${U.icon("up")}</button> <button class="btn small icon-btn" data-fa="down" data-key="${d.key}" title="Xuống" ${i===n-1?"disabled":""}>${U.icon("down")}</button> <button class="btn small" data-fa="edit" data-key="${d.key}">${U.icon("edit")}Sửa</button> <button class="btn small icon-btn danger" data-fa="del" data-key="${d.key}" title="Xóa">${U.icon("trash")}</button></td></tr>`).join(""):'<tr><td colspan="6" class="muted">Chưa có trường nào. Nhập tên ở trên rồi bấm “Thêm trường”.</td></tr>';
  }
};

/* ========================= Browse ========================= */
const Browse={limit:300,cols:[],init(){this.initResize();U.$("#btnBrowse").onclick=()=>this.open();U.$("#browseClose").onclick=()=>this.close();U.$("#browseOverlay").onclick=e=>{if(this.justResized)return;if(e.target.id==="browseOverlay")this.close();};U.$("#browseSearch").addEventListener("input",()=>{this.limit=300;this.render();});U.$("#browseMore").onclick=()=>{this.limit+=300;this.render();};U.$("#browseBody").addEventListener("dblclick",e=>{const tr=e.target.closest("tr[data-id]");if(tr){Editor.open(tr.dataset.id);this.close();}});U.$("#browseBody").addEventListener("click",e=>{const b=e.target.closest("button[data-action]"),tr=e.target.closest("tr[data-id]");if(!b||!tr)return;const id=tr.dataset.id;if(b.dataset.action==="edit"){Editor.open(id);this.close();}if(b.dataset.action==="view"){Detail.open(id);this.close();}if(b.dataset.action==="delete"&&confirm("Xóa note này?")){Data.remove(id);App.refresh();this.render();}});},open(){this.limit=300;U.$("#browseOverlay").classList.add("open");this.render();U.$("#browseSearch").focus();},close(){U.$("#browseOverlay").classList.remove("open");},WKEY:"t17timeline_browse_widths",
  columns(){const base=[["id","ID",90],["created","Created At",125],["title","Title",210],["content","Content",260],["tags","Tags",170],["group","Group",110]];
    const fields=Data.fieldDefs.map(d=>["f:"+d.key,d.label,d.type==="longtext"?220:150,d]);
    return[...base.map(([k,l,w])=>({k,l,w})),...fields.map(([k,l,w,d])=>({k,l,w,d})),{k:"date",l:"Date",w:105},{k:"action",l:"Preview / Action",w:220}];},
  savedWidths(){try{return JSON.parse(localStorage.getItem(this.WKEY)||"{}")||{};}catch{return{};}},
  saveWidths(m){try{localStorage.setItem(this.WKEY,JSON.stringify(m));}catch{}},
  width(c,saved){const w=+saved[c.k];return Number.isFinite(w)&&w>=50?w:c.w;},
  renderHead(){const cols=this.columns(),saved=this.savedWidths();this.cols=cols;
    U.$("#browseCols").innerHTML=cols.map(c=>`<col data-k="${U.esc(c.k)}" style="width:${this.width(c,saved)}px">`).join("");
    U.$("#browseHead").innerHTML=`<tr>${cols.map(c=>`<th class="${c.d?"th-field":""}" title="${U.esc(c.d?`Trường bổ sung: ${c.l}`:c.l)}">${U.esc(c.l)}<span class="col-resizer" data-k="${U.esc(c.k)}"></span></th>`).join("")}</tr>`;
    this.syncTableWidth();},
  syncTableWidth(){const total=[...U.$("#browseCols").children].reduce((a,col)=>a+parseFloat(col.style.width||0),0);U.$("#browseTable").style.width=`${total}px`;},
  initResize(){const head=U.$("#browseHead");
    head.addEventListener("pointerdown",e=>{const r=e.target.closest(".col-resizer");if(!r)return;e.preventDefault();e.stopPropagation();
      const col=U.$("#browseCols").querySelector(`col[data-k="${CSS.escape(r.dataset.k)}"]`);if(!col)return;
      const startX=e.clientX,startW=parseFloat(col.style.width)||col.offsetWidth;r.classList.add("active");document.body.classList.add("col-resizing");
      const move=ev=>{col.style.width=`${Math.max(50,Math.round(startW+ev.clientX-startX))}px`;this.syncTableWidth();};
      const up=()=>{window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);r.classList.remove("active");document.body.classList.remove("col-resizing");
        const m=this.savedWidths();m[r.dataset.k]=parseFloat(col.style.width);this.saveWidths(m);this.justResized=true;setTimeout(()=>{this.justResized=false;},0);};
      window.addEventListener("pointermove",move);window.addEventListener("pointerup",up);});
    head.addEventListener("dblclick",e=>{const r=e.target.closest(".col-resizer");if(!r)return;const m=this.savedWidths();delete m[r.dataset.k];this.saveWidths(m);this.renderHead();});
    U.$("#browseResetCols").onclick=()=>{this.saveWidths({});this.renderHead();U.toast("Đã đặt lại độ rộng cột");};},
  cell(c,n,q){switch(c.k){
    case"id":return`<td>${U.esc(n.id.slice(0,10))}</td>`;
    case"created":return`<td>${U.highlight(n.created_at,q)}</td>`;
    case"title":return`<td>${U.highlight(n.title,q)}</td>`;
    case"content":return`<td><div class="cell-content">${U.highlight(n.content,q)}</div></td>`;
    case"tags":return`<td>${n.tags.map(t=>`<span class="tag" style="background:${Data.tagColor(t)}">${U.highlight(t,q)}</span>`).join(" ")}</td>`;
    case"group":return`<td>${U.highlight(n.group||"",q)}</td>`;
    case"date":return`<td>${U.highlight(n.date_tag,q)}</td>`;
    case"action":return`<td><div class="mini-preview" style="background:${U.esc(n.background_color)};color:${U.esc(n.text_color)};opacity:${Math.max(.18,1-n.transparency/100)};font-size:${n.font_size||13}px">${U.highlight(n.title||"(untitled)",q)}</div><span class="swatch" style="background:${U.esc(n.background_color)}"></span>${n.transparency}% transparent · ${n.links.length} link · ${Data.relationsFor(n.id).length} relation<br><button class="btn small" data-action="view">View</button> <button class="btn small" data-action="edit">Edit</button> <button class="btn small danger" data-action="delete">Delete</button></td>`;
    default:{const v=Fields.value(n,c.d.key);return`<td class="td-field"${c.d.type==="longtext"?"":""}>${c.d.type==="longtext"?`<div class="cell-content">${U.highlight(v,q)}</div>`:U.highlight(v,q)}</td>`;}}},
  render(){this.renderHead();const q=U.$("#browseSearch").value.trim(),lq=q.toLowerCase();const all=Data.notes.filter(n=>!lq||Data.searchText(n).includes(lq));const shown=all.slice(0,this.limit);
    U.$("#browseBody").innerHTML=shown.map(n=>`<tr data-id="${U.esc(n.id)}">${this.cols.map(c=>this.cell(c,n,q)).join("")}</tr>`).join("");
    U.$("#browseInfo").textContent=`${shown.length}/${all.length} kết quả · tổng ${Data.notes.length} notes`;U.$("#browseMore").classList.toggle("hidden",shown.length>=all.length);}}

/* ========================= Timeline ========================= */
class MinHeap{constructor(){this.a=[];}push(x){let a=this.a;a.push(x);let i=a.length-1;while(i){let p=(i-1)>>1;if(a[p].end<=x.end)break;a[i]=a[p];i=p;}a[i]=x;}pop(){const a=this.a;if(!a.length)return null;const root=a[0],last=a.pop();if(a.length){let i=0;while(true){let l=i*2+1,r=l+1,c=l;if(r<a.length&&a[r].end<a[l].end)c=r;if(l>=a.length||a[l].end>=last.end)break;a[i]=a[c];i=c;}a[i]=last;}return root;}peek(){return this.a[0]||null;}}
const Timeline={pxDay:3,panX:70,laneGap:42,cardW:220,cardH:56,layout:[],minDate:null,maxDate:null,laneCount:0,selectedTags:new Set(),dragging:false,lastX:0,raf:0,rebuildRaf:0,searchIds:[],searchIndex:-1,searchFocused:false,selectedId:null,colorMode:"manual",hoverTimer:0,quickbarHideTimer:0,quickbarNodeId:null,quickbarHover:false,nodeHover:false,showNodeTags:true,viewMode:"free",relationMode:"selected",ruleMode:"selected",groupBands:[],itemMap:new Map(),onlyViolations:false,ruleCursor:-1,
  init(){this.vp=U.$("#viewport");this.world=U.$("#world");CardSettings.init(this);const search=U.$("#timelineSearch");U.$("#searchPrev").onclick=()=>this.focusNextSearch(-1);U.$("#searchNext").onclick=()=>this.focusNextSearch(1);U.$("#btnRuleNext").onclick=e=>{if(!RuleEngine.issues.length){RuleManager.open("rules");return;}this.focusNextViolation(e.shiftKey?-1:1);};U.$("#zoomIn").onclick=()=>this.zoom(1.32);U.$("#zoomOut").onclick=()=>this.zoom(1/1.32);U.$("#fitAll").onclick=()=>this.fitAll();U.$("#today").onclick=()=>this.goToday();search.addEventListener("input",()=>{this.searchFocused=false;this.searchIndex=-1;this.updateSearchResults();this.renderVisible();});search.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();this.focusNextSearch(e.shiftKey?-1:1);}});U.$("#btnTagFilter").onclick=e=>{e.stopPropagation();const pop=U.$("#tagFilterPop"),r=e.currentTarget.getBoundingClientRect();pop.style.left=`${Math.max(6,Math.min(r.left,window.innerWidth-262))}px`;pop.style.top=`${r.bottom+6}px`;pop.classList.toggle("hidden");};document.addEventListener("click",e=>{if(!e.target.closest("#tagFilterPop")&&!e.target.closest("#btnTagFilter"))U.$("#tagFilterPop").classList.add("hidden");});this.viewMode=localStorage.getItem("t17timeline_view_mode")||"free";this.renderViewOptions();U.$("#viewMode").onchange=e=>{this.viewMode=e.target.value;localStorage.setItem("t17timeline_view_mode",this.viewMode);this.scheduleRebuild();};this.relationMode=localStorage.getItem("t17timeline_relation_mode")||"selected";const relSel=U.$("#relationModeSel");if(!["selected","all","hide"].includes(this.relationMode))this.relationMode="selected";relSel.value=this.relationMode;relSel.onchange=e=>{this.relationMode=e.target.value;localStorage.setItem("t17timeline_relation_mode",this.relationMode);this.renderVisible();};this.ruleMode=localStorage.getItem("t17timeline_rule_mode")||"selected";const ruleSel=U.$("#ruleModeSel");if(!["selected","all","hide"].includes(this.ruleMode))this.ruleMode="selected";ruleSel.value=this.ruleMode;ruleSel.onchange=e=>{this.ruleMode=e.target.value;localStorage.setItem("t17timeline_rule_mode",this.ruleMode);this.renderVisible();};this.showNodeTags=localStorage.getItem("t17timeline_show_node_tags")!=="0";const tagToggle=U.$("#btnToggleNodeTags");const syncTagToggle=()=>{tagToggle.title=`Tag dưới node: ${this.showNodeTags?"đang hiện (click để ẩn)":"đang ẩn (click để hiện)"}`;tagToggle.classList.toggle("active",this.showNodeTags);tagToggle.innerHTML=`${U.icon(this.showNodeTags?"check":"x")}${this.showNodeTags?"Hiện":"Ẩn"}`;tagToggle.setAttribute("aria-pressed",String(this.showNodeTags));};syncTagToggle();tagToggle.onclick=()=>{this.showNodeTags=!this.showNodeTags;localStorage.setItem("t17timeline_show_node_tags",this.showNodeTags?"1":"0");syncTagToggle();this.scheduleRebuild();};this.vp.addEventListener("wheel",e=>{this.hideQuickbar();e.preventDefault();if(e.ctrlKey)this.zoom(e.deltaY<0?1.16:1/1.16,e.clientX,e.clientY);else{const p=this.displayProfile(),minGap=this.minLaneGap(p),g=U.clamp(this.laneGap+(e.deltaY<0?5:-5),minGap,this.maxLaneGap(p));if(g===this.laneGap)return;this.keepAnchor(e.clientX,e.clientY,()=>{this.laneGap=g;this.rebuild();});}},{passive:false});this.vp.addEventListener("mousedown",e=>{if(e.button!==0||e.target.closest(".note-card")||e.target.closest(".drawer"))return;this.hideQuickbar();this.dragging=true;this.lastX=e.clientX;this.lastY=e.clientY;this.vp.classList.add("dragging");});window.addEventListener("mousemove",e=>{if(!this.dragging)return;this.panX+=e.clientX-this.lastX;this.lastX=e.clientX;if(this.lastY!=null){this.vp.scrollTop-=e.clientY-this.lastY;this.lastY=e.clientY;}this.world.style.transform=`translateX(${this.panX}px)`;this.scheduleVisible();});window.addEventListener("mouseup",()=>{this.dragging=false;this.vp.classList.remove("dragging");});this.vp.addEventListener("scroll",()=>{if(this.vp.scrollLeft)this.vp.scrollLeft=0;this.hideQuickbar();this.scheduleVisible();});window.addEventListener("resize",()=>{this.hideQuickbar();this.scheduleVisible();});this.world.addEventListener("click",e=>{const c=e.target.closest(".note-card");if(c){if(!this.openNote(c.dataset.id))return;this.selectNode(c.dataset.id,c,true);}});this.world.addEventListener("dblclick",e=>{const c=e.target.closest(".note-card");if(c){e.preventDefault();e.stopPropagation();App.showEditor();Detail.close();Editor.open(c.dataset.id);}});const dens=U.$("#densitySlider");this._syncDensity=()=>{const p=this.displayProfile(),min=this.minLaneGap(p);dens.value=Math.round(U.clamp((this.laneGap-min)/(this.maxLaneGap(p)-min)*100,0,100));};dens.oninput=e=>{const p=this.displayProfile(),min=this.minLaneGap(p);this.laneGap=Math.round(min+(this.maxLaneGap(p)-min)*(+e.target.value/100));this.scheduleRebuild();};U.$("#colorMode").onchange=e=>{this.colorMode=e.target.value;this.renderVisible();};const mini=U.$("#minimapCanvas");mini.onclick=e=>{this.hideQuickbar();if(!this.minDate||!this.maxDate)return;const r=mini.getBoundingClientRect(),ratio=U.clamp((e.clientX-r.left)/r.width,0,1),days=U.dayDiff(this.maxDate,this.minDate),x=days*ratio*this.pxDay;this.panX=this.vp.clientWidth/2-x;this.world.style.transform=`translateX(${this.panX}px)`;this.renderVisible();};this.world.addEventListener("mouseover",e=>this.onHover(e));this.world.addEventListener("mouseout",e=>{if(e.target.closest?.(".note-card")){clearTimeout(this.hoverTimer);U.$("#hoverTip").classList.remove("open");}});U.$("#quickbar").onclick=e=>this.quickAction(e);
    const qb=U.$("#quickbar");
    qb.addEventListener("mouseenter",()=>{this.quickbarHover=true;this.cancelQuickbarHide();});
    qb.addEventListener("mouseleave",()=>{this.quickbarHover=false;this.scheduleQuickbarHide();});
    this.world.addEventListener("pointerover",e=>{
      const c=e.target.closest?.(".note-card");if(!c)return;
      if(e.relatedTarget&&c.contains(e.relatedTarget))return;
      if(this.quickbarNodeId===c.dataset.id){this.nodeHover=true;this.cancelQuickbarHide();}
    });
    this.world.addEventListener("pointerout",e=>{
      const c=e.target.closest?.(".note-card");if(!c)return;
      if(e.relatedTarget&&c.contains(e.relatedTarget))return;
      if(this.quickbarNodeId===c.dataset.id){this.nodeHover=false;this.scheduleQuickbarHide();}
    });U.$("#quickColor").oninput=e=>{const n=Data.notes.find(x=>x.id===this.selectedId);if(n){n.background_color=e.target.value;Data.upsert(n);App.refresh();this.selectedId=n.id;this.renderVisible();}};},
  defaultDisplayProfile(){const z=this.pxDay;if(z>=14)return{level:5,w:250,h:82,title:100,content:150,meta:true,tags:3,font:13.5};if(z>=6)return{level:4,w:220,h:64,title:75,content:72,meta:true,tags:3,font:13};if(z>=2.3)return{level:3,w:180,h:52,title:52,content:0,meta:true,tags:2,font:12.5};if(z>=.75)return{level:2,w:138,h:42,title:28,content:0,meta:false,tags:0,font:12};return{level:1,w:94,h:34,title:12,content:0,meta:false,tags:0,font:11};},
  displayProfile(){const p=this.defaultDisplayProfile(),c=this.cardConfig;if(!c||c.mode!=='custom')return p;const ratio=U.clamp(Math.log(this.pxDay/.08)/Math.log(600/.08),0,1),w=Math.round(c.minW+(c.maxW-c.minW)*ratio),h=Math.round(c.minH+(c.maxH-c.minH)*ratio);return {...p,w,h,title:500,meta:h>=48,content:h>=68?Math.min(2000,Math.floor((h-44)/14)*Math.floor((w-24)/6)):0,font:Math.max(p.font,12),tags:3};},
  minLaneGap(p=this.displayProfile()){return this.cardConfig?.mode==='custom'?p.h+(this.showNodeTags?20:4)+8:Math.ceil(p.h*.5)+(this.showNodeTags?8:0);},
  maxLaneGap(p=this.displayProfile()){return Math.max(180,this.minLaneGap(p)+180);},
  renderSelectedDate(){const it=this.itemMap.get(this.selectedId);if(!it)return;const x=it.x+this.panX;if(x<0||x>this.vp.clientWidth)return;const axis=U.$('#axisTop'),mark=document.createElement('div');mark.className='selected-date-marker';mark.style.left=x+'px';mark.textContent=it.n.date_tag;axis.appendChild(mark);},
  tagColor(tag){return Data.tagColor(tag);},
  cancelQuickbarHide(){if(this.quickbarHideTimer){clearTimeout(this.quickbarHideTimer);this.quickbarHideTimer=0;}},
  scheduleQuickbarHide(){this.cancelQuickbarHide();if(!U.$("#quickbar").classList.contains("open"))return;this.quickbarHideTimer=setTimeout(()=>{if(!this.quickbarHover&&!this.nodeHover)this.hideQuickbar();},2000);},
  hideQuickbar(){this.cancelQuickbarHide();this.quickbarHover=false;this.nodeHover=false;this.quickbarNodeId=null;U.$("#quickbar")?.classList.remove("open");},
  showQuickbarForNode(id){
    this.cancelQuickbarHide();this.quickbarNodeId=id;
    requestAnimationFrame(()=>{
      if(this.quickbarNodeId!==id)return;
      const c=this.world.querySelector(`.note-card[data-id="${CSS.escape(id)}"]`);if(!c){this.hideQuickbar();return;}
      const r=c.getBoundingClientRect(),q=U.$("#quickbar");
      q.style.left=`${U.clamp(r.left,6,window.innerWidth-250)}px`;
      q.style.top=`${U.clamp(r.top-38,58,window.innerHeight-42)}px`;
      q.classList.add("open");
      this.nodeHover=true;
    });
  },
  selectNode(id,card=null,showQuickbar=false){
    this.selectedId=id;
    if(!showQuickbar)this.hideQuickbar();
    this.renderVisible();
    if(showQuickbar)this.showQuickbarForNode(id);
  },
  quickAction(e){const b=e.target.closest("button[data-q]");if(!b||!this.selectedId)return;const n=Data.notes.find(x=>x.id===this.selectedId);if(!n)return;if(b.dataset.q==="edit"){App.showEditor();Detail.close();Editor.open(n.id);}if(b.dataset.q==="tag"){const t=prompt("Thêm tag (có thể nhập nhiều tag, cách nhau bằng dấu phẩy):");if(t){const incoming=U.splitTags(t),merged=[...n.tags];for(const tag of incoming)if(!merged.some(x=>x.toLowerCase()===tag.toLowerCase()))merged.push(tag);n.tags=merged;Data.upsert(n);App.refresh();Detail.open(n.id);this.selectedId=n.id;this.renderVisible();U.toast(`Đã thêm ${incoming.length} tag`);}}if(b.dataset.q==="color"){U.$("#quickColor").value=n.background_color;U.$("#quickColor").click();}if(b.dataset.q==="open")this.openNodeLinks(n,b);if(b.dataset.q==="copy"){const link=n.links?.[0]?.url;if(link)navigator.clipboard?.writeText(link).then(()=>U.toast("Đã copy link"));else U.toast("Node chưa có hyperlink");}if(b.dataset.q==="relation")RelationManager.open(n.id);},
  openNodeLinks(n,btn){const ls=(n.links||[]).filter(l=>l.url);document.getElementById("linkPick")?.remove();if(!ls.length){U.toast("Node chưa có hyperlink");return;}if(ls.length===1){U.openLink(ls[0].url);return;}
    const m=document.createElement("div");m.id="linkPick";m.className="link-pick-menu";m.innerHTML=ls.map((l,i)=>`<button data-i="${i}">${U.icon(U.isLocalPath(l.url)?"folder":"link")}<span>${U.esc(l.name||l.url)}</span></button>`).join("");document.body.appendChild(m);
    const r=btn.getBoundingClientRect();m.style.left=`${Math.min(r.left,innerWidth-m.offsetWidth-8)}px`;m.style.top=`${r.bottom+6}px`;
    m.onclick=e=>{const x=e.target.closest("button[data-i]");if(x){U.openLink(ls[+x.dataset.i].url);m.remove();}};setTimeout(()=>document.addEventListener("pointerdown",function h(e){if(!m.contains(e.target)){m.remove();document.removeEventListener("pointerdown",h);}}),0);},
  onHover(e){const c=e.target.closest?.(".note-card");if(!c)return;clearTimeout(this.hoverTimer);this.hoverTimer=setTimeout(()=>{const n=Data.notes.find(x=>x.id===c.dataset.id);if(!n)return;const tip=U.$("#hoverTip"),r=c.getBoundingClientRect();tip.innerHTML=`<b>${U.esc(n.title)}</b><div>${U.esc(n.date_tag)}</div><div class="tip-tags">${U.esc(n.tags.join(", "))}</div>${Fields.tipHtml(n)}<div>${U.esc(this.truncate(n.content,180))}</div>${RuleEngine.tipHtml(n.id)}`;tip.style.left=`${U.clamp(r.right+8,6,window.innerWidth-370)}px`;tip.style.top=`${U.clamp(r.top,60,window.innerHeight-150)}px`;tip.classList.add("open");},450);},
  _spanCache:new WeakMap(),dated(){const out=[],C=this._spanCache;for(const n of Data.notes){const t=n.time;if(!t)continue;let e=C.get(t);if(!e){const sp=TimeCore.span(t);e=sp?{sp,d:(c=>new Date(c.y,c.m-1,c.d))(TimeCore.civil(sp.start)),de:(c=>new Date(c.y,c.m-1,c.d))(TimeCore.civil(Math.max(sp.start,sp.endEx-1)))}:{sp:null};C.set(t,e);}if(e.sp)out.push({n,d:e.d,de:e.de,span:e.sp});}return out.sort((a,b)=>a.d-b.d);},
  rebuild(){const a=this.dated(),p=this.displayProfile();this.maxReach=0;this.cardW=p.w;this.cardH=p.h;this.laneGap=Math.max(this.laneGap,this.minLaneGap(p));this.layout=[];this.groupBands=[];this.itemMap=new Map();this.laneCount=0;if(!a.length){this.minDate=this.maxDate=null;this.updateSearchResults();this.renderVisible();return;}this.minDate=new Date(a[0].d.getFullYear(),a[0].d.getMonth(),1);let last=a[a.length-1].d;for(const x of a)if(x.de&&x.de>last)last=x.de;{const rv=typeof TimelineX!=='undefined'?TimelineX.reviewEnd?.():null;if(rv&&rv>last)last=rv;}this.maxDate=new Date(last.getFullYear(),last.getMonth()+1,1);const mc=this.micro?this.micro():null,gap=mc?mc.gap:(Number.isFinite(this.colGap)?this.colGap:12),lg=mc?mc.row:this.laneGap,tagExtra=mc?0:(this.showNodeTags&&(!this.cardConfig?.adaptive||p.tags)?20:0);
    if(this.viewMode!=="free"){
      const buckets=new Map();for(const item of a){const g=String(this.laneValue(item.n)||"").trim()||"Ungrouped";if(!buckets.has(g))buckets.set(g,[]);buckets.get(g).push(item);}const names=[...buckets.keys()].sort((x,y)=>x==="Ungrouped"?1:y==="Ungrouped"?-1:x.localeCompare(y,"vi"));let yCursor=70,totalLanes=0,bandIndex=0;for(const name of names){const items=buckets.get(name),heap=new MinHeap(),free=[];let lanes=0;const bandY=yCursor;for(const item of items){const x=U.dayDiff(item.d,this.minDate)*this.pxDay;while(heap.peek()&&heap.peek().end+gap<=x)free.push(heap.pop().lane);const w=item.span?(item.span.endEx-item.span.start)*this.pxDay:0;const lane=free.length?(mc?(free.sort((a,b)=>b-a),free.pop()):free.pop()):lanes++;heap.push({end:x+(mc?mc.size:Math.max(this.cardW,w)),lane});const y=bandY+(mc?mc.head:32)+lane*lg;const it={n:item.n,d:item.d,x,w,span:item.span,lane,y,group:name,stemTop:bandY+24};if(w>this.maxReach)this.maxReach=w;this.layout.push(it);this.itemMap.set(item.n.id,it);}const bandH=mc?mc.head+Math.max(1,lanes)*lg+4:32+Math.max(1,lanes)*this.laneGap+this.cardH+tagExtra+18;this.groupBands.push({name,y:bandY,height:bandH,lanes,count:items.length,index:bandIndex++});yCursor+=bandH+8;totalLanes+=lanes;}this.laneCount=totalLanes;this.world.style.height=`${Math.max(this.vp.clientHeight,yCursor+70)}px`;
    }else{
      const heap=new MinHeap(),free=[];let lanes=0;for(const item of a){const x=U.dayDiff(item.d,this.minDate)*this.pxDay;while(heap.peek()&&heap.peek().end+gap<=x)free.push(heap.pop().lane);const w=item.span?(item.span.endEx-item.span.start)*this.pxDay:0;const lane=free.length?(mc?(free.sort((a,b)=>b-a),free.pop()):free.pop()):lanes++;heap.push({end:x+(mc?mc.size:Math.max(this.cardW,w)),lane});const it={n:item.n,d:item.d,x,w,span:item.span,lane,y:(mc?60:76)+lane*lg,group:item.n.group||"",stemTop:58};if(w>this.maxReach)this.maxReach=w;this.layout.push(it);this.itemMap.set(item.n.id,it);}this.laneCount=lanes;this.world.style.height=`${Math.max(this.vp.clientHeight,mc?60+lanes*lg+80:100+(lanes-1)*this.laneGap+this.cardH+tagExtra+100)}px`;
    }
    this.layout.sort((x,y)=>x.x-y.x);const totalDays=Math.max(1,U.dayDiff(this.maxDate,this.minDate));this.world.style.width=`${Math.max(this.vp.clientWidth,totalDays*this.pxDay+this.cardW+300)}px`;this.world.style.transform=`translateX(${this.panX}px)`;this.updateSearchResults();this.renderVisible();},
  scheduleVisible(){cancelAnimationFrame(this.raf);this.raf=requestAnimationFrame(()=>this.renderVisible());},scheduleRebuild(){cancelAnimationFrame(this.rebuildRaf);this.rebuildRaf=requestAnimationFrame(()=>this.rebuild());},
  dayGridStep(){const z=this.pxDay;if(z>=15)return 1;if(z>=8)return 2;if(z>=4.2)return 5;if(z>=2.2)return 10;return 0;},
  dayLabelStep(){const z=this.pxDay;if(z>=15)return 1;if(z>=8)return 2;if(z>=4.2)return 5;if(z>=2.2)return 10;return 0;},
  truncate(s,n){s=String(s??"");n=Math.max(1,Number(n)||1);return s.length<=n?s:s.slice(0,Math.max(1,n-1))+"…";},
  renderGroupBands(minX,frag){if(this.viewMode==="free")return;for(const b of this.groupBands){if(Stability.policy().cull&&(b.y+b.height<this.vp.scrollTop-180||b.y>this.vp.scrollTop+this.vp.clientHeight+180))continue;const el=document.createElement("div");el.className=`group-band${b.index%2?" alt":""}`;el.style.top=`${b.y}px`;el.style.width=this.world.style.width;el.style.height=`${b.height}px`;frag.appendChild(el);const label=document.createElement("div");label.className="group-label";label.style.top=`${b.y+5}px`;label.style.left=`${Math.max(8,-this.panX+12)}px`;label.innerHTML=`${U.esc(b.name==="Ungrouped"?"(Chưa phân nhóm)":b.name)} <span class="count">${b.count} note · ${b.lanes} lane</span>`;frag.appendChild(label);}},
  renderGrid(minX,maxX,frag){const grid=document.createElement("div");grid.className="grid-layer";grid.style.width=this.world.style.width;grid.style.height=`${Math.max(0,parseFloat(this.world.style.height||0)-116)}px`;const step=this.dayGridStep();if(step){let d=new Date(this.minDate),offset=Math.max(0,Math.floor(minX/this.pxDay)-step*2);d.setDate(d.getDate()+offset);const rem=(d.getDate()-1)%step;if(rem)d.setDate(d.getDate()+(step-rem));let guard=0;while(d<=this.maxDate&&guard++<5000){const x=U.dayDiff(d,this.minDate)*this.pxDay;if(x>maxX+200)break;const v=document.createElement("div");v.className=`grid-v${d.getDate()===1?" major":""}`;v.style.left=`${x}px`;v.style.height=grid.style.height;grid.appendChild(v);d.setDate(d.getDate()+step);}}else{let d=new Date(this.minDate);d=new Date(d.getFullYear(),d.getMonth()+1,1);let guard=0;while(d<=this.maxDate&&guard++<1000){const x=U.dayDiff(d,this.minDate)*this.pxDay;if(x>=minX-200&&x<=maxX+200){const v=document.createElement("div");v.className="grid-v major";v.style.left=`${x}px`;v.style.height=grid.style.height;grid.appendChild(v);}d=new Date(d.getFullYear(),d.getMonth()+1,1);}}if(this.viewMode==="free"){for(let lane=Stability.policy().cull?Math.max(0,Math.floor((this.vp.scrollTop-200)/this.laneGap)):0;lane<=this.laneCount&&(!Stability.policy().cull||18+lane*this.laneGap<this.vp.scrollTop+this.vp.clientHeight+200);lane++){const y=18+lane*this.laneGap;const h=document.createElement("div");h.className=`grid-h${lane%5===0?" major":""}`;h.style.top=`${y}px`;h.style.width=this.world.style.width;grid.appendChild(h);}}else{for(const b of this.groupBands){if(Stability.policy().cull&&(b.y<this.vp.scrollTop-200||b.y>this.vp.scrollTop+this.vp.clientHeight+200))continue;const h=document.createElement("div");h.className="grid-h major";h.style.top=`${b.y}px`;h.style.width=this.world.style.width;grid.appendChild(h);}}frag.appendChild(grid);},
  relationColor(type){return Data.relationType(type)?.color||"#6489a7";},
  relationRect(it,p,margin=11){
    const tagExtra=this.showNodeTags&&it.n.tags?.length?19:0;
    return{x1:it.x+Timeline.ox-margin,y1:it.y-margin,x2:it.x+Timeline.ox+p.w+margin,y2:it.y+p.h+tagExtra+margin,id:it.n.id};
  },
  relationSegmentHitsRect(a,b,r){
    const eps=.5;
    if(Math.abs(a.y-b.y)<eps){
      const y=a.y,x1=Math.min(a.x,b.x),x2=Math.max(a.x,b.x);
      return y>r.y1+eps&&y<r.y2-eps&&x2>r.x1+eps&&x1<r.x2-eps;
    }
    if(Math.abs(a.x-b.x)<eps){
      const x=a.x,y1=Math.min(a.y,b.y),y2=Math.max(a.y,b.y);
      return x>r.x1+eps&&x<r.x2-eps&&y2>r.y1+eps&&y1<r.y2-eps;
    }
    return false;
  },
  relationSegments(points){const out=[];for(let i=1;i<points.length;i++)if(points[i-1].x!==points[i].x||points[i-1].y!==points[i].y)out.push([points[i-1],points[i]]);return out;},
  relationCompress(points){
    const out=[];
    for(const p of points){
      const q={x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10};
      if(out.length&&out[out.length-1].x===q.x&&out[out.length-1].y===q.y)continue;
      out.push(q);
      while(out.length>=3){
        const a=out[out.length-3],b=out[out.length-2],c=out[out.length-1];
        if((a.x===b.x&&b.x===c.x)||(a.y===b.y&&b.y===c.y))out.splice(out.length-2,1);else break;
      }
    }
    return out;
  },
  relationPathD(points,radius=7){
    const pts=this.relationCompress(points);if(pts.length<2)return"";
    let d=`M ${pts[0].x} ${pts[0].y}`;
    for(let i=1;i<pts.length;i++){
      if(i===pts.length-1){d+=` L ${pts[i].x} ${pts[i].y}`;break;}
      const a=pts[i-1],b=pts[i],c=pts[i+1],l1=Math.hypot(b.x-a.x,b.y-a.y),l2=Math.hypot(c.x-b.x,c.y-b.y),rr=Math.min(radius,l1/2,l2/2);
      if(rr<1){d+=` L ${b.x} ${b.y}`;continue;}
      const p1={x:b.x+(a.x-b.x)*rr/l1,y:b.y+(a.y-b.y)*rr/l1};
      const p2={x:b.x+(c.x-b.x)*rr/l2,y:b.y+(c.y-b.y)*rr/l2};
      d+=` L ${p1.x} ${p1.y} Q ${b.x} ${b.y} ${p2.x} ${p2.y}`;
    }
    return d;
  },
  segIndex(){
    const ins=(arr,o)=>{let lo=0,hi=arr.length;while(lo<hi){const m=(lo+hi)>>1;if(arr[m].k<o.k)lo=m+1;else hi=m;}arr.splice(lo,0,o);};
    return{isIndex:true,H:[],V:[],push(seg){const[a,b]=seg,eps=.5;if(Math.abs(a.y-b.y)<eps){if(Math.abs(a.x-b.x)<eps)return;ins(this.H,{k:a.y,x1:Math.min(a.x,b.x),x2:Math.max(a.x,b.x)});}else ins(this.V,{k:a.x,y1:Math.min(a.y,b.y),y2:Math.max(a.y,b.y)});}};
  },
  crossCountIdx(points,idx){
    const eps=.5,first=(arr,v)=>{let lo=0,hi=arr.length;while(lo<hi){const m=(lo+hi)>>1;if(arr[m].k<=v)lo=m+1;else hi=m;}return lo;};let count=0;
    for(const [a,b] of this.relationSegments(points)){
      if(Math.abs(a.y-b.y)<eps){const x1=Math.min(a.x,b.x)+eps,x2=Math.max(a.x,b.x)-eps,iy=a.y;for(let i=first(idx.V,x1);i<idx.V.length&&idx.V[i].k<x2;i++){const v=idx.V[i];if(iy>v.y1+eps&&iy<v.y2-eps)count++;}}
      else{const y1=Math.min(a.y,b.y)+eps,y2=Math.max(a.y,b.y)-eps,ix=a.x;for(let i=first(idx.H,y1);i<idx.H.length&&idx.H[i].k<y2;i++){const h=idx.H[i];if(ix>h.x1+eps&&ix<h.x2-eps)count++;}}
    }
    return count;
  },
  relationCrossCount(points,usedSegments){if(usedSegments?.isIndex)return this.crossCountIdx(points,usedSegments);
    let count=0;
    const segs=this.relationSegments(points),eps=.5;
    for(const [a,b] of segs)for(const [c,d] of usedSegments){
      const ah=Math.abs(a.y-b.y)<eps,ch=Math.abs(c.y-d.y)<eps;
      if(ah===ch)continue;
      const h=ah?[a,b]:[c,d],v=ah?[c,d]:[a,b],hx1=Math.min(h[0].x,h[1].x),hx2=Math.max(h[0].x,h[1].x),vy1=Math.min(v[0].y,v[1].y),vy2=Math.max(v[0].y,v[1].y),ix=v[0].x,iy=h[0].y;
      if(ix>hx1+eps&&ix<hx2-eps&&iy>vy1+eps&&iy<vy2-eps)count++;
    }
    return count;
  },
  buildGrid(rects,cs=160){const cells=new Map();for(let i=0;i<rects.length;i++){const r=rects[i],x1=Math.floor(r.x1/cs),x2=Math.floor(r.x2/cs),y1=Math.floor(r.y1/cs),y2=Math.floor(r.y2/cs);for(let cx=x1;cx<=x2;cx++)for(let cy=y1;cy<=y2;cy++){const k=cx*1048576+cy;let a=cells.get(k);if(!a)cells.set(k,a=[]);a.push(i);}}return{cs,cells,rects,seen:new Int32Array(rects.length).fill(-1),tick:0};},
  gridHits(G,u,v,limit){const cs=G.cs,t=++G.tick;let h=0;const cx1=Math.floor(Math.min(u.x,v.x)/cs),cx2=Math.floor(Math.max(u.x,v.x)/cs),cy1=Math.floor(Math.min(u.y,v.y)/cs),cy2=Math.floor(Math.max(u.y,v.y)/cs);
    for(let cx=cx1;cx<=cx2;cx++)for(let cy=cy1;cy<=cy2;cy++){const a=G.cells.get(cx*1048576+cy);if(!a)continue;for(const i of a){if(G.seen[i]===t)continue;G.seen[i]=t;if(this.relationSegmentHitsRect(u,v,G.rects[i])){h++;if(h>=limit)return h;}}}return h;},
  capChannels(set,mid,limit=48){const arr=[...set];if(arr.length<=limit+4)return arr;const keep=new Set(arr.slice(0,2));keep.add(Math.min(...arr));keep.add(Math.max(...arr));
    for(const v of arr.slice(2,-2).sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid)).slice(0,limit))keep.add(v);return arr.filter(v=>keep.has(v));},
  relationRoute(a,b,p,obstacles,usedSegments,parallelOffset=0){
    const ac={x:a.x+Timeline.ox+p.w/2,y:a.y+p.h/2},bc={x:b.x+Timeline.ox+p.w/2,y:b.y+p.h/2},dx=bc.x-ac.x,dy=bc.y-ac.y;
    const horizontal=Math.abs(dx)>=Math.abs(dy);
    let s,e,sExit,eExit,candidates=[];
    const clearance=15,channelPad=17;

    if(horizontal){
      const dir=dx>=0?1:-1;
      s={x:a.x+Timeline.ox+(dir>0?p.w:0),y:ac.y+parallelOffset};e={x:b.x+Timeline.ox+(dir>0?0:p.w),y:bc.y+parallelOffset};
      sExit={x:s.x+dir*clearance,y:s.y};eExit={x:e.x-dir*clearance,y:e.y};
      candidates.push([s,sExit,{x:eExit.x,y:s.y},eExit,e]);
      candidates.push([s,sExit,{x:sExit.x,y:e.y},eExit,e]);

      const corridorMin=Math.min(sExit.x,eExit.x),corridorMax=Math.max(sExit.x,eExit.x);
      const relevant=obstacles.filter(r=>r.x2>=corridorMin&&r.x1<=corridorMax);
      const ys=new Set([Math.min(s.y,e.y)-35,Math.max(s.y,e.y)+35]);
      for(const r of relevant){ys.add(r.y1-channelPad);ys.add(r.y2+channelPad);}
      if(relevant.length){
        ys.add(Math.min(...relevant.map(r=>r.y1))-channelPad);
        ys.add(Math.max(...relevant.map(r=>r.y2))+channelPad);
      }
      for(const y of this.capChannels(ys,(s.y+e.y)/2))candidates.push([s,sExit,{x:sExit.x,y},{x:eExit.x,y},eExit,e]);
    }else{
      const dir=dy>=0?1:-1;
      s={x:ac.x+parallelOffset,y:a.y+(dir>0?p.h:0)};e={x:bc.x+parallelOffset,y:b.y+(dir>0?0:p.h)};
      sExit={x:s.x,y:s.y+dir*clearance};eExit={x:e.x,y:e.y-dir*clearance};
      candidates.push([s,sExit,{x:s.x,y:eExit.y},eExit,e]);
      candidates.push([s,sExit,{x:e.x,y:sExit.y},eExit,e]);

      const corridorMin=Math.min(sExit.y,eExit.y),corridorMax=Math.max(sExit.y,eExit.y);
      const relevant=obstacles.filter(r=>r.y2>=corridorMin&&r.y1<=corridorMax);
      const xs=new Set([Math.min(s.x,e.x)-35,Math.max(s.x,e.x)+35]);
      for(const r of relevant){xs.add(r.x1-channelPad);xs.add(r.x2+channelPad);}
      if(relevant.length){
        xs.add(Math.min(...relevant.map(r=>r.x1))-channelPad);
        xs.add(Math.max(...relevant.map(r=>r.x2))+channelPad);
      }
      for(const x of this.capChannels(xs,(s.x+e.x)/2))candidates.push([s,sExit,{x,y:sExit.y},{x,y:eExit.y},eExit,e]);
    }

    let bx1=Infinity,by1=Infinity,bx2=-Infinity,by2=-Infinity;for(const c of candidates)for(const q of c){if(q.x<bx1)bx1=q.x;if(q.x>bx2)bx2=q.x;if(q.y<by1)by1=q.y;if(q.y>by2)by2=q.y;}
    const allObs=obstacles;obstacles=allObs.filter(r=>r.x2>=bx1&&r.x1<=bx2&&r.y2>=by1&&r.y1<=by2);
    if(!usedSegments?.isIndex)usedSegments=usedSegments.filter(([c,d])=>Math.max(c.x,d.x)>=bx1&&Math.min(c.x,d.x)<=bx2&&Math.max(c.y,d.y)>=by1&&Math.min(c.y,d.y)<=by2);
    const G=obstacles.length>40?this.buildGrid(obstacles):null;
    let best=null,bestScore=Infinity;
    for(const raw of candidates){
      const pts=this.relationCompress(raw),segs=this.relationSegments(pts);
      let hits=0,length=0;
      for(const [u,v] of segs)length+=Math.abs(v.x-u.x)+Math.abs(v.y-u.y);
      const bends=Math.max(0,pts.length-2);
      const detour=horizontal?Math.abs((pts.find((q,i)=>i>1&&i<pts.length-2)?.y??s.y)-(s.y+e.y)/2):Math.abs((pts.find((q,i)=>i>1&&i<pts.length-2)?.x??s.x)-(s.x+e.x)/2);
      let base=bends*18+length+detour*.08;if(base>=bestScore)continue;
      const cross=this.relationCrossCount(pts,usedSegments);base+=cross*420;if(base>=bestScore)continue;
      if(G){for(const [u,v] of segs){const lim=bestScore===Infinity?Infinity:Math.max(1,Math.ceil((bestScore-base)/100000-hits));hits+=this.gridHits(G,u,v,lim);if(hits*100000+base>=bestScore)break;}}
      else hitLoop:for(const [u,v] of segs){const sx1=Math.min(u.x,v.x),sx2=Math.max(u.x,v.x),sy1=Math.min(u.y,v.y),sy2=Math.max(u.y,v.y);
        for(const r of obstacles){if(r.x2<sx1||r.x1>sx2||r.y2<sy1||r.y1>sy2)continue;if(this.relationSegmentHitsRect(u,v,r)){hits++;if(hits*100000+base>=bestScore)break hitLoop;}}}
      const score=hits*100000+base;
      if(score<bestScore){bestScore=score;best={points:pts,hits,cross};}
    }
    return best||{points:[s,e],hits:0,cross:0};
  },
  relationLabelPoint(points){
    const segs=this.relationSegments(points);if(!segs.length)return{x:points[0]?.x||0,y:points[0]?.y||0};
    let best=segs[0],len=-1;
    for(const s of segs){const l=Math.abs(s[1].x-s[0].x)+Math.abs(s[1].y-s[0].y);if(l>len){len=l;best=s;}}
    return{x:(best[0].x+best[1].x)/2,y:(best[0].y+best[1].y)/2-5};
  },
  /* v3.12: khi có >300 đường trong khung nhìn, gộp các đường cùng kiểu thành một phần tử SVG để trình duyệt vẽ nhanh */
  svgBatch(svg,dense){
    const ns="http://www.w3.org/2000/svg",groups={halo:new Map(),path:new Map(),dot:new Map()};
    const mk=(tag,attrs)=>{const el=document.createElementNS(ns,tag);for(const k in attrs)if(attrs[k]!=null)el.setAttribute(k,attrs[k]);return el;};
    return{
      path(layer,attrs,d){if(!dense){svg.appendChild(mk("path",{...attrs,d}));return;}const key=JSON.stringify(attrs),g=groups[layer];let e=g.get(key);if(!e)g.set(key,e={attrs,d:[]});e.d.push(d);},
      dot(cls,x,y,r,fill){if(!dense){svg.appendChild(mk("circle",{class:cls,cx:x,cy:y,r:String(r),fill}));return;}this.path("dot",{class:cls,fill},`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`);},
      text(attrs,txt){const t=mk("text",attrs);t.textContent=txt;(dense?(this._texts=this._texts||[]):null)?.push(t)??svg.appendChild(t);},
      finish(){if(!dense)return;for(const layer of ["halo","path","dot"])for(const e of groups[layer].values())svg.appendChild(mk("path",{...e.attrs,d:e.d.join(" ")}));for(const t of this._texts||[])svg.appendChild(t);}
    };
  },
  renderRelations(minX,maxX,frag){
    if(this.relationMode==="hide"||!Data.relations.length)return;
    let rels=this.relationMode==="all"?Data.relations:(this.selectedId?Data.relationsFor(this.selectedId):[]);
    if(!rels.length)return;
    const p=this.displayProfile(),left=minX-120,right=maxX+120,w=Math.max(200,right-left),h=Math.max(this.vp.clientHeight,parseFloat(this.world.style.height||0)),ns="http://www.w3.org/2000/svg";
    const svg=document.createElementNS(ns,"svg");svg.setAttribute("class","relation-layer");svg.style.left=`${left}px`;svg.style.top="0px";svg.setAttribute("width",String(w));svg.setAttribute("height",String(h));
    const oidx=this.obstacleIndex(p,11),win=Math.max(400,p.w*3),usedSegments=this.segIndex();
    const bundles=new Map();
    for(const rr of Data.relations){
      if(!this.itemMap.has(rr.fromId)||!this.itemMap.has(rr.toId))continue;
      const key=[rr.fromId,rr.toId].sort().join("|");
      if(!bundles.has(key))bundles.set(key,[]);
      bundles.get(key).push(rr.id);
    }
    const bundleOffset=r=>{
      const key=[r.fromId,r.toId].sort().join("|"),ids=bundles.get(key)||[r.id],idx=Math.max(0,ids.indexOf(r.id)),count=ids.length;
      if(count<=1)return 0;
      const maxSpread=Math.max(6,Math.min(22,p.h/2-5)),gap=Math.min(14,(maxSpread*2)/(count-1));
      return (idx-(count-1)/2)*gap;
    };
    const cache=this.routeCache("rel",p),t0=performance.now(),sel=this.selectedId,vis=[];let drafts=0;
    for(const r of rels){const a=this.itemMap.get(r.fromId),b=this.itemMap.get(r.toId);if(!a||!b)continue;const ax=a.x+Timeline.ox+p.w/2,bx=b.x+Timeline.ox+p.w/2;if(Math.max(ax,bx)<minX-260||Math.min(ax,bx)>maxX+260)continue;vis.push(r);}
    if(vis.length>150&&sel){const on=r=>r.fromId===sel||r.toId===sel?0:1;vis.sort((x,y)=>on(x)-on(y));}
    const out=this.svgBatch(svg,vis.length>300);
    for(const r of vis){
      const a=this.itemMap.get(r.fromId),b=this.itemMap.get(r.toId),ax=a.x+Timeline.ox+p.w/2,bx=b.x+Timeline.ox+p.w/2,off=bundleOffset(r),ck=`${r.id}|${off}`;
      let route=cache.map.get(ck);
      if(!route){if(performance.now()-t0<this.routeBudget){route=this.relationRoute(a,b,p,this.obstaclesNear(oidx,Math.min(ax,bx)-win,Math.max(ax,bx)+win,r.fromId,r.toId),usedSegments,off);cache.map.set(ck,route);}else{route=this.relationRoute(a,b,p,[],this.segIndex(),off);drafts++;}}
      const pts=route.points.map(q=>({x:q.x-left,y:q.y})),d=this.relationPathD(pts,7),color=this.relationColor(r.type),rt=Data.relationType(r.type),vs=RuleEngine.byRelation.get(r.id);
      if(vs)out.path("halo",{class:`relation-violation ${vs}`},d);
      out.path("path",{class:`relation-path${sel&&(r.fromId===sel||r.toId===sel)?" strong":""}`,stroke:color,fill:"none","stroke-dasharray":rt?.lineStyle==="dashed"?"8 5":rt?.lineStyle==="dotted"?"2 5":null},d);
      const end=pts[pts.length-1];out.dot("relation-dot",end.x,end.y,3.2,color);
      if(this.relationMode==="selected"||vs){const lp=this.relationLabelPoint(pts);out.text({class:"relation-label",x:lp.x,y:lp.y,fill:color},(vs?"⚠ ":"")+r.type);}
      for(const seg of this.relationSegments(route.points))usedSegments.push(seg);
    }
    out.finish();
    if(drafts)this.scheduleRefine();
    frag.appendChild(svg);
  },
  ruleLinks(){
    /* v3.12: dùng danh sách cặp A–B đã tính sẵn trong RuleEngine.evaluate(); chế độ "node chọn" chỉ lấy các cặp của node đó */
    if(this.ruleMode==="hide")return[];
    const src=this.ruleMode==="selected"?(this.selectedId?(RuleEngine.linksByNote.get(this.selectedId)||[]):[]):(RuleEngine.links||[]),out=[];
    for(const l of src){const a=this.itemMap.get(l.aId),b=this.itemMap.get(l.bId);if(!a||!b)continue;out.push({rule:l.rule,a,b,aId:l.aId,bId:l.bId,relId:l.relId,status:l.status});}
    return out;
  },
  /* v3.12: chỉ mục vật cản theo trục X (layout đã sắp theo x) — chỉ xét các card gần đường nối */
  routeBudgetMs:90,get routeBudget(){return this._refining?260:this.routeBudgetMs;},
  routeCache(kind,p){const mode=kind==="rel"?this.relationMode:this.ruleMode,sig=`${p.w}|${p.h}|${this.showNodeTags?1:0}|${mode}|${mode==="selected"?this.selectedId:""}`;this._rc=this._rc||{};let c=this._rc[kind];if(!c||c.layout!==this.layout||c.sig!==sig)c=this._rc[kind]={layout:this.layout,sig,map:new Map()};return c;},
  scheduleRefine(){if(this._refineT)return;this._refineT=setTimeout(()=>{this._refineT=null;this._refining=true;try{this.renderVisible();}finally{this._refining=false;}},40);},
  obstacleIndex(p,pad){
    const key=`${pad}|${p.w}|${p.h}|${this.showNodeTags?1:0}`;this._obsIdx=this._obsIdx||new Map();
    let c=this._obsIdx.get(key);if(c&&c.layout===this.layout)return c;
    const rects=this.layout.map(it=>this.relationRect(it,p,pad));let maxW=0;for(const r of rects)maxW=Math.max(maxW,r.x2-r.x1);
    c={layout:this.layout,rects,maxW};this._obsIdx.set(key,c);return c;
  },
  obstaclesNear(idx,xmin,xmax,exA,exB){
    const rs=idx.rects,lo0=xmin-idx.maxW;let lo=0,hi=rs.length;while(lo<hi){const m=(lo+hi)>>1;if(rs[m].x1<lo0)lo=m+1;else hi=m;}
    const out=[];for(let i=lo;i<rs.length;i++){const r=rs[i];if(r.x1>xmax)break;if(r.x2>=xmin&&r.id!==exA&&r.id!==exB)out.push(r);}return out;
  },
  renderRuleLinks(minX,maxX,frag){
    const links=this.ruleLinks();if(!links.length)return;const p=this.displayProfile(),left=minX-140,right=maxX+140,w=Math.max(200,right-left),h=Math.max(this.vp.clientHeight,parseFloat(this.world.style.height||0)),ns="http://www.w3.org/2000/svg";
    const svg=document.createElementNS(ns,"svg");svg.setAttribute("class","rule-layer");svg.style.left=`${left}px`;svg.style.top="0px";svg.setAttribute("width",String(w));svg.setAttribute("height",String(h));const oidx=this.obstacleIndex(p,13),win=Math.max(400,p.w*3),usedSegments=this.segIndex();
    const cache=this.routeCache("rule",p),t0=performance.now(),vis=[];let drafts=0;
    for(const x of links){const ax=x.a.x+Timeline.ox+p.w/2,bx=x.b.x+Timeline.ox+p.w/2;if(Math.max(ax,bx)<minX-280||Math.min(ax,bx)>maxX+280)continue;vis.push(x);}
    const out=this.svgBatch(svg,vis.length>300);
    for(const x of vis){const ax=x.a.x+Timeline.ox+p.w/2,bx=x.b.x+Timeline.ox+p.w/2,ck=`${x.rule.id}|${x.aId}|${x.bId}|${x.relId||""}`;let route=cache.map.get(ck);
      if(!route){if(performance.now()-t0<this.routeBudget){route=this.relationRoute(x.a,x.b,p,this.obstaclesNear(oidx,Math.min(ax,bx)-win,Math.max(ax,bx)+win,x.aId,x.bId),usedSegments);cache.map.set(ck,route);}else{route=this.relationRoute(x.a,x.b,p,[],this.segIndex());drafts++;}}
      const pts=route.points.map(q=>({x:q.x-left,y:q.y})),color=x.status==="error"?"#c9534f":x.status==="warning"?"#d49a2a":"#5b8f70";
      out.path("path",{class:`rule-link ${x.status}`,stroke:color},this.relationPathD(pts,6));
      const start=pts[0],end=pts[pts.length-1];for(const q of [start,end])out.dot("rule-link-dot",q.x,q.y,2.8,color);
      if(p.level>=3&&(this.ruleMode==="selected"||x.status!=="ok")){const lp=this.relationLabelPoint(pts);out.text({class:"rule-link-label",x:lp.x,y:lp.y-7,fill:color},`RULE · ${this.truncate(x.rule.name,42)}`);}
      for(const seg of this.relationSegments(route.points))usedSegments.push(seg);}
    out.finish();
    if(drafts)this.scheduleRefine();
    frag.appendChild(svg);
  },
  renderAxis(minX,maxX){
    const sb=Math.max(0,this.vp.offsetWidth-this.vp.clientWidth);
    const renderOne=(axis)=>{
      if(!axis)return;
      axis.innerHTML="";axis.style.right=`${sb}px`;
      const vpw=this.vp.clientWidth;

      // Month/year layer
      let startDay=Math.max(0,Math.floor(minX/this.pxDay)-45);
      let cur=new Date(this.minDate);
      cur.setDate(cur.getDate()+startDay);
      cur=new Date(cur.getFullYear(),cur.getMonth(),1);

      let guard=0;
      while(cur<=this.maxDate&&guard++<1200){
        const worldX=U.dayDiff(cur,this.minDate)*this.pxDay;
        const screenX=worldX+this.panX;
        const next=new Date(cur.getFullYear(),cur.getMonth()+1,1);
        const nextWorldX=U.dayDiff(next,this.minDate)*this.pxDay;
        const screenNext=nextWorldX+this.panX;

        if(screenX>vpw+300)break;
        if(screenNext>=-180){
          const el=document.createElement("div");
          el.className=`ruler-month${cur.getMonth()===0?" year":""}`;
          el.style.left=`${screenX}px`;
          el.style.width=`${Math.max(cur.getMonth()===0?46:26,screenNext-screenX)}px`;
          const mn=`Th${cur.getMonth()+1}`,mw=screenNext-screenX;
          el.textContent=cur.getMonth()===0?(mw>=64?`${cur.getFullYear()} · ${mn}`:String(cur.getFullYear())):(mw>=36?mn:"");
          if(!el.textContent)el.classList.add("empty");
          axis.appendChild(el);
        }
        cur=next;
      }

      // Adaptive day labels: month only -> 10d -> 5d -> 2d -> every day
      const step=this.dayLabelStep();
      if(!step)return;

      let d=new Date(this.minDate);
      const visibleOffset=Math.max(0,Math.floor(minX/this.pxDay)-step*3);
      d.setDate(d.getDate()+visibleOffset);

      const alignToStep=()=>{
        if(step===1)return;
        const day=d.getDate();
        let target=day;
        if(step===2) target=day%2===1?day:day+1;
        if(step===5) target=day<=1?1:day<=5?5:day<=10?10:day<=15?15:day<=20?20:day<=25?25:day<=30?30:day;
        if(step===10) target=day<=1?1:day<=10?10:day<=20?20:day<=30?30:day;
        d.setDate(target);
      };
      alignToStep();

      let loops=0,lastMonth=-1,lastRight=-1e9,lastEl=null,lastIsMonth=false;
      while(d<=this.maxDate&&loops++<8000){
        const worldX=U.dayDiff(d,this.minDate)*this.pxDay;
        const screenX=worldX+this.panX;
        if(screenX>vpw+100)break;

        if(screenX>=-80){
          const el=document.createElement("div");
          el.className="ruler-day";
          el.style.left=`${screenX}px`;

          const dd=U.pad(d.getDate()),mm=U.pad(d.getMonth()+1);
          if(step===1){
            el.textContent=this.pxDay>=26?`${dd}/${mm}`:dd;
          }else if(lastMonth!==d.getMonth()||d.getDate()===1){
            el.textContent=`${dd}/${mm}`;
          }else{
            el.textContent=dd;
          }
          const isMonth=el.textContent.includes("/"),estW=el.textContent.length*6.4+8;
          if(screenX<lastRight+4){
            if(isMonth&&!lastIsMonth&&lastEl){lastEl.remove();axis.appendChild(el);lastEl=el;lastRight=screenX+estW;lastIsMonth=true;}
          }else{axis.appendChild(el);lastEl=el;lastRight=screenX+estW;lastIsMonth=isMonth;}
          lastMonth=d.getMonth();
        }

        if(step<=2){
          d.setDate(d.getDate()+step);
        }else{
          const day=d.getDate(),month=d.getMonth(),year=d.getFullYear();
          const daysInMonth=new Date(year,month+1,0).getDate();
          const nd=day+step;
          d=nd>daysInMonth?new Date(year,month+1,1):new Date(year,month,nd);
        }
      }
    };

    renderOne(U.$("#axisTop"));
    renderOne(U.$("#axisBottom"));
  },
  updateSearchResults(){const q=U.$("#timelineSearch").value.trim().toLowerCase();if(!q){this.searchIds=[];this.searchIndex=-1;this.searchFocused=false;return;}this.searchIds=this.layout.filter(it=>Data.searchText(it.n).includes(q)).map(it=>it.n.id);if(this.searchIndex>=this.searchIds.length)this.searchIndex=-1;},
  focusNote(id,openDetail=true){this.hideQuickbar();const it=this.itemMap.get(id)||this.layout.find(x=>x.n.id===id);if(!it)return;this.selectedId=id;const p=this.displayProfile(),vw=this.vp.clientWidth,vh=this.vp.clientHeight,m=48,sx=it.x+Timeline.ox+this.panX;if(sx<m||sx+p.w>vw-m){this.panX=Math.round(vw/2-(it.x+Timeline.ox+p.w/2));this.world.style.transform=`translateX(${this.panX}px)`;}const st=this.vp.scrollTop,topLimit=st+58+12,botLimit=st+vh-58-12;if(it.y<topLimit||it.y+p.h>botLimit)this.vp.scrollTo({top:Math.max(0,Math.round(it.y+p.h/2-vh/2)),behavior:"smooth"});if(openDetail)this.openNote(id);this.renderVisible();},
  openNote(id){const editorVisible=!document.body.classList.contains("editor-collapsed")&&!document.body.classList.contains("focus-mode");if(editorVisible){if(!Editor.open(id))return false;Detail.close();}else Detail.open(id);return true;},
  keepAnchor(cx,cy,fn){const rect=this.vp.getBoundingClientRect(),mx=(cx??rect.left+rect.width/2)-rect.left,my=(cy??rect.top+rect.height/2)-rect.top,st=this.vp.scrollTop,wx=mx-this.panX,wy=my+st;let best=null,bd=Infinity;for(const it of this.layout){const dx=it.x+Timeline.ox+this.cardW/2-wx,dy=it.y+this.cardH/2-wy,d=dx*dx+dy*dy;if(d<bd){bd=d;best=it;}}const anchorId=best?.n.id,offset=best?best.y-st:0;fn();const na=anchorId&&this.itemMap.get(anchorId);if(na)this.vp.scrollTop=Math.max(0,na.y-offset);},
  laneValue(n){if(this.viewMode==="group")return n.group;if(this.viewMode.startsWith("field:"))return n.fields?.[this.viewMode.slice(6)];return "";},
  renderViewOptions(){const sel=U.$("#viewMode");if(!sel)return;const opts=[["free","Bố trí: tự do"],["group","Làn theo: Group"],...Data.fieldDefs.filter(d=>d.type!=="longtext").map(d=>[`field:${d.key}`,`Làn theo: ${d.label}`])];if(!opts.some(o=>o[0]===this.viewMode))this.viewMode="free";sel.innerHTML=opts.map(([v,l])=>`<option value="${U.esc(v)}">${U.esc(l)}</option>`).join("");sel.value=this.viewMode;},
  focusNextSearch(dir=1){this.updateSearchResults();if(!this.searchIds.length){U.toast("Không có kết quả tìm kiếm");return;}this.searchFocused=true;this.searchIndex=(this.searchIndex+dir+this.searchIds.length)%this.searchIds.length;const id=this.searchIds[this.searchIndex];this.focusNote(id,true);U.toast(`${this.searchIndex+1}/${this.searchIds.length} kết quả`);},
  renderVisible(){this.world.innerHTML="";if(!this.minDate||!this.layout.length){this.world.innerHTML='<div class="empty"><b>Chưa có note có Date.</b><br>Note không có date vẫn được lưu và xem trong Browse.</div>';U.$("#axisTop").innerHTML="";U.$("#axisBottom").innerHTML="";U.$("#timelineStatus").textContent=`${Data.notes.length} notes · 0 dated`;return;}const p=this.displayProfile(),vpw=this.vp.clientWidth,minX=-this.panX-350,maxX=-this.panX+vpw+350,frag=document.createDocumentFragment();this.renderGroupBands(minX,frag);this.renderGrid(minX,maxX,frag);this.renderRelations(minX,maxX,frag);this.renderRuleLinks(minX,maxX,frag);this.renderAxis(minX,maxX);this.renderSelectedDate();const reach=Math.max(this.cardW,this.maxReach||0),start=Math.max(0,U.lowerBound(this.layout,minX-reach)-1),q=U.$("#timelineSearch").value.trim().toLowerCase(),activeId=this.searchFocused&&this.searchIndex>=0?this.searchIds[this.searchIndex]:null;let rendered=0;for(let i=start;i<this.layout.length;i++){const it=this.layout[i];if(it.x>maxX)break;if(it.x+Math.max(this.cardW,it.w||0)<minX)continue;if(Stability.policy().cull&&(it.y+p.h+30<this.vp.scrollTop-180||it.y>this.vp.scrollTop+this.vp.clientHeight+180))continue;const n=it.n,hay=Data.searchText(n),searchOK=!q||hay.includes(q),tagOK=(!this.selectedTags.size||n.tags.some(t=>this.selectedTags.has(t)))&&(!this.onlyViolations||RuleEngine.byNote.has(n.id));const y=it.y,stemTop=n.id===this.selectedId?Math.min(y,Math.max(58,this.vp.scrollTop+58)):it.stemTop,stem=document.createElement("div");stem.className="stem"+(n.id===this.selectedId?" selected-stem":"");stem.style.cssText=`left:${it.x}px;top:${stemTop}px;height:${Math.max(0,y-stemTop)}px`;frag.appendChild(stem);const dot=document.createElement("div");dot.className="dot"+(n.id===this.selectedId?" selected-dot":"");dot.style.cssText=`left:${it.x}px;top:${stemTop}px`;frag.appendChild(dot);const card=document.createElement("div");card.className="note-card"+(this.cardConfig?.mode==='custom'?" custom-card":"");if(q||this.selectedTags.size||this.onlyViolations)card.classList.add(searchOK&&tagOK?"hit":"dim");if(q&&searchOK&&tagOK){if(this.searchFocused)card.classList.add(n.id===activeId?"search-active":"search-static");else card.classList.add("search-match");}const alpha=1-n.transparency/100,hex=this.colorMode==="tag"&&n.tags.length?this.tagColor(n.tags[0]):n.background_color,r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);card.style.left=`${it.x+Timeline.ox}px`;card.style.top=`${y}px`;card.style.width=`${p.w}px`;card.style.height=`${p.h}px`;card.style.fontSize=`${Math.max(this.cardConfig?.adaptive?6:8,p.font*((n.font_size||13)/13)).toFixed(1)}px`;if(this.cardConfig?.adaptive){card.classList.add('adaptive-card');if(p.compact)card.classList.add('compact-card');card.style.setProperty('--compact-pad',p.compact?'3px':'5px');}card.style.color=n.text_color;card.style.backgroundColor=`rgba(${r},${g},${b},${alpha})`;if(Appearance.active()){const a=Appearance.card(n,p),rgb=[1,3,5].map(i=>parseInt(a.bg.slice(i,i+2),16));card.style.backgroundColor=`rgba(${rgb.join(',')},${a.alpha})`;card.style.color=a.text;card.style.fontSize=Math.max(6,a.fontSize).toFixed(1)+'px';if(a.border)card.style.borderColor=a.border;}card.dataset.id=n.id;if(n.id===this.selectedId)card.classList.add("selected");card.title=`${n.title}\n${n.date_tag}\n${n.group?`Group: ${n.group}\n`:""}${n.tags.join(", ")}\n${n.content.slice(0,350)}`;const title=this.truncate(n.title||"(untitled)",p.title),meta=p.meta?[((!Appearance.active()||Appearance.cfg.showDate)&&this.cf('date'))?U.esc(n.date_tag):"",((!Appearance.active()||Appearance.cfg.showMeta)&&this.cf('group')&&n.group)?U.esc(this.truncate(n.group,20)):"",((!Appearance.active()||Appearance.cfg.showMeta)&&this.cf('extra')&&Fields.cardText(n))?U.esc(Fields.cardText(n)):"",((!Appearance.active()||Appearance.cfg.showTags)&&this.cf('tags')&&(!this.showNodeTags&&n.tags.length))?U.esc(n.tags.slice(0,p.tags).join(", ")):""].filter(Boolean).join(" · "):"",snippet=(p.content&&this.cf('content'))?this.truncate(n.content,p.content):"";card.innerHTML=`<div class="note-title">${U.esc(title)}</div>${meta?`<div class="note-meta">${meta}</div>`:""}${snippet?`<div class="note-snippet">${U.esc(snippet)}</div>`:""}`;RuleEngine.decorateCard(card,n.id);if(this.showFolder!==false&&(!Appearance.active()||Appearance.cfg.showFolder)&&(!this.cardConfig?.adaptive||!p.compact)&&ExcelFolder.path(n.excel?.link)){card.classList.add("has-xl-folder");const b=document.createElement("button");b.type="button";b.className="xl-folder-btn";b.title="Mở thư mục hồ sơ: "+n.excel.link;b.setAttribute("aria-label","Mở thư mục hồ sơ");b.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="#f5c451" stroke="#b78222" stroke-width="1.2" d="M2.5 6.5h7l2 2H21v11H2.5z"/><path fill="#ffdc75" stroke="#b78222" stroke-width="1.1" d="M2.5 10h19l-2 9.5h-17z"/></svg>';b.onclick=ev=>{ev.stopPropagation();ExcelFolder.open(n.excel.link);};b.ondblclick=ev=>ev.stopPropagation();b.oncontextmenu=ev=>{ev.preventDefault();ev.stopPropagation();prompt("Sao chép đường dẫn thư mục:",ExcelFolder.path(n.excel.link));};card.appendChild(b);}frag.appendChild(card);if((!Appearance.active()||Appearance.cfg.showTags)&&this.cf('tags')&&this.showNodeTags&&n.tags.length&&p.tags){const maxTags=this.cardConfig?.adaptive?p.tags:p.level<=1?1:p.level===2?2:3,row=document.createElement("div");row.className="note-tag-row";row.dataset.for=n.id;row.style.left=`${it.x+Timeline.ox}px`;row.style.top=`${y+p.h+2}px`;row.style.width=`${p.w}px`;const shown=n.tags.slice(0,maxTags);row.innerHTML=shown.map(t=>`<span class="note-tag-mini" style="background:${this.tagColor(t)}">${U.esc(this.truncate(t,p.level<=1?10:18))}</span>`).join("")+(n.tags.length>maxTags?`<span class="note-tag-more">+${n.tags.length-maxTags}</span>`:"");frag.appendChild(row);}rendered++;}this.world.appendChild(frag);this.renderMinimap();this._syncDensity?.();const groupInfo=this.viewMode!=="free"?` · ${this.groupBands.length} groups`:"";U.$("#timelineStatus").textContent=`${Data.notes.length} notes · ${this.layout.length} dated${groupInfo} · ${this.laneCount} lanes · ${Data.relations.length} rel · view L${p.level} · ${rendered} rendered${q?` · ${this.searchIds.length} matches`:""}${RuleEngine.issues.length?` · ⚠ ${RuleEngine.issues.length} vi phạm`:""}`;this.syncRuleButton();this.syncSearchCount();},
  syncSearchCount(){const el=U.$("#searchCount");if(!el)return;const q=U.$("#timelineSearch").value.trim();el.textContent=q?(this.searchFocused&&this.searchIndex>=0?`${this.searchIndex+1}/${this.searchIds.length}`:`${this.searchIds.length} kết quả`):"";},
  focusNextViolation(dir=1){const ids=[...RuleEngine.byNote.keys()].filter(id=>this.itemMap.has(id)).sort((a,b)=>{const A=this.itemMap.get(a),B=this.itemMap.get(b);return A.x-B.x||A.y-B.y;});if(!ids.length){U.toast("Không có vi phạm quy tắc");return;}const cur=ids.indexOf(this.selectedId);this.ruleCursor=cur>=0?(cur+dir+ids.length)%ids.length:(dir>0?0:ids.length-1);this.focusNote(ids[this.ruleCursor],true);U.toast(`Node vi phạm ${this.ruleCursor+1}/${ids.length}`);},
  syncRuleButton(){const b=U.$("#btnRuleNext");if(!b)return;const iss=RuleEngine.issues,e=iss.filter(i=>i.severity==="error").length,w=iss.length-e;b.classList.remove("has-error","has-warning","ok");if(!iss.length){b.innerHTML=`${U.icon("check")}Hợp lệ`;b.classList.add("ok");b.title="Không có vi phạm quy tắc ngày – click để mở Rule Engine";return;}b.classList.add(e?"has-error":"has-warning");b.innerHTML=U.icon("alert")+[e?`${e} lỗi`:"",w?`${w} cảnh báo`:""].filter(Boolean).join(" · ");b.title=`${RuleEngine.byNote.size} node vi phạm quy tắc ngày. Click: tới node kế tiếp · Shift+Click: node trước`;},
  renderMinimap(){const c=U.$("#minimapCanvas");if(!c||!this.minDate||!this.maxDate)return;const rr=c.getBoundingClientRect(),dpr=window.devicePixelRatio||1,w=Math.max(10,Math.floor(rr.width)),h=32;if(c.width!==Math.floor(w*dpr)||c.height!==Math.floor(h*dpr)){c.width=Math.floor(w*dpr);c.height=Math.floor(h*dpr);}const ctx=c.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);const bins=Math.max(40,Math.floor(w/5)),counts=new Array(bins).fill(0),days=Math.max(1,U.dayDiff(this.maxDate,this.minDate));for(const it of this.layout){const idx=Math.min(bins-1,Math.max(0,Math.floor(U.dayDiff(it.d,this.minDate)/days*bins)));counts[idx]++;}const mx=Math.max(1,...counts);ctx.fillStyle="#b8ccda";for(let i=0;i<bins;i++){const bh=(counts[i]/mx)*(h-6);ctx.fillRect(i*w/bins,h-bh,w/bins+1,bh);}for(const it of this.layout){if(!RuleEngine.byNote.has(it.n.id))continue;ctx.fillStyle=RuleEngine.severityOf(it.n.id)==="error"?"#c9534f":"#d49a2a";ctx.fillRect(U.dayDiff(it.d,this.minDate)/days*w-1,0,3,6);}const left=U.clamp((-this.panX)/(days*this.pxDay),0,1),right=U.clamp((this.vp.clientWidth-this.panX)/(days*this.pxDay),0,1);ctx.fillStyle="rgba(73,126,161,.14)";ctx.fillRect(left*w,0,Math.max(3,(right-left)*w),h);ctx.strokeStyle="#4d7f9f";ctx.strokeRect(left*w+.5,.5,Math.max(3,(right-left)*w)-1,h-1);},
  zoom(f,clientX,clientY){this.hideQuickbar();if(!this.minDate)return;const rect=this.vp.getBoundingClientRect(),mx=(clientX??(rect.left+rect.width/2))-rect.left,old=this.pxDay,next=U.clamp(old*f,.08,600);if(next===old)return;this.keepAnchor(clientX,clientY,()=>{this.panX=mx-(mx-this.panX)*(next/old);this.pxDay=next;const p=this.displayProfile();this.laneGap=(Appearance.active()||this.cardConfig?.mode==='custom'||this.cardConfig?.adaptive)?this.minLaneGap(p):Math.max(this.laneGap,this.minLaneGap(p));this.rebuild();});},
  fitAll(){if(!this.layout.length)return;const first=this.layout[0].d;let last=this.layout[this.layout.length-1].d;for(const it of this.layout){const e=it.span&&it.span.endEx-it.span.start>1?(t=>(t.setDate(t.getDate()+it.span.endEx-it.span.start-1),t))(new Date(it.d)):null;if(e&&e>last)last=e;}const days=Math.max(30,U.dayDiff(last,first)+50);this.pxDay=U.clamp((this.vp.clientWidth-this.cardW-80)/days,.08,600);const p=this.displayProfile();this.cardW=p.w;this.cardH=p.h;this.laneGap=Math.max(this.minLaneGap(p),Math.min(this.laneGap,80));this.panX=50-U.dayDiff(first,this.minDate)*this.pxDay;this.rebuild();},
  goToday(){if(!this.minDate)return;const x=U.dayDiff(new Date(),this.minDate)*this.pxDay;this.panX=this.vp.clientWidth/2-x;this.renderVisible();this.world.style.transform=`translateX(${this.panX}px)`;},
  renderTagFilter(){const tags=Data.allTags(),pop=U.$("#tagFilterPop");pop.innerHTML=`<div class="filter-head"><b>Filter Tags</b><button class="btn small" id="clearTags">Clear</button></div><label class="rule-only"><input type="checkbox" id="onlyViolations" ${this.onlyViolations?"checked":""}> ⚠ Chỉ làm nổi node vi phạm quy tắc</label>`+(tags.length?tags.map(t=>`<label><input type="checkbox" value="${U.esc(t)}" ${this.selectedTags.has(t)?"checked":""}> ${U.esc(t)}</label>`).join(""):'<div class="muted">Chưa có tag.</div>');pop.querySelector("#onlyViolations").onchange=e=>{this.onlyViolations=e.target.checked;this.updateFilterCount();this.renderVisible();};pop.querySelectorAll("input[type=checkbox][value]").forEach(c=>c.onchange=()=>{c.checked?this.selectedTags.add(c.value):this.selectedTags.delete(c.value);this.updateFilterCount();this.renderVisible();});pop.querySelector("#clearTags")?.addEventListener("click",()=>{this.selectedTags.clear();this.onlyViolations=false;this.renderTagFilter();this.updateFilterCount();this.renderVisible();});this.updateFilterCount();},updateFilterCount(){const fc=this.selectedTags.size+(this.onlyViolations?1:0);U.$("#filterCount").textContent=fc?String(fc):"";}
};

/* ========================= App wiring ========================= */
const App={
  init(){Data.load();Editor.init();Detail.init();Browse.init();Timeline.init();PanelUI.init();TagManager.init();RelationManager.init();RuleManager.init();FieldManager.init();
    const pm=U.$("#displayMenu");U.$("#btnDisplayMenu").onclick=e=>{e.stopPropagation();const r=e.currentTarget.getBoundingClientRect();pm.style.top=`${r.bottom+6}px`;pm.classList.toggle("open");pm.style.left=`${Math.max(8,Math.min(r.left,window.innerWidth-pm.offsetWidth-8))}px`;};document.addEventListener("click",e=>{if(!e.target.closest("#displayMenu")&&!e.target.closest("#btnDisplayMenu"))pm.classList.remove("open");});
    const dm=U.$("#dataMenu");U.$("#btnDataMenu").onclick=e=>{e.stopPropagation();const r=e.currentTarget.getBoundingClientRect();dm.style.top=`${r.bottom+6}px`;dm.classList.toggle("open");dm.style.left=`${Math.max(8,Math.min(r.left,window.innerWidth-dm.offsetWidth-8))}px`;};document.addEventListener("click",e=>{if(!e.target.closest("#dataMenu")&&!e.target.closest("#btnDataMenu"))dm.classList.remove("open");});dm.addEventListener("click",e=>{if(e.target.closest("button"))dm.classList.remove("open");});
    U.$("#btnExportJson").onclick=()=>IO.exportJson();if(U.$("#btnBackupNow"))U.$("#btnBackupNow").onclick=()=>Store.backupNow();if(U.$("#btnOpenDataDir"))U.$("#btnOpenDataDir").onclick=()=>Store.openDataFolder();document.body.classList.toggle("native-file",Store.mode==="file");document.body.classList.toggle("is-native",!!Store.native);U.$("#btnImportJson").onclick=()=>U.$("#fileJson").click();U.$("#btnExportXlsx").onclick=()=>IO.exportXlsx();U.$("#btnImportXlsx").onclick=()=>U.$("#fileXlsx").click();U.$("#btnExcelTemplate").onclick=()=>IO.exportTemplate();U.$("#fileJson").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;const res=await IO.importJson(f);this.finishImport(res,"JSON");};U.$("#fileXlsx").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;const res=await IO.importXlsx(f);this.finishImport(res,"Excel");};
    U.$("#btnHelp").onclick=()=>U.$("#helpOverlay").classList.add("open");U.$("#helpClose").onclick=()=>U.$("#helpOverlay").classList.remove("open");U.$("#helpOverlay").onclick=e=>{if(e.target.id==="helpOverlay")e.currentTarget.classList.remove("open");};
    const toggleEditor=()=>{document.body.classList.toggle("editor-collapsed");U.$("#btnEditorToggle").classList.toggle("active",!document.body.classList.contains("editor-collapsed"));Timeline.scheduleVisible();};U.$("#btnEditorToggle").onclick=toggleEditor;U.$("#editorReveal").onclick=toggleEditor;const setFocus=on=>{document.body.classList.toggle("focus-mode",on);setTimeout(()=>{Timeline.rebuild();Timeline.fitAll();},30);};U.$("#btnFocus").onclick=()=>setFocus(true);U.$("#focusExit").onclick=()=>setFocus(false);window.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"){e.preventDefault();if(!Editor.els.btnSave.disabled)Editor.save();return;}if(e.key!=="Escape")return;U.$("#dataMenu").classList.remove("open");U.$("#displayMenu").classList.remove("open");const o=[...document.querySelectorAll(".modal-overlay.open")].pop();if(o){o.classList.remove("open");return;}if(document.body.classList.contains("focus-mode"))setFocus(false);});U.$("#importCancel").onclick=U.$("#importCancelTop").onclick=()=>this.closeImportPreview();U.$("#importOverlay").onclick=e=>{if(e.target.id==="importOverlay")this.closeImportPreview();};U.$("#importReplace").onclick=()=>this.applyImport("replace");U.$("#importMerge").onclick=()=>this.applyImport("merge");
    this.refresh();setTimeout(()=>Timeline.fitAll(),0);},
  showEditor(){if(document.body.classList.contains("focus-mode")||!document.body.classList.contains("editor-collapsed"))return;document.body.classList.remove("editor-collapsed");U.$("#btnEditorToggle").classList.add("active");Timeline.scheduleVisible();},
  finishImport(res,label){this._pendingImport={res,label};const valid=res.notes?.length||0,errors=res.errors||[],total=res.totalRows??(valid+errors.length);U.$("#importTitle").textContent=`Import Preview – ${label}`;U.$("#importSummary").innerHTML=`<span class="summary-pill">${total} dòng đọc được</span><span class="summary-pill ok">${valid} hợp lệ</span><span class="summary-pill">${res.relations?.length||0} relations</span><span class="summary-pill">${res.relationTypes?.length||0} relation types</span>${Array.isArray(res.rules)?`<span class="summary-pill">${res.rules.length} rules</span>`:""}${(res.fieldDefs||[]).length>Data.fieldDefs.length?`<span class="summary-pill ok">+ trường mới: ${U.esc(res.fieldDefs.slice(Data.fieldDefs.length).map(d=>d.label).join(", "))}</span>`:""}<span class="summary-pill bad">${errors.length} lỗi</span>`;U.$("#importErrors").innerHTML=errors.length?`<div class="import-errors"><b>Lỗi:</b><br>${errors.slice(0,30).map(U.esc).join("<br>")}${errors.length>30?"<br>...":""}</div>`:"";U.$("#importPreviewBody").innerHTML=(res.notes||[]).slice(0,20).map((n,i)=>`<tr><td>${i+1}</td><td class="preview-note">${U.esc(n.title)}</td><td>${U.esc(n.group||"")}</td><td>${U.esc(n.date_tag)}</td><td class="preview-note">${U.esc(n.tags.join(", "))}</td><td>${U.esc(n.created_at)}</td></tr>`).join("");U.$("#importReplace").disabled=!valid;U.$("#importMerge").disabled=!valid;U.$("#importOverlay").classList.add("open");},
  closeImportPreview(){U.$("#importOverlay").classList.remove("open");this._pendingImport=null;},
  applyImport(mode){const p=this._pendingImport;if(!p?.res?.notes?.length)return;const notes=p.res.notes;Entity.stage(p.res.entityPack);if(mode==="replace")Data.replace(notes,p.res.relations||[],p.res.tagStyles||{},p.res.relationTypes||null,p.res.rules||null,p.res.ruleSettings||null,p.res.fieldDefs||null);else Data.merge(notes,p.res.relations||[],p.res.tagStyles||{},p.res.relationTypes||null,p.res.rules||null,p.res.ruleSettings||null,p.res.fieldDefs||null);this.closeImportPreview();Editor.new();Detail.close();Timeline.layout=[];Timeline.searchIds=[];Timeline.searchIndex=-1;Timeline.searchFocused=false;requestAnimationFrame(()=>{try{this.refresh();requestAnimationFrame(()=>{Timeline.fitAll();Timeline.renderVisible();U.toast(`Import thành công ${notes.length} note hợp lệ`);});}catch(e){console.error(e);alert(`Dữ liệu đã lưu nhưng Timeline gặp lỗi khi vẽ: ${e.message||e}`);}});},
  refresh(){RuleEngine.evaluate();U.$("#groupOptions").innerHTML=Data.allGroups().map(g=>`<option value="${U.esc(g)}"></option>`).join("");Timeline.renderViewOptions();Timeline.renderTagFilter();Timeline.rebuild();if(U.$("#browseOverlay").classList.contains("open"))Browse.render();Editor.renderLinked();if(U.$("#tagManagerOverlay").classList.contains("open"))TagManager.render();if(U.$("#relationOverlay").classList.contains("open"))RelationManager.render();if(U.$("#ruleOverlay").classList.contains("open"))RuleManager.render();if(U.$("#fieldOverlay").classList.contains("open"))FieldManager.render();}
};
window.addEventListener("error",e=>{try{const st=U.$("#timelineStatus");if(st)st.textContent=`Lỗi JavaScript: ${e.message}`;}catch{}});
/* ========================= Store (v3.12) — nơi lưu dữ liệu =========================
   • Bản đóng gói (Neutralino): dữ liệu ở data/t17_data.json cạnh file .exe,
     bản sao lưu tự động ở data/backups (lần lưu đầu mỗi phiên + mỗi 30 phút, giữ 10 bản mới nhất).
   • Mở bằng trình duyệt: LocalStorage như trước.
   • Ghi được gộp (debounce 350 ms, tối đa 2,5 s) để thao tác liên tiếp chỉ ghi một lần.
*/
const Store={
  mode:"local",native:false,dir:"",file:"",backupDir:"",lockFile:"",
  initialRaw:undefined,migrated:false,recoveredFrom:"",loadProblem:"",
  readOnly:false,dirty:false,timer:null,firstDirty:0,delay:350,maxWait:2500,
  queued:null,writing:null,lastBackup:0,backupEvery:30*60*1000,keepBackups:10,sessionBackupDone:false,
  lastError:"",lastSavedAt:null,_errShown:false,_roToast:0,_retry:null,
  async detectNative(){
    const load=src=>new Promise(res=>{const s=document.createElement("script");s.src=src;s.onload=s.onerror=()=>res();document.head.appendChild(s);});
    /* đợi các script mà Neutralino chèn vào trang (globals, client) chạy xong rồi mới kiểm tra */
    if(document.readyState==="loading")await new Promise(r=>document.addEventListener("DOMContentLoaded",r,{once:true}));
    await new Promise(r=>setTimeout(r,0));
    const tok=globalThis.NL_TOKEN;
    if(typeof globalThis.NL_PORT==="undefined"&&typeof globalThis.NL_TOKEN==="undefined"){
      /* chế độ --mode=browser của Neutralino: thư viện /js/neutralino.js được server chèn sẵn biến NL_* (chỉ thử khi chạy ở localhost) */
      if(!/^https?:$/.test(location.protocol)||!/^(localhost|127\.0\.0\.1)$/.test(location.hostname))return false;
      if(!globalThis.Neutralino)await load("/js/neutralino.js");
      if(typeof globalThis.NL_PORT==="undefined")await load("/__neutralino_globals.js");
      if(typeof globalThis.NL_PORT==="undefined")return false;
    }
    if(!globalThis.Neutralino)await load("/js/neutralino.js");
    /* token dùng một lần: nếu tải lại client làm mất token đã được chèn trước đó thì khôi phục */
    if(tok&&!globalThis.NL_TOKEN)globalThis.NL_TOKEN=tok;
    if(!globalThis.Neutralino)return false;
    try{await new Promise(res=>{let done=false;const fin=()=>{if(!done){done=true;res();}};try{Neutralino.events.on("ready",fin);}catch{}Neutralino.init();setTimeout(fin,1500);});return true;}
    catch(e){console.warn("Neutralino init failed",e);return false;}
  },
  fs(){return globalThis.Neutralino.filesystem;},
  async exists(p){try{await this.fs().getStats(p);return true;}catch{return false;}},
  async mkdirp(d){if(!d||await this.exists(d))return;const parent=d.replace(/[\\/][^\\/]+$/,"");if(parent&&parent!==d&&!/^[A-Za-z]:$/.test(parent))await this.mkdirp(parent);try{await this.fs().createDirectory(d);}catch(e){if(!(await this.exists(d)))throw e;}},
  trimSlash(p){return String(p||"").replace(/[\\/]+$/,"");},
  absPath(p){let s=String(p||"").replace(/\\/g,"/");if(!/^([A-Za-z]:\/|\/)/.test(s))s=this.trimSlash(String(globalThis.NL_CWD||"").replace(/\\/g,"/"))+"/"+s;const out=[];for(const part of s.split("/")){if(part===".")continue;if(part===".."&&out.length>1){out.pop();continue;}out.push(part);}return this.trimSlash(out.join("/"))||"/";},
  displayPath(p){return globalThis.NL_OS==="Windows"?String(p||"").replace(/\//g,"\\"):String(p||"");},
  async setupDir(){
    const cands=[];if(globalThis.NL_PATH)cands.push(this.absPath(NL_PATH)+"/data");
    try{cands.push(this.trimSlash(await Neutralino.os.getPath("data"))+"/T17Timeline/data");}catch{}
    for(const d of cands){
      try{await this.mkdirp(d);await this.mkdirp(d+"/backups");const probe=d+"/.write_test";await this.fs().writeFile(probe,"ok");try{await this.fs().remove(probe);}catch{}
        this.dir=d;this.file=d+"/t17_data.json";this.backupDir=d+"/backups";this.lockFile=d+"/.t17.lock";return;}
      catch(e){console.warn("Không ghi được thư mục dữ liệu",d,e);}
    }
    throw new Error("Không tìm được thư mục có quyền ghi để lưu dữ liệu.");
  },
  async init(){
    this.native=await this.detectNative();
    if(this.native){try{await this.setupDir();this.mode="file";this.appDir=this.absPath(globalThis.NL_PATH||globalThis.NL_CWD||"");await this.loadPrefs();}catch(e){this.mode="local";this.lastError=String(e?.message||e);console.warn(e);}}
    if(this.mode==="file"){
      let raw=null;try{raw=await this.fs().readFile(this.file);}catch{raw=null;}
      if(raw!=null&&String(raw).trim()){
        try{JSON.parse(raw);this.initialRaw=raw;}
        catch(e){
          const bad=`${this.backupDir}/t17_data_corrupt_${this.stamp()}.json`;try{await this.fs().copy(this.file,bad);}catch{}
          /* v3.15p: thử bản tốt trước đó (.prev) rồi tới các bản sao lưu mới nhất; bản hỏng giữ nguyên, không ghi đè bằng database rỗng */
          let rec=null;for(const f of [this.file+".prev",...(await this.listBackups()).reverse().map(x=>`${this.backupDir}/${x}`)]){try{const r=await this.fs().readFile(f);const o=JSON.parse(r);if(!o||typeof o!=="object")continue;rec={f:f.split("/").pop(),r};break;}catch{}}
          if(rec){this.initialRaw=rec.r;this.recoveredFrom=rec.f;}else{this.initialRaw=null;this.readOnly=true;this.corruptReadOnly=true;this.loadProblem=`File dữ liệu bị hỏng và không có bản sao lưu hợp lệ. Bản hỏng đã được giữ lại: ${this.displayPath(bad)}\n\nApp mở ở chế độ CHỈ XEM để không ghi đè. Dùng Dữ liệu → Dữ liệu & sao lưu để khôi phục, hoặc đóng app và kiểm tra file.`;}
        }
      }else{
        let ls=null;try{ls=localStorage.getItem(Data.KEY)||localStorage.getItem(Data.OLD_KEY);}catch{}
        this.initialRaw=null;this.migrated=!!ls;
        /* v3.15p: không thấy file chính nhưng còn bản tốt trước đó / sao lưu → hỏi trước, không âm thầm bắt đầu database rỗng */
        if(!ls){try{const cands=[this.file+".prev",...(await this.listBackups()).reverse().map(x=>`${this.backupDir}/${x}`)];for(const f of cands){if(await this.exists(f)){this.missingWithBackup=f;break;}}}catch{}}
      }
    }
    this.bindExit();this.setPill("ok");
  },
  /* Data.load() đọc qua đây thay vì đọc thẳng LocalStorage */
  prefs:{},prefFile:"",_prefT:null,
  prefGet(k){return this.prefs[k];},
  prefSet(k,v){this.prefs[k]=v;this.savePrefs();},
  savePrefs(){if(this.mode!=="file"||!this.prefFile)return;clearTimeout(this._prefT);this._prefT=setTimeout(()=>{this.fs().writeFile(this.prefFile,JSON.stringify(this.prefs)).catch(()=>{});},400);},
  /* WebView của bản .exe đổi cổng mỗi lần chạy nên LocalStorage không giữ được; chuyển các khóa giao diện sang file */
  async loadPrefs(){
    this.prefFile=this.dir+"/ui_prefs.json";try{this.prefs=JSON.parse(await this.fs().readFile(this.prefFile))||{};}catch{this.prefs={};}
    const S=Storage.prototype,g=S.getItem,st=S.setItem,rm=S.removeItem,self=this,skip=k=>k===Data.KEY||k===Data.OLD_KEY||String(k).startsWith("t17timeline_instance");
    const mine=k=>String(k).startsWith("t17timeline_")&&!skip(k);
    S.getItem=function(k){if(this===localStorage&&mine(k)){const v=self.prefs["ls:"+k];return v===undefined?null:v;}return g.call(this,k);};
    S.setItem=function(k,v){if(this===localStorage&&mine(k)){self.prefs["ls:"+k]=String(v);self.savePrefs();return;}return st.call(this,k,v);};
    S.removeItem=function(k){if(this===localStorage&&mine(k)){delete self.prefs["ls:"+k];self.savePrefs();return;}return rm.call(this,k);};
  },
  readRaw(key){
    if(this.mode!=="file"){try{return localStorage.getItem(key);}catch{return null;}}
    if(key===Data.KEY){if(this.initialRaw)return this.initialRaw;if(this.migrated){try{return localStorage.getItem(key);}catch{return null;}}return null;}
    if(this.migrated){try{return localStorage.getItem(key);}catch{return null;}}
    return null;
  },
  afterInit(){
    if(this.mode==="file"&&(this.migrated||this.recoveredFrom)){this.schedule();}
    if(this.migrated)setTimeout(()=>U.toast("Đã chuyển dữ liệu từ trình duyệt sang file data/t17_data.json"),400);
    if(this.recoveredFrom)setTimeout(()=>alert(`File dữ liệu bị hỏng. Đã khôi phục từ bản sao lưu: ${this.recoveredFrom}\n(Bản hỏng được giữ trong thư mục backups.)`),300);
    if(this.loadProblem)setTimeout(()=>alert(this.loadProblem),300);
    this.setPill(this.readOnly?"readonly":"ok");
  },
  schedule(){
    if(this.readOnly){this.noteReadOnly();return;}
    this.dirty=true;const now=Date.now();if(!this.firstDirty)this.firstDirty=now;
    clearTimeout(this.timer);this.setPill("pending");
    const wait=Math.max(0,Math.min(this.delay,this.maxWait-(now-this.firstDirty)));
    this.timer=setTimeout(()=>this.flush(),wait);
  },
  noteReadOnly(){const t=Date.now();if(t-this._roToast>4000){this._roToast=t;U.toast("Chế độ chỉ xem – thay đổi KHÔNG được lưu");}},
  flush(){
    clearTimeout(this.timer);this.timer=null;
    if(this.readOnly||!this.dirty)return this.writing||Promise.resolve(true);
    if(!Instance.settled){this.timer=setTimeout(()=>this.flush(),200);return Promise.resolve(false);}
    this.dirty=false;this.firstDirty=0;
    let raw;try{raw=Data.serialize();}catch(e){console.error(e);return Promise.resolve(false);}
    if(this.mode!=="file"){
      try{localStorage.setItem(Data.KEY,raw);this.lastSavedAt=new Date();this.setPill("ok");return Promise.resolve(true);}
      catch(e){this.dirty=true;this.setPill("error");alert("Không thể lưu LocalStorage. Có thể dung lượng trình duyệt đã đầy. Hãy dùng Dữ liệu → Sao lưu ra JSON ngay.");return Promise.resolve(false);}
    }
    this.queued=raw;
    if(!this.writing)this.writing=this.writerLoop().finally(()=>{this.writing=null;});
    return this.writing;
  },
  async writerLoop(){let ok=true;while(this.queued!=null){const raw=this.queued;this.queued=null;ok=await this.writeFileSafe(raw);}return ok;},
  async writeFileSafe(raw){
    const fs=this.fs();
    try{
      await this.maybeBackup();
      const tmp=this.file+".tmp";await fs.writeFile(tmp,raw);
      try{await fs.move(tmp,this.file);}catch(e){await fs.writeFile(this.file,raw);try{await fs.remove(tmp);}catch{}}
      this.lastSavedAt=new Date();this.lastError="";if(!this.dirty)this.setPill("ok");return true;
    }catch(e){
      this.lastError=String(e?.message||e?.code||e);this.dirty=true;this.setPill("error");
      if(!this._errShown){this._errShown=true;alert(`Không ghi được file dữ liệu:\n${this.displayPath(this.file)}\n\n${this.lastError}\n\nApp sẽ tự thử lại. Nên dùng Dữ liệu → Sao lưu ra JSON để phòng mất dữ liệu.`);}
      clearTimeout(this._retry);this._retry=setTimeout(()=>this.flush(),5000);return false;
    }
  },
  async flushAll(){await this.flush();while(this.writing)await this.writing;if(this.dirty&&!this.readOnly)await this.flush();},
  stamp(d=new Date()){const p=n=>String(n).padStart(2,"0");return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;},
  async listBackups(){try{const ents=await this.fs().readDirectory(this.backupDir);return ents.filter(e=>e.type==="FILE"&&/^t17_data_\d{8}_\d{6}\.json$/.test(e.entry)).map(e=>e.entry).sort();}catch{return[];}},
  async pruneBackups(){const list=await this.listBackups();for(const f of list.slice(0,Math.max(0,list.length-this.keepBackups))){try{await this.fs().remove(`${this.backupDir}/${f}`);}catch{}}},
  async maybeBackup(force=false){
    if(this.mode!=="file"||this.readOnly)return"";const now=Date.now();
    if(!force&&this.sessionBackupDone&&now-this.lastBackup<this.backupEvery)return"";
    if(!(await this.exists(this.file)))return"";
    const dst=`${this.backupDir}/t17_data_${this.stamp()}.json`;
    try{if(await this.exists(dst))await this.fs().remove(dst);await this.fs().copy(this.file,dst);}
    catch(e){try{await this.fs().writeFile(dst,await this.fs().readFile(this.file));}catch(e2){console.warn("Sao lưu thất bại",e2);return"";}}
    this.sessionBackupDone=true;this.lastBackup=now;await this.pruneBackups();return dst;
  },
  async backupNow(){
    if(this.mode!=="file"){IO.exportJson();return;}
    if(this.readOnly){this.noteReadOnly();return;}
    this.dirty=true;await this.flushAll();const dst=await this.maybeBackup(true);
    U.toast(dst?`Đã sao lưu: ${dst.split("/").pop()}`:"Không tạo được bản sao lưu");
  },
  async openDataFolder(){if(this.mode!=="file")return;await U.openNative(this.displayPath(this.dir));},
  bindExit(){
    const quick=()=>{if(this.dirty&&!this.readOnly)this.flush();};
    addEventListener("beforeunload",quick);addEventListener("pagehide",quick);
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")quick();});
    if(this.native){try{Neutralino.events.on("windowClose",()=>this.exitApp());}catch{}}
  },
  async exitApp(){
    if(this._exiting)return;
    if(!this.readOnly&&typeof Editor!=="undefined"&&Editor.isDirty?.()&&!confirm("Edit panel còn thay đổi chưa bấm Save. Vẫn thoát?"))return;
    this._exiting=true;
    try{await this.flushAll();}catch{}try{await Instance.release();}catch{}
    try{await Neutralino.app.exit();}catch{window.close();}
  },
  setPill(state){
    const el=document.querySelector(".save-pill");if(!el)return;
    if(this.readOnly)state="readonly";
    const txt={ok:"Đã lưu",pending:"Đang lưu…",error:"Lỗi lưu!",readonly:"Chỉ xem"}[state]||"Tự động lưu";
    const where=this.mode==="file"?`Dữ liệu lưu ở file: ${this.displayPath(this.file)}\nSao lưu tự động: ${this.displayPath(this.backupDir)} (giữ ${this.keepBackups} bản)`:"Dữ liệu lưu trong trình duyệt (LocalStorage). Nên Sao lưu ra JSON định kỳ.";
    el.dataset.state=state;el.innerHTML=`<i></i>${txt}`;
    el.title=where+(this.lastSavedAt?`\nLần lưu gần nhất: ${this.lastSavedAt.toLocaleTimeString("vi-VN")}`:"")+(this.lastError?`\nLỗi: ${this.lastError}`:"")+(this.readOnly?"\nCửa sổ này ở chế độ chỉ xem.":"");
  }
};

/* ========================= Instance (v3.12) — chỉ một cửa sổ được ghi =========================
   • Bản đóng gói: file khóa data/.t17.lock (heartbeat 5 s; khóa cũ >15 s và tiến trình đã tắt → coi như hết hạn).
   • Trình duyệt: LocalStorage heartbeat + thăm dò qua sự kiện storage (tab chạy nền vẫn trả lời).
*/
const Instance={
  id:Math.random().toString(36).slice(2)+Date.now().toString(36),settled:false,owner:false,timer:null,
  KEY:"t17timeline_instance",PROBE:"t17timeline_instance_probe",
  get stale(){return Store.mode==="file"?15000:6000;},get beat(){return Store.mode==="file"?5000:2000;},
  parse(s){try{const o=JSON.parse(s);return o&&o.id?o:null;}catch{return null;}},
  async readLock(){
    if(Store.mode==="file"){try{return this.parse(await Store.fs().readFile(Store.lockFile));}catch{return null;}}
    try{return this.parse(localStorage.getItem(this.KEY));}catch{return null;}
  },
  async writeLock(){
    const o={id:this.id,ts:Date.now(),pid:globalThis.NL_PID??null,host:navigator.userAgent.slice(0,40)};
    if(Store.mode==="file"){try{await Store.fs().writeFile(Store.lockFile,JSON.stringify(o));}catch(e){console.warn("lock",e);}return;}
    try{localStorage.setItem(this.KEY,JSON.stringify(o));}catch{}
  },
  async procName(pid){
    if(!pid)return"";try{
      if(globalThis.NL_OS==="Windows"){const r=await Neutralino.os.execCommand(`tasklist /FI "PID eq ${Number(pid)}" /NH /FO CSV`);const m=String(r.stdOut||"").match(/^"([^"]+)","(\d+)"/m);return m&&m[2]===String(pid)?m[1].toLowerCase():"";}
      const r=await Neutralino.os.execCommand(`ps -p ${Number(pid)} -o stat= -o comm=`),m=String(r.stdOut||"").trim().match(/^(\S+)\s+(.+)$/);return m&&!/^Z/.test(m[1])?m[2].trim().toLowerCase():"";
    }catch{return"";}
  },
  async otherAlive(o){
    if(!o||o.id===this.id)return false;
    const age=Date.now()-Number(o.ts||0);
    if(Store.mode!=="file")return age<this.stale||Number(o.ts)>=this._probeAt-50;
    if(age<this.stale)return true;
    if(o.pid&&Store.native){const other=await this.procName(o.pid),mine=await this.procName(globalThis.NL_PID);return !!other&&(!mine||other===mine);}
    return false;
  },
  async check(){
    this._probeAt=Date.now();
    if(Store.mode!=="file"){try{localStorage.setItem(this.PROBE,JSON.stringify({id:this.id,ts:this._probeAt}));}catch{}await new Promise(r=>setTimeout(r,300));}
    const o=await this.readLock();return (await this.otherAlive(o))?o:null;
  },
  async acquire(){
    this.listen();
    let other=await this.check();
    if(!other){await this.writeLock();await new Promise(r=>setTimeout(r,Store.mode==="file"?250:80));const o2=await this.readLock();if(o2&&o2.id!==this.id&&await this.otherAlive(o2))other=o2;}
    if(other){const choice=await this.showConflict(other);if(choice==="retry")return this.acquire();return;}
    this.owner=true;this.settled=true;this.startBeat();
  },
  listen(){
    if(this._listening)return;this._listening=true;
    addEventListener("storage",e=>{
      if(e.key===this.PROBE&&this.owner&&!Store.readOnly){const o=this.parse(e.newValue);if(o&&o.id!==this.id)this.writeLock();}
      if(e.key===this.KEY&&this.owner&&Store.mode!=="file"){const o=this.parse(e.newValue);if(o&&o.id!==this.id)this.lost();}
    });
    addEventListener("pagehide",()=>{this.release();});
  },
  startBeat(){clearInterval(this.timer);this.timer=setInterval(async()=>{
    if(!this.owner)return;
    if(Store.mode==="file"){const o=await this.readLock();if(o&&o.id!==this.id&&Date.now()-Number(o.ts||0)<this.stale){this.lost();return;}}
    this.writeLock();},this.beat);},
  lost(){if(!this.owner)return;this.owner=false;clearInterval(this.timer);Store.readOnly=true;Store.setPill("readonly");this.banner("Một cửa sổ T17 Timeline khác đã giành quyền ghi dữ liệu. Cửa sổ này chuyển sang chế độ chỉ xem.");},
  async release(){
    clearInterval(this.timer);if(!this.owner)return;this.owner=false;
    try{if(Store.mode==="file"){const o=await this.readLock();if(o&&o.id===this.id)await Store.fs().remove(Store.lockFile);}else{const o=this.parse(localStorage.getItem(this.KEY));if(o&&o.id===this.id)localStorage.removeItem(this.KEY);}}catch{}
  },
  banner(msg){let b=document.getElementById("readonlyBanner");if(!b){b=document.createElement("div");b.id="readonlyBanner";document.body.appendChild(b);}b.innerHTML=`<svg class="ic"><use href="#i-alert"/></svg><span>${U.esc(msg)}</span>`;document.body.classList.add("is-readonly");},
  showConflict(o){
    return new Promise(resolve=>{
      const ov=document.createElement("div");ov.className="instance-overlay";
      const when=o.ts?new Date(Number(o.ts)).toLocaleTimeString("vi-VN"):"";
      ov.innerHTML=`<div class="modal instance-modal"><div class="modal-head"><strong>T17 Timeline đang mở ở một cửa sổ khác</strong></div>
        <div class="instance-body"><p>Để tránh hai cửa sổ ghi đè dữ liệu của nhau, mỗi lúc chỉ một cửa sổ được lưu thay đổi.</p>
        <p class="muted">Cửa sổ kia${o.pid?` (PID ${U.esc(o.pid)})`:""} báo hoạt động lúc ${U.esc(when)}.${Store.mode==="file"?` Dữ liệu: ${U.esc(Store.displayPath(Store.file))}`:""}</p>
        <ul><li><b>Mở chế độ chỉ xem</b>: xem được dữ liệu nhưng mọi thay đổi ở cửa sổ này không được lưu.</li><li><b>Thử lại</b>: dùng sau khi đã đóng cửa sổ kia.</li><li><b>Thoát</b>: đóng cửa sổ này.</li></ul></div>
        <div class="instance-actions"><button class="btn" data-c="exit">Thoát</button><button class="btn" data-c="retry">Thử lại</button><button class="btn primary" data-c="view">Mở chế độ chỉ xem</button></div></div>`;
      document.body.appendChild(ov);
      ov.addEventListener("click",async e=>{const b=e.target.closest("button[data-c]");if(!b)return;const c=b.dataset.c;
        if(c==="exit"){if(Store.native){try{await Neutralino.app.exit();}catch{}}window.close();ov.querySelector(".instance-body").innerHTML="<p><b>Có thể đóng tab/cửa sổ này.</b></p>";return;}
        ov.remove();
        if(c==="view"){Store.readOnly=true;this.settled=true;Store.setPill("readonly");this.banner("Chế độ chỉ xem — T17 Timeline đang mở ở cửa sổ khác. Thay đổi ở cửa sổ này KHÔNG được lưu.");resolve("view");}
        else resolve("retry");});
    });
  }
};

/* v3.14 — Excel Live Sync. Only reads source bytes; no Office automation. */
/*@worker:begin*/
const HDCPAdapter={
 headers:['SourceRow','TT','STT hồ sơ','Số gói thầu','Loại gói','Số TTr','Tên CT','Thời gian HĐ','Bắt đầu LCNT','TTr chủ trương','Hạn TTr','Tên viết tắt TTr','Mã TTr SAP','Mã thư mục','Ô hyperlink nguồn','Số TTR KHT','Số QĐ KHT','Số TTR_CĐTRG','Số QĐ KQT ARIBA','ĐVTC','Số HĐ','QĐPDTK','TTKHTh','BCKHTh','QĐKHTh','TTR_CĐTRG','TM','BBĐP','BCCĐT','QĐCĐT','CVTBTT','ký HĐ'],
 columns:[null,'A','B','AU',null,'L','E','F','J','M','N','O','P','X',null,'BJ','BK','BL','BM','BN','CD','AX','AY','AZ','BA','BB','BC','BD','BE','BF','BG','BH'],
 sourceHeaders:{A:'TT',B:'STT hồ sơ',AU:'Số gói thầu',L:'Nội dung TTr chủ trương',E:'Tên CT gộp-wr',F:'Thời gian HĐ-wr',J:'Thời gian bắt đầu LCNT',M:'ngày TTr chủ trương',N:'Ngày đến hạn TTR',O:'Tên viết tắt TTR Non-SAP',P:'Mã TTR SAP',X:'VTS - File ngày (số thứ tự thư mục)',BJ:'Số TTR KHT',BK:'Số QĐ KHT',BL:'Số TTR_CĐTRG',BM:'Số QĐ KQT ARIBA',BN:'ĐVTC-wr',CD:'Số HĐ-ck'},
 codes:['QDPDTK','TTKHTH','BCKHTH','QDKHTH','TTR_CDTRG','TM','BBDP','BCCDT','QDCDT','CVTBTT','KY_HD'],
 str(v){return String(v??'').normalize('NFC').trim();}, key(v){return this.str(v).replace(/\s+/g,' ').toUpperCase();},
 date(v,is1904){if(v==null||v==='')return '';if(typeof v==='number'){if(!Number.isFinite(v)||v<0||(!is1904&&v<61)||v>2958465)throw Error('Serial ngày không hợp lệ');const p=XLSX.SSF.parse_date_code(v,{date1904:is1904});v=p?`${U.pad(p.d)}/${U.pad(p.m)}/${p.y}`:'';}const d=U.parseDate(this.str(v));if(!d)throw Error('Ngày không hợp lệ: '+v);return U.fmtDate(d);},
 soft(v,is1904){try{return {date:this.date(v,is1904)};}catch(e){let raw=typeof v==='number'?String(v):this.str(v);return {date:'',raw,msg:e.message};}},
 link(c){let s=this.str(c?.l?.Target);if(!s)return '';if(/^file:\/\/\//i.test(s)){try{s=decodeURIComponent(new URL(s).pathname).replace(/^\/([A-Za-z]:)/,'$1');}catch{return '';}}if(/[\x00-\x1f"<>|&^%!]/.test(s)&&!/^https?:\/\//i.test(s))return '';if(/^https?:\/\//i.test(s)||/^[A-Za-z]:[\\/]/.test(s)||/^\\\\[^\\]+\\[^\\]+/.test(s))return s;return '';},
 parse(wb,config){const s=wb.Sheets.HDCP,t=wb.Sheets.T17_INPUT;if(!s||!t)throw Error('Thiếu HDCP hoặc T17_INPUT');const raw=(sheet,cell)=>sheet[cell]?.v;const norm=v=>this.str(v).toLowerCase();this.headers.forEach((h,i)=>{if(norm(raw(t,XLSX.utils.encode_col(i)+'1'))!==norm(h))throw Error('Header T17_INPUT sai: '+h);});Object.entries(this.sourceHeaders).forEach(([c,h])=>{if(norm(raw(s,c+'1'))!==norm(h))throw Error('Header HDCP sai: '+c+'1');});this.codes.forEach((_,i)=>{const c=this.columns[21+i],h=this.str(raw(s,c+'1')).replace(/^ngày\s+/i,'').replace(/-(ps|wr)$/i,'').trim();if(norm(h)!==norm(this.headers[21+i]))throw Error('Header hồ sơ sai: '+c+'1');});
 const rows=[],events=[],warnings=[],seen=new Set(),groups=new Map();const hasAN=norm(raw(s,'AN1'))===norm('Số QĐPDTK gộp-wr'),hasAG=norm(raw(t,'AG1'))===norm('Số QĐPDTK');if(raw(t,'AG1')&&!hasAG)warnings.push('AG1 không phải Số QĐPDTK; chỉ đọc AN nếu header đúng');if(!hasAN)warnings.push('Thiếu header AN: số QĐPDTK không khả dụng');const is1904=!!wb.Workbook?.WBProps?.date1904;const last=XLSX.utils.decode_range(s['!ref']).e.r+1; if(last>100000)throw Error('Vùng dữ liệu quá lớn; kiểm tra used range HDCP');
 for(let r=5;r<=last;r++){const pkg=this.str(raw(s,'AU'+r)),sub=this.str(raw(s,'L'+r));if(!pkg&&!sub&&!this.str(raw(s,'E'+r)))continue;if(!pkg||!sub)throw Error('Thiếu AU hoặc L tại HDCP dòng '+r);const pk=this.key(pkg),sk=this.key(sub);if(seen.has(pk))throw Error('Trùng số gói: '+pkg);seen.add(pk);let type=/\/TV-/i.test(pkg)?'TV':/\/XL-/i.test(pkg)?'XL':'UNKNOWN';if(type==='UNKNOWN')warnings.push('Không nhận dạng TV/XL dòng '+r);if(r>504)warnings.push('HDCP dòng '+r+' vượt vùng công thức mẫu, đọc trực tiếp');const v={},iss={};
 this.headers.forEach((h,i)=>{const col=this.columns[i];if(!col)return;const cell=s[col+r],cache=t[XLSX.utils.encode_col(i)+(r-3)],isDate=i===9||i===10||i>=21,badCell=cell?.t==='e'||(cell?.f&&cell.v==null);if(badCell&&!isDate)throw Error('HDCP!'+col+r+' lỗi hoặc thiếu cache công thức; lưu Excel trước');let x=cell?.v??'';if(isDate){const q=badCell?{date:'',raw:cell?.t==='e'?String(cell.w||'#LỖI'):'(công thức chưa có giá trị)',msg:'Ô lỗi hoặc chưa tính; lưu lại Excel'}:this.soft(x,is1904);x=q.date;if(q.raw!==undefined)iss[h]={sheet:'HDCP',cell:'HDCP!'+col+r,row:r,raw:q.raw,msg:q.msg};}else{x=this.str(x);if(i===8&&typeof cell?.v==='number'&&cell.w)x=cell.w;}
 if(cache&&String(cache.v??'')!==String(cell?.v??''))warnings.push('Cache khác HDCP: '+col+r+' (ưu tiên HDCP)');v[h]=x;});v.SourceRow=r;v['Loại gói']=type;v['Ô hyperlink nguồn']='HDCP!X'+r;v['Số gói thầu']=pkg;v['Số TTr']=sub;const an=hasAN?s['AN'+r]:null;v['Số QĐPDTK']=an?.t==='e'?'':this.str(an?.v);if(an?.t==='e'||(an?.f&&an.v==null))warnings.push('AN'+r+' lỗi hoặc thiếu cache');if(hasAG&&this.str(raw(t,'AG'+(r-3)))!==v['Số QĐPDTK'])warnings.push('Cache AG khác AN dòng '+r+'; ưu tiên HDCP');const row={r,pk,sk,type,v,iss,link:this.link(s['X'+r])};rows.push(row);if(s['X'+r]?.l?.Target&&!row.link)warnings.push('Link không hỗ trợ: X'+r);if(!groups.has(sk))groups.set(sk,[]);groups.get(sk).push(row);
 for(let i=0;i<11;i++){let h=this.headers[i+21];const num={0:'Số QĐPDTK',1:'Số TTR KHT',3:'Số QĐ KHT',4:'Số TTR_CĐTRG',8:'Số QĐ KQT ARIBA',10:'Số HĐ'}[i];events.push(this.event(config,row,this.codes[i],h,v[h],this.columns[i+21],v[num]||'',false));}}
 for(const list of groups.values()){if(list.length>2)throw Error('Tờ trình có hơn 2 gói: '+list[0].v['Số TTr']);if(list.length===2&&new Set(list.map(x=>x.type)).size!==2)throw Error('Hai gói cùng loại trong tờ trình '+list[0].v['Số TTr']);for(const [h,c,code] of [['TTr chủ trương','M','TTR_CHU_TRUONG'],['Hạn TTr','N','HAN_TTR']]){const vals=[...new Set(list.map(x=>x.v[h]).filter(Boolean))];if(vals.length>1){if(c!=='N')throw Error('Mốc chung xung đột '+h+' tại '+list[0].v['Số TTr']+' ('+list.map(x=>'HDCP!'+c+x.r+'='+x.v[h]).join('; ')+')');warnings.push('Hạn TTr khác nhau tại '+list[0].v['Số TTr']+': '+list.map(x=>'HDCP!N'+x.r+' · '+x.type+' = '+(x.v[h]||'trống')).join('; ')+' — tách mốc theo gói, không sửa Excel');const shared=this.event(config,list[0],code,h,'',c,'',true);shared.issue=list.map(x=>x.iss?.[h]).find(Boolean)||null;events.push(shared);for(const x of list)events.push(this.event(config,x,code,h,x.v[h],c,'',false));continue;}const row=list.find(x=>x.v[h])||list[0];const event=this.event(config,row,code,h,vals[0]||'',c,c==='M'?row.v['Số TTr']:'',true);event.issue=vals[0]?null:(list.map(x=>x.iss?.[h]).find(Boolean)||null);event.packages=list.map(x=>({type:x.type,number:x.v['Số gói thầu'],shortName:x.v['Tên viết tắt TTr']||x.v['Tên CT']})).sort((a,b)=>(a.type==='XL'?-1:0)-(b.type==='XL'?-1:0)||a.number.localeCompare(b.number));events.push(event);}}
 if(!rows.length)throw Error('Không tìm thấy gói thầu; không cập nhật dữ liệu cũ');const issues=[];for(const row of rows)for(const [h,x] of Object.entries(row.iss))issues.push({...x,header:h,package:row.v['Số gói thầu'],submission:row.v['Số TTr']});return {rows,events,warnings:[...new Set(warnings)],groups:groups.size,issues};},
 event(config,row,docType,label,date,col,num,shared){const v=row.v,scope=shared?'submission':'package',externalKey=JSON.stringify([config.id,scope,shared?row.sk:row.pk,docType]);return {sourceId:config.id,externalKey,sourceRow:row.r,sourceCell:'HDCP!'+col+row.r,scope,docType,label,date,number:num,packageKey:shared?'':row.pk,submissionKey:row.sk,packageType:shared?'TTr':row.type,values:{...v},link:row.link,deadline:docType==='HAN_TTR',issue:shared?null:(row.iss?.[label]||null)};}
};
/*@worker:end*/
/* v3.15 generated description + independent manual overlay. */
const ExcelText={
 shortName(e){return e.values['Tên viết tắt TTr']||e.values['Tên CT']||'';},
 title(e){const label=e.label,num=String(e.number||'').replace(/^Tờ trình số\s*/i,'').replace(/\s+/g,' ').trim();const short=e.scope==='package'?e.values['Số gói thầu'].split('/')[0]:'TTr';return `${e.scope==='package'?'['+e.packageType+'] ':''}${label}${num?' · '+num:''}${e.scope==='package'?' · '+short:''}`;},
 body(e){const v=e.values,ct=this.shortName(e);if(e.scope==='submission'){const list=e.packages||[{number:v['Số gói thầu'],shortName:ct}];return `${e.label} gói thầu ${list[0].number} ${list[0].shortName||ct}${list.length>1?'\nGói cùng tờ trình: '+list.slice(1).map(p=>p.number).join('; '):''}${e.number?'\nSố văn bản: '+e.number:''}`;}
 return `[${e.packageType}] ${e.label} · ${v['Số gói thầu'].split('/')[0]} – ${ct} - gói thầu: ${v['Số gói thầu']}${e.number?'\nSố văn bản: '+e.number:''}${e.docType==='KY_HD'&&v['ĐVTC']?'\nĐVTC: '+v['ĐVTC']:''}`;},
 manual(old){if(!old)return '';const body=old.excel?.generatedContent;if(!body)return old.content||'';const all=this.combine(body,old.excel?.manualContent||'');if(old.content===all)return old.excel.manualContent||'';if(old.content?.startsWith(body+'\n\nGhi chú cá nhân:\n'))return old.content.slice((body+'\n\nGhi chú cá nhân:\n').length);return old.content===body?'':old.content||'';},
 combine(body,manual){return body+(manual?'\n\nGhi chú cá nhân:\n'+manual:'');}
};
const SyncPlanner={
 active(n){return !n.excel||n.excel.syncStatus==='dated';},
 fields:[['cf_excel_ttr','Excel · Số TTr'],['cf_excel_pkg','Excel · Gói thầu'],['cf_excel_type','Excel · Loại gói'],['cf_excel_doc','Excel · Loại hồ sơ'],['cf_excel_num','Excel · Số văn bản'],['cf_excel_ct','Excel · Công trình'],['cf_excel_vendor','Excel · ĐVTC'],['cf_excel_hd','Excel · Số HĐ'],['cf_excel_cell','Excel · Ô nguồn'],['cf_excel_status','Excel · Trạng thái'],['cf_excel_month','Excel · Bắt đầu LCNT'],['cf_excel_lane','Excel · TTr / Gói']],
 note(e,old){const {values:v}=e;const rv=old?.excel?.review,iss=e.issue||null;let st=e.date?'dated':'missing',dt=e.date,stText=e.date?'Có ngày':'Thiếu ngày';if(!e.date&&iss){if(rv?.ignored&&rv.for===iss.raw){st='ignored';stText='Đã bỏ qua trong T17 (Excel không đổi)';}else if(rv?.date&&rv.for===iss.raw&&U.parseDate(rv.date)){st='dated';dt=rv.date;stText='Ngày đã sửa trong T17 (Excel vẫn sai: '+(iss.raw||'trống')+')';}else{st='invalid';stText='Ngày sai: '+(iss.raw||'trống')+' — '+iss.msg;}}const tags=[e.packageType,e.label,e.scope==='package'?v['ĐVTC']:'',v['Bắt đầu LCNT'],st==='invalid'?'Ngày sai':''].filter(Boolean);const links=e.link?[{name:'Thư mục hồ sơ (Excel)',url:e.link}]:[];const fields={cf_excel_ttr:v['Số TTr'],cf_excel_pkg:e.scope==='package'?v['Số gói thầu']:'',cf_excel_type:e.packageType,cf_excel_doc:e.label,cf_excel_num:e.number,cf_excel_ct:v['Tên CT'],cf_excel_vendor:e.scope==='package'?v['ĐVTC']:'',cf_excel_hd:e.scope==='package'?v['Số HĐ']:'',cf_excel_cell:e.sourceCell,cf_excel_status:stText,cf_excel_month:v['Bắt đầu LCNT'],cf_excel_lane:v['Số TTr']+' · '+(e.scope==='package'?v['Số gói thầu']:'Mốc chung')};
 const manualTags=(old?.tags||[]).filter(t=>!(old?.excel?.generatedTags||[]).includes(t)),manualLinks=(old?.links||[]).filter(l=>!(old?.excel?.generatedLinks||[]).some(g=>g.url===l.url&&g.name===l.name));const short=e.scope==='package'?v['Số gói thầu'].split('/')[0]:v['Số TTr'].replace(/^Tờ trình số\s*/i,'').replace(/\/TTr-HT$/i,'');const meta={...e,generatedTags:tags,generatedLinks:links,generatedContent:ExcelText.body(e),manualContent:ExcelText.manual(old),syncStatus:st,issue:iss,review:(!e.date&&iss&&rv&&rv.for===iss.raw)?rv:null};
 const n=Data.sanitize({...old,id:old?.id||'excel:'+encodeURIComponent(e.externalKey),title:ExcelText.title(e),group:v['Số TTr'],date_tag:dt||old?.date_tag||'',content:ExcelText.combine(meta.generatedContent,meta.manualContent),tags:[...tags,...manualTags],links:[...links,...manualLinks.filter(l=>!links.some(g=>g.url===l.url&&g.name===l.name))],fields:{...old?.fields,...fields},background_color:old?.background_color||(e.deadline?'#fff1d5':e.packageType==='TV'?'#e1efff':e.packageType==='XL'?'#dff4e7':'#e8edf2'),excel:meta});return n;},
 /* Business identity is independent of source UUID, date, document number and row. */
 business(e){if(!e)return '';const k=HDCPAdapter.key(e.scope==='package'?e.packageKey:e.submissionKey),doc=String(e.docType||'');return k&&doc&&['package','submission'].includes(e.scope)?JSON.stringify([e.scope,k,doc]):'';},
 legacyIdentity(n){if(n.excel)return this.business(n.excel);const f=n.fields||{},label=f.cf_excel_doc,code=label==='TTr chủ trương'?'TTR_CHU_TRUONG':label==='Hạn TTr'?'HAN_TTR':HDCPAdapter.codes[HDCPAdapter.headers.slice(21).indexOf(label)];if(!code||!/^HDCP![A-Z]+[0-9]+$/i.test(f.cf_excel_cell||'')||!f.cf_excel_ttr)return '';return this.business({scope:f.cf_excel_pkg?'package':'submission',packageKey:f.cf_excel_pkg,submissionKey:f.cf_excel_ttr,docType:code});},
 mergeOld(primary,others){if(!others.length)return primary;const all=[primary,...others],manuals=[...new Set(all.map(n=>ExcelText.manual(n)).filter(Boolean))],tags=[...new Set(all.flatMap(n=>(n.tags||[]).filter(t=>!(n.excel?.generatedTags||[]).includes(t))))],links=[];for(const n of all)for(const l of n.links||[])if(!(n.excel?.generatedLinks||[]).some(g=>g.url===l.url&&g.name===l.name)&&!links.some(g=>g.url===l.url&&g.name===l.name))links.push(l);const fields=Object.assign({},...all.slice().reverse().map(n=>n.fields||{}));const manual=manuals.join('\n\n--- Ghi chú từ node trùng ---\n');const meta={...primary.excel,generatedTags:[],generatedLinks:[],generatedContent:'',manualContent:manual};return {...primary,tags,links,fields,content:manual,excel:meta};},
 plan(snapshot,config){const base=Data.serialize(),byBusiness=new Map(),next=new Map(Data.notes.map(n=>[n.id,n])),used=new Set(),redirect=new Map(),duplicates=[];const counts={added:0,updated:0,unchanged:0,missing:0,orphan:0,merged:0,relinked:0,invalid:0};for(const n of Data.notes){const key=this.legacyIdentity(n);if(key){if(!byBusiness.has(key))byBusiness.set(key,[]);byBusiness.get(key).push(n);}}
 for(const e of snapshot.events){const key=this.business(e),matches=(byBusiness.get(key)||[]).filter(n=>!used.has(n.id)&&((n.excel?.sourceId===config.id)||HDCPAdapter.key(n.excel?.submissionKey||n.fields?.cf_excel_ttr)===HDCPAdapter.key(e.submissionKey)));const old=matches.find(n=>n.excel?.externalKey===e.externalKey)||matches.find(n=>n.excel?.sourceId===config.id)||matches[0];if(!e.date&&!old&&!e.issue){counts.missing++;continue;}const others=matches.filter(n=>n!==old);for(const n of matches)used.add(n.id);for(const n of others){redirect.set(n.id,old.id);next.delete(n.id);duplicates.push({from:n.id,to:old.id,title:n.title});counts.merged++;}if(old&&old.excel?.sourceId!==config.id)counts.relinked++;const merged=old?this.mergeOld(old,others):null;const n=this.note(e,merged);if(!old&&next.has(n.id))throw Error('ID hồ sơ xung đột');if(!e.date)counts.missing++;if(n.excel.syncStatus==='invalid'||n.excel.syncStatus==='ignored')counts.invalid++;if(!old)counts.added++;else if(JSON.stringify(old)!==JSON.stringify(n))counts.updated++;else counts.unchanged++;next.set(n.id,n);}
 for(const n of Data.notes){if(n.excel?.sourceId!==config.id||used.has(n.id))continue;if(n.excel.syncStatus!=='orphan')counts.orphan++;else counts.unchanged++;next.set(n.id,{...n,excel:{...n.excel,syncStatus:'orphan'},fields:{...n.fields,cf_excel_status:'Không còn trong nguồn'}});}
 const resolve=id=>redirect.get(id)||id;const relations=Data.relations.map(r=>({...r,fromId:resolve(r.fromId),toId:resolve(r.toId)})).filter(r=>r.fromId!==r.toId);const rules=Data.rules.map(r=>{if(r.mode!=='pair')return r;const aId=resolve(r.aId),bId=resolve(r.bId);return {...r,aId,bId,enabled:aId===bId&&aId?false:r.enabled};});return {notes:[...next.values()],counts,snapshot,base,relations,rules,redirect,duplicates};}

};
const SyncLog={items:[],write(status,message){this.items.unshift({time:new Date().toISOString(),status,message:String(message).slice(0,1000)});this.items=this.items.slice(0,100);ExcelSourceManager.render();}};
const ExcelSnapshotReader={
 async read(manager,force,signal){const ensure=()=>{if(signal?.aborted)throw Error("Đã hủy đọc Excel");};ensure();const c=manager.config;let bytes,stamp;const delay=ms=>new Promise(r=>setTimeout(r,ms));if(c.mode==='native'){const fs=Store.fs(),p=c.path;const check=async()=>{const st=await fs.getStats(p);if(!st.isFile||st.size>50*1024*1024)throw Error('Nguồn không phải file hoặc vượt 50 MB');return `${st.size}:${st.modifiedAt}`;};const guard=async()=>{if(!c.defer)return;const i=Math.max(p.lastIndexOf('/'),p.lastIndexOf('\\')),dir=p.slice(0,i+1),base=p.slice(i+1);const ents=await fs.readDirectory(dir);if(ents.some(e=>String(e.entry).toLowerCase()===('~$'+base).toLowerCase()))throw Error('Chờ Excel: phát hiện file khóa Office');};await guard();stamp=await check();if(!force&&stamp===manager.stamp)return null;await delay(800);ensure();if(stamp!==await check())throw Error('File đang thay đổi');ensure();bytes=await fs.readBinaryFile(p);ensure();if(stamp!==await check())throw Error('File đổi trong khi đọc');await guard();}else if(c.mode==='handle'){const h=manager.handle;if(!h||await h.queryPermission({mode:'read'})!=='granted')throw Error('Cần cấp lại quyền đọc / chọn lại file');const f=await h.getFile();stamp=`${f.size}:${f.lastModified}`;if(!force&&stamp===manager.stamp)return null;if(f.size>50*1024*1024)throw Error('File vượt 50 MB');bytes=await f.arrayBuffer();const f2=await h.getFile();if(stamp!==`${f2.size}:${f2.lastModified}`)throw Error('File đổi trong khi đọc');}else{const f=manager.file;if(!f)throw Error('Chế độ thủ công: chọn lại file đã lưu');if(f.size>50*1024*1024)throw Error('File vượt 50 MB');stamp=`${f.size}:${f.lastModified}`;bytes=await f.arrayBuffer();}
 ensure();const a=new Uint8Array(bytes);if(a[0]!==80||a[1]!==75||a[2]!==3||a[3]!==4)throw Error('Không phải XLSX/XLSM hợp lệ');let hash='';if(globalThis.crypto?.subtle)hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');ensure();const snapshot=await ExcelWorker.live(bytes,c,signal);ensure();return {snapshot,stamp,hash};}
};
const SyncCommitter={async commit(plan){if(Store.readOnly||!Instance.owner||Editor.isDirty())throw Error('Chờ quyền ghi hoặc lưu note đang sửa');const old=Data.notes,defs=Data.fieldDefs,oldRelations=Data.relations,oldRules=Data.rules;const raw=Data.serialize();if(plan.base!==raw)throw Error('Database vừa thay đổi; kiểm tra lại Excel');if(Store.mode==='local')localStorage.setItem('t17timeline_excel_backup',raw);else{await Store.fs().writeFile(Store.backupDir+'/excel_pre_sync.json',raw);}
 if(Store.readOnly||!Instance.owner||Editor.isDirty()||Data.serialize()!==raw)throw Error('Dữ liệu app vừa thay đổi; thử đồng bộ lại');Data.notes=plan.notes;Data.relations=plan.relations;Data.rules=plan.rules;Data.fieldDefs=[...defs];for(const [key,label] of SyncPlanner.fields){if(!Data.fieldDefs.some(d=>d.key===key))Data.fieldDefs.push(Data.sanitizeFieldDef({key,label,type:'text'}));}try{const ok=await Data.saveNow();if(!ok)throw Error('Không lưu được dữ liệu app');}catch(e){Data.notes=old;Data.fieldDefs=defs;Data.relations=oldRelations;Data.rules=oldRules;Store.dirty=true;await Store.flush();throw e;}const editId=plan.redirect.get(Editor.id)||Editor.id,detailId=plan.redirect.get(Detail.id)||Detail.id;Timeline.selectedId=plan.redirect.get(Timeline.selectedId)||Timeline.selectedId;App.refresh();if(editId)Editor.open(editId,true);else Editor.new();if(detailId)Detail.open(detailId);}};
const ExcelSourceManager={config:null,handle:null,file:null,stamp:null,busy:false,pending:null,last:null,lastGood:null,timer:null,status:'Chưa liên kết',
 get key(){return 't17timeline_excel_source_v1';},save(){if(!Store.readOnly&&Instance.owner)localStorage.setItem(this.key,JSON.stringify(this.config));},
 db(){return new Promise((resolve,reject)=>{const q=indexedDB.open('T17ExcelHandles',1);q.onupgradeneeded=()=>q.result.createObjectStore('handles');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});},async handleStore(id,h){const db=await this.db();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('handles',h?'readwrite':'readonly'),s=tx.objectStore('handles'),q=h?s.put(h,id):s.get(id);tx.oncomplete=()=>resolve(q.result);tx.onerror=()=>reject(tx.error);});}finally{db.close();}},
 async init(){try{this.config=JSON.parse(localStorage.getItem(this.key)||'null');if(this.config){const cache=JSON.parse(localStorage.getItem(this.key+'_snapshot')||'null');if(cache?.id===this.config.id)this.last=this.lastGood=cache.snapshot;this.status='Cache lần trước / chưa kiểm tra phiên này';}if(this.config?.mode==='handle')this.handle=await this.handleStore(this.config.id);}catch{}this.build();this.render();this.schedule();if(this.config?.startup&&this.config.mode!=='manual')this.sync(false);},
 build(){const b=document.createElement('button');b.id='excelLiveBtn';b.className='btn';b.textContent='Excel Live';b.onclick=()=>{this.render();U.$('#excelLiveOverlay').classList.add('open');};U.$('#dataMenu').append(b);const top=document.createElement('button');top.className='btn';top.id='excelLiveTop';top.textContent='Excel Live';top.onclick=b.onclick;U.$('.topbar').append(top);const ov=document.createElement('div');ov.id='excelLiveOverlay';ov.className='modal-overlay';ov.innerHTML=`<div class="modal" style="width:min(1150px,96vw);height:min(790px,91vh)"><div class="modal-head"><strong>Excel Live · T17_INPUT + T17_EVENTS</strong><span class="spacer"></span><button class="btn" id="xlClose">Đóng</button></div><div class="manager-tools"><button class="btn primary" id="xlPick">Liên kết / chọn lại Excel</button><button class="btn" id="xlManual">Chọn file thủ công</button><button class="btn" id="xlSync">Kiểm tra ngay</button><button class="btn" id="xlApply">Xác nhận cập nhật</button><button class="btn" id="xlCancel">Hủy preview</button><button class="btn" id="xlUnlink">Ngắt liên kết</button><button class="btn danger" id="xlResetExcel">Xóa dữ liệu Excel</button><button class="btn danger" id="xlResetAll">Xóa toàn bộ database</button><input type="file" id="xlFile" accept=".xlsx,.xlsm" hidden></div><div class="manager-tools"><label><input id="xlStartup" type="checkbox"> Khi khởi động</label><label><input id="xlAuto" type="checkbox"> Định kỳ</label><select id="xlInterval">${[0.5,1,5,10,15,30,60].map(x=>`<option value="${x}">${x===.5?'30 giây':x+' phút'}</option>`).join('')}</select><label><input id="xlDefer" type="checkbox"> Hoãn nếu Office có lock (native)</label><label><input id="xlDeadline" type="checkbox"> Hiện hạn TTr</label><label><input id="xlEventDeadlines" type="checkbox"> Hiện hạn PLHĐ / bảo lãnh</label></div><div id="xlStatus" style="padding:10px 14px;white-space:pre-wrap"></div><div style="overflow:auto;flex:1;padding:0 14px"><div id="xlPreview"></div><h3>Cần soát: ngày sai / thiếu <span id="xlReviewN"></span></h3><div id="xlReview"></div><h3>Bảng kiểm hồ sơ</h3><div id="xlMatrix" style="overflow:auto"></div><h3>T17_EVENTS · hồ sơ phát sinh</h3><div id="xlEventsMatrix" style="overflow:auto"></div><h3>Nhật ký phiên</h3><pre id="xlLog" style="white-space:pre-wrap;font-size:11px"></pre></div><div class="modal-foot muted">Chỉ đọc bản Excel đã lưu. HTML không nhận biết được mọi khóa Office. Không mở Excel hoặc Word.</div></div>`;document.body.append(ov);U.$('#xlClose').onclick=()=>ov.classList.remove('open');U.$('#xlPick').onclick=()=>this.pick();U.$('#xlManual').onclick=()=>U.$('#xlFile').click();U.$('#xlFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)this.select({mode:'manual',name:f.name},f);};U.$('#xlSync').onclick=()=>this.checkNow();U.$('#xlUnlink').onclick=()=>this.forget('unlink');U.$('#xlResetExcel').onclick=()=>this.forget('excel');U.$('#xlResetAll').onclick=()=>this.forget('all');U.$('#xlApply').onclick=()=>this.apply();U.$('#xlCancel').onclick=()=>this.cancelPreview();for(const [id,k] of [['xlStartup','startup'],['xlAuto','auto'],['xlInterval','interval'],['xlDefer','defer'],['xlDeadline','deadline'],['xlEventDeadlines','eventDeadlines']])U.$('#'+id).onchange=e=>{if(!this.config||Store.readOnly)return;if(this.busy||!Instance.owner)return;this.config[k]=k==='interval'?Number(e.target.value):e.target.checked;this.save();this.schedule();App.refresh();};},
 async pick(){if(Store.readOnly)return;try{if(Store.native){const p=(await Neutralino.os.showOpenDialog('Chọn Excel nguồn (.xlsx / .xlsm — chỉ đọc, không chạy macro)',{filters:[{name:'Excel',extensions:['xlsx','xlsm']}]}))[0];if(p)await this.select({mode:'native',path:p,name:p.split(/[\\/]/).pop()});}else if(window.showOpenFilePicker){const [h]=await window.showOpenFilePicker({multiple:false,types:[{description:'Excel',accept:{'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':['.xlsx'],'application/vnd.ms-excel.sheet.macroEnabled.12':['.xlsm']}}]});if(h)await this.select({mode:'handle',name:h.name},null,h);}else U.$('#xlFile').click();}catch(e){if(e.name!=='AbortError'){SyncLog.write('Lỗi chọn file',e.message||e);U.$('#xlFile').click();}}},
 async select(c,f,h){if(Store.readOnly||!Instance.owner||this.busy)return;const previous=this.config;let same=previous&&previous.name===c.name;if(same&&previous.path&&c.path&&previous.path!==c.path)same=false;if(previous){if(same){if(!confirm('Liên kết lại cùng nguồn? (Chọn đúng workbook cũ)'))return;}else if(confirm('Thay file Excel của nguồn hiện tại bằng file vừa chọn?\nOK: giữ ID nguồn, note và quan hệ nếu số gói / TTr không đổi. Chỉ dùng khi đây là bản nâng cấp của cùng dữ liệu.\nCancel: chọn phương án khác.'))same=true;else if(!confirm('Tạo ID nguồn mới? Note không trùng vẫn được giữ. Hồ sơ trùng số gói/loại/tờ trình sẽ được đề xuất gộp trong preview.'))return;}this.config={id:same?previous.id:U.uuid(),startup:true,auto:true,interval:5,defer:true,deadline:false,...(same?previous:{}),...c};if(c.mode==='manual'){this.config.startup=false;this.config.auto=false;}this.file=f||null;this.handle=h||null;this.stamp=null;this.pending=null;this.last=null;this.lastGood=null;localStorage.removeItem(this.key+'_snapshot');if(h)try{await this.handleStore(this.config.id,h);}catch{SyncLog.write('Cảnh báo','Không lưu được handle, có thể cần chọn lại sau restart');}this.save();this.schedule();await this.sync(true,true);},
 saveCache(){this.lastGood=this.last;try{if(Instance.owner&&!Store.readOnly&&this.last)localStorage.setItem(this.key+'_snapshot',JSON.stringify({id:this.config.id,snapshot:this.last}));}catch(e){console.warn('Không lưu được snapshot',e);}},
 async checkNow(){if(!this.config||this.busy||Store.readOnly||!Instance.owner)return;if(this.config.mode==='manual'){U.$('#xlFile').click();return;}if(this.pending){this.pending=null;this.last=this.lastGood;}if(this.config.mode==='handle'&&this.handle){try{if(await this.handle.queryPermission({mode:'read'})!=='granted'&&await this.handle.requestPermission({mode:'read'})!=='granted')throw Error('Chưa được cấp quyền đọc');}catch(e){this.status='Cần chọn lại Excel / '+String(e.message||e);this.render();return;}}await this.sync(true,true);},
 cancelPreview(){if(this.busy||!this.pending||Store.readOnly||!Instance.owner)return;this.pending=null;this.last=this.lastGood;this.stamp=null;this.config.auto=false;this.config.startup=false;this.save();this.schedule();this.status='Đã hủy preview; tạm tắt đồng bộ định kỳ và khi khởi động. Dữ liệu đã lưu không đổi.';this.render();},
 async clearHandles(all,id){if(typeof indexedDB==='undefined')return;const db=await this.db();try{await new Promise((resolve,reject)=>{const tx=db.transaction('handles','readwrite'),st=tx.objectStore('handles');if(all)st.clear();else if(id)st.delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Hủy xóa handle'));});}finally{db.close();}},
 async forget(mode){if(this.busy||Store.readOnly||!Instance.owner)return;if(Editor.isDirty()){U.toast('Lưu hoặc bỏ chỉnh sửa note trước khi xóa dữ liệu');return;}const all=mode==='all',unlink=mode==='unlink';const count=all?Data.notes.length:Data.notes.filter(n=>n.excel).length;if(unlink&&!this.config)return;const msg=unlink?'Ngắt liên kết và xóa cache Excel? Note, quan hệ và quy tắc vẫn giữ nguyên.':all?`XÓA TOÀN BỘ DATABASE đang hoạt động: ${count} note, ${Data.entities?.length||0} đối tượng (cùng loại, quan hệ, danh mục loại hồ sơ, tường thuật), toàn bộ quan hệ, rule, tag style và custom field. Không xóa workbook Excel. Tạo bản sao lưu JSON trước khi xóa. Tiếp tục?`:`Xóa ${count} note thuộc tất cả nguồn Excel, quan hệ và rule cặp gắn với các note đó? Giữ note thủ công và rule tổng quát. Không xóa workbook Excel. Tạo bản sao lưu JSON trước khi xóa.`;if(!confirm(msg))return;if(all&&prompt('Nhập XOA để xác nhận xóa toàn bộ database:')!=='XOA')return;
 this.busy=true;clearInterval(this.timer);this.render();const raw=Data.serialize(),oldConfig=this.config;let changed=false,committed=false;try{if(!unlink){if(Store.mode==='file'){await Store.fs().writeFile(Store.backupDir+'/before_reset_'+Store.stamp()+'.json',raw);}else{U.downloadBlob(new Blob([raw],{type:'application/json'}),'t17-before-reset-'+Date.now()+'.json');}if(Store.readOnly||!Instance.owner||Editor.isDirty()||Data.serialize()!==raw)throw Error('Dữ liệu vừa thay đổi; thử lại');const keep=all?[]:Data.notes.filter(n=>!n.excel),ids=new Set(keep.map(n=>n.id));changed=true;Data.notes=keep;Data.relations=all?[]:Data.relations.filter(r=>ids.has(r.fromId)&&ids.has(r.toId));Data.rules=all?[]:Data.rules.filter(r=>r.mode!=='pair'||(ids.has(r.aId)&&ids.has(r.bId)));if(all){Data.tagStyles={};Data.relationTypes=Data.defaultRelationTypes();Data.ruleSettings={holidays:[]};Data.fieldDefs=[];if(typeof Entity!=='undefined')Entity.setState(null);}else{Data.fieldDefs=Data.fieldDefs.filter(d=>!d.key.startsWith('cf_excel_')||keep.some(n=>n.fields?.[d.key]));}if(!await Data.saveNow())throw Error('Không lưu được database trống');committed=true;localStorage.removeItem(Data.OLD_KEY);localStorage.removeItem('t17timeline_excel_backup');}
 this.config=null;this.handle=null;this.file=null;this.stamp=null;this.pending=null;this.last=null;this.lastGood=null;SyncLog.items=[];localStorage.removeItem(this.key);localStorage.removeItem(this.key+'_snapshot');if(Store.mode==='file'&&Store.prefFile){clearTimeout(Store._prefT);await Store.fs().writeFile(Store.prefFile,JSON.stringify(Store.prefs));}try{await this.clearHandles(!unlink,oldConfig?.id);}catch(e){SyncLog.write('Cảnh báo','Không xóa được handle IndexedDB: '+String(e.message||e));}if(!unlink){Editor.new();Detail.close();Timeline.selectedId=null;Timeline.selectedTags.clear();if(all&&typeof Views!=='undefined'){Views.rootIds='';Views.root='';Views.asOf='';Views.narr='';Views.sheet='';Views.filterType='';Views.q='';}U.$('#timelineSearch').value='';App.refresh();Timeline.fitAll();}this.status=unlink?'Đã ngắt liên kết; giữ nguyên database':all?'Đã làm trống database. Nạp kho khác: Dữ liệu → Import JSON / Workspace, hoặc chọn Excel.':'Đã xóa dữ liệu Excel. Chọn Excel để bắt đầu lại.';SyncLog.write('OK',this.status);
 }catch(e){if(changed&&!committed){const d=JSON.parse(raw);for(const k of ['notes','relations','rules','tagStyles','relationTypes','ruleSettings','fieldDefs'])Data[k]=d[k];if(typeof Entity!=='undefined')Entity.setState(d);await Data.saveNow();}if(committed){Editor.new();Detail.close();Timeline.selectedId=null;App.refresh();}this.status='Lỗi reset: '+String(e.message||e);SyncLog.write('Lỗi',this.status);}finally{this.busy=false;this.schedule();this.render();}},
 schedule(){clearInterval(this.timer);if(this.config?.auto&&this.config.mode!=='manual')this.timer=setInterval(()=>this.sync(false),Math.max(.5,Number(this.config.interval)||5)*60000);},
 async sync(force=false,preview=false){if(!this.config||this.busy||this.pending||Store.readOnly||!Instance.owner)return;if(Editor.isDirty()){this.status='Chờ lưu note đang sửa';this.render();return;}this.busy=true;this.status='Đang đọc Excel…';this.render();try{const res=await ExcelSnapshotReader.read(this,force);if(!res){this.status='Không đổi';return;}this.last=res.snapshot;const plan=SyncPlanner.plan(res.snapshot,this.config);plan.stamp=res.stamp;plan.hash=res.hash;const first=!Data.notes.some(n=>n.excel?.sourceId===this.config.id);if(preview||first||plan.counts.merged||plan.counts.relinked||plan.counts.orphan||plan.notes.some(n=>n.excel?.sourceId===this.config.id&&n.excel.syncStatus==='missing'&&Data.notes.find(o=>o.id===n.id)?.excel?.syncStatus==='dated')){this.pending=plan;this.status='Chờ xác nhận preview'+(this.config.mode==='manual'?' · File thủ công: chọn lại sau khi Excel thay đổi':'');U.$('#excelLiveOverlay').classList.add('open');}else{if(plan.counts.added||plan.counts.updated||plan.counts.merged||plan.counts.relinked)await SyncCommitter.commit(plan);this.stamp=res.stamp;this.config.lastSuccess=new Date().toISOString();this.save();this.saveCache();this.status='Đã đồng bộ';SyncLog.write(this.status,JSON.stringify(plan.counts));}}catch(e){this.last=this.lastGood;this.status='Không cập nhật — giữ dữ liệu đã lưu / '+String(e.message||e);SyncLog.write('Lỗi / hoãn',this.status);}finally{this.busy=false;this.render();}},
 async apply(){if(!this.pending||this.busy||Store.readOnly)return;this.busy=true;try{const p=this.pending;if(this.config.mode!=='manual'){const check=await ExcelSnapshotReader.read(this,true);if(check.stamp!==p.stamp||(p.hash&&check.hash!==p.hash)){this.pending=SyncPlanner.plan(check.snapshot,this.config);this.pending.stamp=check.stamp;this.pending.hash=check.hash;this.last=check.snapshot;throw Error('Excel vừa thay đổi; kiểm tra preview mới rồi xác nhận lại');}}const fresh=SyncPlanner.plan(p.snapshot,this.config);if(fresh.base!==p.base){this.pending={...fresh,stamp:p.stamp,hash:p.hash};throw Error('Database vừa thay đổi; xác nhận lại preview mới');}await SyncCommitter.commit(fresh);this.stamp=p.stamp;this.config.lastSuccess=new Date().toISOString();this.save();this.saveCache();this.pending=null;this.status='Đã đồng bộ';SyncLog.write(this.status,JSON.stringify(fresh.counts));Timeline.fitAll();}catch(e){this.status=String(e.message||e);SyncLog.write('Lỗi commit',this.status);}finally{this.busy=false;this.render();}},
 render(){if(!U.$('#xlStatus'))return;const c=this.config,p=this.pending,s=this.last;U.$('#xlStatus').textContent=(c?`${c.name} · ${c.mode}\n${this.status}\nLần thành công: ${c.lastSuccess||'Chưa có'}`:this.status)+(s?`\n${s.groups} tờ trình · ${s.rows.length} gói · ${s.events.filter(e=>e.date&&!e.deadline).length} mốc văn bản · ${s.events.filter(e=>e.date&&e.deadline).length} hạn`:'');U.$('#excelLiveTop').title=this.status;for(const [id,k] of [['xlStartup','startup'],['xlAuto','auto'],['xlDefer','defer'],['xlDeadline','deadline'],['xlEventDeadlines','eventDeadlines']])U.$('#'+id).checked=!!c?.[k];U.$('#xlInterval').value=String(c?.interval||5);for(const id of ['xlPick','xlManual','xlSync','xlApply','xlCancel','xlUnlink','xlResetExcel','xlResetAll'])U.$('#'+id).disabled=Store.readOnly||!Instance.owner||this.busy||(id==='xlApply'||id==='xlCancel'?!p:['xlSync','xlUnlink'].includes(id)?!c:id==='xlResetExcel'?!c&&!Data.notes.some(n=>n.excel):false);for(const id of ['xlStartup','xlAuto','xlInterval','xlDefer','xlDeadline','xlEventDeadlines'])U.$('#'+id).disabled=Store.readOnly||!Instance.owner||this.busy||!c||(['xlStartup','xlAuto','xlInterval'].includes(id)&&c.mode==='manual')||(id==='xlDefer'&&c.mode!=='native');U.$('#xlSync').title=c?.mode==='manual'?'Chọn lại file đã lưu; file thủ công không tự đọc bản mới':'Đọc lại Excel và hiển thị preview';U.$('#xlPreview').textContent=p?`Preview: thêm ${p.counts.added}, sửa ${p.counts.updated}, không đổi ${p.counts.unchanged}, thiếu ngày ${p.counts.missing}, ngày sai cần soát ${p.counts.invalid||0}, orphan ${p.counts.orphan} · Gộp ${p.counts.merged} node trùng · Nhận lại ${p.counts.relinked} node từ nguồn cũ. ${p.counts.merged||p.counts.relinked?'Xác nhận để gộp/nhận lại theo số gói (đầy đủ), loại hồ sơ và tờ trình; giữ ghi chú, chuyển quan hệ/rule cặp, backup trước khi lưu.':''}`:'';if(p?.duplicates?.length)U.$('#xlPreview').textContent+='\n'+p.duplicates.slice(0,30).map(x=>'Gộp: '+x.title).join('\n')+(p.duplicates.length>30?'\n…':'');U.$('#xlPreview').style.whiteSpace='pre-wrap';if(s){const d=['TTr chủ trương','Hạn TTr',...HDCPAdapter.headers.slice(21)];U.$('#xlMatrix').innerHTML=`<table style="table-layout:auto;min-width:650px"><thead><tr><th>Gói thầu</th>${d.map(h=>`<th>${U.esc(h)}</th>`).join('')}</tr></thead><tbody>${s.rows.map(r=>`<tr><td>${U.esc(r.v['Số gói thầu'])}</td>${d.map(h=>`<td title="${U.esc(h==='ký HĐ'?r.v['Số HĐ']:'')}">${U.esc(r.v[h]||'—')}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="muted">Có ngày ≠ đã ký. Ô trống = chưa có ngày.</p><details ${s.warnings.length?'open':''}><summary>Cảnh báo (${s.warnings.length})</summary>${s.warnings.map(w=>`<div>${U.esc(w)}</div>`).join('')}</details>`;}else U.$('#xlMatrix').textContent='Chưa có snapshot trong phiên này.';U.$('#xlLog').textContent=SyncLog.items.map(x=>`${x.time} ${x.status}: ${x.message}`).join('\n');}
};
/* Preserve metadata on load / JSON import and manual edits. */
const oldSanitize=Data.sanitize.bind(Data);Data.schemaVersion=10;Data.sanitize=function(n){const a=oldSanitize(n);if(n?.excel&&typeof n.excel==='object'&&typeof n.excel.externalKey==='string'){a.excel=JSON.parse(JSON.stringify(n.excel));a.title=String(n.title||'').slice(0,500);if(a.excel.generatedContent!==undefined){a.excel.manualContent=ExcelText.manual(n);a.content=ExcelText.combine(a.excel.generatedContent,a.excel.manualContent);}}return a;};
const oldUpsert=Data.upsert.bind(Data);Data.upsert=function(n){const old=this.notes.find(x=>x.id===n.id);if(old?.excel){const meta={...old.excel};if(meta.generatedContent!==undefined){meta.manualContent=n.content===old.content?ExcelText.manual(old):String(n.content||'');n={...n,content:ExcelText.combine(meta.generatedContent,meta.manualContent)};}n={...n,excel:meta,title:old.title,group:old.group,date_tag:old.date_tag,fields:{...n.fields,...Object.fromEntries(Object.entries(old.fields||{}).filter(([k])=>k.startsWith('cf_excel_')))},tags:[...new Set([...(old.excel.generatedTags||[]),...(n.tags||[])])],links:[...(old.excel.generatedLinks||[]),...(n.links||[]).filter(l=>!(old.excel.generatedLinks||[]).some(g=>g.url===l.url&&g.name===l.name))]};}if(old?.normalExcel&&!old.excel)n={...n,normalExcel:true};return oldUpsert(n);};
const oldOpen=Editor.open.bind(Editor),oldNew=Editor.new.bind(Editor);function lockExcelEditor(n){for(const id of ['fTitle','fGroup','fDate','fDateEnd'])Editor.els[id].readOnly=!!n?.excel;Editor.els.fTimeKind.disabled=!!n?.excel||!Editor.els.fDate.value.trim();U.$('#fTimeLayer').disabled=!!n?.excel;Editor.els.btnDelete.disabled=!!n?.excel;for(const el of document.querySelectorAll('#customFields [data-cf]'))if(el.dataset.cf.startsWith('cf_excel_')){el.readOnly=!!n?.excel;if(el.tagName==='SELECT')el.disabled=!!n?.excel;}}
Editor.open=function(...args){const ok=oldOpen(...args);if(ok){const n=Data.notes.find(n=>n.id===this.id);lockExcelEditor(n);const info=U.$('#xlGeneratedContent');info.hidden=!n?.excel?.generatedContent;info.textContent=n?.excel?.generatedContent||'';if(n?.excel?.generatedContent!==undefined){this.els.fContent.value=ExcelText.manual(n);this.snapshot=this.serialize();this.onChange();}}return ok;};Editor.new=function(){const r=oldNew();lockExcelEditor(null);const info=U.$('#xlGeneratedContent');if(info)info.hidden=true;return r;};
const oldRemove=Data.remove.bind(Data);Data.remove=function(id){if(this.notes.find(n=>n.id===id)?.excel){U.toast('Hồ sơ Excel được quản lý từ nguồn');return;}return oldRemove(id);};
const oldDated=Timeline.dated.bind(Timeline);Timeline.dated=function(){return oldDated().filter(x=>SyncPlanner.active(x.n)&&(!x.n.excel?.deadline||ExcelSourceManager.config?.deadline));};
const oldEvaluateRule=RuleEngine.evaluateRule.bind(RuleEngine);RuleEngine.evaluateRule=function(rule,notes,hol){const filtered=new Map([...notes].filter(([id,n])=>SyncPlanner.active(n)));if(rule.mode==='pair')return oldEvaluateRule(rule,filtered,hol);return oldEvaluateRule(rule,filtered,hol);};
const oldMatches=RuleEngine.matches.bind(RuleEngine);RuleEngine.matches=function(n,s){return SyncPlanner.active(n)&&oldMatches(n,s);};
const oldSearchText=Data.searchText.bind(Data);Data.searchText=function(n){return oldSearchText(n)+(n.excel?' '+JSON.stringify(n.excel.values).toLowerCase():'');};

const oldDetailOpen=Detail.open.bind(Detail);Detail.open=function(id){oldDetailOpen(id);const n=Data.notes.find(x=>x.id===id),m=n?.excel;if(!m)return;const box=document.createElement('details');const title=document.createElement('summary');title.textContent='Dữ liệu nguồn Excel · '+m.sourceCell;box.append(title);const pre=document.createElement('pre');pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font:12px system-ui';pre.textContent='Trạng thái: '+m.syncStatus+'\nNgày nguồn: '+(m.date||'Chưa có')+'\n'+(m.scope==='submission'?'Mốc chung; thông tin chi tiết dưới đây lấy từ dòng đại diện.\n':'')+Object.entries(m.values||{}).map(([k,v])=>k+': '+v).join('\n');box.append(pre);U.$('#drawerBody').append(box);};

/* Rule scope only applies when explicitly selected; existing rules retain prior semantics. */
function excelScopeMatch(rule,a,b){const scope=rule.excelScope||'any';if(scope==='any')return true;const A=a?.excel,B=b?.excel;if(!A||!B||A.sourceId!==B.sourceId)return false;if(scope==='package')return !!A.packageKey&&A.packageKey===B.packageKey;if(scope==='submission')return A.submissionKey===B.submissionKey;if(scope==='tv-xl')return A.submissionKey===B.submissionKey&&A.packageType==='TV'&&B.packageType==='XL';return false;}
const oldSanitizeRule=Data.sanitizeRule.bind(Data);Data.sanitizeRule=function(r){const x=oldSanitizeRule(r);if(x)x.excelScope=['package','submission','tv-xl'].includes(r?.excelScope)?r.excelScope:'any';return x;};
const oldRuleDescribe=RuleEngine.describe.bind(RuleEngine);RuleEngine.describe=function(r){return oldRuleDescribe(r)+({package:' · Cùng gói',submission:' · Cùng tờ trình','tv-xl':' · TV → XL cùng tờ trình'}[r.excelScope]||'');};

/* v3.15 — folder link and view preferences */
const ExcelFolder={
 path(v){const p=U.cleanWindowsPath(v);if(!/^(?:[A-Za-z]:[\\/]|\\\\[^\\]+\\[^\\]+)/.test(p)||/[\x00-\x1f"<>|&^%!]/.test(p)||U.looksLikeFile(p))return '';return p;},
 async open(v){const p=this.path(v);if(!p)return;if(U.isNative()){try{const st=await Neutralino.filesystem.getStats(p);if(!st.isDirectory)throw Error('Đường dẫn không phải thư mục');await Neutralino.os.open(p);return;}catch(e){U.toast('Không mở được thư mục; kiểm tra ổ đĩa / VPN');prompt('Sao chép đường dẫn thư mục:',p);return;}}U.toast('Đang yêu cầu mở thư mục qua T17Folder. Nếu chưa cài, nhấn chuột phải vào biểu tượng để sao chép đường dẫn.');window.location.href=U.explorerHref(p);}
};
const CardSettings={
 normalize(c){c=c||{};const val=(k,d,a,b)=>U.clamp(Math.round(Number(c[k])||d),a,b);const minW=val('minW',180,80,1000),minH=val('minH',56,32,500);return {mode:c.mode==='custom'?'custom':'default',minW,minH,maxW:Math.max(minW,val('maxW',480,80,1000)),maxH:Math.max(minH,val('maxH',180,32,500))};},
 init(t){let raw;try{raw=Store.mode==='file'?Store.prefGet('cardBoundsV315'):JSON.parse(localStorage.getItem('t17_cardBounds_v315')||'null');}catch{}t.cardConfig=this.normalize(raw);const mode=U.$('#xlCardMode'),bounds=U.$('#xlCardBounds'),keys=['minW','minH','maxW','maxH'],els=keys.map(k=>U.$('#xl'+k[0].toUpperCase()+k.slice(1)));const adaptive=U.$('#xlAdaptiveZoom');const draw=()=>{adaptive.checked=t.cardConfig.adaptive;mode.value=t.cardConfig.mode;bounds.hidden=mode.value!=='custom';keys.forEach((k,i)=>els[i].value=t.cardConfig[k]);};const save=()=>{if(!Store.readOnly){try{if(Store.mode==='file')Store.prefSet('cardBoundsV315',t.cardConfig);else localStorage.setItem('t17_cardBounds_v315',JSON.stringify(t.cardConfig));}catch{}}t.laneGap=t.minLaneGap();t.rebuild();};draw();adaptive.onchange=()=>{t.cardConfig={...t.cardConfig,adaptive:adaptive.checked};save();};mode.onchange=()=>{t.cardConfig={...t.cardConfig,mode:mode.value};draw();save();};U.$('#xlCardApply').onclick=()=>{const values=els.map(e=>Number(e.value));if(els.some(e=>!e.checkValidity()||e.value==='')||values[0]>values[2]||values[1]>values[3]){U.toast('Min phải ≤ Max, nhập số pixel trong giới hạn');return;}t.cardConfig=this.normalize({...Object.fromEntries(keys.map((k,i)=>[k,values[i]])),mode:mode.value,adaptive:t.cardConfig.adaptive});draw();save();};}
};
 
/* v3.15 — optional long-form events; read saved workbook only. */
/*@worker:begin*/
const EventsAdapter={
 headers:['EventID','Số gói thầu','DocType','InstanceID','EventKind','Số văn bản','Ngày','Nội dung','Giá trị','Đơn vị','Status','SourceRow','SourceCells','Ghi chú','Tên viết tắt TTr','Số HĐ','DataOrigin','Import','Số CV tham chiếu','Loại giá trị'],
 labels:{PLHD_GH:'PLHĐ gia hạn',PLHD_PS:'PLHĐ phát sinh',PLHD_PV:'PLHĐ phạm vi',PLHD_KT:'PLHĐ kỹ thuật',PLHD_GT:'PLHĐ giá trị',PLHD_TT:'PLHĐ thanh toán',PLHD_TONGHOP:'PLHĐ tổng hợp',BL_THHD:'Bảo lãnh THHĐ',PLHD_ND:'PLHĐ nội dung',BB_LV:'Biên bản làm việc',CV_AB:'Công văn A→B',CV_BA:'Công văn B→A'},
 kinds:{SIGNED:'Ký',DEADLINE:'Hạn',SUBMITTED:'Nộp',EXPIRY:'Hết hạn'},
 parse(wb,config,snapshot){const ws=wb.Sheets.T17_EVENTS,stats={present:!!ws,rows:0,enabled:0,skipped:0,demo:0,review:0,entries:[]};snapshot.eventStats=stats;snapshot.issues=snapshot.issues||[];if(!ws)return snapshot;
 const norm=x=>HDCPAdapter.key(x),str=x=>HDCPAdapter.str(x),cols=new Map(),range=XLSX.utils.decode_range(ws['!ref']||'A1:A1');if(range.e.r>100000||range.e.c>255)throw Error('T17_EVENTS: vùng dữ liệu quá lớn');
 for(let c=0;c<=range.e.c;c++){const k=norm(ws[XLSX.utils.encode_cell({r:0,c})]?.v);if(!k)continue;if(cols.has(k))throw Error('T17_EVENTS: trùng header '+k);cols.set(k,c);}
 for(const key of this.headers)if(!cols.has(norm(key)))throw Error('T17_EVENTS thiếu header '+key);
 const packages=new Map(snapshot.rows.map(r=>[r.pk,r])),seen=new Set();
 for(let i=1;i<=range.e.r;i++){const row=i+1,cell=k=>ws[XLSX.utils.encode_cell({r:i,c:cols.get(norm(k))})],v=k=>cell(k)?.v??'',s=k=>str(v(k)),origin=norm(v('DataOrigin')),status=norm(v('Status')),flag=norm(v('Import')),pkg=norm(v('Số gói thầu')),doc=norm(v('DocType')),kind=norm(v('EventKind'));let instance=s('InstanceID');if(typeof v('InstanceID')==='number'&&Number.isInteger(v('InstanceID'))&&v('InstanceID')>=0)instance=String(v('InstanceID')).padStart(2,'0');
 if(!pkg&&!doc&&!instance&&!s('Ngày')&&!s('Số văn bản')&&!s('Nội dung')&&!s('EventID')&&!flag)continue;
 stats.rows++;const entry={row,pkg:s('Số gói thầu'),doc,instance,kind,date:(()=>{try{return HDCPAdapter.date(v('Ngày'),!!wb.Workbook?.WBProps?.date1904);}catch{return s('Ngày');}})(),status,flag,result:''};if(stats.entries.length<1000)stats.entries.push(entry);
 if(cell('Import')?.t==='e'||(cell('Import')?.f&&cell('Import').v==null))throw Error('T17_EVENTS!'+XLSX.utils.encode_cell({r:i,c:cols.get(norm('Import'))})+': Import lỗi hoặc chưa có cache; lưu lại Excel');
 if(origin==='DEMO'){stats.demo++;stats.skipped++;entry.result='DEMO – bỏ qua';if(flag==='YES')snapshot.warnings.push('T17_EVENTS dòng '+row+': DEMO không được nhập');continue;}
 if(flag!=='YES'){stats.skipped++;if(status==='REVIEW')stats.review++;entry.result='Chưa bật Import';if(status==='CONFIRMED'&&origin==='SOURCE'&&entry.date&&cell('Import')?.f&&flag==='NO'&&Number(entry.date.slice(-4))>=2000&&Number(entry.date.slice(-4))<=2099)snapshot.warnings.push('T17_EVENTS dòng '+row+': CONFIRMED nhưng Import = NO; kiểm tra công thức và Ctrl+S');if(flag&&flag!=='NO')snapshot.warnings.push('T17_EVENTS dòng '+row+': Import phải YES/NO');continue;}
 const fail=m=>{throw Error('T17_EVENTS dòng '+row+': '+m);};
 if(origin!=='SOURCE'||status!=='CONFIRMED')fail('Import YES yêu cầu SOURCE + CONFIRMED');
 for(const k of this.headers){const c=cell(k);if(c?.t==='e'||(c?.f&&c.v==null))fail(k+' lỗi / thiếu cached value');}
 if(!packages.has(pkg))fail('Không tìm thấy số gói trong HDCP: '+s('Số gói thầu'));
 if(!/^[A-Z][A-Z0-9_]{0,63}$/.test(doc)||!instance||instance.length>80||instance.includes('|')||!/^([A-Z][A-Z0-9_]{0,39})$/.test(kind))fail('DocType, InstanceID hoặc EventKind không hợp lệ');
 const canonical=['SOURCE',s('Số gói thầu'),doc,instance,kind].join('|');if(norm(s('EventID'))!==norm(canonical))fail('EventID không khớp: cần '+canonical);
 const identity=JSON.stringify([pkg,doc,norm(instance),kind]);if(seen.has(identity))fail('Trùng khóa sự kiện '+canonical);seen.add(identity);
 let date='',issue=null;const dcell='T17_EVENTS!'+XLSX.utils.encode_cell({r:i,c:cols.get(norm('Ngày'))}),sd=HDCPAdapter.soft(v('Ngày'),!!wb.Workbook?.WBProps?.date1904);if(sd.raw!==undefined)issue={sheet:'T17_EVENTS',cell:dcell,row,raw:sd.raw,msg:sd.msg};else if(!sd.date)issue={sheet:'T17_EVENTS',cell:dcell,row,raw:'',msg:'Ngày trống khi Import = YES'};else if(Number(sd.date.slice(-4))<2000||Number(sd.date.slice(-4))>2099)issue={sheet:'T17_EVENTS',cell:dcell,row,raw:sd.date,msg:'Năm ngoài 2000–2099'};else date=sd.date;if(issue){entry.date=issue.raw;entry.result='Ngày sai – cần soát';}else entry.date=date;
 const r=packages.get(pkg),contract=s('Số HĐ');if(contract&&norm(contract)!==norm(r.v['Số HĐ']))fail('Số HĐ không khớp HDCP');
 const detail={eventId:canonical,docType:doc,instanceId:instance,eventKind:kind,status,origin,content:s('Nội dung'),amount:s('Giá trị'),unit:s('Đơn vị'),amountType:s('Loại giá trị'),remark:s('Ghi chú'),reference:s('Số CV tham chiếu'),sourceRow:s('SourceRow'),sourceCells:s('SourceCells')};
 const label=(this.kinds[kind]?this.kinds[kind]+' ':kind+' · ')+(this.labels[doc]||doc)+' #'+instance,deadline=['DEADLINE','EXPIRY'].includes(kind);
 // T17_EVENTS identity is namespaced; never collides with HDCP document codes.
 const e={sourceId:config.id,externalKey:JSON.stringify([config.id,'event',pkg,doc,norm(instance),kind]),sourceRow:row,sourceCell:'T17_EVENTS!'+XLSX.utils.encode_cell({r:i,c:cols.get(norm('Ngày'))}),scope:'package',docType:doc,label,date,number:s('Số văn bản'),packageKey:pkg,submissionKey:r.sk,packageType:r.type,values:{...r.v,'EventID':canonical,'DocType':doc,'InstanceID':instance,'EventKind':kind,'Nội dung sự kiện':detail.content,'Giá trị sự kiện':detail.amount,'Đơn vị':detail.unit,'Loại giá trị':detail.amountType,'Ghi chú nguồn':detail.remark,'Số CV tham chiếu':detail.reference,'SourceCells':detail.sourceCells},link:r.link,deadline,event:detail,issue};
 if(issue)snapshot.issues.push({...issue,header:'Ngày',package:s('Số gói thầu'),submission:r.v['Số TTr'],label});
 snapshot.events.push(e);stats.enabled++;if(!issue)entry.result='Đủ điều kiện';}
 return snapshot;}
};
const hdcpParse=HDCPAdapter.parse.bind(HDCPAdapter);HDCPAdapter.parse=function(wb,c){return EventsAdapter.parse(wb,c,hdcpParse(wb,c));};
/* PR-05a: sheet PLHĐ (A:BL, header dòng 5, khóa R) – CHỈ ĐỌC, opt-in (config.plhd). Không sinh event/note, không ghi Excel;
   kết quả nằm ở snapshot.plhd để xem trước và vẽ lớp review. Hạn đề xuất (REVIEW) không bao giờ đổi hạn hiệu lực. */
const PLHDAdapter={
 need:['DocType','Số gói thầu','InstanceID','Số VB thực tế','Số VB hiển thị / dự kiến','Ngày văn bản','Status','Trích yếu / nội dung chung','Số HĐ','Hạn HĐ gốc','Hạn TTr','Hồ sơ ID','Kiểm tra','Hạn trước điều chỉnh (nếu khác hạn gốc)','Hạn mới','Số ngày tăng / giảm'],
 find(wb){const n=x=>HDCPAdapter.key(x).replace(/Đ/g,'D');return (wb.SheetNames||[]).find(x=>n(x)==='PLHD')||'';},
 parse(wb,config,snapshot){
  const name=this.find(wb),st={enabled:!!config?.plhd,present:!!name,rows:0,review:0,confirmed:0,cancelled:0,dup:0,over:0,issues:0,entries:[],error:''};snapshot.plhd=st;
  if(!config?.plhd||!name)return snapshot;
  try{
   const ws=wb.Sheets[name],norm=x=>HDCPAdapter.key(x),str=x=>HDCPAdapter.str(x),is1904=!!wb.Workbook?.WBProps?.date1904,range=XLSX.utils.decode_range(ws['!ref']||'A1:A1');
   if(range.e.r>20000||range.e.c>255)throw Error('PLHĐ: vùng dữ liệu quá lớn');
   const cols=new Map();for(let c=0;c<=range.e.c;c++){const k=norm(ws[XLSX.utils.encode_cell({r:4,c})]?.v);if(k&&!cols.has(k))cols.set(k,c);}
   const miss=this.need.filter(h=>!cols.has(norm(h)));if(miss.length)throw Error('PLHĐ thiếu header (dòng 5): '+miss.join(', '));
   const cell=(i,k)=>ws[XLSX.utils.encode_cell({r:i,c:cols.get(norm(k))})],val=(i,k)=>cell(i,k)?.v??'';
   const bad=c=>c?.t==='e'||(c?.f&&c.v==null);
   const evKeys=new Map();for(const e of snapshot.eventStats?.entries||[]){const k=[norm(e.pkg),e.doc,norm(e.instance)].join('|');if(!evKeys.has(k))evKeys.set(k,[]);evKeys.get(k).push({row:e.row,kind:e.kind,status:e.status,flag:e.flag});}
   const pk=new Set((snapshot.rows||[]).map(r=>r.pk)),seen=new Set();
   for(let i=5;i<=range.e.r&&st.rows<2000;i++){
    const doc=str(val(i,'DocType')),pkg=str(val(i,'Số gói thầu')),inst0=val(i,'InstanceID');if(!doc&&!pkg&&inst0==='')continue;
    let inst=str(inst0);if(typeof inst0==='number'&&Number.isInteger(inst0)&&inst0>=0)inst=String(inst0).padStart(2,'0');
    const row=i+1,warn=[],cellOf=k=>'PLHĐ!'+XLSX.utils.encode_cell({r:i,c:cols.get(norm(k))});st.rows++;
    const dt=k=>{const c=cell(i,k);if(bad(c)){warn.push(k+': ô lỗi hoặc chưa có giá trị tính (lưu lại Excel) – '+cellOf(k));return '';}const q=HDCPAdapter.soft(c?.v??'',is1904);if(q.raw!==undefined){warn.push(k+': ngày không hợp lệ ('+q.raw+') – '+cellOf(k));return '';}return q.date;};
    const date=dt('Ngày văn bản'),base=dt('Hạn HĐ gốc'),ttr=dt('Hạn TTr'),prev=dt('Hạn trước điều chỉnh (nếu khác hạn gốc)'),newDl=dt('Hạn mới');
    const status=norm(val(i,'Status'));if(!['REVIEW','CONFIRMED','CANCELLED'].includes(status))warn.push('Status phải REVIEW / CONFIRMED / CANCELLED');
    const key=[pkg,doc,inst].join('|'),rk=str(val(i,'Hồ sơ ID'));if(rk&&norm(rk)!==norm(key))warn.push('Hồ sơ ID (R) không khớp: cần '+key);
    if(seen.has(norm(key))){warn.push('Trùng khóa hồ sơ trong PLHĐ');st.dup++;}seen.add(norm(key));
    if(pkg&&!pk.has(norm(pkg)))warn.push('Không tìm thấy số gói trong HDCP');
    let delta=null,over=null;const from=prev||base;
    if(newDl&&from){delta=U.dayDiff(U.parseDate(newDl),U.parseDate(from));const v=val(i,'Số ngày tăng / giảm');if(typeof v==='number'&&v!==delta)warn.push('V ('+v+') khác tính lại ('+delta+' ngày)');}
    if(newDl&&ttr){const o=U.dayDiff(U.parseDate(newDl),U.parseDate(ttr));if(o>0){over=o;st.over++;}}
    if(status==='REVIEW')st.review++;else if(status==='CONFIRMED')st.confirmed++;else if(status==='CANCELLED')st.cancelled++;
    const ev=evKeys.get([norm(pkg),doc,norm(inst)].join('|'))||[];
    const blocked=warn.find(w=>/^Trùng khóa|^Hồ sơ ID|ô lỗi hoặc chưa có|ngày không hợp lệ/.test(w))||'';
    if(warn.length)st.issues++;
    st.entries.push({row,key,doc,pkg,instance:inst,number:str(val(i,'Số VB thực tế'))||str(val(i,'Số VB hiển thị / dự kiến')),numberActual:!!str(val(i,'Số VB thực tế')),date,status,title:str(val(i,'Trích yếu / nội dung chung')),contract:str(val(i,'Số HĐ')),base,prev,ttr,newDl,delta,over,check:str(val(i,'Kiểm tra')),warn,blocked,events:ev});
   }
   if(config.plhdEvents)this.generate(snapshot,config,st);
  }catch(e){/* đang sinh mốc mà PLHĐ hỏng: dừng cả lần đọc để giữ dữ liệu tốt gần nhất, không biến mốc cũ thành “mất nguồn” */if(config.plhdEvents)throw Error(/^PLHĐ/.test(e.message)?e.message:'PLHĐ: '+(e.message||e));st.error=String(e.message||e);st.entries=[];st.gen=null;}
  return snapshot;},
 /* PR-05b: sinh mốc từ dòng PLHĐ đã CONFIRMED. Khóa mốc = khóa của T17_EVENTS (nguồn|gói|DocType|Instance|EventKind) nên ID note không đổi
    khi sửa ngày/số, đổi dòng, hay chuyển sang nhập ở T17_EVENTS. Không có số + ngày văn bản thật thì không sinh. REVIEW không bao giờ sinh.
    T17_EVENTS có cùng khóa: trùng → giữ T17_EVENTS; khác ngày/số → xung đột, theo lựa chọn của người dùng (mặc định T17_EVENTS). */
 kindsOf(x){if(/^PLHD_/.test(x.doc))return x.newDl?[['SIGNED',x.date],['DEADLINE',x.newDl]]:[['SIGNED',x.date]];if(x.doc==='CV_AB'||x.doc==='CV_BA')return [['SUBMITTED',x.date]];if(x.doc==='BB_LV')return [['SIGNED',x.date]];return null;},
 generate(snapshot,config,st){
  const norm=x=>HDCPAdapter.key(x),packages=new Map((snapshot.rows||[]).map(r=>[r.pk,r])),live=new Map();
  for(const e of snapshot.events||[])if(e.event)live.set(e.externalKey,e);
  const g=st.gen={created:0,same:0,conflict:0,held:0,items:[]};
  const yearOk=d=>{const y=Number(String(d).slice(-4));return y>=2000&&y<=2099;};
  for(const x of st.entries){
   const r=packages.get(norm(x.pkg)),kinds=this.kindsOf(x);
   const add=(kind,date,state,reason,extra={})=>{g.items.push({row:x.row,key:x.key,pkg:x.pkg,doc:x.doc,instance:x.instance,kind,date,number:x.number,contract:x.contract,title:x.title,status:x.status,state,reason,...extra});if(state==='new')g.created++;else if(state==='same')g.same++;else if(state==='conflict')g.conflict++;else g.held++;};
   let hold='';
   if(!kinds)hold='DocType chưa có cách sinh mốc: '+x.doc;
   else if(x.status==='REVIEW')hold='REVIEW: chỉ là đề xuất, chưa sinh mốc';
   else if(x.status!=='CONFIRMED')hold=x.status==='CANCELLED'?'CANCELLED: hồ sơ đã hủy':'Status không hợp lệ';
   else if(!r)hold='Không tìm thấy số gói trong HDCP';
   else if(!/^[A-Z][A-Z0-9_]{0,63}$/.test(x.doc)||!x.instance||x.instance.length>80||x.instance.includes('|'))hold='DocType / InstanceID không hợp lệ';
   else if(x.blocked)hold=x.blocked;
   else if(x.contract&&norm(x.contract)!==norm(r.v['Số HĐ']))hold='Số HĐ không khớp HDCP';
   else if(!x.numberActual)hold='CONFIRMED nhưng thiếu “Số VB thực tế” (cột D)';
   else if(!x.date||!yearOk(x.date))hold='CONFIRMED nhưng thiếu “Ngày văn bản” hợp lệ (cột F)';
   if(hold){for(const [kind,date] of kinds||[['?','']])add(kind,date,'held',hold);continue;}
   for(const [kind,date] of kinds){
    if(!date||!yearOk(date)){add(kind,date,'held','Ngày trống hoặc ngoài 2000–2099');continue;}
    const canonical=['SOURCE',x.pkg,x.doc,x.instance,kind].join('|'),externalKey=JSON.stringify([config.id,'event',norm(x.pkg),x.doc,norm(x.instance),kind]);
    const cell='PLHĐ!'+(kind==='DEADLINE'?'U':'F')+x.row,deadline=kind==='DEADLINE';
    const label=(EventsAdapter.kinds[kind]||kind)+' · '+(EventsAdapter.labels[x.doc]||x.doc)+' #'+x.instance;
    const detail={eventId:canonical,docType:x.doc,instanceId:x.instance,eventKind:kind,status:'CONFIRMED',origin:'PLHD',content:x.title,amount:'',unit:'',amountType:'',remark:'Sinh từ sheet PLHĐ',reference:'',sourceRow:String(x.row),sourceCells:cell};
    const e={sourceId:config.id,externalKey,sourceRow:x.row,sourceCell:cell,scope:'package',docType:x.doc,label,date,number:x.number,packageKey:norm(x.pkg),submissionKey:r.sk,packageType:r.type,values:{...r.v,EventID:canonical,DocType:x.doc,InstanceID:x.instance,EventKind:kind,'Nội dung sự kiện':x.title,'Giá trị sự kiện':'','Đơn vị':'','Loại giá trị':'','Ghi chú nguồn':detail.remark,'Số CV tham chiếu':'',SourceCells:cell},link:r.link,deadline,event:detail,issue:null};
    const cur=live.get(externalKey);
    if(cur){const diff=[cur.date!==date&&`ngày T17_EVENTS ${cur.date||'trống'} ≠ PLHĐ ${date}`,norm(cur.number)!==norm(x.number)&&`số “${cur.number||'trống'}” ≠ “${x.number}”`].filter(Boolean);
     if(!diff.length){add(kind,date,'same','Đã có ở T17_EVENTS dòng '+cur.sourceRow+', không tạo thêm',{eventId:canonical});continue;}
     const pick=config.plhdPick?.[canonical]==='plhd'?'plhd':'events';
     if(pick==='plhd'){const i=snapshot.events.indexOf(cur);if(i>=0)snapshot.events[i]=e;live.set(externalKey,e);snapshot.issues=(snapshot.issues||[]).filter(q=>!(q.sheet==='T17_EVENTS'&&q.row===cur.sourceRow));}
     add(kind,date,'conflict',diff.join('; ')+(pick==='plhd'?' → dùng PLHĐ':' → dùng T17_EVENTS'),{eventId:canonical,pick,other:{date:cur.date,number:cur.number,row:cur.sourceRow}});continue;}
    const off=x.events.find(q=>norm(q.kind)===kind);
    if(off&&config.plhdPick?.[canonical]!=='plhd'){add(kind,date,'conflict',`T17_EVENTS dòng ${off.row} có cùng khóa nhưng chưa nhập (${off.status||'trống'} / Import ${off.flag||'trống'}) → chưa sinh`,{eventId:canonical,pick:'events',other:{date:'',number:'',row:off.row}});continue;}
    snapshot.events.push(e);live.set(externalKey,e);
    if(off)add(kind,date,'conflict','T17_EVENTS dòng '+off.row+' chưa nhập → dùng PLHĐ',{eventId:canonical,pick:'plhd',other:{date:'',number:'',row:off.row}});else add(kind,date,'new','Sinh mốc từ '+cell,{eventId:canonical});
   }
  }
 }
};
const evParsePlhd=HDCPAdapter.parse.bind(HDCPAdapter);HDCPAdapter.parse=function(wb,c){return PLHDAdapter.parse(wb,c,evParsePlhd(wb,c));};
/*@worker:end*/
const originalBusiness=SyncPlanner.business.bind(SyncPlanner);SyncPlanner.business=function(e){return e?.event?JSON.stringify(['event',HDCPAdapter.key(e.packageKey),HDCPAdapter.key(e.event.docType),HDCPAdapter.key(e.event.instanceId),HDCPAdapter.key(e.event.eventKind)]):originalBusiness(e);};
const eventFields=[['cf_excel_event_id','Excel · EventID'],['cf_excel_event_doc','Excel · DocType'],['cf_excel_event_instance','Excel · InstanceID'],['cf_excel_event_kind','Excel · EventKind'],['cf_excel_event_amount','Excel · Giá trị sự kiện'],['cf_excel_event_unit','Excel · Đơn vị'],['cf_excel_event_amount_type','Excel · Loại giá trị'],['cf_excel_event_reference','Excel · CV tham chiếu'],['cf_excel_event_group','Excel · Nhóm sự kiện']];SyncPlanner.fields.push(...eventFields);
const originalBody=ExcelText.body.bind(ExcelText);ExcelText.body=function(e){const d=e.event;if(!d)return originalBody(e);return originalBody(e)+[d.content&&'Nội dung: '+d.content,d.amount!==''&&'Giá trị: '+d.amount+' '+d.unit+(d.amountType?' ('+d.amountType+')':''),d.reference&&'CV tham chiếu: '+d.reference,d.remark&&'Ghi chú nguồn: '+d.remark,'HĐ: '+e.values['Số HĐ']].filter(Boolean).map(x=>'\n'+x).join('');};
const originalNote=SyncPlanner.note.bind(SyncPlanner);SyncPlanner.note=function(e,old){const n=originalNote(e,old),d=e.event;if(d){for(const [key] of eventFields)delete n.fields[key];Object.assign(n.fields,Data.sanitizeFields({cf_excel_event_id:d.eventId,cf_excel_event_doc:d.docType,cf_excel_event_instance:d.instanceId,cf_excel_event_kind:d.eventKind,cf_excel_event_amount:d.amount,cf_excel_event_unit:d.unit,cf_excel_event_amount_type:d.amountType,cf_excel_event_reference:d.reference,cf_excel_event_group:e.values['Số gói thầu']+' | '+d.docType+' | '+d.instanceId}));if(!old&&!e.deadline)n.background_color='#eee6fa';}return n;};
// Reuse normal deadline switch only for HDCP. Event deadlines have their own switch.
Timeline.dated=function(){return oldDated().filter(x=>SyncPlanner.active(x.n)&&(!x.n.excel?.deadline||(x.n.excel.event?ExcelSourceManager.config?.eventDeadlines!==false:!!ExcelSourceManager.config?.deadline)));};
const oldRenderExcel=ExcelSourceManager.render.bind(ExcelSourceManager);ExcelSourceManager.render=function(){oldRenderExcel();const el=U.$('#xlEventsMatrix'),stats=this.last?.eventStats,cb=U.$('#xlEventDeadlines');if(cb){cb.checked=this.config?.eventDeadlines!==false;cb.disabled=!this.config||Store.readOnly||!Instance.owner||this.busy;}if(!el)return;if(!stats?.present){el.textContent='Không có T17_EVENTS (vẫn đồng bộ T17_INPUT bình thường).';return;}el.innerHTML=`<p>${stats.rows} dòng · ${stats.enabled} đủ điều kiện · ${stats.skipped} bỏ qua (DEMO ${stats.demo}, REVIEW ${stats.review})</p><table style="table-layout:auto"><thead><tr><th>Dòng</th><th>Gói thầu</th><th>DocType / lần / mốc</th><th>Ngày</th><th>Status / Import</th><th>Kết quả</th></tr></thead><tbody>${stats.entries.map(x=>`<tr><td>${x.row}</td><td>${U.esc(x.pkg)}</td><td>${U.esc([x.doc,x.instance,x.kind].join(' / '))}</td><td>${U.esc(x.date)}</td><td>${U.esc(x.status+' / '+x.flag)}</td><td>${U.esc(x.result)}</td></tr>`).join('')}</tbody></table>${stats.rows>stats.entries.length?'<p>Chỉ hiển thị 1.000 dòng đầu.</p>':''}`;};

/* PR-05a: bảng xem trước PLHĐ trong Excel Live + công tắc opt-in + công tắc lớp review (không ghi Excel, không tạo note). */
{const prev=ExcelSourceManager.render.bind(ExcelSourceManager);
 ExcelSourceManager.render=function(){prev();const host=U.$('#xlEventsMatrix');if(!host)return;let el=U.$('#xlPlhd');if(!el){el=document.createElement('div');el.id='xlPlhd';el.className='xl-plhd';host.insertAdjacentElement('afterend',el);
  el.addEventListener('change',e=>{const c=ExcelSourceManager.config;if(!c||Store.readOnly||!Instance.owner)return;if(e.target.id==='xlPlhdOn'){c.plhd=e.target.checked;if(!c.plhd){c.plhdLayer=false;c.plhdEvents=false;}ExcelSourceManager.save();U.toast(c.plhd?'Đã bật đọc PLHĐ: bấm Kiểm tra ngay để đọc':'Đã tắt đọc PLHĐ');ExcelSourceManager.render();Timeline.renderVisible?.();}
   if(e.target.id==='xlPlhdLayer'){c.plhdLayer=e.target.checked;ExcelSourceManager.save();Timeline.rebuild?.();}
   if(e.target.id==='xlPlhdEvents'){if(!e.target.checked&&Data.notes.some(n=>n.excel?.event?.origin==='PLHD'&&n.excel.syncStatus!=='orphan')&&!confirm('Tắt sinh mốc từ PLHĐ?\nỞ lần cập nhật sau, các mốc đã sinh được đánh dấu “Không còn trong nguồn” (không bị xóa, giữ ghi chú và quan hệ).')){e.target.checked=true;return;}c.plhdEvents=e.target.checked;ExcelSourceManager.save();U.toast(c.plhdEvents?'Đã bật sinh mốc từ PLHĐ: bấm Kiểm tra ngay để xem trước':'Đã tắt sinh mốc từ PLHĐ: bấm Kiểm tra ngay để cập nhật');ExcelSourceManager.render();}
   if(e.target.dataset?.plhdPick){c.plhdPick={...(c.plhdPick||{})};if(e.target.value==='plhd')c.plhdPick[e.target.dataset.plhdPick]='plhd';else delete c.plhdPick[e.target.dataset.plhdPick];ExcelSourceManager.save();U.toast('Đã ghi lựa chọn nguồn: bấm Kiểm tra ngay để áp dụng');}});
  el.addEventListener('click',e=>{if(e.target.closest('#xlPlhdReport'))PlhdReport.export();});}
  const c=this.config,st=this.last?.plhd;if(!c){el.innerHTML='';return;}
  const dis=Store.readOnly||!Instance.owner||this.busy?' disabled':'';
  let h=`<h4>PLHĐ (phụ lục hợp đồng) · xem trước, chỉ đọc</h4><label class="st-check"><input type="checkbox" id="xlPlhdOn"${c.plhd?' checked':''}${dis}> Đọc sheet PLHĐ khi kiểm tra Excel (không ghi Excel)</label>`;
  if(c.plhd){h+=` <label class="st-check"><input type="checkbox" id="xlPlhdLayer"${c.plhdLayer?' checked':''}${dis}> Hiện hạn đề xuất (REVIEW) trên Timeline · lớp review</label>`;
   h+=` <label class="st-check"><input type="checkbox" id="xlPlhdEvents"${c.plhdEvents?' checked':''}${dis}> Sinh mốc từ dòng CONFIRMED (có số và ngày văn bản thật)</label>`;
   if(!st)h+='<p class="muted">Chưa đọc PLHĐ: bấm “Kiểm tra ngay”.</p>';else if(!st.present)h+='<p class="muted">Workbook không có sheet PLHĐ (vẫn đồng bộ bình thường).</p>';else if(st.error)h+=`<p style="color:#a33">${U.esc(st.error)}</p>`;
   else{h+=`<p>${st.rows} dòng · REVIEW ${st.review} · CONFIRMED ${st.confirmed} · CANCELLED ${st.cancelled} · vượt hạn TTr ${st.over} · có cảnh báo ${st.issues}. Hạn đề xuất chỉ nằm ở lớp review, không đổi hạn hiệu lực.</p>`;
    h+=`<table style="table-layout:auto"><thead><tr><th>Dòng</th><th>Hồ sơ</th><th>Số / ngày VB</th><th>Status</th><th>Hạn trước → đề xuất</th><th>TTr</th><th>T17_EVENTS</th><th>Cảnh báo</th></tr></thead><tbody>${st.entries.map(x=>`<tr><td>${x.row}</td><td>${U.esc(x.key)}</td><td>${U.esc(x.number)}${x.numberActual?'':' <em>(dự kiến)</em>'}<br>${U.esc(x.date||'chưa có ngày')}</td><td>${U.esc(x.status)}</td><td>${x.newDl?`${U.esc(x.prev||x.base||'?')} → <b>${U.esc(x.newDl)}</b>${x.delta!==null?` (${x.delta>0?'+':''}${x.delta} ngày)`:''}`:''}</td><td>${x.over?`vượt ${x.over} ngày`:''}</td><td>${x.events.length?`Đã có ${x.events.length} dòng (không nhập trùng)`:'Chưa có'}</td><td>${U.esc([...x.warn,x.check].filter(Boolean).join('; '))}</td></tr>`).join('')}</tbody></table>`;}}
  if(c.plhd&&st?.gen&&!st.error){const g=st.gen,L={new:'Sinh mới',same:'Trùng, giữ một',conflict:'Xung đột',held:'Chưa sinh'};
   h+=`<h4>Mốc sinh từ PLHĐ</h4><p>Sinh ${g.created} · trùng T17_EVENTS ${g.same} · xung đột ${g.conflict} · chưa sinh ${g.held}. Mốc chỉ vào Timeline sau khi bấm “Xác nhận cập nhật”. <button class="btn small" id="xlPlhdReport">Xuất báo cáo Excel…</button></p>`;
   h+=`<table id="xlPlhdGen" style="table-layout:auto"><thead><tr><th>Dòng</th><th>Hồ sơ / mốc</th><th>Ngày</th><th>Kết quả</th><th>Lý do</th><th>Nguồn dùng</th></tr></thead><tbody>${g.items.map(x=>`<tr data-gen="${x.state}"><td>${x.row}</td><td>${U.esc(x.key+' / '+x.kind)}</td><td>${U.esc(x.date||'—')}</td><td><b>${L[x.state]}</b></td><td>${U.esc(x.reason)}</td><td>${x.state==='conflict'?`<select data-plhd-pick="${U.esc(x.eventId)}"${dis}><option value="events"${x.pick!=='plhd'?' selected':''}>T17_EVENTS</option><option value="plhd"${x.pick==='plhd'?' selected':''}>PLHĐ</option></select>`:''}</td></tr>`).join('')}</tbody></table>`;}
  el.innerHTML=h;};}
/* PR-05b: báo cáo + bảng sẵn để dán sang T17_EVENTS. File MỚI; workbook nguồn không bị ghi. */
const PlhdReport={
 serial(d){const p=TimeCore.parse(d);return p?.precision==='day'?TimeCore.toDn(p.iso)+25569:null;},
 build(st){
  const D=d=>{const v=this.serial(d);return v===null?'':{t:'n',v,z:'dd/mm/yyyy'};},sheet=(rows,w)=>{const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=w.map(wch=>({wch}));return ws;};
  const L={new:'Sinh mới',same:'Trùng, giữ một',conflict:'Xung đột',held:'Chưa sinh'},wb=XLSX.utils.book_new(),items=st.gen?.items||[],use=items.filter(x=>x.state==='new'||(x.state==='conflict'&&x.pick==='plhd'));
  XLSX.utils.book_append_sheet(wb,sheet([['Dòng PLHĐ','Số gói thầu','DocType','InstanceID','Mốc','Ngày','Số văn bản','Status','Kết quả','Lý do'],...items.map(x=>[x.row,x.pkg,x.doc,x.instance,x.kind,D(x.date),x.number,x.status,L[x.state],x.reason])],[10,26,14,11,12,12,38,12,16,60]),'Ket_qua');
  XLSX.utils.book_append_sheet(wb,sheet([['Dòng PLHĐ','Hồ sơ ID','Số văn bản','Số là thực tế','Ngày văn bản','Status','Số HĐ','Hạn HĐ gốc','Hạn trước điều chỉnh','Hạn mới','Số ngày tăng / giảm','Hạn TTr','Vượt hạn TTr (ngày)','Cảnh báo'],...st.entries.map(x=>[x.row,x.key,x.number,x.numberActual?'Có':'Không (dự kiến)',D(x.date),x.status,x.contract,D(x.base),D(x.prev),D(x.newDl),x.delta??'',D(x.ttr),x.over??'',[...x.warn,x.check].filter(Boolean).join('; ')])],[10,38,38,16,13,12,34,12,16,12,14,12,14,60]),'Doi_chieu_PLHD');
  XLSX.utils.book_append_sheet(wb,sheet([EventsAdapter.headers,...use.map(x=>[x.eventId,x.pkg,x.doc,x.instance,x.kind,x.number,D(x.date),x.title,'','','CONFIRMED',x.row,'PLHĐ!'+(x.kind==='DEADLINE'?'U':'F')+x.row,'Sinh từ sheet PLHĐ','',x.contract,'SOURCE','YES','',''])],[52,26,14,11,12,38,12,50,10,8,12,10,14,20,20,34,11,8,16,14]),'T17_EVENTS');
  XLSX.utils.book_append_sheet(wb,sheet([['B · Số gói thầu','C · DocType','D · InstanceID','E · EventKind','K · Status','U · Số VB nhập tay','V · Ngày nhập tay','W · Nội dung nhập tay'],...use.map(x=>[x.pkg,x.doc,x.instance,x.kind,'CONFIRMED',x.number,D(x.date),x.title])],[26,14,14,12,12,38,16,60]),'Cot_nhap_tay');
  return wb;},
 async export(){const st=ExcelSourceManager.last?.plhd;if(!st?.gen)return U.toast('Chưa có kết quả sinh mốc');if(!(await IO.ensureXlsx()))return;const d=new Date(),p=n=>String(n).padStart(2,'0');U.saveWorkbook(this.build(st),`T17_Bao_cao_PLHD_${p(d.getDate())}${p(d.getMonth()+1)}${d.getFullYear()}.xlsx`);}
};
/* Excel normal import stays independent of live ownership. */
const sanitizeWithExcel=Data.sanitize.bind(Data);Data.sanitize=function(n){const a=sanitizeWithExcel(n);if(n?.normalExcel===true&&!a.excel)a.normalExcel=true;return a;};
const legacyIdentity=SyncPlanner.legacyIdentity.bind(SyncPlanner);SyncPlanner.legacyIdentity=function(n){return n.normalExcel&&!n.excel?'':legacyIdentity(n);};
const oldOrdinaryImport=IO.importXlsx.bind(IO);IO.importXlsx=async function(file){if(globalThis.XLSX){try{const wb=XLSX.read(await file.arrayBuffer(),{type:'array',bookSheets:true});if(!wb.SheetNames.some(n=>this.normKey(n)==='notes')&&wb.SheetNames.some(n=>['HDCP','T17_INPUT','T17_EVENTS'].includes(String(n).toUpperCase())))return {notes:[],errors:['Workbook Excel Live: dùng Excel Live để đọc HDCP / T17_INPUT / T17_EVENTS. Import thông thường cần sheet Notes hoặc bảng Title, Date…'],totalRows:0};}catch{}}return oldOrdinaryImport(file);};
const originalFinish=App.finishImport.bind(App);App.finishImport=function(res,label){originalFinish(res,label);const ordinary=label==='Excel';U.$('#normalExcelHint')?.remove();U.$('#importMerge').textContent=ordinary?'Thêm / gộp note thường':'Merge valid rows';U.$('#importReplace').textContent=ordinary?'Xóa note thường và nhập lại':'Replace with valid rows';if(ordinary){U.$('#importSummary').insertAdjacentHTML('afterend','<p id="normalExcelHint" class="muted">Import Excel thông thường: giữ các note Excel Live và nguồn liên kết. Muốn xóa tất cả, dùng Excel Live → Xóa toàn bộ database.</p>');}else U.$('#normalExcelHint')?.remove();};
const originalClose=App.closeImportPreview.bind(App);App.closeImportPreview=function(){U.$('#normalExcelHint')?.remove();return originalClose();};
const originalApply=App.applyImport.bind(App);App.applyImport=async function(mode){const p=this._pendingImport;if(!p?.res?.notes?.length)return;if(Store.readOnly||!Instance.owner||ExcelSourceManager.busy||Editor.isDirty())return U.toast('Chờ quyền ghi, đồng bộ hoặc lưu note đang sửa');if(p.label!=='Excel')return originalApply(mode);
 if(mode==='replace'&&!confirm('Xóa mọi note không thuộc Excel Live và các quan hệ / rule cặp bị ảnh hưởng? Giữ node Excel Live. Sao lưu trước khi nhập.'))return;
 const raw=Data.serialize(),live=Data.notes.filter(n=>n.excel),liveIds=new Set(live.map(n=>n.id)),res=p.res,remap=new Map();const existing=new Map(Data.notes.map(n=>[n.id,n]));const notes=res.notes.map(n=>{let id=n.id;if(liveIds.has(id)||id.startsWith('excel:')){if(!remap.has(id)){let safe='normal:'+encodeURIComponent(id);while(existing.has(safe)&&!existing.get(safe).normalExcel)safe+=':copy';remap.set(id,safe);}id=remap.get(id);}return Data.sanitize({...n,id,excel:undefined,normalExcel:true});});const mapId=id=>remap.get(id)||id;
 const relations=(res.relations||[]).map(r=>({...r,fromId:mapId(r.fromId),toId:mapId(r.toId)}));const rules=(res.rules||[]).map(r=>r.mode==='pair'?{...r,aId:mapId(r.aId),bId:mapId(r.bId)}:r);
 let mutated=false;ExcelSourceManager.busy=true;try{if(Store.mode==='file')await Store.fs().writeFile(Store.backupDir+'/before_normal_import_'+Store.stamp()+'.json',raw);else localStorage.setItem('t17_normal_import_backup',raw);if(Store.readOnly||!Instance.owner||Data.serialize()!==raw||Editor.isDirty())throw Error('Database vừa thay đổi');
 mutated=true;if(mode==='replace'){Data.notes=live;Data.relations=Data.relations.filter(r=>liveIds.has(r.fromId)&&liveIds.has(r.toId));Data.rules=Data.rules.filter(r=>r.mode!=='pair'||liveIds.has(r.aId)&&liveIds.has(r.bId));}
 Data.merge(notes,relations,res.tagStyles||{},res.relationTypes||null,rules,res.ruleSettings||null,[...Data.fieldDefs,...(res.fieldDefs||[]).filter(d=>!Data.fieldDefs.some(x=>x.key===d.key))]);if(!await Data.saveNow())throw Error('Không lưu được dữ liệu');this.closeImportPreview();Editor.new();Detail.close();this.refresh();Timeline.fitAll();U.toast('Đã import '+notes.length+' note thường; giữ '+live.length+' note Excel Live');
 }catch(e){if(mutated){const d=JSON.parse(raw);for(const k of ['notes','relations','tagStyles','relationTypes','rules','ruleSettings','fieldDefs'])Data[k]=d[k];await Data.saveNow();}U.toast('Import lỗi: '+e.message);}finally{ExcelSourceManager.busy=false;ExcelSourceManager.render();}};
/* Optional semantic zoom: dimensions, font and progressive disclosure, no note deletion. */
const normalizeCard=CardSettings.normalize.bind(CardSettings);CardSettings.normalize=function(c){return {...normalizeCard(c),adaptive:c?.adaptive===true};};
const profileOriginal=Timeline.displayProfile.bind(Timeline);Timeline.displayProfile=function(){const p=profileOriginal(),c=this.cardConfig;if(!c?.adaptive)return p;const z=this.pxDay,ratio=U.clamp(Math.log(z/.08)/Math.log(14/.08),0,1),compact=z<.75;
 const w=c.mode==='custom'?p.w:Math.round(52+198*ratio),h=c.mode==='custom'?p.h:Math.round(24+66*ratio);return {...p,w,h,font:Math.round((8+5.5*ratio)*10)/10,title:Math.max(8,Math.floor((w-12)/(4+2*ratio)*(z>=6?2:1))),meta:z>=2.3&&h>=44,content:z>=6&&h>=65?Math.min(1500,Math.floor((h-42)/12)*Math.floor((w-24)/6)):0,tags:z>=6&&h>=48?3:z>=2.3&&h>=44?1:0,compact};};
const oldLane=Timeline.minLaneGap.bind(Timeline);Timeline.minLaneGap=function(p=this.displayProfile()){return this.cardConfig?.adaptive?p.h+(this.showNodeTags&&p.tags?20:0)+8:oldLane(p);};


/* v3.15 — Global appearance (render-only), saved separately from note data. */
const Appearance={
 key:'t17timeline_appearance_v315',
 themes:{light:['Office Light','#f4f7fa','#ffffff','#253747','#687d8d','#d5e0e8','#3276a8','#eef3f7'],dark:['Graphite Dark','#171e26','#252e38','#e7edf3','#a9b9ca','#3b4957','#79b7ed','#303b47'],midnight:['Midnight Blue','#102237','#192f47','#e1edfa','#a4bbd3','#35516c','#76bdf3','#233d59'],paper:['Paper / Sepia','#f3ecdf','#fffaf1','#4c4033','#8a7966','#dbceb7','#946d35','#eee5d5'],contrast:['High Contrast','#000000','#141414','#ffffff','#dddddd','#888888','#ffdc59','#272727']},
 fonts:['Segoe UI','Arial','Tahoma','Calibri','Verdana','Georgia','Consolas','system-ui'],
 defaults:{enabled:false,theme:'light',style:'soft',policy:'hybrid',colorMode:'individual',uniform:'#b8d3ed',field:'',uiFont:'Segoe UI',font:'Segoe UI',uiSize:14,size:13.5,weight:600,transparency:0,radius:8,border:1,padding:7,lineHeight:1.22,laneSpacing:10,detail:'auto',showDate:true,showMeta:true,showContent:true,showTags:true,showFolder:true,shadow:true,animation:true,stem:1,dot:8,grid:true,band:true,relationWidth:1.8,relationOpacity:72},
 cfg:null,presets:Object.create(null),
 normalize(x){x=x&&typeof x==='object'?x:{};const d=this.defaults,o={...d};const choices={theme:[...Object.keys(this.themes),'system'],style:['soft','solid','outline','flat','diamond'],policy:['global','individual','hybrid'],colorMode:['individual','uniform','tag','group','document','field'],uiFont:this.fonts,font:this.fonts,detail:['auto','mini','compact','full']};for(const [k,v] of Object.entries(choices))if(v.includes(x[k]))o[k]=x[k];for(const [k,lo,hi] of [['uiSize',11,20],['size',9,24],['weight',400,800],['transparency',0,90],['radius',0,20],['border',0,4],['padding',2,16],['lineHeight',1,1.8],['laneSpacing',4,60],['stem',.5,4],['dot',3,16],['relationWidth',.5,5],['relationOpacity',10,100]])if(typeof x[k]==='number'&&Number.isFinite(x[k]))o[k]=U.clamp(x[k],lo,hi);for(const k of Object.keys(d))if(typeof d[k]==='boolean'&&typeof x[k]==='boolean')o[k]=x[k];o.uniform=U.normalizeHex(x.uniform,d.uniform);o.field=String(x.field||'').slice(0,200);return o;},
 load(){try{const x=JSON.parse(localStorage.getItem(this.key)||'{}');this.cfg=this.normalize(x.settings);for(const [k,v] of Object.entries(x.presets||{}).slice(0,30))if(k.length<=80)this.presets[k]=this.normalize(v);}catch{this.cfg=this.normalize();}},
 save(){if(Store.readOnly||!Instance.owner)return;try{localStorage.setItem(this.key,JSON.stringify({settings:this.cfg,presets:this.presets}));}catch(e){U.toast('Không lưu được giao diện: '+e.message);}},
 palette(){return this.themes[this.cfg?.theme==='system'?(window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light'):this.cfg?.theme]||this.themes.light;},
 active(){return !!this.cfg?.enabled;},
 apply(rebuild=true){const c=this.cfg||this.defaults,b=document.body,r=document.documentElement,p=this.palette();b.classList.toggle('t17-appearance',c.enabled);b.classList.toggle('t17-dark',c.enabled&&['Graphite Dark','Midnight Blue','High Contrast'].includes(p[0]));b.classList.toggle('t17-no-animation',c.enabled&&!c.animation);b.classList.toggle('t17-no-grid',c.enabled&&!c.grid);b.classList.toggle('t17-no-band',c.enabled&&!c.band);b.dataset.nodeStyle=c.style;const props={'--ta-bg':p[1],'--ta-panel':p[2],'--ta-ink':p[3],'--ta-muted':p[4],'--ta-line':p[5],'--ta-accent':p[6],'--ta-soft':p[7],'--ta-ui-font':c.uiFont+', sans-serif','--ta-font':c.font+', sans-serif','--ta-ui-size':c.uiSize+'px','--ta-ui-scale':c.uiSize/14,'--ta-weight':c.weight,'--ta-radius':c.radius+'px','--ta-border':c.border+'px','--ta-pad':c.padding+'px','--ta-lineheight':c.lineHeight,'--ta-shadow':c.shadow?'0 3px 10px rgba(0,0,0,.12)':'none','--ta-stem':c.stem+'px','--ta-dot':c.dot+'px','--ta-rel-width':c.relationWidth,'--ta-rel-opacity':c.relationOpacity/100};for(const [k,v] of Object.entries(props))r.style.setProperty(k,v);if(rebuild&&Timeline.vp){Timeline._rc={};Timeline.laneGap=Timeline.minLaneGap();Timeline.rebuild();}this.save();},
 mix(a,b,t){const h=i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0');return '#'+h(1)+h(3)+h(5);},
 hashColor(key){const colors=['#83b6e2','#8ec9a1','#d5ae75','#b7a0dc','#77c3c8','#db9eab','#a8b6c5','#d2c578'];let h=0;for(const ch of String(key||''))h=(Math.imul(h,31)+ch.charCodeAt(0))>>>0;return colors[h%colors.length];},
 card(n,p){const c=this.cfg,pal=this.palette(),individual=c.policy==='individual';let color=Timeline.colorMode==='tag'&&n.tags.length?Timeline.tagColor(n.tags[0]):n.background_color; if(!individual){if(c.colorMode==='uniform'||(c.policy==='global'&&c.colorMode==='individual'))color=c.uniform;else if(c.colorMode==='tag'&&n.tags.length)color=Timeline.tagColor(n.tags[0]);else if(c.colorMode==='group')color=this.hashColor(n.group);else if(c.colorMode==='document')color=this.hashColor(n.excel?.deadline?'DEADLINE':n.excel?.docType||n.tags?.[0]||'NOTE');else if(c.colorMode==='field')color=this.hashColor(n.fields?.[c.field]||'');}color=U.normalizeHex(color,'#b8d3ed');let alpha=1-(individual?n.transparency:c.transparency)/100;let bg=color;if(c.style==='soft'&&!individual)bg=this.mix(color,pal[2],.55);if(c.style==='outline'&&!individual){bg=pal[2];alpha*=.2;}if(c.style==='flat'&&!individual)bg=pal[2];const blended=this.mix(pal[1],bg,alpha),lum=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);const text=individual?U.normalizeHex(n.text_color,pal[3]):(lum(blended)+.05)/(lum('#172c3d')+.05)>(lum('#f3f7fb')+.05)/(lum(blended)+.05)?'#172c3d':'#f3f7fb';const own=(Number(n.font_size)||13)/13,fontSize=individual?p.font*own:c.policy==='hybrid'?p.font*(c.size/13.5)*own:p.font*(c.size/13.5);if(c.style==='diamond')return {bg:pal[2],alpha:0,text:pal[3],fontSize,border:this.diamondColor(color,pal)};return {bg,alpha,text,fontSize,border:c.style==='outline'?color:''};},
 show(){const ov=U.$('#appearanceOverlay');this.drawControls();ov.classList.add('open');},
 drawControls(){const c=this.cfg;for(const el of U.$('#appearanceControls').querySelectorAll('[data-setting]')){const k=el.dataset.setting;if(k==='field'){el.replaceChildren(new Option('Chọn custom field',''),...Data.fieldDefs.map(d=>new Option(d.label,d.key)));}if(el.type==='checkbox')el.checked=c[k];else el.value=c[k];}const s=U.$('#appearancePreset');s.replaceChildren(new Option('Chọn preset đã lưu',''),...Object.keys(this.presets).map(k=>new Option(k,k)));},
 init(){if(this.cfg)return;this.load();const b=document.createElement('button');b.id='btnAppearance';b.className='btn';b.textContent='Theme & Giao diện';b.onclick=()=>this.show();U.$('#displayMenu').append(b);const top=document.createElement('button');top.className='btn';top.id='appearanceTop';top.textContent='Theme';top.onclick=b.onclick;U.$('.topbar').append(top);const ov=document.createElement('div');ov.id='appearanceOverlay';ov.className='modal-overlay';const sel=(k,l,opts)=>`<label>${l}<select data-setting="${k}">${opts.map(([v,t])=>`<option value="${U.esc(v)}">${U.esc(t)}</option>`).join('')}</select></label>`,num=(k,l,a,b,step=1)=>`<label>${l}<input type="number" data-setting="${k}" min="${a}" max="${b}" step="${step}"></label>`,check=(k,l)=>`<label class="ta-check"><input type="checkbox" data-setting="${k}">${l}</label>`;
 ov.innerHTML=`<div class="modal ta-modal"><div class="modal-head"><strong>Theme Studio · v3.16</strong><span class="spacer"></span><button class="btn" id="appearanceClose">Đóng</button></div><div class="ta-body" id="appearanceControls"><p class="muted">Áp dụng tức thời, không ghi đè màu/font riêng trong database. Tắt Global để trở về cách hiển thị cũ.</p>${check('enabled','Bật giao diện toàn cục')}<h3>Theme và màu</h3><div class="ta-grid">${sel('theme','App Theme',[...Object.entries(this.themes).map(([k,v])=>[k,v[0]]),['system','Theo hệ thống']])}${sel('style','Kiểu node',[['soft','Soft / Pastel'],['solid','Solid'],['outline','Outline'],['flat','Flat'],['diamond','Hình thoi · timeline phẳng']])}${sel('policy','Ưu tiên',[['hybrid','Hybrid: màu riêng / quy tắc + font global'],['global','Force Global'],['individual','Respect Individual']])}${sel('colorMode','Màu node',[['individual','Màu riêng'],['uniform','Đồng màu'],['tag','Theo tag'],['group','Theo group'],['document','Theo loại hồ sơ'],['field','Theo custom field']])}${sel('field','Custom field',[['','Chọn trường']])}<label>Màu đồng nhất<input type="color" data-setting="uniform"></label></div><h3>Typography</h3><div class="ta-grid">${sel('uiFont','Font giao diện',this.fonts.map(x=>[x,x]))}${sel('font','Font node',this.fonts.map(x=>[x,x]))}${num('uiSize','Cỡ chữ giao diện (px)',11,20)}${num('size','Cỡ chữ node cơ sở (px)',9,24,.5)}${sel('weight','Độ đậm tiêu đề',[[400,'Regular'],[600,'Semibold'],[700,'Bold']])}${num('lineHeight','Khoảng cách dòng',1,1.8,.05)}</div><h3>Node và Timeline</h3><div class="ta-grid">${num('transparency','Trong suốt nền (%)',0,90)}${num('radius','Bo góc (px)',0,20)}${num('border','Viền (px)',0,4,.5)}${num('padding','Padding (px)',2,16)}${num('laneSpacing','Khoảng cách làn (px)',4,60)}${num('stem','Đường nối ngày (px)',.5,4,.5)}${num('dot','Chấm ngày (px)',3,16)}${num('relationWidth','Độ dày Relations',.5,5,.1)}${num('relationOpacity','Độ rõ Relations (%)',10,100)}${sel('detail','Mức chi tiết tối đa',[['auto','Theo zoom / Adaptive'],['mini','Chỉ tiêu đề'],['compact','Tiêu đề + ngày / metadata'],['full','Đầy đủ khi đủ chỗ']])}</div><div class="ta-grid ta-checks">${[['showDate','Ngày'],['showMeta','Group / custom fields'],['showContent','Nội dung'],['showTags','Tag'],['showFolder','Thư mục'],['shadow','Đổ bóng'],['animation','Hiệu ứng'],['grid','Lưới ngày'],['band','Nền swimlane']].map(x=>check(...x)).join('')}</div><p class="muted">Kích thước min/max và Adaptive Zoom vẫn nằm ở menu Hiển thị.</p><div id="taSample" class="ta-sample"><b>[XL] Hạn PLHĐ gia hạn #01 · 000001</b><div>30/07/2027 · Công trình mẫu</div></div><h3>Preset</h3><div class="ta-actions"><select id="appearancePreset"></select><button class="btn" id="appearanceLoad">Áp dụng</button><button class="btn" id="appearanceSave">Lưu preset</button><button class="btn" id="appearanceDelete">Xóa preset</button></div><div class="ta-actions"><button class="btn" id="appearanceExport">Export JSON</button><button class="btn" id="appearanceImport">Import JSON</button><input id="appearanceFile" type="file" accept=".json" hidden><button class="btn" id="appearanceReset">Mặc định</button></div></div></div>`;document.body.append(ov);U.$('#appearanceClose').onclick=()=>ov.classList.remove('open');ov.onclick=e=>{if(e.target===ov)ov.classList.remove('open');};const drawSample=()=>{const c=this.cfg,s=U.$('#taSample'),p=this.card({tags:[],group:'',background_color:'#b8d3ed',text_color:'#243747',transparency:0,font_size:13},{font:13.5});s.style.backgroundColor='rgba('+[1,3,5].map(i=>parseInt(p.bg.slice(i,i+2),16)).join(',')+','+p.alpha+')';s.style.color=p.text;s.style.fontFamily=c.font;s.style.fontSize=p.fontSize+'px';s.style.borderRadius=c.radius+'px';s.style.borderColor=p.border||this.palette()[5];s.style.borderWidth=c.border+'px';s.style.padding=c.padding+'px';s.style.boxShadow=c.shadow?'0 3px 10px rgba(0,0,0,.12)':'none';s.firstElementChild.style.fontWeight=c.weight;s.lastElementChild.hidden=c.detail==='mini'||(!c.showDate&&!c.showContent);s.lastElementChild.textContent=[c.showDate?'30/07/2027':'',c.showContent&&c.detail!=='compact'?'Công trình mẫu':''].filter(Boolean).join(' · ');};this.drawControls();U.$('#appearanceControls').onchange=e=>{const el=e.target,k=el.dataset.setting;if(!k)return;if(el.type==='number'&&(el.validity.badInput||el.value.trim()===''))return;const v=el.type==='checkbox'?el.checked:el.type==='number'||k==='weight'?Number(el.value):el.value;/* v3.15: chỉnh bất kỳ thiết lập nào khi Global đang tắt thì bật Global để thấy kết quả ngay */const autoOn=k!=='enabled'&&!this.cfg.enabled;this.cfg=this.normalize({...this.cfg,[k]:v,...(autoOn?{enabled:true}:{})});this.apply();drawSample();if(autoOn){const cb=U.$('#appearanceControls [data-setting=enabled]');if(cb)cb.checked=true;U.toast('Đã bật Giao diện toàn cục để áp dụng thiết lập');}if(el.type==='number'&&Number(el.value)!==this.cfg[k]&&document.activeElement!==el)el.value=this.cfg[k];};{let tm=0;U.$('#appearanceControls').addEventListener('input',e=>{if(e.target.type!=='number'||!e.target.dataset.setting)return;clearTimeout(tm);tm=setTimeout(()=>U.$('#appearanceControls').onchange({target:e.target}),300);});}U.$('#appearanceSave').onclick=()=>{const k=prompt('Tên preset (tối đa 80 ký tự)')?.trim().slice(0,80);if(!k)return;if(!Object.hasOwn(this.presets,k)&&Object.keys(this.presets).length>=30)return U.toast('Tối đa 30 preset');Object.defineProperty(this.presets,k,{value:{...this.cfg},enumerable:true,writable:true,configurable:true});this.save();this.drawControls();U.$('#appearancePreset').value=k;};U.$('#appearanceLoad').onclick=()=>{const k=U.$('#appearancePreset').value;if(Object.hasOwn(this.presets,k)){this.cfg=this.normalize(this.presets[k]);this.apply();this.drawControls();drawSample();}};U.$('#appearanceDelete').onclick=()=>{const k=U.$('#appearancePreset').value;if(k&&confirm('Xóa preset '+k+'?')){delete this.presets[k];this.save();this.drawControls();}};U.$('#appearanceReset').onclick=()=>{this.cfg=this.normalize();this.apply();this.drawControls();drawSample();};U.$('#appearanceExport').onclick=()=>U.downloadBlob(new Blob([JSON.stringify({format:'T17AppearanceV1',settings:this.cfg,presets:this.presets},null,2)],{type:'application/json'}),'T17-appearance.json');U.$('#appearanceImport').onclick=()=>U.$('#appearanceFile').click();U.$('#appearanceFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>200000)throw Error('File quá lớn');const x=JSON.parse(await f.text());if(x.format!=='T17AppearanceV1'||!x.settings)throw Error('Sai định dạng preset');this.cfg=this.normalize(x.settings);for(const [k,v] of Object.entries(x.presets||{}).slice(0,30))if(k.length<=80&&(Object.hasOwn(this.presets,k)||Object.keys(this.presets).length<30))Object.defineProperty(this.presets,k,{value:this.normalize(v),enumerable:true,writable:true,configurable:true});this.apply();this.drawControls();drawSample();}catch(e){U.toast('Import theme lỗi: '+e.message);}};window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(this.cfg.theme==='system')this.apply();});this.apply();drawSample();}
};

/* v3.15 — idle / resume and bounded read tasks. No writes to Excel. */
const Stability={key:'t17timeline_stability_v315',defaults:{idle:true,idleMinutes:10,background:'pause',resume:true,stopAnimation:true,worker:true,timeout:30,cull:true},cfg:null,lastActivity:Date.now(),lastTick:Date.now(),state:'ACTIVE',lastBgCheck:0,failures:0,retryAt:0,readLease:null,activeRead:null,metrics:{renderMs:0,rendered:0,readMs:0,worker:'—',lag:0},
 normalize(x){const c={...this.defaults};if(!x||typeof x!=='object')return c;for(const k of Object.keys(c))if(typeof c[k]==='boolean'&&typeof x[k]==='boolean')c[k]=x[k];if([5,10,15,30,60].includes(x.idleMinutes))c.idleMinutes=x.idleMinutes;if(['normal','slow','pause'].includes(x.background))c.background=x.background;if([15,30,60,120].includes(x.timeout))c.timeout=x.timeout;return c;},
 save(){if(!Store.readOnly&&Instance.owner)try{localStorage.setItem(this.key,JSON.stringify(this.cfg));}catch{}},
 policy(){return this.cfg||this.defaults;},
 resting(){return document.hidden||this.state==='IDLE';},
 allowAuto(){if(this.retryAt>Date.now()||this.readLease)return false;if(!this.resting())return true;const c=this.policy();if(c.background==='pause')return false;if(c.background==='slow'&&Date.now()-this.lastBgCheck<600000)return false;this.lastBgCheck=Date.now();return true;},
 async verifyOwner(){if(!Instance.owner||Store.readOnly)return false;let timer;const o=await Promise.race([Instance.readLock(),new Promise(r=>{timer=setTimeout(()=>r(null),5000);})]).finally(()=>clearTimeout(timer));if(o&&o.id!==Instance.id){Instance.lost();return false;}if(!o){Instance.lost();return false;}return true;},
 async wake(reason){if(this.resuming||document.hidden)return;this.resuming=true;this.state='RESUMING';this.paint();try{if(Instance.settled&&Instance.owner&&!Store.readOnly){if(!await this.verifyOwner())return;}Timeline._rc={};if(Timeline.vp)Timeline.scheduleVisible();if(this.policy().resume&&ExcelSourceManager.config?.auto&&ExcelSourceManager.config.mode!=='manual'&&!ExcelSourceManager.pending&&!ExcelSourceManager.busy&&!Editor.isDirty()&&Instance.owner&&!Store.readOnly&&this.retryAt<=Date.now())await ExcelSourceManager.sync(false);}catch(e){console.warn('Resume',e);}finally{this.state='ACTIVE';this.lastActivity=Date.now();this.resuming=false;this.paint();}},
 activity(){const was=this.state==='IDLE';this.lastActivity=Date.now();if(was&&!document.hidden)this.wake('activity');},
 tick(){const now=Date.now(),gap=now-this.lastTick;this.lastTick=now;this.metrics.lag=Math.max(0,gap-5000);if(gap>20000&&!document.hidden&&!this.resuming){this.wake('sleep/timer gap');return;}if(this.policy().idle&&!document.hidden&&this.state==='ACTIVE'&&now-this.lastActivity>=this.policy().idleMinutes*60000)this.enterIdle();this.paint();},
 enterIdle(){this.state='IDLE';this.lastBgCheck=Date.now();clearTimeout(Timeline._refineT);Timeline._refineT=null;clearTimeout(Timeline.hoverTimer);Timeline.hideQuickbar();if(Store.dirty&&!Store.readOnly)Store.flush();this.paint();},
 paint(){if(typeof document==='undefined')return;document.body.classList.toggle('t17-idle',this.policy().stopAnimation&&(this.state==='IDLE'||document.hidden));const b=U.$('#perfState');if(b)b.textContent=document.hidden?'Nền':this.state==='IDLE'?'Idle':this.state==='RESUMING'?'Khôi phục…':'Active';const m=U.$('#perfMetrics');if(m&&U.$('#stabilityOverlay')?.classList.contains('open'))m.textContent=`${Data.notes.length} note · ${this.metrics.rendered} card đang vẽ\nRender gần nhất: ${this.metrics.renderMs.toFixed(1)} ms · Đọc Excel: ${this.metrics.readMs.toFixed(0)} ms\nWorker: ${this.metrics.worker} · ${ExcelSourceManager.busy?'Đang xử lý':'Rảnh'}\nLỗi liên tiếp: ${this.failures} · ${this.retryAt>Date.now()?'Thử lại sau '+Math.ceil((this.retryAt-Date.now())/1000)+'s':'Không backoff'}\nĐộ trễ timer gần nhất: ${Math.round(this.metrics.lag)} ms (bao gồm sleep / throttling)${this.readLease&&!this.activeRead?'\nĐang chờ API đọc cũ thực sự kết thúc; không mở thêm tác vụ đọc.':''}`;const c=U.$('#perfCancel');if(c)c.disabled=!this.activeRead;},
 init(){if(this.cfg)return;try{this.cfg=this.normalize(JSON.parse(localStorage.getItem(this.key)||'null'));}catch{this.cfg=this.normalize();}const b=document.createElement('button');b.id='btnStability';b.className='btn';b.textContent='Hiệu năng & ổn định';U.$('#displayMenu').append(b);const top=document.createElement('button');top.className='btn';top.id='stabilityTop';top.textContent='Hiệu năng';U.$('.topbar').append(top);const pill=document.createElement('span');pill.id='perfState';pill.className='perf-state';U.$('.topbar').append(pill);const ov=document.createElement('div');ov.id='stabilityOverlay';ov.className='modal-overlay';ov.innerHTML=`<div class="modal ta-modal" style="height:min(670px,90vh)"><div class="modal-head"><strong>Performance & Stability · v3.15</strong><span class="spacer"></span><button class="btn" id="perfClose">Đóng</button></div><div class="ta-body" id="perfControls"><label class="ta-check"><input type="checkbox" data-perf="idle">Nghỉ thông minh khi không thao tác</label><div class="ta-grid"><label>Sau bao lâu<select data-perf="idleMinutes">${[5,10,15,30,60].map(x=>`<option value="${x}">${x} phút</option>`).join('')}</select></label><label>Đồng bộ khi chạy nền / Idle<select data-perf="background"><option value="normal">Bình thường</option><option value="slow">Tối đa 1 lần / 10 phút</option><option value="pause">Tạm dừng</option></select></label><label>Timeout đọc / parse Excel<select data-perf="timeout">${[15,30,60,120].map(x=>`<option value="${x}">${x} giây</option>`).join('')}</select></label></div>${[['resume','Kiểm tra nguồn tự động khi quay lại (nếu đã bật Định kỳ)'],['stopAnimation','Tắt hiệu ứng khi Idle / chạy nền'],['worker','Phân tích Excel bằng Worker offline'],['cull','Giảm render card và lưới ngoài vùng nhìn theo chiều dọc']].map(([k,l])=>`<label class="ta-check"><input type="checkbox" data-perf="${k}">${l}</label>`).join('')}<h3>Chẩn đoán phiên hiện tại</h3><pre id="perfMetrics" style="white-space:pre-wrap"></pre><div class="ta-actions"><button class="btn" id="perfCancel">Hủy đọc Excel Live</button><button class="btn" id="perfReset">Mặc định</button></div><p class="muted">Không tự reload / không xóa note. Heartbeat single-instance tiếp tục chạy. Worker có thể hủy; API đọc file Native không có API hủy, app sẽ chờ lần đọc cũ kết thúc trước khi đọc lại. Không hủy commit đang ghi. Chẩn đoán timer không phải watchdog độc lập.</p></div></div>`;document.body.append(ov);const draw=()=>{for(const el of U.$('#perfControls').querySelectorAll('[data-perf]'))if(el.type==='checkbox')el.checked=this.cfg[el.dataset.perf];else el.value=this.cfg[el.dataset.perf];this.paint();};b.onclick=top.onclick=()=>{ov.classList.add('open');draw();};U.$('#perfClose').onclick=()=>ov.classList.remove('open');ov.onclick=e=>{if(e.target===ov)ov.classList.remove('open');};U.$('#perfControls').onchange=e=>{const el=e.target,k=el.dataset.perf;if(!k)return;this.cfg=this.normalize({...this.cfg,[k]:el.type==='checkbox'?el.checked:['timeout','idleMinutes'].includes(k)?Number(el.value):el.value});this.save();if(!this.cfg.idle&&this.state==='IDLE')this.wake('setting');Timeline.scheduleVisible();draw();};U.$('#perfReset').onclick=()=>{this.cfg=this.normalize();this.save();draw();Timeline.scheduleVisible();};U.$('#perfCancel').onclick=()=>this.activeRead?.abort();for(const k of ['pointerdown','keydown','wheel','touchstart'])document.addEventListener(k,()=>this.activity(),{passive:true,capture:true});let moveAt=0;document.addEventListener('pointermove',()=>{if(Date.now()-moveAt>1000){moveAt=Date.now();this.activity();}},{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden){this.lastBgCheck=Date.now();if(Store.dirty&&!Store.readOnly)Store.flush();clearTimeout(Timeline._refineT);Timeline._refineT=null;this.paint();}else this.wake('visible');});window.addEventListener('focus',()=>{if(this.state==='IDLE'||Date.now()-this.lastTick>20000)this.wake('focus');});this.timer=setInterval(()=>this.tick(),5000);draw();}
};
const ExcelWorker={
 supported(){return typeof document!=='undefined'&&typeof Worker==='function'&&typeof Blob==='function'&&typeof URL.createObjectURL==='function'&&!!document.getElementById('sheetjs-bundle');},
 async run(bytes,mode,config,signal){if(signal?.aborted)throw Error('Đã hủy đọc Excel');const source=document.getElementById('sheetjs-bundle').textContent+'\n'+WORKER_CORE;let url,worker;try{url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));worker=new Worker(url);}catch(e){if(url)URL.revokeObjectURL(url);throw Error('Không tạo được Worker; có thể tắt Worker trong Hiệu năng để dùng luồng chính. '+e.message);}return new Promise((resolve,reject)=>{let done=false;const finish=(err,res)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);worker.terminate();URL.revokeObjectURL(url);err?reject(err):resolve(res);};const abort=()=>finish(Error('Đã hủy đọc Excel'));const timer=setTimeout(()=>finish(Error('Timeout Worker Excel')),Stability.policy().timeout*1000);signal?.addEventListener('abort',abort,{once:true});worker.onmessage=e=>{const d=e.data;if(d?.ok)finish(null,d.result);else finish(Error(d?.error||'Worker lỗi'));};worker.onerror=e=>finish(Error('Worker Excel: '+e.message));worker.onmessageerror=()=>finish(Error('Không nhận được kết quả Worker'));try{let a=bytes instanceof ArrayBuffer?bytes:Uint8Array.from(new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength)).buffer;worker.postMessage({bytes:a,mode,config,fields:mode==='ordinary'?Data.fieldDefs:[]},[a]);}catch(e){finish(e);}if(signal?.aborted)abort();});},
 async live(bytes,c,signal){if(signal?.aborted)throw Error('Đã hủy đọc Excel');if(Stability.policy().worker&&this.supported()){Stability.metrics.worker='Live Worker';return this.run(bytes,'live',c,signal);}Stability.metrics.worker='Luồng chính (fallback / tắt)';return HDCPAdapter.parse(XLSX.read(bytes,{type:'array',cellDates:false,cellFormula:true,cellHTML:false,sheetStubs:true}),c);}
};
// Bounded live reader: timeout/cancel never commits a late result. Keep physical-read lease
// until unresolved native calls settle, so a timeout cannot create overlapping native reads.
const readBeforeStability=ExcelSnapshotReader.read.bind(ExcelSnapshotReader);ExcelSnapshotReader.read=async function(manager,force){if(Stability.readLease)throw Error('Lần đọc trước chưa kết thúc; chờ API hệ thống');const ctl=new AbortController(),start=performance.now();Stability.activeRead=ctl;const work=Promise.resolve().then(()=>readBeforeStability(manager,force,ctl.signal));Stability.readLease=work;work.then(()=>{if(Stability.readLease===work)Stability.readLease=null;},()=>{if(Stability.readLease===work)Stability.readLease=null;});let t;try{return await Promise.race([work,new Promise((_,reject)=>{ctl.signal.addEventListener('abort',()=>reject(Error('Đã hủy hoặc quá thời gian đọc Excel; giữ snapshot cũ')),{once:true});t=setTimeout(()=>ctl.abort(),Stability.policy().timeout*1000);})]);}finally{clearTimeout(t);Stability.activeRead=null;Stability.metrics.readMs=performance.now()-start;Stability.paint();}};
const syncBeforeStability=ExcelSourceManager.sync.bind(ExcelSourceManager);ExcelSourceManager.sync=async function(force=false,preview=false){if(!force&&!preview&&Stability.cfg&&!Stability.allowAuto())return;if(this.busy||this.pending||!this.config||Store.readOnly||!Instance.owner)return;await syncBeforeStability(force,preview);if(this.status.startsWith('Không cập nhật')){Stability.failures=Math.min(10,Stability.failures+1);Stability.retryAt=Date.now()+Math.min(900000,Math.max(30000,(Number(this.config?.interval)||5)*60000)*2**(Stability.failures-1));}else if(this.status==='Không đổi'||this.status==='Đã đồng bộ'||this.pending){Stability.failures=0;Stability.retryAt=0;}Stability.paint();};
// No background timer multiplication; same scheduler calls guarded sync. Manual retry bypasses backoff.
const oldScheduleStability=ExcelSourceManager.schedule.bind(ExcelSourceManager);ExcelSourceManager.schedule=function(){clearInterval(this.timer);this.timer=null;return oldScheduleStability();};
const oldSelectStability=ExcelSourceManager.select.bind(ExcelSourceManager);ExcelSourceManager.select=function(...a){Stability.retryAt=0;Stability.failures=0;return oldSelectStability(...a);};
// Avoid rebuilding large hidden Excel preview tables on every no-change poll.
const renderExcelBeforeStability=ExcelSourceManager.render.bind(ExcelSourceManager);ExcelSourceManager.render=function(){const ov=U.$('#excelLiveOverlay');if(ov&&!ov.classList.contains('open')&&!this.pending){const b=U.$('#excelLiveTop');if(b)b.title=this.status;return;}return renderExcelBeforeStability();};
const buildExcelBeforeStability=ExcelSourceManager.build.bind(ExcelSourceManager);ExcelSourceManager.build=function(){buildExcelBeforeStability();for(const id of ['excelLiveBtn','excelLiveTop']){const b=U.$('#'+id);b.onclick=()=>{U.$('#excelLiveOverlay').classList.add('open');this.render();};}};
const renderBeforeStability=Timeline.renderVisible.bind(Timeline);Timeline.renderVisible=function(){if(document.hidden){this._needsRender=true;return;}const t=performance.now();try{return renderBeforeStability();}finally{this._needsRender=false;Stability.metrics.renderMs=performance.now()-t;Stability.metrics.rendered=this.world?.querySelectorAll('.note-card').length||0;Stability.paint();}};
const refineBeforeStability=Timeline.scheduleRefine.bind(Timeline);Timeline.scheduleRefine=function(){if(Stability.cfg&&Stability.resting())return;return refineBeforeStability();};
// Rule cache only skips unchanged complete input, never skips changes. No per-rule incremental claim.
const evaluateBeforeStability=RuleEngine.evaluate.bind(RuleEngine);RuleEngine.evaluate=function(){const sig=JSON.stringify([Data.notes.map(n=>[n.id,n.title,n.date_tag,n.tags,n.group,n.fields,!!n.excel,n.excel?.syncStatus,n.excel?.sourceId,n.excel?.packageKey,n.excel?.submissionKey,n.excel?.packageType]),Data.relations,Data.rules,Data.ruleSettings]);if(this._stableSignature===sig)return;evaluateBeforeStability();this._stableSignature=sig;};
// Heartbeat: avoid overlapping asynchronous native checks; verify ownership before writing after sleep.
Instance.startBeat=function(){clearInterval(this.timer);this.timer=setInterval(async()=>{if(!this.owner||this._beatBusy)return;this._beatBusy=true;try{const o=await this.readLock();if(!this.owner)return;if(!o||o.id!==this.id){this.lost();return;}await this.writeLock();}finally{this._beatBusy=false;}},this.beat);};

const WORKER_CORE=/*@worker:core*/"";

const profileBeforeTheme=Timeline.displayProfile.bind(Timeline);Timeline.displayProfile=function(){const p=profileBeforeTheme();if(!Appearance.active())return p;const c=Appearance.cfg,mini=c.detail==='mini',compact=c.detail==='compact';return {...p,meta:!mini&&(p.meta||(c.detail==='full'&&p.h>=48))&&(c.showDate||c.showMeta),content:c.showContent&&!mini&&!compact?p.content:0,tags:c.showTags&&!mini?p.tags:0};};
const minLaneBeforeTheme=Timeline.minLaneGap.bind(Timeline);Timeline.minLaneGap=function(p=this.displayProfile()){return Appearance.active()?p.h+(this.showNodeTags&&p.tags?20:0)+Appearance.cfg.laneSpacing:minLaneBeforeTheme(p);};
const ordinaryBeforeWorker=IO.importXlsx.bind(IO);IO.importXlsx=async function(file){if(!Stability.policy().worker||typeof document==='undefined'||!ExcelWorker.supported())return ordinaryBeforeWorker(file);if(file.size>50*1024*1024)return {notes:[],errors:['File vượt 50 MB'],totalRows:0};const start=performance.now();try{const bytes=await file.arrayBuffer();Stability.metrics.worker='Import Worker';const result=await ExcelWorker.run(bytes,'ordinary',null);return result;}catch(e){return {notes:[],errors:['Không đọc được Excel: '+e.message],totalRows:0};}finally{Stability.metrics.readMs=performance.now()-start;Stability.paint();}};
const initAppearanceApp=App.init.bind(App);App.init=function(){initAppearanceApp();Appearance.init();Stability.init();};

/*@include:portable*/
/*@include:timeui*/
/*@include:entity*/
/*@include:stage*/
/*@include:model*/
/*@include:views*/
/*@include:timeline2*/
/*@include:schedule*/
 globalThis.__T17={Sched,Sim,PLHDAdapter,PlhdReport,Narrative,TimelineX,UiScale,ExcelReview,ColorPicker,Views,Stage,Entity,TimeCore,TimeMigration,TimeUI,Portable,Appearance,Stability,ExcelWorker,EventsAdapter,ExcelText,ExcelFolder,CardSettings,HDCPAdapter,SyncPlanner,ExcelSourceManager,ExcelSnapshotReader,SyncCommitter,SyncLog,U,Data,IO,Editor,Detail,PanelUI,TagManager,RelationManager,Browse,Timeline,RuleEngine,RuleManager,Fields,FieldManager,App,Store,Instance};
(async()=>{try{await Store.init();}catch(e){console.error("Store.init",e);Store.mode="local";}App.init();Store.afterInit();globalThis.__T17.ready=true;Instance.acquire().then(()=>ExcelSourceManager.init()).catch(e=>{console.error(e);Instance.settled=true;});})();
})();
