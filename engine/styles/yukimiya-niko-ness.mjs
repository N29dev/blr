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
  "streetDribbling": {"startup":7,"maxVelocity":80,"arrivalRadius":5.5,"timeout":10,"fallback":15,"cooldown":40},
  "goalInTime": {"minDistance":150,"cooldown":80},
  "gyro": {
    "power": 150,
    "cooldown": 50
  }
});
export function yukimiyaSelect({awk=false}={}){return {C:awk?'Street Dribbling':'LaBoba',V:awk?'Goal In Time':'Street Sweep',B:'Gyro Shot'};}
export function nikoSelect({awk=false,air=false,watch=false}={}){return {C:awk||watch?'Extermination':'Watchtower',V:awk?'Cutting Edge':air?'Trap Tower':'Body Core',B:awk?'Intercepting Trap':'Tactical One-Two'};}
export function nessSelect({awk=false,onBall=false,flex=false}={}){return {C:onBall?'Illusion Cross':'Mirror Shield',V:flex?'Flexible Spell':onBall?'Magician Mirage':'Weapon Disabler',B:awk?'A New Spell':'Spell Change'};}
export function ynnGate(name,c={}){
 if(c.busy)return 'Finish current action';
 if(['LaBoba','Street Sweep','Gyro Shot','Street Dribbling','Goal In Time','Illusion Cross','Flexible Spell','Magician Mirage','Spell Change','Cutting Edge'].includes(name)&&!c.onBall)return 'Possession required';
 if(['Watchtower','Extermination','Body Core','Trap Tower','Intercepting Trap','Mirror Shield','Weapon Disabler'].includes(name)&&c.onBall)return 'Off-ball required';
 if(['LaBoba','Street Sweep','Gyro Shot','Street Dribbling','Goal In Time','Illusion Cross','Flexible Spell','Magician Mirage','Spell Change','Body Core','Weapon Disabler'].includes(name)&&c.air)return 'Grounded required';
 if(name==='Goal In Time'&&!(c.goalDistance>=YNN.goalInTime.minDistance))return 'At least 150 studs from enemy penalty-area center required (planar practice check)';
 if(name==='Trap Tower'&&!c.air)return 'Airborne required';
 if(name==='Watchtower'&&(c.flow||!c.adapted))return 'Full adaptation and no active flow required (accepted scenario)';
 if(['Illusion Cross','Flexible Spell'].includes(name)&&!(c.receiverDistance<YNN.spell.range))return 'Select teammate within 150 studs';
 return '';
}
export function ynnTimer(start,now,config){return start===null?{active:false,ready:false,expired:false}:{active:now-start<config.duration,ready:now-start>=config.lock&&now-start<config.duration,expired:now-start>=config.duration};}
export const YNN_NOTES=Object.freeze({
  "LaBoba": "Grounded on-ball C, 30 s cooldown. Captured body heading; 25-stud backward target at 0.1 s over 0.3 s, then 70-stud forward target at 0.55 s over 0.45 s. Targets are not measured displacement.",
  "Street Sweep": "Grounded on-ball V, 30 s cooldown. Two quadratic Bézier target sequences, 10 × 0.08 s each; endpoints 40 and 80 studs forward from initial body frame. Control points use ±70 lateral and 20 forward relative to each segment start. Target interpolation is 1.6 s plus 0.1 s cleanup; first half Linear, second Sine. Actual constraint motion differs.",
  "Gyro Shot": "Grounded possession, 50 s cooldown, 150 power; camera direction +0.2 up + response vector/4. Curve correction starts after 0.1 s, coefficient −43 rises at 50/s to −30; gain 8. Response vector is a preview scenario.",
  "Street Dribbling": "Awakened C requires grounded possession. 7 s pre-request wait, then 40 s cooldown; response waypoints use AlignPosition capped at 80 studs/s and advance within 5.5 studs horizontally. A/D steering, 10 s active cleanup and 15 s fallback. Exact waypoint generation is server-supplied.",
  "Goal In Time": "Awakened V requires grounded possession and at least 150 studs in 3D from the opposing penalty-area center, not the goal line. 80 s cooldown at response or 12 s fallback. Launch uses captured camera +0.2 up minus half the response vector, times 220. Immediate cleanup may cancel later curve correction; response timing and cutscene not simulated.",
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
