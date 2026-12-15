
/* Apocrypha's library hierarchy. Existing folder/book/work IDs and browser keys remain intact. */
(function(){
'use strict';
const templates=[
 ['Blank page','file',[]],
 ['Project guide','book',['Premise','Synopsis','Writing guidelines','Canon rules']],
 ['Character profile','user',['Basic information','Appearance','Personality','Background','Skills & abilities','Relationships','Character arc','Notable quotes']],
 ['Plot outline','draft',['Premise','Central conflict','Opening','Rising action','Climax','Resolution']],
 ['Worldbuilding','folder',['Overview','History','Geography','Politics','Culture','Rules of the world']],
 ['Timeline','file',['Era / date','Events','Characters involved','Consequences']],
 ['Organization','folder',['Overview','History','Leadership','Hierarchy','Members','Influence']],
 ['Location','folder',['Overview','Geography','History','Significance']],
 ['Relationship','user',['Characters','Relationship type','History','Conflict','Development']],
 ['Scene planning','pen',['POV','Setting','Characters','Scene objective','Conflict','Outcome']],
 ['Research notes','book',['Topic','Sources','Findings','References']],
 ['Manuscript','pen',[]],
 ['Visual references','file',['References','Image descriptions','Notes']]
];
const btn=(action,label,id='',primary=false)=>'<button type="button" class="'+(primary?'il-primary':'il-secondary')+'" data-act="'+action+'"'+(id?' data-world-id="'+esc(id)+'"':'')+'>'+esc(label)+'</button>';
const link=(route,label)=>'<button type="button" class="ap-link" data-go="'+esc(route)+'">'+esc(label)+'</button>';
const lookup=(list,id)=>list.find(x=>x.id===id);
const getProject=id=>lookup(db.folders,id);
const getUniverse=id=>lookup(db.universes,id);
const getMultiverse=id=>lookup(db.multiverses,id);
const getPage=id=>lookup(db.books,id);
const universePath=u=>[getMultiverse(u?.multiverse_id)?.name,u?.name].filter(Boolean).join(' / ');
const projectPath=p=>[universePath(getUniverse(p?.universeId)),p?.name].filter(Boolean).join(' / ');
const pagePath=b=>[projectPath(getProject(b?.fid)),b?.title].filter(Boolean).join(' / ');
const safeName=(v,fallback)=>String(v||'').trim().slice(0,160)||fallback;
function options(list,none,label){const rows=[{id:null,label:none},...list.map((x,i)=>({id:x.id,label:(i+1)+'. '+label(x)}))];return {rows,choices:rows.map(x=>x.label),label:id=>rows.find(x=>x.id===(id||null))?.label||none,id:v=>rows.find(x=>x.label===v)?.id||null};}
const checked=async q=>{const r=await q;if(r.error)throw r.error;return r.data;};
async function navigate(route){await refreshData();if(location.hash.slice(1)===route)render();else location.hash=route;}
function projectCard(p){
 const u=getUniverse(p.universeId),n=db.books.filter(b=>b.fid===p.id).length;
 return '<button class="ap-project-card" type="button" data-go="project/'+esc(p.id)+'"><div class="ap-project-cover">'+(p.img?'<img src="'+esc(p.img)+'" alt="" loading="lazy">':'<span>'+deskIcon('folder')+'</span>')+'</div><div class="ap-project-meta"><strong>'+esc(p.name)+'</strong><small>'+esc(u?universePath(u):'Standalone project')+' · '+n+' pages</small>'+(p.note?'<p>'+esc(p.note)+'</p>':'')+'</div></button>';
}
function projectGrid(items,universeId=''){
 return '<div class="ap-project-grid">'+items.map(projectCard).join('')+'<button type="button" class="ap-project-card ap-create" data-act="world-new-project"'+(universeId?' data-world-id="'+esc(universeId)+'"':'')+'>'+deskIcon('plus')+'<strong>New project</strong><small>Build a world of your own</small></button></div>';
}
function universeProjectGrid(id){
 return '<p class="ap-muted">Group existing projects in one continuity without duplicating their content.</p><div class="ap-project-grid">'+db.folders.filter(p=>p.universeId===id).map(p=>'<div class="ap-universe-member">'+projectCard(p)+'<button class="ap-link ap-detach" type="button" data-act="world-detach-project" data-world-id="'+esc(p.id)+'">Remove from universe</button></div>').join('')+'<button type="button" class="ap-project-card ap-create" data-act="world-add-existing" data-world-id="'+esc(id)+'">'+deskIcon('plus')+'<strong>Add existing project</strong><small>Choose from your project library</small></button></div>';
}
function entityList(items,kind,parent=''){
 return '<div class="ap-entity-list">'+items.map(x=>{const count=kind==='multiverse'?db.universes.filter(u=>u.multiverse_id===x.id).length:db.folders.filter(p=>p.universeId===x.id).length;return '<button class="ap-entity" type="button" data-go="'+kind+'/'+esc(x.id)+'">'+deskIcon(kind==='multiverse'?'folder':'book')+'<div><strong>'+esc(x.name)+'</strong><small>'+count+' '+(kind==='multiverse'?'universes':'projects')+(kind==='universe'&&x.multiverse_id?' · '+esc(getMultiverse(x.multiverse_id)?.name||''):'')+'</small></div>'+deskIcon('arrow')+'</button>';}).join('')+btn('world-new-'+kind,'+ Add '+kind,parent)+'</div>';
}
function pageRows(projectId,parentId=null,seen=new Set()){
 const items=db.books.filter(b=>b.fid===projectId&&(b.parentId||null)===parentId&&!seen.has(b.id));
 return items.map(b=>{const next=new Set(seen);next.add(b.id);const kids=pageRows(projectId,b.id,next);return '<div class="ap-page-node"><button class="ap-page-row" type="button" data-go="writing/'+esc(b.id)+'">'+deskIcon(templates.find(t=>t[0]===b.pageType)?.[1]||'file')+'<div><strong>'+esc(b.title)+'</strong><small>'+esc(b.pageType)+' · '+localWorkDrafts().filter(d=>d.bookId===b.id).length+' drafts</small></div>'+deskIcon('arrow')+'</button>'+(kids?'<div class="ap-child-pages">'+kids+'</div>':'')+'</div>';}).join('');
}
function templateCards(){return '<div class="ap-template-grid">'+templates.map((t,i)=>'<button class="ap-template" type="button" data-act="world-template-'+i+'">'+deskIcon(t[1])+'<strong>'+esc(t[0])+'</strong><small>'+esc(t[2].length?t[2].slice(0,3).join(' · '):'Open writing canvas')+'</small></button>').join('')+'</div>';}
function heading(label,title,desc,actions=''){return '<div class="ap-heading"><div><span class="il-kicker">'+esc(label)+'</span><h1>'+esc(title)+'</h1><p>'+esc(desc||'')+'</p></div><div class="ap-actions">'+actions+'</div></div>';}
function section(name,content){return deskSection(esc(name),content);}
function render(route,id){
 let body='',title='Home',action=btn('world-new-project','+ New project','',true);
 const all=deskDocuments(),drafts=all.filter(x=>x.draft);
 if(!route){
  body=heading('THE FICTION STUDIO','Your imagined worlds.','For all the worlds that never were.')+
   '<div class="ap-quick">'+link('multiverses',db.multiverses.length+' multiverses')+link('universes',db.universes.length+' universes')+link('projects',db.folders.length+' projects')+'</div>'+
   section('Your projects',projectGrid(db.folders))+
   section('Continue working',drafts.length?deskList(drafts.slice(0,5),'',''):'<div class="il-empty"><strong>No drafts yet</strong><p>Create a project, then add a page or manuscript.</p></div>')+
   section('Universes',entityList(db.universes,'universe'));
 }else if(route==='projects'||route==='collections'){
  title='Projects';body=heading('PROJECT LIBRARY','All projects','Standalone projects and stories within your universes.')+projectGrid(db.folders);
 }else if(route==='universes'){
  title='Universes';action=btn('world-new-universe','+ New universe','',true);body=heading('WORLD LIBRARY','Universes','Group projects that share the same continuity.')+entityList(db.universes,'universe');
 }else if(route==='multiverses'){
  title='Multiverses';action=btn('world-new-multiverse','+ New multiverse','',true);body=heading('WORLD LIBRARY','Multiverses','Group separate universes, alternate continuities and timelines.')+entityList(db.multiverses,'multiverse');
 }else if(route==='multiverse'){
  const m=getMultiverse(id);if(!m)body=heading('NOT FOUND','Multiverse not found','');
  else{title=m.name;action=btn('world-new-universe','+ Add universe',id,true);body=link('multiverses','← All multiverses')+heading('MULTIVERSE',m.name,m.description,btn('world-edit-multiverse','Edit details',id))+section('Universes',entityList(db.universes.filter(u=>u.multiverse_id===id),'universe',id));}
 }else if(route==='universe'){
  const u=getUniverse(id);if(!u)body=heading('NOT FOUND','Universe not found','');
  else{title=u.name;action=btn('world-add-existing','+ Add existing project',id,true)+btn('world-new-project','New project',id);body=(u.multiverse_id?link('multiverse/'+u.multiverse_id,'← '+(getMultiverse(u.multiverse_id)?.name||'Multiverse')):link('universes','← All universes'))+heading('UNIVERSE',u.name,u.description,btn('world-edit-universe','Edit / move',id))+section('Projects',universeProjectGrid(id))+ApocryphaCharacters.universeSection(id);}
 }else if(route==='project'){
  const p=getProject(id);if(!p)body=heading('NOT FOUND','Project not found','');
  else{title=p.name;action=btn('world-new-page','+ Add page',id,true);body=(p.universeId?link('universe/'+p.universeId,'← '+(getUniverse(p.universeId)?.name||'Universe')):link('projects','← All projects'))+heading('PROJECT',p.name,p.note||'Your story bible and manuscript workspace.',btn('world-edit-project','Edit / move',id))+ApocryphaStory.projectSection(id)+ApocryphaCharacters.projectSection(id)+section('Pages',pageRows(id)||'<div class="il-empty"><strong>A world waiting to be written</strong><p>Add a guide, character profile, plot outline or manuscript.</p></div>')+section('Quick templates',templateCards())+section('Archive',link('f/'+id,'Bookshelf & legacy archive'));}
 }else if(['story-tools','wiki','lore','timeline','plot','relationships','canon','workspace','share'].includes(route)){
  const view=ApocryphaStory.render(route,id);title=view.title;body=view.body;action=view.action;
 }else if(['characters','character','universe-characters'].includes(route)){
  const view=ApocryphaCharacters.render(route,id);title=view.title;body=view.body+(route==='character'&&db.characters.some(c=>c.id===id)?ApocryphaStory.references('character:'+id,db.characters.find(c=>c.id===id).project_id):'');action=view.action;
 }else if(route==='templates'){
  title='Templates';action=btn('world-new-page','+ Blank page','',true);body=heading('TEMPLATE LIBRARY','Start with a structure','Editable headings. Add, remove or rewrite any section.')+templateCards();
 }else if(route==='all'){
  title='Manuscripts';action=btn('world-new-page','+ Add page','',true);body=heading('MANUSCRIPT LIBRARY','All manuscripts','Drafts and saved writings from every project.')+deskList(all,'No manuscripts yet','Add a page inside a project.');
 }else if(route==='drafts'){
  title='Drafts';body=heading('WRITING STUDIO','Drafts','Unfinished thoughts, safely stored on this browser.')+deskList(drafts,'No drafts yet','Add a page or manuscript to begin.',true);
 }else if(route==='writing'){
  const b=getPage(id);if(!b)body=heading('NOT FOUND','Page not found','');
  else{title=b.title;action=btn('new-draft','+ Add draft',id,true);body=link('project/'+b.fid,'← '+(getProject(b.fid)?.name||'Project'))+heading(b.pageType,b.title,pagePath(b),btn('world-edit-page','Edit / move',id)+btn('world-child-page','+ Add subpage',id))+section('Subpages',pageRows(b.fid,b.id)||'<p class="ap-muted">No subpages yet.</p>')+ApocryphaStory.references('page:'+b.id,b.fid)+writingDetail(b);}
 }
 const nav=deskNav('','Home','home',route)+deskNav('projects','All projects','folder',route,db.folders.length)+deskNav('universes','Universes','book',route,db.universes.length)+deskNav('multiverses','Multiverses','folder',route,db.multiverses.length)+deskNav('all','Manuscripts','file',route)+deskNav('drafts','Drafts','draft',route,drafts.length)+deskNav('characters','Characters','user',route,db.characters.length)+deskNav('story-tools','Story tools','draft',route)+deskNav('workspace','Backup & sharing','folder',route)+deskNav('templates','Templates','file',route)+deskNav('search','Search','search',route);
 const side='<aside class="il-sidebar"><div class="il-mobile-top"><button class="il-brand" type="button" data-go=""><span class="il-brand-mark">a.</span><span class="il-brand-name">apocrypha<small>THE FICTION STUDIO</small></span></button><button class="il-mobile-menu" type="button" data-desk-menu aria-expanded="false" aria-label="Toggle menu">'+deskIcon('menu')+'</button></div><nav class="il-nav"><div class="il-nav-label">Workspace</div>'+nav+'</nav><nav class="il-nav"><div class="il-nav-label">Your projects</div>'+db.folders.map(p=>deskNav('project/'+p.id,p.name,'folder',route==='project'&&id===p.id?'project/'+id:'')).join('')+'</nav><nav class="il-nav"><div class="il-nav-label">Library</div>'+deskNav('archive','Archive view','book',route)+'</nav><div class="il-side-bottom"><div class="il-local"><span class="il-local-dot"></span>Local workspace</div><p>Only on this browser.</p></div></aside>';
 return '<div class="il-desk ap-desk">'+side+'<main class="il-main"><header class="il-topbar"><div class="il-breadcrumb">Apocrypha '+deskIcon('arrow')+'<strong>'+esc(title)+'</strong></div><div class="il-top-actions">'+action+'</div></header><div class="il-wrap">'+body+'<footer class="il-foot"><em>For all the worlds that never were.</em><span>Apocrypha · Local workspace</span></footer></div></main></div>';
}
async function editContainer(kind,id,parentId){
 const isM=kind==='multiverse',list=isM?db.multiverses:db.universes,existing=id?lookup(list,id):null;
 const parents=options(db.multiverses,'Standalone universe',m=>m.name);
 const fields=[{k:'name',l:'Name',req:true,v:existing?.name||''},{k:'description',l:'Description (optional)',t:'area',v:existing?.description||''}];
 if(!isM)fields.push({k:'parent',l:'Multiverse',t:'sel',o:parents.choices,v:parents.label(existing?.multiverse_id||parentId)});
 const v=await ask((existing?'Edit ':'New ')+kind,fields);if(!v)return;
 const payload={name:safeName(v.name,'Untitled '+kind),description:String(v.description||'')};if(!isM)payload.multiverse_id=parents.id(v.parent);
 const result=existing?await checked(localStore.from(kind+'s').update(payload).eq('id',id).select().single()):await checked(localStore.from(kind+'s').insert(payload).select().single());
 await navigate(kind+'/'+result.id);
}
async function editProject(id,parentId){
 const p=id?getProject(id):null,parents=options(db.universes,'Standalone project',universePath);
 const v=await ask(p?'Edit project':'New project',[{k:'name',l:'Project name',req:true,v:p?.name||''},{k:'note',l:'Synopsis / description (optional)',t:'area',v:p?.note||''},{k:'universe',l:'Universe',t:'sel',o:parents.choices,v:parents.label(p?.universeId||parentId)},{k:'file',l:'Cover (optional)',t:'file'},...(p?[{k:'remove',l:'Current cover',t:'sel',o:['Keep cover','Remove cover']}]:[])]);
 if(!v)return;let path=p?.cover_path||null,newPath=null;
 try{
  if(v.file?.size){newPath=await uploadImage(v.file,'project-covers',1200);path=newPath;}else if(v.remove==='Remove cover')path=null;
  const payload={name:safeName(v.name,'Untitled project'),note:String(v.note||''),universe_id:parents.id(v.universe),cover_path:path};
  const result=p?await checked(localStore.from('folders').update(payload).eq('id',id).select().single()):await checked(localStore.from('folders').insert({...payload,created_by:user().id}).select().single());
  await navigate('project/'+result.id);
 }catch(e){if(newPath){/* keep image if record was written before navigation failed */}throw e;}
}
function descendants(id){const result=new Set([id]);let grew=true;while(grew){grew=false;for(const b of db.books)if(result.has(b.parentId)&&!result.has(b.id)){result.add(b.id);grew=true;}}return result;}
async function editPage(id,projectId,parentId,type){
 const b=id?getPage(id):null;
 const projects=options(db.folders,'Choose project',projectPath);
 if(!db.folders.length){await editProject(null,null);return;}
 const fixedProject=b?.fid||projectId||getPage(parentId)?.fid||null;
 const eligible=db.books.filter(x=>x.fid===fixedProject&&(!b||!descendants(b.id).has(x.id)));
 const parents=options(eligible,'Top-level page',x=>x.title);
 const fields=[{k:'title',l:'Page title',v:b?.title||''},{k:'type',l:'Template',t:'sel',o:templates.map(t=>t[0]),v:b?.pageType||type||'Blank page'}];
 if(!fixedProject)fields.push({k:'project',l:'Project',t:'sel',o:projects.choices,v:projects.label(null)});
 else fields.push({k:'parent',l:'Parent page',t:'sel',o:parents.choices,v:parents.label(b?.parentId||parentId)});
 fields.push({k:'file',l:'Cover / portrait (optional)',t:'file'});
 const v=await ask(b?'Edit page':'Add page',fields);if(!v)return;
 const fid=fixedProject||projects.id(v.project);if(!getProject(fid))throw Error('Choose a project.');
 const parent=fixedProject?parents.id(v.parent):null;
 const template=templates.find(t=>t[0]===v.type)||templates[0],name=safeName(v.title,template[0]==='Blank page'?'Untitled page':template[0]);
 const path=v.file?.size?await uploadImage(v.file,'covers',1100):b?.cover_path||null;
 const payload={folder_id:fid,parent_id:parent,title:name,page_type:template[0],cover_path:path};
 const record=b?await checked(localStore.from('books').update(payload).eq('id',id).select().single()):await checked(localStore.from('books').insert({...payload,owner_name:'Apocrypha',year:new Date().getFullYear(),created_by:user().id}).select().single());
 if(!b&&template[2].length){
  const d={id:makeWorkDraftId(),bookId:record.id,editWorkId:null,updatedAt:Date.now(),fields:{title:name,author:'',kind:'Tulisan',text:template[2].map(s=>'<h2>'+esc(s)+'</h2><p><br></p>').join(''),music_url:''}};
  try{storeLocalWorkDraft(d);}catch(e){await navigate('writing/'+record.id);throw e;}
 }
 await navigate('writing/'+record.id);
}
function existingProjectPicker(u,candidates){
 return new Promise(resolve=>{
  const d=document.createElement('dialog');d.className='ap-existing-dialog';
  d.innerHTML='<form><h2>Add existing projects</h2><p>Choose projects to include in <strong>'+esc(u.name)+'</strong>. Pages, characters and drafts stay intact.</p><input type="search" data-ap-search placeholder="Search projects…" aria-label="Search projects"><div class="ap-existing-list">'+candidates.map(p=>'<label class="ap-existing-option" data-search="'+esc((p.name+' '+(getUniverse(p.universeId)?.name||'Standalone')).toLowerCase())+'"><input type="checkbox" value="'+esc(p.id)+'"><span><strong>'+esc(p.name)+'</strong><small>'+esc(p.universeId?'Currently in '+(getUniverse(p.universeId)?.name||'another universe'):'Standalone project')+'</small></span></label>').join('')+'<p data-ap-empty hidden>No matching projects.</p></div><div class="ap-existing-footer"><span data-ap-count>0 selected</span><button type="button" class="il-secondary" data-ap-cancel>Cancel</button><button type="submit" class="il-primary" disabled data-ap-submit>Add selected</button></div></form>';
  document.body.appendChild(d);let result=null;
  const form=d.querySelector('form'),boxes=[...form.querySelectorAll('input[type=checkbox]')],search=d.querySelector('[data-ap-search]');
  form.addEventListener('change',()=>{const n=boxes.filter(b=>b.checked).length;d.querySelector('[data-ap-count]').textContent=n+' selected';d.querySelector('[data-ap-submit]').disabled=!n;});
  search.addEventListener('input',()=>{let n=0;d.querySelectorAll('[data-search]').forEach(el=>{el.hidden=!el.dataset.search.includes(search.value.trim().toLowerCase());if(!el.hidden)n++;});d.querySelector('[data-ap-empty]').hidden=n!==0;});
  d.querySelector('[data-ap-cancel]').onclick=()=>d.close();
  form.addEventListener('submit',e=>{e.preventDefault();const ids=boxes.filter(b=>b.checked).map(b=>b.value);if(ids.length){result=ids;d.close();}});
  d.addEventListener('close',()=>{d.remove();resolve(result);},{once:true});d.showModal();
 });
}
async function addExistingProjects(id,picker=existingProjectPicker,approve=message=>confirm(message)){
 const u=getUniverse(id);if(!u)throw Error('Universe not found.');
 const candidates=db.folders.filter(p=>p.universeId!==id);
 if(!candidates.length){alert('No other projects are available. Create a new project instead.');return;}
 const chosen=await picker(u,candidates);if(!chosen?.length)return;
 const selected=candidates.filter(p=>chosen.includes(p.id));if(!selected.length)return;
 const moving=selected.filter(p=>p.universeId);
 if(moving.length&&!approve('Move '+moving.map(p=>p.name).join(', ')+' from their current universe to '+u.name+'? Each project belongs to one universe. Existing references will be kept.'))return;
 await checked(localStore.from('folders').update({universe_id:id}).in('id',selected.map(p=>p.id)));
 await navigate('universe/'+id);
}
async function detachProject(id,approve=message=>confirm(message)){
 const p=getProject(id);if(!p||!p.universeId)return;
 const u=p.universeId;
 if(!approve('Remove '+p.name+' from this universe? The project and all its content will remain in All projects.'))return;
 await checked(localStore.from('folders').update({universe_id:null}).eq('id',id));await navigate('universe/'+u);
}
let busy=false;
async function action(act,id){
 if(busy||$('#dlg').open)return;busy=true;
 try{
  const route=location.hash.slice(1).split('/'),context=route[0]==='project'?route[1]:null;
  if(act==='world-new-multiverse')await editContainer('multiverse',null,null);
  else if(act==='world-edit-multiverse')await editContainer('multiverse',id,null);
  else if(act==='world-new-universe')await editContainer('universe',null,getMultiverse(id)?.id||null);
  else if(act==='world-edit-universe')await editContainer('universe',id,null);
  else if(act==='world-add-existing')await addExistingProjects(id);
  else if(act==='world-detach-project')await detachProject(id);
  else if(act==='world-new-project')await editProject(null,getUniverse(id)?.id||null);
  else if(act==='world-edit-project')await editProject(id,null);
  else if(act==='world-new-page')await editPage(null,getProject(id)?.id||context,null,null);
  else if(act==='world-child-page')await editPage(null,null,id,null);
  else if(act==='world-edit-page')await editPage(id,null,null,null);
  else if(act.startsWith('world-template-'))await editPage(null,context,null,templates[Number(act.split('-').pop())]?.[0]);
 }finally{busy=false;}
}
window.ApocryphaWorlds={render,action};
})();
