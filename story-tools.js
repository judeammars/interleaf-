
(function(){
'use strict';
const items=()=>db.worldEntries||[],links=()=>db.worldLinks||[];
const project=id=>db.folders.find(x=>x.id===id),entry=id=>items().find(x=>x.id===id);
const val=x=>String(x??'').trim(), stages=['Idea','Planned','Drafting','Revision','Completed'],canons=['Undecided','Canon','Non-canon','Alternate continuity'],types=['Lore','Glossary','Canon rule'],relationTypes=['Parent of','Sibling of','Partner of','Friend of','Rival of','Mentor of','Member of','Other'];
const btn=(a,l,id='',primary=false)=>'<button type="button" class="'+(primary?'il-primary':'il-secondary')+'" data-act="'+esc(a)+'"'+(id?' data-world-id="'+esc(id)+'"':'')+'>'+esc(l)+'</button>';
const go=(r,l)=>'<button class="ap-link" type="button" data-go="'+esc(r)+'">'+esc(l)+'</button>';
const head=(k,t,d)=>'<div class="ap-heading"><div><span class="il-kicker">'+esc(k)+'</span><h1>'+esc(t)+'</h1><p>'+esc(d)+'</p></div></div>';
const section=(t,b,a='')=>deskSection(esc(t),b,a);
const empty=t=>'<div class="il-empty"><p>'+esc(t)+'</p></div>';
const tag=t=>'<span class="st-tag">'+esc(ApocryphaPrefs.t(t))+'</span>';
const tools=[['wiki','Worldbuilding wiki','Lore, glossary and story bible'],['timeline','Canon timeline','Chronological events'],['plot','Plot board','Scenes and progress'],['relationships','Relationship map','Character links and family tree'],['canon','Canon management','Rules, continuity and unresolved issues']];
function projectSection(id){return section(ApocryphaPrefs.t("Story development"),'<div class="st-tools">'+tools.map(([r,n,d])=>'<button type="button" data-go="'+r+'/'+esc(id)+'"><strong>'+esc(ApocryphaPrefs.t(n))+'</strong><small>'+esc(ApocryphaPrefs.t(d))+'</small></button>').join('')+'</div>');}
function choices(list,label,none){const rows=list.map((x,i)=>({id:x.id,label:(i+1)+'. '+label(x)}));if(none)rows.unshift({id:null,label:none});return {o:rows.map(x=>x.label),id:v=>rows.find(x=>x.label===v)?.id??null,label:id=>rows.find(x=>x.id===(id||null))?.label||rows[0]?.label};}
function scope(pid){const p=project(pid);return new Set(db.folders.filter(x=>x.id===pid||(p?.universeId&&x.universeId===p.universeId)).map(x=>x.id));}
function targets(pid){const ids=scope(pid);return [...db.books.filter(b=>ids.has(b.fid)).map(b=>({id:'page:'+b.id,name:b.title,route:'writing/'+b.id,kind:'Page'})),...db.characters.filter(c=>ids.has(c.project_id)).map(c=>({id:'character:'+c.id,name:c.name,route:'character/'+c.id,kind:'Character'})),...items().filter(e=>ids.has(e.project_id)&&e.kind!=='relation').map(e=>({id:'entry:'+e.id,name:e.title,route:'lore/'+e.id,kind:e.kind}))];}
function target(ref){if(!ref)return null;const [kind,id]=ref.split(':');if(kind==='page'){const b=db.books.find(x=>x.id===id);return b&&{name:b.title,route:'writing/'+id};}if(kind==='character'){const c=db.characters.find(x=>x.id===id);return c&&{name:c.name,route:'character/'+id};}if(kind==='entry'){const e=entry(id);return e&&{name:e.title,route:'lore/'+id};}return null;}
function refLink(ref){const t=target(ref);return t?go(t.route,t.name):'<span class="ap-muted">Removed reference</span>';}
function references(ref,pid){
 const outgoing=links().filter(l=>l.source===ref),incoming=links().filter(l=>l.target===ref);
 const row=(l,other)=>'<div class="st-row"><div>'+refLink(other)+'<small>'+esc(l.label||'Related')+'</small></div>'+btn('story-unlink',ApocryphaPrefs.t("Remove"),l.id)+'</div>';
 return section(ApocryphaPrefs.t("Linked references & backlinks"), '<h3 class="st-sub">'+esc(ApocryphaPrefs.t("References"))+'</h3>'+(outgoing.map(l=>row(l,l.target)).join('')||'<p class="ap-muted">'+esc(ApocryphaPrefs.t("No linked references."))+'</p>')+'<h3 class="st-sub">'+esc(ApocryphaPrefs.t("Backlinks"))+'</h3>'+(incoming.map(l=>row(l,l.source)).join('')||'<p class="ap-muted">'+esc(ApocryphaPrefs.t("No backlinks."))+'</p>'),btn('story-link',ApocryphaPrefs.t("+ Link reference"),ref));
}
function row(e,extra=''){return '<div class="st-row"><div>'+go('lore/'+e.id,e.title)+ '<small>'+esc(e.kind==='event'?(e.date||'Undated'):e.kind==='scene'?(e.stage||'Idea'):e.category||e.kind)+' · '+esc(e.canon||'Undecided')+'</small></div>'+extra+'</div>';}
function group(title,body){return '<section class="st-panel"><h2>'+esc(title)+'</h2>'+body+'</section>';}
function chooseProject(route){return head(ApocryphaPrefs.t("STORY DEVELOPMENT"),"Choose a project","Tools are organized by project. Linked references can span projects in the same universe.")+'<div class="st-tools">'+db.folders.map(p=>'<button type="button" data-go="'+route+'/'+esc(p.id)+'"><strong>'+esc(p.name)+'</strong></button>').join('')+'</div>'+(db.folders.length?'':go('projects','Create a project first'));}

const graphKey=(pid,family)=>{const u=project(pid)?.universeId;return (u?'universe:'+u:'project:'+pid)+':'+(family?'family':'network');};
function initialPositions(nodes,rels,family){
 const positions=new Map(),cols=4;
 if(family){
  const levels=new Map(nodes.map(n=>[n.id,0]));
  for(let j=0;j<nodes.length;j++){let change=false;for(const e of rels.filter(r=>r.category==='Parent of')){const k=Math.min(nodes.length-1,levels.get(e.from)+1);if(k>levels.get(e.to)){levels.set(e.to,k);change=true;}}if(!change)break;}
  const groups=new Map();for(const c of nodes){const l=levels.get(c.id);if(!groups.has(l))groups.set(l,[]);groups.get(l).push(c);}
  let y=85;for(const [,g] of [...groups.entries()].sort((a,b)=>a[0]-b[0])){g.forEach((n,i)=>positions.set(n.id,{x:150+(i%cols)*280,y:y+Math.floor(i/cols)*130}));y+=Math.ceil(g.length/cols)*150;}
 }else nodes.forEach((n,i)=>positions.set(n.id,{x:150+(i%cols)*280,y:85+Math.floor(i/cols)*150}));
 return positions;
}
function edgeGeometry(a,b){
 const dx=b.x-a.x,dy=b.y-a.y;
 if(!dx&&!dy)return {x1:a.x,y1:a.y,x2:b.x,y2:b.y,lx:a.x,ly:a.y-34};
 const scale=Math.min(93/Math.max(Math.abs(dx),0.001),24/Math.max(Math.abs(dy),0.001),.43);
 return {x1:a.x+dx*scale,y1:a.y+dy*scale,x2:b.x-dx*scale,y2:b.y-dy*scale,lx:(a.x+b.x)/2,ly:(a.y+b.y)/2-9};
}
function graph(pid,family){
 const ids=scope(pid),nodes=db.characters.filter(c=>ids.has(c.project_id)),rels=items().filter(e=>e.kind==='relation'&&ids.has(e.project_id)&&nodes.some(c=>c.id===e.from)&&nodes.some(c=>c.id===e.to)&&(!family||['Parent of','Sibling of','Partner of'].includes(e.category)));
 if(!nodes.length)return empty('Add characters to this project or universe first.');
 const key=graphKey(pid,family),saved=localStore.graphLayouts.read(key),positions=initialPositions(nodes,rels,family);
 for(const c of nodes)if(Object.hasOwn(saved,c.id))positions.set(c.id,saved[c.id]);
 const width=1200,height=Math.max(600,...[...positions.values()].map(p=>p.y+110)),marker=family?'st-arrow-family':'st-arrow-network';
 const edges=rels.map(e=>{const g=edgeGeometry(positions.get(e.from),positions.get(e.to));return '<g data-st-edge data-from="'+esc(e.from)+'" data-to="'+esc(e.to)+'"><line x1="'+g.x1+'" y1="'+g.y1+'" x2="'+g.x2+'" y2="'+g.y2+'" stroke="var(--ap-accent,#8EA39D)" stroke-width="2" '+(e.category==='Parent of'?'marker-end="url(#'+marker+')"':'')+'/><text x="'+g.lx+'" y="'+g.ly+'" text-anchor="middle" class="st-edge-label">'+esc(ApocryphaPrefs.t(e.category))+'</text></g>';}).join('');
 return '<div class="st-map" data-st-map="'+esc(key)+'"><div class="st-map-toolbar"><span>'+esc(ApocryphaPrefs.t("Drag nodes to arrange · Click to open profile · Arrow keys to move"))+'</span><button type="button" class="il-secondary" data-st-reset>'+esc(ApocryphaPrefs.t("Reset layout"))+'</button><small role="status" data-st-status>'+(Object.keys(saved).length?'Layout saved on this device':'Automatic layout')+'</small></div><div class="st-graph"><svg role="group" aria-label="'+(family?'Family tree':'Relationship map')+'" viewBox="0 0 '+width+' '+height+'" xmlns="http://www.w3.org/2000/svg"><defs><marker id="'+marker+'" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6" fill="var(--ap-muted,#637179)"/></marker></defs>'+edges+nodes.map(c=>{const p=positions.get(c.id);return '<g role="button" tabindex="0" data-st-node="'+esc(c.id)+'" data-x="'+p.x+'" data-y="'+p.y+'" transform="translate('+p.x+' '+p.y+')" aria-label="'+esc(c.name)+'; drag or use arrow keys to move, Enter to open profile"><rect x="-91" y="-22" width="182" height="44" rx="8" fill="var(--ap-surface,#D9DFE3)" stroke="var(--ap-harbor,#B0C0CC)"/><text x="0" y="4" text-anchor="middle" fill="var(--ap-ink,#363E4F)" font-size="12">'+esc(Array.from(c.name).slice(0,24).join(''))+'</text><title>'+esc(c.name)+'</title></g>';}).join('')+'</svg></div></div>';
}
const nodePosition=n=>({x:Number(n.dataset.x),y:Number(n.dataset.y)});
function moveGraphNode(node,x,y){
 const svg=node.ownerSVGElement,view=svg.viewBox.baseVal;
 const p={x:Math.round(Math.max(100,Math.min(1100,x))),y:Math.round(Math.max(35,Math.min(100000,view.height-35,y)))};
 node.dataset.x=p.x;node.dataset.y=p.y;node.setAttribute('transform','translate('+p.x+' '+p.y+')');
 const positions=new Map([...svg.querySelectorAll('[data-st-node]')].map(n=>[n.dataset.stNode,nodePosition(n)]));
 for(const e of svg.querySelectorAll('[data-st-edge]')){
  if(e.dataset.from!==node.dataset.stNode&&e.dataset.to!==node.dataset.stNode)continue;
  const g=edgeGeometry(positions.get(e.dataset.from),positions.get(e.dataset.to)),line=e.querySelector('line'),label=e.querySelector('text');
  for(const k of ['x1','y1','x2','y2'])line.setAttribute(k,g[k]);label.setAttribute('x',g.lx);label.setAttribute('y',g.ly);
 }
 return p;
}
function saveGraphNode(node,previous){
 const map=node.closest('[data-st-map]'),status=map.querySelector('[data-st-status]');
 try{localStore.graphLayouts.save(map.dataset.stMap,node.dataset.stNode,nodePosition(node));status.textContent='Layout saved on this device';}
 catch(e){moveGraphNode(node,previous.x,previous.y);status.textContent='Layout not saved: '+e.message;}
}
function graphPoint(svg,e){const matrix=svg.getScreenCTM();if(!matrix)return null;const point=svg.createSVGPoint();point.x=e.clientX;point.y=e.clientY;return point.matrixTransform(matrix.inverse());}
function installGraphEvents(){
 let drag=null;
 document.addEventListener('pointerdown',e=>{
  const node=e.target.closest('[data-st-node]');if(!node||drag||e.button!==0)return;
  const p=graphPoint(node.ownerSVGElement,e);if(!p)return;
  drag={node,id:e.pointerId,origin:nodePosition(node),start:p,clientX:e.clientX,clientY:e.clientY,moved:false};
  node.focus({preventScroll:true});node.setPointerCapture(e.pointerId);e.preventDefault();
 });
 document.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.node.isConnected){drag=null;return;}
  if(!drag.moved&&Math.hypot(e.clientX-drag.clientX,e.clientY-drag.clientY)<4)return;
  const p=graphPoint(drag.node.ownerSVGElement,e);if(!p)return;
  drag.moved=true;drag.node.classList.add('st-dragging');moveGraphNode(drag.node,drag.origin.x+p.x-drag.start.x,drag.origin.y+p.y-drag.start.y);
 });
 function finish(e,cancel){
  if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;
  d.node.classList.remove('st-dragging');if(!d.node.isConnected)return;
  if(cancel){if(d.moved)moveGraphNode(d.node,d.origin.x,d.origin.y);}
  else if(d.moved)saveGraphNode(d.node,d.origin);
  else location.hash='character/'+d.node.dataset.stNode;
 }
 document.addEventListener('pointerup',e=>finish(e,false));
 document.addEventListener('pointercancel',e=>finish(e,true));
 document.addEventListener('lostpointercapture',e=>finish(e,true));
 document.addEventListener('keydown',e=>{
  const n=e.target.closest?.('[data-st-node]');if(!n)return;
  if(e.key==='Enter'||e.key===' '){e.preventDefault();location.hash='character/'+n.dataset.stNode;return;}
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!delta)return;
  e.preventDefault();const p=nodePosition(n),step=e.shiftKey?40:10;moveGraphNode(n,p.x+delta[0]*step,p.y+delta[1]*step);saveGraphNode(n,p);
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-st-reset]');if(!b)return;
  const map=b.closest('[data-st-map]');if(!confirm('Reset the positions in this map? Relationships will not be changed.'))return;
  try{localStore.graphLayouts.reset(map.dataset.stMap);window.dispatchEvent(new Event('hashchange'));}
  catch(err){map.querySelector('[data-st-status]').textContent='Reset failed: '+err.message;}
 });
}
function render(route,id){
 if(route==='workspace')return {title:'Workspace',action:'',body:head(ApocryphaPrefs.t("LOCAL WORKSPACE"),ApocryphaPrefs.t("Backup & sharing"),ApocryphaPrefs.t("Your data stays in this browser unless you explicitly export or share it."))+group(ApocryphaPrefs.t("Full workspace backup"),'<p>Includes projects, universes, characters, images, lore, scenes, relationships, manuscripts, drafts and version history.</p>'+btn('story-backup',ApocryphaPrefs.t("Download backup"),'',true)+' '+btn('story-restore',ApocryphaPrefs.t("Restore backup"))+'<p class="ap-muted">'+esc(ApocryphaPrefs.t("Restore replaces the current local workspace. Keep a separate copy of your backup."))+'</p>')+group(ApocryphaPrefs.t("Share a text snapshot"),'<p>Create a read-only link containing only a selected text entry or manuscript. Anyone with the link can read its contents; links are not revocable and do not update automatically. No portrait or private notes are included.</p>'+btn('story-share',ApocryphaPrefs.t("Create snapshot link")))+group(ApocryphaPrefs.t("Cloud workspace"),'<p>'+esc(ApocryphaPrefs.t("Not connected. Authentication, server storage, live sync and public publishing require a dedicated backend."))+'</p>')};
 if(route==='share'){let data;try{if(!id||id.length>16000)throw Error();data=JSON.parse(decodeURIComponent(id));if(typeof data.title!=='string'||typeof data.text!=='string')throw Error();}catch{return {title:'Invalid link',action:'',body:head('SHARED SNAPSHOT',"Invalid or incomplete link","")};}return {title:'Shared snapshot',action:'',body:head('READ ONLY · SNAPSHOT',data.title,'This copy is embedded in the link, not synchronized.')+'<article class="st-reading">'+esc(data.text)+'</article>'};}
 if(route==='lore'){
  const e=entry(id);if(!e)return {title:'Not found',body:head(ApocryphaPrefs.t("STORY BIBLE"),"Entry not found",""),action:''};
  const dest=({lore:'wiki',event:'timeline',scene:'plot',relation:'relationships',issue:'canon'})[e.kind]||'wiki';
  return {title:e.title,action:btn('story-edit',ApocryphaPrefs.t("Edit entry"),e.id,true),body:go(dest+'/'+e.project_id,'← Back to '+dest)+head(e.kind.toUpperCase(),e.title,project(e.project_id)?.name||'Project')+'<div class="st-tags">'+tag(e.canon||'Undecided')+tag(e.category||e.kind)+(e.date?tag(e.date):'')+(e.stage?tag(e.stage):'')+'</div><article class="st-reading">'+esc(e.text||'')+'</article>'+(e.kind==='relation'?'<p>'+refLink('character:'+e.from)+' → '+refLink('character:'+e.to)+'</p>':'')+references('entry:'+e.id,e.project_id)+btn('story-delete',ApocryphaPrefs.t("Delete entry"),id)};
 }
 if(route==='story-tools')return {title:'Story tools',action:'',body:head(ApocryphaPrefs.t("STORY DEVELOPMENT"),ApocryphaPrefs.t("Develop your worlds"),ApocryphaPrefs.t("Choose a project to begin."))+db.folders.map(p=>'<div class="st-panel"><h2>'+esc(p.name)+'</h2>'+projectSection(p.id)+'</div>').join('')+(db.folders.length?'':go('projects','Create a project first'))};
 const p=project(id);if(!p)return {title:'Choose project',action:'',body:chooseProject(route)};
 const list=items().filter(e=>e.project_id===id),prefix=go('project/'+id,'← '+p.name);
 let title='',body='',action='';
 if(route==='wiki'){title=ApocryphaPrefs.t("Worldbuilding wiki");action=btn('story-new-lore',ApocryphaPrefs.t("+ New entry"),id,true);body=head(ApocryphaPrefs.t("STORY BIBLE"),title,'Lore, glossary, canon rules and linked references.')+types.map(t=>section(t,list.filter(e=>e.kind==='lore'&&e.category===t).map(e=>row(e)).join('')||empty(ApocryphaPrefs.t("No entries yet.")))).join('');}
 if(route==='timeline'){title=ApocryphaPrefs.t("Canon timeline");action=btn('story-new-event',ApocryphaPrefs.t("+ Add event"),id,true);body=head(ApocryphaPrefs.t("CHRONOLOGY"),title,'Use a numeric order for fictional calendars, eras or dates. Events sort by that order.')+'<div class="st-timeline">'+list.filter(e=>e.kind==='event').sort((a,b)=>(Number(a.order)||0)-(Number(b.order)||0)).map(e=>'<div class="st-event"><small>'+esc(e.date||'Undated')+' · Order '+esc(e.order)+'</small>'+row(e)+'<p>'+esc(e.text||'')+'</p></div>').join('')+'</div>'+(list.some(e=>e.kind==='event')?'':empty(ApocryphaPrefs.t("No events yet.")));}
 if(route==='plot'){title=ApocryphaPrefs.t("Plot board");action=btn('story-new-scene',ApocryphaPrefs.t("+ Add scene"),id,true);body=head(ApocryphaPrefs.t("STORY DEVELOPMENT"),title,'Plan scenes, then move them through the writing workflow.')+'<div class="st-board">'+stages.map((s,i)=>'<section class="st-column" data-stage="'+i+'"><h2>'+esc(ApocryphaPrefs.t(s))+' <small>'+list.filter(e=>e.kind==='scene'&&e.stage===s).length+'</small></h2>'+list.filter(e=>e.kind==='scene'&&e.stage===s).map(e=>'<article class="st-scene" draggable="true" data-scene="'+esc(e.id)+'">'+go('lore/'+e.id,e.title)+'<p>'+esc(e.text||'')+'</p>'+tag(e.canon||'Undecided')+'<div>'+btn('story-stage-prev','←',e.id)+btn('story-stage-next','→',e.id)+'</div></article>').join('')+'</section>').join('')+'</div>';}
 if(route==='relationships'){title=ApocryphaPrefs.t("Relationship map");action=btn('story-new-relation',ApocryphaPrefs.t("+ Add relationship"),id,true);const rels=items().filter(e=>e.kind==='relation'&&scope(id).has(e.project_id));body=head(ApocryphaPrefs.t("CHARACTER NETWORK"),title,'Characters in this universe can be linked across projects. Drag nodes to arrange the map. Click a node to open its profile.')+section(ApocryphaPrefs.t("Network"),graph(id,false))+section(ApocryphaPrefs.t("Family tree"),graph(id,true))+section(ApocryphaPrefs.t("Relationships"),rels.map(e=>'<div class="st-row"><div>'+refLink('character:'+e.from)+' '+tag(e.category)+' '+refLink('character:'+e.to)+'<small>'+esc(e.canon||'Undecided')+'</small></div>'+go('lore/'+e.id,'Details')+'</div>').join('')||empty(ApocryphaPrefs.t("No relationships recorded.")));}
 if(route==='canon'){title=ApocryphaPrefs.t("Canon management");action=btn('story-new-issue',ApocryphaPrefs.t("+ Log continuity issue"),id,true);const issues=list.filter(e=>e.kind==='issue');body=head(ApocryphaPrefs.t("CONTINUITY"),title,'Track canon status and inconsistencies. Alternate universes stay independent.')+section(ApocryphaPrefs.t("Continuity issues"),issues.map(e=>row(e,btn('story-toggle-issue',e.resolved?'Reopen':'Resolve',e.id))).join('')||empty(ApocryphaPrefs.t("No continuity issues recorded.")))+section(ApocryphaPrefs.t("Canon rules"),list.filter(e=>e.kind==='lore'&&e.category==='Canon rule').map(e=>row(e)).join('')||empty('Add canon rules in the wiki.'),go('wiki/'+id,'Open wiki'))+section(ApocryphaPrefs.t("Continuity register"),canons.map(c=>group(c,list.filter(e=>(e.canon||'Undecided')===c).map(e=>row(e)).join('')||'<p class="ap-muted">'+esc(ApocryphaPrefs.t("No entries."))+'</p>')).join(''))+section(ApocryphaPrefs.t("Alternate continuity"),'<p>Make an independent universe in the same multiverse, with a reference to the source universe. Existing canon is not copied or modified.</p>'+btn('story-branch',ApocryphaPrefs.t("Create alternate universe"),id));}
 return {title,action,body:prefix+body};
}
const checked=async q=>{const r=await q;if(r.error)throw r.error;return r.data;};
async function refresh(route){await refreshData();if(route!==undefined&&location.hash.slice(1)!==route)location.hash=route;else window.dispatchEvent(new Event('hashchange'));}
async function saveEntry(kind,pid,e){
 const base=[{k:'title',l:'Title',req:true,v:e?.title||''},{k:'canon',l:'Continuity',t:'sel',o:canons,v:e?.canon||'Undecided'},{k:'text',l:'Description / notes',t:'area',v:e?.text||''}];
 if(kind==='lore')base.push({k:'category',l:'Entry type',t:'sel',o:types,v:e?.category||'Lore'});
 if(kind==='event')base.push({k:'date',l:'Date or era (fictional dates allowed)',v:e?.date||''},{k:'order',l:'Chronological order (number)',v:String(e?.order??0)});
 if(kind==='scene')base.push({k:'stage',l:'Progress',t:'sel',o:stages,v:e?.stage||'Idea'});
 let opts;
 if(kind==='relation'){opts=choices(db.characters.filter(c=>scope(pid).has(c.project_id)),c=>c.name+' · '+(project(c.project_id)?.name||''));if(opts.o.length<2)throw Error('Add at least two characters first.');base.push({k:'from',l:'From character',t:'sel',o:opts.o,v:opts.label(e?.from)},{k:'to',l:'To character',t:'sel',o:opts.o,v:opts.label(e?.to)},{k:'category',l:'Relationship type (direction matters)',t:'sel',o:relationTypes,v:e?.category||'Other'});}
 const v=await ask(e?'Edit entry':'New '+kind,base);if(!v)return;if(!val(v.title))throw Error('Enter a title.');
 const data={kind,project_id:pid,title:val(v.title).slice(0,200),text:val(v.text),canon:v.canon};
 if(kind==='lore')data.category=v.category;
 if(kind==='event'){if(!Number.isFinite(Number(v.order)))throw Error('Enter a numeric order.');data.date=val(v.date);data.order=Number(v.order);}
 if(kind==='scene')data.stage=v.stage;
 if(kind==='issue')data.resolved=e?.resolved||false;
 if(kind==='relation'){data.from=opts.id(v.from);data.to=opts.id(v.to);data.category=v.category;if(data.from===data.to)throw Error('Choose different characters.');
 if(data.category==='Parent of'){const seen=new Set([data.to]);let change=true;while(change){change=false;for(const r of items().filter(r=>r.kind==='relation'&&r.category==='Parent of'&&r.id!==e?.id)){if(seen.has(r.from)&&!seen.has(r.to)){seen.add(r.to);change=true;}}}if(seen.has(data.from))throw Error('This parent relationship would create a family cycle.');}}
 const record=e?await checked(localStore.from('world_entries').update(data).eq('id',e.id).select().single()):await checked(localStore.from('world_entries').insert(data).select().single());await refresh('lore/'+record.id);
}
async function stage(id,s){if(!stages.includes(s))return;const e=entry(id);if(!e||e.kind!=='scene')return;await checked(localStore.from('world_entries').update({stage:s}).eq('id',id));await refresh();}
function download(name,content){const url=URL.createObjectURL(new Blob([content],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
const key='interleaf.workspace.v1';
function backup(){return {format:'apocrypha-backup-v1',workspace:JSON.parse(localStorage.getItem(key)||'null'),drafts:localWorkDrafts()};}
function downloadBackup(){download('apocrypha-backup-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(backup()));}
function validateBackup(b){
 if(b?.format!=='apocrypha-backup-v1'||!Array.isArray(b.drafts))throw Error('Not an Apocrypha backup.');
 const tables=['folders','books','works','carousel_slides','contributors','universes','multiverses','characters','world_entries','world_links'];
 const w=b.workspace||{rows:Object.fromEntries(tables.map(t=>[t,[]])),images:{},echoes:{}};
 if(!w.rows||!w.images||!w.echoes||typeof w.images!=='object'||Array.isArray(w.images))throw Error('Invalid backup.');
 const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,160}$/.test(v);
 for(const t of tables){if(!Object.hasOwn(w.rows,t)&&['universes','multiverses','characters','world_entries','world_links'].includes(t))w.rows[t]=[];if(!Array.isArray(w.rows[t])||w.rows[t].some(r=>!r||!id(r.id)))throw Error('Invalid '+t);const ids=w.rows[t].map(r=>r.id);if(new Set(ids).size!==ids.length)throw Error('Duplicate IDs.');}
 for(const [k,v] of Object.entries(w.images)){if(!/^[A-Za-z0-9_./-]+$/.test(k)||typeof v!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v))throw Error('Invalid image.');}
 for(const r of Object.values(w.rows).flat()){for(const k of ['folder_id','book_id','parent_id','project_id','universe_id','multiverse_id','notes_page_id','from','to','created_by'])if(r[k]!=null&&!id(r[k]))throw Error('Invalid reference.');}
 for(const d of b.drafts){if(!id(d?.id)||!id(d.bookId)||!d.fields||typeof d.fields.text!=='string')throw Error('Invalid draft.');}
 return {w,drafts:b.drafts};
}
async function restore(){
 const v=await ask('Restore workspace backup',[{k:'backupText',l:'Paste the contents of your downloaded JSON backup',t:'area'}]);if(!v)return;
 let b;try{b=JSON.parse(v.backupText);}catch{throw Error('Invalid JSON.');}const next=validateBackup(b);
 if(!confirm('Replace this browser’s entire workspace and drafts with the backup? Download the current backup first if needed.'))return;
 const dk=draftStorageKey(),old=localStorage.getItem(key),oldDraft=localStorage.getItem(dk);
 try{localStorage.setItem(key,JSON.stringify(next.w));localStorage.setItem(dk,JSON.stringify(next.drafts));}
 catch(e){try{if(old===null)localStorage.removeItem(key);else localStorage.setItem(key,old);if(oldDraft===null)localStorage.removeItem(dk);else localStorage.setItem(dk,oldDraft);}catch{}throw Error('Restore failed. Check browser storage capacity.');}await refresh('workspace');
}
async function share(){
 const sources=[...items().filter(e=>e.kind!=='relation').map(e=>({id:e.id,title:e.title,text:e.text||''})),...db.works.filter(w=>w.kind==='Tulisan').map(w=>({id:w.id,title:w.title,text:new DOMParser().parseFromString(sanitizeRichHTML(w.text),'text/html').body.textContent||''}))];
 if(!sources.length)throw Error('Create a wiki entry or save a manuscript first.');
 const opts=choices(sources,x=>x.title),v=await ask('Share a text snapshot',[{k:'source',l:'Choose a single entry or saved manuscript',t:'sel',o:opts.o}]);if(!v)return;
 const x=sources.find(x=>x.id===opts.id(v.source));if(!x)return;
 if(!confirm('Anyone with this link can read the selected text. This link cannot be revoked. Continue?'))return;
 const payload=encodeURIComponent(JSON.stringify({title:x.title,text:x.text}));if(payload.length>15000)throw Error('This text is too long for a snapshot link. Export the manuscript instead.');
 const url=location.origin+location.pathname+'#share/'+payload;
 await ask('Copy this read-only snapshot link',[{k:'url',l:'Share link (copy manually)',t:'area',v:url}]);
}
let busy=false;
async function action(act,id,route){
 if(busy||$('#dlg').open)return;busy=true;
 try{
 if(act==='story-backup'){downloadBackup();return;}
 if(act==='story-restore'){await restore();return;}
 if(act==='story-share'){await share();return;}
 if(act==='story-link'){const t=target(id);if(!t)throw Error('Reference source not found.');const [k,r]=id.split(':'),pid=k==='page'?db.books.find(b=>b.id===r)?.fid:k==='character'?db.characters.find(c=>c.id===r)?.project_id:entry(r)?.project_id;const opts=choices(targets(pid).filter(x=>x.id!==id),x=>x.kind+' · '+x.name);if(!opts.o.length)throw Error('Create another page, character or lore entry first.');const v=await ask('Link reference',[{k:'target',l:'Target',t:'sel',o:opts.o},{k:'label',l:'Relationship / note',v:'Related'}]);if(v){const dest=opts.id(v.target);if(!dest)throw Error('Choose a target.');if(links().some(l=>l.source===id&&l.target===dest))throw Error('Already linked.');await checked(localStore.from('world_links').insert({project_id:pid,source:id,target:dest,label:val(v.label)}));await refresh();}return;}
 if(act==='story-unlink'){if(confirm('Remove this reference?')){await checked(localStore.from('world_links').delete().eq('id',id));await refresh();}return;}
 if(act==='story-branch'){const p=project(id),u=db.universes.find(x=>x.id===p?.universeId);const v=await ask('New alternate universe',[{k:'name',l:'Name',req:true},{k:'description',l:'Divergence from canon',t:'area'}]);if(v){if(!val(v.name))throw Error('Enter a name.');const r=await checked(localStore.from('universes').insert({name:val(v.name),description:(u?'Alternate continuity of '+u.name+'\n':'Alternate continuity of '+p.name+'\n')+val(v.description),multiverse_id:u?.multiverse_id||null,source_universe_id:u?.id||null,source_project_id:p.id}).select().single());await refresh('universe/'+r.id);}return;}
 if(act.startsWith('story-new-')){if(!project(id))throw Error('Choose a project first.');await saveEntry(act.slice(10),id,null);return;}
 const e=entry(id);if(!e)throw Error('Entry not found.');
 if(act==='story-edit')await saveEntry(e.kind,e.project_id,e);
 else if(act==='story-delete'){if(!confirm('Delete this entry and its references?'))return;await checked(localStore.from('world_entries').delete().eq('id',id));for(const l of links().filter(l=>l.source==='entry:'+id||l.target==='entry:'+id))await checked(localStore.from('world_links').delete().eq('id',l.id));await refresh(({lore:'wiki',event:'timeline',scene:'plot',relation:'relationships',issue:'canon'})[e.kind]+'/'+e.project_id);}
 else if(act==='story-toggle-issue'){await checked(localStore.from('world_entries').update({resolved:!e.resolved}).eq('id',id));await refresh();}
 else if(act.startsWith('story-stage-')){const i=stages.indexOf(e.stage);await stage(id,stages[Math.max(0,Math.min(stages.length-1,i+(act.endsWith('next')?1:-1)))]);}
 }finally{busy=false;}
}
if(typeof document!=='undefined'){
 installGraphEvents();
 document.addEventListener('dragstart',e=>{const card=e.target.closest('[data-scene]');if(card)e.dataTransfer.setData('text/plain',card.dataset.scene);});
 document.addEventListener('dragover',e=>{if(e.target.closest('[data-stage]'))e.preventDefault();});
 document.addEventListener('drop',e=>{const col=e.target.closest('[data-stage]');if(!col)return;e.preventDefault();stage(e.dataTransfer.getData('text/plain'),stages[Number(col.dataset.stage)]).catch(err=>alert(err.message));});
}
window.ApocryphaStory={render,action,projectSection,references,validateBackup};
})();
