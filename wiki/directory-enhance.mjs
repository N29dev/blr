// Directory filters & interactive side-by-side comparators for /styles/ and /flows/.
import {STYLES_WIKI} from './content.mjs?v=490';
import {getStyleMeta,getStyleReactions} from './style-meta.mjs?v=490';
import {playerRecords} from './player-catalog.mjs?v=490';

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const link=(text,href,cls)=>{const a=el('a',text,cls);a.href=href;return a;};

const css=`
.dir-toolbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin:10px 0 14px}
.dir-pills{display:flex;flex-wrap:wrap;gap:6px}
.dir-pill{min-height:36px;padding:6px 12px;border-radius:999px;border:1px solid #263951;background:rgba(13,22,36,.82);color:#b2c7df;font:inherit;font-size:.82rem;font-weight:600;cursor:pointer;transition:border-color .15s,background .15s,color .15s}
.dir-pill:hover{border-color:#5b8ec4;color:#eef6ff}
.dir-pill[aria-pressed="true"]{border-color:#7cc4ff;background:rgba(47,123,255,.2);color:#eef7ff}
.dir-pill[data-accent="lime"][aria-pressed="true"]{border-color:rgba(188,255,80,.6);background:rgba(188,255,80,.15);color:#e2ffa6}
.dir-compare-btn{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:8px 14px;border-radius:10px;border:1px solid rgba(188,255,80,.42);background:rgba(188,255,80,.11);color:#dcff96;font:inherit;font-size:.86rem;font-weight:700;cursor:pointer;white-space:nowrap}
.dir-compare-btn:hover{background:rgba(188,255,80,.2);border-color:#bcff50}

.kb-tile{position:relative}
.dir-tile-badge{position:absolute;top:7px;right:7px;z-index:2;padding:2px 6px;border-radius:6px;font-size:.64rem;font-weight:800;letter-spacing:.04em;text-transform:uppercase;background:rgba(8,14,25,.88);border:1px solid rgba(124,196,255,.35);color:#cfe7ff;pointer-events:none}
.dir-tile-badge[data-tone="nel"]{border-color:rgba(188,255,80,.5);color:#dcff96}
.dir-tile-badge[data-tone="muted"]{border-color:rgba(148,163,184,.35);color:#c3d1e2}
.dir-tile-meta{display:block;color:#8fa6c2;font-size:.73rem;line-height:1.25;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}

dialog.dir-dialog{width:min(1080px,calc(100vw - 24px));max-height:min(88vh,860px);padding:0;border:1px solid #304766;border-radius:16px;background:#0a1220;color:#eef6ff;box-shadow:0 28px 80px rgba(0,0,0,.68);overflow:hidden}
dialog.dir-dialog::backdrop{background:rgba(4,8,16,.76);backdrop-filter:blur(4px)}
.dir-dialog-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid #1f3047;background:#0d1728}
.dir-dialog-head h2{margin:0;font-size:1.18rem}
.dir-dialog-close{min-width:38px;min-height:38px;border-radius:9px;border:1px solid #2c415c;background:#122036;color:#dbeafe;font:inherit;font-size:1.05rem;cursor:pointer}
.dir-dialog-body{padding:16px 20px 22px;overflow-y:auto;max-height:calc(min(88vh,860px) - 72px)}
.dir-pickers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:16px}
.dir-pickers select{width:100%;min-height:42px;padding:8px 10px;border-radius:9px;border:1px solid #304560;background:#0d1626;color:#edf5ff;font:inherit;font-size:15px}
.dir-cmp-grid{display:grid;grid-template-columns:repeat(var(--cmp-cols,2),minmax(0,1fr));gap:12px}
.dir-cmp-col{border:1px solid #243750;border-radius:12px;padding:14px;background:rgba(14,23,38,.82);min-width:0}
.dir-cmp-col h3{margin:0 0 4px;font-size:1.06rem}
.dir-cmp-col h3 a{color:#f0f7ff;text-decoration:none}
.dir-cmp-col h3 a:hover{color:#7cc4ff;text-decoration:underline}
.dir-cmp-sub{color:#9ab1cb;font-size:.82rem;margin:0 0 10px}
.dir-cmp-row{padding:8px 0;border-top:1px solid rgba(124,196,255,.11);font-size:.84rem;line-height:1.45}
.dir-cmp-row strong{display:block;color:#93b4d6;font-size:.73rem;text-transform:uppercase;letter-spacing:.05em;margin-bottom:3px}
.dir-cmp-moves{display:grid;gap:6px;margin-top:4px}
.dir-cmp-move{padding:7px 9px;border-radius:8px;background:rgba(8,14,25,.65);border:1px solid #22344c;font-size:.81rem}
.dir-cmp-move b{color:#7cc4ff;margin-right:6px}
.dir-cmp-move small{display:block;color:#9ab1cb;margin-top:2px}
@media(max-width:740px){
  .dir-pickers{grid-template-columns:1fr}
  .dir-cmp-grid{grid-template-columns:1fr}
}
`;

function injectCss(){
  if(document.getElementById('dir-enhance-css'))return;
  const s=el('style',css);s.id='dir-enhance-css';document.head.append(s);
}

export function enhanceStylesDirectory(){
  const dir=document.getElementById('kb-directory');
  if(!dir||dir.dataset.enhanced)return;
  dir.dataset.enhanced='1';
  injectCss();

  const cards=[...dir.querySelectorAll('.kb-tile')];
  const groups=[...dir.querySelectorAll('[data-roster-group]')];
  const query=document.getElementById('kb-filter');
  const rarity=document.getElementById('kb-rarity');
  const countNode=document.getElementById('kb-count');

  // Enrich every tile uniformly (corner badge + single-line role sublabel -> identical heights!)
  for(const card of cards){
    const slug=card.getAttribute('href')?.split('/').filter(Boolean).pop()||'';
    const meta=getStyleMeta(slug);
    const hasChem=getStyleReactions(slug).length>0;
    card.dataset.slug=slug;
    card.dataset.role=meta.role;
    card.dataset.avail=meta.availability==='Obtainable'?'obtainable':'limited';
    card.dataset.mastery=meta.mastery?'1':'0';
    card.dataset.chem=hasChem?'1':'0';

    const oldSmall=card.querySelector('small');
    if(oldSmall)oldSmall.remove();

    if(meta.mastery){
      const b=el('span','NEL','dir-tile-badge');b.dataset.tone='nel';card.append(b);
    }else if(meta.availability==='Vaulted'){
      const b=el('span','Vaulted','dir-tile-badge');b.dataset.tone='muted';card.append(b);
    }
    card.append(el('span',meta.role,'dir-tile-meta'));
  }

  let activeRole='',onlyObtainable=false,onlyMastery=false,onlyChem=false;
  const toolbar=el('div',null,'dir-toolbar');
  const pills=el('div',null,'dir-pills');
  pills.setAttribute('role','group');pills.setAttribute('aria-label','Filter styles by role and features');

  const roles=['','Finisher','Dribbler','Playmaker','Defender','Goalkeeper','All-Rounder'];
  const roleBtns=[];
  for(const role of roles){
    const b=el('button',role||'All roles','dir-pill');
    b.type='button';b.setAttribute('aria-pressed',String(role===''));
    b.onclick=()=>{activeRole=role;for(const x of roleBtns)x.setAttribute('aria-pressed',String(x===b));apply();};
    roleBtns.push(b);pills.append(b);
  }

  const toggleBtn=(label,get,set)=>{
    const b=el('button',label,'dir-pill');b.type='button';b.dataset.accent='lime';b.setAttribute('aria-pressed','false');
    b.onclick=()=>{set(!get());b.setAttribute('aria-pressed',String(get()));apply();};
    pills.append(b);
    return b;
  };
  const bObt=toggleBtn('Obtainable only',()=>onlyObtainable,v=>{onlyObtainable=v;});
  const bMas=toggleBtn('NEL Mastery',()=>onlyMastery,v=>{onlyMastery=v;});
  const bChm=toggleBtn('Chemical Reactions',()=>onlyChem,v=>{onlyChem=v;});

  const cmpBtn=el('button','⇄ Compare styles','dir-compare-btn');
  cmpBtn.type='button';
  toolbar.append(pills,cmpBtn);
  const filtersBox=document.querySelector('.wiki-filters');
  if(filtersBox)filtersBox.after(toolbar);else dir.before(toolbar);

  function apply(){
    // Let app.mjs base filter run first or apply combined condition
    let visible=0;
    const q=(query?.value||'').trim().toLowerCase();
    const rVal=rarity?.value||'';
    for(const card of cards){
      const nameMatch=!q||card.dataset.name.toLowerCase().includes(q)||(card.dataset.role||'').toLowerCase().includes(q);
      const rarityMatch=!rVal||card.dataset.rarity===rVal;
      const roleMatch=!activeRole||card.dataset.role===activeRole;
      const availMatch=!onlyObtainable||card.dataset.avail==='obtainable';
      const masMatch=!onlyMastery||card.dataset.mastery==='1';
      const chemMatch=!onlyChem||card.dataset.chem==='1';
      card.hidden=!(nameMatch&&rarityMatch&&roleMatch&&availMatch&&masMatch&&chemMatch);
      if(!card.hidden)visible++;
    }
    for(const group of groups)group.hidden=!group.querySelector('.kb-tile:not([hidden])');
    if(countNode)countNode.textContent=visible+' of '+cards.length+' styles';
    const empty=document.querySelector('.kb-filter-empty');
    if(empty)empty.hidden=!!visible;
    const clear=document.querySelector('.kb-clear-filter');
    if(clear)clear.hidden=!(q||rVal||activeRole||onlyObtainable||onlyMastery||onlyChem);
  }

  query?.addEventListener('input',()=>queueMicrotask(apply));
  rarity?.addEventListener('change',()=>queueMicrotask(apply));
  document.querySelector('.kb-clear-filter')?.addEventListener('click',()=>{
    activeRole='';onlyObtainable=false;onlyMastery=false;onlyChem=false;
    for(const x of roleBtns)x.setAttribute('aria-pressed',String(x===roleBtns[0]));
    for(const b of [bObt,bMas,bChm])b.setAttribute('aria-pressed','false');
    queueMicrotask(apply);
  });

  // Build Style Compare Modal
  let guideCache=null;
  const dialog=el('dialog',null,'dir-dialog');
  const head=el('div',null,'dir-dialog-head');
  const close=el('button','✕','dir-dialog-close');close.type='button';close.setAttribute('aria-label','Close comparator');
  head.append(el('h2','Compare Styles Side-by-Side'),close);
  const body=el('div',null,'dir-dialog-body');
  const pickers=el('div',null,'dir-pickers');
  const grid=el('div',null,'dir-cmp-grid');
  body.append(pickers,grid);
  dialog.append(head,body);
  document.body.append(dialog);

  const defaults=['isagi','nagi','rin'];
  const selects=[0,1,2].map(i=>{
    const s=el('select');s.setAttribute('aria-label','Style '+(i+1));
    if(i===2){const none=el('option','— Add 3rd style —');none.value='';s.append(none);}
    for(const st of [...STYLES_WIKI].sort((a,b)=>a.name.localeCompare(b.name))){
      const o=el('option',st.name+' ('+st.groupLabel+')');o.value=st.id;s.append(o);
    }
    s.value=i<2?defaults[i]:'';
    s.onchange=renderCompare;
    pickers.append(s);
    return s;
  });

  async function renderCompare(){
    if(!guideCache){
      grid.replaceChildren(el('p','Loading movesets…','dir-cmp-sub'));
      try{guideCache=await (await fetch('/ai/guide.json?v=5')).json();}catch{guideCache=[];}
    }
    const chosen=selects.map(s=>s.value).filter(Boolean);
    grid.style.setProperty('--cmp-cols',String(Math.max(1,chosen.length)));
    grid.replaceChildren();
    for(const slug of chosen){
      const st=STYLES_WIKI.find(x=>x.id===slug);
      const meta=getStyleMeta(slug);
      const reactions=getStyleReactions(slug);
      const sourceSlug=meta.parent&&slug==='easter-kaiser'?meta.parent:slug;
      const moves=playerRecords(guideCache.filter(r=>r.type==='move'&&r.move&&r.url==='/styles/'+sourceSlug+'/'),sourceSlug);
      const col=el('div',null,'dir-cmp-col');
      const h3=el('h3');h3.append(link(st?.name||slug,'/styles/'+slug+'/'));
      col.append(h3,el('p',(st?.groupLabel||'')+' · '+meta.role+' · '+meta.availability+(meta.difficulty?' · '+meta.difficulty:''),'dir-cmp-sub'));

      if(meta.summary){
        const r=el('div',null,'dir-cmp-row');r.append(el('strong','Playstyle'),document.createTextNode(meta.summary));col.append(r);
      }
      const grades=Object.entries(meta.grades||{});
      if(grades.length){
        const r=el('div',null,'dir-cmp-row');r.append(el('strong','Stat Grades'),document.createTextNode(grades.map(([k,v])=>k+': '+v).join(' · ')));col.append(r);
      }
      if(reactions.length){
        const r=el('div',null,'dir-cmp-row');r.append(el('strong','Chemical Reactions'),document.createTextNode(reactions.map(x=>x.name).join(', ')));col.append(r);
      }
      for(const kit of ['base','awakening']){
        const kitMoves=moves.filter(m=>m.move.kit===kit);
        if(!kitMoves.length)continue;
        const r=el('div',null,'dir-cmp-row');
        r.append(el('strong',kit==='base'?'Base Moves ('+kitMoves.length+')':'Awakening Moves ('+kitMoves.length+')'));
        const list=el('div',null,'dir-cmp-moves');
        for(const m of kitMoves.slice(0,8)){
          const item=el('div',null,'dir-cmp-move');
          const keyStats=(m.move.branches[0]?.stats||[]).filter(x=>/^(Cooldown|Shot power)$/.test(x.label)).map(x=>x.label+': '+x.value+(x.unit?' '+x.unit:'')).join(' · ');
          item.append(el('b',m.move.input),document.createTextNode(m.name));
          if(keyStats||m.move.variant!=='Regular')item.append(el('small',[m.move.variant!=='Regular'?m.move.variant:'',keyStats].filter(Boolean).join(' · ')));
          list.append(item);
        }
        r.append(list);
        col.append(r);
      }
      grid.append(col);
    }
  }

  cmpBtn.onclick=()=>{dialog.showModal();renderCompare();};
  close.onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
}

function flowTags(f){
  const text=(f.description+' '+f.effects.map(e=>e.effect+' '+e.name).join(' ')).toLowerCase();
  const tags=[];
  if(/speed|velocity|sprint|movement|accelerat/.test(text))tags.push('speed');
  if(/shot|volley|curve|charge/.test(text))tags.push('shooting');
  if(/dribble|ankle/.test(text))tags.push('dribbling');
  if(/pass|homing|track|arc/.test(text))tags.push('passing');
  if(/cooldown/.test(text))tags.push('cooldowns');
  if(/tackle|steal|slide|defense/.test(text))tags.push('defense');
  if(/jump|header|air|aerial/.test(text))tags.push('aerial');
  if(f.compatibility?.styleInteractions?.length)tags.push('synergy');
  return tags;
}

function flowTeaser(f){
  if(f.rarity==='Dev')return 'Developer-only';
  if(f.unobtainable)return 'Unobtainable';
  const kpis=(f.kpis||[]).slice(0,2).map(k=>k.value+' '+k.label.toLowerCase());
  if(kpis.length)return kpis.join(' · ');
  const desc=f.description||'';
  return desc.length>36?desc.slice(0,34).trim()+'…':desc||'View effects';
}

export async function enhanceFlowsDirectory(){
  const dir=document.getElementById('kb-directory');
  if(!dir||dir.dataset.enhanced)return;
  dir.dataset.enhanced='1';
  injectCss();

  let flowData=[];
  try{
    const res=await fetch('/wiki/flow-data.json?v=490');
    if(res.ok)flowData=(await res.json()).flows||[];
  }catch{}
  const byId=new Map(flowData.map(f=>[f.id,f]));

  const cards=[...dir.querySelectorAll('.kb-tile')];
  const groups=[...dir.querySelectorAll('[data-roster-group]')];
  const query=document.getElementById('kb-filter');
  const rarity=document.getElementById('kb-rarity');
  const countNode=document.getElementById('kb-count');

  for(const card of cards){
    const slug=card.getAttribute('href')?.split('/').filter(Boolean).pop()||'';
    const f=byId.get(slug);
    const tags=f?flowTags(f):[];
    card.dataset.tags=tags.join(' ');
    card.dataset.avail=(f?.unobtainable||f?.rarity==='Dev')?'limited':'obtainable';
    card.dataset.searchText=(card.dataset.name+' '+(f?.description||'')+' '+tags.join(' ')).toLowerCase();
    const sm=card.querySelector('small');
    if(f){
      const teaser=flowTeaser(f);
      if(sm){sm.textContent=teaser;sm.className='dir-tile-meta';}
      else card.append(el('span',teaser,'dir-tile-meta'));
      if(f.compatibility?.styleInteractions?.length){
        const b=el('span','Synergy','dir-tile-badge');b.dataset.tone='nel';card.append(b);
      }else if(f.unobtainable&&f.rarity!=='Dev'){
        const b=el('span','Vaulted','dir-tile-badge');b.dataset.tone='muted';card.append(b);
      }
    }
  }

  let activeCat='',onlyObtainable=false;
  const toolbar=el('div',null,'dir-toolbar');
  const pills=el('div',null,'dir-pills');
  pills.setAttribute('role','group');pills.setAttribute('aria-label','Filter flows by buff category');

  const cats=[['','All buffs'],['speed','Speed'],['shooting','Shooting'],['dribbling','Dribbling'],['passing','Passing'],['cooldowns','Cooldowns'],['defense','Tackle / Defense'],['aerial','Aerial'],['synergy','Style Synergies']];
  const catBtns=[];
  for(const [id,label] of cats){
    const b=el('button',label,'dir-pill');
    b.type='button';b.setAttribute('aria-pressed',String(id===''));
    b.onclick=()=>{activeCat=id;for(const x of catBtns)x.setAttribute('aria-pressed',String(x===b));apply();};
    catBtns.push(b);pills.append(b);
  }
  const bObt=el('button','Obtainable only','dir-pill');bObt.type='button';bObt.dataset.accent='lime';bObt.setAttribute('aria-pressed','false');
  bObt.onclick=()=>{onlyObtainable=!onlyObtainable;bObt.setAttribute('aria-pressed',String(onlyObtainable));apply();};
  pills.append(bObt);

  const cmpBtn=el('button','⇄ Compare flows','dir-compare-btn');cmpBtn.type='button';
  toolbar.append(pills,cmpBtn);
  const filtersBox=document.querySelector('.wiki-filters');
  if(filtersBox)filtersBox.after(toolbar);else dir.before(toolbar);

  function apply(){
    let visible=0;
    const q=(query?.value||'').trim().toLowerCase();
    const rVal=rarity?.value||'';
    for(const card of cards){
      const textMatch=!q||(card.dataset.searchText||card.dataset.name).includes(q);
      const rarityMatch=!rVal||card.dataset.rarity===rVal;
      const catMatch=!activeCat||(card.dataset.tags||'').split(' ').includes(activeCat);
      const availMatch=!onlyObtainable||card.dataset.avail==='obtainable';
      card.hidden=!(textMatch&&rarityMatch&&catMatch&&availMatch);
      if(!card.hidden)visible++;
    }
    for(const group of groups)group.hidden=!group.querySelector('.kb-tile:not([hidden])');
    if(countNode)countNode.textContent=visible+' of '+cards.length+' flows';
    const empty=document.querySelector('.kb-filter-empty');
    if(empty)empty.hidden=!!visible;
    const clear=document.querySelector('.kb-clear-filter');
    if(clear)clear.hidden=!(q||rVal||activeCat||onlyObtainable);
  }

  query?.addEventListener('input',()=>queueMicrotask(apply));
  rarity?.addEventListener('change',()=>queueMicrotask(apply));
  document.querySelector('.kb-clear-filter')?.addEventListener('click',()=>{
    activeCat='';onlyObtainable=false;
    for(const x of catBtns)x.setAttribute('aria-pressed',String(x===catBtns[0]));
    bObt.setAttribute('aria-pressed','false');
    queueMicrotask(apply);
  });

  // Flow Compare Modal
  if(!flowData.length)return;
  const dialog=el('dialog',null,'dir-dialog');
  const head=el('div',null,'dir-dialog-head');
  const close=el('button','✕','dir-dialog-close');close.type='button';close.setAttribute('aria-label','Close comparator');
  head.append(el('h2','Compare Flows Side-by-Side'),close);
  const body=el('div',null,'dir-dialog-body');
  const pickers=el('div',null,'dir-pickers');
  const grid=el('div',null,'dir-cmp-grid');
  body.append(pickers,grid);
  dialog.append(head,body);
  document.body.append(dialog);

  const defaults=['master-of-all-trades','singularity','godspeed'];
  const selects=[0,1,2].map(i=>{
    const s=el('select');s.setAttribute('aria-label','Flow '+(i+1));
    if(i===2){const none=el('option','— Add 3rd flow —');none.value='';s.append(none);}
    for(const f of [...flowData].sort((a,b)=>a.name.localeCompare(b.name))){
      const o=el('option',f.name+' ('+f.rarity+')');o.value=f.id;s.append(o);
    }
    s.value=i<2?defaults[i]:'';
    s.onchange=renderCompare;
    pickers.append(s);
    return s;
  });

  function renderCompare(){
    const chosen=selects.map(s=>byId.get(s.value)).filter(Boolean);
    grid.style.setProperty('--cmp-cols',String(Math.max(1,chosen.length)));
    grid.replaceChildren();
    for(const f of chosen){
      const col=el('div',null,'dir-cmp-col');
      const h3=el('h3');h3.append(link(f.name,'/flows/'+f.id+'/'));
      col.append(h3,el('p',f.rarity+(f.unobtainable?' · Unobtainable':' · Obtainable'),'dir-cmp-sub'));
      if(f.description){const r=el('div',null,'dir-cmp-row');r.append(el('strong','Overview'),document.createTextNode(f.description));col.append(r);}
      if(f.kpis?.length){
        const r=el('div',null,'dir-cmp-row');
        r.append(el('strong','Key Buffs'),document.createTextNode(f.kpis.map(k=>k.label+': '+k.value+(k.note?' ('+k.note+')':'')).join(' · ')));
        col.append(r);
      }
      if(f.effects?.length){
        const r=el('div',null,'dir-cmp-row');
        r.append(el('strong','Gameplay Effects'));
        const list=el('div',null,'dir-cmp-moves');
        for(const ef of f.effects.slice(0,8)){
          const item=el('div',null,'dir-cmp-move');
          item.append(el('b',ef.name),document.createTextNode(ef.effect));
          list.append(item);
        }
        r.append(list);col.append(r);
      }
      if(f.compatibility?.styleInteractions?.length){
        const r=el('div',null,'dir-cmp-row');
        r.append(el('strong','Style Synergies'));
        const list=el('div',null,'dir-cmp-moves');
        for(const sy of f.compatibility.styleInteractions){
          const item=el('div',null,'dir-cmp-move');
          item.append(el('b',sy.style),document.createTextNode(sy.effect));
          list.append(item);
        }
        r.append(list);col.append(r);
      }
      grid.append(col);
    }
  }

  cmpBtn.onclick=()=>{dialog.showModal();renderCompare();};
  close.onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
}
