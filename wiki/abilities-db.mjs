// Global searchable & filterable Move Database for /abilities/.
import {STYLES_WIKI} from './content.mjs?v=490';
import {playerRecords} from './player-catalog.mjs?v=490';
import {kitLabel} from './move-reference.mjs?v=1';
import {playerView,isTechnicalStat,readableStat} from './player-moves.mjs?v=490';

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const styleMap=new Map(STYLES_WIKI.map(s=>[s.id,s]));

const css=`
.ab-controls{display:grid;gap:10px;margin:0 0 14px}
.ab-row{display:flex;flex-wrap:wrap;gap:8px}
.ab-row input{flex:1 1 240px;min-width:0;min-height:42px;padding:9px 12px;border-radius:9px;border:1px solid #304560;background:#0d1625;color:#eef6ff;font:inherit;font-size:16px}
.ab-row select{min-height:42px;padding:8px 11px;border-radius:9px;border:1px solid #304560;background:#0d1625;color:#eef6ff;font:inherit;font-size:15px}
.ab-pills{display:flex;flex-wrap:wrap;gap:6px}
.ab-pill{min-height:36px;padding:6px 12px;border-radius:999px;border:1px solid #263951;background:rgba(13,22,36,.82);color:#b2c7df;font:inherit;font-size:.82rem;font-weight:600;cursor:pointer}
.ab-pill[aria-pressed="true"]{border-color:#7cc4ff;background:rgba(47,123,255,.2);color:#f0f8ff}
.ab-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}
.ab-card{display:flex;flex-direction:column;gap:7px;padding:13px 15px;border:1px solid #253851;border-radius:11px;background:rgba(13,22,36,.82);text-decoration:none;color:inherit;transition:border-color .15s,transform .15s;min-width:0}
.ab-card:hover{border-color:#7cc4ff;transform:translateY(-1px)}
.ab-head{display:flex;align-items:center;gap:9px;min-width:0}
.ab-key{display:grid;place-items:center;width:28px;height:28px;flex:none;border-radius:7px;font-weight:800;font-size:.84rem;border:1px solid #496b91;background:#1a3049;color:#cfe7ff}
.ab-key[data-slot="C"]{border-color:rgba(116,192,252,.55);background:rgba(47,123,255,.18);color:#c7e6ff}
.ab-key[data-slot="V"]{border-color:rgba(188,255,80,.48);background:rgba(188,255,80,.14);color:#dcff96}
.ab-key[data-slot="B"]{border-color:rgba(245,164,74,.52);background:rgba(245,164,74,.16);color:#ffd8a6}
.ab-title{flex:1;min-width:0}
.ab-title strong{display:block;color:#f1f7ff;font-size:.98rem;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ab-title small{color:#93aecb;font-size:.78rem}
.ab-desc{margin:0;color:#c2d4e8;font-size:.85rem;line-height:1.48;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ab-metrics{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}
.ab-metric{padding:3px 8px;border-radius:6px;background:rgba(8,14,25,.75);border:1px solid #23354d;color:#dcecff;font-size:.76rem;font-weight:600;font-variant-numeric:tabular-nums}
.ab-more{margin-top:14px}
@media(max-width:740px){.ab-grid{grid-template-columns:1fr}}
`;

function classifyMove(r,desc){
  const t=(r.name+' '+desc).toLowerCase();
  if(/goalkeeper|penalty area|handstand|save|dive/.test(t))return 'gk';
  if(/shot|volley|strike|kick|header|drive|impact|gyro|screw|curve|eclipse|flick|finish/.test(t))return 'shot';
  if(/pass|cross|orbit|one-?two|assist|alley/.test(t))return 'pass';
  if(/steal|tackle|intercept|deflect|block|defense|stoppage|shield|counter|clearance|lock|trap tower|watchtower|extermination|malicia/.test(t))return 'defense';
  if(/dribble|feint|roulette|nutmeg|turn|chop|step|dance|fake/.test(t))return 'dribble';
  if(/dash|sprint|accelerat|leap|hop|run|speed|velocity/.test(t))return 'mobility';
  return 'other';
}

function numericStat(stats,re){
  const found=stats.find(s=>re.test(s.label));
  const v=found?parseFloat(String(found.value)):NaN;
  return Number.isFinite(v)?v:null;
}

export async function mountAbilitiesDatabase(root){
  if(!root||root.dataset.mounted)return;
  root.dataset.mounted='1';
  if(!document.getElementById('ab-db-css')){const s=el('style',css);s.id='ab-db-css';document.head.append(s);}
  root.replaceChildren(el('p','Loading all style moves…','wiki-muted'));

  let raw=[];
  try{
    const res=await fetch('/ai/guide.json?v=5');
    if(res.ok)raw=await res.json();
  }catch{}

  const allMoves=[];
  for(const style of STYLES_WIKI){
    const url='/styles/'+style.id+'/';
    const moves=playerRecords(raw.filter(r=>r.type==='move'&&r.move&&r.url===url),style.id);
    for(const r of moves){
      const view=playerView(r);
      const stats=(r.move.branches[0]?.stats||[]).filter(s=>!isTechnicalStat(s)).map(readableStat);
      const cd=numericStat(stats,/^Cooldown$/i);
      const power=numericStat(stats,/^Shot power$/i);
      const cat=classifyMove(r,view.description);
      allMoves.push({
        r,style,desc:view.description,stats,cd,power,cat,
        search:(r.name+' '+style.name+' '+view.description+' '+r.move.variant+' '+r.move.input+' '+kitLabel(r.move.kit)).toLowerCase()
      });
    }
  }

  const controls=el('div',null,'ab-controls');
  const row=el('div',null,'ab-row');
  const q=el('input');q.type='search';q.placeholder='Search move name, style, or effect (e.g. Kaiser Impact, volley, steal)…';q.setAttribute('aria-label','Search abilities');
  const kitSel=el('select');kitSel.setAttribute('aria-label','Kit');
  for(const [v,l] of [['','All kits'],['base','Base kit'],['awakening','Awakening'],['chemical','Chemical reactions']]){const o=el('option',l);o.value=v;kitSel.append(o);}
  const slotSel=el('select');slotSel.setAttribute('aria-label','Keybind slot');
  for(const [v,l] of [['','All slots'],['C','Slot C'],['V','Slot V'],['B','Slot B']]){const o=el('option',l);o.value=v;slotSel.append(o);}
  const sortSel=el('select');sortSel.setAttribute('aria-label','Sort moves');
  for(const [v,l] of [['name','Sort: A–Z'],['cd','Sort: Shortest cooldown'],['power','Sort: Highest shot power']]){const o=el('option',l);o.value=v;sortSel.append(o);}
  row.append(q,kitSel,slotSel,sortSel);

  let activeCat='';
  const pills=el('div',null,'ab-pills');pills.setAttribute('role','group');pills.setAttribute('aria-label','Filter by move type');
  const catBtns=[];
  for(const [id,label] of [['','All types'],['shot','Shots & Volleys'],['dribble','Dribbles'],['pass','Passes'],['defense','Defense & Steals'],['mobility','Mobility & Dash'],['gk','Goalkeeper']]){
    const b=el('button',label,'ab-pill');b.type='button';b.setAttribute('aria-pressed',String(id===''));
    b.onclick=()=>{activeCat=id;for(const x of catBtns)x.setAttribute('aria-pressed',String(x===b));limit=36;render();};
    catBtns.push(b);pills.append(b);
  }
  controls.append(row,pills);

  const status=el('p',null,'wiki-muted');status.setAttribute('role','status');
  const grid=el('div',null,'ab-grid');
  const more=el('button','Show more moves','kb-clear-filter ab-more');more.type='button';
  root.replaceChildren(controls,status,grid,more);

  let limit=36;
  function render(){
    const term=q.value.trim().toLowerCase();
    const kVal=kitSel.value,sVal=slotSel.value,sort=sortSel.value;
    let items=allMoves.filter(x=>{
      if(kVal&&x.r.move.kit!==kVal)return false;
      if(sVal&&String(x.r.move.input||'').toUpperCase()!==sVal)return false;
      if(activeCat&&x.cat!==activeCat)return false;
      if(term&&!term.split(/\s+/).every(t=>x.search.includes(t)))return false;
      if(sort==='cd'&&x.cd==null)return false;
      if(sort==='power'&&x.power==null)return false;
      return true;
    });
    if(sort==='cd')items.sort((a,b)=>a.cd-b.cd||a.r.name.localeCompare(b.r.name));
    else if(sort==='power')items.sort((a,b)=>b.power-a.power||a.r.name.localeCompare(b.r.name));
    else items.sort((a,b)=>a.r.name.localeCompare(b.r.name)||a.style.name.localeCompare(b.style.name));

    status.textContent='Showing '+Math.min(limit,items.length)+' of '+items.length+' moves (across '+STYLES_WIKI.length+' styles)';
    grid.replaceChildren();
    for(const x of items.slice(0,limit)){
      const card=el('a',null,'ab-card');
      card.href='/styles/'+x.style.id+'/#'+x.r.move.id;
      const head=el('div',null,'ab-head');
      const key=el('span',x.r.move.input,'ab-key');key.dataset.slot=String(x.r.move.input||'').toUpperCase();
      const title=el('div',null,'ab-title');
      title.append(el('strong',x.r.name),el('small',x.style.name+' · '+kitLabel(x.r.move.kit)+(x.r.move.variant!=='Regular'?' · '+x.r.move.variant:'')));
      head.append(key,title);
      card.append(head);
      if(x.desc)card.append(el('p',x.desc,'ab-desc'));
      const metrics=el('div',null,'ab-metrics');
      if(x.cd!=null)metrics.append(el('span','CD: '+x.cd+' s','ab-metric'));
      if(x.power!=null)metrics.append(el('span','Power: '+x.power,'ab-metric'));
      if(metrics.childElementCount)card.append(metrics);
      grid.append(card);
    }
    if(!items.length)grid.append(el('p','No moves match those filters. Try clearing a filter or searching another term.','wiki-muted'));
    more.hidden=items.length<=limit;
  }

  for(const ctrl of [q,kitSel,slotSel,sortSel])ctrl.addEventListener(ctrl===q?'input':'change',()=>{limit=36;render();});
  more.onclick=()=>{limit+=36;render();};
  render();
}
