// v480 shared client-derived mechanics. Server responses and measured paths are distinct.
export const CHIGIRI_CATALOG={
  "style": "Chigiri",
  "entries": [
    {
      "name": "Speedster",
      "kit": "base",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "Regular speed boost; requires stamina > 20, not spectator."
      ],
      "sourceLine": 44748,
      "implementations": [
        {
          "label": "Speedster",
          "source": {
            "from": 8334,
            "to": 8334,
            "v480": 44748
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 70,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Speed boost",
              "value": 15,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Duration",
              "value": 6,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Stamina cost",
              "value": 20,
              "unit": "",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Accelerate",
      "kit": "base",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Server-driven accelerate; displacement and speed unresolved."
      ],
      "sourceLine": 44098,
      "implementations": [
        {
          "label": "Accelerate",
          "source": {
            "from": 7700,
            "to": 7700,
            "v480": 44098
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 30,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "High-Speed Speedster",
      "kit": "base",
      "input": "C",
      "variant": "Mastery I",
      "selection": [
        "Mastery I speed boost arms Parkour Shot immediately. C locks for 4.5 s; after normal boost cleanup there is a 1.4 s follow-up window. Unused follow-up starts 49 s cooldown at expiry."
      ],
      "sourceLine": 44315,
      "implementations": [
        {
          "label": "High-Speed Speedster",
          "source": {
            "from": 7909,
            "to": 7909,
            "v480": 44315
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 49,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Speed boost",
              "value": 17,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Duration",
              "value": 4.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Stamina cost",
              "value": 20,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Other-slot lock",
              "value": 3,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Parkour follow-up window",
              "value": 1.4,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Grounded"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Parkour Shot",
      "kit": "base",
      "input": "C",
      "variant": "Mastery I",
      "selection": [
        "Mastery I follow-up: grounded possession and nearest eligible non-GK enemy search distance 20 studs. C cooldown 40 s; B lock at least 3 s. Shot response acceptance is separate."
      ],
      "sourceLine": 44665,
      "implementations": [
        {
          "label": "Parkour Shot",
          "source": {
            "from": 8253,
            "to": 8253,
            "v480": 44665
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 40,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Shot power",
              "value": 170,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.1,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Other-slot lock",
              "value": 3,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Fallback cleanup",
              "value": 2,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Possession",
            "Grounded"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Panther Illusion",
      "kit": "base",
      "input": "V",
      "variant": "Mastery II",
      "selection": [
        "Two server-triggered Accelerate charges, second starts full cooldown; movement unresolved."
      ],
      "sourceLine": 44617,
      "implementations": [
        {
          "label": "Panther Illusion",
          "source": {
            "from": 8207,
            "to": 8207,
            "v480": 44617
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 30,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "First-charge cooldown",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Charges",
              "value": 2,
              "unit": "",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Grounded"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "No-Break Dribble",
      "kit": "base",
      "input": "B",
      "variant": "Mastery III",
      "selection": [
        "Camera direction recalculated during dash; 2-stud forward wall ray; server-supplied ball velocity not reproduced. If Mastery I is enabled, C cooldown is raised to at least 2 s."
      ],
      "sourceLine": 44481,
      "implementations": [
        {
          "label": "No-Break Dribble",
          "source": {
            "from": 8073,
            "to": 8073,
            "v480": 44481
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 25,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial speed callback",
              "value": 6,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Transition",
              "value": 0.4,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Fast speed",
              "value": 150,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Decay target",
              "value": 105,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Decay easing window",
              "value": 0.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Controller duration",
              "value": 0.8,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Temporary speed boost",
              "value": 10,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Possession",
            "Grounded"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Blast",
      "kit": "awakening",
      "input": "B",
      "variant": "Regular",
      "selection": [
        "Two uses, server movement unresolved."
      ],
      "sourceLine": 44131,
      "implementations": [
        {
          "label": "Blast",
          "source": {
            "from": 7731,
            "to": 7731,
            "v480": 44131
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 100,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "First-use cooldown",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Uses per sequence",
              "value": 2,
              "unit": "",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "44° Red Panther Sniper",
      "kit": "awakening",
      "input": "C",
      "variant": "Mastery IV",
      "selection": [
        "Mastery IV shared cutscene launch."
      ],
      "sourceLine": 44180,
      "implementations": [
        {
          "label": "44° Red Panther Sniper",
          "source": {
            "from": 7778,
            "to": 7778,
            "v480": 44180
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 70,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Shot power",
              "value": 200,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.18,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Fallback cleanup",
              "value": 38,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Possession",
            "Grounded"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Panther Illusion",
      "kit": "awakening",
      "input": "V",
      "variant": "Mastery IV",
      "selection": [
        "Mastery IV awakened V, same two-charge server move."
      ],
      "sourceLine": 44617,
      "implementations": [
        {
          "label": "Panther Illusion",
          "source": {
            "from": 8207,
            "to": 8207,
            "v480": 44617
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 30,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "First-charge cooldown",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Charges",
              "value": 2,
              "unit": "",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Grounded"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Match Cut-In",
      "kit": "awakening",
      "input": "B",
      "variant": "Mastery IV",
      "selection": [
        "Three body-relative position targets; final uses linear tween."
      ],
      "sourceLine": 44204,
      "implementations": [
        {
          "label": "Match Cut-In",
          "source": {
            "from": 7800,
            "to": 7800,
            "v480": 44204
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 40,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "First left target",
              "value": 20,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Second right target",
              "value": 20,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Forward target",
              "value": 80,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Cleanup",
              "value": 1.2,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Possession",
            "Grounded"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Speedster",
      "kit": "awakening",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "Retained during awakening. Regular speed boost; requires stamina > 20, not spectator."
      ],
      "sourceLine": 44748,
      "implementations": [
        {
          "label": "Speedster",
          "source": {
            "from": 8334,
            "to": 8334,
            "v480": 44748
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 70,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Speed boost",
              "value": 15,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Duration",
              "value": 6,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Stamina cost",
              "value": 20,
              "unit": "",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Accelerate",
      "kit": "awakening",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Retained during awakening. Server-driven accelerate; displacement and speed unresolved."
      ],
      "sourceLine": 44098,
      "implementations": [
        {
          "label": "Accelerate",
          "source": {
            "from": 7700,
            "to": 7700,
            "v480": 44098
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 30,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [],
          "phases": [],
          "shot": null
        }
      ]
    }
  ]
};
export const CHIGIRI_MOVEMENTS={
  "7800": {
    "description": "Match Cut-In: left target at 0.05 s, right target at 0.30 s, forward 80 at 0.60 s. Body direction resampled; last tween linear.",
    "stages": [
      {
        "at": 0.05,
        "d": 0.15,
        "x": -20,
        "z": 0,
        "name": "Left"
      },
      {
        "at": 0.3,
        "d": 0.25,
        "x": 20,
        "z": 0,
        "name": "Right"
      },
      {
        "at": 0.6,
        "d": 0.6,
        "x": 0,
        "z": 80,
        "linear": true,
        "name": "Forward"
      }
    ],
    "total": 1.2,
    "params": []
  },
  "8073": {
    "description": "No-Break Dribble: ideal fixed-facing integration of speed callback (6 until .4 s; 150→105 sine-out). Actual controller direction, collision and server ball response differ. Short linear segments approximate the speed law.",
    "stages": [
      {
        "at": 0,
        "d": 0.4,
        "x": 0,
        "z": 2.4,
        "linear": true,
        "name": "Initial slow phase"
      },
      {
        "at": 0.4,
        "d": 0.05,
        "x": 0,
        "z": 7.323648469324712,
        "linear": true,
        "name": "Fast phase 1"
      },
      {
        "at": 0.45,
        "d": 0.05,
        "x": 0,
        "z": 6.975287767936533,
        "linear": true,
        "name": "Fast phase 2"
      },
      {
        "at": 0.5,
        "d": 0.05,
        "x": 0,
        "z": 6.639847223121819,
        "linear": true,
        "name": "Fast phase 3"
      },
      {
        "at": 0.55,
        "d": 0.05,
        "x": 0,
        "z": 6.325586494357243,
        "linear": true,
        "name": "Fast phase 4"
      },
      {
        "at": 0.6000000000000001,
        "d": 0.05,
        "x": 0,
        "z": 6.040243723756556,
        "linear": true,
        "name": "Fast phase 5"
      },
      {
        "at": 0.65,
        "d": 0.05,
        "x": 0,
        "z": 5.790844997330307,
        "linear": true,
        "name": "Fast phase 6"
      },
      {
        "at": 0.7000000000000001,
        "d": 0.05,
        "x": 0,
        "z": 5.583531339430033,
        "linear": true,
        "name": "Fast phase 7"
      },
      {
        "at": 0.75,
        "d": 0.05,
        "x": 0,
        "z": 5.423407500347814,
        "linear": true,
        "name": "Fast phase 8"
      }
    ],
    "total": 0.8,
    "params": [],
    "locked": true,
    "lokiSteer": true
  }
};
export const CHIGIRI_SHOTS={
  "7778": [
    {
      "p": 200,
      "k": 0.18,
      "mode": "minimum",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified."
    }
  ],
  "8253": [
    {
      "p": 170,
      "k": 0.1,
      "mode": "minimum",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified."
    }
  ]
};
export const CHIGIRI_PASSES={};
export const CHIGIRI_BUFFS={
  "7909": {
    "speedBoost": 17,
    "duration": 4.5,
    "cooldown": 49,
    "stamina": 20,
    "otherSlotLock": 3,
    "followup": 1.4,
    "recast": 4.5
  },
  "8334": {
    "speedBoost": 15,
    "duration": 6,
    "cooldown": 70,
    "stamina": 20
  }
};
const enabled=(c,n)=>c.masteryEnabled!==false&&(c.mastery||0)>=n&&!(c.disabled||[]).includes(n);
export function chigiriSelect(c={}){let C='Speedster',V='Accelerate',B=c.awk?'Blast':null;if(c.awk){if(enabled(c,4)){C='44° Red Panther Sniper';V='Panther Illusion';B='Match Cut-In';}}else{if(enabled(c,1))C=c.parkour?'Parkour Shot':'High-Speed Speedster';if(enabled(c,2))V='Panther Illusion';if(enabled(c,3))B='No-Break Dribble';}return {C,V,B};}

export const CHIGIRI_TIMING=Object.freeze({parkour:{lock:4.5,expires:5.9,cooldown:49,shotCooldown:40,range:20,otherSlotLock:3},noBreak:{otherSlotLock:2,wallRay:2,boost:10,duration:.8},panther:{first:1.5,second:30},blast:{first:1.5,second:100}});
export function parkourState(start,now){const t=CHIGIRI_TIMING.parkour;return {active:start!==null&&now-start<t.expires,ready:start!==null&&now-start>=t.lock&&now-start<t.expires,expired:start!==null&&now-start>=t.expires};}
export function chigiriGate(name,c={}){if(name==='Parkour Shot'){if(!c.onBall)return 'Possession required';if(c.air)return 'Grounded required';if(!(c.enemyDistance<=CHIGIRI_TIMING.parkour.range))return 'Eligible enemy within 20 studs required';}return '';}
export function chigiriCharge(used,kind){const cfg=CHIGIRI_TIMING[kind];return used?{used:false,cooldown:cfg.second}:{used:true,cooldown:cfg.first};}
