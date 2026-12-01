// Shared Rin models, client v480. NEL moves are mastery branches of Rin.
// Numeric keys preserve existing preview links; sourceLine records the v480 module.
const f=(label,value,unit='',kind='Client-derived · v480')=>({label,value,unit,kind});
const cd=v=>f('Cooldown',v,'s');
const time=(label,v)=>f(label,v,'s');
const dist=(label,v)=>f(label,v,'stud');
const shot=(p,k,aim='Camera elevation (°)')=>({p,k,mode:'minimum',aim,captureAim:true,note:'Configured shared-helper launch; server response and release timing unverified.'});
const power=(p,k)=>[f('Shot power',p),f('Vertical tilt',k)];
const phase=(at,text)=>({at,text});
const row=(name,kit,input,variant,id,line,stats,checks,selection,phases=[],spec=null)=>({name,kit,input,variant,selection:[selection],sourceLine:78514,implementations:[{label:name,source:{from:id,to:id,v480:line},stats,checks,phases,shot:spec}]});
const curveBase={aim:'camera',tilt:.2,div:2,initial:-43,rate:40,stop:-25,gain:8,delay:.1};
export const RIN_CURVES=Object.freeze({
 41882:{...curveBase,side:'body',p:150,note:'Body right vector sampled on release; lateral input sign captured at activation, neutral defaults right. Actual additive tilt is 0.2, not the unused balancing tilt 0.1. The decompiled minimum-Y expression does not assign its result.'},
 42537:{...curveBase,side:'response',p:150,powers:[150,170],note:'Server response supplies lateral vector and power branch; body-relative offset is an adjustable scenario, not a proven server direction formula.'}
});
export const RIN_MOVEMENTS=Object.freeze({
 42002:{description:'At 0.5 s, choose forward if local movement Z < -0.45, otherwise a lateral direction from local X. No dash if direction is ineligible. A 60-stud position target is commanded over 0.4 s. Preview shows the eligible branch.',stages:[{at:.5,d:.4,x:0,z:60,name:'Selected eligible direction'}],total:.9,params:[],locked:true,yawLabel:'Selected body-relative direction in world yaw (°)'},
 42111:{description:'Fake Shot waits 0.1 s then schedules a 0.45 s callback. A 35-stud target over 0.25 s; decompiled componentwise RightVector × LookVector makes direction unresolved. The selected direction is a scenario.',stages:[{at:.55,d:.25,x:0,z:35,name:'Illustrative dash direction'}],total:.8,params:[],locked:true,yawLabel:'Illustrative direction (°)'},
 42807:{description:'Occlusion Break commands unnormalized body-relative velocities. Each stage resamples facing. Ideal velocity integration from rest with illustrative linear easing; actual constraint physics and collisions unresolved.',stages:[{at:0,d:.45,x:-55,z:55,name:'Forward-left velocity'},{at:.45,d:.35,x:75,z:75,name:'Forward-right velocity'},{at:.95,d:.3,x:-45,z:45,name:'Forward-left velocity'}],total:1.5,params:[],velocity:true},
 43012:{description:'Opposite Direction resamples body facing at each command. Forward stage requires an eligible opponent; the preview can omit it.',stages:[{at:.3,d:.6,x:-20,z:0,name:'Left'},{at:.9,d:.6,x:50,z:0,name:'Right'},{at:1.6,d:.5,x:0,z:70,name:'Forward',optional:true}],total:2.1,params:[],optionalLabel:'Include eligible-opponent forward stage'}
});
export const RIN_PASSES=Object.freeze({
 41674:{tilt:.5,initial:1.5,initialMinimum:80,cap:150,guided:2.75,gcap:150,minimum:80,early:.15,late:.15,switchAt:0,duration:2,delay:0,dgain:6.5,vgain:6.5,drag:true,near:.001,fromBall:true,initialFromBall:true,lowY:false,possession:'any',note:'Two Steps Behind: accepted teammate-pass branch. Initial direction predicts one second of horizontal receiver velocity; speed 80–150. Guidance ends on possession, invalid target or 2 s. The later shot is a separate ability, not automatically modeled.'}
});
export const RIN_SHOTS=Object.freeze({
 41645:[{...shot(200,.25),note:'Kill Shot configured base launch; curve acceleration 42 and duration 1.1 are configured, but application not established. This preview is the base shot, not the verified complete curve.'}],
 480001:[shot(220,.18)],
 480002:[shot(220,.18)],
 42192:[{...shot(120,.25,'Body right vector'),horizontalFacing:true,bodyRight:true,note:'Ego Stoppage accepted response: aim is character RightVector, not camera. Server acceptance, wait and capture are not simulated.'}]
});
export const RIN_BUFF=Object.freeze({cooldown:60,duration:8,speedBoost:6});
export const RIN_CATALOG={style:'Rin',entries:[
 row('Curve Shot','base','C','Regular',41882,79100,[cd(40),f('Shot power',150),time('Initial recast',.1),time('Fallback cleanup',1.6)],['Possession','Grounded','C ready'],'Regular C unless Fake Shot active.',[phase('Activation','Capture lateral input, start animation and allow C follow-up.'),phase('Response','Sample body right vector and release; clear fake-shot state.')]),
 row('Fake Shot','base','C','Regular',42111,79333,[cd(30),dist('Dash target',35),time('Dash command',.55),time('Dash tween',.25)],['Possession','Grounded','Fake Shot follow-up active'],'Regular C during fake-shot state.'),
 row('Opposite Direction','base','V','Regular',43012,80310,[cd(30),dist('Eligible opponent range',16),time('Cleanup',2.1)],['Possession','Grounded','V ready'],'Regular V; final forward stage conditional on opponent.'),
 row('Dribble Zone','base','B','Regular',42002,79222,[cd(30),dist('Dash target',60),time('Dash command',.5),time('Dash tween',.4),time('Cleanup',.9)],['Possession','Grounded','B ready'],'Regular B; client uses OppositeDirection cooldown, not DribbleZone balancing value.'),
 row('Annihilate','base','C','Mastery I',42537,79825,[cd(50),time('Fallback cleanup',1.5)],['Possession','Grounded','C ready'],'Mastery I C with possession.'),
 row('Center Of Gravity','base','C','Mastery I',42451,79731,[cd(45),dist('Enemy holder range (strictly less than)',15),f('Front cone half-angle',90,'°'),time('Anchor fallback',.5)],['Off-ball selection','Grounded','Enemy holding ball in front, not dribbling/in cutscene or GK in box'],'Mastery I C without possession; cooldown also applied on no target. Server outcome unknown.'),
 row('Occlusion Break','base','V','Mastery II',42807,80101,[cd(60),time('Controller cleanup',1.5)],['Possession','V ready'],'Mastery II V; no explicit grounded gate in this module.'),
 row('Destroyer Mode','base','B','Mastery III',42754,80046,[cd(60),time('Buff duration',8),f('Speed boost',6,'stud/s')],['Grounded','B ready'],'Mastery III B; client speed boost cleared on cleanup.'),
 row('Kill Shot','awakening','C','Regular',41645,78859,[cd(70),...power(200,.25),f('Configured curve acceleration',42),time('Configured curve duration',1.1),time('Fallback cleanup',15)],['Possession','Grounded','C ready'],'Regular awakened C. Base shot only; configured curve application unresolved.'),
 row('Two Steps Behind','awakening','V','Regular',41674,78890,[cd(0),dist('Enemy range',60),dist('Teammate range',300),f('Camera cone half-angle',60,'°'),time('Tracking maximum',2),time('Fallback cleanup',18)],['Possession','Grounded','Enemy and eligible teammate required','Not pending or consumed'],'Regular awakened V until accepted/consumed. Models the outgoing guided pass only.'),
 row('Opposite Direction','awakening','V','Regular',43012,80310,[cd(30),dist('Eligible opponent range',16),time('Cleanup',2.1)],['Possession','Grounded','V ready'],'Regular awakened V after Two Steps Behind is consumed.'),
 row('Center Of Gravity','awakening','B','Regular',41435,78643,[cd(25),dist('Enemy range',15),f('Max uses per awakening',2),time('Configured cutscene length',9.75),time('Fallback cleanup',11.75)],['Possession','Grounded','Enemy target','Not pending','B ready'],'Regular awakened B while fewer than two accepted uses, when mastery selection enabled.'),
 row('Dribble Zone','awakening','B','Regular',42002,79222,[cd(30),dist('Dash target',60),time('Dash command',.5),time('Dash tween',.4)],['Possession','Grounded','B ready'],'Regular awakened fallback B after Center Of Gravity use limit or when mastery selection unavailable.'),
 row('Vip Shot','awakening','C','Mastery IV',480001,79605,[cd(90),...power(220,.18),time('Fallback cleanup',15)],['Possession','Grounded','Not using Ego Stoppage','C ready'],'Mastery IV awakened C.'),
 row('Destructive Crash Shot','awakening','V','Mastery IV',480002,79416,[cd(100),...power(220,.18),time('Fallback cleanup',15)],['Possession','Grounded','Not using Ego Stoppage','V ready'],'Mastery IV awakened V.'),
 row('Ego Stoppage','awakening','B','Mastery IV',42192,79441,[cd(80),...power(120,.25),dist('Enemy range',42.5),time('Shot detection timeout',7),time('Miss cooldown',20),time('Canceled cooldown',15),time('Fallback cleanup',10)],['Off-ball selection','Grounded','Enemy holder within 42.5','Not already waiting','B ready'],'Mastery IV awakened B; waits for enemy shot, then accepted cutscene branch.')
]};
export const RIN_INACTIVE=Object.freeze(['Curved Flow','Destroyers Dribble','Destroyer Direction','Predator Strike','No Fear','NEL Center Of Gravity','Two Steps Behind Shot']);
export function rinSelect({awk=false,mastery=0,disabled=[],masteryEnabled=true,onBall=false,fake=false,twoStepsUsed=false,centerUses=0}={}){
 const enabled=n=>masteryEnabled&&mastery>=n&&!disabled.includes(n);
 const out={C:fake?'Fake Shot':'Curve Shot',V:'Opposite Direction',B:'Dribble Zone'};
 if(!awk){if(enabled(1))out.C=onBall?'Annihilate':'Center Of Gravity';if(enabled(2))out.V='Occlusion Break';if(enabled(3))out.B='Destroyer Mode';}
 else if(enabled(4)){out.C='Vip Shot';out.V='Destructive Crash Shot';out.B='Ego Stoppage';}
 else{out.C='Kill Shot';out.V=twoStepsUsed?'Opposite Direction':'Two Steps Behind';if(masteryEnabled&&centerUses<2)out.B='Center Of Gravity';}
 return out;
}
export function rinCheck(name,c={}){
 if(c.ready===false)return 'Slot not ready';
 if(name!=='Occlusion Break'&&c.grounded===false)return 'Grounded required';
 if(['Curve Shot','Fake Shot','Opposite Direction','Dribble Zone','Annihilate','Occlusion Break','Kill Shot','Two Steps Behind','Vip Shot','Destructive Crash Shot'].includes(name)&&c.onBall===false)return 'Possession required';
 if(name==='Fake Shot'&&c.fake===false)return 'Fake Shot follow-up required';
 if(name==='Two Steps Behind'&&(c.twoStepsUsed||c.pending||c.twoEnemyEligible===false||c.teammateEligible===false))return 'Eligible enemy and teammate, unused awakening required';
 if(name==='Center Of Gravity'){if(c.awk&&(c.onBall===false||c.centerUses>=2||c.pending))return 'Possession and remaining use required';if(c.centerEligible===false||c.enemyEligible===false)return 'Eligible enemy within 15 studs required';}
 if(name==='Ego Stoppage'&&(c.onBall===true||c.egoWaiting||c.enemyHolder===false||c.enemyDistance>42.5))return 'Eligible enemy holder required';
 if(['Vip Shot','Destructive Crash Shot'].includes(name)&&c.egoWaiting)return 'Ego Stoppage pending';
 return '';
}
