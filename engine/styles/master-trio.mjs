// Source-reviewed client selection and local scenario helpers. No server hitbox or acquisition guarantee.
export function snuffySelect({onBall=false,air=false,awk=false}={}){return {C:awk?'Rational Perfect Defense':air&&!onBall?'Rational Interception':'Rational Defense',V:awk?'Phoenix Intercept':onBall?'Phoenix Dribbling':'World-Class Core',B:'Tactical Vision'};}
export const LOKI=Object.freeze({acceleration:{cooldown:37,speed:130,onStartup:.6,offStartup:.25,dashTime:.5},velocity:{max:95,buildDelay:1.4,buildRate:9.5,decayDelay:1,decayRate:47.5,accelerationGain:47.5,interceptGain:71.25},dash:{lock:.8,window:2,speed:80},shot:{cooldown:35,min:140,max:180,tilt:.18},intercept:{cooldown:40,jumpVelocity:100,jumpDelay:.15,contactDelay:.35},slow:{range:80,minY:14,cooldown:40,power:80},tooSlow:{range:60,angle:1.9039955476301778,cooldown:80}});
export function lokiChargeFraction(value){return Math.max(0,Math.min(1,value/LOKI.velocity.max));}
export function lokiShotPower(value){return LOKI.shot.min+(LOKI.shot.max-LOKI.shot.min)*lokiChargeFraction(value);}
export function lokiSpeed(kind,t,{onBall=false,charge=0}={}){
 if(kind==='acceleration'){const s=onBall?.6:.25;if(t<=s)return onBall&&t>.4?-6:6;if(t>s+.5)return 0;return 130*(1-.3*Math.sin(Math.PI/2*(t-s)/.5));}
 if(kind==='velocity'){if(t<=.1||t>.8)return 0;return 80*(1+lokiChargeFraction(charge))*(1-.3*Math.sin(Math.PI/2*Math.min(1,(t-.1)/.5)));}
 return 0;
}
export function lokiMovement(kind,{onBall=false,charge=0,side=1}={}){
 const total=kind==='acceleration'?(onBall?1.1:.75):.8, boundaries=kind==='acceleration'?(onBall?[0,.4,.6,1.1]:[0,.25,.75]):[0,.1,.6,.8],stages=[],angle=kind==='velocity'?-(side<0?-1:1)*Math.PI/12:0;
 for(let i=0;i<boundaries.length-1;i++){const a=boundaries[i],b=boundaries[i+1],n=Math.ceil((b-a)*120);for(let j=0;j<n;j++){const at=a+(b-a)*j/n,d=(b-a)/n,v=lokiSpeed(kind,at+d/2,{onBall,charge})*d;stages.push({at,d,x:Math.sin(angle)*v,z:Math.cos(angle)*v,linear:true,name:kind});}}
 return {description:kind==='acceleration'?'Camera direction recalculated throughout; nominal velocity target only.':'Captured camera direction with input-dependent 15-degree offset; first 0.1 s is unforced, represented by zero displacement.',stages,total,params:[],locked:true,lokiSteer:kind==='acceleration'};
}
export function lokiGate(name,c={}){
 if(c.busy)return 'Finish current action';
 if(['Explosive Acceleration','Velocity Dash','Velocity Shot','Swift Intercept'].includes(name)&&c.air)return 'Grounded required';
 if(['Velocity Dash','Velocity Shot'].includes(name)&&!c.onBall)return 'Possession required';
 if(['Swift Intercept','ItsSlow','Too Slow'].includes(name)&&c.onBall)return 'Off-ball required';
 if(name==='ItsSlow'&&(!c.loose||!(c.ballDistance<80)||!(c.ballY>=14)))return 'Loose aerial ball within 80 studs required';
 if(name==='Too Slow'&&(c.freefall||!c.enemyHolder||!(c.holderDistance<60)||!(c.holderAngle<LOKI.tooSlow.angle)))return 'Eligible opponent holder in range and facing required';
 return '';
}
export function lokiSelect({awk=false,velocityShot=false}={}){return {C:'Explosive Acceleration',V:awk?'Too Slow':velocityShot?'Velocity Shot':'Velocity Dash',B:awk?'ItsSlow':'Swift Intercept'};}
export function lavinhoSelect({awk=false,onBall=false,butterfly=false,gingaStage=0,tikiCharges=0,danceReady=false}={}){return {C:awk&&danceReady?'Butterfly Dance':butterfly?'Butterfly Dribble':'Rising Dance',V:gingaStage===3?'Ginga Shot':'Ginga Style',B:awk?(onBall||tikiCharges>0?'Tiki Taka':'Butterfly Intercept'):'Butterfly Counter'};}
export function snuffyCoreTarget(dx,dz,yaw){const distance=Math.hypot(dx,dz);if(!Number.isFinite(distance)||distance<=0||distance>15)return false;const h=yaw*Math.PI/180;return (dx*Math.sin(h)+dz*Math.cos(h))/distance>=Math.SQRT1_2-1e-10;}
export const MASTER_NOTES=Object.freeze({
  "Explosive Acceleration": "Grounded C, with or without possession; the Swift Intercept success callback bypasses the normal C cooldown. Captured configured cooldown 37 s and speed parameter 130 studs/s; September announcement states 37.5 s. On-ball startup 0.6 s (+6 then −6 after 0.4 s); off-ball startup 0.25 s (+6). Then 0.5 s Sine-Out decay from 130 to 91; camera direction recalculated. Normal activation adds 50% Velocity meter at dash start. Server-supplied ball release velocity is unresolved.",
  "Velocity Dash": "Grounded on-ball V; 0.8 s initial slot cooldown, camera direction captured once by the shared dash helper, with input-dependent ±15° offset; charge sampled and reset at activation. After 0.1 s unforced startup, speed is 80 × (1 + charge fraction), decaying to 70% over 0.5 s Sine-Out and holding until 0.8 s. Velocity Shot state expires after 2 s; the expiry path starts the 35 s shot cooldown when not awakened. Nominal target velocity is source-derived; actual movement depends on constraints and collisions.",
  "Velocity Shot": "Separate V follow-up during the 2 s state, not an independent opening shot. Power = 140 + 40 × captured Velocity fraction (meter /95), minimum camera Y 0.18 without normalization. Cooldown 35 s; 2 s cleanup fallback.",
  "Swift Intercept": "Off-ball B; configured 40 s cooldown. Grounded; jump velocity 100 after 0.15 s, contact request offset 0.35 s, extra downward force 0.75× gravity. Successful catch followed by landing can call Explosive Acceleration without its normal cooldown and adds 75% Velocity at dash start. Server catch and eligibility not modeled.",
  "ItsSlow": "Awakened B, off-ball, loose ball strictly under 80 studs and world Y ≥14. Accepted release body LookVector ×80. Client 1 s preliminary and 40 s accepted cooldown; 12 s cleanup fallback.",
  "Too Slow": "Awakened V, off-ball and not Freefall; eligible opponent holding ball strictly under 60 studs and body-relative angle strictly under 1.9039955 rad (109.09°); training dummy fallback differs. 80 s accepted cooldown. Server steal not reproduced.",
  "Rational Defense": "Grounded on-ball C selects the teammate-directed pass (200-stud client teammate search limit, 60 s configured cooldown). Off-ball grounded C is a distinct server redirect response; airborne off-ball C changes to Rational Interception. Do not treat the 15-stud enemy parameter as the pass reception radius.",
  "Rational Interception": "Airborne off-ball C selection; 200-stud configured teammate search range and 15-stud enemy parameter. Ball acquisition and redirect are server-dependent.",
  "Phoenix Dribbling": "Grounded on-ball V; explicit client slot cooldown 40 s, despite the extracted 30 s configuration. Four alternating diagonal targets; the first uses NEL Chop Feint.FeintDistance, the other three use 50 studs. First distance remains unresolved, not 60 studs.",
  "World-Class Core": "Grounded off-ball V; 15-stud configured candidate search radius and body-forward half-angle 45°. A ball holder selects the forced-pass branch; a non-holder selects the dash branch. Dash samples body facing after 0.5 s and targets 70 studs over 0.5 s. Client cooldown 40 s. The 15-stud candidate search is not a measured server steal hitbox.",
  "Tactical Vision": "B remains in the awakened kit. Off-ball only, blocked during Flow; full adaptation is required by the response. Accepted client response gives +7 speed and a temporary vision state; 45 s client cooldown. Do not assume activation from an empty adaptation bar.",
  "Rational Perfect Defense": "Awakened C replaces normal C; off-ball response; 30 s configured cooldown and 4 s configured duration. Server counter not reconstructed.",
  "Phoenix Intercept": "Awakened V replaces normal V; off-ball, 30 s configured cooldown, 9.7 s duration, 75-stud ball and 200-stud pass parameters. Server capture not reconstructed.",
  "Rising Dance": "Grounded on-ball C before Butterfly Dribble state. Captured 1 s intermediate and 45 s normal cooldown arguments; ball-lift branch and subsequent possession are separate.",
  "Butterfly Dribble": "C follow-up gated by ButterflyDribble attribute. Two separate body-relative dash stages (0.95 s and 0.55 s); configured travel distance is unresolved.",
  "Ginga Style": "Grounded on-ball V; target-dependent stages increment the GingaStyle attribute. At stage 3 the next V dispatches Ginga Shot. Target distance uses MoveSpeedValue, not a velocity. 40 s client cooldown in the incomplete-stage timeout path.",
  "Ginga Shot": "V follow-up at stage 3 in the captured client, despite older B-slot release notes. Captured 47 s cooldown argument; September announcement states 47.5 s. Launch power unresolved; do not invent a fixed shot distance.",
  "Butterfly Counter": "Base B; counter-triggered dash samples body-left direction after 0.45 s, then targets 45 studs over 0.5 s. 35 s client cooldown. Protection flag is not proof of server immunity.",
  "Tiki Taka": "Awakened B selects Tiki Taka if holding the ball or remaining charges are nonzero. Grounded wrapper; 45 s and 1 s client cooldown arguments describe different stages. Multi-player server response not reconstructed.",
  "Butterfly Intercept": "Awakened B when off-ball with no Tiki Taka charges, not V as in older release notes. Wrapper rejects freefall/ragdoll. 80 s client cooldown; interception outcome unverified.",
  "Butterfly Dance": "Awakened C branch; C wrapper mentions holding the ball 10 s to evolve. 150 s client cooldown argument; exact evolution and cutscene gates not reconstructed."
});
