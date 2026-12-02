// Shared local practice selection; no server authority or real-game automation.
export const HK_TIMING=Object.freeze({
  "link": {
    "lock": 3,
    "expires": 5,
    "cooldown": 40
  },
  "buffs": {
    "Crow Theft": {
      "speedBoost": 20,
      "duration": 3,
      "cooldown": 30
    },
    "Ninjistic Presence": {
      "speedBoost": 20,
      "duration": 5,
      "cooldown": 45
    }
  },
  "ranges": {
    "Link Pass": 95,
    "Below Zero Pass": 120,
    "Arm Lock": 15,
    "Sneaky Steps": 20,
    "Shuriken Volley": 20,
    "Crow Clearance": 45,
    "Blackout Cut": 25,
    "Not Happening": 60
  }
});
export function hioriSelect({onBall=false,awk=false,link=false}={}){return {C:awk?'Permafrost Defense':link?'Link Pass':'Cold Logic Turn',V:onBall?'Below Zero Pass':'Absolute Zero Defense',B:awk?'Hard Freeze Counter-Attack':null};}
export function karasuSelect({onBall=false,air=false,awk=false,crowEligible=false,blackoutEligible=false}={}){return {C:awk&&crowEligible?'Crow Clearance':onBall?'Raven Dribble':'Arm Lock',V:awk&&blackoutEligible?'Blackout Cut':onBall?'Raven Pass':air?'Crow Deflect':'Crow Theft',B:'Black Wing Curve'};}
export function otoyaSelect({onBall=false,awk=false,sneakyEligible=false,notHappeningEligible=false,chemEligible=false,centerEligible=false,retainedB=null}={}){return {C:awk&&notHappeningEligible?'Not Happening':sneakyEligible?'Sneaky Steps':'Ninjistic Presence',V:onBall?'Nin.':'Shuriken Volley',B:awk?(chemEligible?'Karasu x Otoya':centerEligible?'Center of the World':retainedB):null};}
export function hkoGate(name,c={}){
 if(c.busy)return 'Finish current action';
 if(['Cold Logic Turn','Link Pass','Below Zero Pass','Raven Dribble','Raven Pass','Black Wing Curve','Nin.'].includes(name)&&!c.onBall)return 'Possession required';
 if(['Absolute Zero Defense','Arm Lock','Crow Theft','Crow Deflect','Sneaky Steps','Ninjistic Presence','Shuriken Volley','Hard Freeze Counter-Attack','Permafrost Defense'].includes(name)&&c.onBall)return 'Off-ball required';
 if(['Cold Logic Turn','Link Pass','Below Zero Pass','Black Wing Curve','Crow Theft','Permafrost Defense'].includes(name)&&c.air)return 'Grounded required';
 if(name==='Crow Deflect'&&!c.air)return 'Airborne required';
 if(name==='Link Pass'&&!c.link)return 'Cold Logic Turn follow-up required';
 if(['Link Pass','Below Zero Pass'].includes(name)&&!(c.receiverDistance<=HK_TIMING.ranges[name]))return 'Select a teammate within '+HK_TIMING.ranges[name]+' studs';
 if(name==='Arm Lock'&&!(c.enemyDistance<=15))return 'Eligible enemy within 15 studs required';
 if(name==='Sneaky Steps'&&!c.sneakyEligible)return 'Eligible enemy required';
 if(name==='Shuriken Volley'&&!(c.holderDistance<=20))return 'Teammate holding ball within 20 studs required';
 return '';
}
export function hkoLinkStatus({now,started=null,consumed=false}){
 if(started===null||consumed)return {active:false,ready:false,expired:false};
 const elapsed=now-started;return {active:elapsed<HK_TIMING.link.expires,ready:elapsed>=HK_TIMING.link.lock&&elapsed<HK_TIMING.link.expires,expired:elapsed>=HK_TIMING.link.expires};
}
export const HKO_NOTES=Object.freeze({
  "Cold Logic Turn": "C movement sequence; Link Pass arms on activation, with a 3 s recast lock. An unused follow-up expires around 5 s, then the configured cooldown applies. The initial 35-stud path assumes fixed facing.",
  "Link Pass": "Grounded, on-ball C follow-up. Teammate selection range 95 studs; guidance is receiver-dependent. The 0.15 s callback is not a guaranteed server release delay.",
  "Below Zero Pass": "Grounded, on-ball V; teammate selection range 120 studs. The 0.5 s callback is not a guaranteed release delay.",
  "Absolute Zero Defense": "Off-ball V. The 125-stud parameter concerns teammate selection, and 100 is an upward velocity parameter, not a jump height in studs. Server interception is unresolved.",
  "Permafrost Defense": "Awakening C replaces the base C even when not eligible; grounded loose-ball and additional area gates apply.",
  "Hard Freeze Counter-Attack": "Awakening B; loose aerial ball within 40 studs and eligible teammate. Server response not reconstructed.",
  "Arm Lock": "Off-ball C; a valid enemy within 15 studs is required before cooldown. 59-stud target over 0.4 s after the 0.5 s phase; not actual measured movement or steal radius.",
  "Raven Dribble": "On-ball C; directional movement and 0.9 s state cleanup. Exact numerical displacement is unresolved.",
  "Raven Pass": "On-ball V; receiver-assisted guidance, not a straight shot.",
  "Crow Theft": "Grounded off-ball V. +20 studs/s for up to 3 s; 30 s initial cooldown on activation, replaced by configured cooldown on accepted server response. The practice timer models only the no-response branch.",
  "Crow Deflect": "Airborne off-ball V; no unconditional replacement by Crow Theft.",
  "Black Wing Curve": "B is retained during awakening; grounded on-ball activation. Current configured power 136; the source-derived curve model adds 0.2 upward, distinct from the nominal balancing tilt.",
  "Crow Clearance": "Awakened C only if the separate crow-ball eligibility succeeds; otherwise normal C remains. 45-stud ball range is not a hitbox.",
  "Blackout Cut": "Awakened V only if separate target eligibility succeeds; otherwise normal V remains. Configured enemy range 25 studs.",
  "Sneaky Steps": "C display depends on eligible enemy targeting within 20 studs, not possession. Actual activation is off-ball. First diagonal distance is unresolved; second target is 40 studs.",
  "Ninjistic Presence": "Off-ball C when enemy targeting fails. +20 studs/s, maximum 5 s, 45 s cooldown. Possession change or cleanup can end the state early; invisibility and unusual stun interactions are not reproduced.",
  "Nin.": "On-ball V, configured shot power 155 with minimum upward component 0.1.",
  "Shuriken Volley": "Off-ball V; teammate holding ball within 20 studs and not dribbling (or eligible training dummy). Current power 133.3; server acquisition is not reproduced.",
  "Not Happening": "Awakening C conditional enemy-target replacement, not an unconditional move. Configured range 60 studs.",
  "Center of the World": "Awakened B only when eligible; Karasu chemistry takes precedence. Previously used B can remain visible during its retention/cooldown window.",
  "Karasu x Otoya": "Awakened B chemistry has priority when eligible; no local server eligibility or cinematic reconstruction."
});
