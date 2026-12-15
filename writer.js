
/* Interleaf document editor. Browser-local drafts; no network or authentication. */
(function(){
'use strict';
let active=null;
const by=(root,s)=>root.querySelector(s);
const icon=(name)=>deskIcon(name);
function htmlOf(editor){
 // Use the original allow-list; a wrapper marks this as HTML, including escaped plain text.
 return sanitizeRichHTML('<div>'+editor.innerHTML+'</div>').replace(/^<div>|<\/div>$/g,'') || '<p><br></p>';
}
function countWords(text){
 const clean=String(text||'').trim();
 if(!clean)return 0;
 if(typeof Intl.Segmenter==='function'){
  return [...new Intl.Segmenter(undefined,{granularity:'word'}).segment(clean)].filter(s=>s.isWordLike).length;
 }
 return clean.split(/\s+/u).length;
}
function tool(cmd,label,caption){return '<button type="button" class="iw-tool" data-cmd="'+cmd+'" title="'+esc(label)+'" aria-label="'+esc(label)+'">'+caption+'</button>';}
function group(...buttons){return '<div class="iw-group">'+buttons.join('')+'</div>';}
function template(d,book){
 const toolbar=group(tool('undo','Undo (Ctrl+Z)','↶'),tool('redo','Redo (Ctrl+Shift+Z)','↷'))+
 group('<label class="iw-format"><span class="iw-sr">Paragraph style</span><select data-format aria-label="Paragraph style"><option value="p">Normal text</option><option value="h2">Heading 1</option><option value="h3">Heading 2</option><option value="blockquote">Quote</option></select></label>')+
 group(tool('bold','Bold (Ctrl+B)','<b>B</b>'),tool('italic','Italic (Ctrl+I)','<i>I</i>'),tool('underline','Underline (Ctrl+U)','<u>U</u>'),tool('strikeThrough','Strikethrough','<s>S</s>'))+
 group(tool('justifyLeft','Align left','<svg viewBox="0 0 24 24"><path d="M4 5h16M4 10h10M4 15h16M4 20h10"/></svg>'),tool('justifyCenter','Align center','<svg viewBox="0 0 24 24"><path d="M4 5h16M7 10h10M4 15h16M7 20h10"/></svg>'),tool('justifyRight','Align right','<svg viewBox="0 0 24 24"><path d="M4 5h16M10 10h10M4 15h16M10 20h10"/></svg>'),tool('justifyFull','Justify','<svg viewBox="0 0 24 24"><path d="M4 5h16M4 10h16M4 15h16M4 20h16"/></svg>'))+
 group(tool('insertUnorderedList','Bulleted list','• ≡'),tool('insertOrderedList','Numbered list','1 ≡'),tool('removeFormat','Clear formatting','Tₓ'))+
 group('<button type="button" class="iw-tool iw-labeled" data-iw="find">'+icon('search')+' Find &amp; replace</button>','<button type="button" class="iw-tool iw-labeled" data-iw="outline">'+icon('file')+' Outline</button>')+
 group('<button type="button" class="iw-tool iw-labeled" data-iw="footnote">¹ Footnote</button>','<button type="button" class="iw-tool iw-labeled" data-iw="history">↶ History</button>');
 return '<main class="iw-shell" data-iw-root data-theme="paper"><header class="iw-top"><div class="iw-top-left"><button type="button" class="iw-back" data-iw="back" aria-label="Back to writing">←</button><div class="iw-breadcrumb"><span>INTERLEAF / WRITING STUDIO</span><strong>'+esc(book.title)+'</strong></div></div><div class="iw-top-actions"><span class="iw-save-state" role="status" data-save-state>Saved on this device</span><button class="iw-button iw-quiet" type="button" data-iw="focus">Focus</button><button class="iw-button iw-quiet" type="button" data-iw="settings">View</button><button class="iw-button iw-quiet" type="button" data-iw="exports">Export</button><button class="iw-button iw-primary" type="button" data-iw="save">Save to library</button></div></header>'+
 '<div class="iw-toolbar" role="toolbar" aria-label="Text formatting">'+toolbar+'</div>'+
 '<div class="iw-find" data-find-panel hidden><label>Find<input data-find placeholder="Find text"></label><label>Replace with<input data-replace placeholder="Replace with"></label><label class="iw-check"><input type="checkbox" data-case> Match case</label><div class="iw-find-actions"><span data-match-count role="status">0 matches</span><button type="button" data-iw="previous">↑</button><button type="button" data-iw="next">↓</button><button type="button" data-iw="replace">Replace</button><button type="button" data-iw="replace-all">Replace all</button><button type="button" data-iw="close-find" aria-label="Close find">×</button></div></div>'+
 '<div class="iw-settings" data-settings hidden><label>Theme<select data-pref="theme"><option value="paper">Paper</option><option value="sepia">Sepia</option><option value="dark">Dark</option></select></label><label>Typeface<select data-pref="font"><option value="serif">Serif</option><option value="sans">Sans serif</option><option value="mono">Monospace</option></select></label><label>Text size<select data-pref="size"><option>16</option><option>18</option><option>20</option><option>22</option><option>24</option><option>28</option></select></label><label>Line spacing<select data-pref="spacing"><option value="1.5">1.5</option><option value="1.8">1.8</option><option value="2">2.0</option></select></label><label class="iw-check"><input data-pref="spell" type="checkbox"> Spellcheck</label> </div>'+
 '<div class="iw-aux" data-history-panel hidden><div class="iw-aux-head"><strong>Version history</strong><button type="button" data-iw="checkpoint">Save version</button><button type="button" data-iw="history">Close</button></div><p>Local checkpoints, automatically saved at most once every two minutes. Restore backs up the current draft.</p><div data-history-list></div></div>'+
 '<div class="iw-aux" data-export-panel hidden><div class="iw-aux-head"><strong>Export manuscript</strong><button type="button" data-iw="exports">Close</button></div><div class="iw-export-buttons"><button type="button" data-export="docx">Word (.docx)</button><button type="button" data-export="pdf">Print / Save PDF</button><button type="button" data-export="md">Markdown (.md)</button><button type="button" data-export="html">HTML (.html)</button><button type="button" data-export="txt">Plain text (.txt)</button></div></div>'+
 '<div class="iw-body"><aside class="iw-outline" data-outline hidden><div class="iw-outline-head"><strong>Document outline</strong><button type="button" data-iw="outline" aria-label="Close outline">×</button></div><div data-outline-list></div></aside><div class="iw-canvas"><article class="iw-page"><span class="iw-kicker">DRAFT · PRIVATE WORKSPACE</span><input class="iw-title" data-title placeholder="Untitled draft" aria-label="Draft title" value="'+esc(d.fields.title||'')+'"><input class="iw-author" data-author placeholder="Author name (optional)" aria-label="Author name" value="'+esc(d.fields.author||'')+'"><div class="iw-editor" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Manuscript" data-editor data-placeholder="Begin writing here…"></div><section class="iw-notes" data-notes hidden><h2>Footnotes</h2><div data-notes-list></div></section></article></div></div>'+
 '<footer class="iw-footer"><div class="iw-stats"><span data-words>0 words</span><span data-chars>0 characters</span><span data-read>0 min read</span><span data-selection></span></div><div><button type="button" data-iw="save-draft">Save draft</button><span>Local autosave</span></div></footer></main>';
}
function literalMatches(text,query,matchCase){
 if(!query)return [];
 const regex=new RegExp(query.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&'),matchCase?'gu':'giu');
 return [...text.matchAll(regex)].map(m=>({start:m.index,end:m.index+m[0].length}));
}
function textGroups(editor){
 // Match across inline formatting, never across separate paragraphs or explicit breaks.
 const groups=[];let current=null;
 const block=new Set(['P','DIV','H2','H3','LI','BLOCKQUOTE','UL','OL']);
 function boundary(){current=null;}
 function walk(node){
  if(node.nodeType===3){
   if(!node.data)return;
   if(!current){current={text:'',nodes:[]};groups.push(current);}
   const start=current.text.length;current.text+=node.data;current.nodes.push({node,start,end:current.text.length});return;
  }
  if(node.nodeType!==1)return;
  if(node.matches?.('sup[data-il-note]')){boundary();return;}
  const isBlock=block.has(node.tagName);
  if(isBlock||node.tagName==='BR')boundary();
  for(const child of node.childNodes)walk(child);
  if(isBlock||node.tagName==='BR')boundary();
 }
 for(const child of editor.childNodes)walk(child);
 return groups;
}
function findRanges(editor,query,caseSensitive){
 const ranges=[];
 for(const g of textGroups(editor)){
  for(const m of literalMatches(g.text,query,caseSensitive)){
   const first=g.nodes.find(n=>m.start>=n.start&&m.start<n.end);
   const last=g.nodes.find(n=>m.end>n.start&&m.end<=n.end);
   if(first&&last){const r=document.createRange();r.setStart(first.node,m.start-first.start);r.setEnd(last.node,m.end-last.start);ranges.push(r);}
  }
 }
 return ranges;
}
function unmount(){
 if(!active)return true;
 const x=active;
 if(!x.flush()){
  history.replaceState(null,'','#editor/'+x.id);
  return false;
 }
 x.cleanup();active=null;return true;
}
function mount(container,id){
 const draft=localWorkDraft(id),book=draft&&db.books.find(b=>b.id===draft.bookId);
 if(!draft||!book){container.innerHTML='<main class="iw-missing"><h1>Draft not found</h1><p>This draft may have been removed from this browser.</p><button data-go="all" class="btn">Back to writings</button></main>';return;}
 container.innerHTML=template(draft,book);
 const root=by(container,'[data-iw-root]'),editor=by(root,'[data-editor]'),title=by(root,'[data-title]'),author=by(root,'[data-author]'),status=by(root,'[data-save-state]');
 editor.innerHTML=sanitizeRichHTML(draft.fields.text||'');
 let dirty=false,timer=null,selected=null,findIndex=-1,saving=false,historyStack=[editor.innerHTML],historyPos=0;
 const tools=window.InterleafWriterTools;
 let versions=Array.isArray(draft.versions)?draft.versions:[];
 const historyPanel=by(root,'[data-history-panel]');
 const exportPanel=by(root,'[data-export-panel]');
 const prefKey='interleaf.writer.preferences.v1';
 let prefs={theme:'paper',font:'serif',size:'20',spacing:'1.8',spell:true};
 try{const stored=JSON.parse(localStorage.getItem(prefKey)||'{}');for(const k of Object.keys(prefs))if(stored[k]!==undefined)prefs[k]=stored[k];}catch{}
 function applyPrefs(){
  root.dataset.theme=['paper','sepia','dark'].includes(prefs.theme)?prefs.theme:'paper';
  root.dataset.font=['serif','sans','mono'].includes(prefs.font)?prefs.font:'serif';
  root.style.setProperty('--iw-size',([16,18,20,22,24,28].includes(Number(prefs.size))?Number(prefs.size):20)+'px');
  root.style.setProperty('--iw-spacing',['1.5','1.8','2'].includes(String(prefs.spacing))?String(prefs.spacing):'1.8');
  editor.spellcheck=!!prefs.spell;
  root.querySelectorAll('[data-pref]').forEach(el=>{if(el.type==='checkbox')el.checked=!!prefs[el.dataset.pref];else el.value=String(prefs[el.dataset.pref]);});
 }
 applyPrefs();
 function getText(){return editor.innerText||'';}
 function stats(){
  const text=getText(),n=countWords(text);
  by(root,'[data-words]').textContent=n.toLocaleString()+' words';
  by(root,'[data-chars]').textContent=Array.from(text).length.toLocaleString()+' characters';
  by(root,'[data-read]').textContent=(n?Math.max(1,Math.ceil(n/200)):0)+' min read';
  updateOutline();updateNotes();
 }
 function capture(){
  const s=window.getSelection();
  if(s&&s.rangeCount&&editor.contains(s.getRangeAt(0).commonAncestorContainer)){
   selected=s.getRangeAt(0).cloneRange();
   const text=s.toString();by(root,'[data-selection]').textContent=text?countWords(text)+' selected words':'';
  }else by(root,'[data-selection]').textContent='';
 }
 function restore(){
  const range=selected&&editor.contains(selected.commonAncestorContainer)?selected.cloneRange():null;
  editor.focus({preventScroll:true});
  const s=window.getSelection();
  if(range){s.removeAllRanges();s.addRange(range);}
 }
 function flush(){
  clearTimeout(timer);if(!dirty)return true;
  try{
   const fields={...draft.fields,title:title.value,author:author.value,kind:'Tulisan',text:htmlOf(editor)};
   // Wrapping plain HTML avoids repeated escaping in the shared reader sanitizer.
   if(!/<\/?(?:p|div|br|strong|b|em|i|u|s|ul|ol|li|blockquote|h[23])\b/i.test(fields.text))fields.text='<p>'+fields.text+'</p>';
   const now=Date.now();
   if(!versions.length||now-versions[0].at>=120000)versions=tools.checkpoint(versions,fields,'Autosave',now);
   storeLocalWorkDraft({...draft,fields,versions,updatedAt:now});
   draft.fields=fields;draft.versions=versions;dirty=false;status.textContent='Saved on this device';status.dataset.error='false';return true;
  }catch(e){status.textContent='Not saved: '+e.message;status.dataset.error='true';return false;}
 }
 function schedule(){dirty=true;status.dataset.error='false';status.textContent='Saving…';clearTimeout(timer);timer=setTimeout(flush,650);}
 function snapshot(){
  const value=editor.innerHTML;if(historyStack[historyPos]===value)return;
  historyStack=historyStack.slice(0,historyPos+1);historyStack.push(value);
  if(historyStack.length>100)historyStack.shift();historyPos=historyStack.length-1;
 }
 function changed(){updateNotes();snapshot();schedule();stats();findIndex=-1;updateMatches();}
 function undo(delta){
  const next=historyPos+delta;if(next<0||next>=historyStack.length)return;
  historyPos=next;editor.innerHTML=historyStack[next];selected=null;editor.focus();schedule();stats();findIndex=-1;updateMatches();
 }
 function format(cmd,value){
  if(cmd==='undo'||cmd==='redo'){undo(cmd==='undo'?-1:1);return;}
  restore();document.execCommand('styleWithCSS',false,false);document.execCommand(cmd,false,value??null);capture();changed();
 }
 function updateOutline(){
  const list=by(root,'[data-outline-list]');if(!list)return;
  const headings=[...editor.querySelectorAll('h2,h3')];
  list.innerHTML=headings.length?headings.map((h,i)=>'<button type="button" class="iw-outline-item '+(h.tagName==='H3'?'sub':'')+'" data-heading="'+i+'">'+esc(h.textContent||'Untitled heading')+'</button>').join(''):'<p>Add headings to navigate your draft.</p>';
 }
 const findPanel=by(root,'[data-find-panel]'),find=by(root,'[data-find]'),replacement=by(root,'[data-replace]'),matchCase=by(root,'[data-case]');
 function matches(){return findRanges(editor,find.value,matchCase.checked);}
 function updateMatches(){
  if(findPanel.hidden)return;
  const list=matches();
  by(root,'[data-match-count]').textContent=list.length?(findIndex>=0?((findIndex+1)+' / '):'')+list.length+' matches':'0 matches';
 }
 function showFind(){findPanel.hidden=false;root.classList.remove('iw-focus');find.focus();find.select();updateMatches();}
 function selectMatch(delta){
  const list=matches();if(!list.length){findIndex=-1;updateMatches();return;}
  findIndex=findIndex<0?(delta<0?list.length-1:0):(findIndex+delta+list.length)%list.length;
  const r=list[findIndex];editor.focus({preventScroll:true});const s=window.getSelection();s.removeAllRanges();s.addRange(r);selected=r.cloneRange();
  (r.startContainer.parentElement||editor).scrollIntoView({block:'nearest'});updateMatches();
 }
 function replaceMatches(all){
  const list=matches();if(!list.length)return;
  if(!all&&findIndex<0){selectMatch(1);return;}
  const targets=all?list.slice().reverse():[list[Math.min(findIndex,list.length-1)]];
  for(const r of targets){r.deleteContents();if(replacement.value)r.insertNode(document.createTextNode(replacement.value));}
  editor.normalize();selected=null;changed();
  if(!all)selectMatch(1);
 }
 async function saveLibrary(){
  if(saving)return;
  if(!flush())return;
  if(!getText().trim()){status.textContent='Write something before saving to the library.';return;}
  saving=true;const button=by(root,'[data-iw="save"]');button.disabled=true;editor.contentEditable='false';title.disabled=true;author.disabled=true;
  try{
   await publishWork({...draft.fields,title:title.value.trim()||'Untitled draft',author:author.value.trim()||'Anonymous',kind:'Tulisan',versions:tools.checkpoint(versions,draft.fields,'Saved to library',Date.now())},draft.bookId,draft.editWorkId||null,draft.id,false);
   dirty=false;location.hash='writing/'+book.id;
  }catch(e){status.textContent='Save failed: '+e.message;status.dataset.error='true';}
  finally{saving=false;button.disabled=false;editor.contentEditable='true';title.disabled=false;author.disabled=false;}
 }
 function updateNotes(){
  const notes=[...editor.querySelectorAll('sup[data-il-note]')];
  notes.forEach((n,i)=>{if(n.textContent!==String(i+1))n.textContent=String(i+1);n.contentEditable='false';n.title=n.getAttribute('data-il-note');});
  by(root,'[data-notes]').hidden=!notes.length;
  by(root,'[data-notes-list]').innerHTML=notes.map((n,i)=>'<div class="iw-note-row"><span>'+String(i+1)+'.</span><p>'+esc(n.getAttribute('data-il-note'))+'</p><button type="button" data-note-edit="'+i+'">Edit</button><button type="button" data-note-delete="'+i+'">Remove</button></div>').join('');
 }
 function addNote(){
  const value=prompt('Footnote text / citation');if(!value||!value.trim())return;
  restore();const sel=window.getSelection();
  if(!sel?.rangeCount||!editor.contains(sel.getRangeAt(0).commonAncestorContainer))return;
  const r=sel.getRangeAt(0);r.collapse(false);
  const sup=document.createElement('sup');sup.setAttribute('data-il-note',value.trim().slice(0,4000));sup.contentEditable='false';sup.textContent='1';r.insertNode(sup);
  r.setStartAfter(sup);r.collapse(true);sel.removeAllRanges();sel.addRange(r);capture();changed();
 }
 function editNote(i,remove){
  const n=editor.querySelectorAll('sup[data-il-note]')[i];if(!n)return;
  if(remove){if(!confirm('Remove this footnote?'))return;n.remove();}
  else{const v=prompt('Edit footnote',n.getAttribute('data-il-note'));if(v===null||!v.trim())return;n.setAttribute('data-il-note',v.trim().slice(0,4000));}
  changed();
 }
 function renderHistory(){
  by(root,'[data-history-list]').innerHTML=versions.length?versions.map((v,i)=>'<div class="iw-version-row"><div><strong>'+esc(v.label)+'</strong><small>'+esc(new Date(v.at).toLocaleString())+' · '+esc(v.fields.title||'Untitled')+'</small></div><button type="button" data-version-preview="'+i+'">Preview</button><button type="button" data-version-restore="'+i+'">Restore</button></div>').join(''):'<p>No checkpoints yet. Save a version to begin.</p>';
 }
 function makeCheckpoint(label){
  if(!flush())return false;
  const next=tools.checkpoint(versions,draft.fields,label,Date.now());
  try{storeLocalWorkDraft({...draft,versions:next,updatedAt:Date.now()});versions=next;draft.versions=next;renderHistory();return true;}
  catch(e){status.textContent='Version not saved: '+e.message;status.dataset.error='true';return false;}
 }
 function restoreVersion(i){
  const v=versions[i];if(!v||!confirm('Restore this version? Your current draft will be backed up first.'))return;
  if(!makeCheckpoint('Before restore'))return;
  title.value=v.fields.title||'';author.value=v.fields.author||'';editor.innerHTML=sanitizeRichHTML(v.fields.text||'');draft.fields={...v.fields};selected=null;changed();flush();renderHistory();
 }
 function exportCurrent(format){
  try{tools.exportDraft(format,{title:title.value,author:author.value,text:htmlOf(editor)});}
  catch(e){status.textContent='Export failed: '+e.message;status.dataset.error='true';}
 }
 function exportText(){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([title.value+'\n\n'+getText()],{type:'text/plain;charset=utf-8'}));a.href=url;a.download=(title.value.trim()||'draft').replace(/[\\/:*?"<>|]/g,'_')+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function goBack(){if(flush())location.hash='writing/'+book.id;}
 function onClick(e){
  const btn=e.target.closest('[data-cmd],[data-iw],[data-heading],[data-note-edit],[data-note-delete],[data-version-preview],[data-version-restore],[data-export]');if(!btn)return;
  if(saving)return;
  if(btn.dataset.noteEdit!==undefined){editNote(Number(btn.dataset.noteEdit),false);return;}
  if(btn.dataset.noteDelete!==undefined){editNote(Number(btn.dataset.noteDelete),true);return;}
  if(btn.dataset.versionPreview!==undefined){const v=versions[Number(btn.dataset.versionPreview)];if(v)try{tools.preview(v.fields);}catch(e){status.textContent=e.message;}return;}
  if(btn.dataset.versionRestore!==undefined){restoreVersion(Number(btn.dataset.versionRestore));return;}
  if(btn.dataset.export){exportCurrent(btn.dataset.export);return;}
  if(btn.dataset.cmd){format(btn.dataset.cmd);return;}
  if(btn.dataset.heading!==undefined){editor.querySelectorAll('h2,h3')[Number(btn.dataset.heading)]?.scrollIntoView({block:'start'});return;}
  switch(btn.dataset.iw){
   case 'back':goBack();break;
   case 'save':saveLibrary();break;
   case 'save-draft':makeCheckpoint('Manual save');break;
   case 'find':showFind();break;
   case 'close-find':findPanel.hidden=true;findIndex=-1;restore();break;
   case 'next':selectMatch(1);break;
   case 'previous':selectMatch(-1);break;
   case 'replace':replaceMatches(false);break;
   case 'replace-all':replaceMatches(true);break;
   case 'settings':{const panel=by(root,'[data-settings]');panel.hidden=!panel.hidden;break;}
   case 'outline':{const panel=by(root,'[data-outline]');panel.hidden=!panel.hidden;updateOutline();break;}
   case 'focus':root.classList.toggle('iw-focus');btn.textContent=root.classList.contains('iw-focus')?'Exit focus':'Focus';break;
   case 'export':exportCurrent('txt');break;
   case 'footnote':addNote();break;
   case 'history':historyPanel.hidden=!historyPanel.hidden;if(!historyPanel.hidden){flush();renderHistory();}break;
   case 'checkpoint':makeCheckpoint('Manual version');break;
   case 'exports':exportPanel.hidden=!exportPanel.hidden;break;
  }
 }
 function onKeys(e){
  const mod=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
  if(mod&&(key==='f'||key==='h')){e.preventDefault();showFind();if(key==='h')replacement.focus();return;}
  if(mod&&key==='s'){e.preventDefault();makeCheckpoint('Manual save');return;}
  if(mod&&editor.contains(e.target)&&(key==='z'||key==='y')){e.preventDefault();undo(key==='y'||e.shiftKey?1:-1);return;}
  if(e.key==='Escape'){if(!findPanel.hidden){findPanel.hidden=true;restore();}else if(root.classList.contains('iw-focus')){root.classList.remove('iw-focus');by(root,'[data-iw="focus"]').textContent='Focus';}}
  if(e.target===find&&e.key==='Enter'){e.preventDefault();selectMatch(e.shiftKey?-1:1);}
 }
 function onPageHide(){flush();}
 function onVisibility(){if(document.hidden)flush();}
 function beforeUnload(e){if(!flush()){e.preventDefault();e.returnValue='';}}
 root.addEventListener('click',onClick);
 root.addEventListener('mousedown',e=>{if(e.target.closest('[data-cmd],[data-iw="footnote"]'))e.preventDefault();});
 root.addEventListener('change',e=>{
  if(e.target.matches('[data-format]')){format('formatBlock',e.target.value);e.target.value='p';}
  if(e.target.matches('[data-pref]')){prefs[e.target.dataset.pref]=e.target.type==='checkbox'?e.target.checked:e.target.value;applyPrefs();try{localStorage.setItem(prefKey,JSON.stringify(prefs));}catch{}}
  if(e.target===matchCase){findIndex=-1;updateMatches();}
 });
 editor.addEventListener('input',changed);
 editor.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));});
 editor.addEventListener('drop',e=>e.preventDefault());
 title.addEventListener('input',schedule);author.addEventListener('input',schedule);
 find.addEventListener('input',()=>{findIndex=-1;updateMatches();});
 document.addEventListener('selectionchange',capture);
 document.addEventListener('keydown',onKeys);
 window.addEventListener('pagehide',onPageHide);
 window.addEventListener('beforeunload',beforeUnload);
 document.addEventListener('visibilitychange',onVisibility);
 active={id,flush,cleanup(){clearTimeout(timer);document.removeEventListener('selectionchange',capture);document.removeEventListener('keydown',onKeys);window.removeEventListener('pagehide',onPageHide);window.removeEventListener('beforeunload',beforeUnload);document.removeEventListener('visibilitychange',onVisibility);}};
 updateNotes();historyStack=[editor.innerHTML];stats();
}
window.InterleafWriter={mount,unmount};
})();
