import {renderCurveReference} from './rare-lua-review.mjs?v=2';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const profiles={"isagi":{"rarity":"Rare","grades":["B","N/A","C","N/A","N/A","Easy"],"unobtainable":false},"chigiri":{"rarity":"Rare","grades":["N/A","N/A","S+","N/A","N/A","Easy"],"unobtainable":false},"hiori":{"rarity":"Epic","grades":["N/A","N/A","D","N/A","A","Easy"],"unobtainable":false},"igaguri":{"rarity":"Rare","grades":["N/A","S+","N/A","N/A","A","Medium"],"unobtainable":true},"gagamaru":{"rarity":"Rare","grades":["D","N/A","N/A","C","S","Skilled"],"unobtainable":false},"otoya":{"rarity":"Epic","grades":["B","B","C","N/A","N/A","Medium"],"unobtainable":false},"kurona":{"rarity":"Rare","grades":["N/A","A","N/A","N/A","B","Hard"],"unobtainable":false},"bachira":{"rarity":"Epic","grades":["D","C","C","N/A","C","Skilled"],"unobtainable":false},"nagi":{"rarity":"Legendary","grades":["S","N/A","A","A","N/A","Highly skilled"],"unobtainable":false},"karasu":{"rarity":"Mythic","grades":["N/A","A","B","N/A","N/A","Medium"],"unobtainable":false},"kunigami":{"rarity":"Legendary","grades":["A","A","C","N/A","N/A","Medium"],"unobtainable":false},"yukimiya":{"rarity":"Mythic","grades":["A","N/A","B","N/A","N/A","Hard"],"unobtainable":false},"king":{"rarity":"Legendary","grades":["S","S","B","N/A","N/A","Medium"],"unobtainable":false},"reo":{"rarity":"Mythic","grades":["B","B","B","A","A","Medium"],"unobtainable":false},"shidou":{"rarity":"Mythic","grades":["A","A","A","N/A","N/A","Medium"],"unobtainable":false},"aiku":{"rarity":"Legendary","grades":["N/A","A","N/A","S","A","Hard"],"unobtainable":false},"nel-bachira":{"rarity":"Mythic","grades":["A","N/A","B","N/A","N/A","Hard"],"unobtainable":true},"nel-chigiri":{"rarity":"World Class","grades":["A","N/A","B","N/A","N/A","Hard"],"unobtainable":true},"ness":{"rarity":"Mythic","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":false},"charles":{"rarity":"Mythic","grades":["N/A","C","S","A","S+","Easy"],"unobtainable":false},"nel-nagi":{"rarity":"World Class","grades":["S","N/A","C","S+","N/A","Easy"],"unobtainable":true},"nel-isagi":{"rarity":"World Class","grades":["A","N/A","A","N/A","S","Hard"],"unobtainable":true},"nel-rin":{"rarity":"World Class","grades":["A","B","S+","N/A","N/A","Medium"],"unobtainable":true},"nel-shidou":{"rarity":"World Class","grades":["A","B","S+","N/A","N/A","Medium"],"unobtainable":true},"nel-king":{"rarity":"World Class","grades":["A","B","S+","N/A","N/A","Medium"],"unobtainable":true},"nel-aiku":{"rarity":"World Class","grades":["A","B","S+","N/A","N/A","Medium"],"unobtainable":true},"sae":{"rarity":"World Class","grades":["S","A","A","N/A","S+","Medium"],"unobtainable":false},"kaiser":{"rarity":"World Class","grades":["S+","C","S","N/A","N/A","Medium"],"unobtainable":false},"don-lorenzo":{"rarity":"World Class","grades":["N/A","S","S","A","N/A","Skilled"],"unobtainable":false},"bunny":{"rarity":"World Class","grades":["B","B","C","N/A","A","Hard"],"unobtainable":true},"loki":{"rarity":"Master","grades":["A","N/A","S+","B","N/A","Hard"],"unobtainable":false},"lavinho":{"rarity":"Master","grades":["A","N/A","B","N/A","N/A","Hard"],"unobtainable":false},"snuffy":{"rarity":"Master","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":false},"niko":{"rarity":"Mythic","grades":["N/A","A","C","S","B","Hard"],"unobtainable":false},"mcnagi-fryshiro":{"rarity":"Limited","grades":["S","N/A","A","S+","N/A","Easy"],"unobtainable":true},"reaper-sae":{"rarity":"Limited","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":true},"demon-shidou":{"rarity":"Limited","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":true},"bloodmoon-rin":{"rarity":"Limited","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":true},"phantom-isagi":{"rarity":"Limited","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":true},"skeleton-nagi":{"rarity":"Limited","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":true},"elf-emperor":{"rarity":"Limited","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":true},"krampus-barou":{"rarity":"Limited","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":true},"gingerbread-charles":{"rarity":"Limited","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":true},"subzero-loki":{"rarity":"Limited","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":true},"santa-lavinho":{"rarity":"Limited","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":true},"firework-bachira":{"rarity":"Limited","grades":["N/A","N/A","N/A","N/A","N/A","Medium"],"unobtainable":true},"rin":{"rarity":"Mythic","grades":["A","B","S+","N/A","N/A","Medium"],"unobtainable":false},"raichi":{"rarity":"Rare","grades":["A","B","S+","N/A","N/A","Medium"],"unobtainable":false},"easter-yukimiya":{"rarity":"Limited","grades":["A","B","S+","N/A","N/A","Medium"],"unobtainable":true},"kiyora":{"rarity":"Legendary","grades":["A","B","S+","N/A","N/A","Medium"],"unobtainable":false},"sendou":{"rarity":"Epic","grades":["A","B","S+","N/A","N/A","Medium"],"unobtainable":false},"zantetsu":{"rarity":"Legendary","grades":["A","B","S+","N/A","N/A","Medium"],"unobtainable":false}};
const reactions=[
['Sae','Aiku','Selfish Captain',120,'Server-armed'],
['Snuffy','King','Rebellion',120,'Server-armed'],
['Ness','Kaiser','Illusion Cross',120,'Server-armed'],
['Sae','Shidou','Dragon Drive',120,'Server-armed'],
['Charles','Shidou','Shidou × Charles',120,'Server-armed'],
['Hiori','Isagi','No-Look Away Cross',0,'Server-armed; configured cooldown 0 is not proof of unlimited use'],
['Charles','Loki','Rabona Cross',250,'Center proximity and opponent penalty-box condition'],
['Gingerbread Charles','Subzero Loki','Subzero × Gingerbread',120,'Players within 160 studs'],
['Lavinho','Bachira','Bachira × Lavinho',120,'Players within 160 studs'],
['Santa Lavinho','Firework Bachira','Firework Bachira × Santa Lavinho',120,'Players within 160 studs'],
['Kiyora','Kaiser','Kaiser × Kiyora',0,'Server-armed; configured cooldown 0 is not proof of unlimited use'],
['Bachira','Isagi','I AM... A STRIKER!',0,'Server-armed; configured cooldown 0 is not proof of unlimited use']
];
const flows={
'Genius':['Epic','30% team flow upon activation.'],
'Monster':['Epic','Reduced dribble cooldown; no possession speed penalty.'],
'Wild Card':['Legendary','Random speed, strength or stamina boost, with a possible all-three outcome.'],
'Target Man':['World Class','Stronger aerial volleys; described 1.5× jump, +20% speed, +25% shot and +50% header strength. Listed unobtainable.'],
'Puzzle':['Rare','Speed increase and reduced stamina consumption.'],
'Lightning':['Rare','Increased shot strength.'],
'Demon Wings':['Legendary','Higher jump, stronger headers and shots.'],
'Easter':['Limited','Higher jump, stronger headers and shots.'],
'Stealth':['Epic','Faster stamina recovery and shot release.'],
"King's Authority":['Mythic','Described 25% tackle cooldown reduction, stamina benefits, ankle-break duration and flow bonuses, shot power.'],
'Snake':['Mythic','Two additional headers, increased header power and speed, reduced tackle cooldown.'],
'Destructive Impulses':['World Class','Curved basic shots, speed, tackle cooldown, steal flow and recovery bonuses.'],
'Trap':['Legendary','Receiving speed and shot-power boost; described 50% Trap and Dash cooldown reduction.'],
'Dribbler':['Legendary','Shot strength, possession speed, extended dribbles, ankle-break flow.'],
'Ice':['Epic','Speed, high-arc passes, 15 flow to teammates and pass-receiver speed.'],
'Butterfly Dancer':['Master','Additional dribbles, cooldown and ankle-break improvements, speed, small shot and flow bonuses.'],
'Crown Messenger':['Master','Auto-tracking passes, described +7% speed, 10% less stamina drain, +2 dribbles, +30 teammate flow, 15% ability cooldown reduction and other recovery/tackle benefits.'],
"Buddha's Blessing":['Rare','Described extra 25% ankle-break chance without dribble, speed and shot power. Listed unobtainable.'],
'Crow':['Legendary','Shot strength and faster tackles.'],
'Ace Eater':['World Class','Described 10% base ability cooldown reduction, speed, one additional header and dribble.'],
'Awakened Genius':['World Class','More dribbles, lightly curved stronger shots, stamina reduction, 20% flow on activation and tracking passes.'],
'Emperor':['World Class','Shot power, speed and described 20% ability cooldown reduction.'],
'Bee Freestyle':['Mythic','Additional dribbles, shorter dribble cooldown, movement speed and ankle-break improvements.'],
'Godspeed':['Master','Velocity, acceleration, stamina recovery, shot power, charge speed and skill cooldown benefits.'],
'Master Of All Trades':['World Class','Described 25% Chameleon cooldown reduction, +4% movement speed, tracking/high-arc passes, +1 dribble, 7% tackle cooldown reduction and +5% shot/volley power.'],
'Singularity':['World Class','One extra dribble, more accurate passes, receiver speed and 20% Trap cooldown reduction as described; shot/volley power and speed.'],
'Contrarian':['Mythic','Speed, tracking high-arc passes, 10 teammate flow and pass-receiver speed.'],
'Demon King':['World Class','Stronger volleys, shots, speed, longer tackle and lower stamina drain.'],
'Magician Flow':['Legendary','Slight speed increase, tracking passes, recipient speed and shot power.'],
'Brazil':['Limited','Shot strength, possession speed, longer dribbles and ankle-break flow. Listed unobtainable.'],
'Spain':['Limited','Random speed, strength or stamina boost, with a possible all-three outcome. Listed unobtainable.']
};
const css=`
.wr-ref{margin:12px 0;min-width:0}.wr-ref .wr-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.wr-ref .wr-item{padding:10px;border:1px solid #34465a;background:#17222f;border-radius:7px;min-width:0}.wr-ref .wr-item h3{margin:0 0 5px;font-size:.95rem;overflow-wrap:anywhere}.wr-ref .wr-item p,.wr-ref p{font-size:.81rem;line-height:1.55}.wr-ref .wr-param{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:5px 0}.wr-ref .wr-param div{min-width:0;padding:6px;background:#101923;border-radius:5px}.wr-ref dt{font-size:.72rem;color:#a9bbce}.wr-ref dd{margin:3px 0 0;color:#edf4ff;font-size:.9rem;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.wr-ref .wr-note{color:#a9bbce;font-size:.75rem}.wr-ref input{width:100%;box-sizing:border-box;padding:8px;border:1px solid #405267;border-radius:6px;background:#101923;color:#edf4ff;margin:8px 0}.wr-ref details{margin:8px 0}.wr-ref summary{cursor:pointer;font-weight:600;color:#b8cfe7}@media(max-width:620px){.wr-ref .wr-grid{grid-template-columns:1fr}}
`;
function section(root,title){const s=el('section',null,'wiki-details-section wr-ref');s.append(el('style',css),el('h2',title));const anchor=[...root.querySelectorAll(':scope > .wiki-details-section')].find(n=>['Announced abilities','Abilities','Patch history'].includes(n.querySelector('h2')?.textContent));root.insertBefore(s,anchor||null);return s;}
function parameters(item,params){if(!params.length){item.append(el('p','Parameters not individually reviewed.','wr-note'));return;}const dl=el('dl',null,'wr-param');for(const p of params){const d=el('div');d.append(el('dt',p.label),el('dd',p.value+(p.unit?' '+p.unit:'')));dl.append(d);}item.append(dl);}

// v481 Customs hierarchy audit, 5 Dec 2026. Presence is not a balance or availability check.
const audit481Names={
 "module":['Aiku','Bachira','Chigiri','Don Lorenzo','Easter Yukimiya','Elf Emperor','Firework Bachira','Gagamaru','Gingerbread Charles','Hiori','Isagi','Kaiser','Karasu','Kiyora','Krampus Barou','Kunigami','Kurona','Miro','Nagi','Ness','Niko','Otoya','Raichi','Reo','Rin','Sae','Santa Lavinho','Sendou','Shidou','Snuffy','Subzero Loki','Yukimiya','Zantetsu'],
 "folder":['Blood Moon Rin','Bunny','Charles','Demon Shidou','Igaguri','Lavinho','Loki','NEL Isagi','NEL Nagi','Phantom Isagi','Reaper Sae','Skeleton Nagi'],
 "both":['King']
};
const audit481Entries=Object.entries(audit481Names).flatMap(([kind,names])=>names.map(name=>({name,kind,id:name==='Blood Moon Rin'?'bloodmoon-rin':slug(name)})));
function renderAudit481Style(root,id){
 const entry=audit481Entries.find(e=>e.id===id);
 const s=section(root,'v481 snapshot verification');
 s.append(el('p',entry?entry.name+' is present in the 5 Dec Customs ability-client hierarchy as '+({module:'a module',folder:'a folder',both:'both a folder and a module'}[entry.kind])+'.':'No direct name match in the captured ability-client hierarchy. Aliases, skins and alternative kits may be represented elsewhere.','wr-note'));
 s.append(el('p','Hierarchy evidence only: the v481 export contains no script bodies. Ability values, mastery variants, formulas and availability still rely on earlier evidence until individually reverified.','wr-note'));
}
function renderAudit481Mechanics(root){
 const s=section(root,'v481 snapshot audit');
 s.append(el('p','5 Dec 2026 · Customs · Complete hierarchy capture, source export disabled. Not an official balance patch.','wr-note'));
 parameters(s,[{label:'Captured instances',value:'223,242'},{label:'Script index entries',value:'3,753'},{label:'Source bodies exported',value:'0'},{label:'Ability hierarchy names',value:String(audit481Entries.length)}]);
 const g=el('div',null,'wr-item');g.append(el('h3','Goal and goalkeeper geometry'),el('p','Verified local part sizes, X × Y × Z in studs. These are static map volumes, not player dive hitboxes or effective save ranges.'));
 parameters(g,[{label:'GoalBox (both sides)',value:'84.105 × 18 × 26.510'},{label:'Home DiveBox',value:'53.105 × 15 × 38.623'},{label:'Away DiveBox',value:'53.105 × 15 × 40.014'},{label:'MovementBox (both sides)',value:'43.8 × 17 × 10.41'},{label:'GoalLine (both goals)',value:'45 × 1 × 0.94'}]);
 g.append(el('p','These dimensions match the earlier recorded goalkeeper-box sizes. The archive does not contain world transforms for these parts, so orientation and location are not reverified. GoalLine size is not the full net opening.','wr-note'));s.append(g);
 const d=el('details');d.append(el('summary','Captured ability hierarchy ('+audit481Entries.length+' names)'));
 for(const {name,kind} of [...audit481Entries].sort((a,b)=>a.name.localeCompare(b.name)))d.append(el('p',name+' — '+({module:'module',folder:'folder',both:'folder and module'}[kind])));
 d.append(el('p','This inventory includes Miro and historical or alternate entries. Presence does not establish a selectable style, release, rarity or new balance change.','wr-note'));s.append(d);
}

function reactionList(root,slugValue){const list=slugValue?reactions.filter(r=>slug(r[0])===slugValue||slug(r[1])===slugValue):reactions;if(!list.length)return;const s=section(root,'Configured chemical reactions');s.append(el('p','Configuration snapshot · 26 Nov 2026. Server-armed reactions and exact acceptance remain subject to runtime rules.','wr-note'));for(const [a,b,name,cd,note] of list){const item=el('div',null,'wr-item');item.append(el('h3',name),el('p',a+' → '+b+' · '+cd+' s configured cooldown'),el('p',note,'wr-note'));s.append(item);}}
export function renderStyleReference(root,id){if(!root||root.querySelector('.wr-ref'))return;const profile=profiles[id];if(profile){const p=section(root,'Style configuration');p.append(el('p',profile.rarity+' · '+(profile.unobtainable?'Listed unobtainable':'Not marked unobtainable')+' in the source snapshot. This does not establish current shop availability.','wr-note'));parameters(p,['Shooting','Stealing','Movement','Defense','Support','Difficulty'].map((label,i)=>({label,value:profile.grades[i],unit:''})));}if(id==='easter-kaiser'){const p=section(root,'Style configuration');p.append(el('p','Easter Kaiser is listed as a limited skin of Kaiser in the style configuration. A separate moveset was not identified in the export.'));const a=el('a','Kaiser moveset reference');a.href='/styles/kaiser/';p.append(a);}reactionList(root,id);renderAudit481Style(root,id);}
export function renderFlowReference(root,id){const found=Object.entries(flows).find(([name])=>slug(name)===id);if(!found||root.querySelector('.wr-ref'))return;const [name,[rarity,desc]]=found,s=section(root,'Flow configuration');s.append(el('p',name+' · '+rarity),el('p',desc),el('p','Paraphrased configuration description; actual multipliers and stacking are not guaranteed by a description. Snapshot 26 Nov 2026; v481 flow values not reverified (source bodies absent).','wr-note'));}
export function renderMechanicsReference(root,route){if(!root||root.querySelector('.wr-ref'))return;if(route==='mechanics'){const s=section(root,'Shared gameplay mathematics');const rows=[
['Physics snapshot','Gravity 142 stud/s²; ball mass 2.10145; friction 1; elasticity 0.5. Observed in one game instance.'],
['Shot vector','Legacy additive tilt: v = P(d + kŷ). Shared helper: replace the vertical component of d with max(dᵧ,k), then multiply by effective power. No renormalization.'],
['Ball drag','60 Hz accumulated steps. Horizontal multiplier starts at 0.999 and decreases by 1/3000 each step at world Y ≤ 18; upward velocity increment 1.36667 stud/s when 8 < Y < 27. Stops at speed ≤ 10 or possession.'],
['Dash target','Quadratic ease-out: D[1 − (1 − t/T)²]. The position constraint follows an obstacle-adjusted target, not an exact teleport.'],
['Protection','Shared standard-shot helper defaults to 2 s of ball protection; shared cutscene shot 1 s, pass 2 s. Ability-specific overrides and player protection remain unverified.'],
['Shot distance','Built-in visualizer tracks flight and stops at world Y < 9.5 or its speed/time condition; displays floor of 3D displacement in game m. Not a physical metre conversion.'],
['Air-ball rule','Default 30-stud 3D radius, world Y ≥ 14, loose workspace ball, excludes a goalkeeper-associated ball when that goalkeeper is in the penalty area.'],
['Grounded rule','Running humanoid state; not stunned, ragdolled or sliding.'],['Camera targeting','Viewport point or center ray extends 500 studs. Individual filters vary.'],['Advance Ubers','Configured duration 30 s; 5.333 s cutscene parameter. Aiku/Niko speed +5%; Lorenzo cooldown −5%; Barou shot +5% or +10% for four roles.']
];for(const [title,desc] of rows){const item=el('div',null,'wr-item');item.append(el('h3',title),el('p',desc));s.append(item);}const curve=el('div',null,'wr-item');curve.append(el('h3','Conditional basic-shot curvature'),el('p','Applies only to qualifying basic-shot branches, for example when an applicable flow or state enables curvature. This is not an ability or a built-in property of every style.','wr-note'),renderCurveReference());s.append(curve);reactionList(root);renderAudit481Mechanics(root);
 const perf=section(root,'Client performance research — v481');
 perf.append(el('p','5 Dec 2026 · Customs · Community research, not official patch notes. Client observations and a small sequential benchmark; older gameplay configuration above has not been reverified against v481.','wr-note'));
 const comparison=el('div',null,'wr-item');
 comparison.append(el('h3','Fast Mode: measured lobby comparison'),el('p','Median of the first three samples of each capture, covering roughly eight seconds. OFF → ON:'));
 parameters(comparison,[{label:'Frame time',value:'8.33 → 8.20',unit:'ms'},{label:'Instances',value:'273,721 → 270,420',unit:''},{label:'Total memory',value:'3,697.14 → 3,686.77',unit:'MB'}]);
 comparison.append(el('p','Observed differences: −0.13 ms, −3,301 instances and approximately −10.4 MB. Sequential captures; camera activity was not controlled, and detailed memory categories were unavailable. These measurements do not establish an in-match FPS improvement or a memory leak.','wr-note'));
 perf.append(comparison);
 for(const [title,desc] of [
 ['Fast Mode behavior','The reviewed client disables several non-character effect classes, simplifies eligible map materials and colors, detaches some lobby objects and disables shadows. Existing character effects are exempt from the initial effect suppression pass.'],
 ['Newly spawned effects','The reviewed descendant-added callback handles part materials, but does not repeat the initial suppression pass for new emitters, beams and trails. Actual coverage during matches still needs measurement.'],
 ['Existing VFX caches','The observed warm cache contains 150 parts and 360 decals. These are baseline instance counts, not a hard capacity limit or proof of memory usage.'],
 ['Asset loading','The observed goal-effect catalog has 192 immediate entries; the audio catalog has 584 immediate Sound templates and 23 folders. These counts do not measure unique downloaded assets or decoded audio residency.'],
 ['Cutscenes and streaming','The reviewed client has selective cutscene staging and cleanup paths. Workspace streaming was disabled in the observed Customs instance. Server behavior and other modes were not independently verified.']
 ]){const item=el('div',null,'wr-item');item.append(el('h3',title),el('p',desc));perf.append(item);}
 perf.append(el('p','Evidence: BLR client performance research, 5 Dec 2026. Static client review and sampled Roblox Stats. Recommendations and hypotheses are not confirmed changes to the live game.','wr-note'));
 }
 if(route==='progression'||route==='evolutions'){const s=section(root,'Mastery and progression reference');s.append(el('p','The kit resolver can replace individual moves based on mastery level and disabled-level settings. Awakening may use a separate set of replacements. Older NEL modules are not automatically part of the current moveset.'),el('p','Main NEL quests from the configuration: 15 wins → 5 lucky style spins; 15 MVPs → 10 lucky flow spins; 10 consecutive wins → 5 lucky style and 5 lucky flow spins; complete all seven team questlines → Ego’s Portal goal effect. The three match quests are repeatable.','wr-note'));}
}
