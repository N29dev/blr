// v480 independent local practice metadata; no server outcomes inferred.
export const REAPER=Object.freeze({pass:{range:380,lock:1,tracking:2,followup:2,cooldown:42},death:{power:170,tilt:.1,cooldown:42},turn:{range:35,cooldown:45,lock:1},slam:{range:17,angle:45,distance:40,start:.4,duration:.5,cooldown:40},grave:{speed:6,duration:7,cooldown:45},step:{cooldown:75,fallback:25},execution:{power:220,tilt:.2,cooldown:75,fallback:12}});
export function reaperSelect({awk=false,onBall=false,death=false}={}){return {C:awk?'Reaper Step':death?"Death's Call":'Scythe Pass',V:awk?'Execution Shot':onBall?'Reaper Turn':'Scythe Slam',B:'Graveyard'};}
export function reaperGate(name,c={}){
 if(c.busy)return 'Finish current action';
 if(['Scythe Pass',"Death's Call"].includes(name)&&c.air)return 'Grounded required';
 if(['Scythe Pass','Reaper Turn','Reaper Step','Execution Shot'].includes(name)&&!c.onBall)return 'Possession required';
 if(name==='Scythe Pass'&&!(c.teammateDistance<=380))return 'Select teammate within 380 studs';
 if(name==="Death's Call"&&!c.teammateHolder)return 'Teammate possession required for accepted response';
 if(name==='Reaper Turn'&&!(c.turnTarget))return 'Eligible opponent in front within 35 studs';
 if(name==='Scythe Slam'&&c.onBall)return 'Off-ball required';
 if(['Execution Shot','Reaper Step'].includes(name)&&c.freefall)return 'Cannot activate in freefall';
 if(name==='Execution Shot'&&!c.enemyHalf)return 'Enemy half required';
 return '';
}
export function reaperTurnTarget(dx,dz,yaw){const d=Math.hypot(dx,dz),h=yaw*Math.PI/180;return d>0&&d<35&&(dx*Math.sin(h)+dz*Math.cos(h))/d>1e-10;}
export function scytheTarget(dx,dz,yaw){const d=Math.hypot(dx,dz),h=yaw*Math.PI/180;return d>0&&d<=17&&(dx*Math.sin(h)+dz*Math.cos(h))/d>=Math.SQRT1_2-1e-10;}
export const REAPER_NOTES=Object.freeze({
 'Scythe Pass':'Grounded possession and target teammate ≤380 studs. Initial power min(1.5 × distance,150); direction uses one-second horizontal teammate velocity prediction, body right and +0.25 up. Tracking power min(2.75 × teammate distance from passer,150), direction and velocity lerp gain 6.5/s; lift changes 0.35 to 0.15 after 0.55 s. Tracking stops at 2 s, possession, world Y<5 or within 7 studs of receiver. C locks 1 s; cleanup arms Death’s Call for 2 s, then 42 s cooldown.',
 "Death's Call":'Grounded C follow-up. Searches eligible same-team ball holder not dribbling or protected GK. Accepted release (camera LookVector + world-up ×0.1) ×170; cooldown 42 s. Server ball transfer not guaranteed.',
 'Reaper Turn':'On-ball; nearest eligible opponent strictly under 35 studs and in front (half-angle strictly <90°). 45 s cooldown, ability-state 0.6 s and global ability lock 1 s. Server displacement not known.',
 'Scythe Slam':'Off-ball dash, no initial enemy gate; samples horizontal body forward at 0.4 s, targets 40 studs over 0.5 s. During search, candidate within 17 studs and ±45° excluding IFrames, dribbling and protected GK. Search lasts up to 0.75 s after startup; 40 s cooldown. Server contact not reproduced.',
 'Graveyard':'Both kits, +6 studs/s for 7 s, 45 s cooldown; local style labels on other players while match is playing. No proven cooldown-reading behavior in this function.',
 'Reaper Step':'Awakened C, possession and not Freefall; enemy selection search parameter 900 studs, not dash distance. 75 s cooldown and 25 s fallback cleanup. Server movement not reproduced.',
 'Execution Shot':'Awakened V, possession, not Freefall, strictly on enemy half. Captured camera +0.2 up + half response vector, times 220. Curve correction starts at 0.1 s, coefficient −43 increasing 50/s to −25, gain 8/s. 75 s cooldown; 12 s fallback, not cinematic length.'
});
