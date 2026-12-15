
(function(){
'use strict';
const get=id=>db.characters.find(c=>c.id===id),project=id=>db.folders.find(p=>p.id===id),str=v=>String(v??'').trim(),arr=v=>Array.isArray(v)?v:[];
const bio=[['full_name','Full name'],['aliases','Aliases'],['pronouns','Pronouns'],['gender','Gender / identity'],['age','Age'],['birthday','Birthday'],['species','Species'],['origin','Nationality / origin'],['occupation','Occupation'],['affiliation','Affiliation'],['residence','Residence'],['height','Height'],['face_claim','Face claim'],['mbti','MBTI / personality type']];
const story=[['overview','Overview'],['appearance','Appearance'],['personality','Personality'],['background','Backstory'],['skills','Skills & abilities'],['relationships','Relationships'],['arc','Character arc'],['quotes','Notable quotes']];
const canon=['Undecided','Canon','Non-canon','Alternate continuity'],statuses=['Unspecified','Alive','Deceased','Missing','Unknown'],roles=['Unspecified','Protagonist','Deuteragonist','Antagonist','Supporting','Minor','Other'];
const btn=(act,label,id='',primary=false)=>'<button type="button" class="'+(primary?'il-primary':'il-secondary')+'" data-act="'+esc(act)+'"'+(id?' data-world-id="'+esc(id)+'"':'')+'>'+esc(label)+'</button>';
const link=(route,label)=>'<button class="ap-link" type="button" data-go="'+esc(route)+'">'+esc(label)+'</button>';
const section=(title,body,actions='')=>deskSection(esc(title),body,actions);
const head=(k,t,d)=>'<div class="ap-heading"><div><span class="il-kicker">'+esc(k)+'</span><h1>'+esc(t)+'</h1><p>'+esc(d)+'</p></div></div>';
const pic=c=>{const url=publicUrl(c.portrait_path);return url?'<img src="'+esc(url)+'" alt="'+esc(c.name)+' portrait" loading="lazy">':'<span class="ac-initial">'+esc(Array.from(c.name||'?')[0].toUpperCase())+'</span>';};
const tags=c=>'<div class="ac-tags">'+[c.role,c.status,c.canon].filter(x=>x&&x!=='Unspecified').map(x=>'<span>'+esc(ApocryphaPrefs.t(x))+'</span>').join('')+'</div>';
const query=c=>[c.name,project(c.project_id)?.name,c.canon,c.role,c.status,...Object.values(c.bio||{}),...arr(c.properties).flatMap(p=>[p.name,p.value])].join(' ').toLowerCase();
function cards(list){
 return list.length?'<div class="ac-grid">'+list.map(c=>'<button class="ac-card" type="button" data-go="character/'+esc(c.id)+'" data-ac-search="'+esc(query(c))+'" data-ac-canon="'+esc(c.canon||'Undecided')+'"><div class="ac-card-image">'+pic(c)+'</div><div class="ac-card-info"><strong>'+esc(c.name)+'</strong><small>'+esc(c.bio?.occupation||'Character')+' · '+esc(project(c.project_id)?.name||'Project')+'</small>'+tags(c)+'</div></button>').join('')+'</div>':'<div class="il-empty">'+deskIcon('user')+'<strong>'+esc(ApocryphaPrefs.t("No characters yet"))+'</strong><p>'+esc(ApocryphaPrefs.t("Every imagined life begins here."))+'</p></div>';
}
const universeItems=id=>db.characters.filter(c=>project(c.project_id)?.universeId===id);
function projectSection(id){const list=db.characters.filter(c=>c.project_id===id);return section(ApocryphaPrefs.t("Character encyclopedia"),cards(list.slice(0,6)),link('characters/'+id,'View all ('+list.length+')')+btn('char-new',ApocryphaPrefs.t("+ Add character"),id));}
function universeSection(id){const list=universeItems(id);return section(ApocryphaPrefs.t("Universe characters"),cards(list.slice(0,6)),link('universe-characters/'+id,'View all ('+list.length+')'));}
function library(route,id){
 const p=route==='characters'?project(id):null,u=route==='universe-characters'?db.universes.find(x=>x.id===id):null;
 if((route==='characters'&&id&&!p)||(route==='universe-characters'&&!u))return {title:'Not found',body:head('ENCYCLOPEDIA',"Workspace not found",""),action:link('characters','All characters')};
 const list=p?db.characters.filter(c=>c.project_id===p.id):u?universeItems(u.id):db.characters;
 const title=p?p.name+' · Characters':u?u.name+' · Characters':'Character Encyclopedia';
 return {title,action:btn('char-new',ApocryphaPrefs.t("+ Add character"),id||'',true),body:(p?link('project/'+id,'← '+p.name):u?link('universe/'+id,'← '+u.name):'')+head(ApocryphaPrefs.t("THE CAST"),title,'Every imagined life, all in one place.')+'<div class="ac-filter"><input type="search" data-ac-query placeholder="'+esc(ApocryphaPrefs.t("Search characters, aliases, properties…"))+'" aria-label="Search characters"><select data-ac-filter aria-label="'+esc(ApocryphaPrefs.t("Continuity"))+'"><option value="">'+esc(ApocryphaPrefs.t("All continuities"))+'</option>'+canon.map(x=>'<option value="'+esc(x)+'">'+esc(ApocryphaPrefs.t(x))+'</option>').join('')+'</select><span data-ac-count>'+list.length+' characters</span></div>'+cards(list)+'<p data-ac-empty hidden>'+esc(ApocryphaPrefs.t("No matching characters."))+'</p>'};
}
function profile(id){
 const c=get(id);if(!c)return {title:'Character not found',body:head('ENCYCLOPEDIA',"Character not found",""),action:link('characters','All characters')};
 const p=project(c.project_id),fields=bio.filter(([k])=>str(c.bio?.[k])),prose=story.filter(([k])=>str(c.bio?.[k])),notes=db.books.find(b=>b.id===c.notes_page_id&&b.fid===c.project_id);
 const biodata=fields.length?'<dl class="ac-bio">'+fields.map(([k,l])=>'<div><dt>'+esc(l)+'</dt><dd>'+esc(c.bio[k])+'</dd></div>').join('')+'</dl>':'<p class="ap-muted">'+esc(ApocryphaPrefs.t("No biodata yet."))+'</p>';
 const properties=arr(c.properties).length?arr(c.properties).map((v,i)=>'<div class="ac-property"><div><strong>'+esc(v.name)+'</strong><small>'+esc(ApocryphaPrefs.t(v.type))+'</small></div><span>'+esc(v.value||'—')+'</span><div>'+btn('char-prop-edit-'+i,ApocryphaPrefs.t("Edit"),id)+btn('char-prop-delete-'+i,ApocryphaPrefs.t("Remove"),id)+'</div></div>').join(''):'<p class="ap-muted">'+esc(ApocryphaPrefs.t("Add fields such as moral alignment, powers, blood type or anything you need."))+'</p>';
 const gallery=arr(c.gallery).length?'<div class="ac-gallery">'+arr(c.gallery).map((g,i)=>'<figure><button type="button" class="ac-gallery-image" data-act="char-photo-view-'+i+'" data-world-id="'+esc(id)+'" aria-label="View image">'+(publicUrl(g.path)?'<img src="'+esc(publicUrl(g.path))+'" alt="'+esc(g.caption||'Visual reference')+'" loading="lazy">':'Image unavailable')+'</button><figcaption><strong>'+esc(g.caption||'Untitled image')+'</strong><small>'+esc(g.credit||'')+'</small><div>'+btn('char-photo-edit-'+i,ApocryphaPrefs.t("Edit"),id)+btn('char-photo-delete-'+i,ApocryphaPrefs.t("Remove"),id)+'</div></figcaption></figure>').join('')+'</div>':'<div class="il-empty"><strong>'+esc(ApocryphaPrefs.t("No visual references yet"))+'</strong><p>'+esc(ApocryphaPrefs.t("Collect outfits, concept art, face claims and illustrations."))+'</p></div>';
 return {title:c.name,action:btn('char-edit',ApocryphaPrefs.t("Edit profile"),id,true),body:link(p?'characters/'+p.id:'characters','← Character encyclopedia')+
 '<div class="ac-profile"><div class="ac-portrait-col"><div class="ac-portrait">'+pic(c)+'</div>'+btn('char-portrait',ApocryphaPrefs.t("Change portrait"),id)+(c.portrait_path?btn('char-portrait-remove',ApocryphaPrefs.t("Remove portrait"),id):'')+'</div><div class="ac-profile-main"><span class="il-kicker">CHARACTER DOSSIER · '+esc(p?.name||'Project')+'</span><h1>'+esc(c.name)+'</h1><p class="ac-subtitle">'+esc(c.bio?.occupation||c.bio?.full_name||'Original character')+'</p>'+tags(c)+(c.bio?.overview?'<p class="ac-prose-text">'+esc(c.bio.overview)+'</p>':'')+'<div class="ap-actions">'+btn('char-bio',ApocryphaPrefs.t("Edit biodata"),id)+btn('char-story',ApocryphaPrefs.t("Edit story details"),id)+btn('char-move',ApocryphaPrefs.t("Move project"),id)+'</div></div></div>'+
 '<nav class="ac-jump">'+['Biodata','Properties','Story','Gallery'].map(x=>'<button type="button" data-ac-jump="ac-'+x.toLowerCase()+'">'+x+'</button>').join('')+'</nav>'+
 '<div id="ac-biodata">'+section(ApocryphaPrefs.t("Biodata"),biodata,btn('char-bio',ApocryphaPrefs.t("Edit"),id))+'</div><div id="ac-properties">'+section(ApocryphaPrefs.t("Custom properties"),properties,btn('char-prop-add',ApocryphaPrefs.t("+ Add property"),id))+'</div><div id="ac-story">'+section(ApocryphaPrefs.t("Story details"),prose.length?prose.map(([k,l])=>'<div class="ac-prose"><h3>'+esc(l)+'</h3><p class="ac-prose-text">'+esc(c.bio[k])+'</p></div>').join(''):'<p class="ap-muted">'+esc(ApocryphaPrefs.t("Add a backstory, personality, appearance and more."))+'</p>',btn('char-story',ApocryphaPrefs.t("Edit"),id))+'</div>'+
 section(ApocryphaPrefs.t("Linked writing page"),notes?link('writing/'+notes.id,notes.title):'<p class="ap-muted">'+esc(ApocryphaPrefs.t("Connect an existing character template or manuscript in this project."))+'</p>',btn('char-link',ApocryphaPrefs.t("Link / change page"),id))+
 '<div id="ac-gallery">'+section(ApocryphaPrefs.t("Gallery"),gallery,btn('char-photo-add',ApocryphaPrefs.t("+ Add image"),id))+'</div><div class="ac-danger">'+btn('char-delete',ApocryphaPrefs.t("Delete character"),id)+'<small>'+esc(ApocryphaPrefs.t("Linked writing pages will not be deleted."))+'</small></div>'};
}
const checked=async q=>{const r=await q;if(r.error)throw r.error;return r.data;};
async function refresh(route){await refreshData();if(route!==undefined&&location.hash.slice(1)!==route)location.hash=route;else window.dispatchEvent(new Event('hashchange'));}
async function update(c,data){await checked(localStore.from('characters').update(data).eq('id',c.id).select().single());await refresh();}
async function clean(path){if(path){const r=await localStore.storage.from(BUCKET).remove([path]);if(r.error)console.warn('Image cleanup failed',r.error);}}
async function upload(file,kind,size){if(!file?.size)throw Error('Choose an image first.');if(file.size>20*1024*1024)throw Error('Choose an image smaller than 20 MB.');return uploadImage(file,kind,size);}
function choices(list,label,none){const rows=list.map((x,i)=>({id:x.id,label:(i+1)+'. '+label(x)}));if(none)rows.unshift({id:null,label:none});return {o:rows.map(x=>x.label),id:v=>rows.find(x=>x.label===v)?.id??null,label:id=>rows.find(x=>x.id===(id||null))?.label||rows[0]?.label};}
const identity=c=>[{k:'name',l:'Character name',req:true,v:c?.name||''},{k:'role',l:'Story role',t:'sel',o:roles,v:c?.role},{k:'status',l:'Life status',t:'sel',o:statuses,v:c?.status},{k:'canon',l:'Continuity',t:'sel',o:canon,v:c?.canon}];
function identityData(v){if(!str(v.name))throw Error('Enter a character name.');return {name:str(v.name).slice(0,160),role:v.role,status:v.status,canon:v.canon};}
async function create(id,route){
 const list=route==='universe-characters'?db.folders.filter(p=>p.universeId===id):db.folders;
 if(!list.length)throw Error('Create a project first, then add characters.');
 const opts=choices(list,x=>x.name);
 const v=await ask('New character',[...identity(),{k:'project',l:'Project',t:'sel',o:opts.o,v:opts.label(route==='universe-characters'?null:project(id)?.id)},{k:'occupation',l:'Occupation (optional)'},{k:'file',l:'Portrait (optional)',t:'file'}]);if(!v)return;
 const data=identityData(v),pid=opts.id(v.project);if(!project(pid))throw Error('Choose a project.');
 let path=null,record;
 try{if(v.file?.size)path=await upload(v.file,'character-portraits',850);record=await checked(localStore.from('characters').insert({...data,project_id:pid,bio:{occupation:str(v.occupation)},properties:[],gallery:[],portrait_path:path,notes_page_id:null}).select().single());}catch(e){await clean(path);throw e;}
 await refresh('character/'+record.id);
}
async function editFields(c,fields,long){const v=await ask(long?'Edit story details':'Edit biodata',fields.map(([k,l])=>({k,l,t:long?'area':'text',v:c.bio?.[k]||''})));if(!v)return;const data={...c.bio};for(const [k] of fields)data[k]=str(v[k]);await update(c,{bio:data});}
async function property(c,op,i){
 const list=arr(c.properties).slice(),old=list[i];
 if(op==='delete'){if(old&&confirm('Remove this property?')){list.splice(i,1);await update(c,{properties:list});}return;}
 if(op==='edit'&&!old)return;
 const v=await ask(old?'Edit property':'New custom property',[{k:'name',l:'Property name',req:true,v:old?.name||''},{k:'type',l:'Type',t:'sel',o:['Text','Number','Date','List','URL','Yes / No'],v:old?.type||'Text'},{k:'value',l:'Value (lists: comma-separated)',v:old?.value||''}]);if(!v)return;
 const name=str(v.name).slice(0,100),value=str(v.value).slice(0,4000);if(!name)throw Error('Enter a property name.');
 if(list.some((p,j)=>j!==i&&p.name.toLowerCase()===name.toLowerCase()))throw Error('Property already exists.');
 if(value&&v.type==='Number'&&!Number.isFinite(Number(value)))throw Error('Enter a valid number.');
 if(value&&v.type==='Date'&&(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value))throw Error('Use a valid date: YYYY-MM-DD.');
 if(value&&v.type==='URL'){let u;try{u=new URL(value);}catch{throw Error('Enter a valid URL.');}if(!['http:','https:'].includes(u.protocol))throw Error('Use HTTP or HTTPS.');}
 if(value&&v.type==='Yes / No'&&!/^(yes|no)$/i.test(value))throw Error('Enter Yes or No.');
 const entry={name,type:v.type,value};if(old)list[i]=entry;else list.push(entry);await update(c,{properties:list});
}
async function photo(c,op,i){
 const list=arr(c.gallery).slice(),g=list[i];
 if(op==='view'){if(!g)return;const url=publicUrl(g.path);if(!url)throw Error('Image unavailable.');const d=document.createElement('dialog');d.className='ac-lightbox';d.innerHTML='<button type="button" aria-label="'+esc(ApocryphaPrefs.t("Close image"))+'">×</button><img src="'+esc(url)+'" alt="'+esc(g.caption||'Visual reference')+'"><p>'+esc(g.caption||'')+'</p><small>'+esc(g.credit||'')+'</small>';document.body.appendChild(d);d.addEventListener('close',()=>d.remove(),{once:true});d.querySelector('button').onclick=()=>d.close();d.showModal();return;}
 if(op==='delete'){if(g&&confirm('Remove this gallery image?')){list.splice(i,1);await update(c,{gallery:list});await clean(g.path);}return;}
 if(op==='edit'&&!g)return;
 const v=await ask(g?'Edit gallery image':'Add gallery image',[...(g?[]:[{k:'file',l:'Image',t:'file'}]),{k:'caption',l:'Caption (optional)',v:g?.caption||''},{k:'credit',l:'Artist / source (optional)',v:g?.credit||''}]);if(!v)return;
 const path=g?.path||await upload(v.file,'character-gallery',1100),entry={path,caption:str(v.caption).slice(0,500),credit:str(v.credit).slice(0,500)};if(g)list[i]=entry;else list.push(entry);
 try{await checked(localStore.from('characters').update({gallery:list}).eq('id',c.id).select().single());}catch(e){if(!g)await clean(path);throw e;}await refresh();
}
let busy=false;
async function action(act,id,route){
 if(busy||$('#dlg').open)return;busy=true;
 try{
 if(act==='char-new'){await create(id,route);return;}
 const c=get(id);if(!c)throw Error('Character not found.');
 if(act==='char-edit'){const v=await ask('Edit character',identity(c));if(v)await update(c,identityData(v));}
 else if(act==='char-bio'||act==='char-story')await editFields(c,act==='char-bio'?bio:story,act==='char-story');
 else if(act==='char-portrait'){const v=await ask('Change portrait',[{k:'file',l:'Image',t:'file'}]);if(!v)return;const path=await upload(v.file,'character-portraits',850);try{await checked(localStore.from('characters').update({portrait_path:path}).eq('id',id).select().single());}catch(e){await clean(path);throw e;}await clean(c.portrait_path);await refresh();}
 else if(act==='char-portrait-remove'){if(confirm('Remove portrait?')){await update(c,{portrait_path:null});await clean(c.portrait_path);}}
 else if(act==='char-move'){const opts=choices(db.folders,p=>p.name),v=await ask('Move character',[{k:'project',l:'Destination project',t:'sel',o:opts.o,v:opts.label(c.project_id)}]);if(v){const pid=opts.id(v.project);if(pid&&pid!==c.project_id&&(!c.notes_page_id||confirm('The linked page will stay in the old project and be unlinked. Continue?')))await update(c,{project_id:pid,notes_page_id:null});}}
 else if(act==='char-link'){const opts=choices(db.books.filter(b=>b.fid===c.project_id),b=>b.title,'No linked page'),v=await ask('Link writing page',[{k:'page',l:'Page in this project',t:'sel',o:opts.o,v:opts.label(c.notes_page_id)}]);if(v)await update(c,{notes_page_id:opts.id(v.page)});}
 else if(act==='char-delete'){if(!confirm('Delete this character and its images? Linked writing pages will be kept.'))return;await checked(localStore.from('characters').delete().eq('id',id));for(const path of new Set([c.portrait_path,...arr(c.gallery).map(x=>x.path)]))await clean(path);await refresh('characters/'+c.project_id);}
 else{const m=act.match(/^char-(prop|photo)-(add|edit|delete|view)(?:-(\d+))?$/);if(m){const i=m[3]===undefined?-1:Number(m[3]);if(m[1]==='prop')await property(c,m[2],i);else await photo(c,m[2],i);}}
 }finally{busy=false;}
}
function filter(){const q=document.querySelector('[data-ac-query]'),f=document.querySelector('[data-ac-filter]');if(!q||!f)return;let count=0;const nodes=document.querySelectorAll('[data-ac-search]');nodes.forEach(n=>{n.hidden=!(n.dataset.acSearch.includes(q.value.trim().toLowerCase())&&(!f.value||n.dataset.acCanon===f.value));if(!n.hidden)count++;});document.querySelector('[data-ac-count]').textContent=count+' characters';document.querySelector('[data-ac-empty]').hidden=count!==0||!nodes.length;}
if(typeof document!=='undefined'){document.addEventListener('input',e=>{if(e.target.matches('[data-ac-query]'))filter();});document.addEventListener('change',e=>{if(e.target.matches('[data-ac-filter]'))filter();});document.addEventListener('click',e=>{const b=e.target.closest('[data-ac-jump]');if(b)document.getElementById(b.dataset.acJump)?.scrollIntoView({behavior:'smooth',block:'start'});});}
window.ApocryphaCharacters={render:(r,id)=>r==='character'?profile(id):library(r,id),projectSection,universeSection,action};
})();
