// Shared local practice logic. No server authority.
export const YNN=Object.freeze({
  "watch": {
    "lock": 1,
    "duration": 8,
    "cooldown": 40,
    "speedBoost": 7
  },
  "flex": {
    "lock": 2,
    "duration": 5.9,
    "cooldown": 40
  },
  "spell": {
    "cooldown": 3,
    "range": 150
  },
  "laboba": {
    "back": 25,
    "forward": 70,
    "cooldown": 30
  },
  "mirage": {
    "distance": 60
  },
  "streetSweep": {"distance":40,"duration":1.6,"cleanup":1.7,"cooldown":30},
  "streetDribbling": {"maxVelocity":80,"arrivalRadius":5.5,"timeout":10,"fallback":2,"cooldown":40},
  "goalInTime": {"minDistance":150,"cooldown":40,"power":164.5,"duration":10.5666666667},
  "dragScissors":{"cooldown":35,"awakeningCooldown":1.55,"distance":50,"startup":1.083,"tween":0.42},
  "lethalTouch":{"cooldown":45,"minStaminaExclusive":10},
  "peacefulShot":{"cooldown":35,"power":215,"duration":4.1666666667},
  "swordScrew":{"power":150,"window":2.5,"recast":0.3},
  "gyro": {
    "power": 148,
    "cooldown": 50
  }
});
export function yukimiyaSelect({awk=false,onBall=false,drag=false,lethal=false,sword=false,peaceful=false,goalUsed=false}={}){return {C:awk&&onBall?(peaceful?'Peaceful Shot':'Drag Scissors'):drag?'Drag Scissors':'LaBoba',V:awk&&onBall?'Street Dribbling':lethal?'Lethal Touch':'Street Sweep',B:awk&&onBall&&!goalUsed?'Goal In Time':sword?'Sword Screw':'Gyro Shot'};}
export function nikoSelect({awk=false,air=false,watch=false}={}){return {C:awk||watch?'Extermination':'Watchtower',V:awk?'Cutting Edge':air?'Trap Tower':'Body Core',B:awk?'Intercepting Trap':'Tactical One-Two'};}
export function nessSelect({awk=false,onBall=false,flex=false}={}){return {C:onBall?'Illusion Cross':'Mirror Shield',V:flex?'Flexible Spell':onBall?'Magician Mirage':'Weapon Disabler',B:awk?'A New Spell':'Spell Change'};}
export function ynnGate(name,c={}){
 if(c.busy)return 'Finish current action';
 if(['LaBoba','Street Sweep','Gyro Shot','Street Dribbling','Goal In Time','Drag Scissors','Lethal Touch','Peaceful Shot','Illusion Cross','Flexible Spell','Magician Mirage','Spell Change','Cutting Edge'].includes(name)&&!c.onBall)return 'Possession required';
 if(['Watchtower','Extermination','Body Core','Trap Tower','Intercepting Trap','Mirror Shield','Weapon Disabler'].includes(name)&&c.onBall)return 'Off-ball required';
 if(['LaBoba','Street Sweep','Gyro Shot','Street Dribbling','Goal In Time','Drag Scissors','Lethal Touch','Peaceful Shot','Illusion Cross','Flexible Spell','Magician Mirage','Spell Change','Body Core','Weapon Disabler'].includes(name)&&c.air)return 'Grounded required';
 if(name==='Goal In Time'&&!(c.goalDistance>=YNN.goalInTime.minDistance))return 'At least 150 studs from enemy penalty-area center required (planar practice check)';
 if(name==='Lethal Touch'&&!(c.stamina>10))return 'Stamina must exceed 10';
 if(name==='Sword Screw'&&(!c.sword||c.ballHeld||!(c.ballVerticalVelocity<=0)))return 'Tracked free ball must be descending or level';
 if(name==='Trap Tower'&&!c.air)return 'Airborne required';
 if(name==='Watchtower'&&(c.flow||!c.adapted))return 'Full adaptation and no active flow required (accepted scenario)';
 if(['Illusion Cross','Flexible Spell'].includes(name)&&!(c.receiverDistance<YNN.spell.range))return 'Select teammate within 150 studs';
 return '';
}
export function ynnTimer(start,now,config){return start===null?{active:false,ready:false,expired:false}:{active:now-start<config.duration,ready:now-start>=config.lock&&now-start<config.duration,expired:now-start>=config.duration};}
export const YNN_NOTES=Object.freeze({
  "LaBoba": "Grounded on-ball C. Initial 1.1 s lock; 25-stud backward target, then 70-stud forward target. Drag Scissors opens for 3 s after movement; unused follow-up applies 30 s cooldown.",
  "Drag Scissors": "Grounded on-ball C; follows La Boba or starts awakened C. At 1.083 s, 50-stud target in captured diagonal direction over 0.42 s. Cooldown 35 s base / 1.55 s awakened. Actual displacement is not measured.",
  "Street Sweep": "Grounded on-ball V; two 40-stud curved target sequences. Initial 1.8 s lock and 3 s Lethal Touch window after movement; 30 s cooldown if unused.",
  "Lethal Touch": "Grounded on-ball V after Street Sweep; requires stamina strictly above 10. Cooldown 45 s. Movement response is server-dependent.",
  "Gyro Shot": "Grounded on-ball B, 148 power. Camera direction +0.2 vertical + response vector/3; new correction from 0.08 s through 0.55 s, downward acceleration after 0.25 s. Sword Screw window 2.5 s; 0.3 s recast lock. 50 s cooldown when follow-up clears.",
  "Sword Screw": "B after Gyro Shot; tracked free ball must not be rising. Power 150; initial 75 horizontal / −160 vertical velocity, then 150 horizontal / +30 vertical and a lateral correction. Shares Gyro Shot cooldown.",
  "Peaceful Shot": "Awakened C after Drag Scissors sets readiness; grounded possession. Power 215, cooldown 35 s. Custom guided flight, not the previous projectile model.",
  "Street Dribbling": "Awakened V, grounded possession. Accepted response applies 40 s cooldown. Server waypoints, 80 studs/s cap, 5.5-stud horizontal arrival radius, 2 s acceptance timeout and 10 s cleanup. A/D or mobile/controller steering.",
  "Goal In Time": "Awakened B, grounded possession; at least 150 studs in 3D from opposing penalty-area center. Power 164.5, cooldown 40 s. New guided flight, aim marker and disruption checks. Once used, B falls back to normal selection.",
  "Watchtower": "Off-ball, no active flow. Full adaptation is checked by response. Accepted local scenario: +7 studs/s for up to 8 s, Extermination armed with 1 s recast lock; unused follow-up clears and applies 40 s cooldown. Vision effects not reproduced.",
  "Extermination": "Base C follows Watchtower, off-ball grounded; 60-stud target and 40 s cooldown. Awakening C is a different cutscene implementation (80 s cooldown, 130 shot power).",
  "Body Core": "Grounded off-ball V; configured 15-stud player check, 20-stud movement target and 40 s client cooldown; server interception not reconstructed.",
  "Trap Tower": "Airborne off-ball V; client invokes 40 s cooldown although configuration says 60. Initial movement uses normalized forward +0.1 up, multiplied by 100, then +25 vertical. Velocity tween and 0.5 s controller destruction; actual contact unverified.",
  "Tactical One-Two": "Base B; charge-based sequence, first activation sets three charges, +5 speed and 1 s recast. Conditional 10 s reset and 45 s cooldown; outgoing guided pass only is modeled in previews.",
  "Cutting Edge": "Awakened V, possession; configured 70 s cooldown, zero argument in a separate callback is not an unrestricted cooldown.",
  "Intercepting Trap": "Awakened B, off-ball loose ball; configured 35 s cooldown. Server contact not modeled.",
  "Illusion Cross": "Grounded on-ball C; teammate range strictly below 150 studs (training dummy exception). Cross tilt 0.65; Daisy Cutter tilt 0.2 and guidance multiplier floor 150. 30 s cooldown.",
  "Mirror Shield": "Off-ball C; guided pass response separate from interception. Configured 40 s cooldown and 200-stud teammate selection parameter; other referenced DragonicVolley parameters are not Mirror Shield shot specifications.",
  "Magician Mirage": "Grounded on-ball V. Configured distance 60; right 30 at 0.1 s, forward 30 at 0.75 s, forward 60 at 1.5 s. 2 s recast lock; unused Flexible Spell expires around 5.9 s and applies 40 s cooldown.",
  "Flexible Spell": "V follow-up takes selection priority even after losing possession; actual activation requires grounded possession and eligible teammate within 150 studs. 30 s cooldown; uses Cross guidance, not Daisy Cutter mode.",
  "Weapon Disabler": "Grounded off-ball V; 12.1-stud configured player check, 17-stud dash target, 40 s cooldown. Target checks occur during movement, not a guaranteed steal.",
  "Spell Change": "Grounded on-ball B toggles Cross / Daisy Cutter mode. Client cooldown 3 s; unrelated 30 s configuration belongs to Illusion Cross.",
  "A New Spell": "Awakened B replaces Spell Change only; configured 70 s cooldown, 60-stud ball range, 250-stud pass range and configured BallAirHeight 23. Accepted server interception and cutscene not reconstructed."
});
