
()=>{const T=globalThis.__T17;window.__O={
 day(n){return T.TimeCore.format(T.TimeCore.addDays('2000-01-01',n));},
 iso(n){return T.TimeCore.addDays('2000-01-01',n);},
 ids:{},
 type(name,props,color){const E=T.Entity;let t=T.Data.entityTypes.find(x=>x.name===name);const r=E.saveType({name,level:0,color,parentTypes:[],props},t?.id);if(r.error)throw new Error(r.error);return r.type.id;},
 ent(code,typeName,name,props,color){const E=T.Entity,t=T.Data.entityTypes.find(x=>x.name===typeName);const pp={};for(const [label,v] of Object.entries(props||{})){const d=t.props.find(p=>p.label===label);if(d)pp[d.key]=v;}
   const r=E.save({typeId:t.id,name,shortName:code,code:'',tags:[],note:'',parentId:null,props:pp,color},null);if(r.error)throw new Error(r.error);this.ids[code]=r.entity.id;E.commit();return r.entity.id;},
 ev(code,title,start,end,fields,links){const D=T.Data,f={};for(const [label,v] of Object.entries(fields||{})){const d=D.fieldDefs.find(x=>x.label===label);if(d)f[d.key]=String(v);}
   const time=end!=null&&end!==start?{kind:'DURATION',start:this.iso(start),end:this.iso(end),precision:'day',endPrecision:'day',layer:'actual'}:{kind:'POINT',start:this.iso(start),end:null,precision:'day',endPrecision:'day',layer:'actual'};
   const id='ODY-'+code;D.upsert({id,title,content:'',tags:[],group:'',date_tag:this.day(start),time,fields:f,links:[],entityLinks:links.map(([c,role])=>({entityId:this.ids[c],role}))});this.ids[code]=id;T.App.refresh();return id;},
 counts(){const D=T.Data;const links=D.notes.reduce((s,n)=>s+(n.entityLinks?.length||0),0),edges=D.entityEdges.filter(g=>g.kind!==T.Entity.KIND_CHILD).length;
   const ch=D.entityTypes.find(t=>t.name==='Character');const chars=D.entities.filter(e=>e.typeId===ch?.id).map(e=>e.id);
   const charLinks=D.notes.reduce((s,n)=>s+(n.entityLinks||[]).filter(l=>chars.includes(l.entityId)).length,0);
   return {entities:D.entities.length,events:D.notes.length,objects:D.entities.length+D.notes.length,links,edges,relations:links+edges,charLinks};},
 views(){const V=T.Views,D=T.Data,ch=D.entityTypes.find(t=>t.name==='Character'),out={};V.open('sheet');
   V.sheet='@all';V.filterType='';V.q='';V.render();out.allRows=document.querySelectorAll('#vwBody .vw-table tbody tr').length;
   V.tab='rel';V.filterType=ch?.id||'';V.onlyLinked=false;V.render();const m=document.querySelector('.vw-matrix');out.matrixRows=m?m.querySelectorAll('tbody tr').length:0;out.matrixCols=m?m.querySelectorAll('thead th.vw-col').length:0;out.matrixOn=m?m.querySelectorAll('td.on').length:0;
   V.tab='subway';V.render();out.stations=document.querySelectorAll('.vw-station').length;out.lines=document.querySelectorAll('#vwBody svg line[stroke-width="6"]').length;
   V.tab='narr';V.narrMode='order';V.render();out.narrative=document.querySelectorAll('.vw-sitem').length;
   V.filterType='';V.close();out.timeline=T.Timeline.layout.length;out.list=D.notes.filter(n=>T.TimeCore.span(n.time)).length;return out;},
 snap(){return T.Data.serialize();},
 restore(s){const o=JSON.parse(s);T.Entity.stage(T.Entity.unpack(o));T.Data.replace(o.notes,o.relations||[],o.tagStyles||{},o.relationTypes||null,o.rules||null,o.ruleSettings||null,o.fieldDefs||null);T.App.refresh();}
};return true;}
