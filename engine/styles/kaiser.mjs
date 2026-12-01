// Shared Kaiser mechanics, v480 client-derived. Server reply vectors are not invented.
export const KAISER_CATALOG={
  "style": "Kaiser",
  "entries": [
    {
      "name": "Kaiser Impact",
      "kit": "base",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "Camera-directed response, velocity control stops on collision ray, possession, displacement or timeout."
      ],
      "sourceLine": 56560,
      "implementations": [
        {
          "label": "Kaiser Impact",
          "source": {
            "from": 19706,
            "to": 19706,
            "v480": 56560
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 45,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Shot power",
              "value": 205,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.05,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Maximum control",
              "value": 0.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Power decay",
              "value": 190,
              "unit": "/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Power floor",
              "value": 40,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Control displacement cap",
              "value": 200,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Ray length parameter",
              "value": 10,
              "unit": "stud",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Possession"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Kaiser Volley",
      "kit": "base",
      "input": "B",
      "variant": "Regular",
      "selection": [
        "Off-ball teammate setup; accepted shot response preview only. Kiyora chemistry may override."
      ],
      "sourceLine": 56897,
      "implementations": [
        {
          "label": "Kaiser Volley",
          "source": {
            "from": 20061,
            "to": 20061,
            "v480": 56897
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 60,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Shot power",
              "value": 150,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.2,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Teammate range (strict)",
              "value": 30,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Global cooldown",
              "value": 10,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Curve correction delay",
              "value": 0.1,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Off-ball selection",
            "Eligible teammate with ball"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Emperor's Route",
      "kit": "base",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Off-ball initial move; server stun outcome and root motion unresolved."
      ],
      "sourceLine": 55932,
      "implementations": [
        {
          "label": "Emperor's Route",
          "source": {
            "from": 18421,
            "to": 18421,
            "v480": 55932
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 60,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Configured target range",
              "value": 27,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Follow-up check",
              "value": 3.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Off-ball selection"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Emperor's Dribble",
      "kit": "base",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "On-ball initial move; server and animation movement unresolved."
      ],
      "sourceLine": 56301,
      "implementations": [
        {
          "label": "Emperor's Dribble",
          "source": {
            "from": 18784,
            "to": 18784,
            "v480": 56301
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 60,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Follow-up check",
              "value": 3.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Possession"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Subjugation",
      "kit": "base",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Forced pass from teammate to Kaiser, not the reverse."
      ],
      "sourceLine": 56143,
      "implementations": [
        {
          "label": "Subjugation",
          "source": {
            "from": 18630,
            "to": 18630,
            "v480": 56143
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 60,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Teammate range",
              "value": 100,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Guidance timeout",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Guidance stop radius",
              "value": 7,
              "unit": "stud",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Off-ball selection",
            "Follow-up state",
            "Teammate possession"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "IMPACT.",
      "kit": "base",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Response-provided ShotHeight vector and ShotPower; body-forward aim. Actual power/height unresolved."
      ],
      "sourceLine": 56467,
      "implementations": [
        {
          "label": "IMPACT.",
          "source": {
            "from": 18948,
            "to": 18948,
            "v480": 56467
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 60,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Fallback cleanup",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Possession",
            "Follow-up state"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Beinschuss",
      "kit": "awakening",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "Captured camera direction; fixed power until collision ray, possession, distance cap or timeout."
      ],
      "sourceLine": 54906,
      "implementations": [
        {
          "label": "Beinschuss",
          "source": {
            "from": 18183,
            "to": 18183,
            "v480": 54906
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 50,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Shot power",
              "value": 210,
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
              "label": "Enemy range",
              "value": 40,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Maximum control",
              "value": 3,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Control displacement cap",
              "value": 120,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Ray length parameter",
              "value": 10,
              "unit": "stud",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Possession",
            "Grounded",
            "Eligible enemy"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Magnus",
      "kit": "awakening",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Captured unnormalized horizontal camera projection + fixed upward component; no confirmed lateral curve."
      ],
      "sourceLine": 55747,
      "implementations": [
        {
          "label": "Magnus",
          "source": {
            "from": 21045,
            "to": 21045,
            "v480": 55747
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 50,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Shot power",
              "value": 290,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.13,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Fallback cleanup",
              "value": 8,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Possession"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Royal Route",
      "kit": "awakening",
      "input": "B",
      "variant": "Regular",
      "selection": [
        "Awakened off-ball initial move; server outcome unresolved."
      ],
      "sourceLine": 55143,
      "implementations": [
        {
          "label": "Royal Route",
          "source": {
            "from": 19112,
            "to": 19112,
            "v480": 55143
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 60,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Follow-up check",
              "value": 3.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Off-ball selection"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Emperor's Dribble",
      "kit": "awakening",
      "input": "B",
      "variant": "Regular",
      "selection": [
        "Awakened on-ball initial move; server root motion unresolved."
      ],
      "sourceLine": 55492,
      "implementations": [
        {
          "label": "Emperor's Dribble",
          "source": {
            "from": 19455,
            "to": 19455,
            "v480": 55492
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 60,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Follow-up check",
              "value": 3.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Possession"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Subjugation",
      "kit": "awakening",
      "input": "B",
      "variant": "Regular",
      "selection": [
        "Awakened forced pass from teammate to Kaiser."
      ],
      "sourceLine": 55332,
      "implementations": [
        {
          "label": "Subjugation",
          "source": {
            "from": 19299,
            "to": 19299,
            "v480": 55332
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 60,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Guidance timeout",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Guidance stop radius",
              "value": 7,
              "unit": "stud",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Off-ball selection",
            "Follow-up state",
            "Teammate possession"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "IMPACT.",
      "kit": "awakening",
      "input": "B",
      "variant": "Regular",
      "selection": [
        "Awakened body-forward response shot; power and vector supplied by server."
      ],
      "sourceLine": 55653,
      "implementations": [
        {
          "label": "IMPACT.",
          "source": {
            "from": 19614,
            "to": 19614,
            "v480": 55653
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 60,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Fallback cleanup",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Possession",
            "Follow-up state"
          ],
          "phases": [],
          "shot": null
        }
      ]
    }
  ]
};
export const KAISER_CURVES={
  "20061": {
    "aim": "camera",
    "side": "response",
    "p": 150,
    "tilt": 0.2,
    "div": 2,
    "initial": -40,
    "rate": 25,
    "stop": -25,
    "gain": 6.5,
    "delay": 0.1,
    "note": "Accepted off-ball Kaiser Volley shot response, lateral vector supplied by server."
  }
};
export const KAISER_SHOTS={
  "18183": [
    {
      "model": "beinschuss",
      "p": 210,
      "k": 0.1,
      "mode": "additive",
      "aim": "Camera elevation (°)",
      "captureAim": true,
      "note": "Constant-power velocity controller, 3 s or 120-stud displacement cap; collision/possession can end earlier."
    }
  ],
  "18948": [
    {
      "p": null,
      "k": null,
      "mode": "fixed",
      "horizontalFacing": true,
      "note": "Response provides power and height vector. Illustrative vertical-only scenario, no verified numeric launch."
    }
  ],
  "19614": [
    {
      "p": null,
      "k": null,
      "mode": "fixed",
      "horizontalFacing": true,
      "note": "Response provides power and height vector. Illustrative vertical-only scenario, no verified numeric launch."
    }
  ],
  "19706": [
    {
      "model": "kaiserImpact",
      "p": 205,
      "k": 0.05,
      "mode": "additive",
      "aim": "Camera elevation (°)",
      "note": "205 minus 190/s, floor 40, 0.5 s maximum velocity controller; ray and displacement can end earlier."
    }
  ],
  "21045": [
    {
      "p": 290,
      "k": 0.13,
      "mode": "fixed",
      "aim": "Camera elevation (°)",
      "captureAim": true,
      "note": "Unnormalized horizontal camera projection; pitch changes horizontal speed, fixed vertical component."
    }
  ]
};
export const KAISER_PASSES={
  "18630": {
    "tilt": 0.5,
    "initial": 1.5,
    "cap": 150,
    "guided": 2.75,
    "gcap": 150,
    "early": 0.1,
    "late": 0.1,
    "switchAt": 0.55,
    "duration": 1.5,
    "delay": 0,
    "dgain": 6.5,
    "vgain": 6.5,
    "drag": true,
    "near": 7,
    "lowY": false,
    "possession": "receiver",
    "nearFinalLerp": true,
    "forcedPass": true,
    "note": "Subjugation: the teammate is the launch origin and Kaiser is the receiver. The pass is forced by Kaiser, not kicked by Kaiser toward a teammate. The controller parameters are from the reviewed Take branch; the actual eligibility and server pickup rules are not verified."
  },
  "19299": {
    "tilt": 0.5,
    "initial": 1.5,
    "cap": 150,
    "guided": 2.75,
    "gcap": 150,
    "early": 0.1,
    "late": 0.1,
    "switchAt": 0.55,
    "duration": 1.5,
    "delay": 0,
    "dgain": 6.5,
    "vgain": 6.5,
    "drag": true,
    "near": 7,
    "lowY": false,
    "possession": "receiver",
    "nearFinalLerp": true,
    "forcedPass": true,
    "note": "Subjugation: the teammate is the launch origin and Kaiser is the receiver. The pass is forced by Kaiser, not kicked by Kaiser toward a teammate. The controller parameters are from the reviewed Take branch; the actual eligibility and server pickup rules are not verified."
  }
};
export const KAISER_CONTROL={
  "kaiserImpact": {
    "power": 205,
    "tilt": 0.05,
    "duration": 0.5,
    "decay": 190,
    "minPower": 40,
    "maxDisplacement": 200,
    "rayLength": 10
  },
  "beinschuss": {
    "power": 210,
    "tilt": 0.1,
    "duration": 3,
    "decay": 0,
    "minPower": 210,
    "maxDisplacement": 120,
    "rayLength": 10
  }
};
export function kaiserSelect({awk=false,onBall=false,dribbleShot=false,dribbleTake=false}={}){const route=onBall?(dribbleShot?'IMPACT.':"Emperor's Dribble"):(dribbleTake?'Subjugation':awk?'Royal Route':"Emperor's Route");return awk?{C:'Beinschuss',V:'Magnus',B:route}:{C:'Kaiser Impact',V:route,B:'Kaiser Volley'};}
