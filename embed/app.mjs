import {abilityEmbedOptions,TECHNICAL_ABILITIES} from '../wiki/technical-abilities.mjs?v=43';
import {DERIVED_KITS} from '../wiki/derived-kits.mjs?v=6';
import {aikuEmbedOptions} from './aiku.mjs?v=2';
const $=id=>document.getElementById(id);
const slug=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const params=new URLSearchParams(location.search);
const type=slug(params.get('type')),kit=params.get('kit')||'',variant=params.get('variant')||'';
const fixedStyle=slug(params.get('style')),fixedAbility=slug(params.get('ability'));
const style=$('style'),ability=$('ability'),preview=$('preview'),stage=$('stage'),status=$('status'),copy=$('copy');
const styles=Object.entries(DERIVED_KITS).map(([id,k])=>[id,k.style||id]).filter(([id])=>!TECHNICAL_ABILITIES[id]);
for(const id of Object.keys(TECHNICAL_ABILITIES))styles.push([id,id[0].toUpperCase()+id.slice(1)]);
if(!styles.some(([id])=>id==='easter-kaiser')&&DERIVED_KITS.kaiser)styles.push(['easter-kaiser','Easter Kaiser']);
styles.sort((a,b)=>a[1].localeCompare(b[1]));
const styleNames=new Map(styles);
function option(select,value,label){const node=document.createElement('option');node.value=value;node.textContent=label;select.append(node);}
function showError(message){stage.replaceChildren();status.textContent=message;status.hidden=false;copy.hidden=true;mode.hidden=true;hint.hidden=true;}
const kindNames={shot:'3D shot',pass:'3D pass',movement:'Movement',defense:'Defensive interaction',buff:'Temporary state'};
const kitNames={base:'Base',awakening:'Awakening',chemical:'Chemistry'};
let options=[],selected=null;

const mode=$('mode'),hint=$('mode-hint');
let advanced=params.get('view')==='advanced';
const controlRules=[["^(?:Camera|Launch|Shot|Aim|Mouse|Look).*elevation|^Elevation|^Aim angle","Aim up / down","Change how high you aim."],["^Launch horizontal yaw|^Camera yaw|^Horizontal aim","Aim left / right","Change your horizontal aim."],["^Receiver separation|^Teammate to Kaiser separation","Teammate distance","Distance between players, in studs."],["^Receiver bearing","Teammate direction","Where your teammate stands relative to the passer."],["^Receiver speed","Teammate running speed","Zero means the teammate stands still."],["^Receiver movement yaw","Teammate running direction","Direction the teammate runs in."],["^Enable auto-track","Follow teammate automatically","Compare the pass with or without guidance."],["^Selected lateral sign|^Selected side","Choose side","Choose left or right."],["^Branch$","Ground / air","Choose the move's available branch."],["^Power branch","Power variant","Choose a configured power variant."],["^Stage 1 body yaw|^Body yaw|^Captured movement direction|^Initial body yaw","Starting facing direction","Rotate the player's initial direction."],["^Final body yaw","Ending facing direction","Change facing at the end of the move."],["^Illustrative steering input","Steer left / right","Choose a sample steering direction."],["^Timing branch","Timing variant","Choose the available timing branch."]].map(([pattern,name,help])=>[new RegExp(pattern,'i'),name,help]);
controlRules.unshift(
 [/^Launch elevation \(scenario/i,'Launch angle (scenario)','Adjust the modeled launch angle; actual camera dependency is not established.'],
 [/^Response frame elevation/i,'Response elevation','Adjust the response frame, not the player camera.'],
 [/^Response frame rotation/i,'Response rotation','Adjust the response frame, not the player camera.'],
 [/^Body pitch/i,'Body pitch (scenario)','Adjust the modeled body pitch, not the camera.'],
 [/^(?:Passer )?Body yaw|^Stage 1 body yaw|^Initial body yaw/i,'Body rotation','Change the modeled body facing.'],
 [/^Stage [2-9][0-9]* body yaw/i,'Body rotation for this stage','Change facing for this stage of the move.'],
 [/^Captured movement direction/i,'Captured movement direction','Direction sampled by the move, not necessarily body rotation.'],
 [/^Target elevation/i,'Target up / down','Change the target elevation, not necessarily camera pitch.'],
 [/^Initial camera yaw/i,'Starting look direction','Set the initial camera direction.'],
 [/^Final camera yaw/i,'Ending look direction','Set the final camera direction.']
);
const marked=new WeakSet();
function simplify(root){
 for(const label of root.querySelectorAll('label')){
  if(marked.has(label)||label.closest('.preview-playback'))continue;
  const input=label.querySelector('input,select');
  if(!input)continue;
  const name=input.getAttribute('aria-label')||label.textContent.trim();
  if(/elapsed time|playback progress|flight time/i.test(name))continue;
  marked.add(label);
  const aikuRule=style.value==='aiku'&&[/^Response scenario$/i,/^Response delay/i,/^Opponent (distance|bearing)/i,/^Ball distance/i,/^Adaptation \/ flow/i,/^Chemistry context/i,/^Launch world Y/i].some(re=>re.test(name))?[null,name,'Adjust the modeled ability scenario.']:null;
  const rule=aikuRule||(/scenario|response frame|Enable auto-track/i.test(name)?null:controlRules.find(([pattern])=>pattern.test(name)));
  if(!rule){label.classList.add('embed-advanced');continue;}
  label.classList.add('embed-basic');
  // Preserve original control nodes and event listeners; only change their presentation.
  const first=[...label.childNodes].find(n=>n.nodeType===3&&n.textContent.trim()||n.nodeType===1&&n.tagName==='SPAN');
  if(first){
   const original=document.createElement('span');
   original.className='embed-original-label';
   if(first.nodeType===3){first.replaceWith(original);original.append(first);}
   else{first.before(original);original.append(first);}
   const friendly=document.createElement('span');friendly.className='embed-friendly-label';
   friendly.textContent=rule[1]+(input.type==='range'?' · ':' ');
   friendly.title=rule[2];original.before(friendly);
  }
  label.title=rule[2];
 }
 for(const detail of root.querySelectorAll('details')){
  const summary=detail.querySelector(':scope > summary');
  if(summary?.textContent==='Simulation settings'){
   summary.textContent='Adjust the simulation';detail.classList.add('embed-settings');
   detail.open=advanced||!!detail.querySelector('.embed-basic');
  }
 }
 for(const node of root.querySelectorAll('.am-equations,.am-formula'))node.classList.add('embed-advanced');
}
function updateMode(){
 stage.classList.toggle('embed-simple',!advanced);
 mode.textContent=advanced?'Simple view':'Advanced settings';
 mode.setAttribute('aria-pressed',String(advanced));
 hint.textContent=advanced?'Technical parameters that affect the current model and its equations.':'Press Play, or adjust the main scenario controls. Other parameters keep their original defaults.';
 if(selected){
  simplify(selected.node);
  for(const d of selected.node.querySelectorAll('.embed-settings'))d.open=advanced||!!d.querySelector('.embed-basic');
 }
}
mode.addEventListener('click',()=>{advanced=!advanced;updateMode();});

function linkFor(p){const url=new URL('/embed/',location.origin);url.searchParams.set('style',p.style);url.searchParams.set('ability',slug(p.ability));url.searchParams.set('kit',p.kit);url.searchParams.set('variant',slug(p.variant));url.searchParams.set('type',p.kind);url.searchParams.set('preview',p.id);return url.href;}
function mount(p){
 if(!p){selected=null;showError('No available simulation matches these parameters.');return;}
 selected=p;stage.replaceChildren(p.node);
 const present=()=>{if(selected===p&&p.node.isConnected)simplify(p.node);};
 p.node.addEventListener('toggle',present,{once:true});
 p.node.open=true;present();
 $('title').textContent=p.ability;$('subtitle').textContent=[styleNames.get(p.style)||p.style,kindNames[p.kind],kitNames[p.kit],p.variant].filter(Boolean).join(' · ');
 status.hidden=true;copy.hidden=false;mode.hidden=false;hint.hidden=false;updateMode();$('open').href=linkFor(p);
}
function refreshAbility(initial=false){
 preview.replaceChildren();const rows=options.filter(p=>slug(p.ability)===ability.value);
 rows.forEach(p=>option(preview,p.id,[kindNames[p.kind],p.label,kitNames[p.kit],p.variant,p.branch&&p.branch!==p.ability?p.branch:''].filter(Boolean).join(' · ')));
 $('preview-label').hidden=rows.length<=1;
 $('filters').hidden=fixedStyle&&fixedAbility&&rows.length<=1;
 const wanted=initial?params.get('preview'):null;
 if(wanted&&!rows.some(p=>p.id===wanted)&&style.value==='aiku'&&rows.length===1){mount(rows[0]);return;}
 if(wanted&&!rows.some(p=>p.id===wanted)){showError('The requested preview no longer exists. Choose an available preview.');if(rows.length){$('filters').hidden=false;$('preview-label').hidden=false;preview.selectedIndex=-1;}return;}
 if(wanted)preview.value=wanted;mount(rows.find(p=>p.id===preview.value));
}
function refreshStyle(initial=false){
 ability.replaceChildren();preview.replaceChildren();stage.replaceChildren();
 if(!style.value||!styleNames.has(style.value)){showError('Unknown style. Open the simulator directory to choose a style.');return;}
 if(type&&!kindNames[type]){showError('Unknown simulation type. Use shot, pass, movement, defense or buff.');return;}
 options=style.value==='aiku'?aikuEmbedOptions(DERIVED_KITS.aiku.entries,{ability:fixedAbility,kit:({awk:'awakening',chem:'chemical',chemistry:'chemical'})[slug(kit)]||slug(kit),variant,type}):abilityEmbedOptions({style:style.value,ability:fixedAbility,kit,variant,type});
 const names=new Map(options.map(p=>[slug(p.ability),p.ability]));
 [...names].sort((a,b)=>a[1].localeCompare(b[1])).forEach(([id,name])=>option(ability,id,name));
 if(!options.length){$('title').textContent=fixedAbility?'Ability simulation unavailable':'Ability simulator';showError('No modeled ability preview matches this request. Unresolved mechanics are not replaced with invented simulations.');return;}
 if(fixedAbility)ability.value=fixedAbility;refreshAbility(initial);
}
for(const [id,name] of styles)option(style,id,name);
$('style-label').hidden=!!fixedStyle;$('ability-label').hidden=!!fixedAbility;
if(fixedStyle)style.value=fixedStyle;
else if(styleNames.has('rin'))style.value='rin';
$('filters').hidden=false;
style.addEventListener('change',()=>refreshStyle());
ability.addEventListener('change',()=>refreshAbility());
preview.addEventListener('change',()=>mount(options.find(p=>p.id===preview.value)));
copy.addEventListener('click',async()=>{if(!selected)return;const link=linkFor(selected);try{await navigator.clipboard.writeText(link);copy.textContent='Copied!';setTimeout(()=>copy.textContent='Copy embed link',1200);}catch{window.prompt('Copy this embed URL:',link);}});
try{refreshStyle(true);}catch(error){console.error(error);showError('The simulator could not be loaded. Try opening the standalone page.');}
