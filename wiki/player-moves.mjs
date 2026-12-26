// Player-first style overview, interactive moveset, synergies, and inline previews.
import {STYLES_WIKI} from './content.mjs?v=490';
import {kitLabel} from './move-reference.mjs?v=1';
import {playerRecords} from './player-catalog.mjs?v=490';
import {getStyleMeta,getStyleReactions,getStyleFlows} from './style-meta.mjs?v=490';
import {hasHitboxFor,renderHitboxShowcase} from './hitbox-showcase.mjs?v=2';

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const link=(text,href,cls)=>{const a=el('a',text,cls);a.href=href;return a;};
const styleTitle=slug=>STYLES_WIKI.find(s=>s.id===slug)?.name||slug.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');

const css=`
#style-overview{margin:0 0 18px;padding:16px 18px;border:1px solid var(--hub-edge,#243449);border-radius:14px;background:linear-gradient(135deg,rgba(19,31,49,.86),rgba(11,18,30,.92))}
.so-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px}
.so-pill{display:inline-flex;align-items:center;padding:4px 10px;border-radius:999px;font-size:.76rem;font-weight:700;letter-spacing:.03em;text-transform:uppercase;border:1px solid rgba(124,196,255,.26);background:rgba(47,123,255,.12);color:#cbe4ff}
.so-pill[data-tone="lime"]{border-color:rgba(188,255,80,.35);background:rgba(188,255,80,.12);color:#dcff96}
.so-pill[data-tone="amber"]{border-color:rgba(245,184,76,.35);background:rgba(245,184,76,.12);color:#ffe09e}
.so-pill[data-tone="muted"]{border-color:rgba(148,163,184,.28);background:rgba(148,163,184,.1);color:#c3d3e6}
.so-summary{margin:0;color:#dce8f7;font-size:.97rem;line-height:1.58}
.so-passives{margin:12px 0 0;padding:10px 0 0 18px;border-top:1px solid rgba(124,196,255,.12);display:grid;gap:6px;color:#b8cbe2;font-size:.88rem;line-height:1.5}
.so-passives li::marker{color:#bcff50}
.so-parent{margin:10px 0 0;font-size:.86rem;color:#9eb3cc}
.so-parent a{color:#86ccff;font-weight:600;text-decoration:underline;text-underline-offset:3px}

.kb-info-pills{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 4px}
.kb-info-grades{display:grid;gap:7px;margin:12px 0 4px;padding-top:10px;border-top:1px solid rgba(124,196,255,.14)}
.kb-grade-row{display:grid;grid-template-columns:76px 1fr 28px;align-items:center;gap:8px;font-size:.8rem}
.kb-grade-row span:first-child{color:#9eb3cc}
.kb-grade-track{height:7px;border-radius:999px;background:rgba(124,196,255,.12);overflow:hidden}
.kb-grade-fill{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#3b82f6,#7dd3fc)}
.kb-grade-fill[data-tier="S"],.kb-grade-fill[data-tier="S+"]{background:linear-gradient(90deg,#84cc16,#bcff50)}
.kb-grade-val{text-align:right;font-weight:700;color:#edf5ff;font-variant-numeric:tabular-nums}
.kb-info-jump{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 0;padding-top:10px;border-top:1px solid rgba(124,196,255,.14)}
.kb-info-jump a{display:inline-flex;align-items:center;padding:5px 9px;border-radius:8px;border:1px solid #26384f;background:rgba(10,18,32,.65);color:#bdd6f2;font-size:.78rem;font-weight:600;text-decoration:none}
.kb-info-jump a:hover{border-color:#5b8ec4;color:#fff}

#player-moves{margin:10px 0 24px}
#player-moves h2{margin:0 0 6px}
#player-moves .pm-note{color:#9aafc3;font-size:.87rem;margin:5px 0 12px;line-height:1.5}
#player-moves [hidden]{display:none!important}
.pm-controls{display:grid;gap:10px;margin:12px 0 14px}
.pm-tabs{display:flex;gap:6px;flex-wrap:wrap}
.pm-tabs button{display:inline-flex;align-items:center;gap:7px;min-height:42px;padding:8px 14px;color:#b7cbe0;background:#111c2d;border:1px solid #2a3d55;border-radius:9px;cursor:pointer;font:inherit;font-weight:600;transition:border-color .15s,background .15s,color .15s}
.pm-tabs button:hover{border-color:#4e739e;color:#eef6ff}
.pm-tabs button[aria-pressed=true]{background:#1c3350;color:#f0f8ff;border-color:#74c0fc;box-shadow:inset 0 0 0 1px rgba(116,192,252,.25)}
.pm-tab-count{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:rgba(124,196,255,.14);color:#9fd3ff;font-size:.74rem;font-weight:700}
.pm-variants{display:flex;gap:6px;flex-wrap:wrap}
.pm-variants button{min-height:36px;padding:6px 11px;border-radius:999px;border:1px solid #273950;background:rgba(12,20,34,.75);color:#a7bdd6;font:inherit;font-size:.82rem;font-weight:600;cursor:pointer}
.pm-variants button[aria-pressed=true]{border-color:rgba(188,255,80,.55);background:rgba(188,255,80,.13);color:#e1ff9e}
.pm-tools{display:flex;gap:8px;flex-wrap:wrap}
.pm-tools input{flex:1 1 200px;min-width:0;min-height:42px;padding:9px 12px;color:inherit;background:#0d1625;border:1px solid #304560;border-radius:9px;font:inherit;font-size:16px}
.pm-tools input:focus{outline:2px solid #74c0fc;outline-offset:1px}

.pm-slotbar{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 14px}
.pm-slot{display:flex;flex-direction:column;gap:5px;padding:10px 11px;border:1px solid #24364e;border-radius:10px;background:rgba(12,20,34,.72);min-width:0}
.pm-slot-head{display:flex;align-items:center;gap:7px;font-size:.78rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#9bb6d1}
.pm-slot-list{display:flex;flex-wrap:wrap;gap:5px}
.pm-slot-chip{display:inline-flex;align-items:center;max-width:100%;padding:4px 8px;border-radius:6px;border:1px solid #2d425c;background:#122034;color:#dcecff;font-size:.8rem;font-weight:600;text-decoration:none;cursor:pointer;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-slot-chip:hover{border-color:#74c0fc;color:#fff}
.pm-slot-empty{color:#6f849c;font-size:.8rem}

.pm-grid{display:grid;gap:12px}
.pm-card{min-width:0;border:1px solid #283a52;background:rgba(15,24,39,.84);border-radius:12px;padding:15px 16px;scroll-margin-top:110px;transition:border-color .2s}
.pm-card.pm-flash{border-color:#bcff50;box-shadow:0 0 0 2px rgba(188,255,80,.22)}
.pm-head{display:flex;align-items:flex-start;gap:11px;flex-wrap:wrap;margin-bottom:8px}
.pm-key{display:grid;place-items:center;width:34px;height:34px;flex:none;border:1px solid #496b91;border-radius:8px;background:#1a3049;color:#cfe7ff;font-weight:800;font-size:.95rem}
.pm-key[data-slot="C"]{border-color:rgba(116,192,252,.55);background:rgba(47,123,255,.18);color:#c7e6ff}
.pm-key[data-slot="V"]{border-color:rgba(188,255,80,.48);background:rgba(188,255,80,.14);color:#dcff96}
.pm-key[data-slot="B"]{border-color:rgba(245,164,74,.52);background:rgba(245,164,74,.16);color:#ffd8a6}
.pm-title{flex:1;min-width:0}
.pm-card h3{margin:0;font-size:1.1rem;line-height:1.3;color:#f3f8ff}
.pm-badges{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}
.pm-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:.73rem;font-weight:600;background:rgba(124,196,255,.1);border:1px solid rgba(124,196,255,.22);color:#b7d5f3}
.pm-badge[data-kind="onball"]{background:rgba(188,255,80,.1);border-color:rgba(188,255,80,.3);color:#d7fb8e}
.pm-badge[data-kind="offball"]{background:rgba(139,92,246,.14);border-color:rgba(167,139,250,.32);color:#ddd6fe}
.pm-badge[data-kind="air"]{background:rgba(56,189,248,.14);border-color:rgba(56,189,248,.34);color:#bae6fd}
.pm-badge[data-kind="mastery"]{background:rgba(251,191,36,.12);border-color:rgba(251,191,36,.32);color:#fde68a}
.pm-small{color:#9eb5cc;font-size:.83rem}
.pm-card p{margin:6px 0;line-height:1.56;overflow-wrap:anywhere;color:#d6e4f4}
.pm-section{margin-top:10px}
.pm-label{display:block;color:#93b4d6;font-size:.75rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px}
.pm-stats{display:grid;grid-template-columns:repeat(var(--stat-cols,3),minmax(0,1fr));gap:8px;margin:10px 0 4px}
.pm-stat{padding:9px 11px;border:1px solid #263951;border-radius:8px;background:rgba(8,15,26,.65);min-width:0;overflow-wrap:anywhere}
.pm-stat dt{color:#9eb5cc;font-size:.74rem;line-height:1.3}
.pm-stat dd{margin:4px 0 0;font-size:1.02rem;font-weight:700;color:#eef6ff;font-variant-numeric:tabular-nums}
.pm-branch+.pm-branch{border-top:1px solid #26384f;margin-top:12px;padding-top:12px}
.pm-extra,.pm-research{border:1px solid #24364d;border-radius:10px;padding:10px 14px;margin-top:12px;background:rgba(10,17,29,.55)}
.pm-extra>summary,.pm-research>summary{cursor:pointer;color:#b8dcff;font-weight:600;min-height:32px;display:flex;align-items:center}
.pm-phases{margin:8px 0 0;padding-left:18px;color:#b8c9db;font-size:.86rem;display:grid;gap:4px}

#style-synergies{margin:24px 0}
.syn-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}
.syn-card{display:flex;flex-direction:column;gap:6px;padding:13px 14px;border:1px solid #253851;border-radius:11px;background:rgba(14,23,37,.8);text-decoration:none;color:inherit;transition:border-color .15s,transform .15s}
a.syn-card:hover{border-color:#6db8ff;transform:translateY(-1px)}
.syn-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.syn-head strong{color:#f0f7ff;font-size:.98rem}
.syn-tag{font-size:.72rem;font-weight:700;padding:2px 8px;border-radius:999px;border:1px solid rgba(188,255,80,.35);background:rgba(188,255,80,.1);color:#dcff96;text-transform:uppercase;letter-spacing:.03em}
.syn-tag[data-kind="role"]{border-color:rgba(124,196,255,.3);background:rgba(124,196,255,.1);color:#bfe1ff}
.syn-card p{margin:0;color:#b3c6dc;font-size:.85rem;line-height:1.5}
.syn-partners{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}
.syn-partner{display:inline-flex;align-items:center;padding:3px 9px;border-radius:7px;border:1px solid #304765;background:#122036;color:#9cd4ff;font-size:.8rem;font-weight:600;text-decoration:none}
.syn-partner:hover{border-color:#7cc4ff;color:#fff}

@media(max-width:740px){
  .pm-slotbar{grid-template-columns:1fr}
  .syn-grid{grid-template-columns:1fr}
}
@media(max-width:540px){
  .pm-card{padding:13px}
  .pm-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
}
`;

const GRADE_PCT = {'S+':100,S:90,A:76,B:60,C:44,D:28};

function statGrid(stats){
  const dl=el('dl',null,'pm-stats');
  dl.style.setProperty('--stat-cols',String(Math.min(4,Math.max(1,stats.length))));
  for(const s of stats){
    const x=el('div',null,'pm-stat');
    const dd=el('dd',String(s.value)+(s.unit?' '+s.unit.replace(/^stud$/,'studs'):''));
    x.append(el('dt',s.label.replace(' (not necessarily full cooldown)','')),dd);
    dl.append(x);
  }
  return dl;
}

const isRoutineCheck=x=>/^(?:Ability (?:cooldown )?ready(?: \([CVB]\))?|[CVB] ready|Awakening active|General action eligibility|Not stunned, sliding or ragdolled; running state required|Slot ready|Possession check|Off-ball check|Target proximity check|Follow-up state|Tracked ball exists|Not pending(?: or consumed)?|Not already waiting|Peaceful Shot readiness)$/i.test(x.trim().replace(/\.$/,''));
const isRoutineSelection=x=>/^(?:(?:regular|base|awakened) [CVB]|[CVB] slot|Ability ready|[CVB] ready)\.?$/i.test(x.trim());
export const isTechnicalStat=s=>/parameter|^client cooldown argument|^configured |^unused |^singularity cleanup|^initial recast lock|^movement target distance$|^dash target(?: distance)?$/i.test(s.label);
const priority=s=>/^Cooldown$/.test(s.label)?0:/cooldown|window|recast/i.test(s.label)?1:/range|shot power|distance/i.test(s.label)?2:3;

function readableCheck(text){
  return String(text)
    .replace(/Loose aerial ball;\s*world Y\s*≥\s*14/gi,'High loose aerial ball')
    .replace(/Vertical velocity\s*≤\s*0/gi,'While descending / not rising')
    .replace(/\bin 3D\b/g,'')
    .replace(/Enemy holder within (\d+(?:\.\d+)?)(?!\s*studs)/i,'Enemy ball holder within $1 studs')
    .replace(/\s{2,}/g,' ')
    .trim();
}

export function readableStat(s){
  const labels={
    'Follow-up timeout':'Follow-up window',
    'Initial recast':'Recast delay',
    'Initial recast cooldown':'Recast delay',
    'Initial recast (eligible branch)':'Recast delay',
    'Enemy holder range (strictly less than)':'Enemy ball holder range',
    'Enemy range (strict)':'Enemy range',
    'Teammate range (strict)':'Teammate range',
    'Minimum stamina (strictly greater than)':'Minimum stamina'
  };
  return {...s,label:labels[s.label]||s.label};
}

export function playerView(r){
  const m=r.move,copy=r.playerDescription;
  const checks=b=>[...new Set(b.checks.filter(x=>!isRoutineCheck(x)).map(readableCheck))];
  return {description:copy||m.description,selection:copy?[]:m.selection.filter(x=>!isRoutineSelection(x)),checks,curated:!!copy};
}

function detectBadges(r,view){
  const badges=[];
  const m=r.move;
  const text=(view.description+' '+view.selection.join(' ')+' '+(r.playerLabel||'')).toLowerCase();
  if(r.playerLabel)badges.push({label:r.playerLabel,kind:r.playerLabel.includes('Mastery')?'mastery':''});
  else if(m.variant&&m.variant!=='Regular')badges.push({label:m.variant,kind:m.variant.startsWith('Mastery')?'mastery':''});
  if(m.id.endsWith('-retained'))badges.push({label:'Retained base',kind:''});
  if(/\bon-ball\b|\bwith possession\b/.test(text)&&!badges.some(b=>/on-ball/i.test(b.label)))badges.push({label:'On-ball',kind:'onball'});
  else if(/\boff-ball\b|\bwithout possession\b|\bloose\b/.test(text)&&!badges.some(b=>/off-ball/i.test(b.label)))badges.push({label:'Off-ball',kind:'offball'});
  if(/\baerial\b|\bairborne\b|\bloose air\b|\bin the air\b/.test(text))badges.push({label:'Aerial',kind:'air'});
  if(/\bfollow-up\b|\bafter\b.*\b(trap|volley|watchtower|miracle)\b/.test(text)&&!badges.some(b=>/follow-up/i.test(b.label)))badges.push({label:'Follow-up',kind:''});
  return badges;
}

function enhanceInfobox(slug,meta,hasReactions){
  const box=document.querySelector('.kb-article .kb-infobox');
  if(!box||box.dataset.enhanced)return;
  box.dataset.enhanced='1';
  const pills=el('div',null,'kb-info-pills');
  pills.append(el('span',meta.role,'so-pill'));
  const avTone=meta.availability==='Obtainable'?'lime':meta.availability==='Vaulted'?'muted':'amber';
  const av=el('span',meta.availability,'so-pill');av.dataset.tone=avTone;pills.append(av);
  if(meta.mastery){const mp=el('span','Mastery I–IV','so-pill');mp.dataset.tone='amber';pills.append(mp);}
  if(meta.difficulty){const dp=el('span',meta.difficulty,'so-pill');dp.dataset.tone='muted';pills.append(dp);}
  box.append(pills);

  const grades=Object.entries(meta.grades||{});
  if(grades.length){
    const gWrap=el('div',null,'kb-info-grades');
    for(const [label,tier] of grades){
      const row=el('div',null,'kb-grade-row');
      const track=el('span',null,'kb-grade-track');
      const fill=el('span',null,'kb-grade-fill');
      fill.dataset.tier=tier;
      fill.style.width=(GRADE_PCT[tier]||50)+'%';
      track.append(fill);
      row.append(el('span',label),track,el('span',tier,'kb-grade-val'));
      gWrap.append(row);
    }
    box.append(gWrap);
  }

  const jump=el('nav',null,'kb-info-jump');
  jump.setAttribute('aria-label','On this page');
  jump.append(link('Moveset','#player-moves'));
  jump.append(link(hasReactions?'Synergies & Flows':'Flows','#style-synergies'));
  jump.append(link('Patch history','#style-patch-history'));
  jump.append(link('Practice','#style-practice'));
  box.append(jump);
}

function renderOverview(root,slug,meta){
  if(root.querySelector('#style-overview'))return;
  const s=el('section',null,'wiki-details-section');
  s.id='style-overview';
  const top=el('div',null,'so-top');
  top.append(el('span',meta.role,'so-pill'));
  const av=el('span',meta.availability,'so-pill');
  av.dataset.tone=meta.availability==='Obtainable'?'lime':meta.availability==='Vaulted'?'muted':'amber';
  top.append(av);
  if(meta.mastery){const mp=el('span','NEL Mastery I–IV','so-pill');mp.dataset.tone='amber';top.append(mp);}
  if(meta.difficulty){const dp=el('span','Difficulty: '+meta.difficulty,'so-pill');dp.dataset.tone='muted';top.append(dp);}
  s.append(top);
  if(meta.summary)s.append(el('p',meta.summary,'so-summary'));
  if(meta.parent){
    const p=el('p','Base style: ','so-parent');
    p.append(link(styleTitle(meta.parent)+' →','/styles/'+meta.parent+'/'));
    s.append(p);
  }
  if(meta.passives?.length){
    const ul=el('ul',null,'so-passives');
    for(const note of meta.passives)ul.append(el('li',note));
    s.append(ul);
  }
  root.prepend(s);
}

function renderSynergies(root,slug){
  if(root.querySelector('#style-synergies'))return;
  const reactions=getStyleReactions(slug);
  const flows=getStyleFlows(slug);
  if(!reactions.length&&!flows.length)return;
  const s=el('section',null,'wiki-details-section');
  s.id='style-synergies';
  s.append(el('h2','Synergies & Recommended Flows'));

  if(reactions.length){
    s.append(el('span','Chemical Reactions','pm-label'));
    const rGrid=el('div',null,'syn-grid');
    for(const r of reactions){
      const card=el('article',null,'syn-card');
      const head=el('div',null,'syn-head');
      head.append(el('strong',r.name));
      if(r.cooldown)head.append(el('span',r.cooldown+' CD','syn-tag'));
      card.append(head,el('p',r.trigger));
      const partners=el('div',null,'syn-partners');
      for(const pSlug of r.partners){
        partners.append(link(styleTitle(pSlug),'/styles/'+pSlug+'/','syn-partner'));
      }
      card.append(partners);
      rGrid.append(card);
    }
    s.append(rGrid);
  }

  if(flows.length){
    const lbl=el('span','Recommended Flows','pm-label');
    if(reactions.length)lbl.style.marginTop='16px';
    s.append(lbl);
    const fGrid=el('div',null,'syn-grid');
    for(const f of flows){
      const card=link('','/flows/'+f.flow+'/','syn-card');
      const head=el('div',null,'syn-head');
      head.append(el('strong',f.name));
      const tag=el('span',f.tag,'syn-tag');
      if(f.tag!=='Direct synergy')tag.dataset.kind='role';
      head.append(tag);
      card.append(head,el('p',f.note));
      fGrid.append(card);
    }
    s.append(fGrid);
  }
  const moves=root.querySelector('#player-moves');
  if(moves)moves.after(s);else root.append(s);
}

function card(r,slug){
  const m=r.move,c=el('article',null,'pm-card');c.id=m.id;
  const view=playerView(r);
  const head=el('div',null,'pm-head'),title=el('div',null,'pm-title');
  title.append(el('h3',r.name));
  const badges=detectBadges(r,view);
  if(badges.length){
    const bRow=el('div',null,'pm-badges');
    for(const b of badges){const span=el('span',b.label,'pm-badge');if(b.kind)span.dataset.kind=b.kind;bRow.append(span);}
    title.append(bRow);
  }
  const keycap=el('span',m.input,'pm-key');
  keycap.dataset.slot=String(m.input||'').trim().toUpperCase();
  head.append(keycap,title);
  c.append(head);
  if(view.description)c.append(el('p',view.description));
  const selectors=view.selection;
  if(selectors.length){const s=el('div',null,'pm-section');s.append(el('span','When to use','pm-label'),el('p',selectors.join(' · ')));c.append(s);}
  for(const b of m.branches){
    const branch=el('div',null,'pm-branch');
    if(m.branches.length>1)branch.append(el('span',b.name,'pm-label'));
    const checks=view.checks(b);
    if(checks.length)branch.append(el('p',checks.join(' · '),'pm-small'));
    const stats=b.stats.filter(s=>!isTechnicalStat(s)).map(readableStat).sort((a,b)=>priority(a)-priority(b));
    if(stats.length)branch.append(statGrid(stats.slice(0,4)));
    if(stats.length>4){const extra=el('details',null,'pm-extra');extra.append(el('summary','More stats ('+(stats.length-4)+')'),statGrid(stats.slice(4)));branch.append(extra);}
    if(b.phases.length){
      const more=el('details',null,'pm-extra');
      more.append(el('summary','Sequence timing'));
      const list=el('ul',null,'pm-phases');
      for(const p of b.phases)list.append(el('li',p.at+' · '+p.text));
      more.append(list);
      branch.append(more);
    }
    if(branch.childElementCount)c.append(branch);
  }
  if(hasHitboxFor(slug,r.name)){
    const hb=renderHitboxShowcase(slug,r.name);
    if(hb){hb.classList.add('pm-extra');c.append(hb);}
  }
  if(!view.description&&!selectors.length&&!m.branches.some(b=>view.checks(b).length||b.stats.length))c.append(el('p','Move details unavailable.','pm-note'));
  return c;
}

export async function renderPlayerMoves(root,slug){
  if(root.querySelector('#player-moves'))return true;
  const meta=getStyleMeta(slug);
  const res=await fetch('/ai/guide.json?v=5');if(!res.ok)return false;
  const all=await res.json();
  let sourceSlug=slug;
  let records=playerRecords(all.filter(r=>r.type==='move'&&r.move&&r.url==='/styles/'+slug+'/'),slug);
  if(!records.length&&meta.parent){
    sourceSlug=meta.parent;
    records=playerRecords(all.filter(r=>r.type==='move'&&r.move&&r.url==='/styles/'+meta.parent+'/'));
  }
  if(!records.length)return false;

  const section=el('section',null,'wiki-details-section');
  section.id='player-moves';
  section.append(el('style',css),el('h2','Moveset'));
  if(sourceSlug!==slug){
    const note=el('p','Shares moveset with ','pm-note');
    note.append(link(styleTitle(sourceSlug),'/styles/'+sourceSlug+'/'));
    section.append(note);
  } else if(records.some(r=>r.move.variant.startsWith('Mastery'))){
    section.append(el('p','Switch kits or filter by Mastery I–IV to see which slots get replaced or extended.','pm-note'));
  }

  const groups=[...new Set(records.map(r=>r.move.kit))];
  const controls=el('div',null,'pm-controls');
  const tabs=el('div',null,'pm-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Moveset kit');
  const variantBar=el('div',null,'pm-variants');variantBar.setAttribute('role','group');variantBar.setAttribute('aria-label','Mastery or variant filter');
  const tools=el('div',null,'pm-tools'),search=el('input');
  search.type='search';search.placeholder='Filter moves by name, condition, or effect…';search.setAttribute('aria-label','Search moves');
  tools.append(search);
  controls.append(tabs,variantBar,tools);

  const slotbar=el('div',null,'pm-slotbar');
  const list=el('div',null,'pm-grid'),count=el('span',null,'pm-small');count.hidden=true;
  section.append(controls,slotbar,count,list);

  // Place overview first, then moveset, then synergies.
  root.prepend(section);
  renderOverview(root,slug,meta);
  enhanceInfobox(slug,meta,getStyleReactions(slug).length>0);
  renderSynergies(root,slug);

  let active=groups[0],activeVariant='all';
  const hash=location.hash.slice(1);
  const deep=records.find(r=>r.move.id===hash);
  if(deep)active=deep.move.kit;

  function renderVariants(){
    const variants=[...new Set(records.filter(r=>r.move.kit===active).map(r=>r.move.variant))];
    variantBar.replaceChildren();
    variantBar.hidden=variants.length<=1;
    if(!variants.includes(activeVariant))activeVariant='all';
    for(const v of ['all',...variants]){
      const b=el('button',v==='all'?'All variants':v);
      b.type='button';
      b.setAttribute('aria-pressed',String(activeVariant===v));
      b.onclick=()=>{activeVariant=v;renderVariants();render();};
      variantBar.append(b);
    }
  }

  function renderSlots(items){
    slotbar.replaceChildren();
    const bySlot={C:[],V:[],B:[]};
    for(const r of items){
      const key=String(r.move.input||'').trim().toUpperCase();
      if(bySlot[key])bySlot[key].push(r);
    }
    const any=bySlot.C.length||bySlot.V.length||bySlot.B.length;
    slotbar.hidden=!any;
    if(!any)return;
    for(const slot of ['C','V','B']){
      const col=el('div',null,'pm-slot');
      const head=el('div',null,'pm-slot-head');
      const k=el('span',slot,'pm-key');k.dataset.slot=slot;k.style.cssText='width:24px;height:24px;font-size:.78rem';
      head.append(k,el('span','Slot '+slot));
      const chips=el('div',null,'pm-slot-list');
      if(!bySlot[slot].length){
        chips.append(el('span','—','pm-slot-empty'));
      }else{
        for(const r of bySlot[slot]){
          const btn=el('button',r.name,'pm-slot-chip');
          btn.type='button';
          btn.title=r.name+(r.playerLabel?' ('+r.playerLabel+')':'');
          btn.onclick=()=>{
            const target=document.getElementById(r.move.id);
            if(!target)return;
            target.scrollIntoView({behavior:'smooth',block:'center'});
            target.classList.remove('pm-flash');
            void target.offsetWidth;
            target.classList.add('pm-flash');
          };
          chips.append(btn);
        }
      }
      col.append(head,chips);
      slotbar.append(col);
    }
  }

  function render(){
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.kit===active));
    const q=search.value.toLowerCase().trim();
    const items=records.filter(r=>r.move.kit===active&&(activeVariant==='all'||r.move.variant===activeVariant)&&(!q||(r.name+' '+playerView(r).selection.join(' ')+' '+playerView(r).description+' '+r.move.variant+' '+(r.playerLabel||'')+' '+r.move.branches.flatMap(b=>playerView(r).checks(b)).join(' ')).toLowerCase().includes(q)));
    renderSlots(items);
    list.replaceChildren(...items.map(r=>card(r,sourceSlug)));
    count.hidden=!q&&activeVariant==='all';
    count.textContent=items.length+(items.length===1?' move':' moves');
    if(!items.length)list.append(el('p','No matching moves.','pm-note'));
  }

  for(const kit of groups){
    const n=records.filter(r=>r.move.kit===kit).length;
    const b=el('button',kitLabel(kit));
    b.type='button';b.dataset.kit=kit;
    b.append(el('span',String(n),'pm-tab-count'));
    b.onclick=()=>{active=kit;activeVariant='all';renderVariants();render();};
    tabs.append(b);
  }
  tabs.hidden=groups.length<=1;
  renderVariants();
  render();
  search.oninput=render;

  if(slug==='aiku'){
    const previewWrap=el('details',null,'pm-extra');
    previewWrap.append(el('summary','Interactive Aiku Range & Trigger Simulator'));
    const body=el('div');body.style.paddingTop='10px';previewWrap.append(body);
    let mounted=false;
    previewWrap.addEventListener('toggle',async()=>{
      if(!previewWrap.open||mounted)return;mounted=true;
      try{
        const m=await import('./aiku-preview.mjs?v=1');
        if(m.renderAikuPreview)body.append(m.renderAikuPreview());
      }catch{}
    });
    section.append(previewWrap);
  }

  if(deep)requestAnimationFrame(()=>document.getElementById(hash)?.scrollIntoView({block:'start'}));
  return true;
}

export function groupResearch(root,slug,history=[]){
  if(root.querySelector('#technical-reference'))return;
  const details=el('details',null,'pm-research');
  details.id='technical-reference';
  details.append(el('summary','Advanced mechanics, 3D trajectories & archive notes'));
  const old=el('div');details.append(old);

  // Keep player-essential sections visible outside the collapsed technical reference!
  const keepOutside=new Set(['style-overview','player-moves','style-synergies']);
  const keepHeadings=new Set(['Patch history','Practice mastery','Tech rules','Documented changes and interactions']);

  for(const n of [...root.children]){
    if(keepOutside.has(n.id))continue;
    if(n.tagName==='A'&&n.getAttribute('href')==='/styles/')continue;
    if(n.classList.contains('wiki-details-section')){
      const h2=n.querySelector('h2')?.textContent?.trim()||'';
      if(n.querySelector('p.wiki-muted')&&n.children.length===2&&/^No verified|^No reviewed|^No sourced|^Gameplay overview/.test(n.querySelector('p.wiki-muted').textContent)){
        n.remove();continue;
      }
      if(h2==='Source coverage'){n.remove();continue;}
      if(keepHeadings.has(h2)){
        if(h2==='Patch history')n.id='style-patch-history';
        if(h2==='Practice mastery')n.id='style-practice';
        continue;
      }
    }
    old.append(n);
  }

  // Place back-link cleanly at the very bottom, after technical details
  const backLink=root.querySelector(':scope > a[href="/styles/"]');
  root.append(details);
  if(backLink)root.append(backLink);

  let loaded=false;
  async function load(){
    if(loaded)return;loaded=true;
    await Promise.allSettled([
      import('./technical-abilities.mjs?v=60').then(m=>m.renderTechnicalAbilities(old,slug)),
      import('./gameplay-reference.mjs?v=9').then(m=>m.renderStyleReference(old,slug)),
      import('./community-ui.mjs?v=2').then(m=>m.addCommunityReferences(old,'styles/'+slug))
    ]);
    const id=location.hash.slice(1);
    if(id&&id!=='technical-reference'&&!id.startsWith('move-'))document.getElementById(id)?.scrollIntoView({block:'start'});
  }
  details.addEventListener('toggle',()=>{if(details.open)load();});
  const hash=location.hash.slice(1);
  if(hash&&!hash.startsWith('move-')&&!['style-overview','player-moves','style-synergies','style-patch-history','style-practice'].includes(hash)){
    details.open=true;load();
  }
  window.addEventListener('hashchange',()=>{
    const id=location.hash.slice(1);
    if(id&&!id.startsWith('move-')&&(id==='technical-reference'||details.querySelector('[id="'+CSS.escape(id)+'"]'))){
      details.open=true;load();
    }
  });
}
