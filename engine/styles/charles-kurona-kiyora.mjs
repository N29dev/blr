// Local practice parameters; server-authoritative effects are not implemented.
export const CKK=Object.freeze({
  "lens": {
    "duration": 20,
    "speed": 10,
    "cd": 60
  },
  "dribble": {
    "cd": 40,
    "scale": 35
  },
  "oneTwo": {
    "cd": 40
  },
  "bait": {
    "cd": 40,
    "distance": 45
  },
  "backspin": {
    "cd": 35
  },
  "twister": {
    "cd": 40
  }
});
export function ckkSelect(slug,{onBall=false,awk=false,follow=false}={}){
 if(slug==='charles')return {C:awk?'Rabona Cross':'Sky Arc Pass',V:awk?'The Final Boss':follow?'Contrarian Pass':'Contrarian Dribble',B:onBall?'Dartboard Lens':'Contrarian Defense'};
 if(slug==='kurona')return {C:awk?'Planet Hotline':'OneTwo',V:onBall?'Bait Dribble':'Shark Steal',B:null};
 if(slug==='kiyora')return {C:'Backspin Accelerating Shot',V:'Twister Pass',B:awk?'Borderline':null};
 return {};
}
export function ckkGate(name,c={}){
 if(c.busy)return 'Finish current action';
 if(['Sky Arc Pass','Contrarian Dribble','Contrarian Pass','Dartboard Lens','Rabona Cross','OneTwo','Bait Dribble','Backspin Accelerating Shot'].includes(name)&&!c.onBall)return 'Possession required';
 if(['Contrarian Defense','The Final Boss','Shark Steal','Planet Hotline','Borderline'].includes(name)&&c.onBall)return 'Off-ball required';
 if(['Sky Arc Pass','Contrarian Dribble','Contrarian Pass','OneTwo','Bait Dribble','Planet Hotline','Backspin Accelerating Shot','Twister Pass','Borderline'].includes(name)&&c.air)return 'Grounded required';
 if(['Sky Arc Pass','OneTwo','Twister Pass'].includes(name)&&c.onBall&&!c.teammate)return 'Select a teammate';
 if(name==='Twister Pass'&&c.onBall&&!(c.receiverDistance<150))return 'Select teammate within 150 studs';
 return '';
}
export function ckkMovement(spec,boost){if(!boost)return spec;return {...spec,total:spec.total/1.5,stages:spec.stages.map(s=>({...s,at:s.at/1.5,d:s.d/1.5}))};}
export const CKK_NOTES=Object.freeze({
  "Sky Arc Pass": "Grounded possession; 30 s cooldown. Initial sideways body-relative launch, then guidance after 0.2 s, 1.25 s guidance timer. Receiver acquisition radius is not established.",
  "Contrarian Dribble": "35-stud configured target scale; 40 s final cooldown. Three body-relative targets at 0.247, 0.722 and 1.388 s; Dartboard Lens divides timings by 1.5. Accepted follow-up window lasts 2 s; server response not modeled.",
  "Contrarian Pass": "Grounded possession follow-up after accepted Contrarian Dribble; separate guided-pass response. Not an independently available V.",
  "Dartboard Lens": "On-ball B; 60 s configured cooldown, +10 studs/s and 20 s client timer. Enemy cooldown display and server effects not reproduced.",
  "Contrarian Defense": "Off-ball B; 35-stud forward target over 0.6 s, 60 s cooldown. Interception and knockback are server-dependent.",
  "Rabona Cross": "Awakened C; 80 s cooldown, 180 configured power, response frame rotated 35 degrees. Target must be within 100 studs of enemy penalty-area reference; cutscene not reconstructed.",
  "The Final Boss": "Awakened V; 80 s cooldown and 50-stud configured player activation range. Server interception not reproduced.",
  "OneTwo": "Normal C client cooldown 40 s; 2 s is the Planet Hotline-tag branch, not normal cooldown. Outgoing guidance starts immediately, ends on receiver possession or 3 s timer; 7-stud comparison does not end it. Return sequence not reconstructed.",
  "Bait Dribble": "On-ball V; 40 s cooldown, 14-stud player selection range, 45-stud target distance. Two body-heading-relative targets at 0.1 and 0.5 s, each with 0.3 s dash; heading sampled separately.",
  "Shark Steal": "Off-ball V; 45 s client cooldown. Server acquisition not reconstructed.",
  "Planet Hotline": "Awakening replaces C, retaining possession-selected V and empty B. Grounded off-ball with teammate holding ball in configured 60-stud range; 70 s configured cooldown. Cutscene response not reconstructed.",
  "Backspin Accelerating Shot": "Grounded on-ball C, 35 s cooldown. Separate response branches: 145-power vertical correction, 180-power camera shot and guided pass. Vertical correction begins after 0.4 s; not lateral curvature.",
  "Twister Pass": "Grounded V, 40 s cooldown; configured player range 150 studs and travel target 45 studs. On-ball guided pass and off-ball response are distinct.",
  "Borderline": "Awakened B; grounded off-ball loose ball within configured 70 studs, selected teammate within 270 studs; 70 s cooldown. Server ball acquisition and cutscene not reconstructed."
});
