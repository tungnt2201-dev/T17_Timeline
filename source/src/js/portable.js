/* ========================= v3.15 Portable (Neutralino / Windows EXE) =========================
   Bổ sung cho bản đóng gói, không thay đổi dữ liệu note:
   • Cấu hình tách file trong data\ (preferences / theme_settings / performance_settings / excel_sources / session)
     + cache\excel_snapshot.json; ghi kiểu atomic (file tạm → kiểm tra → thay thế), không còn phụ thuộc LocalStorage.
   • Atomic Save cho t17_data.json: kiểm tra lại file tạm, giữ t17_data.json.prev (bản tốt trước đó).
   • Thư mục dữ liệu: data\ cạnh EXE; chỉ dùng AppData / thư mục khác sau khi người dùng đồng ý.
   • Dữ liệu & sao lưu: xem / tạo / khôi phục backup, chọn số bản giữ lại, Export / Import Workspace.
   • Chặn điều hướng WebView ra ngoài; mở web bằng trình duyệt hệ thống.
   • Theme: thêm bộ theme tối giản / hiện đại, nhận diện nền tối theo độ sáng, sửa các vùng chưa theo theme.
*/
const Portable={
 version:'3.16',
 /* ---------- Atomic write ---------- */
 async writeAtomic(path,text,{json=true,keepPrev=false}={}){
  const fs=Store.fs(),tmp=`${path}.tmp-${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}`;
  if(json)JSON.parse(text);                                   /* 1–2: nội dung mới phải là JSON hợp lệ */
  try{
   await fs.writeFile(tmp,text);                              /* 3: ghi file tạm cùng thư mục */
   const back=await fs.readFile(tmp);                          /* 4: đọc lại và so khớp */
   if(back!==text)throw Error('File tạm không khớp nội dung vừa ghi');
   if(keepPrev&&await Store.exists(path)){try{await fs.copy(path,path+'.prev');}catch{try{await fs.remove(path+'.prev');await fs.copy(path,path+'.prev');}catch(e){console.warn('Không giữ được .prev',e);}}}
   await fs.move(tmp,path);                                    /* 5: thay thế bằng rename (MoveFileEx REPLACE_EXISTING) */
  }catch(e){try{await fs.remove(tmp);}catch{}throw e;}
 },
 /* ---------- Cấu hình tách file ---------- */
 files:{
  'preferences.json':k=>true,
  'theme_settings.json':k=>k==='ls:t17timeline_appearance_v315',
  'performance_settings.json':k=>k==='ls:t17timeline_stability_v315'||k==='backupKeep'||k==='backupEvery',
  'excel_sources.json':k=>k==='ls:t17timeline_excel_source_v1',
  'session.json':k=>k.startsWith('session:'),
  'cache/excel_snapshot.json':k=>k==='ls:t17timeline_excel_source_v1_snapshot'
 },
 route(k){const names=Object.keys(this.files);for(const f of names.slice(1))if(this.files[f](k))return f;return names[0];},
 written:{},prefTimer:null,prefWriting:null,
 async loadPrefs(){
  const fs=Store.fs(),dir=Store.dir;Store.prefs={};let found=false;
  try{await Store.mkdirp(dir+'/cache');}catch{}
  for(const f of Object.keys(this.files)){try{const o=JSON.parse(await fs.readFile(`${dir}/${f}`));if(o&&typeof o==='object'){Object.assign(Store.prefs,o);this.written[f]=JSON.stringify(o);found=true;}}catch{}}
  if(!found){/* chuyển từ ui_prefs.json của v3.13–v3.15 */
   try{const o=JSON.parse(await fs.readFile(`${dir}/ui_prefs.json`));if(o&&typeof o==='object'){Store.prefs=o;await this.flushPrefs(true);try{await fs.move(`${dir}/ui_prefs.json`,`${dir}/ui_prefs.migrated.json`);}catch{}}}catch{}
  }
  Store.prefFile='';/* chặn đường ghi thẳng cũ; mọi lần lưu đi qua Portable.flushPrefs */
 },
 schedulePrefs(){if(Store.mode!=='file')return;clearTimeout(this.prefTimer);this.prefTimer=setTimeout(()=>this.flushPrefs(),400);},
 async flushPrefs(force=false){
  clearTimeout(this.prefTimer);this.prefTimer=null;if(Store.mode!=='file'||!Store.dir)return;
  if(this.prefWriting){await this.prefWriting;}
  const run=async()=>{const groups={};for(const f of Object.keys(this.files))groups[f]={};for(const [k,v] of Object.entries(Store.prefs))groups[this.route(k)][k]=v;
   for(const [f,o] of Object.entries(groups)){const txt=JSON.stringify(o,null,f.startsWith('cache/')?0:1);if(!force&&this.written[f]===txt)continue;if(!force&&!Object.keys(o).length&&this.written[f]===undefined)continue;
    try{await this.writeAtomic(`${Store.dir}/${f}`,txt);this.written[f]=txt;}catch(e){console.warn('Không lưu được cấu hình',f,e);Store.lastError='Cấu hình '+f+': '+(e?.message||e);}}};
  this.prefWriting=run().finally(()=>{this.prefWriting=null;});return this.prefWriting;
 },
 /* ---------- Thư mục dữ liệu: hỏi trước khi dùng nơi khác ---------- */
 async probeDir(d){await Store.mkdirp(d);await Store.mkdirp(d+'/backups');const probe=d+'/.write_test';await Store.fs().writeFile(probe,'ok');try{await Store.fs().remove(probe);}catch{}return true;},
 async setupDir(){
  const S=Store,exeData=globalThis.NL_PATH?S.absPath(NL_PATH)+'/data':'';let appData='';
  try{appData=S.trimSlash(await Neutralino.os.getPath('data'))+'/T17Timeline';}catch{}
  const use=d=>{S.dir=d;S.file=d+'/t17_data.json';S.backupDir=d+'/backups';S.lockFile=d+'/.t17.lock';};
  if(exeData){try{await this.probeDir(exeData);use(exeData);S.dataLocation='portable';return;}catch(e){console.warn('Không ghi được data cạnh EXE',e);}}
  /* Không ghi được cạnh EXE: dùng lựa chọn người dùng đã đồng ý trước đây (nếu cùng thư mục EXE) */
  const pointer=appData?appData+'/portable_location.json':'';let saved=null;
  try{saved=JSON.parse(await S.fs().readFile(pointer));}catch{}
  if(saved?.exeDir===exeData&&saved.dataDir){try{await this.probeDir(saved.dataDir);use(saved.dataDir);S.dataLocation=saved.dataDir===appData+'/data'?'appdata':'custom';return;}catch{}}
  const show=S.displayPath(exeData||'(không xác định)');
  for(;;){
   const ok=confirm(`Không có quyền ghi vào thư mục dữ liệu cạnh file EXE:\n${show}\n\nOK: dùng thư mục AppData của tài khoản Windows:\n${S.displayPath(appData+'/data')}\n\nCancel: tự chọn thư mục dữ liệu khác.`);
   let target='';
   if(ok)target=appData+'/data';
   else{try{target=await Neutralino.os.showFolderDialog('Chọn thư mục lưu dữ liệu T17 Timeline');}catch{}if(!target){if(confirm('Chưa chọn thư mục. Thoát app?\n(OK: thoát · Cancel: hỏi lại)')){try{await Neutralino.app.exit();}catch{}throw Error('Người dùng chưa chọn thư mục dữ liệu');}continue;}target=S.absPath(target);}
   try{await this.probeDir(target);use(target);S.dataLocation=ok?'appdata':'custom';
    try{await S.mkdirp(appData);await this.writeAtomic(pointer,JSON.stringify({exeDir:exeData,dataDir:target,chosenAt:new Date().toISOString()}));}catch{}
    return;}
   catch(e){alert(`Không ghi được vào:\n${S.displayPath(target)}\n\n${e?.message||e}`);}
  }
 },
 /* ---------- Sao lưu ---------- */
 backupKinds:['t17_data_','before_reset_','before_normal_import_','before_json_import_','before_restore_','before_workspace_','t17_data_corrupt_'],
 async listAllBackups(){try{const ents=await Store.fs().readDirectory(Store.backupDir);const out=[];for(const e of ents){if(e.type!=='FILE'||!/\.json$/i.test(e.entry))continue;let size=0,mtime=0;try{const st=await Store.fs().getStats(`${Store.backupDir}/${e.entry}`);size=st.size;mtime=st.modifiedAt;}catch{}out.push({name:e.entry,size,mtime});}return out.sort((a,b)=>b.mtime-a.mtime||b.name.localeCompare(a.name));}catch{return [];}},
 async pruneExtra(){const list=await this.listAllBackups();for(const k of this.backupKinds.slice(1)){const of=list.filter(x=>x.name.startsWith(k)&&k!=='t17_data_corrupt_');for(const x of of.slice(20)){try{await Store.fs().remove(`${Store.backupDir}/${x.name}`);}catch{}}}},
 async snapshotBefore(kind){if(Store.mode!=='file')return '';const dst=`${Store.backupDir}/${kind}${Store.stamp()}.json`;await this.writeAtomic(dst,Data.serialize());this.pruneExtra();return dst;},
 async restore(name){
  if(Store.mode!=='file')return;
  if(!Instance.owner||(Store.readOnly&&!Store.corruptReadOnly))return U.toast('Cửa sổ này đang ở chế độ chỉ xem');
  if(Editor.isDirty?.()&&!confirm('Edit panel còn thay đổi chưa lưu. Vẫn khôi phục?'))return;
  let raw;try{raw=await Store.fs().readFile(`${Store.backupDir}/${name}`);const o=JSON.parse(raw);if(!o||!(Array.isArray(o)||Array.isArray(o.notes)))throw Error('Không phải database T17 (thiếu notes)');}catch(e){return alert('Bản sao lưu không hợp lệ: '+(e?.message||e));}
  const n=(()=>{try{const o=JSON.parse(raw);return (Array.isArray(o)?o:o.notes).length;}catch{return '?';}})();
  if(!confirm(`Khôi phục database từ:\n${name}\n(${n} note)\n\nDatabase hiện tại sẽ được sao lưu thành before_restore_… trước khi thay thế. App sẽ tải lại.`))return;
  try{
   if(!Store.corruptReadOnly){await Store.flushAll();await this.snapshotBefore('before_restore_');}
   else{try{await Store.fs().copy(Store.file,`${Store.backupDir}/before_restore_${Store.stamp()}.json`);}catch{}}
   Store.readOnly=true;clearTimeout(Store.timer);Store.dirty=false;Store.queued=null;/* chặn mọi lần tự lưu dữ liệu cũ */
   await this.writeAtomic(Store.file,raw,{keepPrev:true});await this.flushPrefs();await Instance.release();
   location.reload();
  }catch(e){alert('Khôi phục thất bại, database cũ giữ nguyên:\n'+(e?.message||e));Store.readOnly=!!Store.corruptReadOnly;Store.setPill('error');}
 },
 /* ---------- Workspace (database + cấu hình + theme + nguồn Excel) ---------- */
 settingsKeys(){
  if(Store.mode==='file'){const out={};for(const [k,v] of Object.entries(Store.prefs)){if(k.startsWith('session:')||k==='lastExportDir'||k.endsWith('_snapshot'))continue;out[k]=v;}return out;}
  const out={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!/^t17(timeline)?_/.test(k)||k===Data.KEY||k===Data.OLD_KEY||k.startsWith('t17timeline_instance')||/backup|_snapshot$/.test(k))continue;if(k==='t17_cardBounds_v315'){try{out.cardBoundsV315=JSON.parse(localStorage.getItem(k));}catch{}continue;}out['ls:'+k]=localStorage.getItem(k);}}catch{}return out;
 },
 async exportWorkspace(){
  await Store.flushAll?.();await this.flushPrefs();
  const ws={format:'T17WorkspaceV1',app:'T17 Timeline',version:this.version,exported_at:new Date().toISOString(),source:Store.mode==='file'?'exe':'html',data:JSON.parse(Data.serialize()),settings:this.settingsKeys(),note:'Không chứa quyền truy cập file, handle hay dữ liệu xác thực của WebView. Đường dẫn Excel tuyệt đối có thể cần liên kết lại trên máy mới.'};
  U.downloadBlob(new Blob([JSON.stringify(ws,null,1)],{type:'application/json'}),`T17-workspace-${Store.stamp()}.json`);
 },
 async importWorkspace(file){
  if(Store.readOnly||!Instance.owner)return U.toast('Cửa sổ này đang ở chế độ chỉ xem');
  let ws;try{if(file.size>200*1024*1024)throw Error('File quá lớn');ws=JSON.parse((await file.text()).replace(/^\uFEFF/,''));if(ws?.format!=='T17WorkspaceV1'||!ws.data||!Array.isArray(ws.data.notes))throw Error('Không phải file Workspace T17 (format T17WorkspaceV1)');}catch(e){return alert('Import Workspace lỗi: '+(e?.message||e));}
  const s=ws.settings&&typeof ws.settings==='object'?ws.settings:{};
  if(!confirm(`Import Workspace (${ws.source||'?'} · ${ws.exported_at||''}):\n• ${ws.data.notes.length} note, ${ws.data.relations?.length||0} quan hệ, ${ws.data.rules?.length||0} rule\n• ${Object.keys(s).length} mục cấu hình (theme, hiệu năng, nguồn Excel, hiển thị)\n\nDatabase và cấu hình hiện tại sẽ được THAY THẾ (đã sao lưu trước). App sẽ tải lại. Nguồn Excel có đường dẫn không còn tồn tại cần “Liên kết / chọn lại Excel”.`))return;
  const raw=JSON.stringify(ws.data);const allowed=k=>/^ls:t17(timeline)?_[A-Za-z0-9_]+$/.test(k)&&!/instance|_snapshot$|backup/.test(k)||['cardBoundsV315','backupKeep','backupEvery'].includes(k);
  try{
   if(Store.mode==='file'){await Store.flushAll();await this.snapshotBefore('before_workspace_');Store.readOnly=true;clearTimeout(Store.timer);Store.dirty=false;Store.queued=null;
    await this.writeAtomic(Store.file,raw,{keepPrev:true});for(const [k,v] of Object.entries(s))if(allowed(k))Store.prefs[k]=v;delete Store.prefs['ls:t17timeline_excel_source_v1_snapshot'];await this.flushPrefs();await Instance.release();}
   else{const old=Data.serialize();U.downloadBlob(new Blob([old],{type:'application/json'}),'t17-before-workspace-'+Date.now()+'.json');Store.readOnly=true;localStorage.setItem(Data.KEY,raw);for(const [k,v] of Object.entries(s)){if(!allowed(k))continue;if(k==='cardBoundsV315')localStorage.setItem('t17_cardBounds_v315',JSON.stringify(v));else if(k.startsWith('ls:'))localStorage.setItem(k.slice(3),String(v));}localStorage.removeItem('t17timeline_excel_source_v1_snapshot');await Instance.release();}
   location.reload();
  }catch(e){Store.readOnly=false;alert('Import Workspace thất bại; dữ liệu cũ giữ nguyên:\n'+(e?.message||e));}
 },
 /* Cửa sổ: vị trí / kích thước / phóng to do Neutralino tự lưu (modes.window.useSavedState → .tmp\window_state.config.json cạnh EXE). */
 /* ---------- Điều hướng an toàn ---------- */
 guardNavigation(){
  document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a)return;const h=a.getAttribute('href')||'';if(h.startsWith('#')||h.startsWith('blob:')&&a.hasAttribute('download'))return;if(!Store.native&&!/^javascript:/i.test(h))return;e.preventDefault();if(/^javascript:/i.test(h))return;U.openLink(h);},true);
  if(Store.native){const open=window.open;window.open=function(url,...rest){const s=String(url||'');if(!s||s.startsWith('blob:')||s==='about:blank')return open.call(window,url,...rest);U.openLink(s);return null;};}
 },
 /* ---------- Giao diện dữ liệu & sao lưu ---------- */
 fmtSize(n){return n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';},
 buildDataPanel(){
  const ov=document.createElement('div');ov.id='dataCenterOverlay';ov.className='modal-overlay';
  ov.innerHTML=`<div class="modal ta-modal dc-modal"><div class="modal-head"><strong>Dữ liệu &amp; sao lưu · T17 Timeline v3.16</strong><span class="spacer"></span><button class="btn" id="dcClose">Đóng</button></div><div class="ta-body" id="dcBody"></div></div>`;
  document.body.append(ov);U.$('#dcClose').onclick=()=>ov.classList.remove('open');ov.onclick=e=>{if(e.target===ov)ov.classList.remove('open');};
  ov.addEventListener('click',async e=>{const b=e.target.closest('button[data-dc]');if(!b)return;const a=b.dataset.dc;
   if(a==='open')Store.openDataFolder();if(a==='openBackups')U.openNative(Store.displayPath(Store.backupDir));
   if(a==='backup'){await Store.backupNow();this.renderDataPanel();}
   if(a==='restore')await this.restore(b.dataset.name);
   if(a==='forgetAll'||a==='forgetExcel'){U.$('#dataCenterOverlay').classList.remove('open');await ExcelSourceManager.forget(a==='forgetAll'?'all':'excel');return;}
   if(a==='wsExport')this.exportWorkspace();if(a==='wsImport')U.$('#dcWsFile').click();
   if(a==='json')IO.exportJson();
   if(a==='copy'){const p=Store.displayPath(Store.file);try{if(Store.native&&Neutralino.clipboard?.writeText)await Neutralino.clipboard.writeText(p);else await navigator.clipboard.writeText(p);U.toast('Đã sao chép đường dẫn');}catch{prompt('Đường dẫn database:',p);}}
  });
  ov.addEventListener('change',e=>{const el=e.target;if(el.id==='dcWsFile'){const f=el.files[0];el.value='';if(f)this.importWorkspace(f);}if(el.id==='dcKeep'){Store.keepBackups=Number(el.value);Store.prefSet('backupKeep',Store.keepBackups);Store.pruneBackups();}if(el.id==='dcEvery'){Store.backupEvery=Number(el.value)*60000;Store.prefSet('backupEvery',Number(el.value));}});
 },
 async renderDataPanel(){
  const body=U.$('#dcBody');if(!body)return;const S=Store,file=S.mode==='file';
  const loc={portable:'Portable – thư mục data cạnh file EXE',appdata:'AppData của tài khoản Windows (đã đồng ý)',custom:'Thư mục do người dùng chọn'}[S.dataLocation]||'';
  let html=`<h3>Nơi lưu database</h3><div class="dc-kv"><span>Chế độ</span><b>${file?'File JSON (bản EXE)':'LocalStorage của trình duyệt (bản HTML)'}</b>${file?`<span>Vị trí</span><b>${U.esc(loc)}</b><span>Database</span><code class="dc-path">${U.esc(S.displayPath(S.file))}</code><span>Sao lưu</span><code class="dc-path">${U.esc(S.displayPath(S.backupDir))}</code><span>Thư mục app</span><code class="dc-path">${U.esc(S.displayPath(S.appDir||''))}</code>`:''}<span>Lần lưu gần nhất</span><b>${S.lastSavedAt?S.lastSavedAt.toLocaleString('vi-VN'):'—'}</b><span>Trạng thái</span><b>${S.readOnly?'Chỉ xem':'Có quyền ghi'}${S.lastError?' · Lỗi: '+U.esc(S.lastError):''}</b><span>Dữ liệu</span><b>${Data.notes.length} note · ${Data.relations.length} quan hệ · ${Data.rules.length} rule · ${Data.fieldDefs.length} custom field</b></div>`;
  html+=`<div class="ta-actions">${file?'<button class="btn" data-dc="open">Mở thư mục dữ liệu</button><button class="btn" data-dc="copy">Sao chép đường dẫn</button>':''}<button class="btn" data-dc="json">Sao lưu ra JSON…</button></div>`;
  html+=`<h3>Quên dữ liệu hiện hữu (để nạp kho khác)</h3><p class="muted">Làm trống toàn bộ database đang mở: note, quan hệ, rule, đối tượng, loại đối tượng, danh mục loại hồ sơ, tường thuật, custom field và liên kết Excel. Không xóa workbook Excel. App tự sao lưu JSON trước khi xóa. Sau đó nạp kho khác bằng Import JSON, Import Workspace hoặc Excel Live.</p><div class="ta-actions"><button class="btn danger" data-dc="forgetAll">Quên toàn bộ dữ liệu…</button><button class="btn" data-dc="forgetExcel">Chỉ quên dữ liệu từ Excel…</button></div>`;
  html+=`<h3>Workspace (chuyển máy)</h3><p class="muted">Một file gồm database, theme, preset, hiệu năng, hiển thị và cấu hình nguồn Excel. Không chứa quyền truy cập file hay dữ liệu xác thực của WebView.</p><div class="ta-actions"><button class="btn" data-dc="wsExport">Export Workspace…</button><button class="btn" data-dc="wsImport">Import Workspace…</button><input type="file" id="dcWsFile" accept=".json" hidden></div>`;
  if(file){
   const list=await this.listAllBackups();
   html+=`<h3>Sao lưu tự động</h3><div class="ta-grid"><label>Giữ số bản tự động<select id="dcKeep">${[5,10,20,50,100].map(x=>`<option value="${x}" ${x===S.keepBackups?'selected':''}>${x} bản</option>`).join('')}</select></label><label>Chu kỳ sao lưu khi đang làm việc<select id="dcEvery">${[15,30,60,120].map(x=>`<option value="${x}" ${x*60000===S.backupEvery?'selected':''}>${x} phút</option>`).join('')}</select></label></div>
   <p class="muted">Tự động: lần lưu đầu mỗi phiên, định kỳ, trước import, đồng bộ Excel, xóa, gộp node, khôi phục và migration. Bản tốt trước đó luôn có ở <code>t17_data.json.prev</code>.</p>
   <div class="ta-actions"><button class="btn primary" data-dc="backup">Sao lưu ngay</button><button class="btn" data-dc="openBackups">Mở thư mục backups</button></div>
   <table class="dc-table"><thead><tr><th>Bản sao lưu</th><th>Thời điểm</th><th>Dung lượng</th><th></th></tr></thead><tbody>${list.map(x=>`<tr><td>${U.esc(x.name)}</td><td>${x.mtime?new Date(x.mtime).toLocaleString('vi-VN'):''}</td><td>${this.fmtSize(x.size)}</td><td>${/corrupt/.test(x.name)?'<span class="muted">bản hỏng</span>':`<button class="btn small" data-dc="restore" data-name="${U.esc(x.name)}">Khôi phục</button>`}</td></tr>`).join('')||'<tr><td colspan="4" class="muted">Chưa có bản sao lưu.</td></tr>'}</tbody></table>`;
  }
  html+=`<h3>Thông tin</h3><div class="dc-kv"><span>Phiên bản</span><b>T17 Timeline v3.16${document.querySelector('meta[name=t17-build]')?' · '+U.esc(document.querySelector('meta[name=t17-build]').content):''}</b><span>Runtime</span><b>${Store.native?`Neutralino ${U.esc(globalThis.NL_VERSION||'')} · client ${U.esc(globalThis.NL_CVERSION||'')} · ${U.esc(globalThis.NL_OS||'')}`:'Trình duyệt'}</b><span>SheetJS</span><b>${U.esc(globalThis.XLSX?.version||'—')}</b></div>`;
  body.innerHTML=html;
 },
 showDataPanel(){U.$('#dataCenterOverlay').classList.add('open');this.renderDataPanel();},
 /* ---------- Theme ---------- */
 quickMenu(){
  const m=document.createElement('div');m.className='menu';m.id='themeQuickMenu';document.body.append(m);
  const draw=()=>{const c=Appearance.cfg||{};m.innerHTML=`<div class="menu-label">Theme nhanh</div>${Object.entries(Appearance.themes).map(([k,v])=>`<button data-th="${k}" class="${c.enabled&&c.theme===k?'active':''}"><span class="th-swatch" style="background:${v[1]};border-color:${v[5]}"><i style="background:${v[6]}"></i></span>${U.esc(v[0])}</button>`).join('')}<button data-th="system" class="${c.enabled&&c.theme==='system'?'active':''}"><span class="th-swatch th-auto"></span>Theo hệ thống</button><hr><button data-th="__flat" class="${c.enabled&&c.style==='diamond'?'active':''}"><span class="th-swatch th-flat"><i></i></span>Timeline phẳng · hình thoi</button><button data-th="__off" class="${!c.enabled?'active':''}"><span class="th-swatch th-classic"></span>Giao diện gốc (tắt theme)</button><button data-th="__studio"><svg class="ic"><use href="#i-sliders"/></svg>Theme Studio…</button>`;};
  const btn=U.$('#appearanceTop');btn.onclick=e=>{e.stopPropagation();draw();const r=btn.getBoundingClientRect();m.classList.toggle('open');m.style.top=`${r.bottom+6}px`;m.style.left=`${Math.max(8,Math.min(r.left,innerWidth-m.offsetWidth-8))}px`;};
  document.addEventListener('click',e=>{if(!e.target.closest('#themeQuickMenu')&&!e.target.closest('#appearanceTop'))m.classList.remove('open');});
  m.addEventListener('click',e=>{const b=e.target.closest('button[data-th]');if(!b)return;const k=b.dataset.th;m.classList.remove('open');if(k==='__studio')return Appearance.show();if(k==='__flat'){Appearance.cfg=Appearance.normalize({...Appearance.cfg,enabled:true,theme:Appearance.isDark()?'slate':'clean',style:'diamond',policy:'hybrid',colorMode:'individual',shadow:false,detail:'compact'});Appearance.apply();return;}Appearance.cfg=Appearance.normalize(k==='__off'?{...Appearance.cfg,enabled:false}:{...Appearance.cfg,enabled:true,theme:k});Appearance.apply();});
 },
 luminance(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);},
 icons:{
  palette:'<circle cx="13.5" cy="6.5" r="1.2"/><circle cx="17.5" cy="10.5" r="1.2"/><circle cx="8.5" cy="7.5" r="1.2"/><circle cx="6.5" cy="12.5" r="1.2"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4c3 0 5.6-2.5 5.6-5.6C23 5.5 18 2 12 2z"/>',
  gauge:'<path d="M12 14l4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/><circle cx="12" cy="14" r="1.5"/>',
  archive:'<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>'
 },
 addIcons(){const defs=document.querySelector('svg defs');if(!defs)return;for(const [k,v] of Object.entries(this.icons)){if(document.getElementById('i-'+k))continue;const s=document.createElementNS('http://www.w3.org/2000/svg','symbol');s.id='i-'+k;s.setAttribute('viewBox','0 0 24 24');s.innerHTML=v;defs.append(s);}},
 tidyTopbar(){
  const bar=U.$('.topbar'),spacer=bar?.querySelector('.spacer');if(!bar||!spacer)return;
  const xl=U.$('#excelLiveTop');if(xl){xl.innerHTML='<svg class="ic"><use href="#i-sheet"/></svg>Excel Live';xl.classList.add('ghost');spacer.before(xl);}
  const th=U.$('#appearanceTop'),pf=U.$('#stabilityTop'),ps=U.$('#perfState'),pill=bar.querySelector('.save-pill');
  if(pf){pf.className='btn icon-btn ghost';pf.title='Hiệu năng & ổn định';pf.innerHTML='<svg class="ic"><use href="#i-gauge"/></svg>';}
  if(th){th.className='btn icon-btn ghost';th.title='Theme & giao diện';th.innerHTML='<svg class="ic"><use href="#i-palette"/></svg>';}
  const help=U.$('#btnHelp');
  if(pill&&ps)pill.after(ps);
  if(help){if(th)help.before(th);if(pf)help.before(pf);}
  if(pill&&!pill.dataset.dc){pill.dataset.dc='1';pill.style.cursor='pointer';pill.title+='\n(Bấm để mở Dữ liệu & sao lưu)';pill.addEventListener('click',()=>this.showDataPanel());}
 },
 init(){
  this.addIcons();
  if(!U.$('#btnDataCenter')){const b=document.createElement('button');b.id='btnDataCenter';b.innerHTML='<svg class="ic"><use href="#i-archive"/></svg>Dữ liệu &amp; sao lưu, Workspace…';const dm=U.$('#dataMenu');dm.insertBefore(b,dm.querySelector('.native-only')||null);b.onclick=()=>this.showDataPanel();}
  this.buildDataPanel();this.tidyTopbar();this.quickMenu();
  /* Chọn theme trong Studio khi Global đang tắt → tự bật Global để thấy thay đổi */
  U.$('#appearanceControls')?.addEventListener('change',e=>{if(e.target.dataset.setting==='theme'&&!Appearance.cfg.enabled){Appearance.cfg=Appearance.normalize({...Appearance.cfg,enabled:true});Appearance.apply();Appearance.drawControls();}});
  if(Store.mode==='file'){const k=Number(Store.prefGet('backupKeep'));if([5,10,20,50,100].includes(k))Store.keepBackups=k;const ev=Number(Store.prefGet('backupEvery'));if([15,30,60,120].includes(ev))Store.backupEvery=ev*60000;}
  if(Store.mode==='file'){Store.prefs['session:lastRun']={at:new Date().toISOString(),version:this.version,runtime:globalThis.NL_VERSION||'',dataDir:Store.displayPath(Store.dir)};this.schedulePrefs();}
 }
};

/* Store: nối các phần trên vào vòng đời lưu dữ liệu */
Store.setupDir=function(){return Portable.setupDir();};
Store.loadPrefs=async function(){
 await Portable.loadPrefs();
 const S=Storage.prototype,g=S.getItem,st=S.setItem,rm=S.removeItem,self=this,skip=k=>k===Data.KEY||k===Data.OLD_KEY||String(k).startsWith("t17timeline_instance");
 const mine=k=>String(k).startsWith("t17timeline_")&&!skip(k);
 S.getItem=function(k){if(this===localStorage&&mine(k)){const v=self.prefs["ls:"+k];return v===undefined?null:v;}return g.call(this,k);};
 S.setItem=function(k,v){if(this===localStorage&&mine(k)){self.prefs["ls:"+k]=String(v);self.savePrefs();return;}return st.call(this,k,v);};
 S.removeItem=function(k){if(this===localStorage&&mine(k)){delete self.prefs["ls:"+k];self.savePrefs();return;}return rm.call(this,k);};
};
Store.savePrefs=function(){Portable.schedulePrefs();};
Store.writeFileSafe=async function(raw){
 try{
  await this.maybeBackup();
  await Portable.writeAtomic(this.file,raw,{keepPrev:true});
  this.lastSavedAt=new Date();this.lastError="";this._errShown=false;if(!this.dirty)this.setPill("ok");return true;
 }catch(e){
  this.lastError=String(e?.message||e?.code||e);this.dirty=true;this.setPill("error");
  if(!this._errShown){this._errShown=true;alert(`Không ghi được file dữ liệu (database cũ vẫn nguyên vẹn):\n${this.displayPath(this.file)}\n\n${this.lastError}\n\nApp sẽ tự thử lại. Nên dùng Dữ liệu → Sao lưu ra JSON để phòng mất dữ liệu.`);}
  clearTimeout(this._retry);this._retry=setTimeout(()=>this.flush(),5000);return false;
 }
};
{const prune=Store.pruneBackups.bind(Store);Store.pruneBackups=async function(){await prune();await Portable.pruneExtra();};}
{const afterInit=Store.afterInit.bind(Store);Store.afterInit=function(){
 afterInit();
 if(this.missingWithBackup&&this.mode==='file'){const f=this.missingWithBackup;setTimeout(()=>{if(Data.notes.length)return;if(confirm(`Không thấy file database:\n${this.displayPath(this.file)}\n\nNhưng có bản sao lưu: ${f.split('/').pop()}\nKhôi phục bản này? (Cancel: bắt đầu database trống — bản sao lưu vẫn giữ nguyên)`)){const name=f.split('/').pop();if(f.startsWith(this.backupDir+'/'))Portable.restore(name);else(async()=>{try{const raw=await this.fs().readFile(f);JSON.parse(raw);this.readOnly=true;await Portable.writeAtomic(this.file,raw);await Instance.release();location.reload();}catch(e){this.readOnly=false;alert('Không khôi phục được: '+(e?.message||e));}})();}},500);}
};}
{const exitApp=Store.exitApp.bind(Store);Store.exitApp=async function(){
 if(this._exiting)return;
 if(this.native){try{await Promise.race([Portable.flushPrefs(),new Promise(r=>setTimeout(r,2500))]);}catch{}}
 /* Chờ lưu tối đa ~8 giây; nếu chưa xong thì hỏi */
 if(!this.readOnly&&this.dirty){const ok=await Promise.race([this.flushAll().then(()=>true,()=>false),new Promise(r=>setTimeout(()=>r(false),8000))]);if(!ok&&this.dirty&&!confirm('Chưa lưu xong dữ liệu (ổ đĩa chậm hoặc lỗi ghi). Vẫn thoát?'))return;}
 try{ExcelSourceManager.timer&&clearInterval(ExcelSourceManager.timer);Stability.activeRead?.abort();clearInterval(Stability.timer);}catch{}
 return exitApp();
};}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&Store.mode==='file')Portable.flushPrefs();});
/* Khóa ghi: nhận ra tiến trình cũ đã tắt (crash) ngay cả khi heartbeat còn mới — chỉ khi khóa do CÙNG MÁY tạo,
   để thư mục dữ liệu trên ổ mạng dùng chung không bị giành quyền nhầm từ máy khác. */
Instance.machine='';
Instance.procState=async function(pid){
 if(!pid||!Store.native)return {state:'unknown'};
 try{
  if(globalThis.NL_OS==='Windows'){const r=await Neutralino.os.execCommand(`tasklist /FI "PID eq ${Number(pid)}" /NH /FO CSV`);const out=String(r.stdOut||'');const m=out.match(/^"([^"]+)","(\d+)"/m);if(m&&m[2]===String(Number(pid)))return {state:'running',name:m[1].toLowerCase()};return r.exitCode===0?{state:'gone'}:{state:'unknown'};}
  const r=await Neutralino.os.execCommand(`ps -p ${Number(pid)} -o stat= -o comm=`),m=String(r.stdOut||'').trim().match(/^(\S+)\s+(.+)$/);if(m)return /^Z/.test(m[1])?{state:'gone'}:{state:'running',name:m[2].trim().toLowerCase()};return r.exitCode===1?{state:'gone'}:{state:'unknown'};
 }catch{return {state:'unknown'};}
};
{const writeLock=Instance.writeLock.bind(Instance);Instance.writeLock=async function(){
 if(Store.mode!=='file')return writeLock();
 const o={id:this.id,ts:Date.now(),pid:globalThis.NL_PID??null,machine:this.machine||'',app:'T17 Timeline v3.16'};
 try{await Store.fs().writeFile(Store.lockFile,JSON.stringify(o));}catch(e){console.warn('lock',e);}
};}
{const otherAlive=Instance.otherAlive.bind(Instance);Instance.otherAlive=async function(o){
 if(!o||o.id===this.id)return false;
 if(Store.mode==='file'&&Store.native&&o.pid&&o.machine&&this.machine&&o.machine===this.machine&&Number(o.pid)!==Number(globalThis.NL_PID)){
  const st=await this.procState(o.pid);
  if(st.state==='gone')return false;
  if(st.state==='running'){if(Date.now()-Number(o.ts||0)<this.stale)return true;const mine=await this.procState(globalThis.NL_PID);return mine.state!=='running'||st.name===mine.name;}
 }
 return otherAlive(o);
};}
{const acquire=Instance.acquire.bind(Instance);Instance.acquire=async function(){
 if(Store.native&&!this.machine){try{this.machine=String(await Neutralino.os.getEnv(globalThis.NL_OS==='Windows'?'COMPUTERNAME':'HOSTNAME')||'').slice(0,80);}catch{this.machine='';}}
 return acquire();
};}
/* Backup trước khi import JSON (Excel thường đã có backup riêng) */
{const apply=App.applyImport.bind(App);App.applyImport=async function(mode){const p=this._pendingImport;if(p?.res?.notes?.length&&p.label!=='Excel'&&Store.mode==='file'&&!Store.readOnly){try{await Portable.snapshotBefore('before_json_import_');}catch(e){if(!confirm('Không tạo được bản sao lưu trước khi import:\n'+(e?.message||e)+'\nVẫn import?'))return;}}return apply(mode);};}
{const build=ExcelSourceManager.build.bind(ExcelSourceManager);ExcelSourceManager.build=function(){const r=build();try{Portable.tidyTopbar();}catch(e){console.warn(e);}return r;};}
/* Excel Live: bảng kiểm không xuống dòng giữa ngày; Ngắt liên kết / xóa: lưu cấu hình ngay */
{const forget=ExcelSourceManager.forget.bind(ExcelSourceManager);ExcelSourceManager.forget=async function(mode){const r=await forget(mode);await Portable.flushPrefs();return r;};}
/* Theme: bộ theme mới (tối giản / hiện đại). Thứ tự mảng: tên, nền, panel, chữ, chữ phụ, viền, nhấn, nền nhẹ */
Object.assign(Appearance.themes,{
 minimal:['Minimal Light · tối giản','#fafafa','#ffffff','#18181b','#71717a','#e4e4e7','#18181b','#f4f4f5'],
 minimalDark:['Minimal Dark · tối giản','#0a0a0a','#141414','#ededed','#a1a1aa','#27272a','#fafafa','#1f1f1f'],
 modern:['Modern Indigo · hiện đại','#f5f6fb','#ffffff','#1e1b4b','#6b6f8e','#e0e3f0','#4f46e5','#eef0ff'],
 modernNight:['Modern Night · hiện đại','#0b1020','#121a2e','#e6eaf6','#97a3c2','#24304d','#7c8cff','#1a2440'],
 nord:['Nord Frost','#eceff4','#f8f9fb','#2e3440','#5e6b80','#d8dee9','#5e81ac','#e5e9f0'],
 teal:['Fresh Teal','#f3f8f7','#ffffff','#163331','#5f7a77','#d5e6e3','#0f8b7f','#e4f3f0'],
 clean:['Timeline Clean · phẳng','#ffffff','#ffffff','#1f2937','#8b95a5','#e6e9ef','#1e88e5','#f3f6fa'],
 slate:['Timeline Slate · phẳng tối','#0f1722','#162131','#e8eef7','#8fa0b8','#243247','#4aa3ff','#1c2a3d']
});
/* Kiểu node "Hình thoi": màu hình thoi lấy từ màu node; màu quá nhạt/xám dùng màu nhấn của theme để vẫn nhìn rõ */
Appearance.diamondColor=function(hex,pal){
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),mx=Math.max(...rgb),mn=Math.min(...rgb),sat=mx===0?0:(mx-mn)/mx,lum=Portable.luminance(hex);
 if(sat<.15||lum>.72)return pal[6];
 return lum>.45?this.mix(hex,'#000000',.22):hex;
};
/* Hình thoi: thẻ co theo nội dung, tag thành chấm tròn viết tắt đặt ngay dưới ngày */
Portable.flatLayout=function(){
 const w=Timeline.world;if(!w||!Appearance.active()||Appearance.cfg.style!=='diamond'||Timeline.micro?.())return;
 const cards=[...w.querySelectorAll('.note-card')];if(!cards.length)return;
 for(const c of cards){c.style.height='auto';c.style.width=`${Math.max(150,parseFloat(c.style.width)||220)}px`;}
 const rows=new Map([...w.querySelectorAll('.note-tag-row')].map(r=>[r.dataset.for,r]));
 const hs=cards.map(c=>c.offsetTop+c.offsetHeight),lf=cards.map(c=>c.offsetLeft); /* đọc hết trước, ghi sau: tránh dàn trang lặp lại theo từng thẻ */
 cards.forEach((c,i)=>{const r=rows.get(c.dataset.id);if(!r)return;r.style.top=`${hs[i]+2}px`;r.style.left=`${lf[i]}px`;r.style.width='auto';r.style.overflow='visible';
  for(const t of r.querySelectorAll('.note-tag-mini')){if(t.dataset.ini)continue;const full=t.textContent.trim(),w2=full.split(/[\s_\-·.\/]+/).filter(Boolean),ini=(w2.length>1?w2[0][0]+w2[1][0]:full.slice(0,2)).toUpperCase();t.title=full;t.dataset.ini=ini;t.textContent=ini;}});
};
{const rv=Timeline.renderVisible.bind(Timeline);Timeline.renderVisible=function(){const r=rv();try{Portable.flatLayout();}catch(e){console.warn('flatLayout',e);}return r;};}
Appearance.isDark=function(){return Portable.luminance(this.palette()[1])<.2;};
{const apply=Appearance.apply.bind(Appearance);Appearance.apply=function(rebuild=true){
 const r=apply(rebuild);const c=this.cfg||this.defaults,b=document.body,key=c.theme==='system'?(window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light'):c.theme;
 const dark=!!c.enabled&&this.isDark();b.classList.toggle('t17-dark',dark);b.dataset.taTheme=c.enabled?key:'';document.documentElement.style.colorScheme=dark?'dark':'light';
 const p=this.palette();const La=Portable.luminance(p[6]);document.documentElement.style.setProperty('--ta-accent-ink',(La+.05)/(Portable.luminance('#111111')+.05)>1.05/(La+.05)?'#111111':'#ffffff');
 const tm=U.$('#themeQuickMenu');if(tm?.classList.contains('open'))tm.classList.remove('open');
 Portable.fontPolicyHint();
 return r;};}
/* Gợi ý trong khung soạn thảo: theme đang chi phối cỡ chữ / màu chữ của card ra sao */
Portable.fontPolicyHint=function(){
 const lab=U.$('#fontLabel');if(!lab)return;let h=U.$('#fontPolicyHint');
 if(!h){h=document.createElement('div');h.id='fontPolicyHint';h.className='field-note';lab.closest('div[style]')?.append(h);}
 const c=Appearance.cfg||{};let t='';
 if(c.enabled&&c.policy==='global')t='Theme đang ở chế độ Force Global: cỡ chữ và màu của từng note bị bỏ qua. Đổi “Ưu tiên” trong Theme Studio sang Hybrid hoặc Respect Individual để dùng giá trị riêng.';
 else if(c.enabled&&c.policy==='hybrid')t='Theme Hybrid: cỡ chữ riêng được nhân với cỡ chữ node chung trong Theme Studio; màu chữ được theme chọn tự động để đủ tương phản.';
 h.textContent=t;h.hidden=!t;
};
{const init=App.init.bind(App);App.init=function(){init();try{Portable.init();}catch(e){console.error('Portable.init',e);}};}
Portable.guardNavigation();
