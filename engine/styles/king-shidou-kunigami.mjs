// Local practice model; server-dependent outcomes remain conditional.
export const KSK_TIMING=Object.freeze({
  "heel": {
    "lock": 1.6,
    "expires": 3.8,
    "cooldown": 40
  },
  "header": {
    "lock": 1.7,
    "expires": 4.7,
    "cooldown": 45
  },
  "predator": {
    "lock": 1,
    "expires": 2.15,
    "cooldown": 50
  }
});
// Integrate the nominal velocity target over each dash. Fixed initial body frame;
// input-dependent steering in the last quarter and collisions are not reproduced.
export function kingChopMovement(awk=false){
 const speed=awk?300:200, duration=.3, norm=Math.hypot(10,15), steps=24;
 const integral=u=>duration*speed*(.3*u+.7*(u-u*u+u*u*u/3));
 const stages=[];
 for(let i=0;i<3;i++)for(let j=0;j<steps;j++){
  const length=integral((j+1)/steps)-integral(j/steps);
  stages.push({at:i*.4+j*duration/steps,d:duration/steps,x:length*15/norm*(i===1?-1:1),z:length*10/norm,linear:true,name:'Chop '+(i+1)});
 }
 return {description:'Fixed body-frame velocity target; nominal dash path without late input steering or collision response.',stages,total:1.15,params:[],locked:true};
}
export function kingSelect({onBall=false,awk=false,mastery=0,disabled=[],near=false,predator=false,heel=false,doubleUsed=false,chem=false}={}){
 const m=n=>mastery>=n&&!disabled.includes(n);
 let C=m(1)?(near?'Stealth Kill Shot':'Lion Shot'):(onBall?'Chop Feint':'Lion Steal'),V=m(2)?'Chop Feint':onBall?(predator?'PredatorShot':'Chop Dribble'):'Chop Feast',B=m(3)?(onBall?(heel?'Tyrant Heel Flick':'Tyrant Twisted Path'):'Predator Eye'):null;
 if(awk){C=m(4)?'Stealth Kill':'Twisted Path';if(m(4)){if(!doubleUsed)B='Double Nutmeg';}else B='Feast';}
 if(chem&&onBall)C='Rebellion';
 return {C,V,B};
}
export function shidouSelect({onBall=false,air=false,awk=false,mastery=0,disabled=[],header=false}={}){
 const m=n=>mastery>=n&&!disabled.includes(n);
 let C=m(1)?(air?'Dragon Drive':'Dragonic Volley'):'Kablamo',V=m(2)?(header?'Dragon Header':'Demonic Rush'):(onBall?'Dragon Header':'Demon Drive'),B=m(3)?'Demon Shot':null;
 if(awk){C=m(4)?'Unstoppable Demon Header':'Unstoppable Demon';V=m(4)?(header?'Dragon Header':'Demonic Rush'):(onBall?'Dragon Header':'Demon Drive');B='Big Bang Drive';}
 return {C,V,B,headerVariant:awk?m(4)?'Mastery IV':'Regular':m(2)?'Mastery II':'Regular'};
}
export const KUNIGAMI=Object.freeze({power:{cooldown:55,speed:35,deceleration:25,duration:8/15,power:150,tilt:.18},header:{cooldown:32,power:145,jumpVelocity:100,jumpDelay:.15,hitboxDelay:.35,cleanup:.8,gravityScale:1.75,teammateRange:125},block:{range:35,cooldown:55,lock:.35},joker:{range:30,minY:14,cooldown:40,power:200,tilt:.18},darkHorse:{range:60,cooldown:40,fallback:12},fallen:{range:12,dummyRange:30,power:220,tilt:.15,cooldown:45,lock:1}});
export function kunigamiSelect({onBall=false,awk=false,darkUsed=false}={}){return {C:awk?'Joker Shot':onBall?'Power Shot':'Crushing Header',V:awk&&!darkUsed?'Dark Horse':'Body Block',B:awk?'Fallen Hero':null};}
export function kskGate(name,c={}){
 if(c.busy)return 'Finish current action';
 if(['Chop Feint','Chop Dribble','PredatorShot','Stealth Kill Shot','Lion Shot','Tyrant Twisted Path','Tyrant Heel Flick','Stealth Kill','Double Nutmeg','Kablamo','Demon Shot','Power Shot','Fallen Hero','Rebellion'].includes(name)&&!c.onBall)return 'Possession required';
 if(['Lion Steal','Chop Feast','Predator Eye','Dragonic Volley','Dragon Drive','Demonic Rush','Crushing Header','Joker Shot','Dark Horse'].includes(name)&&c.onBall)return 'Off-ball required';
 if(['Kablamo','Tyrant Twisted Path','Demonic Rush','Dragonic Volley','PredatorShot','Chop Feast'].includes(name)&&c.air)return 'Grounded required';
 if(name==='Dragon Drive'&&!c.air)return 'Airborne required';
 if(name==='Stealth Kill Shot'&&!c.near)return 'Eligible opponent within 10 studs required';
 if(name==='Lion Steal'&&!(c.enemyDistance<=16))return 'Eligible opponent within 16 studs required';
 if(name==='Body Block'&&!(c.blockTargetDistance<=KUNIGAMI.block.range))return 'Visible eligible opponent within 35 studs required';
 if(name==='Dark Horse'&&!(c.enemyHolder&&c.holderDistance<=KUNIGAMI.darkHorse.range))return 'Opponent holding the ball within 60 studs required';
 if(name==='Fallen Hero'&&c.freefall)return 'Cannot activate in freefall';
 if(name==='Fallen Hero'&&!(c.enemyDistance<KUNIGAMI.fallen.range||c.trainingDummyDistance<KUNIGAMI.fallen.dummyRange))return 'Eligible opponent within 12 studs required (training dummy: under 30)';
 if(name==='Joker Shot'&&(!c.loose||c.ballY<14||c.ballDistance>30))return 'Loose aerial ball within 30 studs required';
 return '';
}
export function followState(start,now,timing){return start===null?{active:false,ready:false,expired:false}:{active:now-start<timing.expires,ready:now-start>=timing.lock&&now-start<timing.expires,expired:now-start>=timing.expires};}
export const KSK_NOTES=Object.freeze({
  "Chop Feint": "Regular C and Mastery II V use different motion axes; both configured FeintDistance 10 and TravelDistance 60 studs. Mastery II remains selected in awakening; displayed movement target is not measured displacement.",
  "Lion Steal": "Off-ball regular C; configured selection range 16 studs, not the travel or steal radius.",
  "Chop Dribble": "On-ball regular V; three alternating diagonals (forward:lateral 10:15), each 0.3 s, with 200 normal or 300 awakened initial speed decaying to 30%. Each dash has quadratic ease-out velocity decay toward 30%, separated by 0.10 s gaps (0.05 inside the dash helper plus 0.05 outside); nominal travel along each dash is 32 studs (48 awakened). Slot lock is 1 s, but the sequence cleans up at 1.15 s; unused follow-up expires around 2.15 s after activation, then 50 s cooldown. Local preview ignores late movement steering and collisions.",
  "PredatorShot": "Regular V follow-up, additive upward launch component 0.18 at power 160; 50 s cooldown.",
  "Chop Feast": "Regular off-ball V; grounded branch, 40 s initial cooldown and 3 s scheduled cleanup; server steal outcome unresolved.",
  "Stealth Kill Shot": "Mastery I C selected by eligible rival within 10 studs, independent of possession. Actual use needs possession; curve launch branch differs by aerial state.",
  "Lion Shot": "Mastery I C otherwise; possession, cooldown 40 s, shot power 200.",
  "Tyrant Twisted Path": "Mastery III on-ball B; 60-stud right-forward diagonal, then 60-stud left dash. 1.6 s recast lock; movement cleanup at 1.8 s and unused follow-up expires after another 2 s, then 40 s cooldown.",
  "Tyrant Heel Flick": "Mastery III B follow-up, 40 s cooldown. Accepted ball launch is body forward plus 0.5 upward at 64; character movement target 85 studs/s for 0.45 s; separate response-dependent components.",
  "Predator Eye": "Mastery III off-ball B; 60 s client cooldown argument; 20 s callback not a verified buff duration.",
  "Stealth Kill": "Mastery IV awakened C; 200 shot power; 24.67 s fallback is not cutscene duration.",
  "Double Nutmeg": "Mastery IV awakened B until used; afterward the Mastery III B branch can return if enabled. One-use flag resets outside awakening.",
  "Twisted Path": "Regular awakened C; current body-facing launch multiplier 288.2, conditional response; local trajectory only.",
  "Feast": "Regular awakened B; configured v480 ball range 90.4 and power 105.1, no validated server acquisition model.",
  "Rebellion": "Snuffy chemistry can override C when armed and in possession; no server exchange simulated.",
  "Kablamo": "Regular C; grounded possession, 50 s cooldown; shot request at 0.67 s. Accepted velocity is camera direction ×145 plus world-up ×25, not a minimum vertical clamp.",
  "Dragonic Volley": "Mastery I C displayed while grounded, even with possession; actual activation needs off-ball. Configured power 185; 100 is a jump parameter, not measured jump height.",
  "Dragon Drive": "Mastery I C displayed airborne; off-ball activation and response-dependent contact.",
  "Demonic Rush": "Mastery II V, or Mastery IV awakened V; off-ball grounded. Speed parameter 80; recast lock 1.7 s, cleanup then 3 s unused-header window and 45 s cooldown.",
  "Dragon Header": "Regular V requires possession and stamina strictly above 20; 60 s client cooldown. Accepted release velocity is (camera direction + world-up ×0.2) ×175, equivalent to 175 camera-directed plus 35 upward. Mastery II / awakened IV V is a separate follow-up with configured 40 s cooldown and 160 shot power; server contact is not guaranteed.",
  "Demon Drive": "Regular V off-ball; configured speed parameter 150 and client cooldown 45 s.",
  "Demon Shot": "Mastery III B, possession, configured v480 power 136 and minimum vertical component 0.25.",
  "Unstoppable Demon Header": "Mastery IV awakened C; 220 power, 80 s cooldown; response-dependent, no cutscene reconstruction.",
  "Unstoppable Demon": "Regular awakened C; 220 power, 80 s cooldown; regular awakening restores regular V selection even with Mastery II enabled.",
  "Big Bang Drive": "Awakened B for both regular and Mastery IV; 184 power, 70 s cooldown; server eligibility unresolved.",
  "Power Shot": "On-ball C; 55 s cooldown, power 150 and additive 0.18 upward. Startup movement target follows camera X/Z and body Y, starts at 35 and decelerates by 25 studs/s² for up to 0.5333 s; fixed horizontal aim integrates to 15.11 studs before controller removal. Release is response-dependent; animation begins at 1.5× speed.",
  "Crushing Header": "Off-ball C; 32 s cooldown. Accepted ball velocity is camera direction ×145, with no added tilt in this client callback. Jump sets vertical velocity 100 at 0.15 s; extra downward force 0.75× gravity during controller lifetime. Hitbox request offset 0.35 s; cleanup 0.8 s. 125 studs is teammate-selection range, not interception radius.",
  "Body Block": "V before awakening or after Dark Horse has been used; selects eligible visible opponent closest to screen center, then requires distance ≤35 studs. No possession or grounded check in this module. 55 s cooldown and 0.35 s ability-state timer; animation 1.5× speed. Server block outcome unresolved.",
  "Joker Shot": "Awakened C always displayed, but off-ball loose aerial ball within default 30 studs and world Y at least 14 required; 200 power.",
  "Dark Horse": "Awakened V until used; off-ball opponent ball holder within 60 studs, excluding protected goalkeeper. 40 s configured cooldown; 12 s fallback. Body Block returns after request marks DarkHorseUsed.",
  "Fallen Hero": "Awakened B with possession, not in Freefall, eligible rival strictly within 12 studs (training dummy exception strictly under 30); 45 s cooldown and 1 s ability-state timer. Accepted release velocity is (body LookVector + world-up ×0.15) ×220; server displacement and contact not reconstructed."
});
