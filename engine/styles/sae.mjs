// Shared Sae mechanics, v480 client-derived. Unknown server behavior stays unverified.
export const SAE_CATALOG={
  "style": "Sae",
  "entries": [
    {
      "name": "Divine Pass",
      "kit": "base",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "C with possession; eligible teammate; body-relative lateral input shapes launch."
      ],
      "sourceLine": 83014,
      "implementations": [
        {
          "label": "Divine Pass",
          "source": {
            "from": 45664,
            "to": 45664,
            "v480": 83014
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 25,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Tracking timeout",
              "value": 1.25,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Tracking delay",
              "value": 0.1,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial speed cap",
              "value": 200,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Tracking speed cap",
              "value": 150,
              "unit": "stud/s",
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
      "name": "Off Balance",
      "kit": "base",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "C without possession; enemy acquisition and response server-dependent."
      ],
      "sourceLine": 81333,
      "implementations": [
        {
          "label": "Off Balance",
          "source": {
            "from": 44015,
            "to": 44015,
            "v480": 81333
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 40,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Dash target",
              "value": 20,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Target range",
              "value": 15,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Startup",
              "value": 0.2,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Dash target tween",
              "value": 0.2,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Off-ball selection",
            "Grounded"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Magical Turn",
      "kit": "base",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Longitudinal body-local input > 0.45 in magnitude; eligible enemy in front. Movement controlled by server/animation."
      ],
      "sourceLine": 81137,
      "implementations": [
        {
          "label": "Magical Turn",
          "source": {
            "from": 43823,
            "to": 43823,
            "v480": 81137
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 45,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Enemy range (strict)",
              "value": 27,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial recast",
              "value": 1,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Fallback cooldown delay",
              "value": 2,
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
      "name": "Magical Turn",
      "kit": "base",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Side input branch when longitudinal input is not eligible. Heel Flick follow-up."
      ],
      "sourceLine": 81225,
      "implementations": [
        {
          "label": "Magical Turn",
          "source": {
            "from": 43909,
            "to": 43909,
            "v480": 81225
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 40,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial recast",
              "value": 2,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "First side target",
              "value": 20,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Second side target",
              "value": 70,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "First dash start",
              "value": 1.25,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Second dash start",
              "value": 1.6,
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
      "name": "Celestial Destruction",
      "kit": "base",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "V when body-local longitudinal and lateral magnitudes ≤ 0.45; Heel Flick follow-up if possession retained."
      ],
      "sourceLine": 80758,
      "implementations": [
        {
          "label": "Celestial Destruction",
          "source": {
            "from": 43450,
            "to": 43450,
            "v480": 80758
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 40,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial recast",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "First velocity",
              "value": 30,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Velocity phase",
              "value": 1,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Second target",
              "value": 50,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Dash tween",
              "value": 0.5,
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
      "name": "Heel Flick",
      "kit": "base",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "V when Heel Flick follow-up is active. Simultaneous body-forward ball launch and player velocity on response."
      ],
      "sourceLine": 81049,
      "implementations": [
        {
          "label": "Heel Flick",
          "source": {
            "from": 43737,
            "to": 43737,
            "v480": 81049
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 25,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Shot power",
              "value": 64,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.5,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Player velocity",
              "value": 85,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Player velocity lifetime",
              "value": 0.45,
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
            "Possession"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Perfection Shot",
      "kit": "base",
      "input": "B",
      "variant": "Regular",
      "selection": [
        "Grounded status captured at activation; airborne branch is non-curved."
      ],
      "sourceLine": 83135,
      "implementations": [
        {
          "label": "Perfection Shot",
          "source": {
            "from": 45783,
            "to": 45783,
            "v480": 83135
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
              "value": 102.2,
              "unit": "",
              "kind": "Configured · v484"
            },
            {
              "label": "Actual vertical component",
              "value": 0.3,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Airborne power",
              "value": 76.65,
              "unit": "",
              "kind": "Client-derived · v484"
            },
            {
              "label": "Airborne tilt",
              "value": 0.65,
              "unit": "",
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
      "name": "Divine Destruction",
      "kit": "awakening",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "Loose ball intersects opposing penalty box; player within 100 studs of box center. Server response frame required."
      ],
      "sourceLine": 81556,
      "implementations": [
        {
          "label": "Divine Destruction",
          "source": {
            "from": 44234,
            "to": 44234,
            "v480": 81556
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 80,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Shot power",
              "value": 180,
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
              "label": "Opponent penalty center range",
              "value": 100,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Fallback cleanup",
              "value": 20,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Off-ball selection",
            "Grounded"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Shoulder Push",
      "kit": "awakening",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "Awakened off-ball C when Divine Destruction selector fails; actual interaction unverified."
      ],
      "sourceLine": 80730,
      "implementations": [
        {
          "label": "Shoulder Push",
          "source": {
            "from": 43424,
            "to": 43424,
            "v480": 80730
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 40,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Enemy ball holder range",
              "value": 25,
              "unit": "stud",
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
            "Off-ball selection",
            "Grounded"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "You'll Never Surpass Me.",
      "kit": "awakening",
      "input": "B",
      "variant": "Regular",
      "selection": [
        "Awakened B: on-ball cutscene against eligible enemy; shared helper base launch. Old non-awakened Beautiful Shot branch is not selected here."
      ],
      "sourceLine": 82521,
      "implementations": [
        {
          "label": "You'll Never Surpass Me.",
          "source": {
            "from": 45179,
            "to": 45179,
            "v480": 82521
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
              "value": 180,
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
              "label": "Enemy range (strict)",
              "value": 25,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Fallback cleanup",
              "value": 21.1,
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
      "name": "Divine Pass",
      "kit": "awakening",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "Awakening retains this branch. C with possession; eligible teammate; body-relative lateral input shapes launch."
      ],
      "sourceLine": 83014,
      "implementations": [
        {
          "label": "Divine Pass",
          "source": {
            "from": 45664,
            "to": 45664,
            "v480": 83014
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 25,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Tracking timeout",
              "value": 1.25,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Tracking delay",
              "value": 0.1,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial speed cap",
              "value": 200,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Tracking speed cap",
              "value": 150,
              "unit": "stud/s",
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
      "name": "Magical Turn",
      "kit": "awakening",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Awakening retains this branch. Longitudinal body-local input > 0.45 in magnitude; eligible enemy in front. Movement controlled by server/animation."
      ],
      "sourceLine": 81137,
      "implementations": [
        {
          "label": "Magical Turn",
          "source": {
            "from": 43823,
            "to": 43823,
            "v480": 81137
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 45,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Enemy range (strict)",
              "value": 27,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial recast",
              "value": 1,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Fallback cooldown delay",
              "value": 2,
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
      "name": "Magical Turn",
      "kit": "awakening",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Awakening retains this branch. Side input branch when longitudinal input is not eligible. Heel Flick follow-up."
      ],
      "sourceLine": 81225,
      "implementations": [
        {
          "label": "Magical Turn",
          "source": {
            "from": 43909,
            "to": 43909,
            "v480": 81225
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 40,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial recast",
              "value": 2,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "First side target",
              "value": 20,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Second side target",
              "value": 70,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "First dash start",
              "value": 1.25,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Second dash start",
              "value": 1.6,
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
      "name": "Celestial Destruction",
      "kit": "awakening",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Awakening retains this branch. V when body-local longitudinal and lateral magnitudes ≤ 0.45; Heel Flick follow-up if possession retained."
      ],
      "sourceLine": 80758,
      "implementations": [
        {
          "label": "Celestial Destruction",
          "source": {
            "from": 43450,
            "to": 43450,
            "v480": 80758
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 40,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial recast",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "First velocity",
              "value": 30,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Velocity phase",
              "value": 1,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Second target",
              "value": 50,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Dash tween",
              "value": 0.5,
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
      "name": "Heel Flick",
      "kit": "awakening",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Awakening retains this branch. V when Heel Flick follow-up is active. Simultaneous body-forward ball launch and player velocity on response."
      ],
      "sourceLine": 81049,
      "implementations": [
        {
          "label": "Heel Flick",
          "source": {
            "from": 43737,
            "to": 43737,
            "v480": 81049
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 25,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Shot power",
              "value": 64,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.5,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Player velocity",
              "value": 85,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Player velocity lifetime",
              "value": 0.45,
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
            "Possession"
          ],
          "phases": [],
          "shot": null
        }
      ]
    }
  ]
};
export const SAE_MOVEMENTS={
  "43450": {
    "description": "Celestial Destruction: 30 studs/s along current body forward for 1 s, then 50-stud body-forward target over 0.5 s. Fixed-facing ideal preview; actual steering/constraint physics can differ.",
    "stages": [
      {
        "at": 0,
        "d": 1,
        "x": 0,
        "z": 30,
        "linear": true,
        "name": "Forward velocity"
      },
      {
        "at": 1,
        "d": 0.5,
        "x": 0,
        "z": 50,
        "name": "Forward target"
      }
    ],
    "total": 1.5,
    "params": []
  },
  "43737": {
    "description": "Heel Flick response commands 85 studs/s body-forward for 0.45 s. Ideal constant velocity, not measured displacement; ball launch is simultaneous.",
    "stages": [
      {
        "at": 0,
        "d": 0.45,
        "x": 0,
        "z": 38.25,
        "linear": true,
        "name": "Forward velocity"
      }
    ],
    "total": 0.45,
    "params": [],
    "locked": true
  },
  "43909": {
    "description": "Side variant: side sign is selected before the delayed stages; body RightVector is resampled at each stage. The two stages use opposite signs.",
    "stages": [
      {
        "at": 1.25,
        "d": 0.35,
        "x": -20,
        "z": 0,
        "name": "Opposite selected side"
      },
      {
        "at": 1.6,
        "d": 0.4,
        "x": 70,
        "z": 0,
        "name": "Selected side"
      }
    ],
    "total": 2,
    "params": [],
    "mirror": true
  },
  "44015": {
    "description": "Off Balance: at 0.2 s command 20-stud body-forward target over 0.2 s; server interaction unresolved.",
    "stages": [
      {
        "at": 0.2,
        "d": 0.2,
        "x": 0,
        "z": 20,
        "name": "Forward target"
      }
    ],
    "total": 0.4,
    "params": []
  }
};
export const SAE_CURVES={
  "44234": {
    "aim": "rotated response frame",
    "side": "response",
    "p": 180,
    "tilt": 0.2,
    "div": 2,
    "initial": -43,
    "rate": 50,
    "stop": -25,
    "gain": 8,
    "note": "Response frame rotated +45° Roblox yaw; response vector and exact cutscene launch pose unresolved."
  },
  "45783": {
    "aim": "camera",
    "side": "response",
    "p": 102.2,
    "tilt": 0.3,
    "div": 1.5,
    "initial": -43,
    "rate": 50,
    "stop": -20,
    "gain": 8,
    "air": true,
    "note": "v484 PerfectionShot.ShotPower = 102.2 (previously 146). Grounded curve uses response vector / 1.5; airborne 76.65 power and +0.65 vertical, no curve."
  }
};
export const SAE_SHOTS={
  "43737": [
    {
      "p": 64,
      "k": 0.5,
      "mode": "additive",
      "horizontalFacing": true,
      "note": "Body facing; simultaneous player velocity response."
    }
  ],
  "45179": [
    {
      "p": 180,
      "k": 0.2,
      "mode": "minimum",
      "aim": "Camera elevation (°)",
      "captureAim": true,
      "note": "Awakened cutscene helper base launch, not old Beautiful Shot curve. Actual response timing unresolved."
    }
  ]
};
export const SAE_PASSES={
  "45664": {
    "tilt": 0.35,
    "initial": 1.5,
    "cap": 200,
    "guided": 2.75,
    "gcap": 150,
    "early": 0.35,
    "late": 0.15,
    "switchAt": 0.55,
    "duration": 1.25,
    "delay": 0.1,
    "dgain": 6.5,
    "vgain": 6.5,
    "drag": true,
    "near": 7,
    "side": 0.8,
    "sideInput": true,
    "lowY": true,
    "possession": "any",
    "note": "Body right × 0.8 × local input X; initial teammate velocity lead. Guidance starts 0.1 s after release and expires at 1.25 s total."
  }
};
export function saeSelect({awk=false,onBall=false,heel=false,localX=0,localZ=0,divineEligible=false}={}){return {C:onBall?'Divine Pass':awk?(divineEligible?'Divine Destruction':'Shoulder Push'):'Off Balance',V:heel?'Heel Flick':Math.abs(localZ)>.45?'Magical Turn':Math.abs(localX)>.45?'Magical Turn':'Celestial Destruction',VBranch:heel?'heel':Math.abs(localZ)>.45?'front':Math.abs(localX)>.45?'side':'celestial',B:awk?"You'll Never Surpass Me.":'Perfection Shot'};}
