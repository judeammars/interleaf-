
(function(){
'use strict';
const xml=s=>String(s??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function checkpoint(old,fields,label,at){
 const current={title:String(fields.title||''),author:String(fields.author||''),kind:'Tulisan',text:String(fields.text||''),music_url:String(fields.music_url||'')};
 const items=Array.isArray(old)?old.filter(v=>v&&v.fields&&Number.isFinite(v.at)):[];
 if(items[0]&&JSON.stringify(items[0].fields)===JSON.stringify(current))return items;
 const next=[{at,label,fields:current},...items].slice(0,15);
 while(next.length>1&&JSON.stringify(next).length>500000)next.pop();
 return next;
}
function parse(raw){
 const doc=new DOMParser().parseFromString(sanitizeRichHTML('<div>'+String(raw||'')+'</div>'),'text/html');
 const notes=[...doc.body.querySelectorAll('sup[data-il-note]')].map((n,i)=>{n.textContent=String(i+1);return n.getAttribute('data-il-note');});
 return {body:doc.body,notes};
}
function withNotes(raw){
 const {body,notes}=parse(raw);
 return body.innerHTML+(notes.length?'<section class="il-reader-notes"><h3>Footnotes</h3><ol>'+notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ol></section>':'');
}
function text(body,md){
 function walk(n){
  if(n.nodeType===3)return md?n.data.replace(/([\\*_{}\[\]<>#])/g,'\\$1'):n.data;
  if(n.nodeType!==1)return '';
  const t=n.tagName,c=[...n.childNodes].map(walk).join('');
  if(t==='SUP'&&n.hasAttribute('data-il-note'))return (md?'[^':'[')+n.textContent+']';
  if(t==='BR')return '\n';
  if(md){
   if(t==='H2'||t==='H3')return '\n\n'+(t==='H2'?'## ':'### ')+c+'\n\n';
   if(t==='B'||t==='STRONG')return '**'+c+'**';
   if(t==='I'||t==='EM')return '*'+c+'*';
   if(t==='S'||t==='STRIKE')return '~~'+c+'~~';
   if(t==='BLOCKQUOTE')return '\n> '+c.trim().replace(/\n/g,'\n> ')+'\n';
  }
  if(t==='LI')return (md?(n.parentElement.tagName==='OL'?'1. ':'- '):'')+c+'\n';
  if(['P','DIV','UL','OL','H2','H3','BLOCKQUOTE'].includes(t))return c+'\n\n';
  return c;
 }
 return [...body.childNodes].map(walk).join('').trim().replace(/\n{3,}/g,'\n\n');
}
function download(name,type,data){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function documentHtml(f){
 return '<!doctype html><html><head><meta charset="utf-8"><title>'+esc(f.title||'Untitled draft')+'</title><style>body{font:12pt/1.65 Georgia,serif;color:#242424;max-width:720px;margin:35px auto;padding:0 22px}h1{font-size:25pt;line-height:1.15}h2,h3{line-height:1.25}p,blockquote{margin:0 0 12pt}blockquote{border-left:2px solid #777;padding-left:12pt}sup{font-size:.72em}li{margin:3pt 0}.il-reader-notes{border-top:1px solid #aaa;margin-top:30pt;font-size:10pt}@page{margin:24mm}@media print{body{max-width:none;margin:0;padding:0}h1,h2,h3{break-after:avoid}}</style></head><body><h1>'+esc(f.title||'Untitled draft')+'</h1>'+(f.author?'<p>'+esc(f.author)+'</p>':'')+withNotes(f.text)+'</body></html>';
}
function preview(f,print=false){const w=window.open('','_blank');if(!w)throw Error('Allow pop-ups to open the document preview.');w.opener=null;w.document.open();w.document.write(documentHtml(f));w.document.close();if(print)setTimeout(()=>{w.focus();w.print();},300);}
function crc32(bytes){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
function zip(files){
 const enc=new TextEncoder(),chunks=[],central=[];let offset=0,csize=0;
 const header=(size,write)=>{const a=new Uint8Array(size);write(new DataView(a.buffer));return a;};
 for(const [name,content] of Object.entries(files)){
  const n=enc.encode(name),b=enc.encode(content),crc=crc32(b);
  const l=header(30,v=>{v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,crc,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);});
  const c=header(46,v=>{v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x800,true);v.setUint32(16,crc,true);v.setUint32(20,b.length,true);v.setUint32(24,b.length,true);v.setUint16(28,n.length,true);v.setUint32(42,offset,true);});
  chunks.push(l,n,b);central.push(c,n);offset+=l.length+n.length+b.length;csize+=c.length+n.length;
 }
 const e=header(22,v=>{v.setUint32(0,0x06054b50,true);v.setUint16(8,Object.keys(files).length,true);v.setUint16(10,Object.keys(files).length,true);v.setUint32(12,csize,true);v.setUint32(16,offset,true);});
 const out=new Uint8Array(offset+csize+e.length);let pos=0;for(const b of [...chunks,...central,e]){out.set(b,pos);pos+=b.length;}return out;
}
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',D='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
function docx(f){
 const {body,notes}=parse(f.text);
 const run=(text,fmt={})=>'<w:r>'+(Object.keys(fmt).length?'<w:rPr>'+Object.keys(fmt).map(k=>k==='u'?'<w:u w:val="single"/>':'<w:'+k+'/>').join('')+'</w:rPr>':'')+'<w:t xml:space="preserve">'+xml(text)+'</w:t></w:r>';
 function inline(n,fmt={}){
  if(n.nodeType===3)return run(n.data,fmt);if(n.nodeType!==1)return '';
  const t=n.tagName,style={...fmt};if(t==='STRONG'||t==='B')style.b=true;if(t==='EM'||t==='I')style.i=true;if(t==='U')style.u=true;if(t==='S'||t==='STRIKE')style.strike=true;
  if(t==='BR')return '<w:r><w:br/></w:r>';
  if(t==='SUP'&&n.hasAttribute('data-il-note'))return '<w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:footnoteReference w:id="'+Number(n.textContent)+'"/></w:r>';
  return [...n.childNodes].map(c=>inline(c,style)).join('');
 }
 const p=(c,s='',a='')=>'<w:p>'+((s||a)?'<w:pPr>'+(s?'<w:pStyle w:val="'+s+'"/>':'')+(a?'<w:jc w:val="'+a+'"/>':'')+'</w:pPr>':'')+c+'</w:p>';
 const blocks=new Set(['DIV','P','H2','H3','LI','UL','OL','BLOCKQUOTE']);
 function paragraphs(parent){let out='',buffer='';function flush(){if(buffer){out+=p(buffer);buffer='';}}
  for(const n of parent.childNodes){
   if(n.nodeType===1&&blocks.has(n.tagName)){flush();const t=n.tagName;
    if(t==='UL'||t==='OL'){let i=0;for(const li of n.children)out+=p(run(t==='UL'?'• ':String(++i)+'. ')+[...li.childNodes].map(c=>inline(c)).join(''));}
    else if([...n.children].some(c=>blocks.has(c.tagName)))out+=paragraphs(n);
    else out+=p([...n.childNodes].map(c=>inline(c)).join(''),t==='H2'?'Heading1':t==='H3'?'Heading2':t==='BLOCKQUOTE'?'Quote':'',({left:'left',right:'right',center:'center',justify:'both'})[n.style.textAlign]||'');
   }else buffer+=inline(n);
  }flush();return out;
 }
 const footnotes=D+'<w:footnotes xmlns:w="'+W+'"><w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote><w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>'+notes.map((n,i)=>'<w:footnote w:id="'+(i+1)+'"><w:p><w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:footnoteRef/></w:r>'+run(' '+n)+'</w:p></w:footnote>').join('')+'</w:footnotes>';
 const document=D+'<w:document xmlns:w="'+W+'"><w:body>'+p(run(f.title||'Untitled draft'),'Title')+(f.author?p(run(f.author)):'')+paragraphs(body)+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>';
 const styles=D+'<w:styles xmlns:w="'+W+'"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/><w:sz w:val="24"/></w:rPr></w:rPrDefault></w:docDefaults>'+[['Title',44],['Heading1',32],['Heading2',28],['Quote',24]].map(([id,size])=>'<w:style w:type="paragraph" w:styleId="'+id+'"><w:name w:val="'+id+'"/><w:rPr>'+(id==='Quote'?'<w:i/>':'<w:b/>')+'<w:sz w:val="'+size+'"/></w:rPr></w:style>').join('')+'</w:styles>';
 const types=D+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footnotes.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml"/></Types>';
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships/',rels=s=>D+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+s+'</Relationships>';
 return zip({'[Content_Types].xml':types,'_rels/.rels':rels('<Relationship Id="rId1" Type="'+rel+'officeDocument" Target="word/document.xml"/>'),'word/document.xml':document,'word/styles.xml':styles,'word/footnotes.xml':footnotes,'word/_rels/document.xml.rels':rels('<Relationship Id="rId1" Type="'+rel+'styles" Target="styles.xml"/><Relationship Id="rId2" Type="'+rel+'footnotes" Target="footnotes.xml"/>')});
}
function exportDraft(format,f){
 const title=f.title||'Untitled draft',base=title.replace(/[\\/:*?"<>|]/g,'_').slice(0,120),author=f.author?'\n'+f.author:'';
 if(format==='pdf'){preview(f,true);return;}
 if(format==='docx'){download(base+'.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document',docx(f));return;}
 if(format==='html'){download(base+'.html','text/html;charset=utf-8',documentHtml(f));return;}
 const {body,notes}=parse(f.text),md=format==='md';
 download(base+(md?'.md':'.txt'),md?'text/markdown;charset=utf-8':'text/plain;charset=utf-8',(md?'# ':'')+title+author+'\n\n'+text(body,md)+(notes.length?'\n\n'+(md?'':'Footnotes\n')+notes.map((n,i)=>md?'[^'+(i+1)+']: '+n.replace(/\n/g,' '):(i+1)+'. '+n).join('\n'):''));
}
window.InterleafWriterTools={checkpoint,withNotes,preview,exportDraft};
})();
