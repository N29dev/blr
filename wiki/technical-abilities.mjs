import {RSZ_NOTES,RSZ_STATS} from '../engine/styles/raichi-sendou-zantetsu.mjs?v=1';
import {LBI_NOTES} from '../engine/styles/lorenzo-bunny-igaguri.mjs?v=1';
import {PHANTOM_NOTES} from '../engine/styles/phantom-isagi.mjs?v=1';
import {DEMON_NOTES} from '../engine/styles/demon-shidou.mjs?v=1';
import {REAPER_NOTES} from '../engine/styles/reaper-sae.mjs?v=1';
import {MASTER_NOTES} from '../engine/styles/master-trio.mjs?v=3';
import {CKK_NOTES} from '../engine/styles/charles-kurona-kiyora.mjs?v=1';
import {YNN_NOTES,YNN} from '../engine/styles/yukimiya-niko-ness.mjs?v=2';
import {KSK_NOTES} from '../engine/styles/king-shidou-kunigami.mjs?v=1';
import {HKO_NOTES,HK_TIMING} from '../engine/styles/hiori-karasu-otoya.mjs?v=1';
import {STYLE_NOTES,FAST_REACTIONS} from '../engine/styles/gagamaru-reo.mjs?v=1';
import {ISAGI_BUFFS} from '../engine/styles/isagi.mjs?v=1';
import {BACHIRA_BUFFS} from '../engine/styles/bachira.mjs?v=2';
import {CHIGIRI_BUFFS} from '../engine/styles/chigiri.mjs?v=2';
import {RIN_BUFF} from '../engine/styles/rin.mjs?v=2';
import {NAGI_CATALOG,NAGI_MOVE_IDS,NAGI_SHOTS,NEL_NAGI_LEGACY} from '../engine/styles/nagi.mjs?v=4';
import {getAiku,aikuStats} from '../engine/styles/aiku.mjs?v=1';
import {aikuEmbedOptions} from './aiku-preview.mjs?v=1';
import {renderHitboxShowcase} from './hitbox-showcase.mjs?v=2';
import {abilitySequenceInfo} from './ability-sequences.mjs?v=3';
import {sourcePass,sourceShot,renderGuidedPass,renderSourceShots} from './flight-3d.mjs?v=27';
import {sourceMovement,sourceCurve,curveStats,sourceMechanics,renderSourceMovement,renderSourceCurve} from './source-motion-review.mjs?v=41';
import {MOVEMENT_REVIEW,renderMovementReview} from './movement-review.mjs?v=3';
import {RARE_LUA_REVIEW,renderRarePass} from './rare-lua-review.mjs?v=2';
import {EPIC_REVIEW} from './epic-review.mjs?v=2';
import {DERIVED_KITS} from './derived-kits.mjs?v=12';
import {renderAbilityMath} from './ability-math.mjs?v=23';
// Community gameplay reference. Only derived statistics; no original game source.
// Separate from manually tested values. Do not promote client timers to server-confirmed mechanics.
const S='client review · 26 Nov 2026';
const f=(label,value,unit='',kind='Client-derived')=>({label,value,unit,kind});
const cd=v=>f('Cooldown',v,'s');
const flow=(v,label='Singularity cooldown')=>f(label,v,'s');
const cfg=(label,value,unit='')=>f(label,value,unit,'Configured');
const time=(label,v)=>f(label,v,'s');
const shot=(p,t)=>[cfg('Shot power',p),cfg('Vertical tilt',t)];
const entry=(name,kit,input,variant,condition,stats,description,unknown=[])=>({name,kit,input,variant,condition,stats,description,unknown});
export const TECHNICAL_ABILITIES=NAGI_CATALOG;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const mechanics={
 Trap:{type:'Ball control',short:'Lift and control the ball, then use C again for Trap Shot.',context:'C → C · On/off-ball'},
 'Trap Shot':{type:'Shot',short:'Shoot the trapped ball in the camera direction with an upward lift.',context:'Trap follow-up',formula:'Initial velocity = 130 × (camera direction + upward tilt of 0.35).'},
 Dash:{type:'Movement',short:'Move laterally left or right.',context:'Direction dependent'},
 'Skull Trap':{type:'Ball control',short:'Mastery upgrade to Trap. Opens the Breakdance Shot follow-up.',context:'C → C · Replaces Trap'},
 'Breakdance Shot':{type:'Shot',short:'Shoot after Skull Trap. The release is handled by a shared shooting utility.',context:'Replaces Trap Shot'},
 'Zero Reset Turn':{type:'Dribble',short:'Move along a curved steering path while possessing the ball.',context:'Replaces Dash'},
 'Direct Heel Lift':{type:'Dash + shot',short:'Move forward and launch the ball. Requires possession and grounded movement.',context:'Unlocks B'},
 'I Am Nagi':{type:'Cutscene shot',short:'Awakening shot aimed in the camera direction.',context:'Regular awakening',formula:'Initial velocity = 161.5 × (camera direction + upward tilt of 0.2).'},
 'Effortless Miracle':{type:'Aerial cutscene',short:'Awakening air-ball move. V returns to Zero Reset Turn after use.',context:'Mastery IV · V'},
 'Five Stage Volley':{type:'Cutscene shot',short:'Possession-based awakened volley.',context:'Mastery IV · On-ball'},
 'Two Stage Volley':{type:'Cutscene shot',short:'Off-ball awakened volley targeting an opponent-held ball.',context:'Mastery IV · Off-ball'}
};

// Structured, client-side activation gates and observable phase descriptions.
// A null phase time means event-dependent or not specified, not zero seconds.
const behavior={
 Trap:{gates:['C ready','Ability use lock elapsed','Ball not anchored','Global ability lock elapsed (initial trap)'],branches:[['On-ball','Lift sequence; 2 s recast timer; 0.9 s wait before trap animation'],['Off-ball','1 s recast timer; trap animation starts without the lift wait']],phases:[['Activation','Request trap; play initial animation'],['Possession-dependent','Ball/player trap animation; cleanup may occur on loss of possession or state change'],['Cleanup','Apply full cooldown and stop trap animation']]},
 'Trap Shot':{gates:['Trap follow-up state','C ready','Ball not anchored','Stamina > 10','On-ball'],phases:[['0 s','Play shot animation'],['0.35 s','Request shot'],['Response','Set initial ball velocity'],['0.6 s','Scheduled cleanup']]},
 Dash:{gates:['V ready'],branches:[['Local movement X < 0','Left relative to character facing'],['Otherwise','Right relative to character facing']],phases:[['Activation','Select lateral direction; request movement; play matching animation'],['Server movement','Distance and duration not specified in this client module']]},
 'Skull Trap':{gates:['C ready','No internal trap state','Ball not anchored','Character not already Trapped'],phases:[['0 s','Request Skull Trap; clear existing body movers; start animation'],['0.5 s','Begin possession/state monitoring'],['Possession acquired','Pause player trap animation; keep ball animation'],['3 s','Scheduled animation stop; cleanup conditional'],['After cleanup + 1.4 s','Apply full cooldown if follow-up still pending and not shooting']]},
 'Breakdance Shot':{gates:['On-ball','C ready','No internal trap state','Character Trapped attribute'],phases:[['0 s','Start shot animation'],['1.5 s','Request shot; call shared shot helper with camera direction'],['2 s','Scheduled cleanup']]},
 'Zero Reset Turn':{gates:['On-ball','Running; not stunned, sliding or ragdolled','V ready','No internal trap state'],phases:[['0 s','Request skill; start forward dash toward 5-stud target'],['0.2 s','Start velocity-driven curved steering'],['~0.4 s','Ten 0.02 s steering tweens complete nominally; remove movement controllers'],['0.6 s','Scheduled cleanup; reset ball velocity']]},
 'Direct Heel Lift':{gates:['On-ball','Running; not stunned, sliding or ragdolled','B ready','No internal trap state'],phases:[['0 s','Start animations; request skill'],['Same activation','Start forward dash toward 60-stud target (0.5 s helper parameter); register shot helper'],['Response / helper','Shot timing and realized movement not established'],['1.5 s','Scheduled cleanup']]},
 'I Am Nagi':{gates:['On-ball','Awakened','Grounded (not jumping/freefall)','Ball not anchored','B ready'],phases:[['0 s','Disable shiftlock, enter cutscene, anchor character'],['0.1 s','Request skill; start animations; capture camera direction'],['Response','Launch ball; unanchor character; restore shiftlock'],['10 s','Fallback state/anchor cleanup']]},
 'Effortless Miracle':{gates:['Awakening mastery kit','Loose ball in workspace','Ball within 30 studs (3D)','Ball world Y ≥ 14','No goalkeeper in penalty-area association','V ready'],phases:[['Activation','Mark Effortless Miracle used; invoke cutscene helper with camera direction'],['Helper / server','Movement and cutscene duration not established']]},
 'Five Stage Volley':{gates:['Awakening mastery kit','On-ball','Running; not stunned, sliding or ragdolled','B ready'],phases:[['Activation','Invoke cutscene helper with camera direction'],['Helper / server','Movement and cutscene duration not established']]},
 'Two Stage Volley':{gates:['Awakening mastery kit','Off-ball','B ready','Ball on a character','Opponent or training dummy'],phases:[['Activation','Validate ball holder; invoke cutscene helper with camera direction'],['Helper / server','Movement and cutscene duration not established']]}
};
function renderBehavior(name){
 const b=behavior[name];if(!b)return null;const box=el('details',null,'ta-behavior');box.append(el('summary','Activation conditions & movement phases'));
 const gates=el('div',null,'ta-gates');for(const gate of b.gates)gates.append(el('span',gate));box.append(el('h4','All activation gates','ta-detail-group'),gates);
 if(b.branches){box.append(el('h4','Conditional branches','ta-detail-group'));const branch=el('dl',null,'ta-branches');for(const [a,c] of b.branches){const d=el('div');d.append(el('dt',a),el('dd',c));branch.append(d);}box.append(branch);}
 box.append(el('h4','Phase sequence','ta-detail-group'));const phases=el('ol',null,'ta-phases');for(const [at,desc] of b.phases){const item=el('li'),t=el('div',at,'ta-phase-time');item.append(t,el('div',desc,'ta-phase-text'));phases.append(item);}box.append(phases,el('p','Client-visible gates and nominal events only. Server validation and animation root motion may add conditions or alter timing.','ta-missing'));return box;
}

const keyOrder=['Cooldown','Singularity cooldown','Singularity trap cooldown','Singularity shot cooldown','Singularity cleanup cooldown','Shot power','Forward dash target','Movement distance parameter','Trap distance parameter','Travel distance parameter','Shot cooldown','Ball activation range parameter','On-ball recast timer','Recast timer','Shot request delay','Request delay','Dash time parameter','Off-ball recast timer'];
const labelShort={'Singularity cooldown':'With Singularity','Singularity cleanup cooldown':'With Singularity','Forward dash target':'Dash target','Movement distance parameter':'Movement parameter','On-ball recast timer':'On-ball recast','Off-ball recast timer':'Off-ball recast','Shot request delay':'Request delay','Dash time parameter':'Dash time parameter'};
function prominent(stats){return keyOrder.map(k=>stats.find(x=>x.label===k)).filter(Boolean).slice(0,4);}
function groupStat(x){if(/power|tilt|height/i.test(x.label))return 'Ball physics';if(/dash|movement|target|distance/i.test(x.label))return 'Movement';return 'Timing';}
function valueText(x,units){const distance=x.unit==='stud',converted=distance&&units==='game';const value=converted?'≈'+Number((x.value*.995).toFixed(1)):String(x.value);return value+(distance?(converted?' game m':' studs'):x.unit==='×'?'×':x.unit?' '+x.unit:'');}
const css=`
#technical-abilities{--ta-line:#303d4c;--ta-muted:#9caec3;--ta-panel:#151e2a;--ta-faint:#101923;color:#e4edf7}
#technical-abilities .ta-intro{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:7px}
#technical-abilities .ta-intro h2{border:0;padding:0;margin:0}
#technical-abilities .ta-count{font-size:.78rem;color:var(--ta-muted);white-space:nowrap}
#technical-abilities .ta-subtitle{font-size:.83rem;color:var(--ta-muted);margin:0 0 12px}
#technical-abilities .ta-controls{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}
#technical-abilities .ta-tabs{display:flex;flex:1 1 230px;gap:4px;padding:4px;background:var(--ta-faint);border:1px solid var(--ta-line);border-radius:8px}
#technical-abilities button{font:inherit;cursor:pointer;color:#a9b9cc;background:transparent;border:1px solid transparent;border-radius:5px;padding:8px 10px;min-height:36px}
#technical-abilities .ta-tabs button{flex:1;min-width:0;font-weight:600;font-size:.85rem;white-space:nowrap}
#technical-abilities button[aria-pressed=true]{background:#263b50;color:#e5f1ff;border-color:#426383}
#technical-abilities button:focus-visible,#technical-abilities select:focus-visible,#technical-abilities summary:focus-visible{outline:2px solid #8acbff;outline-offset:2px}
#technical-abilities select{font:inherit;font-size:.8rem;max-width:100%;padding:8px;background:var(--ta-faint);color:#edf4ff;border:1px solid var(--ta-line);border-radius:6px}
#technical-abilities .ta-filter{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#technical-abilities .ta-filter label{color:var(--ta-muted);font-size:.75rem}
#technical-abilities .ta-kit-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;border:1px solid var(--ta-line);background:var(--ta-line);border-radius:8px;overflow:hidden;margin-bottom:12px}
#technical-abilities .ta-slot{background:var(--ta-faint);padding:9px 10px;min-width:0;overflow-wrap:anywhere}
#technical-abilities .ta-slot b{color:#91bce6;font-size:.77rem}
#technical-abilities .ta-slot p{font-size:.78rem;margin:3px 0;line-height:1.45;color:#d6e2f2}
#technical-abilities .ta-list{display:flex;flex-direction:column;gap:8px;min-width:0}
#technical-abilities .ta-group{font-size:.78rem;letter-spacing:.035em;color:#aebed1;font-weight:600;margin:8px 0 0;padding:0 1px}
#technical-abilities .ta-list > .ta-card{grid-area:auto!important;position:static!important;display:block;box-sizing:border-box;width:100%;padding:12px 14px;min-width:0;margin:0;background:var(--ta-panel);border:1px solid var(--ta-line);border-radius:9px}
#technical-abilities .ta-head{display:flex;gap:9px;align-items:center;min-width:0}
#technical-abilities .ta-key{display:grid;place-items:center;flex:0 0 31px;height:31px;background:#26384a;border:1px solid #3b536b;border-radius:6px;color:#c6e1ff;font:600 1rem system-ui}
#technical-abilities .ta-name{flex:1;min-width:0}
#technical-abilities .ta-name h3{font-size:1.02rem;line-height:1.25;margin:0;color:#edf4ff;overflow-wrap:anywhere}
#technical-abilities .ta-meta{font-size:.74rem;line-height:1.4;color:var(--ta-muted);margin-top:2px}
#technical-abilities .ta-type{font-size:.72rem;color:#c2d3e7;text-align:right;max-width:40%;overflow-wrap:anywhere}
#technical-abilities .ta-card p{font-size:.82rem;line-height:1.5;margin:7px 0}
#technical-abilities .ta-short{color:#dce6f2}
#technical-abilities .ta-requirements{color:#aebed0!important}
#technical-abilities .ta-gates{display:flex;gap:5px;flex-wrap:wrap;margin:7px 0}
#technical-abilities .ta-gates span{font-size:.74rem;padding:4px 7px;border:1px solid #3b536b;background:#1b2b3c;border-radius:5px;color:#c4d8ed}
#technical-abilities .ta-branches{margin:6px 0;display:grid;gap:5px}
#technical-abilities .ta-branches>div{background:#101923;border:1px solid #303d4c;padding:8px;border-radius:5px}
#technical-abilities .ta-branches dd{font-size:.79rem;font-weight:400}
#technical-abilities .ta-phases{list-style:none!important;margin:8px 0;padding:0 0 0 8px;display:grid;gap:0}
#technical-abilities .ta-phases li{position:relative;margin:0;padding:0 0 12px 14px;border-left:1px solid #405267}
#technical-abilities .ta-phases li:before{content:"";position:absolute;left:-4px;top:4px;width:7px;height:7px;background:#91bce6;border-radius:50%}
#technical-abilities .ta-phases li:last-child{padding-bottom:0}
#technical-abilities .ta-impl+.ta-impl{border-top:1px solid #303d4c;margin-top:10px;padding-top:8px}
#technical-abilities .ta-phase-time{font-size:.74rem;font-weight:600;color:#91bce6;font-variant-numeric:tabular-nums}
#technical-abilities .ta-phase-text{font-size:.8rem;line-height:1.5;color:#d1deee}
#technical-abilities .ta-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;border:1px solid var(--ta-line);border-radius:6px;overflow:hidden;background:var(--ta-line);margin:9px 0}
#technical-abilities .ta-grid>div{background:var(--ta-faint);padding:8px 9px;min-width:0}
#technical-abilities dt{font-size:.72rem;color:var(--ta-muted);line-height:1.3}
#technical-abilities dd{margin:3px 0 0;font-size:1rem;font-weight:650;font-variant-numeric:tabular-nums;overflow-wrap:anywhere;color:#edf4ff}
#technical-abilities .ta-foot{font-size:.72rem;color:var(--ta-muted);line-height:1.4}
#technical-abilities details{border:1px solid var(--ta-line);border-radius:7px;margin-top:10px;padding:9px 11px}
#technical-abilities .ta-card details{border:0;border-top:1px solid var(--ta-line);border-radius:0;padding:8px 0 0;margin-top:8px}
#technical-abilities summary{cursor:pointer;color:#b8cfe7;font-size:.8rem;font-weight:600}
#technical-abilities .ta-detail-group{margin:11px 0 4px;color:#a9bbcf;font-size:.74rem;text-transform:uppercase;letter-spacing:.035em}
#technical-abilities .ta-detail-rows{margin:0}
#technical-abilities .ta-detail-rows>div{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:10px;padding:5px 0;border-bottom:1px solid #25313e}
#technical-abilities .ta-detail-rows dd{font-size:.83rem;text-align:right;margin:0}
#technical-abilities .ta-kind{font-size:.67rem;color:var(--ta-muted);font-weight:400;display:block}
#technical-abilities .ta-missing{color:#aebed0;font-size:.77rem!important}
#technical-abilities .ta-empty{padding:12px;border:1px dashed var(--ta-line);border-radius:7px;color:var(--ta-muted)}
#technical-abilities .ta-link{font-size:.77rem;color:#a6ccf2}
@media(max-width:620px){#technical-abilities .ta-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#technical-abilities .ta-list>.ta-card{padding:10px}#technical-abilities .ta-slot{padding:7px}#technical-abilities .ta-slot p{font-size:.72rem}#technical-abilities .ta-controls{gap:5px}#technical-abilities .ta-filter{flex:1 1 auto}#technical-abilities .ta-filter select{min-width:0}}
`;
function statsGrid(items,units){const dl=el('dl',null,'ta-grid');dl.style.gridTemplateColumns=items.length<3?'repeat('+Math.max(1,items.length)+',minmax(0,1fr))':'';for(const x of items){const row=el('div');row.title=x.kind;row.append(el('dt',labelShort[x.label]||x.label),el('dd',valueText(x,units)));dl.append(row);}return dl;}
function slotSummary(active){
 const summary=el('div',null,'ta-kit-summary');
 const rows=active==='base'?[['C','Trap → Trap Shot','I: Fake Volley / Blackhole Trap → Breakdance Shot'],['V','Dash','II: Zero Reset Turn / Death Flick'],['B','Not available normally','III: Genius Shot / Juggling Shot']]:[['C','Trap → Trap Shot','IV: Fake Volley / Blackhole Trap → Breakdance Shot; Two Stage Volley after fake'],['V','Dash','IV: Effortless Miracle → Zero Reset Turn'],['B','Jumping Turn (I Am Nagi)','IV: Five Stage Volley']];
 for(const [key,base,mastery] of rows){const slot=el('div',null,'ta-slot');slot.append(el('b',key),el('p',base),el('p',mastery));summary.append(slot);}return summary;
}


 // Rare-tier review: keep configured distances, modeled trajectories and measured
 // hitboxes separate. These notes describe outstanding verification, not new values.
 const rareReview={
  isagi:{
   'Side Step Dribble':'Verify the movement target distance and direction of each stage; the 0.5 s tween alone cannot establish travel.',
   'Direct Shot':'Regular and mastery launches differ. Configured power is not a measured landing range; do not reuse the regular trajectory for the mastery or chemistry branch.',
   'Omnivision':'Verify the buff duration and whether the client callback corresponds to the actual state expiry.',
   'Vision Stoppage':'The player selection radius is not a steal hitbox or shot distance. Verify jump height and the actual launch formula.',
   'Meta-Burst Point':'Verify movement, range and the effective cooldown after the short client lock.',
   'Fadeaway':'Verify target-selection distance, hitbox and movement.',
   'Final Shot':'The shared release path is identified, but effective shot power is unresolved in this record.',
   'Demon King':'Verify the actual effect duration and target range; callback delays are not cutscene length.',
   'Adaptive Win':'The preview models the identified camera-directed launch branch, not its cutscene movement.',
   'Two Gun Volley':'The preview models the identified camera-directed launch branch, not its cutscene movement.',
   'I AM... A STRIKER!':'The matched Direct Shot implementation is not sufficient to establish the chemical reaction launch. Reaction-specific range and timing need testing.'
  },
  kurona:{
   'OneTwo':'The short recast and longer cooldown arguments are distinct. Verify pass range and the return-pass window.',
   'Bait Dribble':'The target-selection range is not movement distance; verify the actual dash target and travel.',
   'Shark Steal':'Verify tackle shape, offset, active window and displacement.',
   'Planet Hotline':'The modeled shot is only the identified launch branch. Verify teammate selection and cutscene movement.'
  },
  gagamaru:{
   'Instincts Reaction':'Verify dash target distance, direction and actual save volume.',
   'Scorpion Kick':'Verify launch power, angle and ball-contact conditions.',
   'Fast Reactions':'This label shares a matched implementation with Diving Header. Verify whether the speed parameter and callback apply to this branch.',
   'Diving Header':'Verify header reach, movement and active duration; the speed parameter is not a distance.',
   'Super Reflexes':'Ball selection distance and pass range are separate. Neither establishes the save hitbox or actual flight. Verify the launch mode and goalkeeper-specific behavior.'
  },
  chigiri:{
   'No-Break Dribble':'Verify movement duration and displacement independently of the configured speed.',
   'Parkour Shot':'Model applies to the identified launch branch; verify movement and actual landing range.',
   'High-Speed Speedster':'Verify whether the configured speed is additive and the effective buff duration.',
   'Speedster':'Verify speed modifier semantics and actual boost duration.',
   'Panther Illusion':'Verify movement or targeting range and final cooldown; short client lock is not the full cooldown.',
   'Accelerate':'Movement speed, duration, and effective cooldown are unresolved in this record.',
   'Match Cut-In':'The identified lateral target is one stage only; other movement targets and net travel need testing.',
   'Blast':'Verify actual boost, duration and full cooldown.',
   '44° Red Panther Sniper':'Model applies to the identified launch branch; the move name does not establish a fixed launch angle.'
  },
  raichi:{
   'Victory Pass':'Player selection radius is not the pass flight distance. Verify pass direction, power and receiver conditions.',
   'Stoppage':'Player selection radius is not the tackle hitbox. Verify contact shape and effect duration.',
   'Disruption':'Player selection radius is not the tackle hitbox. Verify contact shape, offset and active window.',
   'Matchup Victory':'The player selection radius is not the actual pass distance; fallback cleanup is not cutscene length.'
  }
 };
 function rareRanges(a,imp){
  const values=imp.stats.filter(x=>(['Player activation range','Ball activation range','Pass range','Ball range','Enemy range'].includes(x.label)||/selection threshold|target threshold/i.test(x.label))&&Number.isFinite(x.value)&&x.value>0&&/^stud/.test(x.unit));
  if(a.name==='Super Reflexes'&&imp.checks.some(x=>x.includes('70 studs')))values.push({label:'Loose aerial ball selection distance',value:70,unit:'stud',kind:'Client check; world Y ≥ 14'});
  return values;
 }
 function rangePreview(stat,units){
  const detail=el('details'),summary=el('summary',stat.label+' · distance preview');detail.append(summary);
  const ns='http://www.w3.org/2000/svg',svg=(tag,attrs,text)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!=null)n.textContent=text;return n;};
  const r=stat.value, g=svg('svg',{viewBox:'0 0 320 150',role:'img','aria-label':stat.label+' distance comparison','style':'width:100%;height:auto;background:#101923;border:1px solid #303d4c;border-radius:6px;margin-top:8px'});
  const x=20,end=300,threshold=x+(end-x)*2/3;
  g.append(svg('line',{x1:x,y1:76,x2:end,y2:76,stroke:'#647a91','stroke-width':2}),svg('line',{x1:x,y1:76,x2:threshold,y2:76,stroke:'#89d6a9','stroke-width':4}),svg('line',{x1:threshold,y1:46,x2:threshold,y2:102,stroke:'#9ac9ff','stroke-dasharray':'4 3'}),svg('circle',{cx:x,cy:76,r:5,fill:'#edf4ff'}));
  const label=(px,py,t,anchor='middle')=>svg('text',{x:px,y:py,fill:'#c4d8ed','font-size':11,'text-anchor':anchor},t);
  g.append(label(x,115,'Origin','start'),label(threshold,37,valueText(stat,units)),label(end,115,'1.5× limit','end'));
  const marker=svg('circle',{cx:x,cy:76,r:7,fill:'#89d6a9'});g.append(marker);
  const slider=el('input');slider.type='range';slider.min=0;slider.max=r*1.5;slider.step=r/150;slider.value=r*.75;slider.setAttribute('aria-label','Example target distance in studs');slider.style.cssText='width:100%;accent-color:#9ac9ff';
  const out=el('output');out.style.cssText='display:block;font-size:.82rem;color:#c4d8ed';
  function draw(){const d=Number(slider.value),inside=d<=r;marker.setAttribute('cx',x+(end-x)*d/(r*1.5));marker.setAttribute('fill',inside?'#89d6a9':'#e6b66e');out.textContent=valueText({...stat,value:Math.round(d*100)/100},units)+' · '+(inside?'Within numerical threshold':'Beyond numerical threshold');}
  slider.addEventListener('input',draw);draw();
  detail.append(g,slider,out,el('p','Distance comparison only. The configured threshold does not establish an actual hitbox, field coverage, successful activation, or shot landing distance. Direction, vertical separation, possession and server checks can matter.','ta-missing'));return detail;
 }

// A quick-play shortcut targets an actual simulation, never a range-only diagram.
function previewShortcut(card,previews){
 if(!previews.length)return;
 const row=el('div',null,'ta-preview-shortcut');row.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0';
 const label=el('span',previews.length+' playable preview'+(previews.length===1?'':'s'),'ta-meta'),choose=el('select'),play=el('button','▶ Play preview');play.type='button';play.style.cssText='background:#23384c;border:1px solid #41617c;color:#e5f1ff;white-space:nowrap';choose.setAttribute('aria-label','Choose ability preview');
 previews.forEach((p,i)=>{const opt=el('option',p.querySelector('summary')?.textContent||('Preview '+(i+1)));opt.value=i;choose.append(opt);});
 function start(event){event.preventDefault();event.stopPropagation();
  const p=previews[+choose.value]||previews[0],doc=card.ownerDocument,key=Symbol.for('blr.wiki.previewShortcut');
  const token={};doc[key]=token;
  const go=()=>{if(doc[key]!==token||!card.isConnected||!p.open||!card.contains(p))return;
   const b=p.querySelector('.preview-playback button[aria-label="Play or pause preview"]');
   if(b&&b.getAttribute('aria-pressed')!=='true')b.click();
  };
  if(p.open&&p.querySelector('.preview-playback'))go();else{
   p.addEventListener('toggle',e=>{if(e.target===p&&p.open)go();},{once:true});p.open=true;
  }
 }
 play.addEventListener('click',start);row.append(play);if(previews.length>1)row.append(choose);row.append(label);
 card.insertBefore(row,previews[0]);
}
function prepareDerived(a,slug){
 if(slug==='phantom-isagi'&&PHANTOM_NOTES[a.name])a={...a,selection:[...a.selection,PHANTOM_NOTES[a.name]],implementations:a.implementations.map(i=>{const n=a.name,stats=i.stats.map(s=>s.label==='Movement speed parameter'?{...s,label:'Position target distance',unit:'stud'}:s);if(n==='Phantom Illusion'||n==='Loser.')stats.push({label:'Cooldown',value:n==='Phantom Illusion'?40:50,unit:'s',kind:'Configured · v480'});if(n==='Phantom Step'||n==='Phantom Dribble')stats.push({label:'Opponent search range',value:30,unit:'stud',kind:'Configured · v480'});return {...i,stats};})};
 if(slug==='demon-shidou'&&DEMON_NOTES[a.name])a={...a,selection:[...a.selection,DEMON_NOTES[a.name]],implementations:a.implementations.map(i=>a.name==='Inferno Dragon Drive'?{...i,checks:['No possession','Eligible opponent holder strictly under 75 studs','Not Freefall']}:i)};
 if(slug==='reaper-sae'&&REAPER_NOTES[a.name])a={...a,selection:[...a.selection,REAPER_NOTES[a.name]]};
 if(['don-lorenzo','bunny','igaguri'].includes(slug)&&LBI_NOTES[a.name])a={...a,selection:[...a.selection,LBI_NOTES[a.name]]};
 if(['loki','snuffy','lavinho'].includes(slug)&&MASTER_NOTES[a.name])a={...a,selection:[...a.selection,MASTER_NOTES[a.name]]};
 if(slug==='loki'&&a.name==='Explosive Acceleration')a={...a,selection:['Grounded C, on-ball or off-ball.',MASTER_NOTES[a.name]],implementations:a.implementations.map(i=>({...i,checks:i.checks.filter(c=>c!=='Possession').concat('Grounded')}))};
 if(slug==='aiku'&&getAiku(a.name)){const d=getAiku(a.name);return {a:{...a,selection:[d.note],implementations:a.implementations.map((i,n)=>({...i,stats:n?[]:aikuStats(a.name),checks:[],phases:[],shot:null}))},fresh:null,reviewed:null};}
 if(['isagi','bachira','chigiri'].includes(slug))return {a,fresh:null,reviewed:null};
 if(['gagamaru','reo'].includes(slug)&&STYLE_NOTES[a.name])a={...a,selection:[...a.selection,STYLE_NOTES[a.name]]};
 if(['hiori','karasu','otoya'].includes(slug)&&HKO_NOTES[a.name])a={...a,selection:[...a.selection,HKO_NOTES[a.name]]};
 if(['king','shidou','kunigami'].includes(slug)&&KSK_NOTES[a.name])a={...a,selection:[...a.selection,KSK_NOTES[a.name]]};
 if(['charles','kurona','kiyora'].includes(slug)&&CKK_NOTES[a.name])a={...a,selection:[...a.selection,CKK_NOTES[a.name]]};
 if(['yukimiya','niko','ness'].includes(slug)&&YNN_NOTES[a.name])a={...a,selection:[...a.selection,YNN_NOTES[a.name]]};
 const rare=RARE_LUA_REVIEW[slug];const fresh=rare?.moves[[a.name,a.variant,a.kit].join('|')]||rare?.moves[a.name];
 if(fresh){a={...a,implementations:a.implementations.map((imp,i)=>i?imp:{...imp,stats:[...imp.stats,...fresh.stats],phases:fresh.phases.length?fresh.phases:imp.phases,shot:fresh.hideShot?null:fresh.shot||imp.shot,motion:fresh.motion||imp.motion})};}
 if(slug==='gagamaru'&&a.name==='Fast Reactions')a={...a,implementations:a.implementations.map(i=>({...i,stats:i.stats.filter(s=>!['Cooldown','Normal client cooldown'].includes(s.label)).concat({label:'Normal ability cooldown',value:FAST_REACTIONS.cooldown,unit:'s',kind:'Client-derived · reviewed'})}))};
 const reviewed=EPIC_REVIEW[slug]?.moves[a.name];
 if(reviewed){const extra=(reviewed.stats||[]).map(([label,value,unit])=>({label,value,unit,kind:'Client-derived'}));const implementations=a.implementations.map((imp,i)=>i?imp:{...imp,stats:[...imp.stats,...extra],phases:reviewed.phases?reviewed.phases.map(([at,text])=>({at,text})):imp.phases,shot:reviewed.shot||imp.shot,motion:reviewed.motion||imp.motion});a={...a,selection:[...new Set([...a.selection,...(reviewed.selection||[])])],implementations};}

 if(!fresh){a={...a,implementations:a.implementations.map(imp=>({...imp,stats:[...imp.stats,...curveStats(imp.source.from)]}))};}
 if(['raichi','sendou','zantetsu'].includes(slug)&&RSZ_NOTES[a.name]){
  const correction=(RSZ_STATS[a.name]||[]).map(([label,value,unit])=>({label,value,unit,kind:'Configured · v480'}));
  a={...a,selection:[...a.selection,RSZ_NOTES[a.name]],implementations:a.implementations.map((imp,i)=>i?imp:{...imp,stats:[...imp.stats.filter(t=>!correction.some(c=>c.label===t.label)),...correction]})};
 }
 return {a,fresh,reviewed};
}
function simulationPreviews(a,fresh,{split=false}={}){
 if(a.styleSlug==='aiku'&&getAiku(a.name))return aikuEmbedOptions([a]).map(p=>({node:p.node,kind:p.kind,impIndex:-1}));
 const rows=[],add=(node,kind,impIndex=-1)=>{if(node)rows.push({node,kind,impIndex});};
 if(a.styleSlug==='rin'&&a.name==='Destroyer Mode'){const box=el('details',null,'am-box');box.append(el('summary','Temporary speed boost'),el('p','+'+RIN_BUFF.speedBoost+' studs/s for up to '+RIN_BUFF.duration+' s; cleanup can end the effect earlier. Other server-side effects are unverified.'));add(box,'buff',0);return rows;}
 if(a.styleSlug==='niko'&&a.name==='Watchtower'){const box=el('details',null,'am-box');box.append(el('summary','Accepted Watchtower state'),el('p','+'+YNN.watch.speedBoost+' studs/s · up to '+YNN.watch.duration+' s · '+YNN.watch.lock+' s recast lock. Full adaptation required; visual effects not simulated.'));add(box,'buff',0);return rows;}
 const hkoBuff=['karasu','otoya'].includes(a.styleSlug)&&HK_TIMING.buffs[a.name];if(hkoBuff){const box=el('details',null,'am-box');box.append(el('summary','Temporary movement state'),el('p','+'+hkoBuff.speedBoost+' studs/s · up to '+hkoBuff.duration+' s · initial cooldown '+hkoBuff.cooldown+' s. Early cleanup and server outcomes are not simulated.'));add(box,'buff',0);return rows;}
 const buffMaps={isagi:ISAGI_BUFFS,bachira:BACHIRA_BUFFS,chigiri:CHIGIRI_BUFFS};
 for(const imp of a.implementations){const b=buffMaps[a.styleSlug]?.[imp.source.from];if(b){const box=el('details',null,'am-box');box.append(el('summary','Temporary speed boost'),el('p','+'+b.speedBoost+' studs/s for up to '+b.duration+' s. '+(b.stamina?'Stamina cost '+b.stamina+'. ':'')+'Early cleanup and server interactions can shorten the effect.'));add(box,'buff',0);}}
 if(a.kit==='chemical'&&a.styleSlug==='isagi')return rows;
 const movement=fresh?MOVEMENT_REVIEW[a.name]:null;
 if(movement?.model)add(renderMovementReview(a.name),'movement');
 for(const [index,imp] of a.implementations.entries()){
  const sid=imp.source.from,curve=!fresh&&sourceCurve(sid),chain=!fresh&&sourceMovement(sid),pass=sourcePass(sid),special=a.kit!=='chemical'&&sourceShot(sid);
  if(curve)add(renderSourceCurve(sid),curve.kind==='pass'?'pass':'shot',index);
  if(pass)add(renderGuidedPass(sid),'pass',index);
  if(special)for(const node of renderSourceShots(sid))add(node,'shot',index);
  if(chain)add(renderSourceMovement(sid),'movement',index);
  if(sid===53188)add(renderSourceMovement('53188-followup'),'movement',index);
  if(sid===10201)add(renderSourceMovement('10201-offball'),'movement',index);
  const shot=curve||special||(a.kit==='chemical'&&a.styleSlug!=='otoya')?null:imp.shot;
  const motion=fresh&&!movement?imp.motion||[]:[];
  if(sid!==33269){
   if(split){if(shot)add(renderAbilityMath(a.name,{shot,motion:[]}),'shot',index);
    for(const part of motion)add(renderAbilityMath(a.name,{shot:null,motion:[part]}),'movement',index);
   }else add(renderAbilityMath(a.name,{shot,motion}),shot?'shot':'movement',index);
  }
 }
 return rows;
}
const embedSlug=value=>String(value??'').normalize('NFKD').toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export function abilityEmbedOptions({style,ability,kit,variant,type}={}){
 const requested=embedSlug(style),slug=requested==='nel-rin'?'rin':requested,key=embedSlug(ability),kitKey=({awk:'awakening',chem:'chemical',chemistry:'chemical'})[embedSlug(kit)]||embedSlug(kit);
 const entries=TECHNICAL_ABILITIES[slug]?.entries||(slug==='nel-nagi'?NEL_NAGI_LEGACY.entries.map(e=>({...e,variant:'Standalone archive'})):null)||DERIVED_KITS[slug==='easter-kaiser'?'kaiser':slug]?.entries||[];
 if(slug==='aiku')return aikuEmbedOptions(entries,{ability:key,kit:kitKey,variant,type});
 const options=[],counts=new Map();
 for(const entry of entries){
  if(requested==='nel-rin'&&!entry.variant.startsWith('Mastery'))continue;
  if(key&&embedSlug(entry.name)!==key&&!(slug==='kaiser'&&((key==='emperors-route-dribble'&&['Emperor\'s Route','Emperor\'s Dribble','Royal Route'].includes(entry.name))||(key==='impact'&&entry.name==='IMPACT.')))||kitKey&&entry.kit!==kitKey||variant&&embedSlug(entry.variant)!==embedSlug(variant))continue;
  let previews=[];
  if(slug==='nel-nagi'){
   if(entry.move)previews.push({node:renderSourceMovement(entry.move),kind:'movement'});
   if(entry.shot)previews.push({node:renderAbilityMath(entry.name,{shot:entry.shot},{kind:'shot'}),kind:'shot'});
  }else if(TECHNICAL_ABILITIES[slug]){
   const ids=entry.v482?(entry.moveIds||[]):[NAGI_MOVE_IDS[entry.name]].filter(Boolean),shot=entry.v482?entry.shot:NAGI_SHOTS[entry.name];
   for(const id of ids)previews.push({node:renderSourceMovement(id),kind:'movement'});
   if(shot)previews.push({node:renderAbilityMath(entry.name,{shot},{kind:'shot'}),kind:'shot'});
  }else{
   const {a,fresh}=prepareDerived(entry,slug);
   previews=simulationPreviews({...a,styleSlug:slug},fresh,{split:true});
  }
  for(const p of previews){
   if(!p.node||type&&p.kind!==type)continue;
   const key=[slug,embedSlug(entry.name),entry.kit,embedSlug(entry.variant),p.kind].join('--'),ordinal=(counts.get(key)||0)+1;counts.set(key,ordinal);
   options.push({id:key+'--'+ordinal,style:slug,ability:entry.name,kit:entry.kit,variant:entry.variant,kind:p.kind,label:p.node.querySelector('summary')?.textContent||p.kind,branch:entry.implementations?.[p.impIndex]?.label||'',node:p.node});
  }
 }
 return options;
}
function derivedCard(entry,units,expanded,slug){
 const {a,fresh,reviewed}=prepareDerived(entry,slug);
 const card=el('article',null,'announcement-card ta-card'),head=el('div',null,'ta-head'),name=el('div',null,'ta-name'),id=[a.name,a.input,a.kit,a.variant,a.sourceLine].join('|');
 const impls=a.implementations.filter(i=>!['4888','18341','18389','18755','19039','19083','19423','32055','27286','9332'].includes(String(i.source.from)));const sequenceImpls=impls.length?impls:a.implementations;
 const types=[...new Set(sequenceImpls.map(i=>abilitySequenceInfo(i.source.from,a.name).title))];
 name.append(el('h3',a.name),el('div',a.variant+' · '+(a.kit==='awakening'?'Awakening':a.kit==='chemical'?'Chemical reaction':'Base kit'),'ta-meta'));head.append(el('span',a.input,'ta-key'),name,el('span',types.join(' / ')||'Ability','ta-type'));card.append(head);
 if(fresh||reviewed)card.append(el('p',(fresh||reviewed).summary,'ta-short'));
 if(a.selection.length)card.append(el('p',a.selection.join(' / '),'ta-requirements'));else card.append(el('p','Slot selection is client-derived; exact activation branch may depend on game state.','ta-requirements'));
 const all=a.implementations.flatMap(i=>i.stats),quick=[];
 for(const label of ['Client cooldown argument','Cooldown','Launch power multiplier','Shot power','Dash target distance','Travel distance parameter','Distance parameter','Movement speed parameter','Ball activation range','Player activation range','Duration parameter','Cutscene fallback cleanup']){const vals=all.filter(x=>x.label===label);if(vals.length&&new Set(vals.map(x=>x.value)).size===1){if(quick.length<4)quick.push(vals[0]);}}
 if(quick.length)card.append(statsGrid(quick,units));card.append(el('div','Player i-frames · ability-specific ball i-frames · measured range — not established unless separately tested.','ta-foot'));
 const body=el('details');body.append(el('summary','Activation conditions & movement phases'));body.open=expanded.has(id+'-conditions');body.addEventListener('toggle',()=>{if(body.open)expanded.add(id+'-conditions');else expanded.delete(id+'-conditions');});
 for(const imp of a.implementations){const block=el('div',null,'ta-impl');if(a.implementations.length>1)block.append(el('h4',imp.label,'ta-detail-group'));if(imp.checks.length){const gates=el('div',null,'ta-gates');for(const q of imp.checks)gates.append(el('span',q));block.append(el('p','Checks encountered in this implementation (may belong to different branches).','ta-missing'),gates);}if(!fresh&&slug!=='aiku'){for(const note of sourceMechanics(imp.source.from))block.append(el('p',note,'ta-short'));}if(imp.phases.length){const phases=el('ol',null,'ta-phases');for(const p of imp.phases){const li=el('li');li.append(el('div',p.at,'ta-phase-time'),el('div',p.text,'ta-phase-text'));phases.append(li);}block.append(phases);}if(!imp.checks.length&&!imp.phases.length)block.append(el('p','Detailed conditions and execution order are not resolved from this implementation.','ta-missing'));body.append(block);}card.append(body);
 const movement=fresh?MOVEMENT_REVIEW[a.name]:null;let previews=0,flightPreviews=0;const playable=[],review=rareReview[slug]||EPIC_REVIEW[slug]?.moves;
 if(movement&&!movement.model)card.append(renderMovementReview(a.name));
 const sims=simulationPreviews({...a,styleSlug:slug},fresh);
 const appendPreview=p=>{if(p.impIndex>=0&&a.implementations.length>1)p.node.querySelector('summary').append(el('span',' · '+a.implementations[p.impIndex].label));card.append(p.node);playable.push(p.node);previews++;if(p.kind==='shot'||p.kind==='pass')flightPreviews++;};
 sims.filter(p=>p.impIndex<0).forEach(appendPreview);
 for(const [index,imp] of a.implementations.entries()){sims.filter(p=>p.impIndex===index).forEach(appendPreview);if(slug!=='aiku'&&(review||!fresh))for(const stat of rareRanges(a,imp)){card.append(rangePreview(stat,units));previews++;}}

 // No guessed projectile sandbox for unresolved branches. Numeric previews are components, not the whole ability.
 if(flightPreviews)card.append(el('p','Flight preview = the identified outgoing-ball component only. It does not establish activation, acquisition, hitbox or successful contact.','ta-missing'));
 previewShortcut(card,playable);
 const hitbox=renderHitboxShowcase(slug,a.name);if(hitbox)card.append(hitbox);
 if(review||!fresh){if(!previews)card.append(el('p','Interactive range / movement model unavailable: no resolved formula or distance threshold for this branch.','ta-missing'));card.append(el('p','Review: '+(fresh?'Actual server acceptance, measured movement, protection and timing still need gameplay testing.':typeof review?.[a.name]==='string'?review[a.name]:'Verify branch-specific activation, timing and actual movement before publishing measurements.'),'ta-missing'));}
 const detail=el('details');detail.append(el('summary','Timing, mechanics & verification'));detail.open=expanded.has(id+'-stats');detail.addEventListener('toggle',()=>{if(detail.open)expanded.add(id+'-stats');else expanded.delete(id+'-stats');});
 for(const imp of a.implementations){detail.append(el('h4',imp.label,'ta-detail-group'));const dl=el('dl',null,'ta-detail-rows');for(const x of imp.stats){const row=el('div'),dd=el('dd',valueText(x,units));dd.append(el('span',x.kind,'ta-kind'));row.append(el('dt',x.label),dd);dl.append(row);}if(imp.stats.length)detail.append(dl);else detail.append(el('p','No resolved numeric parameters.','ta-missing'));detail.append(el('p',imp.source.module?'Review reference: v'+imp.source.version+' · '+imp.source.module+' · decompiled module lines '+imp.source.lines+'.':'Review reference: ability export, lines '+imp.source.from+'–'+imp.source.to+'.','ta-missing'));}
 detail.append(el('p','Configured values are not necessarily effective values. Callback delays are not a guaranteed execution timeline. Server overrides and animation timing require individual review and gameplay measurement.','ta-missing'));card.append(detail);return card;
}
function guidedPassPreview(spec,units){
 const detail=el('details');detail.append(el('summary','Guided pass · distance and launch model'));
 const slider=el('input');slider.type='range';slider.min=0;slider.max=200;slider.step=1;slider.value=50;slider.setAttribute('aria-label','Receiver distance in studs');slider.style.width='100%';
 const out=el('p'),bar=el('div');bar.style.cssText='height:8px;background:#25394d;border-radius:4px;overflow:hidden';const fill=el('div');fill.style.cssText='height:100%;background:#89d6a9';bar.append(fill);
 function draw(){const d=Number(slider.value),initial=Math.min(spec.cap,d*1.5),guided=Math.min(spec.cap,d*2.75);out.textContent=valueText({value:d,unit:'stud'},units)+' separation · launch multiplier '+initial.toFixed(1)+' · guided multiplier '+guided.toFixed(1);fill.style.width=(guided/spec.cap*100)+'%';}
 slider.addEventListener('input',draw);draw();detail.append(el('p','Initial velocity = (unit direction toward predicted receiver + upward '+spec.tilt+') × clamp(1.5 × distance, 0, '+spec.cap+'). Guided phase uses 2.75 × separation with the same cap, and velocity interpolation at 6.5 × frame time. Upward target component changes from 0.35 to 0.15 after 0.55 s.'),slider,bar,out,el('p','Guidance stops after 2 s, possession, ball world Y < 5 or ball within 7 studs of the receiver. This compares configured speed multipliers, not measured travel or pass success.','ta-missing'));return detail;
}
function renderDerived(root,slug){
 const shared=['isagi','bachira','chigiri'].includes(slug);const rare=shared?null:RARE_LUA_REVIEW[slug];const epic=shared?null:EPIC_REVIEW[slug];const skin=slug==='easter-kaiser';const data=DERIVED_KITS[skin?'kaiser':slug];if(!data||root.querySelector('#technical-abilities'))return;
 const section=el('section',null,'wiki-details-section');section.id='technical-abilities';const intro=el('div',null,'ta-intro');intro.append(el('h2','Moveset'),el('span',data.entries.length+' slot / branch records','ta-count'));section.append(el('style',css),intro,el('p',skin?'Easter Kaiser is configured as a Kaiser skin; the following is the parent style’s client kit, not independently verified skin behavior.':epic?'Client Lua review · 26 Nov 2026, with verified 28 Nov v480 updates where applicable. Includes individually reviewed moves, kit selection, configured parameters and conditional models.':rareReview[slug]?'Rare-tier second-pass Lua audit · 26 Nov 2026 snapshot. Ability-specific logic, guided passes, and movement targets; not new gameplay measurements.':'Client-kit reference · 26 Nov 2026 export, with verified 28 Nov v480 balancing and slot updates. Numerical movement, range and ball-flight previews use the recovered formulas where available. Unresolved server paths are identified; server behavior is not independently gameplay-verified.','ta-subtitle'));
 if(rare){const profile=el('details');profile.append(el('summary','Verified client kit selection'),el('p',rare.kit),el('p','Selector review is from the 26 Nov client export; current server availability may differ.','ta-missing'));section.append(profile);}
 if(epic){const profile=el('details');profile.append(el('summary','Style profile & kit progression'),el('p',epic.profile),el('p',epic.kit));const dl=el('dl',null,'ta-detail-rows');['Shooting','Stealing','Movement','Defense','Support','Difficulty'].forEach((label,i)=>{const row=el('div');row.append(el('dt',label),el('dd',epic.grades[i]));dl.append(row);});profile.append(dl,el('p','Grades are configured labels, not measured ratings.','ta-missing'));section.append(profile);}
 const controls=el('div',null,'ta-controls'),tabs=el('div',null,'ta-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Ability kit');const filter=el('div',null,'ta-filter'),variant=el('select'),units=el('select');variant.setAttribute('aria-label','Mastery level');units.setAttribute('aria-label','Distance units');
 const variants=['all',...new Set(data.entries.map(x=>x.variant))];for(const v of variants){const o=el('option',v==='all'?'All levels':v);o.value=v;variant.append(o);}for(const [v,l] of [['stud','Studs'],['game','Game m (approx.)']]){const o=el('option',l);o.value=v;units.append(o);}filter.append(variant,units);controls.append(tabs,filter);
 const search=el('input');search.type='search';search.placeholder='Search moves…';search.setAttribute('aria-label','Search technical moveset');search.style.cssText='width:100%;box-sizing:border-box;margin:5px 0 10px;padding:9px;color:inherit;background:#101923;border:1px solid #405267;border-radius:6px';
 const overview=el('div'),list=el('div',null,'ta-list');const expanded=new Set();let active='base';
 function render(){list.replaceChildren();overview.replaceChildren();for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.kit===active));const q=search.value.toLowerCase().trim(),rows=data.entries.filter(a=>a.kit===active&&(variant.value==='all'||a.variant===variant.value)&&a.name.toLowerCase().includes(q));if(active!=='chemical'){const summary=el('div',null,'ta-kit-summary');for(const key of ['C','V','B']){const item=el('div',null,'ta-slot');const names=[...new Set(rows.filter(a=>a.input===key).map(a=>a.name))];item.append(el('b',key),el('p',names.join(' / ')||'No separate replacement recorded'));summary.append(item);}overview.append(summary);if(active==='awakening')overview.append(el('p','Unchanged base slots may remain available during awakening. This view lists recorded awakening assignments.','ta-subtitle'));}if(active==='chemical'&&epic?.chem.length){const c=el('div',null,'announcement-card');c.append(el('h3','Configured chemical reactions'));for(const note of epic.chem)c.append(el('p',note));list.append(c);}if(!rows.length){if(active==='chemical'&&epic?.chem.length)return;list.append(el('p',active==='chemical'?'No matching dedicated reaction slot recorded here. See the configured chemical reactions section below.':'No matching moves in this kit or filter.','ta-empty'));return;}for(const key of ['C','V','B','—']){const group=rows.filter(a=>a.input===key);if(!group.length)continue;list.append(el('h3',key==='—'?'Unresolved input':key+' slot','ta-group'));for(const a of group)list.append(derivedCard(a,units.value,expanded,slug));}}
 for(const [id,title] of [['base','Base'],['awakening','Awk'],['chemical','Chem']]){const b=el('button',title+' ('+data.entries.filter(x=>x.kit===id).length+')');b.type='button';b.dataset.kit=id;b.addEventListener('click',()=>{active=id;variant.value='all';render();});tabs.append(b);}variant.addEventListener('change',render);units.addEventListener('change',render);search.addEventListener('input',render);section.append(controls,search,overview,list);
 const about=el('details');about.append(el('summary','About these values'),el('p',(epic?'The selected style has a hand-reviewed supplement from the client Lua exports. ':'This reference combines client slot definitions, matched implementations and a movement/trajectory source scan. Individual notes distinguish reviewed models from unresolved branches. ')+' Configured ranges, power and cooldowns may be overridden. Mathematical previews model only explicitly identified launch or movement target formulas. Unknown values are kept unknown.'));const link=el('a','View manually tested abilities','ta-link');link.href='#tested-abilities';about.append(link);section.append(about);
 const anchor=[...root.querySelectorAll(':scope > .wiki-details-section')].find(s=>s.id==='tested-abilities'||['Abilities','Announced abilities','Patch history'].includes(s.querySelector('h2')?.textContent));root.insertBefore(section,anchor||null);render();
}

export function renderTechnicalAbilities(root,slug){
 if(!root||root.querySelector('#technical-abilities'))return;const data=TECHNICAL_ABILITIES[slug];if(!data){renderDerived(root,slug);return;}
 const section=el('section',null,'wiki-details-section');section.id='technical-abilities';
 const intro=el('div',null,'ta-intro');intro.append(el('h2','Moveset'),el('span',data.entries.length+' moves · 4 mastery levels','ta-count'));
 section.append(el('style',css),intro,el('p','Legendary Nagi and NEL mastery evolution · v482, 5 Dec 2026. Configured values and client-derived timings; diagrams are mathematical models, not measured ranges.','ta-subtitle'));
 const selector=el('details');selector.append(el('summary','Nagi slot selection'),el('p','Regular Nagi retains Trap / Trap Shot and Dash. Mastery I C selects Fake Volley on-ball, Blackhole Trap off-ball, and Breakdance Shot after trap. Mastery II V selects Zero Reset Turn on-ball or Death Flick off-ball. Mastery III B selects Genius Shot on-ball or Juggling Shot off-ball and after a juggle. Mastery IV awakening adds Two Stage Volley on C after a successful fake; V selects Effortless Miracle until used then Zero Reset Turn; B selects Five Stage Volley. Regular awakened B is announced as Jumping Turn, displayed as I Am Nagi in the selector.'));section.append(selector);
 const controls=el('div',null,'ta-controls'),tabs=el('div',null,'ta-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Ability kit');
 const filter=el('div',null,'ta-filter'),variant=el('select'),units=el('select');variant.setAttribute('aria-label','Mastery level');units.setAttribute('aria-label','Distance units');
 for(const [v,l] of [['all','All levels'],['Regular','Regular'],['Mastery I','Mastery I'],['Mastery II','Mastery II'],['Mastery III','Mastery III'],['Mastery IV','Mastery IV']]){const o=el('option',l);o.value=v;variant.append(o);}
 for(const [v,l] of [['stud','Studs'],['game','Game m (approx.)']]){const o=el('option',l);o.value=v;units.append(o);}
 filter.append(variant,units);controls.append(tabs,filter);
 const overview=el('div'),list=el('div',null,'ta-list');let active='base';const expanded=new Set();
 function cardFor(a){
  const m=(!a.v482&&mechanics[a.name])||{type:'Ability',short:a.description,context:a.v482?'v482':a.variant};
  const card=el('article',null,'announcement-card ta-card'),head=el('div',null,'ta-head'),name=el('div',null,'ta-name');
  name.append(el('h3',a.name),el('div',a.variant+' · '+m.context,'ta-meta'));head.append(el('span',a.input,'ta-key'),name,el('span',m.type,'ta-type'));card.append(head,el('p',m.short,'ta-short'));
  const quick=prominent(a.stats);if(quick.length)card.append(statsGrid(quick,units.value));
  card.append(el('p','Requires: '+a.condition,'ta-requirements'));
  const missing=a.unknown.filter(x=>/iframe|i-frame|landing|endlag/i.test(x));if(missing.length)card.append(el('div',missing.join(' · ')+' — unverified','ta-foot'));
  const detail=el('details');detail.append(el('summary','Timing, mechanics & verification'));
  detail.open=expanded.has(a.name);detail.addEventListener('toggle',()=>{if(detail.open)expanded.add(a.name);else expanded.delete(a.name);});
  detail.append(el('p',a.description));if(!a.v482&&['Breakdance Shot','Direct Heel Lift','Effortless Miracle','Five Stage Volley','Two Stage Volley'].includes(a.name)){const cut=['Effortless Miracle','Five Stage Volley','Two Stage Volley'].includes(a.name);detail.append(el('p',cut?'Shared server cutscene shot assigns 1 s ball protection where that server path is used. Ability-specific use is not verified.':'Shared server shot helper defaults to 2 s ball protection, overridable. Ability-specific use is not verified.','ta-missing'));}if(m.formula)detail.append(el('p',m.formula));if(a.v482&&a.shot){const s=a.shot,formula=s.mode==='minimum'?'v₀ = '+s.p+' M · (dₓ, max(dᵧ, '+s.k+'), d_z)':'v₀ = '+s.p+' · (f + '+s.k+' ŷ)';detail.append(el('h4','Initial velocity model','ta-detail-group'),el('p',formula),el('p',s.mode==='minimum'?'d = unit camera direction; M = effective shot-power modifiers (1 in preview). Vertical component is clamped, not added; the vector is not renormalized.':'f = body-facing direction; this is the flick lift, not a goal-shot release. Horizontal body facing is assumed in the preview.','ta-missing'));}
  for(const g of ['Timing','Movement','Ball physics']){const rows=a.stats.filter(x=>groupStat(x)===g);if(!rows.length)continue;detail.append(el('h4',g,'ta-detail-group'));const dl=el('dl',null,'ta-detail-rows');for(const x of rows){const row=el('div'),dd=el('dd',valueText(x,units.value));dd.append(el('span',x.kind,'ta-kind'));row.append(el('dt',x.label),dd);dl.append(row);}detail.append(dl);}
  detail.append(el('p','Still needs testing: '+a.unknown.join(', ')+'.','ta-missing'));const previews=[];const moveIds=a.v482?(a.moveIds||[]):[NAGI_MOVE_IDS[a.name]].filter(Boolean);for(const id of moveIds)previews.push(renderSourceMovement(id));const shotSpec=a.v482?a.shot:NAGI_SHOTS[a.name];if(shotSpec)previews.push(renderAbilityMath(a.name,{shot:shotSpec},{kind:'shot'}));if(a.v482&&!previews.length)card.append(el('p','No verified geometric motion model for this ability; server capture shape remains unknown.','ta-missing'));for(const preview of previews)if(preview)card.append(preview);if(previews.length)previewShortcut(card,previews.filter(Boolean));const phase=a.v482?null:renderBehavior(a.name);if(phase)card.append(phase);card.append(detail);return card;
 }
 function render(){
  list.replaceChildren();overview.replaceChildren();for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.kit===active));
  variant.disabled=active==='chemical';units.disabled=active==='chemical';
  if(active==='chemical'){list.append(el('p',data.chemicalNote,'ta-empty'));return;}
  overview.append(slotSummary(active));if(active==='awakening')overview.append(el('p',data.awakeningNote+' Without mastery IV, the regular C/V kit and Jumping Turn remain available.','ta-subtitle'));
  const entries=data.entries.filter(x=>x.kit===active&&(variant.value==='all'||x.variant===variant.value));
  if(!entries.length){list.append(el('p','No exclusive abilities at this level in this kit. Choose All levels to see every move.','ta-empty'));return;}
  let last='';for(const a of entries){if(last!==a.variant){list.append(el('h3',a.variant==='Regular'?'Regular kit':a.variant,'ta-group'));last=a.variant;}list.append(cardFor(a));}
 }
 for(const [id,title] of [['base','Base'],['awakening','Awk'],['chemical','Chem']]){const b=el('button',title+' ('+data.entries.filter(x=>x.kit===id).length+')');b.type='button';b.dataset.kit=id;b.addEventListener('click',()=>{active=id;variant.value='all';render();});tabs.append(b);}
 variant.addEventListener('change',render);units.addEventListener('change',render);section.append(controls,overview,list);
 const method=el('details');method.append(el('summary','About these values'),el('p','Configured = balancing parameter. Client-derived = value or timer visible in the client implementation. Neither guarantees actual server behavior; measured shot range, animation length, i-frames and endlag require gameplay tests.'),el('p','The built-in balancing display labels floored stud displacement in game m. The field calibration remains approximate; neither is a physical metre conversion. Dash targets are not guaranteed displacement.'));
 const link=el('a','View manually tested abilities','ta-link');link.href='#tested-abilities';method.append(link);section.append(method);
 const archive=el('details');archive.append(el('summary','Historical standalone NEL Nagi kit · not the v482 quest moveset'),el('p',data.archive));for(const a of NEL_NAGI_LEGACY.entries){const c=el('article',null,'ta-card');c.append(el('h3',a.name+' · '+a.input+' · '+a.kit),el('p','Cooldown '+a.cd+' s'+(a.condition?' · '+a.condition:''),'ta-short'));if(a.unknown)c.append(el('p',a.unknown.join(' · '),'ta-missing'));if(a.move)c.append(renderSourceMovement(a.move));if(a.shot)c.append(renderAbilityMath(a.name,{shot:a.shot},{kind:'shot'}));archive.append(c);}section.append(archive);
 const anchor=[...root.querySelectorAll(':scope > .wiki-details-section')].find(s=>s.id==='tested-abilities'||['Abilities','Announced abilities','Patch history'].includes(s.querySelector('h2')?.textContent));root.insertBefore(section,anchor||null);render();
}
