// Normal-match player catalog. Keep the original research index intact.
// Selector and patch review: v485 (2026-12-19), earlier implementation notes where unchanged.
import {PLAYER_COPY} from './player-copy.mjs?v=1';
const evidence='';
const stat=(label,value,unit='')=>({label,value,unit,evidence});
const cd=n=>stat('Cooldown',n,'s'),power=n=>stat('Shot power',n);
const key=(r)=>r.url+r.move.id;
const labelOverrides={
 'bachira/move-roulette-base-5':'Mastery III · On-ball',
 'bachira/move-roulette-base-6':'Mastery III · Off-ball',
 'bachira/move-roulette-awakening-16':'Mastery III · On-ball',
 'bachira/move-roulette-awakening-17':'Mastery III · Off-ball',
 'sae/move-magical-turn-base-2':'Forward / backward',
 'sae/move-magical-turn-base-3':'Sideways',
 'sae/move-magical-turn-awakening-11':'Forward / backward',
 'sae/move-magical-turn-awakening-12':'Sideways',
 'shidou/move-dragon-header-base-4':'Mastery II · Follow-up',
 'shidou/move-dragon-header-base-6':'Regular · On-ball',
 'shidou/move-dragon-header-awakening-12':'Mastery IV · Follow-up',
 'shidou/move-dragon-header-awakening-14':'Regular · On-ball',
 'niko/move-extermination-base-1':'Watchtower follow-up',
 'niko/move-extermination-awakening-6':'Awakened cutscene',
 'rin/move-center-of-gravity-base-5':'Mastery I · Off-ball',
 'rin/move-center-of-gravity-awakening-11':'On-ball',
 'gagamaru/move-fast-reactions-base-2':'Goalkeeper speed boost',
 'nagi/move-two-stage-volley-awakening-11':'Mastery IV · C follow-up'
};
const shortKey=r=>key(r).replace('/styles/','');
const replaceStat=(b,label,value)=>{b.stats=b.stats.map(s=>s.label===label?{...s,value,evidence}:s)};
const omitStat=(b,label)=>{b.stats=b.stats.filter(s=>s.label!==label)};
const suppressChecks=new Set(['elf-emperor/move-elf-emperor-volley-base-3','krampus-barou/move-crash-steal-base-2','zantetsu/move-explosive-acceleration-base-2','sendou/move-star-strike-awakening-3']);
function patch(r){
 const k=shortKey(r),m=r.move,b=m.branches[0];
 r.playerDescription=PLAYER_COPY[key(r)]?.description||m.description;
 r.playerLabel=labelOverrides[k];
 if(suppressChecks.has(k))for(const b of m.branches)b.checks=[];
 if(k==='nagi/move-jumping-turn-awakening-10')r.name='I Am Nagi';
 if(k==='loki/move-itsslow-awakening-4')r.name='Its Too Slow';
 if(k==='loki/move-too-slow-awakening-6')r.name='Too Slow, Too Slow';
 if(k==='ness/move-mirror-shield-base-2'){
  b.stats=[cd(40)];
  r.playerDescription='Deflects an incoming shot when off-ball; guides the pass to a teammate for up to 2.5 seconds, or fires forward if no teammate is targeted.';
 }
 if(k==='loki/move-velocity-dash-base-2')b.stats=[stat('Dash cooldown',0.8,'s')];
 if(k==='don-lorenzo/move-undead-walk-base-2')b.stats=[cd(35),stat('Speed boost duration',0.75,'s')];
 if(k==='demon-shidou/move-demonic-overhead-kick-base-4'||k==='lavinho/move-butterfly-counter-base-0'||k==='mcnagi-fryshiro/move-death-dance-awakening-7'){
  const real=m.branches.filter(x=>!/^(?:Demon Shidou VMove|Lavinho BMove|CAwk)$/.test(x.name));
  if(real.length)m.branches=real;
 }
 if(k==='nagi/move-breakdance-shot-base-5')replaceStat(b,'Shot power',145);
 if(k==='nagi/move-genius-shot-base-8')replaceStat(b,'Shot power',153.45);
 if(k==='nagi/move-juggling-shot-base-9')replaceStat(b,'Shot power',162);
 if(k==='nagi/move-fake-volley-base-3')r.playerDescription='Grounded on-ball fake. Successful ankle breaks can chain up to four uses. At Mastery III, a successful fake opens a 3-second window for B Two Stage Volley.';
 if(k==='nagi/move-jumping-turn-awakening-10')r.playerDescription='Regular awakened B shot with grounded possession.';
 if(k==='nagi/move-two-stage-volley-awakening-11')r.playerDescription='Awakened on-ball C follow-up after a successful Fake Volley; separate from the base B Two Stage Volley.';
 if(k.startsWith('yukimiya/move-gyro-shot-'))replaceStat(b,'Shot power',137.64);
 if(k.startsWith('yukimiya/move-sword-screw-'))replaceStat(b,'Shot power',132);
 if(k==='yukimiya/move-peaceful-shot-awakening-7')replaceStat(b,'Shot power',212.85);
 if(k==='yukimiya/move-goal-in-time-awakening-9'){
  omitStat(b,'Shot power');
  if(!b.stats.some(s=>s.label==='Max track range'))b.stats.push(stat('Max track range',285,'studs'));
 }
 if(k==='sae/move-perfection-shot-base-6')replaceStat(b,'Shot power',106.29);
 if(k==='sae/move-off-balance-base-1'){replaceStat(b,'Target range',15.75);replaceStat(b,'Dash target',21)}
 if(k==='sae/move-shoulder-push-awakening-8')replaceStat(b,'Enemy ball holder range',35);
 if(k==='sae/move-you-ll-never-surpass-me-awakening-9'){
  omitStat(b,'Shot power');
  r.playerDescription='Awakened on-ball cutscene move; triggers a dedicated rivalry cutscene when used against Rin.';
 }
 if(k==='karasu/move-black-wing-curve-base-0')r.playerDescription='Grounded on-ball curve shot. Awakening replaces B with Extraordinary Strike.';
 if(k==='gagamaru/move-fast-reactions-base-2'){b.stats=[cd(45),stat('Speed boost',12,'stud/s'),stat('Duration',7,'s')];r.playerDescription='Goalkeeper inside own penalty area: gain speed for up to 7 seconds; ends if you leave the area. Awakening uses a separate handstand branch.'}
 if(k.startsWith('shidou/move-dragon-header-'))b.stats=m.variant==='Regular'?[cd(60),power(175)]:[cd(40),power(160)];
 if(k==='kurona/move-onetwo-base-0')b.stats=[cd(40)];
 if(k==='niko/move-trap-tower-base-4')b.stats=[cd(40)];
 if(k==='niko/move-extermination-base-1')b.stats=[cd(40),...b.stats.filter(s=>!s.label.startsWith('Client cooldown'))];
 if(k==='don-lorenzo/move-undead-step-pass-base-3')b.stats=[cd(45),...b.stats.filter(s=>s.label!=='Cooldown'&&!s.label.startsWith('Client cooldown'))];
 if(k==='king/move-tyrant-twisted-path-base-1')b.stats=[stat('Cooldown if follow-up expires',40,'s'),stat('Recast delay',1.6,'s')];
 if(k==='king/move-predator-eye-base-2')b.stats=[cd(60)];
 if(k==='king/move-chop-feint-base-7')r.playerDescription='Mastery II V dribble with possession. Different from regular C Chop Feint; can remain available during awakening.';
 if(k==='snuffy/move-rational-defense-base-1'){b.name='With the ball';omitStat(b,'Enemy range');m.branches[1].name='Without the ball';m.branches[1].stats=[cd(60)];}
 return r;
}
function add(rows,slug,id,name,kit,variant,input,description,stats,playerLabel=''){
 rows.push({type:'move',url:'/styles/'+slug+'/',name,playerDescription:description,playerLabel,move:{id,kit,variant,input,selection:[],description,branches:[{name,checks:[],stats,phases:[]}]}});
}
function inherit(rows,id,variant,description,playerLabel=''){
 const from=rows.find(r=>r.move.id===id);if(!from)return;
 const r=JSON.parse(JSON.stringify(from));
 r.move.id=id.replace('-base-','-awakening-')+'-retained';
 r.move.kit='awakening';r.move.variant=variant;r.playerDescription=description||r.playerDescription;r.playerLabel=playerLabel||undefined;
 rows.push(r);
}
export function playerRecords(raw,requestedSlug){
 const rows=raw.map(r=>patch(JSON.parse(JSON.stringify(r))));
 const slug=rows[0]?.url.split('/')[2]||requestedSlug;
 if(slug==='chris-prince'&&!rows.length){
  add(rows,slug,"move-robot-press-v490","Robot Press","base","Regular","C","Off the ball, press a ball carrier within 45 studs while grounded. A goalkeeper in their own box is protected.",[cd(40)]);
  add(rows,slug,"move-prince-charge-v490","Prince Charge","base","Regular","C","Press C again after Robot Press to chase the loose ball. You have up to 3 seconds. The window closes if someone takes possession.",[]);
  add(rows,slug,"move-superstar-pass-v490","Superstar Pass","base","Regular","V","Pass to a teammate within 200 studs while grounded. Aim at NEL Reo near the penalty box to set up Show me your future!",[cd(35)]);
  add(rows,slug,"move-lucky-prince-v490","Lucky Prince","base","Regular","V","After Superstar Pass, press V again when the follow-up appears. You need to be grounded and off the ball.",[]);
  add(rows,slug,"move-knuckleball-v490","Knuckleball","base","Regular","B","Shoot from the ground with possession. Once the ball is in flight, B switches to Course Change.",[cd(40),power(145)]);
  add(rows,slug,"move-course-change-v490","Course Change","base","Regular","B","Press B up to three times while the shot is loose. Each use randomly shifts the ball up, down, left or right. Wait 0.3 seconds between changes.",[]);
  add(rows,slug,"move-prince-defense-v490","Prince Defense","awakening","Regular","C","Clear an opposing shot or qualifying incoming ball within 170 studs. Stand at least 5 studs into the opposing half, off the ball. Passes do not qualify.",[cd(60)]);
  add(rows,slug,"move-superstar-spin-tackle-v490","Superstar Spin Tackle","awakening","Regular","V","Target the opponent in possession within 25 studs. Avoid dribbling opponents and goalkeepers inside their box.",[cd(60)]);
  add(rows,slug,"move-irrational-shot-v490","Irrational Shot","awakening","Regular","B","Use B in possession during awakening to launch a powerful shot in the direction you aim.",[cd(70),power(161.5)]);
 }
 if(slug==='reo'&&!rows.some(r=>r.move.id==='move-prince-reo-v490'))add(rows,slug,'move-prince-reo-v490','Show me your future!','chemical','NEL','V',"Chris Prince uses Superstar Pass on NEL Reo near the box. Reo presses V just before the ball reaches him to trigger Show me your future!",[power(200)]);
 if(slug==='nagi'){
  add(rows,slug,'move-roulette-shot-base-v485','Roulette Shot','base','Mastery III','V','During the first 0.85 seconds of Genius Shot, press V with possession and V ready.',[cd(27),stat('Singularity cooldown',22.95,'s'),power(165)]);
  add(rows,slug,'move-two-stage-volley-base-v485','Two Stage Volley','base','Mastery III','B','On-ball B during the Fake Volley follow-up window, outside Genius Shot windup.',[cd(35),stat('Singularity cooldown',29.75,'s'),power(153.45)],'Mastery III · B follow-up');
  inherit(rows,'move-trap-base-0','Regular','Regular C retained in awakening unless Mastery IV overrides it.');
  inherit(rows,'move-trap-shot-base-1','Regular','Regular Trap follow-up retained unless Mastery IV overrides it.');
  inherit(rows,'move-dash-base-2','Regular','Regular V retained unless Mastery IV overrides it.');
  inherit(rows,'move-fake-volley-base-3','Mastery IV','On-ball awakened C when the Two Stage Volley follow-up is not active.');
  inherit(rows,'move-blackhole-trap-base-4','Mastery IV','Off-ball awakened C; a catch opens Breakdance Shot.');
  inherit(rows,'move-breakdance-shot-base-5','Mastery IV','Awakened C after Blackhole Trap with possession.');
  inherit(rows,'move-zero-reset-turn-base-6','Mastery IV','Awakened V after Effortless Miracle has been used.');
 }
 if(slug==='karasu')add(rows,slug,'move-extraordinary-strike-awakening-v485','Extraordinary Strike','awakening','Regular','B','Grounded pass with possession and a teammate within 150 studs. Arms Hiori’s Aim for the Head chemical reaction.',[cd(40),stat('Pass range',150,'studs'),stat('Pass speed',235),stat('Duration',6.9,'s')]);
 if(slug==='hiori')add(rows,slug,'move-aim-for-the-head-chemical-v485','Aim for the Head','chemical','Regular','B','After receiving Karasu’s Extraordinary Strike pass, use B within 10 seconds while Karasu is within 80 studs and at least two eligible opponents are within 35 studs.',[cd(120),power(180),stat('Arm window',10,'s'),stat('Teammate range',80,'studs'),stat('Enemy range',35,'studs'),stat('Duration',8.5,'s')]);
 if(slug==='gagamaru')add(rows,slug,'move-fast-reactions-awakening-v485','Fast Reactions','awakening','Regular','V','Awakened goalkeeper branch inside own penalty area: handstand and shot attempt, not the normal speed boost.',[power(170)],'Handstand');
 return rows;
}
