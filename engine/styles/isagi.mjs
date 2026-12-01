// v480 shared client-derived mechanics. Server responses and measured paths are distinct.
export const ISAGI_CATALOG={
  "style": "Isagi",
  "entries": [
    {
      "name": "Direct Shot",
      "kit": "base",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "Regular possession shot; additive vertical component."
      ],
      "sourceLine": 52631,
      "implementations": [
        {
          "label": "Direct Shot",
          "source": {
            "from": 16068,
            "to": 16068,
            "v480": 52631
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 35,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Shot power",
              "value": 135,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.15,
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
      "name": "Direct Shot",
      "kit": "base",
      "input": "C",
      "variant": "Mastery I",
      "selection": [
        "Mastery I on-ball; client uses 43 seconds and minimum vertical component, not the balancing cooldown 35."
      ],
      "sourceLine": 53366,
      "implementations": [
        {
          "label": "Direct Shot",
          "source": {
            "from": 16791,
            "to": 16791,
            "v480": 53366
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 43,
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
              "value": 0.15,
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
      "name": "Fadeaway",
      "kit": "base",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Off-ball enemy interaction; server movement unresolved."
      ],
      "sourceLine": 52758,
      "implementations": [
        {
          "label": "Fadeaway",
          "source": {
            "from": 16193,
            "to": 16193,
            "v480": 52758
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 30,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Target range",
              "value": 16,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Cleanup callback",
              "value": 0.35,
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
      "name": "Omnivision",
      "kit": "base",
      "input": "C",
      "variant": "Mastery I",
      "selection": [
        "Mastery I off-ball; requires accepted adaptation check, ends on possession."
      ],
      "sourceLine": 54039,
      "implementations": [
        {
          "label": "Omnivision",
          "source": {
            "from": 17456,
            "to": 17456,
            "v480": 54039
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 33,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Speed boost",
              "value": 7,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Duration",
              "value": 8,
              "unit": "s",
              "kind": "Client-derived · v480"
            }
          ],
          "checks": [
            "Off-ball selection",
            "Full adaptation bar",
            "Flow inactive"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Meta-Burst Point",
      "kit": "base",
      "input": "V",
      "variant": "Mastery II",
      "selection": [
        "Mastery II initial move; speed boost and short server-interaction window. Follow-up Vision Stoppage lasts up to 5 seconds."
      ],
      "sourceLine": 53617,
      "implementations": [
        {
          "label": "Meta-Burst Point",
          "source": {
            "from": 17038,
            "to": 17038,
            "v480": 53617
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
              "value": 3,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Speed boost",
              "value": 20,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Boost timeout",
              "value": 3,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Follow-up timeout",
              "value": 5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Special target range",
              "value": 12,
              "unit": "stud",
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
      "name": "Vision Stoppage",
      "kit": "base",
      "input": "V",
      "variant": "Mastery II",
      "selection": [
        "Mastery II follow-up. Jump/targeting response and actual steal geometry unresolved."
      ],
      "sourceLine": 54561,
      "implementations": [
        {
          "label": "Vision Stoppage",
          "source": {
            "from": 17970,
            "to": 17970,
            "v480": 54561
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 40,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Vertical velocity parameter",
              "value": 100,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Target range parameter",
              "value": 125,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Hitbox request delay",
              "value": 0.35,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Cleanup",
              "value": 0.8,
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
      "name": "Side Step Dribble",
      "kit": "base",
      "input": "B",
      "variant": "Mastery III",
      "selection": [
        "Two body-relative diagonal targets followed by forward target; facing resampled at each command."
      ],
      "sourceLine": 54322,
      "implementations": [
        {
          "label": "Side Step Dribble",
          "source": {
            "from": 17735,
            "to": 17735,
            "v480": 54322
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 40,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Singularity cooldown",
              "value": 34,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Diagonal target X",
              "value": 20,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Diagonal target forward",
              "value": 20,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Final forward target",
              "value": 60,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Final dash begins",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Cleanup",
              "value": 2.3,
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
      "name": "Final Shot",
      "kit": "awakening",
      "input": "B",
      "variant": "Regular",
      "selection": [
        "Regular awakening shared cutscene launch."
      ],
      "sourceLine": 52498,
      "implementations": [
        {
          "label": "Final Shot",
          "source": {
            "from": 15939,
            "to": 15939,
            "v480": 52498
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
              "value": 168.75,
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
              "label": "Fallback cleanup",
              "value": 20,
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
      "name": "Demon King",
      "kit": "awakening",
      "input": "C",
      "variant": "Mastery IV",
      "selection": [
        "Loose-ball selector checks a local oriented volume; this is activation eligibility, not a confirmed server catch hitbox."
      ],
      "sourceLine": 53207,
      "implementations": [
        {
          "label": "Demon King",
          "source": {
            "from": 16636,
            "to": 16636,
            "v480": 53207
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
              "value": 225,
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
              "label": "Local selector box",
              "value": "12 × 24 × 12",
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Box center offset",
              "value": "up 20, forward 6",
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Request delay",
              "value": 0.1,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Fallback cleanup",
              "value": 6.333333,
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
      "name": "Two Gun Volley",
      "kit": "awakening",
      "input": "V",
      "variant": "Mastery IV",
      "selection": [
        "Mastery IV shared cutscene launch."
      ],
      "sourceLine": 53342,
      "implementations": [
        {
          "label": "Two Gun Volley",
          "source": {
            "from": 16769,
            "to": 16769,
            "v480": 53342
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
              "value": 280,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.12,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Fallback cleanup",
              "value": 24,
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
      "name": "Adaptive Win",
      "kit": "awakening",
      "input": "B",
      "variant": "Mastery IV",
      "selection": [
        "Mastery IV shared cutscene launch."
      ],
      "sourceLine": 53183,
      "implementations": [
        {
          "label": "Adaptive Win",
          "source": {
            "from": 16614,
            "to": 16614,
            "v480": 53183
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
              "value": 190,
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
              "value": 25,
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
      "name": "Direct Shot",
      "kit": "awakening",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "Retained during awakening. Regular possession shot; additive vertical component."
      ],
      "sourceLine": 52631,
      "implementations": [
        {
          "label": "Direct Shot",
          "source": {
            "from": 16068,
            "to": 16068,
            "v480": 52631
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 15,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Shot power",
              "value": 135,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.15,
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
      "name": "Fadeaway",
      "kit": "awakening",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Retained during awakening. Off-ball enemy interaction; server movement unresolved."
      ],
      "sourceLine": 52758,
      "implementations": [
        {
          "label": "Fadeaway",
          "source": {
            "from": 16193,
            "to": 16193,
            "v480": 52758
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 30,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Target range",
              "value": 16,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Cleanup callback",
              "value": 0.35,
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
      "name": "Direct Shot",
      "kit": "chemical",
      "input": "C",
      "variant": "Mastery I",
      "selection": [
        "Chemistry override; server exchange and distinct shot parameters not yet modeled."
      ],
      "sourceLine": 15920,
      "implementations": [
        {
          "label": "Direct Shot",
          "source": {
            "from": 16791,
            "to": 16879
          },
          "stats": [],
          "checks": [
            "Chemistry request required"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "I AM... A STRIKER!",
      "kit": "chemical",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "Chemistry override; server exchange and distinct shot parameters not yet modeled."
      ],
      "sourceLine": 15924,
      "implementations": [
        {
          "label": "Direct Shot",
          "source": {
            "from": 16068,
            "to": 16192
          },
          "stats": [],
          "checks": [
            "Chemistry request required"
          ],
          "phases": [],
          "shot": null
        }
      ]
    }
  ]
};
export const ISAGI_MOVEMENTS={
  "17735": {
    "description": "Side Step Dribble: right-forward (20,20), left-forward (-20,20), then forward 60. Each is a new body-local position target; 0.5-second pause before final dash. Ideal target following, not measured displacement.",
    "stages": [
      {
        "at": 0,
        "d": 0.5,
        "x": 20,
        "z": 20,
        "name": "Right diagonal"
      },
      {
        "at": 0.5,
        "d": 0.5,
        "x": -20,
        "z": 20,
        "name": "Left diagonal"
      },
      {
        "at": 1.5,
        "d": 0.5,
        "x": 0,
        "z": 60,
        "name": "Forward"
      }
    ],
    "total": 2.3,
    "params": []
  }
};
export const ISAGI_SHOTS={
  "15939": [
    {
      "p": 168.75,
      "k": 0.2,
      "mode": "minimum",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified."
    }
  ],
  "16068": [
    {
      "p": 135,
      "k": 0.15,
      "mode": "additive",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified."
    }
  ],
  "16614": [
    {
      "p": 190,
      "k": 0.18,
      "mode": "minimum",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified."
    }
  ],
  "16636": [
    {
      "p": 225,
      "k": 0.2,
      "mode": "additive",
      "aim": "Camera elevation (°)",
      "note": "Body-forward launch after accepted aerial response; local activation box does not prove catch geometry.",
      "horizontalFacing": true
    }
  ],
  "16769": [
    {
      "p": 280,
      "k": 0.12,
      "mode": "minimum",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified."
    }
  ],
  "16791": [
    {
      "p": 170,
      "k": 0.15,
      "mode": "minimum",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified."
    }
  ]
};
export const ISAGI_PASSES={};
export const ISAGI_BUFFS={
  "17038": {
    "speedBoost": 20,
    "duration": 3,
    "cooldown": 40,
    "recast": 3,
    "followup": 5,
    "offBall": true
  },
  "17456": {
    "speedBoost": 7,
    "duration": 8,
    "cooldown": 33,
    "requireAdapted": true,
    "offBall": true
  }
};
const enabled=(c,n)=>c.masteryEnabled!==false&&(c.mastery||0)>=n&&!(c.disabled||[]).includes(n);
export function isagiSelect(c={}){const a=!!c.awk;let C='Direct Shot',V='Fadeaway',B=a?'Final Shot':null,CVariant='Regular';if(!a){if(enabled(c,1)){C=c.onBall?'Direct Shot':'Omnivision';CVariant='Mastery I';}if(enabled(c,2))V=c.vision?'Vision Stoppage':'Meta-Burst Point';if(enabled(c,3))B='Side Step Dribble';}else if(enabled(c,4)){C='Demon King';V='Two Gun Volley';B='Adaptive Win';CVariant='Mastery IV';}if(c.masteryEnabled!==false&&c.mastery>=1&&c.chem==='NELIsagiXHiori'){C='Direct Shot';CVariant='Mastery I';}if(c.masteryEnabled!==false&&a&&c.chem==='IsagiBachiraCR'){C='I AM... A STRIKER!';CVariant='Regular';}return {C,V,B,CVariant};}
