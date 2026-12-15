/* Interleaf prototype: browser-only storage. No remote database or auth.
   Every new browser starts empty. The API shape is a small local adapter for the original UI. */
(function(){
'use strict';
const KEY='interleaf.workspace.v1';
const tables=['folders','books','works','carousel_slides','contributors','universes','multiverses','characters','world_entries','world_links'];
const empty=()=>({rows:Object.fromEntries(tables.map(t=>[t,[]])),images:{},echoes:{}});
function read(){
 const raw=localStorage.getItem(KEY); if(!raw)return empty();
 const s=JSON.parse(raw);
 if(!s||!s.rows||!s.images||!s.echoes)throw Error('Invalid local workspace.');
 for(const t of ['universes','multiverses','characters','world_entries','world_links'])if(!Object.hasOwn(s.rows,t))s.rows[t]=[];
 if(tables.some(t=>!Array.isArray(s.rows[t])))throw Error('Invalid local workspace.');
 return s;
}
const write=s=>localStorage.setItem(KEY,JSON.stringify(s));
const clone=v=>JSON.parse(JSON.stringify(v));
const uid=()=>globalThis.crypto?.randomUUID?.()||'local-'+Date.now()+'-'+Math.random().toString(36).slice(2);
const ok=data=>({data,error:null});
const fail=e=>({data:null,error:e instanceof Error?e:new Error(String(e))});
class Query{
 constructor(table){if(!tables.includes(table))throw Error('Unknown local table');this.table=table;this.op='select';this.tests=[];this.one=false;this.sort=null;}
 select(){return this;}
 insert(data){this.op='insert';this.payload=data;return this;}
 update(data){this.op='update';this.payload=data;return this;}
 delete(){this.op='delete';return this;}
 eq(k,v){this.tests.push(r=>r[k]===v);return this;}
 in(k,v){this.tests.push(r=>v.includes(r[k]));return this;}
 order(k,o={}){this.sort=[k,o.ascending!==false];return this;}
 single(){this.one=true;return this;}
 then(resolve,reject){return Promise.resolve().then(()=>this.run()).then(resolve,reject);}
 run(){try{
   const s=read(),rows=s.rows[this.table],matches=r=>this.tests.every(fn=>fn(r));
   let out;
   if(this.op==='insert'){
     out=(Array.isArray(this.payload)?this.payload:[this.payload]).map(v=>({...clone(v),id:uid(),created_at:new Date().toISOString()}));
     rows.push(...out);
   }else if(this.op==='update'){
     out=rows.filter(matches);out.forEach(r=>Object.assign(r,clone(this.payload),{updated_at:new Date().toISOString()}));
   }else if(this.op==='delete'){
     out=rows.filter(matches);s.rows[this.table]=rows.filter(r=>!matches(r));
   }else{out=rows.filter(matches);}
   if(this.op!=='select')write(s);
   if(this.sort){const [k,asc]=this.sort;out=out.slice().sort((a,b)=>String(a[k]??'').localeCompare(String(b[k]??''))*(asc?1:-1));}
   if(this.one&&out.length!==1)throw Error('Expected one local record.');
   return ok(clone(this.one?out[0]:out));
 }catch(e){return fail(e);}}
}
function asData(blob){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob);});}
const storage={from(){return {
 getPublicUrl(path){try{const value=read().images[path];return {data:{publicUrl:typeof value==='string'&&/^data:image\/jpeg;base64,/.test(value)?value:null}};}catch{return {data:{publicUrl:null}};}},
 async upload(path,blob){try{if(blob.type!=='image/jpeg')throw Error('Only processed JPEG images are accepted.');const value=await asData(blob),s=read();s.images[path]=value;write(s);return ok({path});}catch(e){return fail(e);}},
 async remove(paths){try{const s=read();paths.forEach(p=>delete s.images[p]);write(s);return ok([]);}catch(e){return fail(e);}}
};}};
async function rpc(name,p){
 try{const s=read(),id=p.p_work_id,allowed=['feather','bookmark','spark','flower'];
 if(!s.rows.works.some(w=>w.id===id))throw Error('Work not found.');
 const list=s.echoes[id]||[];
 if(name==='get_work_echoes')return ok(allowed.map(reaction=>({reaction,reacted:list.includes(reaction),total:list.includes(reaction)?1:0})));
 if(name==='toggle_work_echo'&&allowed.includes(p.p_reaction)){
   const next=!list.includes(p.p_reaction);s.echoes[id]=next?[...list,p.p_reaction]:list.filter(x=>x!==p.p_reaction);write(s);return ok(next);
 }
 throw Error('Unsupported local action.');
 }catch(e){return fail(e);}
}
const layoutKey=k=>typeof k==='string'&&/^(project|universe):[A-Za-z0-9_-]+:(network|family)$/.test(k);
const nodeKey=k=>typeof k==='string'&&/^[A-Za-z0-9_-]{1,160}$/.test(k);
const validPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=100&&p.x<=1100&&p.y>=35&&p.y<=100000;
const graphLayouts={
 read(k){if(!layoutKey(k))return {};const s=read(),layout=s.graph_layouts?.[k];return Object.fromEntries(Object.entries(layout||{}).filter(([id,p])=>nodeKey(id)&&validPoint(p)).map(([id,p])=>[id,{x:p.x,y:p.y}]));},
 save(k,id,p){if(!layoutKey(k)||!nodeKey(id)||!validPoint(p))throw Error('Invalid map position.');const s=read();s.graph_layouts={...(s.graph_layouts||{})};s.graph_layouts[k]={...graphLayouts.read(k),[id]:{x:p.x,y:p.y}};write(s);},
 reset(k){if(!layoutKey(k))throw Error('Invalid map layout.');const s=read();if(s.graph_layouts){delete s.graph_layouts[k];write(s);}}
};
window.InterleafLocal=Object.freeze({from:t=>new Query(t),storage,rpc,graphLayouts});
})();
