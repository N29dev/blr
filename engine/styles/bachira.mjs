// v480 shared client-derived mechanics. Server responses and measured paths are distinct.
export const BACHIRA_CATALOG={
  "style": "Bachira",
  "entries": [
    {
      "name": "Bee Flick",
      "kit": "base",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "Ball and player target follow captured horizontal movement vector. Direction defaults to body facing when stationary."
      ],
      "sourceLine": 40042,
      "implementations": [
        {
          "label": "Bee Flick",
          "source": {
            "from": 3728,
            "to": 3728,
            "v480": 40042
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
              "value": 75,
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
              "label": "Player target",
              "value": 45,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Second request",
              "value": 0.2,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Target tween",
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
      "name": "Monster Shot",
      "kit": "base",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Regular on-ball shared shot helper."
      ],
      "sourceLine": 40133,
      "implementations": [
        {
          "label": "Monster Shot",
          "source": {
            "from": 3817,
            "to": 3817,
            "v480": 40133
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
              "value": 0.25,
              "unit": "",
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
      "name": "Heel Center",
      "kit": "base",
      "input": "B",
      "variant": "Mastery I",
      "selection": [
        "Mastery I B; first guided pass branch; later teammate return sequence is server-dependent. Regular B exists only under Studio selector."
      ],
      "sourceLine": 40328,
      "implementations": [
        {
          "label": "Heel Center",
          "source": {
            "from": 4004,
            "to": 4004,
            "v480": 40328
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 45,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Configured teammate range",
              "value": 150,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "First guidance timeout",
              "value": 4,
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
      "name": "The Butterfly",
      "kit": "base",
      "input": "V",
      "variant": "Mastery II",
      "selection": [
        "Targeted move unlocks Butterfly Lift; movement response unknown."
      ],
      "sourceLine": 41160,
      "implementations": [
        {
          "label": "The Butterfly",
          "source": {
            "from": 4830,
            "to": 4830,
            "v480": 41160
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 50,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Target range",
              "value": 14,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial recast",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Follow-up window",
              "value": 3,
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
      "name": "Butterfly Lift",
      "kit": "base",
      "input": "V",
      "variant": "Mastery II",
      "selection": [
        "Follow-up response lifts ball while player moves forward."
      ],
      "sourceLine": 41081,
      "implementations": [
        {
          "label": "Butterfly Lift",
          "source": {
            "from": 4753,
            "to": 4753,
            "v480": 41081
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
              "value": 60,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.75,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Player target",
              "value": 55,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Target tween",
              "value": 0.6,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Configured speed boost",
              "value": 7,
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
      "name": "Roulette",
      "kit": "base",
      "input": "C",
      "variant": "Mastery III",
      "selection": [
        "Mastery III initial C with possession; server target and follow-up acceptance unresolved."
      ],
      "sourceLine": 41390,
      "implementations": [
        {
          "label": "Roulette",
          "source": {
            "from": 5052,
            "to": 5052,
            "v480": 41390
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 50,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Speed boost",
              "value": 5,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial recast (eligible branch)",
              "value": 0.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Cleanup fallback",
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
      "name": "Roulette",
      "kit": "base",
      "input": "C",
      "variant": "Mastery III",
      "selection": [
        "Mastery III initial C without possession; server steal outcome unresolved."
      ],
      "sourceLine": 41252,
      "implementations": [
        {
          "label": "Roulette",
          "source": {
            "from": 4916,
            "to": 4916,
            "v480": 41252
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 30,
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
              "label": "Target check starts",
              "value": 0.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Cleanup fallback",
              "value": 2,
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
      "name": "Stinger Shot",
      "kit": "base",
      "input": "C",
      "variant": "Mastery III",
      "selection": [
        "Mastery III follow-up C."
      ],
      "sourceLine": 41540,
      "implementations": [
        {
          "label": "Stinger Shot",
          "source": {
            "from": 5200,
            "to": 5200,
            "v480": 41540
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
              "value": 0.2,
              "unit": "",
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
      "name": "Scissor Kicks",
      "kit": "awakening",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Regular awakened V, before Scissor Shot follow-up."
      ],
      "sourceLine": 41611,
      "implementations": [
        {
          "label": "Scissor Kicks",
          "source": {
            "from": 5269,
            "to": 5269,
            "v480": 41611
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 40,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Velocity",
              "value": 60,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Controller timeout",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial recast",
              "value": 1,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Follow-up timeout",
              "value": 2.5,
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
      "name": "Scissor Shot",
      "kit": "awakening",
      "input": "V",
      "variant": "Regular",
      "selection": [
        "Regular awakened follow-up."
      ],
      "sourceLine": 41704,
      "implementations": [
        {
          "label": "Scissor Shot",
          "source": {
            "from": 5360,
            "to": 5360,
            "v480": 41704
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
              "value": 140,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.2,
              "unit": "",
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
      "name": "Monster Trance",
      "kit": "awakening",
      "input": "B",
      "variant": "Regular",
      "selection": [
        "Regular awakening target-dependent cutscene."
      ],
      "sourceLine": 40208,
      "implementations": [
        {
          "label": "Monster Trance",
          "source": {
            "from": 3890,
            "to": 3890,
            "v480": 40208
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
              "value": 220,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.15,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Enemy range",
              "value": 25,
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
            "Possession",
            "Grounded"
          ],
          "phases": [],
          "shot": null
        }
      ]
    },
    {
      "name": "Bee Freestyle",
      "kit": "awakening",
      "input": "V",
      "variant": "Mastery IV",
      "selection": [
        "Mastery IV target-dependent cutscene."
      ],
      "sourceLine": 40248,
      "implementations": [
        {
          "label": "Bee Freestyle",
          "source": {
            "from": 3928,
            "to": 3928,
            "v480": 40248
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
              "value": 255,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.15,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Enemy range",
              "value": 35,
              "unit": "stud",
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
      "name": "Ginga Monster",
      "kit": "awakening",
      "input": "B",
      "variant": "Mastery IV",
      "selection": [
        "Mastery IV off-ball cutscene interaction; no confirmed ball launch."
      ],
      "sourceLine": 40288,
      "implementations": [
        {
          "label": "Ginga Monster",
          "source": {
            "from": 3966,
            "to": 3966,
            "v480": 40288
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 70,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Enemy range",
              "value": 25,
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
      "name": "Bee Flick",
      "kit": "awakening",
      "input": "C",
      "variant": "Regular",
      "selection": [
        "Retained during awakening. Ball and player target follow captured horizontal movement vector. Direction defaults to body facing when stationary."
      ],
      "sourceLine": 40042,
      "implementations": [
        {
          "label": "Bee Flick",
          "source": {
            "from": 3728,
            "to": 3728,
            "v480": 40042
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
              "value": 75,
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
              "label": "Player target",
              "value": 45,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Second request",
              "value": 0.2,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Target tween",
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
      "name": "The Butterfly",
      "kit": "awakening",
      "input": "V",
      "variant": "Mastery II",
      "selection": [
        "Retained during awakening. Targeted move unlocks Butterfly Lift; movement response unknown."
      ],
      "sourceLine": 41160,
      "implementations": [
        {
          "label": "The Butterfly",
          "source": {
            "from": 4830,
            "to": 4830,
            "v480": 41160
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 50,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Target range",
              "value": 14,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial recast",
              "value": 1.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Follow-up window",
              "value": 3,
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
      "name": "Butterfly Lift",
      "kit": "awakening",
      "input": "V",
      "variant": "Mastery II",
      "selection": [
        "Retained during awakening. Follow-up response lifts ball while player moves forward."
      ],
      "sourceLine": 41081,
      "implementations": [
        {
          "label": "Butterfly Lift",
          "source": {
            "from": 4753,
            "to": 4753,
            "v480": 41081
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
              "value": 60,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Actual vertical component",
              "value": 0.75,
              "unit": "",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Player target",
              "value": 55,
              "unit": "stud",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Target tween",
              "value": 0.6,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Configured speed boost",
              "value": 7,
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
      "name": "Roulette",
      "kit": "awakening",
      "input": "C",
      "variant": "Mastery III",
      "selection": [
        "Retained during awakening. Mastery III initial C with possession; server target and follow-up acceptance unresolved."
      ],
      "sourceLine": 41390,
      "implementations": [
        {
          "label": "Roulette",
          "source": {
            "from": 5052,
            "to": 5052,
            "v480": 41390
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 50,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Speed boost",
              "value": 5,
              "unit": "stud/s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Initial recast (eligible branch)",
              "value": 0.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Cleanup fallback",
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
      "name": "Roulette",
      "kit": "awakening",
      "input": "C",
      "variant": "Mastery III",
      "selection": [
        "Retained during awakening. Mastery III initial C without possession; server steal outcome unresolved."
      ],
      "sourceLine": 41252,
      "implementations": [
        {
          "label": "Roulette",
          "source": {
            "from": 4916,
            "to": 4916,
            "v480": 41252
          },
          "stats": [
            {
              "label": "Cooldown",
              "value": 30,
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
              "label": "Target check starts",
              "value": 0.5,
              "unit": "s",
              "kind": "Client-derived · v480"
            },
            {
              "label": "Cleanup fallback",
              "value": 2,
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
      "name": "Stinger Shot",
      "kit": "awakening",
      "input": "C",
      "variant": "Mastery III",
      "selection": [
        "Retained during awakening. Mastery III follow-up C."
      ],
      "sourceLine": 41540,
      "implementations": [
        {
          "label": "Stinger Shot",
          "source": {
            "from": 5200,
            "to": 5200,
            "v480": 41540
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
              "value": 0.2,
              "unit": "",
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
    }
  ]
};
export const BACHIRA_MOVEMENTS={
  "3728": {
    "description": "Bee Flick response: captured movement horizontal projection × 45, same sign as ball launch. Ideal unit horizontal scenario (actual projection magnitude may be smaller).",
    "stages": [
      {
        "at": 0,
        "d": 0.5,
        "x": 0,
        "z": 45,
        "name": "Captured movement target"
      }
    ],
    "total": 0.5,
    "params": [],
    "locked": true,
    "yawLabel": "Captured movement direction (°)"
  },
  "4753": {
    "description": "Butterfly Lift response: move toward the configured 55-stud body-forward target in 0.6 s, alongside the ball lift. Time starts at response, not keypress.",
    "stages": [
      {
        "at": 0,
        "d": 0.6,
        "x": 0,
        "z": [
          1,
          0
        ],
        "name": "Forward"
      }
    ],
    "total": 0.6,
    "params": [
      {
        "name": "TravelDistance",
        "value": 55
      }
    ]
  },
  "5269": {
    "description": "Scissor Kicks continuously commands 60 studs/s along current body forward for up to 1.5 s. Adjust the starting and ending yaw to illustrate steering; linear yaw changes and ideal velocity following are illustrative, not measured motion.",
    "stages": [
      {
        "at": 0,
        "d": 1.5,
        "x": 0,
        "z": 60,
        "name": "Continuous forward velocity"
      }
    ],
    "total": 1.5,
    "params": [],
    "steer": true
  }
};
export const BACHIRA_SHOTS={
  "3728": [
    {
      "p": 75,
      "k": 0.5,
      "mode": "additive",
      "aim": "Camera elevation (°)",
      "note": "Captured horizontal movement vector; preview assumes unit horizontal projection.",
      "horizontalFacing": true,
      "captureMove": true,
      "requestDelay": 0.2
    }
  ],
  "3817": [
    {
      "p": 135,
      "k": 0.25,
      "mode": "minimum",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified."
    }
  ],
  "3890": [
    {
      "p": 220,
      "k": 0.15,
      "mode": "minimum",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified."
    }
  ],
  "3928": [
    {
      "p": 255,
      "k": 0.15,
      "mode": "minimum",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified."
    }
  ],
  "4753": [
    {
      "p": 60,
      "k": 0.75,
      "mode": "additive",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified.",
      "horizontalFacing": true
    }
  ],
  "5200": [
    {
      "p": 135,
      "k": 0.2,
      "mode": "minimum",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified."
    }
  ],
  "5360": [
    {
      "p": 140,
      "k": 0.2,
      "mode": "minimum",
      "aim": "Camera elevation (°)",
      "note": "Client-derived launch branch; server release timing unverified."
    }
  ]
};
export const BACHIRA_PASSES={
  "4004": {
    "tilt": 0.25,
    "initial": 1,
    "cap": 150,
    "guided": 2.75,
    "gcap": 150,
    "early": 0.35,
    "late": 0.15,
    "switchAt": 0.55,
    "duration": 4,
    "delay": 0,
    "dgain": 6.5,
    "vgain": 6.5,
    "drag": true,
    "near": 7,
    "note": "First Heel Center pass only; target follow-up / return remains unverified. Configured range 150.",
    "lowY": true,
    "possession": "any"
  }
};
export const BACHIRA_BUFFS={
  "4916": {
    "speedBoost": 20,
    "duration": 2,
    "cooldown": 30,
    "scenario": true
  },
  "5052": {
    "speedBoost": 5,
    "duration": 2,
    "cooldown": 50,
    "scenario": true
  }
};
const enabled=(c,n)=>c.masteryEnabled!==false&&(c.mastery||0)>=n&&!(c.disabled||[]).includes(n);
export function bachiraSelect(c={}){let C='Bee Flick',V=c.awk?(c.scissor?'Scissor Shot':'Scissor Kicks'):'Monster Shot',B=c.awk?'Monster Trance':null;if(enabled(c,3))C=c.stinger?'Stinger Shot':'Roulette';if(enabled(c,2))V=c.butterfly?'Butterfly Lift':'The Butterfly';if(enabled(c,1)&&!c.awk)B='Heel Center';if(c.awk&&enabled(c,4)){V='Bee Freestyle';B='Ginga Monster';}return {C,V,B};}
