import {matchesQuery,STYLES_WIKI,FLOWS} from './content.mjs?v=490';
const $=s=>document.querySelector(s);
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const link=(text,href)=>{const n=node('a',text);n.href=href;return n;};
const source=r=>{const a=link((r.sourceLabel||'Discord announcement')+' ↗',r.source);a.target='_blank';a.rel='noopener noreferrer';return a;};
const meta=r=>{const p=node('div',null,'announcement-meta');p.append(node('time',r.date));if(r.source)p.append(document.createTextNode(' · '),source(r));return p;};
const titleFor=(slug,list)=>list.find(x=>x.id===slug)?.name||slug;

function isInternalAuditFinding(r){
 const text=((r.title||'')+' '+(r.text||'')+' '+(r.evidence||'')).toLowerCase();
 return r.type==='Verification'||/source comparison|balancing comparison|runtime measurements|previously exported|modules matched|captured instances|v48\d\s*→\s*v48\d/.test(text);
}

function cleanEvidence(text=''){
 const t=String(text).replace(/Client comparison\s*·\s*v\d+\s*→\s*v\d+/i,'Balance update').replace(/\bv4\d{2}\b/g,'').replace(/\s{2,}/g,' ').trim();
 return t||'Balance notes';
}

function cleanDisplayText(text=''){
 return String(text)
  .replace(/—\s*verified client changes\s*\(v\d+\s*→\s*v\d+\)/gi,'— Balance adjustments')
  .replace(/Its v48\d balancing entry specifies/gi,'Currently has')
  .replace(/,\s*unchanged from v48\d\./gi,'.')
  .replace(/\bconfigured shot power\b/gi,'shot power')
  .replace(/\bv4\d{2}\s*→\s*v4\d{2}\b/gi,'recent balance update')
  .replace(/\b(?:in |from |against )?v4\d{2}\b/gi,'')
  .replace(/\s{2,}/g,' ')
  .trim();
}

function card(r,showTargets=false){
 const section=node('article',null,'announcement-card');
 section.append(node('h3',cleanDisplayText(r.title)),meta(r),node('p',cleanDisplayText(r.text)));
 for(const [heading,items] of r.sections||[]){
  const group=node('section',null,'og-balance-group'),list=node('ul',null,'og-balance-list');
  for(const item of items)list.append(node('li',item));
  group.append(node('h4',heading),list);
  if(heading==='Santa’s Black Market')group.append(link('Open the market tracker →','/market/'));
  if(heading==='Codes')group.append(link('Copy codes →','/codes/'));
  section.append(group);
 }
 if(r.type)section.append(node('span',r.type,'announcement-tag'));
 if(showTargets){const chips=node('div',null,'announcement-links');
  for(const id of r.styles||[])chips.append(link(titleFor(id,STYLES_WIKI),'/styles/'+id+'/'));
  for(const id of r.flows||[])chips.append(link(titleFor(id,FLOWS),'/flows/'+id+'/'));
  if(chips.childNodes.length)section.append(chips);
 }
 if(r.balanceChanges?.length){
  const details=node('details',null,'og-balance-details');
  details.append(node('summary','Balance changes ('+r.balanceChanges.length+')'));
  const groups=new Map();for(const c of r.balanceChanges){if(!groups.has(c.style))groups.set(c.style,[]);groups.get(c.style).push(c);}
  for(const [style,items] of groups){
   const group=node('section',null,'og-balance-group'),h4=node('h4');h4.append(link(titleFor(style,STYLES_WIKI),'/styles/'+style+'/'));group.append(h4);
   const list=node('ul',null,'og-balance-list');
   for(const c of items){const li=node('li');li.append(node('span',c.kind,'og-kind'),document.createTextNode(' '),node('strong',c.move+': '),document.createTextNode(c.description));list.append(li);}
   group.append(list);details.append(group);
  }
  section.append(details);
 }
 if(r.shop?.length||r.bundles?.length){
  const extras=node('div',null,'og-extras');
  if(r.shop?.length)extras.append(node('p','Limited shop: '+r.shop.join(' · ')));
  if(r.bundles?.length)extras.append(node('p','Bundles: '+r.bundles.join(' · ')));
  section.append(extras);
 }
 return section;
}

function ogPatch(og,style=null){
 const items=style?og.changes.filter(c=>c.style===style):og.changes;
 return {id:og.id,date:og.date,title:og.title,type:'Event',text:style?'OG update balance adjustments affecting this style.':og.summary,source:og.source,sourceLabel:og.sourceLabel,styles:style?[]:[...new Set(items.map(c=>c.style))],flows:[],balanceChanges:items,shop:style?[]:og.shop,bundles:style?[]:og.bundles};
}

function block(root,heading,rows){if(!rows?.length)return;const section=node('section',null,'wiki-details-section');section.append(node('h2',heading));for(const row of rows)section.append(card(row));root.append(section);}

function table(headers,rows){
 const wrap=node('div',null,'wiki-table-scroll');
 const t=node('table',null,'wiki-table announcement-table');
 const head=node('thead'),hr=node('tr');
 for(const h of headers)hr.append(node('th',h));
 head.append(hr);t.append(head);
 const body=node('tbody');
 for(const r of rows){const tr=node('tr');for(const cell of r){const td=node('td');if(cell instanceof Node)td.append(cell);else td.textContent=cell||'—';tr.append(td);}body.append(tr);}
 t.append(body);wrap.append(t);return wrap;
}

function filterList(root,rows,{searchText,types=null,renderItem,unit='entries',queryPlaceholder='Search…',pageSize=20,groupRows=null,dates=null}){
 const controls=node('div',null,'wiki-filters'),label=node('label','Search'),q=node('input');q.type='search';q.placeholder=queryPlaceholder;q.value=new URLSearchParams(location.search).get('q')||'';label.append(q);controls.append(label);
 let select=null;if(types){const l=node('label','Category');select=node('select');const all=node('option','All categories');all.value='';select.append(all);for(const type of [...new Set(types)].sort()){const o=node('option',type);o.value=type;select.append(o);}l.append(select);controls.append(l);const v=new URLSearchParams(location.search).get('type');if([...select.options].some(o=>o.value===v))select.value=v;}
 let patch;
 if(dates){
  const label=node('label','Patch date');
  patch=node('select');label.append(patch);controls.append(label);
  const option=node('option','All dates');option.value='';patch.append(option);
  for(const date of dates)patch.append(node('option',date));
  const active=new URLSearchParams(location.search).get('patch');
  if(dates.includes(active))patch.value=active;
  patch.addEventListener('change',changed);
 }
 const status=node('p',null,'wiki-muted');status.setAttribute('role','status');const results=node('div',null,'announcement-results');const more=node('button','Load more','kb-clear-filter');more.type='button';
 root.replaceChildren(controls,status,results,more);let shown=pageSize;
 function render(reset=true){if(reset)shown=pageSize;const selected=rows.filter(r=>(!patch?.value||patch.value===r.date)&&(!select?.value||r.type===select.value)&&matchesQuery(searchText(r),q.value));const display=groupRows?groupRows(selected):selected;results.replaceChildren();for(const r of display.slice(0,shown))results.append(renderItem(r));status.textContent=groupRows?'Showing '+Math.min(shown,display.length)+' of '+display.length+' groups · '+selected.length+' '+unit+(selected.length===rows.length?'':' ('+rows.length+' total)'):'Showing '+Math.min(shown,selected.length)+' of '+selected.length+' '+unit+(selected.length===rows.length?'':' ('+rows.length+' total)');more.hidden=shown>=display.length;if(!selected.length)results.append(node('p','No matching entries. Try another search.','wiki-muted'));}
 function changed(){const url=new URL(location.href);if(patch)patch.value?url.searchParams.set('patch',patch.value):url.searchParams.delete('patch');q.value.trim()?url.searchParams.set('q',q.value.trim()):url.searchParams.delete('q');select?.value?url.searchParams.set('type',select.value):url.searchParams.delete('type');history.replaceState(history.state,'',url);render();}
 q.addEventListener('input',changed);select?.addEventListener('change',changed);more.addEventListener('click',()=>{shown+=pageSize;render(false);});render();
}

function renderArchive(root,rows){filterList(root,rows,{searchText:r=>[r.date,r.title,r.type,r.text,...(r.sections||[]).flat(2),...r.styles.map(id=>titleFor(id,STYLES_WIKI)),...r.flows.map(id=>titleFor(id,FLOWS)),...(r.balanceChanges||[]).flatMap(c=>[c.move,c.description])].join(' '),types:rows.map(r=>r.type),renderItem:r=>card(r,true),unit:'updates',queryPlaceholder:'Search patches, styles, or moves…'});}

function groupFindings(rows){
 const groups=new Map();
 for(const r of rows){
  const slug=r.styles?.length===1?r.styles[0]:null,key=r.date+'|'+(slug||'general');
  if(!groups.has(key))groups.set(key,{slug,rows:[]});
  groups.get(key).rows.push(r);
 }
 return [...groups.values()];
}

function findingGroup(group){
 const item=node('article',null,'announcement-card finding-group'),head=node('div',null,'finding-group-head'),h=node('h3');
 if(group.slug)h.append(link(titleFor(group.slug,STYLES_WIKI),'/styles/'+group.slug+'/'));else h.textContent='General gameplay';
 head.append(h,node('span',group.rows.length+' '+(group.rows.length===1?'change':'changes'),'wiki-muted'));item.append(head);
 const batches=new Map();
 for(const r of group.rows){
  const key=r.date+'|'+cleanEvidence(r.evidence);
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push(r);
 }
 for(const rows of batches.values()){
  const first=rows[0],metaLine=node('p',null,'finding-group-meta');
  metaLine.append(node('time',first.date),document.createTextNode(' · '+cleanEvidence(first.evidence)));item.append(metaLine);
  const list=node('ul',null,'finding-group-list');
  for(const r of rows){
   const li=node('li'),kind=node('span',r.type,'finding-kind'),label=r.move||r.title;
   kind.dataset.kind=r.type.toLowerCase();
   const body=node('div',null,'finding-body');body.append(node('strong',label),node('span',cleanDisplayText(r.text),'finding-description'));
   li.append(kind,body);
   if(r.source&&r.sourceLabel!=='Related official announcement (context)')body.append(source(r));
   list.append(li);
  }
  item.append(list);
 }
 return item;
}

function renderUpdateViews(root,officialRows,audit,observations){
 const tabs=node('nav',null,'update-view-tabs');tabs.setAttribute('aria-label','Update views');
 const official=link('Official Patch Notes','/updates/'),community=link('Balance Breakdown','/updates/?view=community');
 tabs.append(official,community);
 const description=node('p',null,'wiki-muted'),panel=node('div');
 root.replaceChildren(tabs,description,panel);
 const auditRows=(audit?.balanceChanges||[]).map((change,i)=>({
  id:audit.id+'-'+i,date:audit.date,title:titleFor(change.style,STYLES_WIKI)+' — '+change.move,
  type:change.kind,move:change.move,text:change.description,styles:[change.style],flows:[],
  evidence:'Balance update',
  source:audit.source,sourceLabel:'Related official announcement (context)'
 }));
 const cleanObservations=observations.filter(r=>!isInternalAuditFinding(r));
 const findings=[...auditRows,...cleanObservations].sort((a,b)=>b.date.localeCompare(a.date));
 function render(){
  const showCommunity=new URLSearchParams(location.search).get('view')==='community';
  for(const [a,active] of [[official,!showCommunity],[community,showCommunity]]){
   if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
  description.textContent=showCommunity?'Per-style buffs, nerfs, and gameplay adjustments grouped by patch date.':'Official Blue Lock: Rivals patch notes and announcements, newest first.';
  if(!showCommunity){renderArchive(panel,officialRows);return;}
  filterList(panel,findings,{
   searchText:r=>[r.date,r.title,r.move,r.type,r.text,...(r.styles||[]).map(id=>titleFor(id,STYLES_WIKI))].join(' '),
   types:findings.map(r=>r.type),unit:'changes',queryPlaceholder:'Search styles, abilities or changes…',pageSize:24,
   dates:[...new Set(findings.map(r=>r.date))],groupRows:groupFindings,renderItem:findingGroup
  });
 }
 for(const a of [official,community])a.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();if(a.hasAttribute('aria-current'))return;
  const url=new URL(location.href);url.searchParams.delete('q');url.searchParams.delete('type');url.searchParams.delete('patch');url.hash='';
  if(a===community)url.searchParams.set('view','community');else url.searchParams.delete('view');
  history.pushState(history.state,'',url);render();
 });
 window.addEventListener('popstate',render);render();
}

function makeCodeCard(r,highlight=false){
 const a=node('article',null,'announcement-card code-entry'+(highlight?' code-entry-latest':''));
 const head=node('div',null,'code-head');
 const heading=node('h3',r.code);
 const copy=node('button','Copy code','kb-clear-filter code-copy-btn');
 copy.type='button';
 copy.addEventListener('click',async()=>{
  try{
   await navigator.clipboard.writeText(r.code);
   copy.textContent='Copied ✓';
   copy.dataset.copied='true';
   setTimeout(()=>{copy.textContent='Copy code';delete copy.dataset.copied;},1800);
  }catch{
   copy.textContent='Select code to copy';
  }
 });
 head.append(heading,copy);
 a.append(head,node('p',r.reward),meta(r));
 if(r.status==='Unverified')a.append(node('small','Unverified · Check in game','wiki-muted'));
 return a;
}

function renderCodes(root,rows){
 const seen=new Set();
 const unique=rows.filter(r=>{const k=r.code.toUpperCase();if(seen.has(k))return false;seen.add(k);return true;});
 const latestDate=unique[0]?.date||'';
 const recentDates=new Set([...new Set(unique.map(r=>r.date))].slice(0,2));
 const latest=unique.filter(r=>recentDates.has(r.date));
 const wrap=node('div');
 if(latest.length&&!new URLSearchParams(location.search).get('q')){
  const spot=node('section',null,'wiki-details-section codes-spotlight');
  const h=node('h2','Recent patch codes');
  const sub=node('p','Most recently announced codes (latest: '+latestDate+'). Codes can expire at any time when a new update drops.','wiki-muted');
  const grid=node('div',null,'codes-spotlight-grid');
  for(const r of latest)grid.append(makeCodeCard(r,true));
  spot.append(h,sub,grid);
  wrap.append(spot);
 }
 const hist=node('section',null,'wiki-details-section');
 hist.append(node('h2','All announced codes'));
 const listHost=node('div');
 hist.append(listHost);
 wrap.append(hist);
 root.replaceChildren(wrap);
 filterList(listHost,unique,{
  searchText:r=>[r.code,r.reward,r.date].join(' '),
  unit:'codes',
  queryPlaceholder:'Search code or reward (e.g. lucky spins, cash)…',
  renderItem:r=>makeCodeCard(r,false),
  pageSize:30
 });
}

function updateStyle(root,data){
 if(!root)return;
 const count=data.abilities.length+data.facts.length+data.history.length;
 if(!count)return;
 function sectionByName(name){return [...root.querySelectorAll(':scope > .wiki-details-section')].find(s=>s.querySelector('h2')?.textContent===name);}
 const history=sectionByName('Patch history');
 if(history&&data.history.length){
  history.replaceChildren(node('h2','Patch history'),node('p','Recent balance changes and updates affecting this style.','wiki-muted'));
  for(const r of data.history)history.append(card(r));
 }
 if(data.facts.length){
  const details=node('section',null,'wiki-details-section');
  details.append(node('h2','Notable changes & interactions'));
  for(const r of data.facts)details.append(card(r));
  if(history)root.insertBefore(details,history);else root.append(details);
 }
 if(data.abilities.length){
  const section=node('section',null,'wiki-details-section');
  section.id='announced-abilities';
  section.append(node('h2','Announcement ability history'),node('p','Historical ability names and descriptions from patch announcements.','wiki-muted'));
  section.append(table(['Kit','Ability','Input','Notes','Date','Source'],data.abilities.map(r=>[r.kit,r.name,r.input,r.condition,r.date,source(r)])));
  root.append(section);
 }
}

export async function hydrateAnnouncements(){
 const route=location.pathname.replace(/^\/|\/$/g,'');
 let target=$('#wiki-announcement-list')||$('#wiki-patch-list');
 const style=/^styles\/[a-z0-9-]+$/.test(route);
 if(style)target=$('#wiki-style-detail');
 if(!target)return;
 const known=['updates','codes','abilities','mechanics','progression','evolutions','cosmetics'];
 if(!style&&!known.includes(route))return;

 if(route==='abilities'){
  import('./abilities-db.mjs?v=490').then(m=>m.mountAbilitiesDatabase(target)).catch(()=>{});
  return;
 }

 const player=style?import('./player-moves.mjs?v=490').then(async m=>await m.renderPlayerMoves(target,route.split('/')[1])?m:null).catch(err=>{console.error('renderPlayerMoves failed:',err);return null;}):Promise.resolve(null);
 let compact=false;
 try{
  const [response,og,qol]=await Promise.all([
   fetch('/wiki/records/'+route+'.json?v=490'),
   fetch('/wiki/og-update.json?v=1').then(r=>r.ok?r.json():null).catch(()=>null),
   fetch('/wiki/qol-2026-11-28.json?v=1').then(r=>r.ok?r.json():null).catch(()=>null)
  ]);
  if(!response.ok)throw Error('Archive unavailable');
  const data=await response.json();
  if(style){
   const slug=route.split('/')[1];
   const history=og?.changes?.some(c=>c.style===slug)?[ogPatch(og,slug),...data.history]:[...data.history];
   if(qol?.official?.styles?.includes(slug))history.unshift(qol.official);
   const changes=qol?.audit?.balanceChanges?.filter(c=>c.style===slug)||[];
   if(changes.length)history.unshift({...qol.audit,styles:[slug],balanceChanges:changes,text:'Balance adjustments from the November 28 Quality of Life update.'});
   history.sort((a,b)=>b.date.localeCompare(a.date));
   updateStyle(target,{...data,history});
   const ui=await player;
   if(ui){ui.groupResearch(target,slug,history);compact=true;}
   else{import('./technical-abilities.mjs?v=60').then(m=>m.renderTechnicalAbilities(target,slug)).catch(()=>{});}
  }else if(route==='updates'){
   const observations=await fetch('/wiki/community-findings.json?v=490').then(r=>r.ok?r.json():[]).catch(()=>[]);
   renderUpdateViews(target,[...(qol?[qol.official]:[]),...(og?[ogPatch(og)]:[]),...data].sort((a,b)=>b.date.localeCompare(a.date)),qol?.audit,Array.isArray(observations)?observations:[]);
  }else if(route==='codes'){
   const fresh=og?og.codes.map(c=>({...c,id:og.id,date:og.date,source:og.source,sourceLabel:og.sourceLabel})):[];
   renderCodes(target,[...(qol?.codes||[]),...fresh,...data].sort((a,b)=>b.date.localeCompare(a.date)));
  }else if(route==='cosmetics'){
   const extra=og?{id:og.id,date:og.date,title:'BL:R OG limited shop and bundle',text:[...og.shop,...og.bundles].join(', ')+'.',source:og.source,sourceLabel:og.sourceLabel,kind:'cosmetics',targets:[]}:null;
   target.replaceChildren();
   block(target,'Limited shops & cosmetic releases',[...(qol?[{...qol.official,title:'Quality of Life limited shop',text:qol.official.shop.join(' · ')}]:[]),...(extra?[extra]:[]),...data].sort((a,b)=>b.date.localeCompare(a.date)));
  }else if(route==='mechanics'){
   // Mechanics page is now a clean dedicated guide; only keep recent patch notes compactly if needed.
   target.replaceChildren();
   if(data.length){
    const d=node('details',null,'pm-research');
    d.append(node('summary','Recent gameplay patch announcements ('+data.length+')'));
    for(const row of data.slice(0,12))d.append(card(row));
    target.append(d);
   }
  }else{
   target.replaceChildren();
   block(target,'Related patch history',data);
  }
 }catch{
  if(!style)target.replaceChildren(node('p','Updates could not be loaded right now. Reload to retry.','wiki-muted'));
 }
 if(style&&!compact){const ui=await player;if(ui){ui.groupResearch(target,route.split('/')[1],[]);compact=true;}}
}
