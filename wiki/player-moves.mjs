// Lightweight player-first moveset. The same records are used by Ask BL:R.
import {kitLabel} from './move-reference.mjs?v=1';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
const css=`
#player-moves{margin:12px 0 24px}
#player-moves h2{margin:0 0 4px}
#player-moves .pm-note{color:#9aafc3;font-size:.85rem;margin:5px 0 12px}
.pm-tools{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
#player-moves [hidden]{display:none!important}
.pm-tools input,.pm-tools select{min-width:0;padding:9px;color:inherit;background:#101923;border:1px solid #405267;border-radius:7px}
.pm-tools input{flex:1 1 160px}
.pm-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}
.pm-tabs button{padding:8px 13px;color:#b7cbe0;background:#182332;border:1px solid #314355;border-radius:7px;cursor:pointer;font:inherit}
.pm-tabs button[aria-pressed=true]{background:#263e54;color:#e2f4ff;border-color:#80c8fa}
.pm-grid{display:grid;gap:10px}
.pm-card{min-width:0;border:1px solid #324458;background:rgba(22,34,49,.72);border-radius:10px;padding:14px;scroll-margin-top:110px}
.pm-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.pm-key{display:grid;place-items:center;width:32px;height:32px;border:1px solid #53718d;border-radius:7px;background:#23384c;color:#bcddfc;font-weight:700}
.pm-title{flex:1;min-width:0}.pm-card h3{margin:0;font-size:1.1rem;line-height:1.3}
.pm-small{color:#a4b9cd;font-size:.8rem}
.pm-card p{margin:6px 0;line-height:1.55;overflow-wrap:anywhere}
.pm-section{margin-top:12px}.pm-label{display:block;color:#9bb6d1;font-size:.77rem;font-weight:600;text-transform:uppercase;letter-spacing:.045em;margin-bottom:3px}
.pm-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:6px;margin:9px 0}
.pm-stat{padding:9px;border:1px solid #30445a;border-radius:7px;background:rgba(8,15,25,.45);min-width:0;overflow-wrap:anywhere}
.pm-stat dt{color:#abc0d3;font-size:.76rem;line-height:1.3}.pm-stat dd{margin:4px 0 0;font-size:1rem;font-weight:600;color:#e6f2ff}.pm-stat small{display:block;color:#9aafc3;font-size:.67rem;font-weight:400}
.pm-branch+.pm-branch{border-top:1px solid #314355;margin-top:12px;padding-top:12px}
.pm-extra,.pm-research{border:1px solid #2d4053;border-radius:8px;padding:10px 13px;margin-top:12px}
.pm-extra>summary,.pm-research>summary{cursor:pointer;color:#bbdfff;font-weight:600}
.pm-status{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:10px}
.pm-status a{color:#9ed7ff;text-decoration:underline}
.pm-phases{margin:6px 0 0;padding-left:18px;color:#b8c9db;font-size:.86rem}
@media(max-width:520px){.pm-card{padding:12px}.pm-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.pm-tools select{flex:1 1 130px}}
`;
function statGrid(stats){const dl=el('dl',null,'pm-stats');for(const s of stats){const x=el('div',null,'pm-stat'),dd=el('dd',String(s.value)+(s.unit?' '+s.unit.replace(/^stud$/,'studs'):''));if(s.evidence)dd.title=s.evidence;x.append(el('dt',s.label.replace(' (not necessarily full cooldown)','')),dd);dl.append(x)}return dl;}
// Editorial copy is independent of the raw research records used by Ask BL:R.
const isagiCopy={
 'base|Regular|Direct Shot':'A shot aimed with the camera.',
 'base|Mastery I|Direct Shot':'A stronger version of Direct Shot.',
 'base|Regular|Fadeaway':'An off-ball move targeting a nearby opponent.',
 'base|Mastery I|Omnivision':'Gain a speed boost that ends when you gain possession.',
 'base|Mastery II|Meta-Burst Point':'Gain a burst of speed and unlock Vision Stoppage for a short follow-up window.',
 'base|Mastery II|Vision Stoppage':'An aerial follow-up to Meta-Burst Point.',
 'base|Mastery III|Side Step Dribble':'Dribble diagonally right and left, then dash forward.',
 'awakening|Regular|Final Shot':'Cutscene shot.',
 'awakening|Mastery IV|Demon King':'An aerial shot when a loose ball is nearby.',
 'awakening|Mastery IV|Two Gun Volley':'Cutscene shot.',
 'awakening|Mastery IV|Adaptive Win':'Cutscene shot.',
 'awakening|Regular|Direct Shot':'Direct Shot with a shorter cooldown during awakening.',
 'awakening|Regular|Fadeaway':'An off-ball move targeting a nearby opponent.',
 'chemical|Mastery I|Direct Shot':'Chemical reaction with Hiori. After Hard Freeze Counter-Attack, use the highlighted Direct Shot before the window ends.',
 'chemical|Regular|I AM... A STRIKER!':'Chemical reaction with Bachira.'
};
const isRoutineCheck=x=>/^(?:Ability (?:cooldown )?ready(?: \([CVB]\))?|[CVB] ready|Awakening active|General action eligibility|Not stunned, sliding or ragdolled; running state required|Slot ready)$/i.test(x.trim().replace(/\.$/,''));
const isRoutineSelection=x=>/^(?:(?:regular|base|awakened) [CVB]|[CVB] slot|Ability ready|[CVB] ready)\.?$/i.test(x.trim());
const isTechnicalStat=s=>/parameter|^client cooldown argument|^configured |^unused |^singularity cleanup|^initial recast lock|^movement target distance$|^dash target(?: distance)?$/i.test(s.label);
const priority=s=>/^Cooldown$/.test(s.label)?0:/cooldown|window|recast/i.test(s.label)?1:/range|shot power|distance/i.test(s.label)?2:3;
function readableStat(s){
 const labels={'Follow-up timeout':'Follow-up window','Initial recast':'Recast delay','Initial recast cooldown':'Recast delay'};
 return {...s,label:labels[s.label]||s.label};
}
function playerView(r){
 const m=r.move,copy=r.url==='/styles/isagi/'?isagiCopy[m.kit+'|'+m.variant+'|'+r.name]:null;
 const checks=b=>[...new Set(b.checks.filter(x=>!isRoutineCheck(x)))];
 return {description:copy||m.description,selection:copy?[]:m.selection.filter(x=>!isRoutineSelection(x)),checks,curated:!!copy};
}
function card(r){
 const m=r.move,c=el('article',null,'pm-card');c.id=m.id;
 const view=playerView(r);
 const head=el('div',null,'pm-head'),title=el('div',null,'pm-title');title.append(el('h3',r.name));if(m.variant!=='Regular')title.append(el('span',m.variant,'pm-small'));head.append(el('span',m.input,'pm-key'),title);c.append(head);
 if(view.description)c.append(el('p',view.description));
 const selectors=view.selection;
 if(selectors.length){const s=el('div',null,'pm-section');s.append(el('span','When to use','pm-label'),el('p',selectors.join(' · ')));c.append(s);}
 for(const b of m.branches){
  const branch=el('div',null,'pm-branch');
  if(m.branches.length>1)branch.append(el('span',b.name,'pm-label'));
  const checks=view.checks(b);
  if(checks.length)branch.append(el('p',checks.join(' · '),'pm-small'));
  const stats=b.stats.filter(s=>!isTechnicalStat(s)).map(readableStat).sort((a,b)=>priority(a)-priority(b));
  const technical=b.stats.filter(isTechnicalStat);
  if(stats.length)branch.append(statGrid(stats.slice(0,4)));
  if(stats.length>4){const extra=el('details',null,'pm-extra');extra.append(el('summary','More gameplay stats'),statGrid(stats.slice(4)));branch.append(extra);}
  if(technical.length||b.phases.length){const more=el('details',null,'pm-extra');more.append(el('summary','Technical parameters'));if(technical.length)more.append(statGrid(technical));if(b.phases.length){const list=el('ul',null,'pm-phases');for(const p of b.phases)list.append(el('li',p.at+' · '+p.text));more.append(list);}branch.append(more)}
  if(branch.childElementCount)c.append(branch);
 }
 if(!view.description&&!selectors.length&&!m.branches.some(b=>view.checks(b).length||b.stats.length))c.append(el('p','Move details unavailable.','pm-note'));
 return c;
}
export async function renderPlayerMoves(root,slug){
 if(root.querySelector('#player-moves'))return true;
 const res=await fetch('/ai/guide.json?v=5');if(!res.ok)return false;
 const records=(await res.json()).filter(r=>r.type==='move'&&r.move&&r.url==='/styles/'+slug+'/');
 if(!records.length)return false;
 const section=el('section',null,'wiki-details-section');section.id='player-moves';section.append(el('style',css),el('h2','Moveset'));
 if(records[0].move.parent)section.append(el('p','Base style: '+records[0].move.parent,'pm-note'));
 const groups=[...new Set(records.map(r=>r.move.kit))],tabs=el('div',null,'pm-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Moveset kit');
 const tools=el('div',null,'pm-tools'),search=el('input'),levels=el('select');search.type='search';search.placeholder='Search moves…';search.setAttribute('aria-label','Search moves');levels.setAttribute('aria-label','Mastery / variant');
 tools.append(search,levels);
 const list=el('div',null,'pm-grid'),count=el('span',null,'pm-small');count.hidden=true;
 section.append(tabs,tools,count,list);root.prepend(section);
 let active=groups[0];const hash=location.hash.slice(1);const deep=records.find(r=>r.move.id===hash);if(deep)active=deep.move.kit;
 function setLevels(){levels.replaceChildren();const variants=[...new Set(records.filter(r=>r.move.kit===active).map(r=>r.move.variant))];for(const v of ['all',...variants]){const o=el('option',v==='all'?'All variants':v);o.value=v;levels.append(o)}levels.hidden=variants.length<=1;}
 function render(){for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.kit===active));const q=search.value.toLowerCase().trim();const items=records.filter(r=>r.move.kit===active&&(levels.value==='all'||r.move.variant===levels.value)&&(!q||(r.name+' '+playerView(r).selection.join(' ')+' '+playerView(r).description+' '+r.move.variant+' '+r.move.branches.flatMap(b=>playerView(r).checks(b)).join(' ')).toLowerCase().includes(q)));list.replaceChildren(...items.map(card));count.hidden=!q&&levels.value==='all';count.textContent=items.length+' moves';if(!items.length)list.append(el('p','No matching moves.','pm-note'));}
 for(const kit of groups){const b=el('button',kitLabel(kit));b.type='button';b.dataset.kit=kit;b.onclick=()=>{active=kit;setLevels();render()};tabs.append(b)}
 tabs.hidden=groups.length<=1;setLevels();render();search.oninput=render;levels.onchange=render;
 if(deep)requestAnimationFrame(()=>document.getElementById(hash)?.scrollIntoView({block:'start'}));
 return true;
}
export function groupResearch(root,slug,history=[]){
 if(root.querySelector('#technical-reference'))return;
 const details=el('details',null,'pm-research');details.id='technical-reference';details.append(el('summary','Technical details & sources'),el('p','Moveset values use client and configuration data unless otherwise noted. Live cooldowns, hitboxes and I-frames may differ; unverified values are not measurements.','wiki-muted'));const old=el('div');details.append(old);
 // Keep all original reference sections, but remove empty boilerplate from the player-facing view.
 for(const n of [...root.children])if(n.id!=='player-moves'){
  if(n.classList.contains('wiki-details-section')&&n.querySelector('p.wiki-muted')&&n.children.length===2&&/^No verified|^No reviewed|^No sourced|^Gameplay overview/.test(n.querySelector('p.wiki-muted').textContent)){n.remove();continue;}
  old.append(n);
 }
 root.append(details);
 let loaded=false;
 async function load(){
  if(loaded)return;loaded=true;
  await Promise.allSettled([
   import('./technical-abilities.mjs?v=59').then(m=>m.renderTechnicalAbilities(old,slug)),
   import('./tested-ui.mjs?v=6').then(m=>m.renderTestedAbilities(old,slug,history)),
   import('./gameplay-reference.mjs?v=8').then(m=>m.renderStyleReference(old,slug)),
   import('./community-ui.mjs?v=1').then(m=>m.addCommunityReferences(old,'styles/'+slug))
  ]);
  const id=location.hash.slice(1);if(id&&id!=='technical-reference'&&!id.startsWith('move-'))document.getElementById(id)?.scrollIntoView({block:'start'});
 }
 details.addEventListener('toggle',()=>{if(details.open)load()});
 const hash=location.hash.slice(1);if(hash&&!hash.startsWith('move-')){details.open=true;load()}
 root.querySelector('#player-moves a[href="#technical-reference"]')?.addEventListener('click',()=>{details.open=true;load()});
 window.addEventListener('hashchange',()=>{const id=location.hash.slice(1);if(id&&!id.startsWith('move-')&&(id==='technical-reference'||details.querySelector('[id="'+CSS.escape(id)+'"]'))){details.open=true;load()}});
}
