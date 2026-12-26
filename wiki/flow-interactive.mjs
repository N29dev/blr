// Interactive Flow Impact Calculator & Style Compatibility auto-linker for /flows/<slug>/ pages.
import {STYLES_WIKI} from './content.mjs?v=490';

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};

const css=`
.fl-calc{margin-top:16px}
.fl-calc-controls{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:12px 0 14px}
.fl-calc-field{display:grid;gap:5px;min-width:0}
.fl-calc-field label{font-size:.76rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#93b4d6}
.fl-calc-field select,.fl-calc-field input[type="range"]{width:100%;min-width:0}
.fl-calc-field select{min-height:40px;padding:7px 10px;border-radius:9px;border:1px solid #2e435f;background:#0c1524;color:#edf5ff;font:inherit;font-size:15px}
.fl-calc-val{font-size:.82rem;color:#cfe7ff;font-weight:700;font-variant-numeric:tabular-nums}
.fl-calc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}
.fl-metric{padding:12px 13px;border:1px solid #23354d;border-radius:10px;background:rgba(9,16,28,.75);min-width:0}
.fl-metric-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px}
.fl-metric-head small{color:#96adc7;font-size:.77rem;font-weight:600}
.fl-metric-head strong{font-size:1rem;color:#f1f7ff;font-variant-numeric:tabular-nums}
.fl-metric-delta{font-size:.76rem;font-weight:700;color:#bcff50}
.fl-metric-delta.neutral{color:#8da3bd;font-weight:500}
.fl-bars{display:grid;gap:5px;margin-top:6px}
.fl-bar-row{display:grid;grid-template-columns:86px 1fr 54px;align-items:center;gap:7px;font-size:.74rem;color:#9eb5cc;font-variant-numeric:tabular-nums}
.fl-bar-row>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fl-bar-track{height:7px;border-radius:999px;background:rgba(124,196,255,.12);overflow:hidden}
.fl-bar-fill{display:block;height:100%;border-radius:999px;background:#4b688a}
.fl-bar-fill.active{background:linear-gradient(90deg,#2f7bff,#7cc4ff)}
.fl-bar-fill.cmp{background:linear-gradient(90deg,#84cc16,#bcff50)}
.fl-style-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.fl-style-chip{display:inline-flex;align-items:center;padding:5px 11px;border-radius:8px;border:1px solid #2d4462;background:#112036;color:#9cd4ff;font-size:.82rem;font-weight:600;text-decoration:none}
.fl-style-chip:hover{border-color:#7cc4ff;color:#fff}
@media(max-width:720px){.fl-calc-controls{grid-template-columns:1fr}}
`;

// Verified v485 Flow mechanics used by the live calculator
const FLOW_MODS={
  'puzzle':{sprintAdd:3,onBallAdd:3},
  'lightning':{shotMult:1.12},
  'buddha-s-blessing':{sprintAdd:2,onBallAdd:2,shotMult:1.1},
  'genius':{teamFlow:30},
  'ice':{sprintAdd:2,onBallAdd:2,homingPass:0.45,teamFlow:15},
  'monster':{noBallPenalty:true,dribbleDiv:1.25},
  'stealth':{chargeMult:1.1},
  'crow':{tackleSpeedOverride:75,shotMult:1.12},
  'demon-wings':{jumpOverride:11.3,headerMult:1.2,shotMult:1.1},
  'dribbler':{onBallAdd:4,shotMult:1.125},
  'magician-flow':{sprintAdd:1.5,onBallAdd:1.5,homingPass:0.45,passShotBuff:1.15},
  'trap':{abilityCdNote:'Nagi Trap & Dash: −50%',trapCdMult:0.5,receiveSprintAdd:2,receiveShotMult:1.2},
  'wild-card':{note:'Randomly boosts speed, strength, stamina, or all three'},
  'bee-freestyle':{sprintAdd:2,onBallAdd:2,dribbleDiv:1.25,extraDribbles:3},
  'contrarian':{sprintAdd:2,onBallAdd:2,passArc:0.35,teamFlow:10},
  'king-s-authority':{slideCd:2.25,shotMult:1.12},
  'snake':{sprintAdd:2,onBallAdd:2,slideCd:2.5,extraHeaders:2},
  'ace-eater':{sprintAdd:2,onBallAdd:2,abilityCdMult:0.9,extraDribbles:1,extraHeaders:1},
  'awakened-genius':{extraDribbles:1,homingPass:0.45,shotMult:1.1,teamFlow:20},
  'demon-king':{sprintAdd:3,onBallAdd:3,tackleSpeedAdd:6,shotMult:1.15},
  'destructive-impulses':{sprintAdd:2.5,onBallAdd:2.5,slideCd:1.5},
  'emperor':{sprintAdd:2,onBallAdd:2,shotMult:1.15,abilityCdMult:0.8},
  'master-of-all-trades':{sprintMult:1.04,onBallMult:1.04,abilityCdMult:0.75,dribbleDiv:1.25,extraDribbles:1,slideCd:2.1,autoTrack:0.75,passArc:0.35,shotMult:1.05},
  'singularity':{sprintAdd:2,onBallAdd:2,chargeMult:1.15,extraDribbles:2,autoTrack:0.75,nagiCdMult:0.85,isagiSideCdMult:0.85},
  'target-man':{sprintMult:1.2,onBallMult:1.2,shotMult:1.25},
  'butterfly-dancer':{sprintAdd:3,onBallAdd:3,chargeMult:1.25,extraDribbles:3,autoTrack:0.75,abilityCdMult:0.88},
  'crown-messenger':{sprintMult:1.07,onBallMult:1.07,extraDribbles:2,slideCd:2.25,abilityCdMult:0.85,autoTrack:0.75,teamFlow:30},
  'master-striker':{sprintAdd:3.3,onBallAdd:3.3,shotMult:1.06,slideCd:2.25,abilityCdMult:0.8,extraDribbles:3,teamFlow:15},
  'godspeed':{sprintAdd:4,onBallAdd:4,chargeMult:1.1,tackleSpeedAdd:7,abilityCdMult:0.9},
  'brazil':{onBallAdd:4,shotMult:1.125},
  'easter':{shotMult:1.1},
  'spain':{note:'Randomly boosts speed, strength, stamina, or all three'}
};

function computeStats(flowId,context,baseCd){
  const m=FLOW_MODS[flowId]||{};
  let sprint=33,onBall=30,jump=8.15,dribbleCd=3.0,dribbles=1,slideCd=3.0,tackleSpeed=65,chargeRate=125,abilityCd=baseCd,shotMax=110;

  if(context==='bachira-awk'){dribbleCd=2.0;}
  if(context==='reo-off'){chargeRate=138;dribbleCd=3.0/1.15;}
  if(context==='reo-def'){tackleSpeed=72;jump=10;}
  if(context==='loki-run'){tackleSpeed=72.5;}

  // Apply Flow
  if(m.sprintAdd)sprint+=m.sprintAdd;
  if(m.sprintMult)sprint*=m.sprintMult;
  if(m.noBallPenalty)onBall=sprint;
  else{
    if(m.onBallAdd)onBall+=m.onBallAdd;
    if(m.onBallMult)onBall*=m.onBallMult;
  }
  if(m.jumpOverride)jump=m.jumpOverride;
  if(m.dribbleDiv)dribbleCd=dribbleCd/m.dribbleDiv;
  if(m.extraDribbles)dribbles+=m.extraDribbles;
  if(m.slideCd)slideCd=m.slideCd;
  if(m.tackleSpeedOverride)tackleSpeed=m.tackleSpeedOverride;
  else if(m.tackleSpeedAdd&&!(context==='reo-def'&&flowId==='demon-king'))tackleSpeed+=m.tackleSpeedAdd;
  if(m.chargeMult)chargeRate*=m.chargeMult;
  if(m.shotMult)shotMax*=m.shotMult;

  if(m.abilityCdMult)abilityCd*=m.abilityCdMult;
  else if(flowId==='trap'&&context==='nagi')abilityCd*=0.5;
  else if(flowId==='singularity'&&context==='nagi')abilityCd*=0.85;

  const chargeTime=(110-50)/chargeRate;
  return {sprint,onBall,jump,dribbleCd,dribbles,slideCd,tackleSpeed,chargeTime,abilityCd,shotMax};
}

function linkMentionedStyles(article){
  const compat=[...article.querySelectorAll('.flow-panel')].find(p=>p.querySelector('h2')?.textContent?.includes('Style compatibility'));
  if(!compat||compat.dataset.linked)return;
  compat.dataset.linked='1';
  const text=[...compat.querySelectorAll('h3,p,li')].map(n=>n.textContent).join(' ');
  const found=[];
  const map=[
    ['Nagi','nagi'],['Isagi','isagi'],['Bachira','bachira'],['Reo','reo'],['Loki','loki'],
    ['Rin','rin'],['Kaiser','kaiser'],['Sae','sae'],['Aiku','aiku'],['King','king'],
    ['Shidou','shidou'],['Chigiri','chigiri'],['Gagamaru','gagamaru'],['Karasu','karasu'],
    ['Hiori','hiori'],['Don Lorenzo','don-lorenzo'],['Charles','charles'],['Lavinho','lavinho'],['Snuffy','snuffy']
  ];
  for(const [label,slug] of map){
    if(new RegExp('\\b'+label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(text)){
      if(STYLES_WIKI.some(s=>s.id===slug))found.push([label,slug]);
    }
  }
  if(found.length){
    const row=el('div',null,'fl-style-chips');
    for(const [label,slug] of found){
      const a=el('a',label+' kit →','fl-style-chip');
      a.href='/styles/'+slug+'/';
      row.append(a);
    }
    compat.append(row);
  }
}

export async function mountFlowEnhancements(){
  const article=document.querySelector('article.flow-detail');
  if(!article||article.dataset.calcMounted)return;
  article.dataset.calcMounted='1';

  const slug=article.dataset.flow||location.pathname.split('/').filter(Boolean).pop();
  if(!document.getElementById('fl-calc-css')){
    const s=el('style',css);s.id='fl-calc-css';document.head.append(s);
  }
  linkMentionedStyles(article);

  let flows=[];
  try{
    const res=await fetch('/wiki/flow-data.json?v=490');
    if(res.ok)flows=(await res.json()).flows||[];
  }catch{}
  const currentFlow=flows.find(f=>f.id===slug);
  const currentName=currentFlow?.name||article.querySelector('h1')?.textContent?.trim()||slug;

  const panel=el('section',null,'flow-panel fl-calc');
  const head=el('div',null,'flow-section-head');
  head.append(el('h2','Interactive Stat Impact Calculator'),el('span','Live Base vs Flow comparison','flow-evidence'));
  panel.append(head);

  const controls=el('div',null,'fl-calc-controls');

  const ctxField=el('div',null,'fl-calc-field');
  const ctxSel=el('select');ctxSel.id='fl-ctx';
  for(const [v,l] of [
    ['standard','Standard Style'],
    ['nagi','Nagi / NEL Nagi'],
    ['bachira-awk','Awakened Bachira'],
    ['reo-off','Reo (Offensive Mode)'],
    ['reo-def','Reo (Defensive Mode)'],
    ['loki-run','Loki (Running)']
  ]){const o=el('option',l);o.value=v;ctxSel.append(o);}
  const ctxLab=el('label','Style context');ctxLab.htmlFor='fl-ctx';
  ctxField.append(ctxLab,ctxSel);

  const cmpField=el('div',null,'fl-calc-field');
  const cmpSel=el('select');cmpSel.id='fl-cmp';
  const none=el('option','Compare with another Flow…');none.value='';cmpSel.append(none);
  for(const f of flows.filter(x=>x.id!==slug&&x.rarity!=='Dev').sort((a,b)=>a.name.localeCompare(b.name))){
    const o=el('option',f.name+' ('+f.rarity+')');o.value=f.id;cmpSel.append(o);
  }
  const cmpLab=el('label','Compare Flow');cmpLab.htmlFor='fl-cmp';
  cmpField.append(cmpLab,cmpSel);

  const cdField=el('div',null,'fl-calc-field');
  const cdLab=el('label','Sample ability cooldown');cdLab.htmlFor='fl-cd';
  const cdInput=el('input');cdInput.id='fl-cd';cdInput.type='range';cdInput.min='15';cdInput.max='120';cdInput.step='5';cdInput.value='40';
  const cdVal=el('span','40 s','fl-calc-val');
  cdField.append(cdLab,cdInput,cdVal);

  controls.append(ctxField,cmpField,cdField);
  const grid=el('div',null,'fl-calc-grid');
  panel.append(controls,grid);

  const nav=article.querySelector('.flow-nav');
  if(nav)article.insertBefore(panel,nav);else article.append(panel);

  const fmt=(n,d=1)=>Number(n.toFixed(d));
  const bar=(label,val,max,unit,cls)=>{
    const r=el('div',null,'fl-bar-row');
    const tr=el('span',null,'fl-bar-track');
    const fi=el('span',null,'fl-bar-fill '+(cls||''));
    fi.style.width=Math.min(100,Math.max(6,(val/max)*100))+'%';
    tr.append(fi);
    r.append(el('span',label),tr,el('span',fmt(val,val<10?2:1)+unit));
    return r;
  };

  function render(){
    const ctx=ctxSel.value,cmpId=cmpSel.value,cd=Number(cdInput.value);
    cdVal.textContent=cd+' s';
    const base=computeStats('',ctx,cd);
    const cur=computeStats(slug,ctx,cd);
    const cmp=cmpId?computeStats(cmpId,ctx,cd):null;
    const cmpName=flows.find(f=>f.id===cmpId)?.name||'Compare';

    const metrics=[
      {label:'Sprint Speed',b:base.sprint,c:cur.sprint,o:cmp?.sprint,max:42,unit:' st/s',lowerBetter:false},
      {label:'On-Ball Speed',b:base.onBall,c:cur.onBall,o:cmp?.onBall,max:42,unit:' st/s',lowerBetter:false},
      {label:'Dribble Cooldown',b:base.dribbleCd,c:cur.dribbleCd,o:cmp?.dribbleCd,max:3.5,unit:' s',lowerBetter:true},
      {label:'Dribble Charges',b:base.dribbles,c:cur.dribbles,o:cmp?.dribbles,max:4,unit:'',lowerBetter:false},
      {label:'Slide Tackle CD',b:base.slideCd,c:cur.slideCd,o:cmp?.slideCd,max:3.5,unit:' s',lowerBetter:true},
      {label:'Tackle Launch',b:base.tackleSpeed,c:cur.tackleSpeed,o:cmp?.tackleSpeed,max:84,unit:' st/s',lowerBetter:false},
      {label:'Shot Charge Time',b:base.chargeTime,c:cur.chargeTime,o:cmp?.chargeTime,max:0.6,unit:' s',lowerBetter:true},
      {label:'Ability Cooldown',b:base.abilityCd,c:cur.abilityCd,o:cmp?.abilityCd,max:Math.max(45,cd),unit:' s',lowerBetter:true}
    ];

    grid.replaceChildren();
    for(const m of metrics){
      const card=el('div',null,'fl-metric');
      const diff=m.c-m.b;
      const changed=Math.abs(diff)>0.005;
      const headRow=el('div',null,'fl-metric-head');
      const delta=el('span',changed?(diff>0?'+':'')+fmt(diff,Math.abs(diff)<1?2:1)+m.unit:'No change','fl-metric-delta'+(changed?'':' neutral'));
      headRow.append(el('small',m.label),delta);
      const bars=el('div',null,'fl-bars');
      bars.append(bar('Base',m.b,m.max,m.unit,''));
      bars.append(bar(currentName,m.c,m.max,m.unit,'active'));
      if(cmp)bars.append(bar(cmpName,m.o,m.max,m.unit,'cmp'));
      card.append(headRow,bars);
      grid.append(card);
    }
  }

  ctxSel.onchange=render;
  cmpSel.onchange=render;
  cdInput.oninput=render;
  render();
}
