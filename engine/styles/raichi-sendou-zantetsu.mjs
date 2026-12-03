// Client-reviewed local practice selectors, v480. No server hit outcomes.
export function rszSelect(slug,{onBall=false,awk=false,air=false,decoy=false,motor=false,curve=false,train=false,charges=0}={}){
 if(slug==='raichi')return {C:awk?'Matchup Victory':onBall?'Victory Pass':'Stoppage',V:'Disruption',B:null};
 if(slug==='sendou')return {C:'Ace Shot',V:awk&&!onBall?'Star Clear':onBall||decoy?'Decoy Striker':'Line Clearance',B:awk?'Star Strike':null};
 if(slug==='zantetsu')return {C:onBall?motor?'Maglev: Motor Car':'Jet Counter':'Explosive Acceleration',V:motor||curve?'Left-Footed Curve':'Territory Shot',B:awk&&((onBall&&!air)||train)?charges>=2?'Best I Can Do Right Now Shot':'Local Express Bullet Train':null};
 return {};
}
export function rszGate(name,{onBall=false,air=false,receiverDistance=Infinity}={}){
 if(!name)return 'Empty slot';
 if(air)return 'Grounded required';
 if(['Stoppage','Disruption','Line Clearance','Explosive Acceleration','Star Clear'].includes(name)&&onBall)return 'Off-ball required';
 if(['Victory Pass','Matchup Victory','Ace Shot','Maglev: Motor Car','Jet Counter','Left-Footed Curve','Territory Shot','Local Express Bullet Train','Best I Can Do Right Now Shot'].includes(name)&&!onBall)return 'Possession required';
 const range={'Victory Pass':100,'Matchup Victory':190,'Maglev: Motor Car':190}[name];
 if(range!==undefined&&!(receiverDistance<range))return 'Select teammate strictly within '+range+' studs';
 return '';
}
export const RSZ_NOTES=Object.freeze({
  "Victory Pass": "Grounded on-ball C. Configured 35 s cooldown and strict teammate distance <100 studs. Accepted guided pass component; 32-stud travel parameter is not pass distance.",
  "Stoppage": "Grounded off-ball C; 40 s cooldown, 20-stud configured activation parameter and +10 speed boost. Local cleanup after 3 s; actual tackle/contact outcome remains server-dependent.",
  "Disruption": "Grounded off-ball V. v480 configured cooldown is 55 s, not 40 s. Ball-distance check is strictly below 20 studs in response; this is not a confirmed steal hitbox.",
  "Matchup Victory": "Awakened C takes precedence even off-ball, but activation requires possession and grounded state. Strict receiver distance <190 studs; 40 s configured cooldown. Guided pass component only.",
  "Ace Shot": "Grounded on-ball C, 40 s. Power 180; when camera direction Y >0.2, power becomes 153. Actual additive vertical component +0.1. Preview is accepted release, not a guaranteed server shot.",
  "Decoy Striker": "V with possession or existing Tiki Taka charges; awakened off-ball Star Clear overrides the follow-up. Initial successful charge state 2, subsequent 1 ends it; 1 s recast, 45 s configured terminal cooldown, +5 speed while armed. Seven-second conditional cleanup; target distance may not exceed 230 studs. Server-dependent follow-up remains unmodeled.",
  "Line Clearance": "Grounded off-ball V, 40 s. Initial velocity target 145 studs/s along movement direction or body-forward fallback. Competing 0.5 s decay tweens make exact displacement uncertain; no confirmed interception hitbox.",
  "Star Clear": "Awakened off-ball grounded V. Requires loose ball in own goalkeeper box and player near own box; exact server result not simulated.",
  "Star Strike": "Awakened B, grounded; possession or eligible loose ball within configured range. Ball acquisition and cutscene response are not reproduced.",
  "Jet Counter": "Grounded on-ball C, 65-stud body-forward target sampled at 0.7 s; 0.8 s tween. Left-Footed Curve flag armed, 0.5 s initial lock and 40 s configured cleanup cooldown. Target distance is not guaranteed displacement.",
  "Explosive Acceleration": "Grounded off-ball C, 60-stud forward target over 0.9 s. At 0.9 s, possession enables Motor Car and a second 60-stud target starting 0.4 s later, over 1 s. Otherwise cleanup. 40 s configured cooldown; no automatic steal or second dash without possession.",
  "Maglev: Motor Car": "Grounded on-ball C with Motor Car flag, strict receiver distance <190 studs, 40 s cooldown. Guided pass response only.",
  "Left-Footed Curve": "V when Motor Car or LeftFootedCurve flag is active. Actual activation grounded with possession. Power 135, effective additive Y 0.2 (configuration contains 0.1), body-right side component /2, curve begins after 0.1 s. 40 s cooldown.",
  "Territory Shot": "Grounded on-ball V without follow-up flags. Configured 160 power, 0.2 vertical tilt, 40 s cooldown. Shared shot utility; launch preview is conditional on accepted response.",
  "Local Express Bullet Train": "Awakened B shown if grounded with possession or active train state. Configured two charges, 25-stud target and 1.25 s recast; 70 s full cooldown. Server acknowledgement determines charges.",
  "Best I Can Do Right Now Shot": "Awakened B displayed after at least two acknowledged train charges. Configured 180 shot power, 0.1 tilt and 8.7667 s cutscene parameter; server final response not reproduced."
});
export const RSZ_STATS=Object.freeze({
  "Disruption": [
    [
      "Cooldown",
      55,
      "s"
    ]
  ],
  "Stoppage": [
    [
      "Movement speed boost",
      10,
      "stud/s"
    ]
  ],
  "Decoy Striker": [
    [
      "Cooldown",
      45,
      "s"
    ],
    [
      "Recast lock",
      1,
      "s"
    ],
    [
      "Target distance limit",
      230,
      "stud"
    ],
    [
      "Movement speed boost",
      5,
      "stud/s"
    ]
  ],
  "Line Clearance": [
    [
      "Initial velocity target",
      145,
      "stud/s"
    ]
  ],
  "Jet Counter": [
    [
      "Travel target",
      65,
      "stud"
    ]
  ],
  "Explosive Acceleration": [
    [
      "Travel target per stage",
      60,
      "stud"
    ]
  ],
  "Maglev: Motor Car": [
    [
      "Player activation range",
      190,
      "stud"
    ]
  ],
  "Local Express Bullet Train": [
    [
      "Cooldown",
      70,
      "s"
    ],
    [
      "Dash charges",
      2,
      ""
    ],
    [
      "Travel target",
      25,
      "stud"
    ],
    [
      "Recast lock",
      1.25,
      "s"
    ]
  ],
  "Best I Can Do Right Now Shot": [
    [
      "Cooldown",
      70,
      "s"
    ],
    [
      "Shot power",
      180,
      ""
    ],
    [
      "Vertical tilt parameter",
      0.1,
      ""
    ],
    [
      "Cutscene length parameter",
      8.7666666667,
      "s"
    ]
  ]
});
