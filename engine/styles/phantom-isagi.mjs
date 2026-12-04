// v480 local practice reference; server effects are intentionally excluded.
export const PHANTOM=Object.freeze({direct:{power:170,tilt:.15,cooldown:35},dribble:{distance:60,duration:.4,range:30,cooldown:50,cleanup:.5,fallback:1.5},step:{distance:70,duration:.8,range:30,cooldown:45,boost:10,fallback:2},illusion:{cooldown:40,cosmeticDuration:2},give:{power:220,tilt:.15,range:25,cooldown:80,fallback:18},loser:{range:25,cooldown:50,fallback:18}});
export function phantomSelect({awk=false,onBall=false}={}){return {C:awk?'Give Me The Ball.':'Phantom Direct Shot',V:onBall?'Phantom Dribble':'Phantom Step',B:awk?'Loser.':'Phantom Illusion'};}
export function phantomDribbleTarget(dx,dz,yaw,dy=0){const d=Math.hypot(dx,dz,dy),h=yaw*Math.PI/180;return d>0&&d<=30&&(dx*Math.sin(h)+dz*Math.cos(h))/d>1e-10;}
export function phantomGate(name,c={}){
 if(c.busy)return 'Finish current action';
 if(c.air)return 'Grounded required';
 if(['Phantom Direct Shot','Phantom Dribble'].includes(name)&&!c.onBall)return 'Possession required';
 if(['Phantom Step','Give Me The Ball.','Loser.'].includes(name)&&c.onBall)return 'Off-ball required';
 if(name==='Phantom Dribble'&&!c.dribbleTarget)return 'Eligible non-holder opponent in front within 30 studs required';
 if(name==='Phantom Step'&&c.hasShot)return 'HasShot flag blocks activation';
 if(['Give Me The Ball.','Loser.'].includes(name)&&!(c.visibleHolderDistance<=25))return 'Visible eligible opponent holder within 25 studs required';
 if(name==='Give Me The Ball.'&&c.stepPlaying)return 'Phantom Step animation must finish';
 return '';
}
export const PHANTOM_NOTES=Object.freeze({
 'Phantom Direct Shot':'Grounded possession, 35 s cooldown, shared shot helper with power 170 and minimum vertical component 0.15; 1 s cleanup fallback.',
 'Phantom Dribble':'Grounded possession; first eligible opposing non-holder within 30 studs and strictly in front (protected goalkeeper excluded). Shared helper name says nearest but returns first eligible player. Accepted response samples horizontal body direction and targets 60 studs over 0.4 s; cleanup after 0.5 s, fallback 1.5 s. 50 s cooldown.',
 'Phantom Step':'Grounded off-ball V, blocked when HasShot is true. Before accepted response: +10 walk speed and jump power zero. Response targets 70 studs over 0.8 s in horizontal body direction; then searches an eligible opposing non-holder within 30 studs in front, not a prerequisite for opening. 45 s cooldown, 2 s fallback. Local movement preview excludes server timing and contact.',
 'Phantom Illusion':'Grounded B with or without possession, 40 s cooldown. Separate VFX hides ring and cosmetics for 2 s; this does not establish full invisibility, iframe duration or server outcome.',
 'Give Me The Ball.':'Awakened C, grounded off-ball, visible eligible opposing ball holder within 25 studs, blocked while Phantom Step animation plays. Captured camera direction in shared cutscene helper, configured power 220, tilt 0.15, 80 s cooldown, 18 s fallback.',
 'Loser.':'Awakened B, grounded off-ball, visible eligible opposing ball holder within 25 studs, 50 s cooldown, 18 s fallback. No client launch in this helper.'
});
