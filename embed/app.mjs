import {abilityEmbedOptions,TECHNICAL_ABILITIES} from '../wiki/technical-abilities.mjs?v=39';
import {DERIVED_KITS} from '../wiki/derived-kits.mjs?v=6';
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
function showError(message){stage.replaceChildren();status.textContent=message;status.hidden=false;copy.hidden=true;}
const kindNames={shot:'3D shot',pass:'3D pass',movement:'Movement'};
const kitNames={base:'Base',awakening:'Awakening',chemical:'Chemistry'};
let options=[],selected=null;
function linkFor(p){const url=new URL('/embed/',location.origin);url.searchParams.set('style',p.style);url.searchParams.set('ability',slug(p.ability));url.searchParams.set('kit',p.kit);url.searchParams.set('variant',slug(p.variant));url.searchParams.set('type',p.kind);url.searchParams.set('preview',p.id);return url.href;}
function mount(p){
 if(!p){selected=null;showError('No available simulation matches these parameters.');return;}
 selected=p;stage.replaceChildren(p.node);p.node.open=true;
 $('title').textContent=p.ability;$('subtitle').textContent=[styleNames.get(p.style)||p.style,kindNames[p.kind],kitNames[p.kit],p.variant].filter(Boolean).join(' · ');
 status.hidden=true;copy.hidden=false;$('open').href=linkFor(p);
}
function refreshAbility(initial=false){
 preview.replaceChildren();const rows=options.filter(p=>slug(p.ability)===ability.value);
 rows.forEach(p=>option(preview,p.id,[kindNames[p.kind],p.label,kitNames[p.kit],p.variant,p.branch&&p.branch!==p.ability?p.branch:''].filter(Boolean).join(' · ')));
 $('preview-label').hidden=rows.length<=1;
 $('filters').hidden=fixedStyle&&fixedAbility&&rows.length<=1;
 const wanted=initial?params.get('preview'):null;
 if(wanted&&!rows.some(p=>p.id===wanted)){showError('The requested preview no longer exists. Choose an available preview.');if(rows.length){$('filters').hidden=false;$('preview-label').hidden=false;preview.selectedIndex=-1;}return;}
 if(wanted)preview.value=wanted;mount(rows.find(p=>p.id===preview.value));
}
function refreshStyle(initial=false){
 ability.replaceChildren();preview.replaceChildren();stage.replaceChildren();
 if(!style.value||!styleNames.has(style.value)){showError('Unknown style. Open the simulator directory to choose a style.');return;}
 if(type&&!kindNames[type]){showError('Unknown simulation type. Use shot, pass or movement.');return;}
 options=abilityEmbedOptions({style:style.value,ability:fixedAbility,kit,variant,type});
 const names=new Map(options.map(p=>[slug(p.ability),p.ability]));
 [...names].sort((a,b)=>a[1].localeCompare(b[1])).forEach(([id,name])=>option(ability,id,name));
 if(!options.length){$('title').textContent=fixedAbility?'Ability simulation unavailable':'Ability simulator';showError('No modeled shot, pass or movement matches this request. Unresolved mechanics are not replaced with invented simulations.');return;}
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
