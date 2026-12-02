// Independent local practice model. Selection and activation are separate.
// Observations are not guarantees of server acceptance.
export const FAST_REACTIONS=Object.freeze({cooldown:45,speedBoost:12,duration:7});
export function gagamaruSelect({goalie=false,diving=false,penalty=false,awk=false}={}){
 return {C:goalie&&diving?'Instincts Reaction':'Scorpion Kick',V:goalie&&penalty?'Fast Reactions':'Diving Header',B:awk?'Super Reflexes':null};
}
export function reoSelect({attack=false,onBall=false,air=false,awk=false,mastery=0,disabled=[],trivela=false,lob=false,metaUsed=false}={}){
 const m=n=>mastery>=n&&!disabled.includes(n);
 const C=awk?'Master Copy':'99% Copy';
 let V=attack?(onBall?(m(3)&&trivela?'Trivela Shot':'Cross Elastico Nutmeg'):'Camouflage'):(onBall?(m(3)&&lob?'Lob Pass':'Close Quarter Dribble'):'Chameleon Stealthy Steps');
 let B=m(1)?(attack?'Oppressive Pass':'Physical Pressure'):null;
 if(m(2)&&(!m(1)||(!attack&&air)))B='Chameleon Defense';
 if(awk){V=attack?'Chameleon Volley':metaUsed?(lob?'Lob Pass':'Close Quarter Dribble'):'Meta Defense';B=attack?(onBall?'Neo Gyro Shot':'Neo Dragon Drive'):(onBall?'Neo Tap Lift':'Neo Serpent Redirect');}
 return {C,V,B};
}
export function reoAttack(distance){return distance>180;}
export function outsideEnemyZone({x,y=0,z,enemyX,enemyY=0,enemyZ,goalDistance}){
 return Math.hypot(x-enemyX,y-enemyY,z-enemyZ)>goalDistance/2;
}
export function localGate(name,c){
 if(name==='Fast Reactions'&&(!c.goalie||!c.penalty))return 'Requires goalkeeper inside own penalty area';
 if(name==='Chameleon Defense'){
  if(c.onBall)return 'Requires off-ball state';
  if(!c.air)return 'Requires airborne state';
  if(c.outsideEnemy===false)return 'Inside enemy defensive zone (practice geometry)';
 }
 return '';
}
export const STYLE_NOTES=Object.freeze({
 'Instincts Reaction':'C replaces Scorpion Kick only during a goalkeeper dive. The 25-stud movement target is not a save radius.',
 'Scorpion Kick':'C outside the goalkeeper-dive state; role-dependent movement. Observed 45-stud hitbox part width is not the same as effective save reach.',
 'Fast Reactions':'Normal goalkeeper V: +12 studs/s for up to 7 s, ends on leaving the penalty area, 45 s ability cooldown. No confirmed reduction to standard dive cooldown. Awakening changes the branch to Handstand; do not apply the normal buff there.',
 'Diving Header':'V outside the goalkeeper-in-penalty context; nominal cooldown 50 s.',
 'Super Reflexes':'Awakening B; goalkeeper in own penalty area, grounded/off-ball, loose aerial ball and eligible teammate. Server acceptance and secret variant not reproduced.',
 'Chameleon Defense':'Mastery II B: with Mastery I enabled, only the defensive kit and airborne branch replaces Physical Pressure; with I disabled, the selection can appear in either kit even on ground. Activation still requires airborne/off-ball and a separate radial field restriction. The restriction is not the midfield line; the practice model excludes the enemy goal-centred zone, based on observed play. Exact goal naming and vertical origin are not independently verified.',
 'Oppressive Pass':'Mastery I B in the attacking kit; kit distance is measured from the own penalty-area center, not the midfield line.',
 'Physical Pressure':'Mastery I B in the defensive kit; airborne Mastery II may replace it.',
 '99% Copy':'Copy selection; copied moves require separate target and response handling, not modeled.',
 'Master Copy':'Awakened copy selection; copied moves require separate target and response handling, not modeled.'
});
