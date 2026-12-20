/* =========================================================
 * 弹幕工坊 · 默认数据
 * 来源：D:\work_on_use\巅峰之作_战斗\scripts\enemies\*.gd
 * 由 tools/sync-defaults.js 自动生成；改工程数据后重新跑一次即可同步。
 * ========================================================= */
const DEFAULT_DATA = {
  "version": 2,
  "name": "巅峰之作_战斗 · 敌人数据快照",
  "encounters": [
    {
      "id": "enc_slime_a",
      "name": "普通兵 · 甲",
      "kind": "mob",
      "theme": "#e64d4d",
      "note": "",
      "godot": {
        "id": "slime_a",
        "name": "普通兵 · 甲",
        "kind": "normal",
        "accent": "#e64d4d",
        "accentExact": {
          "r": 0.902,
          "g": 0.302,
          "b": 0.302,
          "a": 1
        },
        "hp": 40,
        "mode": "loop",
        "afterPlayerTurn": "boss_swap",
        "field": "res://scenes/battle.tscn",
        "requires": [],
        "rounds": [
          [
            0,
            1
          ],
          [
            2
          ]
        ],
        "roundOnce": [
          false,
          false
        ],
        "roundModes": [
          "",
          ""
        ],
        "roundOnceDefined": false,
        "roundModesDefined": false,
        "stats": {}
      },
      "patterns": [
        {
          "id": "pat_slime_a_1",
          "name": "第 1 段",
          "nameLocked": false,
          "note": "",
          "color": "#e64d4d",
          "boss": {
            "x": 520,
            "y": 180
          },
          "once": true,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_slime_a_1_1",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 0,
              "duration": 0.05,
              "interval": 1,
              "count": 5,
              "arc": 82,
              "angle": 90,
              "angleStep": 0,
              "speed": 140,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_slime_a_1_2",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 0.8,
              "duration": 0.05,
              "interval": 1,
              "count": 5,
              "arc": 82,
              "angle": 90,
              "angleStep": 0,
              "speed": 140,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            }
          ]
        },
        {
          "id": "pat_slime_a_2",
          "name": "第 2 段",
          "nameLocked": false,
          "note": "",
          "color": "#e64d4d",
          "boss": {
            "x": 520,
            "y": 180
          },
          "once": false,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_slime_a_2_1",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 0,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -2,
                  -7
                ],
                [
                  -6,
                  -11
                ],
                [
                  -10,
                  -14
                ],
                [
                  -14,
                  -17
                ],
                [
                  -18,
                  -21
                ],
                [
                  -23,
                  -25
                ],
                [
                  -27,
                  -30
                ],
                [
                  -31,
                  -34
                ],
                [
                  -35,
                  -39
                ],
                [
                  -38,
                  -43
                ],
                [
                  -42,
                  -47
                ],
                [
                  -47,
                  -52
                ],
                [
                  -51,
                  -56
                ],
                [
                  -56,
                  -61
                ],
                [
                  -60,
                  -65
                ],
                [
                  -65,
                  -69
                ],
                [
                  -69,
                  -73
                ],
                [
                  -74,
                  -77
                ],
                [
                  -78,
                  -82
                ],
                [
                  -82,
                  -87
                ],
                [
                  -85,
                  -92
                ],
                [
                  -88,
                  -96
                ],
                [
                  -91,
                  -101
                ],
                [
                  -94,
                  -106
                ],
                [
                  -96,
                  -111
                ],
                [
                  -98,
                  -116
                ],
                [
                  -100,
                  -121
                ],
                [
                  -103,
                  -126
                ],
                [
                  -105,
                  -131
                ],
                [
                  -107,
                  -135
                ],
                [
                  -111,
                  -140
                ],
                [
                  -114,
                  -146
                ],
                [
                  -117,
                  -151
                ],
                [
                  -120,
                  -155
                ],
                [
                  -124,
                  -159
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_2",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 0.05,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -8,
                  1
                ],
                [
                  -14,
                  3
                ],
                [
                  -18,
                  5
                ],
                [
                  -23,
                  7
                ],
                [
                  -29,
                  8
                ],
                [
                  -36,
                  10
                ],
                [
                  -42,
                  12
                ],
                [
                  -49,
                  14
                ],
                [
                  -54,
                  15
                ],
                [
                  -59,
                  17
                ],
                [
                  -64,
                  18
                ],
                [
                  -69,
                  20
                ],
                [
                  -75,
                  22
                ],
                [
                  -81,
                  24
                ],
                [
                  -87,
                  26
                ],
                [
                  -93,
                  28
                ],
                [
                  -99,
                  31
                ],
                [
                  -106,
                  33
                ],
                [
                  -112,
                  35
                ],
                [
                  -119,
                  37
                ],
                [
                  -125,
                  40
                ],
                [
                  -132,
                  42
                ],
                [
                  -138,
                  45
                ],
                [
                  -145,
                  47
                ],
                [
                  -150,
                  49
                ],
                [
                  -156,
                  52
                ],
                [
                  -162,
                  54
                ],
                [
                  -168,
                  56
                ],
                [
                  -174,
                  58
                ],
                [
                  -181,
                  60
                ],
                [
                  -188,
                  63
                ],
                [
                  -193,
                  65
                ],
                [
                  -198,
                  66
                ],
                [
                  -205,
                  69
                ],
                [
                  -212,
                  71
                ],
                [
                  -217,
                  73
                ],
                [
                  -224,
                  74
                ],
                [
                  -230,
                  76
                ],
                [
                  -237,
                  78
                ],
                [
                  -243,
                  79
                ],
                [
                  -248,
                  81
                ],
                [
                  -254,
                  82
                ],
                [
                  -259,
                  84
                ],
                [
                  -265,
                  86
                ],
                [
                  -270,
                  87
                ],
                [
                  -275,
                  90
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_3",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 0.1,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -1,
                  -9
                ],
                [
                  0,
                  -15
                ],
                [
                  0,
                  -20
                ],
                [
                  -1,
                  -25
                ],
                [
                  -3,
                  -31
                ],
                [
                  -6,
                  -36
                ],
                [
                  -8,
                  -43
                ],
                [
                  -10,
                  -47
                ],
                [
                  -12,
                  -53
                ],
                [
                  -14,
                  -59
                ],
                [
                  -16,
                  -65
                ],
                [
                  -18,
                  -70
                ],
                [
                  -21,
                  -76
                ],
                [
                  -23,
                  -83
                ],
                [
                  -26,
                  -88
                ],
                [
                  -27,
                  -93
                ],
                [
                  -29,
                  -98
                ],
                [
                  -32,
                  -104
                ],
                [
                  -34,
                  -110
                ],
                [
                  -37,
                  -116
                ],
                [
                  -39,
                  -122
                ],
                [
                  -40,
                  -127
                ],
                [
                  -42,
                  -132
                ],
                [
                  -44,
                  -138
                ],
                [
                  -46,
                  -143
                ],
                [
                  -48,
                  -149
                ],
                [
                  -50,
                  -154
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_4",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 0.15,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -7,
                  -10
                ],
                [
                  -13,
                  -13
                ],
                [
                  -18,
                  -16
                ],
                [
                  -23,
                  -18
                ],
                [
                  -31,
                  -22
                ],
                [
                  -35,
                  -25
                ],
                [
                  -42,
                  -28
                ],
                [
                  -50,
                  -33
                ],
                [
                  -59,
                  -40
                ],
                [
                  -68,
                  -46
                ],
                [
                  -73,
                  -50
                ],
                [
                  -77,
                  -53
                ],
                [
                  -85,
                  -58
                ],
                [
                  -89,
                  -62
                ],
                [
                  -95,
                  -65
                ],
                [
                  -101,
                  -69
                ],
                [
                  -106,
                  -73
                ],
                [
                  -114,
                  -79
                ],
                [
                  -119,
                  -82
                ],
                [
                  -124,
                  -85
                ],
                [
                  -130,
                  -90
                ],
                [
                  -135,
                  -93
                ],
                [
                  -141,
                  -98
                ],
                [
                  -147,
                  -101
                ],
                [
                  -151,
                  -105
                ],
                [
                  -157,
                  -108
                ],
                [
                  -161,
                  -112
                ],
                [
                  -167,
                  -116
                ],
                [
                  -175,
                  -122
                ],
                [
                  -182,
                  -127
                ],
                [
                  -189,
                  -132
                ],
                [
                  -196,
                  -138
                ],
                [
                  -203,
                  -142
                ],
                [
                  -207,
                  -145
                ],
                [
                  -212,
                  -148
                ],
                [
                  -218,
                  -152
                ],
                [
                  -223,
                  -155
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_5",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 0.15,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -2,
                  1
                ],
                [
                  -99,
                  -5
                ],
                [
                  -111,
                  -6
                ],
                [
                  -122,
                  -6
                ],
                [
                  -133,
                  -6
                ],
                [
                  -145,
                  -6
                ],
                [
                  -159,
                  -6
                ],
                [
                  -172,
                  -6
                ],
                [
                  -186,
                  -6
                ],
                [
                  -199,
                  -6
                ],
                [
                  -210,
                  -6
                ],
                [
                  -224,
                  -6
                ],
                [
                  -235,
                  -6
                ],
                [
                  -250,
                  -6
                ],
                [
                  -260,
                  -6
                ],
                [
                  -277,
                  -6
                ],
                [
                  -292,
                  -6
                ],
                [
                  -305,
                  -6
                ],
                [
                  -316,
                  -7
                ],
                [
                  -329,
                  -7
                ],
                [
                  -343,
                  -7
                ],
                [
                  -357,
                  -7
                ],
                [
                  -371,
                  -7
                ],
                [
                  -382,
                  -7
                ],
                [
                  -393,
                  -7
                ],
                [
                  -403,
                  -6
                ],
                [
                  -414,
                  -6
                ],
                [
                  -424,
                  -4
                ],
                [
                  -435,
                  -4
                ],
                [
                  -445,
                  -3
                ],
                [
                  -455,
                  -3
                ],
                [
                  -466,
                  -3
                ],
                [
                  -471,
                  -3
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_6",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 0.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  2,
                  9
                ],
                [
                  -2,
                  12
                ],
                [
                  -7,
                  16
                ],
                [
                  -10,
                  19
                ],
                [
                  -16,
                  24
                ],
                [
                  -22,
                  30
                ],
                [
                  -26,
                  33
                ],
                [
                  -31,
                  39
                ],
                [
                  -34,
                  42
                ],
                [
                  -39,
                  48
                ],
                [
                  -43,
                  51
                ],
                [
                  -47,
                  55
                ],
                [
                  -51,
                  58
                ],
                [
                  -57,
                  64
                ],
                [
                  -61,
                  67
                ],
                [
                  -69,
                  74
                ],
                [
                  -76,
                  79
                ],
                [
                  -80,
                  82
                ],
                [
                  -87,
                  88
                ],
                [
                  -92,
                  92
                ],
                [
                  -100,
                  98
                ],
                [
                  -106,
                  103
                ],
                [
                  -110,
                  106
                ],
                [
                  -118,
                  112
                ],
                [
                  -123,
                  116
                ],
                [
                  -130,
                  120
                ],
                [
                  -135,
                  124
                ],
                [
                  -142,
                  129
                ],
                [
                  -148,
                  133
                ],
                [
                  -154,
                  137
                ],
                [
                  -159,
                  140
                ],
                [
                  -165,
                  143
                ],
                [
                  -171,
                  147
                ],
                [
                  -175,
                  149
                ],
                [
                  -181,
                  152
                ],
                [
                  -187,
                  154
                ],
                [
                  -192,
                  156
                ],
                [
                  -200,
                  159
                ],
                [
                  -206,
                  160
                ],
                [
                  -211,
                  162
                ],
                [
                  -217,
                  164
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_7",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 1.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -2,
                  -7
                ],
                [
                  -6,
                  -11
                ],
                [
                  -10,
                  -14
                ],
                [
                  -14,
                  -17
                ],
                [
                  -18,
                  -21
                ],
                [
                  -23,
                  -25
                ],
                [
                  -27,
                  -30
                ],
                [
                  -31,
                  -34
                ],
                [
                  -35,
                  -39
                ],
                [
                  -38,
                  -43
                ],
                [
                  -42,
                  -47
                ],
                [
                  -47,
                  -52
                ],
                [
                  -51,
                  -56
                ],
                [
                  -56,
                  -61
                ],
                [
                  -60,
                  -65
                ],
                [
                  -65,
                  -69
                ],
                [
                  -69,
                  -73
                ],
                [
                  -74,
                  -77
                ],
                [
                  -78,
                  -82
                ],
                [
                  -82,
                  -87
                ],
                [
                  -85,
                  -92
                ],
                [
                  -88,
                  -96
                ],
                [
                  -91,
                  -101
                ],
                [
                  -94,
                  -106
                ],
                [
                  -96,
                  -111
                ],
                [
                  -98,
                  -116
                ],
                [
                  -100,
                  -121
                ],
                [
                  -103,
                  -126
                ],
                [
                  -105,
                  -131
                ],
                [
                  -107,
                  -135
                ],
                [
                  -111,
                  -140
                ],
                [
                  -114,
                  -146
                ],
                [
                  -117,
                  -151
                ],
                [
                  -120,
                  -155
                ],
                [
                  -124,
                  -159
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_8",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 1.25,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -8,
                  1
                ],
                [
                  -14,
                  3
                ],
                [
                  -18,
                  5
                ],
                [
                  -23,
                  7
                ],
                [
                  -29,
                  8
                ],
                [
                  -36,
                  10
                ],
                [
                  -42,
                  12
                ],
                [
                  -49,
                  14
                ],
                [
                  -54,
                  15
                ],
                [
                  -59,
                  17
                ],
                [
                  -64,
                  18
                ],
                [
                  -69,
                  20
                ],
                [
                  -75,
                  22
                ],
                [
                  -81,
                  24
                ],
                [
                  -87,
                  26
                ],
                [
                  -93,
                  28
                ],
                [
                  -99,
                  31
                ],
                [
                  -106,
                  33
                ],
                [
                  -112,
                  35
                ],
                [
                  -119,
                  37
                ],
                [
                  -125,
                  40
                ],
                [
                  -132,
                  42
                ],
                [
                  -138,
                  45
                ],
                [
                  -145,
                  47
                ],
                [
                  -150,
                  49
                ],
                [
                  -156,
                  52
                ],
                [
                  -162,
                  54
                ],
                [
                  -168,
                  56
                ],
                [
                  -174,
                  58
                ],
                [
                  -181,
                  60
                ],
                [
                  -188,
                  63
                ],
                [
                  -193,
                  65
                ],
                [
                  -198,
                  66
                ],
                [
                  -205,
                  69
                ],
                [
                  -212,
                  71
                ],
                [
                  -217,
                  73
                ],
                [
                  -224,
                  74
                ],
                [
                  -230,
                  76
                ],
                [
                  -237,
                  78
                ],
                [
                  -243,
                  79
                ],
                [
                  -248,
                  81
                ],
                [
                  -254,
                  82
                ],
                [
                  -259,
                  84
                ],
                [
                  -265,
                  86
                ],
                [
                  -270,
                  87
                ],
                [
                  -275,
                  90
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_9",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 1.3,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -1,
                  -9
                ],
                [
                  0,
                  -15
                ],
                [
                  0,
                  -20
                ],
                [
                  -1,
                  -25
                ],
                [
                  -3,
                  -31
                ],
                [
                  -6,
                  -36
                ],
                [
                  -8,
                  -43
                ],
                [
                  -10,
                  -47
                ],
                [
                  -12,
                  -53
                ],
                [
                  -14,
                  -59
                ],
                [
                  -16,
                  -65
                ],
                [
                  -18,
                  -70
                ],
                [
                  -21,
                  -76
                ],
                [
                  -23,
                  -83
                ],
                [
                  -26,
                  -88
                ],
                [
                  -27,
                  -93
                ],
                [
                  -29,
                  -98
                ],
                [
                  -32,
                  -104
                ],
                [
                  -34,
                  -110
                ],
                [
                  -37,
                  -116
                ],
                [
                  -39,
                  -122
                ],
                [
                  -40,
                  -127
                ],
                [
                  -42,
                  -132
                ],
                [
                  -44,
                  -138
                ],
                [
                  -46,
                  -143
                ],
                [
                  -48,
                  -149
                ],
                [
                  -50,
                  -154
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_10",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 1.35,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -7,
                  -10
                ],
                [
                  -13,
                  -13
                ],
                [
                  -18,
                  -16
                ],
                [
                  -23,
                  -18
                ],
                [
                  -31,
                  -22
                ],
                [
                  -35,
                  -25
                ],
                [
                  -42,
                  -28
                ],
                [
                  -50,
                  -33
                ],
                [
                  -59,
                  -40
                ],
                [
                  -68,
                  -46
                ],
                [
                  -73,
                  -50
                ],
                [
                  -77,
                  -53
                ],
                [
                  -85,
                  -58
                ],
                [
                  -89,
                  -62
                ],
                [
                  -95,
                  -65
                ],
                [
                  -101,
                  -69
                ],
                [
                  -106,
                  -73
                ],
                [
                  -114,
                  -79
                ],
                [
                  -119,
                  -82
                ],
                [
                  -124,
                  -85
                ],
                [
                  -130,
                  -90
                ],
                [
                  -135,
                  -93
                ],
                [
                  -141,
                  -98
                ],
                [
                  -147,
                  -101
                ],
                [
                  -151,
                  -105
                ],
                [
                  -157,
                  -108
                ],
                [
                  -161,
                  -112
                ],
                [
                  -167,
                  -116
                ],
                [
                  -175,
                  -122
                ],
                [
                  -182,
                  -127
                ],
                [
                  -189,
                  -132
                ],
                [
                  -196,
                  -138
                ],
                [
                  -203,
                  -142
                ],
                [
                  -207,
                  -145
                ],
                [
                  -212,
                  -148
                ],
                [
                  -218,
                  -152
                ],
                [
                  -223,
                  -155
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_11",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 1.35,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -2,
                  1
                ],
                [
                  -99,
                  -5
                ],
                [
                  -111,
                  -6
                ],
                [
                  -122,
                  -6
                ],
                [
                  -133,
                  -6
                ],
                [
                  -145,
                  -6
                ],
                [
                  -159,
                  -6
                ],
                [
                  -172,
                  -6
                ],
                [
                  -186,
                  -6
                ],
                [
                  -199,
                  -6
                ],
                [
                  -210,
                  -6
                ],
                [
                  -224,
                  -6
                ],
                [
                  -235,
                  -6
                ],
                [
                  -250,
                  -6
                ],
                [
                  -260,
                  -6
                ],
                [
                  -277,
                  -6
                ],
                [
                  -292,
                  -6
                ],
                [
                  -305,
                  -6
                ],
                [
                  -316,
                  -7
                ],
                [
                  -329,
                  -7
                ],
                [
                  -343,
                  -7
                ],
                [
                  -357,
                  -7
                ],
                [
                  -371,
                  -7
                ],
                [
                  -382,
                  -7
                ],
                [
                  -393,
                  -7
                ],
                [
                  -403,
                  -6
                ],
                [
                  -414,
                  -6
                ],
                [
                  -424,
                  -4
                ],
                [
                  -435,
                  -4
                ],
                [
                  -445,
                  -3
                ],
                [
                  -455,
                  -3
                ],
                [
                  -466,
                  -3
                ],
                [
                  -471,
                  -3
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_12",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 1.4,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  2,
                  9
                ],
                [
                  -2,
                  12
                ],
                [
                  -7,
                  16
                ],
                [
                  -10,
                  19
                ],
                [
                  -16,
                  24
                ],
                [
                  -22,
                  30
                ],
                [
                  -26,
                  33
                ],
                [
                  -31,
                  39
                ],
                [
                  -34,
                  42
                ],
                [
                  -39,
                  48
                ],
                [
                  -43,
                  51
                ],
                [
                  -47,
                  55
                ],
                [
                  -51,
                  58
                ],
                [
                  -57,
                  64
                ],
                [
                  -61,
                  67
                ],
                [
                  -69,
                  74
                ],
                [
                  -76,
                  79
                ],
                [
                  -80,
                  82
                ],
                [
                  -87,
                  88
                ],
                [
                  -92,
                  92
                ],
                [
                  -100,
                  98
                ],
                [
                  -106,
                  103
                ],
                [
                  -110,
                  106
                ],
                [
                  -118,
                  112
                ],
                [
                  -123,
                  116
                ],
                [
                  -130,
                  120
                ],
                [
                  -135,
                  124
                ],
                [
                  -142,
                  129
                ],
                [
                  -148,
                  133
                ],
                [
                  -154,
                  137
                ],
                [
                  -159,
                  140
                ],
                [
                  -165,
                  143
                ],
                [
                  -171,
                  147
                ],
                [
                  -175,
                  149
                ],
                [
                  -181,
                  152
                ],
                [
                  -187,
                  154
                ],
                [
                  -192,
                  156
                ],
                [
                  -200,
                  159
                ],
                [
                  -206,
                  160
                ],
                [
                  -211,
                  162
                ],
                [
                  -217,
                  164
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_13",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 2.4,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -2,
                  -7
                ],
                [
                  -6,
                  -11
                ],
                [
                  -10,
                  -14
                ],
                [
                  -14,
                  -17
                ],
                [
                  -18,
                  -21
                ],
                [
                  -23,
                  -25
                ],
                [
                  -27,
                  -30
                ],
                [
                  -31,
                  -34
                ],
                [
                  -35,
                  -39
                ],
                [
                  -38,
                  -43
                ],
                [
                  -42,
                  -47
                ],
                [
                  -47,
                  -52
                ],
                [
                  -51,
                  -56
                ],
                [
                  -56,
                  -61
                ],
                [
                  -60,
                  -65
                ],
                [
                  -65,
                  -69
                ],
                [
                  -69,
                  -73
                ],
                [
                  -74,
                  -77
                ],
                [
                  -78,
                  -82
                ],
                [
                  -82,
                  -87
                ],
                [
                  -85,
                  -92
                ],
                [
                  -88,
                  -96
                ],
                [
                  -91,
                  -101
                ],
                [
                  -94,
                  -106
                ],
                [
                  -96,
                  -111
                ],
                [
                  -98,
                  -116
                ],
                [
                  -100,
                  -121
                ],
                [
                  -103,
                  -126
                ],
                [
                  -105,
                  -131
                ],
                [
                  -107,
                  -135
                ],
                [
                  -111,
                  -140
                ],
                [
                  -114,
                  -146
                ],
                [
                  -117,
                  -151
                ],
                [
                  -120,
                  -155
                ],
                [
                  -124,
                  -159
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_14",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 2.45,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -8,
                  1
                ],
                [
                  -14,
                  3
                ],
                [
                  -18,
                  5
                ],
                [
                  -23,
                  7
                ],
                [
                  -29,
                  8
                ],
                [
                  -36,
                  10
                ],
                [
                  -42,
                  12
                ],
                [
                  -49,
                  14
                ],
                [
                  -54,
                  15
                ],
                [
                  -59,
                  17
                ],
                [
                  -64,
                  18
                ],
                [
                  -69,
                  20
                ],
                [
                  -75,
                  22
                ],
                [
                  -81,
                  24
                ],
                [
                  -87,
                  26
                ],
                [
                  -93,
                  28
                ],
                [
                  -99,
                  31
                ],
                [
                  -106,
                  33
                ],
                [
                  -112,
                  35
                ],
                [
                  -119,
                  37
                ],
                [
                  -125,
                  40
                ],
                [
                  -132,
                  42
                ],
                [
                  -138,
                  45
                ],
                [
                  -145,
                  47
                ],
                [
                  -150,
                  49
                ],
                [
                  -156,
                  52
                ],
                [
                  -162,
                  54
                ],
                [
                  -168,
                  56
                ],
                [
                  -174,
                  58
                ],
                [
                  -181,
                  60
                ],
                [
                  -188,
                  63
                ],
                [
                  -193,
                  65
                ],
                [
                  -198,
                  66
                ],
                [
                  -205,
                  69
                ],
                [
                  -212,
                  71
                ],
                [
                  -217,
                  73
                ],
                [
                  -224,
                  74
                ],
                [
                  -230,
                  76
                ],
                [
                  -237,
                  78
                ],
                [
                  -243,
                  79
                ],
                [
                  -248,
                  81
                ],
                [
                  -254,
                  82
                ],
                [
                  -259,
                  84
                ],
                [
                  -265,
                  86
                ],
                [
                  -270,
                  87
                ],
                [
                  -275,
                  90
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_15",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 2.5,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -1,
                  -9
                ],
                [
                  0,
                  -15
                ],
                [
                  0,
                  -20
                ],
                [
                  -1,
                  -25
                ],
                [
                  -3,
                  -31
                ],
                [
                  -6,
                  -36
                ],
                [
                  -8,
                  -43
                ],
                [
                  -10,
                  -47
                ],
                [
                  -12,
                  -53
                ],
                [
                  -14,
                  -59
                ],
                [
                  -16,
                  -65
                ],
                [
                  -18,
                  -70
                ],
                [
                  -21,
                  -76
                ],
                [
                  -23,
                  -83
                ],
                [
                  -26,
                  -88
                ],
                [
                  -27,
                  -93
                ],
                [
                  -29,
                  -98
                ],
                [
                  -32,
                  -104
                ],
                [
                  -34,
                  -110
                ],
                [
                  -37,
                  -116
                ],
                [
                  -39,
                  -122
                ],
                [
                  -40,
                  -127
                ],
                [
                  -42,
                  -132
                ],
                [
                  -44,
                  -138
                ],
                [
                  -46,
                  -143
                ],
                [
                  -48,
                  -149
                ],
                [
                  -50,
                  -154
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_16",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 2.55,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -7,
                  -10
                ],
                [
                  -13,
                  -13
                ],
                [
                  -18,
                  -16
                ],
                [
                  -23,
                  -18
                ],
                [
                  -31,
                  -22
                ],
                [
                  -35,
                  -25
                ],
                [
                  -42,
                  -28
                ],
                [
                  -50,
                  -33
                ],
                [
                  -59,
                  -40
                ],
                [
                  -68,
                  -46
                ],
                [
                  -73,
                  -50
                ],
                [
                  -77,
                  -53
                ],
                [
                  -85,
                  -58
                ],
                [
                  -89,
                  -62
                ],
                [
                  -95,
                  -65
                ],
                [
                  -101,
                  -69
                ],
                [
                  -106,
                  -73
                ],
                [
                  -114,
                  -79
                ],
                [
                  -119,
                  -82
                ],
                [
                  -124,
                  -85
                ],
                [
                  -130,
                  -90
                ],
                [
                  -135,
                  -93
                ],
                [
                  -141,
                  -98
                ],
                [
                  -147,
                  -101
                ],
                [
                  -151,
                  -105
                ],
                [
                  -157,
                  -108
                ],
                [
                  -161,
                  -112
                ],
                [
                  -167,
                  -116
                ],
                [
                  -175,
                  -122
                ],
                [
                  -182,
                  -127
                ],
                [
                  -189,
                  -132
                ],
                [
                  -196,
                  -138
                ],
                [
                  -203,
                  -142
                ],
                [
                  -207,
                  -145
                ],
                [
                  -212,
                  -148
                ],
                [
                  -218,
                  -152
                ],
                [
                  -223,
                  -155
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_17",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 2.55,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -2,
                  1
                ],
                [
                  -99,
                  -5
                ],
                [
                  -111,
                  -6
                ],
                [
                  -122,
                  -6
                ],
                [
                  -133,
                  -6
                ],
                [
                  -145,
                  -6
                ],
                [
                  -159,
                  -6
                ],
                [
                  -172,
                  -6
                ],
                [
                  -186,
                  -6
                ],
                [
                  -199,
                  -6
                ],
                [
                  -210,
                  -6
                ],
                [
                  -224,
                  -6
                ],
                [
                  -235,
                  -6
                ],
                [
                  -250,
                  -6
                ],
                [
                  -260,
                  -6
                ],
                [
                  -277,
                  -6
                ],
                [
                  -292,
                  -6
                ],
                [
                  -305,
                  -6
                ],
                [
                  -316,
                  -7
                ],
                [
                  -329,
                  -7
                ],
                [
                  -343,
                  -7
                ],
                [
                  -357,
                  -7
                ],
                [
                  -371,
                  -7
                ],
                [
                  -382,
                  -7
                ],
                [
                  -393,
                  -7
                ],
                [
                  -403,
                  -6
                ],
                [
                  -414,
                  -6
                ],
                [
                  -424,
                  -4
                ],
                [
                  -435,
                  -4
                ],
                [
                  -445,
                  -3
                ],
                [
                  -455,
                  -3
                ],
                [
                  -466,
                  -3
                ],
                [
                  -471,
                  -3
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_18",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 2.6,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  2,
                  9
                ],
                [
                  -2,
                  12
                ],
                [
                  -7,
                  16
                ],
                [
                  -10,
                  19
                ],
                [
                  -16,
                  24
                ],
                [
                  -22,
                  30
                ],
                [
                  -26,
                  33
                ],
                [
                  -31,
                  39
                ],
                [
                  -34,
                  42
                ],
                [
                  -39,
                  48
                ],
                [
                  -43,
                  51
                ],
                [
                  -47,
                  55
                ],
                [
                  -51,
                  58
                ],
                [
                  -57,
                  64
                ],
                [
                  -61,
                  67
                ],
                [
                  -69,
                  74
                ],
                [
                  -76,
                  79
                ],
                [
                  -80,
                  82
                ],
                [
                  -87,
                  88
                ],
                [
                  -92,
                  92
                ],
                [
                  -100,
                  98
                ],
                [
                  -106,
                  103
                ],
                [
                  -110,
                  106
                ],
                [
                  -118,
                  112
                ],
                [
                  -123,
                  116
                ],
                [
                  -130,
                  120
                ],
                [
                  -135,
                  124
                ],
                [
                  -142,
                  129
                ],
                [
                  -148,
                  133
                ],
                [
                  -154,
                  137
                ],
                [
                  -159,
                  140
                ],
                [
                  -165,
                  143
                ],
                [
                  -171,
                  147
                ],
                [
                  -175,
                  149
                ],
                [
                  -181,
                  152
                ],
                [
                  -187,
                  154
                ],
                [
                  -192,
                  156
                ],
                [
                  -200,
                  159
                ],
                [
                  -206,
                  160
                ],
                [
                  -211,
                  162
                ],
                [
                  -217,
                  164
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_19",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 3.6,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -2,
                  -7
                ],
                [
                  -6,
                  -11
                ],
                [
                  -10,
                  -14
                ],
                [
                  -14,
                  -17
                ],
                [
                  -18,
                  -21
                ],
                [
                  -23,
                  -25
                ],
                [
                  -27,
                  -30
                ],
                [
                  -31,
                  -34
                ],
                [
                  -35,
                  -39
                ],
                [
                  -38,
                  -43
                ],
                [
                  -42,
                  -47
                ],
                [
                  -47,
                  -52
                ],
                [
                  -51,
                  -56
                ],
                [
                  -56,
                  -61
                ],
                [
                  -60,
                  -65
                ],
                [
                  -65,
                  -69
                ],
                [
                  -69,
                  -73
                ],
                [
                  -74,
                  -77
                ],
                [
                  -78,
                  -82
                ],
                [
                  -82,
                  -87
                ],
                [
                  -85,
                  -92
                ],
                [
                  -88,
                  -96
                ],
                [
                  -91,
                  -101
                ],
                [
                  -94,
                  -106
                ],
                [
                  -96,
                  -111
                ],
                [
                  -98,
                  -116
                ],
                [
                  -100,
                  -121
                ],
                [
                  -103,
                  -126
                ],
                [
                  -105,
                  -131
                ],
                [
                  -107,
                  -135
                ],
                [
                  -111,
                  -140
                ],
                [
                  -114,
                  -146
                ],
                [
                  -117,
                  -151
                ],
                [
                  -120,
                  -155
                ],
                [
                  -124,
                  -159
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_20",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 3.65,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -8,
                  1
                ],
                [
                  -14,
                  3
                ],
                [
                  -18,
                  5
                ],
                [
                  -23,
                  7
                ],
                [
                  -29,
                  8
                ],
                [
                  -36,
                  10
                ],
                [
                  -42,
                  12
                ],
                [
                  -49,
                  14
                ],
                [
                  -54,
                  15
                ],
                [
                  -59,
                  17
                ],
                [
                  -64,
                  18
                ],
                [
                  -69,
                  20
                ],
                [
                  -75,
                  22
                ],
                [
                  -81,
                  24
                ],
                [
                  -87,
                  26
                ],
                [
                  -93,
                  28
                ],
                [
                  -99,
                  31
                ],
                [
                  -106,
                  33
                ],
                [
                  -112,
                  35
                ],
                [
                  -119,
                  37
                ],
                [
                  -125,
                  40
                ],
                [
                  -132,
                  42
                ],
                [
                  -138,
                  45
                ],
                [
                  -145,
                  47
                ],
                [
                  -150,
                  49
                ],
                [
                  -156,
                  52
                ],
                [
                  -162,
                  54
                ],
                [
                  -168,
                  56
                ],
                [
                  -174,
                  58
                ],
                [
                  -181,
                  60
                ],
                [
                  -188,
                  63
                ],
                [
                  -193,
                  65
                ],
                [
                  -198,
                  66
                ],
                [
                  -205,
                  69
                ],
                [
                  -212,
                  71
                ],
                [
                  -217,
                  73
                ],
                [
                  -224,
                  74
                ],
                [
                  -230,
                  76
                ],
                [
                  -237,
                  78
                ],
                [
                  -243,
                  79
                ],
                [
                  -248,
                  81
                ],
                [
                  -254,
                  82
                ],
                [
                  -259,
                  84
                ],
                [
                  -265,
                  86
                ],
                [
                  -270,
                  87
                ],
                [
                  -275,
                  90
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_21",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 3.7,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -1,
                  -9
                ],
                [
                  0,
                  -15
                ],
                [
                  0,
                  -20
                ],
                [
                  -1,
                  -25
                ],
                [
                  -3,
                  -31
                ],
                [
                  -6,
                  -36
                ],
                [
                  -8,
                  -43
                ],
                [
                  -10,
                  -47
                ],
                [
                  -12,
                  -53
                ],
                [
                  -14,
                  -59
                ],
                [
                  -16,
                  -65
                ],
                [
                  -18,
                  -70
                ],
                [
                  -21,
                  -76
                ],
                [
                  -23,
                  -83
                ],
                [
                  -26,
                  -88
                ],
                [
                  -27,
                  -93
                ],
                [
                  -29,
                  -98
                ],
                [
                  -32,
                  -104
                ],
                [
                  -34,
                  -110
                ],
                [
                  -37,
                  -116
                ],
                [
                  -39,
                  -122
                ],
                [
                  -40,
                  -127
                ],
                [
                  -42,
                  -132
                ],
                [
                  -44,
                  -138
                ],
                [
                  -46,
                  -143
                ],
                [
                  -48,
                  -149
                ],
                [
                  -50,
                  -154
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_22",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 3.75,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -7,
                  -10
                ],
                [
                  -13,
                  -13
                ],
                [
                  -18,
                  -16
                ],
                [
                  -23,
                  -18
                ],
                [
                  -31,
                  -22
                ],
                [
                  -35,
                  -25
                ],
                [
                  -42,
                  -28
                ],
                [
                  -50,
                  -33
                ],
                [
                  -59,
                  -40
                ],
                [
                  -68,
                  -46
                ],
                [
                  -73,
                  -50
                ],
                [
                  -77,
                  -53
                ],
                [
                  -85,
                  -58
                ],
                [
                  -89,
                  -62
                ],
                [
                  -95,
                  -65
                ],
                [
                  -101,
                  -69
                ],
                [
                  -106,
                  -73
                ],
                [
                  -114,
                  -79
                ],
                [
                  -119,
                  -82
                ],
                [
                  -124,
                  -85
                ],
                [
                  -130,
                  -90
                ],
                [
                  -135,
                  -93
                ],
                [
                  -141,
                  -98
                ],
                [
                  -147,
                  -101
                ],
                [
                  -151,
                  -105
                ],
                [
                  -157,
                  -108
                ],
                [
                  -161,
                  -112
                ],
                [
                  -167,
                  -116
                ],
                [
                  -175,
                  -122
                ],
                [
                  -182,
                  -127
                ],
                [
                  -189,
                  -132
                ],
                [
                  -196,
                  -138
                ],
                [
                  -203,
                  -142
                ],
                [
                  -207,
                  -145
                ],
                [
                  -212,
                  -148
                ],
                [
                  -218,
                  -152
                ],
                [
                  -223,
                  -155
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_23",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 3.75,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -2,
                  1
                ],
                [
                  -99,
                  -5
                ],
                [
                  -111,
                  -6
                ],
                [
                  -122,
                  -6
                ],
                [
                  -133,
                  -6
                ],
                [
                  -145,
                  -6
                ],
                [
                  -159,
                  -6
                ],
                [
                  -172,
                  -6
                ],
                [
                  -186,
                  -6
                ],
                [
                  -199,
                  -6
                ],
                [
                  -210,
                  -6
                ],
                [
                  -224,
                  -6
                ],
                [
                  -235,
                  -6
                ],
                [
                  -250,
                  -6
                ],
                [
                  -260,
                  -6
                ],
                [
                  -277,
                  -6
                ],
                [
                  -292,
                  -6
                ],
                [
                  -305,
                  -6
                ],
                [
                  -316,
                  -7
                ],
                [
                  -329,
                  -7
                ],
                [
                  -343,
                  -7
                ],
                [
                  -357,
                  -7
                ],
                [
                  -371,
                  -7
                ],
                [
                  -382,
                  -7
                ],
                [
                  -393,
                  -7
                ],
                [
                  -403,
                  -6
                ],
                [
                  -414,
                  -6
                ],
                [
                  -424,
                  -4
                ],
                [
                  -435,
                  -4
                ],
                [
                  -445,
                  -3
                ],
                [
                  -455,
                  -3
                ],
                [
                  -466,
                  -3
                ],
                [
                  -471,
                  -3
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_24",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 3.8,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  2,
                  9
                ],
                [
                  -2,
                  12
                ],
                [
                  -7,
                  16
                ],
                [
                  -10,
                  19
                ],
                [
                  -16,
                  24
                ],
                [
                  -22,
                  30
                ],
                [
                  -26,
                  33
                ],
                [
                  -31,
                  39
                ],
                [
                  -34,
                  42
                ],
                [
                  -39,
                  48
                ],
                [
                  -43,
                  51
                ],
                [
                  -47,
                  55
                ],
                [
                  -51,
                  58
                ],
                [
                  -57,
                  64
                ],
                [
                  -61,
                  67
                ],
                [
                  -69,
                  74
                ],
                [
                  -76,
                  79
                ],
                [
                  -80,
                  82
                ],
                [
                  -87,
                  88
                ],
                [
                  -92,
                  92
                ],
                [
                  -100,
                  98
                ],
                [
                  -106,
                  103
                ],
                [
                  -110,
                  106
                ],
                [
                  -118,
                  112
                ],
                [
                  -123,
                  116
                ],
                [
                  -130,
                  120
                ],
                [
                  -135,
                  124
                ],
                [
                  -142,
                  129
                ],
                [
                  -148,
                  133
                ],
                [
                  -154,
                  137
                ],
                [
                  -159,
                  140
                ],
                [
                  -165,
                  143
                ],
                [
                  -171,
                  147
                ],
                [
                  -175,
                  149
                ],
                [
                  -181,
                  152
                ],
                [
                  -187,
                  154
                ],
                [
                  -192,
                  156
                ],
                [
                  -200,
                  159
                ],
                [
                  -206,
                  160
                ],
                [
                  -211,
                  162
                ],
                [
                  -217,
                  164
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_25",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 4.8,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -2,
                  -7
                ],
                [
                  -6,
                  -11
                ],
                [
                  -10,
                  -14
                ],
                [
                  -14,
                  -17
                ],
                [
                  -18,
                  -21
                ],
                [
                  -23,
                  -25
                ],
                [
                  -27,
                  -30
                ],
                [
                  -31,
                  -34
                ],
                [
                  -35,
                  -39
                ],
                [
                  -38,
                  -43
                ],
                [
                  -42,
                  -47
                ],
                [
                  -47,
                  -52
                ],
                [
                  -51,
                  -56
                ],
                [
                  -56,
                  -61
                ],
                [
                  -60,
                  -65
                ],
                [
                  -65,
                  -69
                ],
                [
                  -69,
                  -73
                ],
                [
                  -74,
                  -77
                ],
                [
                  -78,
                  -82
                ],
                [
                  -82,
                  -87
                ],
                [
                  -85,
                  -92
                ],
                [
                  -88,
                  -96
                ],
                [
                  -91,
                  -101
                ],
                [
                  -94,
                  -106
                ],
                [
                  -96,
                  -111
                ],
                [
                  -98,
                  -116
                ],
                [
                  -100,
                  -121
                ],
                [
                  -103,
                  -126
                ],
                [
                  -105,
                  -131
                ],
                [
                  -107,
                  -135
                ],
                [
                  -111,
                  -140
                ],
                [
                  -114,
                  -146
                ],
                [
                  -117,
                  -151
                ],
                [
                  -120,
                  -155
                ],
                [
                  -124,
                  -159
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_26",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 4.85,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -8,
                  1
                ],
                [
                  -14,
                  3
                ],
                [
                  -18,
                  5
                ],
                [
                  -23,
                  7
                ],
                [
                  -29,
                  8
                ],
                [
                  -36,
                  10
                ],
                [
                  -42,
                  12
                ],
                [
                  -49,
                  14
                ],
                [
                  -54,
                  15
                ],
                [
                  -59,
                  17
                ],
                [
                  -64,
                  18
                ],
                [
                  -69,
                  20
                ],
                [
                  -75,
                  22
                ],
                [
                  -81,
                  24
                ],
                [
                  -87,
                  26
                ],
                [
                  -93,
                  28
                ],
                [
                  -99,
                  31
                ],
                [
                  -106,
                  33
                ],
                [
                  -112,
                  35
                ],
                [
                  -119,
                  37
                ],
                [
                  -125,
                  40
                ],
                [
                  -132,
                  42
                ],
                [
                  -138,
                  45
                ],
                [
                  -145,
                  47
                ],
                [
                  -150,
                  49
                ],
                [
                  -156,
                  52
                ],
                [
                  -162,
                  54
                ],
                [
                  -168,
                  56
                ],
                [
                  -174,
                  58
                ],
                [
                  -181,
                  60
                ],
                [
                  -188,
                  63
                ],
                [
                  -193,
                  65
                ],
                [
                  -198,
                  66
                ],
                [
                  -205,
                  69
                ],
                [
                  -212,
                  71
                ],
                [
                  -217,
                  73
                ],
                [
                  -224,
                  74
                ],
                [
                  -230,
                  76
                ],
                [
                  -237,
                  78
                ],
                [
                  -243,
                  79
                ],
                [
                  -248,
                  81
                ],
                [
                  -254,
                  82
                ],
                [
                  -259,
                  84
                ],
                [
                  -265,
                  86
                ],
                [
                  -270,
                  87
                ],
                [
                  -275,
                  90
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_27",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 4.9,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -1,
                  -9
                ],
                [
                  0,
                  -15
                ],
                [
                  0,
                  -20
                ],
                [
                  -1,
                  -25
                ],
                [
                  -3,
                  -31
                ],
                [
                  -6,
                  -36
                ],
                [
                  -8,
                  -43
                ],
                [
                  -10,
                  -47
                ],
                [
                  -12,
                  -53
                ],
                [
                  -14,
                  -59
                ],
                [
                  -16,
                  -65
                ],
                [
                  -18,
                  -70
                ],
                [
                  -21,
                  -76
                ],
                [
                  -23,
                  -83
                ],
                [
                  -26,
                  -88
                ],
                [
                  -27,
                  -93
                ],
                [
                  -29,
                  -98
                ],
                [
                  -32,
                  -104
                ],
                [
                  -34,
                  -110
                ],
                [
                  -37,
                  -116
                ],
                [
                  -39,
                  -122
                ],
                [
                  -40,
                  -127
                ],
                [
                  -42,
                  -132
                ],
                [
                  -44,
                  -138
                ],
                [
                  -46,
                  -143
                ],
                [
                  -48,
                  -149
                ],
                [
                  -50,
                  -154
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_28",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 4.95,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -7,
                  -10
                ],
                [
                  -13,
                  -13
                ],
                [
                  -18,
                  -16
                ],
                [
                  -23,
                  -18
                ],
                [
                  -31,
                  -22
                ],
                [
                  -35,
                  -25
                ],
                [
                  -42,
                  -28
                ],
                [
                  -50,
                  -33
                ],
                [
                  -59,
                  -40
                ],
                [
                  -68,
                  -46
                ],
                [
                  -73,
                  -50
                ],
                [
                  -77,
                  -53
                ],
                [
                  -85,
                  -58
                ],
                [
                  -89,
                  -62
                ],
                [
                  -95,
                  -65
                ],
                [
                  -101,
                  -69
                ],
                [
                  -106,
                  -73
                ],
                [
                  -114,
                  -79
                ],
                [
                  -119,
                  -82
                ],
                [
                  -124,
                  -85
                ],
                [
                  -130,
                  -90
                ],
                [
                  -135,
                  -93
                ],
                [
                  -141,
                  -98
                ],
                [
                  -147,
                  -101
                ],
                [
                  -151,
                  -105
                ],
                [
                  -157,
                  -108
                ],
                [
                  -161,
                  -112
                ],
                [
                  -167,
                  -116
                ],
                [
                  -175,
                  -122
                ],
                [
                  -182,
                  -127
                ],
                [
                  -189,
                  -132
                ],
                [
                  -196,
                  -138
                ],
                [
                  -203,
                  -142
                ],
                [
                  -207,
                  -145
                ],
                [
                  -212,
                  -148
                ],
                [
                  -218,
                  -152
                ],
                [
                  -223,
                  -155
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_29",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 4.95,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -2,
                  1
                ],
                [
                  -99,
                  -5
                ],
                [
                  -111,
                  -6
                ],
                [
                  -122,
                  -6
                ],
                [
                  -133,
                  -6
                ],
                [
                  -145,
                  -6
                ],
                [
                  -159,
                  -6
                ],
                [
                  -172,
                  -6
                ],
                [
                  -186,
                  -6
                ],
                [
                  -199,
                  -6
                ],
                [
                  -210,
                  -6
                ],
                [
                  -224,
                  -6
                ],
                [
                  -235,
                  -6
                ],
                [
                  -250,
                  -6
                ],
                [
                  -260,
                  -6
                ],
                [
                  -277,
                  -6
                ],
                [
                  -292,
                  -6
                ],
                [
                  -305,
                  -6
                ],
                [
                  -316,
                  -7
                ],
                [
                  -329,
                  -7
                ],
                [
                  -343,
                  -7
                ],
                [
                  -357,
                  -7
                ],
                [
                  -371,
                  -7
                ],
                [
                  -382,
                  -7
                ],
                [
                  -393,
                  -7
                ],
                [
                  -403,
                  -6
                ],
                [
                  -414,
                  -6
                ],
                [
                  -424,
                  -4
                ],
                [
                  -435,
                  -4
                ],
                [
                  -445,
                  -3
                ],
                [
                  -455,
                  -3
                ],
                [
                  -466,
                  -3
                ],
                [
                  -471,
                  -3
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_30",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 5,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  2,
                  9
                ],
                [
                  -2,
                  12
                ],
                [
                  -7,
                  16
                ],
                [
                  -10,
                  19
                ],
                [
                  -16,
                  24
                ],
                [
                  -22,
                  30
                ],
                [
                  -26,
                  33
                ],
                [
                  -31,
                  39
                ],
                [
                  -34,
                  42
                ],
                [
                  -39,
                  48
                ],
                [
                  -43,
                  51
                ],
                [
                  -47,
                  55
                ],
                [
                  -51,
                  58
                ],
                [
                  -57,
                  64
                ],
                [
                  -61,
                  67
                ],
                [
                  -69,
                  74
                ],
                [
                  -76,
                  79
                ],
                [
                  -80,
                  82
                ],
                [
                  -87,
                  88
                ],
                [
                  -92,
                  92
                ],
                [
                  -100,
                  98
                ],
                [
                  -106,
                  103
                ],
                [
                  -110,
                  106
                ],
                [
                  -118,
                  112
                ],
                [
                  -123,
                  116
                ],
                [
                  -130,
                  120
                ],
                [
                  -135,
                  124
                ],
                [
                  -142,
                  129
                ],
                [
                  -148,
                  133
                ],
                [
                  -154,
                  137
                ],
                [
                  -159,
                  140
                ],
                [
                  -165,
                  143
                ],
                [
                  -171,
                  147
                ],
                [
                  -175,
                  149
                ],
                [
                  -181,
                  152
                ],
                [
                  -187,
                  154
                ],
                [
                  -192,
                  156
                ],
                [
                  -200,
                  159
                ],
                [
                  -206,
                  160
                ],
                [
                  -211,
                  162
                ],
                [
                  -217,
                  164
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_31",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 6,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -2,
                  -7
                ],
                [
                  -6,
                  -11
                ],
                [
                  -10,
                  -14
                ],
                [
                  -14,
                  -17
                ],
                [
                  -18,
                  -21
                ],
                [
                  -23,
                  -25
                ],
                [
                  -27,
                  -30
                ],
                [
                  -31,
                  -34
                ],
                [
                  -35,
                  -39
                ],
                [
                  -38,
                  -43
                ],
                [
                  -42,
                  -47
                ],
                [
                  -47,
                  -52
                ],
                [
                  -51,
                  -56
                ],
                [
                  -56,
                  -61
                ],
                [
                  -60,
                  -65
                ],
                [
                  -65,
                  -69
                ],
                [
                  -69,
                  -73
                ],
                [
                  -74,
                  -77
                ],
                [
                  -78,
                  -82
                ],
                [
                  -82,
                  -87
                ],
                [
                  -85,
                  -92
                ],
                [
                  -88,
                  -96
                ],
                [
                  -91,
                  -101
                ],
                [
                  -94,
                  -106
                ],
                [
                  -96,
                  -111
                ],
                [
                  -98,
                  -116
                ],
                [
                  -100,
                  -121
                ],
                [
                  -103,
                  -126
                ],
                [
                  -105,
                  -131
                ],
                [
                  -107,
                  -135
                ],
                [
                  -111,
                  -140
                ],
                [
                  -114,
                  -146
                ],
                [
                  -117,
                  -151
                ],
                [
                  -120,
                  -155
                ],
                [
                  -124,
                  -159
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_32",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 6.05,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -8,
                  1
                ],
                [
                  -14,
                  3
                ],
                [
                  -18,
                  5
                ],
                [
                  -23,
                  7
                ],
                [
                  -29,
                  8
                ],
                [
                  -36,
                  10
                ],
                [
                  -42,
                  12
                ],
                [
                  -49,
                  14
                ],
                [
                  -54,
                  15
                ],
                [
                  -59,
                  17
                ],
                [
                  -64,
                  18
                ],
                [
                  -69,
                  20
                ],
                [
                  -75,
                  22
                ],
                [
                  -81,
                  24
                ],
                [
                  -87,
                  26
                ],
                [
                  -93,
                  28
                ],
                [
                  -99,
                  31
                ],
                [
                  -106,
                  33
                ],
                [
                  -112,
                  35
                ],
                [
                  -119,
                  37
                ],
                [
                  -125,
                  40
                ],
                [
                  -132,
                  42
                ],
                [
                  -138,
                  45
                ],
                [
                  -145,
                  47
                ],
                [
                  -150,
                  49
                ],
                [
                  -156,
                  52
                ],
                [
                  -162,
                  54
                ],
                [
                  -168,
                  56
                ],
                [
                  -174,
                  58
                ],
                [
                  -181,
                  60
                ],
                [
                  -188,
                  63
                ],
                [
                  -193,
                  65
                ],
                [
                  -198,
                  66
                ],
                [
                  -205,
                  69
                ],
                [
                  -212,
                  71
                ],
                [
                  -217,
                  73
                ],
                [
                  -224,
                  74
                ],
                [
                  -230,
                  76
                ],
                [
                  -237,
                  78
                ],
                [
                  -243,
                  79
                ],
                [
                  -248,
                  81
                ],
                [
                  -254,
                  82
                ],
                [
                  -259,
                  84
                ],
                [
                  -265,
                  86
                ],
                [
                  -270,
                  87
                ],
                [
                  -275,
                  90
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_33",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 6.1,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -1,
                  -9
                ],
                [
                  0,
                  -15
                ],
                [
                  0,
                  -20
                ],
                [
                  -1,
                  -25
                ],
                [
                  -3,
                  -31
                ],
                [
                  -6,
                  -36
                ],
                [
                  -8,
                  -43
                ],
                [
                  -10,
                  -47
                ],
                [
                  -12,
                  -53
                ],
                [
                  -14,
                  -59
                ],
                [
                  -16,
                  -65
                ],
                [
                  -18,
                  -70
                ],
                [
                  -21,
                  -76
                ],
                [
                  -23,
                  -83
                ],
                [
                  -26,
                  -88
                ],
                [
                  -27,
                  -93
                ],
                [
                  -29,
                  -98
                ],
                [
                  -32,
                  -104
                ],
                [
                  -34,
                  -110
                ],
                [
                  -37,
                  -116
                ],
                [
                  -39,
                  -122
                ],
                [
                  -40,
                  -127
                ],
                [
                  -42,
                  -132
                ],
                [
                  -44,
                  -138
                ],
                [
                  -46,
                  -143
                ],
                [
                  -48,
                  -149
                ],
                [
                  -50,
                  -154
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_34",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 6.15,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -7,
                  -10
                ],
                [
                  -13,
                  -13
                ],
                [
                  -18,
                  -16
                ],
                [
                  -23,
                  -18
                ],
                [
                  -31,
                  -22
                ],
                [
                  -35,
                  -25
                ],
                [
                  -42,
                  -28
                ],
                [
                  -50,
                  -33
                ],
                [
                  -59,
                  -40
                ],
                [
                  -68,
                  -46
                ],
                [
                  -73,
                  -50
                ],
                [
                  -77,
                  -53
                ],
                [
                  -85,
                  -58
                ],
                [
                  -89,
                  -62
                ],
                [
                  -95,
                  -65
                ],
                [
                  -101,
                  -69
                ],
                [
                  -106,
                  -73
                ],
                [
                  -114,
                  -79
                ],
                [
                  -119,
                  -82
                ],
                [
                  -124,
                  -85
                ],
                [
                  -130,
                  -90
                ],
                [
                  -135,
                  -93
                ],
                [
                  -141,
                  -98
                ],
                [
                  -147,
                  -101
                ],
                [
                  -151,
                  -105
                ],
                [
                  -157,
                  -108
                ],
                [
                  -161,
                  -112
                ],
                [
                  -167,
                  -116
                ],
                [
                  -175,
                  -122
                ],
                [
                  -182,
                  -127
                ],
                [
                  -189,
                  -132
                ],
                [
                  -196,
                  -138
                ],
                [
                  -203,
                  -142
                ],
                [
                  -207,
                  -145
                ],
                [
                  -212,
                  -148
                ],
                [
                  -218,
                  -152
                ],
                [
                  -223,
                  -155
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_35",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 6.15,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -2,
                  1
                ],
                [
                  -99,
                  -5
                ],
                [
                  -111,
                  -6
                ],
                [
                  -122,
                  -6
                ],
                [
                  -133,
                  -6
                ],
                [
                  -145,
                  -6
                ],
                [
                  -159,
                  -6
                ],
                [
                  -172,
                  -6
                ],
                [
                  -186,
                  -6
                ],
                [
                  -199,
                  -6
                ],
                [
                  -210,
                  -6
                ],
                [
                  -224,
                  -6
                ],
                [
                  -235,
                  -6
                ],
                [
                  -250,
                  -6
                ],
                [
                  -260,
                  -6
                ],
                [
                  -277,
                  -6
                ],
                [
                  -292,
                  -6
                ],
                [
                  -305,
                  -6
                ],
                [
                  -316,
                  -7
                ],
                [
                  -329,
                  -7
                ],
                [
                  -343,
                  -7
                ],
                [
                  -357,
                  -7
                ],
                [
                  -371,
                  -7
                ],
                [
                  -382,
                  -7
                ],
                [
                  -393,
                  -7
                ],
                [
                  -403,
                  -6
                ],
                [
                  -414,
                  -6
                ],
                [
                  -424,
                  -4
                ],
                [
                  -435,
                  -4
                ],
                [
                  -445,
                  -3
                ],
                [
                  -455,
                  -3
                ],
                [
                  -466,
                  -3
                ],
                [
                  -471,
                  -3
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_a_2_36",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 6.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  2,
                  9
                ],
                [
                  -2,
                  12
                ],
                [
                  -7,
                  16
                ],
                [
                  -10,
                  19
                ],
                [
                  -16,
                  24
                ],
                [
                  -22,
                  30
                ],
                [
                  -26,
                  33
                ],
                [
                  -31,
                  39
                ],
                [
                  -34,
                  42
                ],
                [
                  -39,
                  48
                ],
                [
                  -43,
                  51
                ],
                [
                  -47,
                  55
                ],
                [
                  -51,
                  58
                ],
                [
                  -57,
                  64
                ],
                [
                  -61,
                  67
                ],
                [
                  -69,
                  74
                ],
                [
                  -76,
                  79
                ],
                [
                  -80,
                  82
                ],
                [
                  -87,
                  88
                ],
                [
                  -92,
                  92
                ],
                [
                  -100,
                  98
                ],
                [
                  -106,
                  103
                ],
                [
                  -110,
                  106
                ],
                [
                  -118,
                  112
                ],
                [
                  -123,
                  116
                ],
                [
                  -130,
                  120
                ],
                [
                  -135,
                  124
                ],
                [
                  -142,
                  129
                ],
                [
                  -148,
                  133
                ],
                [
                  -154,
                  137
                ],
                [
                  -159,
                  140
                ],
                [
                  -165,
                  143
                ],
                [
                  -171,
                  147
                ],
                [
                  -175,
                  149
                ],
                [
                  -181,
                  152
                ],
                [
                  -187,
                  154
                ],
                [
                  -192,
                  156
                ],
                [
                  -200,
                  159
                ],
                [
                  -206,
                  160
                ],
                [
                  -211,
                  162
                ],
                [
                  -217,
                  164
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            }
          ]
        },
        {
          "id": "pat_slime_a_3",
          "name": "第 3 段",
          "nameLocked": false,
          "note": "导入自 slime_a 的第 2 段",
          "color": "#e64d4d",
          "boss": {
            "x": 196,
            "y": 57
          },
          "once": false,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_slime_a_3_1",
              "name": "锁定弹",
              "type": "snipe",
              "enabled": true,
              "start": 0.75,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 250,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": false,
              "size": 6.5,
              "color": "#e64d4d",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            }
          ]
        }
      ]
    },
    {
      "id": "enc_slime_b",
      "name": "普通兵 · 乙",
      "kind": "mob",
      "theme": "#59a6f2",
      "note": "",
      "godot": {
        "id": "slime_b",
        "name": "普通兵 · 乙",
        "kind": "normal",
        "accent": "#59a6f2",
        "accentExact": {
          "r": 0.349,
          "g": 0.651,
          "b": 0.949,
          "a": 1
        },
        "hp": 56,
        "mode": "loop",
        "afterPlayerTurn": "boss_swap",
        "field": "res://scenes/battle.tscn",
        "requires": [],
        "rounds": [
          [
            0
          ],
          [
            1
          ]
        ],
        "roundOnce": [
          false,
          false
        ],
        "roundModes": [
          "",
          ""
        ],
        "roundOnceDefined": false,
        "roundModesDefined": false,
        "stats": {}
      },
      "patterns": [
        {
          "id": "pat_slime_b_1",
          "name": "第 1 段",
          "nameLocked": false,
          "note": "导入自 slime_b 的第 1 段",
          "color": "#59a6f2",
          "boss": {
            "x": 520,
            "y": 180
          },
          "once": false,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_slime_b_1_1",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 0.3,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#59a6f2",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_slime_b_1_2",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 1.2,
              "duration": 0.05,
              "interval": 1,
              "count": 5,
              "arc": 70,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#59a6f2",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_slime_b_1_3",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 2.4,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#59a6f2",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "pierce": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            }
          ]
        },
        {
          "id": "pat_slime_b_2",
          "name": "第 2 段",
          "nameLocked": false,
          "note": "导入自 slime_b 的第 2 段",
          "color": "#59a6f2",
          "boss": {
            "x": 120,
            "y": 240
          },
          "once": false,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_slime_b_2_1",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 0,
              "duration": 0.05,
              "interval": 1,
              "count": 3,
              "arc": 26,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#59a6f2",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_slime_b_2_2",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 1.3,
              "duration": 0.05,
              "interval": 1,
              "count": 3,
              "arc": 26,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#59a6f2",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_slime_b_2_3",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 2.6,
              "duration": 0.05,
              "interval": 1,
              "count": 3,
              "arc": 26,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#59a6f2",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_slime_b_2_4",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 3.9,
              "duration": 0.05,
              "interval": 1,
              "count": 3,
              "arc": 26,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#59a6f2",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_slime_b_2_5",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 5.2,
              "duration": 0.05,
              "interval": 1,
              "count": 3,
              "arc": 26,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#59a6f2",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            }
          ]
        }
      ]
    },
    {
      "id": "enc_slime_c",
      "name": "普通兵 · 丙",
      "kind": "mob",
      "theme": "#66d980",
      "note": "",
      "godot": {
        "id": "slime_c",
        "name": "普通兵 · 丙",
        "kind": "normal",
        "accent": "#66d980",
        "accentExact": {
          "r": 0.4,
          "g": 0.851,
          "b": 0.502,
          "a": 1
        },
        "hp": 72,
        "mode": "chase",
        "afterPlayerTurn": "boss_swap",
        "field": "res://scenes/battle_cover.tscn",
        "requires": [],
        "rounds": [
          [
            0
          ],
          [
            4,
            2,
            3
          ],
          [
            1
          ]
        ],
        "roundOnce": [
          false,
          false,
          false
        ],
        "roundModes": [
          "chase",
          "loop",
          "chase"
        ],
        "roundOnceDefined": false,
        "roundModesDefined": true,
        "stats": {}
      },
      "patterns": [
        {
          "id": "pat_slime_c_1",
          "name": "第 1 段",
          "nameLocked": false,
          "note": "导入自 slime_c 的第 1 段",
          "color": "#66d980",
          "boss": {
            "x": 520,
            "y": 180
          },
          "once": true,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_slime_c_1_1",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 0,
              "duration": 0.05,
              "interval": 1,
              "count": 4,
              "arc": 70,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_slime_c_1_2",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 0.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_slime_c_1_3",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "pierce": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            }
          ]
        },
        {
          "id": "pat_slime_c_2",
          "name": "第 2 段",
          "nameLocked": false,
          "note": "",
          "color": "#66d980",
          "boss": {
            "x": 520,
            "y": 180
          },
          "once": false,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_slime_c_2_1",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 0,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -255,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 5,
              "shape": "rect",
              "w": 43,
              "h": 34,
              "r": 17,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 43,
                  "h": 34,
                  "r": 17,
                  "telegraph": 0.9,
                  "damage": 5
                }
              }
            },
            {
              "id": "em_slime_c_2_2",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 0,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -90,
              "offsetY": -40,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 32,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 96,
                  "h": 64,
                  "r": 32,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_3",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 0.4,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -150,
              "offsetY": 125,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 32,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 96,
                  "h": 64,
                  "r": 32,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_4",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 0.55,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -155,
              "offsetY": 45,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 47,
              "h": 87,
              "r": 23.5,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 47,
                  "h": 87,
                  "r": 23.5,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_5",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 1.8,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -255,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 5,
              "shape": "rect",
              "w": 43,
              "h": 34,
              "r": 17,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 43,
                  "h": 34,
                  "r": 17,
                  "telegraph": 0.9,
                  "damage": 5
                }
              }
            },
            {
              "id": "em_slime_c_2_6",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 1.8,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -90,
              "offsetY": -40,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 32,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 96,
                  "h": 64,
                  "r": 32,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_7",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 2,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -150,
              "offsetY": 125,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 32,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 96,
                  "h": 64,
                  "r": 32,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_8",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 3.1,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -155,
              "offsetY": 45,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 47,
              "h": 87,
              "r": 23.5,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 47,
                  "h": 87,
                  "r": 23.5,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_9",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 3.6,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -255,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 5,
              "shape": "rect",
              "w": 43,
              "h": 34,
              "r": 17,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 43,
                  "h": 34,
                  "r": 17,
                  "telegraph": 0.9,
                  "damage": 5
                }
              }
            },
            {
              "id": "em_slime_c_2_10",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 3.6,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -150,
              "offsetY": 125,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 32,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 96,
                  "h": 64,
                  "r": 32,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_11",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 3.6,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -90,
              "offsetY": -40,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 32,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 96,
                  "h": 64,
                  "r": 32,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_12",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 5.2,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -150,
              "offsetY": 125,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 32,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 96,
                  "h": 64,
                  "r": 32,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_13",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 5.4,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -255,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 5,
              "shape": "rect",
              "w": 43,
              "h": 34,
              "r": 17,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 43,
                  "h": 34,
                  "r": 17,
                  "telegraph": 0.9,
                  "damage": 5
                }
              }
            },
            {
              "id": "em_slime_c_2_14",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 5.4,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -90,
              "offsetY": -40,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 32,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 96,
                  "h": 64,
                  "r": 32,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_15",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 5.65,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -155,
              "offsetY": 45,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 47,
              "h": 87,
              "r": 23.5,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 47,
                  "h": 87,
                  "r": 23.5,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_16",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 6.8,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -150,
              "offsetY": 125,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 32,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 96,
                  "h": 64,
                  "r": 32,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_17",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 7.2,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -255,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 5,
              "shape": "rect",
              "w": 43,
              "h": 34,
              "r": 17,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 43,
                  "h": 34,
                  "r": 17,
                  "telegraph": 0.9,
                  "damage": 5
                }
              }
            },
            {
              "id": "em_slime_c_2_18",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 7.2,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -90,
              "offsetY": -40,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 32,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 96,
                  "h": 64,
                  "r": 32,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_19",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 8.2,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -155,
              "offsetY": 45,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 47,
              "h": 87,
              "r": 23.5,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 47,
                  "h": 87,
                  "r": 23.5,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            },
            {
              "id": "em_slime_c_2_20",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 8.4,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": -150,
              "offsetY": 125,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 32,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 96,
                  "h": 64,
                  "r": 32,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            }
          ]
        },
        {
          "id": "pat_slime_c_3",
          "name": "第 3 段",
          "nameLocked": false,
          "note": "导入自 slime_c 的第 2 段",
          "color": "#66d980",
          "boss": {
            "x": 120,
            "y": 180
          },
          "once": true,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_slime_c_3_1",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 0.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "high": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_slime_c_3_2",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 0.9,
              "duration": 0.05,
              "interval": 1,
              "count": 9,
              "arc": 80,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "high_middle": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_slime_c_3_3",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 2.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            }
          ]
        },
        {
          "id": "pat_slime_c_4",
          "name": "第 4 段",
          "nameLocked": false,
          "note": "导入自 slime_c 的第 3 段",
          "color": "#66d980",
          "boss": {
            "x": 74,
            "y": 174
          },
          "once": false,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_slime_c_4_1",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 0,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 180,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  4,
                  -4
                ],
                [
                  122,
                  -50
                ],
                [
                  127,
                  -40
                ],
                [
                  132,
                  -31
                ],
                [
                  137,
                  -21
                ],
                [
                  142,
                  -10
                ],
                [
                  147,
                  0
                ],
                [
                  152,
                  11
                ],
                [
                  157,
                  22
                ],
                [
                  162,
                  33
                ],
                [
                  168,
                  46
                ],
                [
                  173,
                  57
                ],
                [
                  178,
                  67
                ],
                [
                  184,
                  79
                ],
                [
                  190,
                  92
                ],
                [
                  195,
                  105
                ],
                [
                  200,
                  117
                ],
                [
                  205,
                  126
                ],
                [
                  209,
                  137
                ],
                [
                  213,
                  146
                ],
                [
                  216,
                  157
                ],
                [
                  221,
                  166
                ],
                [
                  226,
                  174
                ],
                [
                  233,
                  166
                ],
                [
                  239,
                  156
                ],
                [
                  243,
                  146
                ],
                [
                  246,
                  136
                ],
                [
                  247,
                  126
                ],
                [
                  247,
                  115
                ],
                [
                  247,
                  105
                ],
                [
                  245,
                  116
                ],
                [
                  244,
                  126
                ],
                [
                  245,
                  121
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_2",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 0,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 160,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -4,
                  -18
                ],
                [
                  121,
                  -134
                ],
                [
                  128,
                  -127
                ],
                [
                  134,
                  -118
                ],
                [
                  138,
                  -108
                ],
                [
                  141,
                  -97
                ],
                [
                  142,
                  -87
                ],
                [
                  143,
                  -76
                ],
                [
                  144,
                  -66
                ],
                [
                  144,
                  -54
                ],
                [
                  144,
                  -43
                ],
                [
                  144,
                  -32
                ],
                [
                  143,
                  -21
                ],
                [
                  141,
                  -10
                ],
                [
                  139,
                  1
                ],
                [
                  136,
                  11
                ],
                [
                  134,
                  22
                ],
                [
                  132,
                  33
                ],
                [
                  130,
                  43
                ],
                [
                  128,
                  54
                ],
                [
                  126,
                  66
                ],
                [
                  123,
                  78
                ],
                [
                  122,
                  89
                ],
                [
                  119,
                  99
                ],
                [
                  117,
                  110
                ],
                [
                  113,
                  120
                ],
                [
                  110,
                  130
                ],
                [
                  107,
                  140
                ],
                [
                  115,
                  146
                ],
                [
                  125,
                  148
                ],
                [
                  135,
                  149
                ],
                [
                  145,
                  152
                ],
                [
                  146,
                  157
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_3",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 0,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 130,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  3,
                  1
                ],
                [
                  68,
                  -9
                ],
                [
                  78,
                  -9
                ],
                [
                  89,
                  -10
                ],
                [
                  100,
                  -11
                ],
                [
                  111,
                  -12
                ],
                [
                  122,
                  -14
                ],
                [
                  132,
                  -16
                ],
                [
                  142,
                  -19
                ],
                [
                  153,
                  -20
                ],
                [
                  163,
                  -19
                ],
                [
                  171,
                  -13
                ],
                [
                  182,
                  -11
                ],
                [
                  190,
                  -5
                ],
                [
                  195,
                  4
                ],
                [
                  203,
                  12
                ],
                [
                  208,
                  21
                ],
                [
                  216,
                  27
                ],
                [
                  225,
                  31
                ],
                [
                  235,
                  34
                ],
                [
                  246,
                  34
                ],
                [
                  253,
                  27
                ],
                [
                  256,
                  17
                ],
                [
                  259,
                  6
                ],
                [
                  262,
                  -5
                ],
                [
                  268,
                  -13
                ],
                [
                  276,
                  -14
                ],
                [
                  279,
                  -4
                ],
                [
                  279,
                  8
                ],
                [
                  278,
                  19
                ],
                [
                  278,
                  29
                ],
                [
                  278,
                  39
                ],
                [
                  278,
                  45
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_4",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 1.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 180,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  4,
                  -4
                ],
                [
                  122,
                  -50
                ],
                [
                  127,
                  -40
                ],
                [
                  132,
                  -31
                ],
                [
                  137,
                  -21
                ],
                [
                  142,
                  -10
                ],
                [
                  147,
                  0
                ],
                [
                  152,
                  11
                ],
                [
                  157,
                  22
                ],
                [
                  162,
                  33
                ],
                [
                  168,
                  46
                ],
                [
                  173,
                  57
                ],
                [
                  178,
                  67
                ],
                [
                  184,
                  79
                ],
                [
                  190,
                  92
                ],
                [
                  195,
                  105
                ],
                [
                  200,
                  117
                ],
                [
                  205,
                  126
                ],
                [
                  209,
                  137
                ],
                [
                  213,
                  146
                ],
                [
                  216,
                  157
                ],
                [
                  221,
                  166
                ],
                [
                  226,
                  174
                ],
                [
                  233,
                  166
                ],
                [
                  239,
                  156
                ],
                [
                  243,
                  146
                ],
                [
                  246,
                  136
                ],
                [
                  247,
                  126
                ],
                [
                  247,
                  115
                ],
                [
                  247,
                  105
                ],
                [
                  245,
                  116
                ],
                [
                  244,
                  126
                ],
                [
                  245,
                  121
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_5",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 1.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 160,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -4,
                  -18
                ],
                [
                  121,
                  -134
                ],
                [
                  128,
                  -127
                ],
                [
                  134,
                  -118
                ],
                [
                  138,
                  -108
                ],
                [
                  141,
                  -97
                ],
                [
                  142,
                  -87
                ],
                [
                  143,
                  -76
                ],
                [
                  144,
                  -66
                ],
                [
                  144,
                  -54
                ],
                [
                  144,
                  -43
                ],
                [
                  144,
                  -32
                ],
                [
                  143,
                  -21
                ],
                [
                  141,
                  -10
                ],
                [
                  139,
                  1
                ],
                [
                  136,
                  11
                ],
                [
                  134,
                  22
                ],
                [
                  132,
                  33
                ],
                [
                  130,
                  43
                ],
                [
                  128,
                  54
                ],
                [
                  126,
                  66
                ],
                [
                  123,
                  78
                ],
                [
                  122,
                  89
                ],
                [
                  119,
                  99
                ],
                [
                  117,
                  110
                ],
                [
                  113,
                  120
                ],
                [
                  110,
                  130
                ],
                [
                  107,
                  140
                ],
                [
                  115,
                  146
                ],
                [
                  125,
                  148
                ],
                [
                  135,
                  149
                ],
                [
                  145,
                  152
                ],
                [
                  146,
                  157
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_6",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 1.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 130,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  3,
                  1
                ],
                [
                  68,
                  -9
                ],
                [
                  78,
                  -9
                ],
                [
                  89,
                  -10
                ],
                [
                  100,
                  -11
                ],
                [
                  111,
                  -12
                ],
                [
                  122,
                  -14
                ],
                [
                  132,
                  -16
                ],
                [
                  142,
                  -19
                ],
                [
                  153,
                  -20
                ],
                [
                  163,
                  -19
                ],
                [
                  171,
                  -13
                ],
                [
                  182,
                  -11
                ],
                [
                  190,
                  -5
                ],
                [
                  195,
                  4
                ],
                [
                  203,
                  12
                ],
                [
                  208,
                  21
                ],
                [
                  216,
                  27
                ],
                [
                  225,
                  31
                ],
                [
                  235,
                  34
                ],
                [
                  246,
                  34
                ],
                [
                  253,
                  27
                ],
                [
                  256,
                  17
                ],
                [
                  259,
                  6
                ],
                [
                  262,
                  -5
                ],
                [
                  268,
                  -13
                ],
                [
                  276,
                  -14
                ],
                [
                  279,
                  -4
                ],
                [
                  279,
                  8
                ],
                [
                  278,
                  19
                ],
                [
                  278,
                  29
                ],
                [
                  278,
                  39
                ],
                [
                  278,
                  45
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_7",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 2.4,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 180,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  4,
                  -4
                ],
                [
                  122,
                  -50
                ],
                [
                  127,
                  -40
                ],
                [
                  132,
                  -31
                ],
                [
                  137,
                  -21
                ],
                [
                  142,
                  -10
                ],
                [
                  147,
                  0
                ],
                [
                  152,
                  11
                ],
                [
                  157,
                  22
                ],
                [
                  162,
                  33
                ],
                [
                  168,
                  46
                ],
                [
                  173,
                  57
                ],
                [
                  178,
                  67
                ],
                [
                  184,
                  79
                ],
                [
                  190,
                  92
                ],
                [
                  195,
                  105
                ],
                [
                  200,
                  117
                ],
                [
                  205,
                  126
                ],
                [
                  209,
                  137
                ],
                [
                  213,
                  146
                ],
                [
                  216,
                  157
                ],
                [
                  221,
                  166
                ],
                [
                  226,
                  174
                ],
                [
                  233,
                  166
                ],
                [
                  239,
                  156
                ],
                [
                  243,
                  146
                ],
                [
                  246,
                  136
                ],
                [
                  247,
                  126
                ],
                [
                  247,
                  115
                ],
                [
                  247,
                  105
                ],
                [
                  245,
                  116
                ],
                [
                  244,
                  126
                ],
                [
                  245,
                  121
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_8",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 2.4,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 160,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -4,
                  -18
                ],
                [
                  121,
                  -134
                ],
                [
                  128,
                  -127
                ],
                [
                  134,
                  -118
                ],
                [
                  138,
                  -108
                ],
                [
                  141,
                  -97
                ],
                [
                  142,
                  -87
                ],
                [
                  143,
                  -76
                ],
                [
                  144,
                  -66
                ],
                [
                  144,
                  -54
                ],
                [
                  144,
                  -43
                ],
                [
                  144,
                  -32
                ],
                [
                  143,
                  -21
                ],
                [
                  141,
                  -10
                ],
                [
                  139,
                  1
                ],
                [
                  136,
                  11
                ],
                [
                  134,
                  22
                ],
                [
                  132,
                  33
                ],
                [
                  130,
                  43
                ],
                [
                  128,
                  54
                ],
                [
                  126,
                  66
                ],
                [
                  123,
                  78
                ],
                [
                  122,
                  89
                ],
                [
                  119,
                  99
                ],
                [
                  117,
                  110
                ],
                [
                  113,
                  120
                ],
                [
                  110,
                  130
                ],
                [
                  107,
                  140
                ],
                [
                  115,
                  146
                ],
                [
                  125,
                  148
                ],
                [
                  135,
                  149
                ],
                [
                  145,
                  152
                ],
                [
                  146,
                  157
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_9",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 2.4,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 130,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  3,
                  1
                ],
                [
                  68,
                  -9
                ],
                [
                  78,
                  -9
                ],
                [
                  89,
                  -10
                ],
                [
                  100,
                  -11
                ],
                [
                  111,
                  -12
                ],
                [
                  122,
                  -14
                ],
                [
                  132,
                  -16
                ],
                [
                  142,
                  -19
                ],
                [
                  153,
                  -20
                ],
                [
                  163,
                  -19
                ],
                [
                  171,
                  -13
                ],
                [
                  182,
                  -11
                ],
                [
                  190,
                  -5
                ],
                [
                  195,
                  4
                ],
                [
                  203,
                  12
                ],
                [
                  208,
                  21
                ],
                [
                  216,
                  27
                ],
                [
                  225,
                  31
                ],
                [
                  235,
                  34
                ],
                [
                  246,
                  34
                ],
                [
                  253,
                  27
                ],
                [
                  256,
                  17
                ],
                [
                  259,
                  6
                ],
                [
                  262,
                  -5
                ],
                [
                  268,
                  -13
                ],
                [
                  276,
                  -14
                ],
                [
                  279,
                  -4
                ],
                [
                  279,
                  8
                ],
                [
                  278,
                  19
                ],
                [
                  278,
                  29
                ],
                [
                  278,
                  39
                ],
                [
                  278,
                  45
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_10",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 3.6,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 180,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  4,
                  -4
                ],
                [
                  122,
                  -50
                ],
                [
                  127,
                  -40
                ],
                [
                  132,
                  -31
                ],
                [
                  137,
                  -21
                ],
                [
                  142,
                  -10
                ],
                [
                  147,
                  0
                ],
                [
                  152,
                  11
                ],
                [
                  157,
                  22
                ],
                [
                  162,
                  33
                ],
                [
                  168,
                  46
                ],
                [
                  173,
                  57
                ],
                [
                  178,
                  67
                ],
                [
                  184,
                  79
                ],
                [
                  190,
                  92
                ],
                [
                  195,
                  105
                ],
                [
                  200,
                  117
                ],
                [
                  205,
                  126
                ],
                [
                  209,
                  137
                ],
                [
                  213,
                  146
                ],
                [
                  216,
                  157
                ],
                [
                  221,
                  166
                ],
                [
                  226,
                  174
                ],
                [
                  233,
                  166
                ],
                [
                  239,
                  156
                ],
                [
                  243,
                  146
                ],
                [
                  246,
                  136
                ],
                [
                  247,
                  126
                ],
                [
                  247,
                  115
                ],
                [
                  247,
                  105
                ],
                [
                  245,
                  116
                ],
                [
                  244,
                  126
                ],
                [
                  245,
                  121
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_11",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 3.6,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 160,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -4,
                  -18
                ],
                [
                  121,
                  -134
                ],
                [
                  128,
                  -127
                ],
                [
                  134,
                  -118
                ],
                [
                  138,
                  -108
                ],
                [
                  141,
                  -97
                ],
                [
                  142,
                  -87
                ],
                [
                  143,
                  -76
                ],
                [
                  144,
                  -66
                ],
                [
                  144,
                  -54
                ],
                [
                  144,
                  -43
                ],
                [
                  144,
                  -32
                ],
                [
                  143,
                  -21
                ],
                [
                  141,
                  -10
                ],
                [
                  139,
                  1
                ],
                [
                  136,
                  11
                ],
                [
                  134,
                  22
                ],
                [
                  132,
                  33
                ],
                [
                  130,
                  43
                ],
                [
                  128,
                  54
                ],
                [
                  126,
                  66
                ],
                [
                  123,
                  78
                ],
                [
                  122,
                  89
                ],
                [
                  119,
                  99
                ],
                [
                  117,
                  110
                ],
                [
                  113,
                  120
                ],
                [
                  110,
                  130
                ],
                [
                  107,
                  140
                ],
                [
                  115,
                  146
                ],
                [
                  125,
                  148
                ],
                [
                  135,
                  149
                ],
                [
                  145,
                  152
                ],
                [
                  146,
                  157
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_12",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 3.6,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 130,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  3,
                  1
                ],
                [
                  68,
                  -9
                ],
                [
                  78,
                  -9
                ],
                [
                  89,
                  -10
                ],
                [
                  100,
                  -11
                ],
                [
                  111,
                  -12
                ],
                [
                  122,
                  -14
                ],
                [
                  132,
                  -16
                ],
                [
                  142,
                  -19
                ],
                [
                  153,
                  -20
                ],
                [
                  163,
                  -19
                ],
                [
                  171,
                  -13
                ],
                [
                  182,
                  -11
                ],
                [
                  190,
                  -5
                ],
                [
                  195,
                  4
                ],
                [
                  203,
                  12
                ],
                [
                  208,
                  21
                ],
                [
                  216,
                  27
                ],
                [
                  225,
                  31
                ],
                [
                  235,
                  34
                ],
                [
                  246,
                  34
                ],
                [
                  253,
                  27
                ],
                [
                  256,
                  17
                ],
                [
                  259,
                  6
                ],
                [
                  262,
                  -5
                ],
                [
                  268,
                  -13
                ],
                [
                  276,
                  -14
                ],
                [
                  279,
                  -4
                ],
                [
                  279,
                  8
                ],
                [
                  278,
                  19
                ],
                [
                  278,
                  29
                ],
                [
                  278,
                  39
                ],
                [
                  278,
                  45
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_13",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 4.8,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 180,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  4,
                  -4
                ],
                [
                  122,
                  -50
                ],
                [
                  127,
                  -40
                ],
                [
                  132,
                  -31
                ],
                [
                  137,
                  -21
                ],
                [
                  142,
                  -10
                ],
                [
                  147,
                  0
                ],
                [
                  152,
                  11
                ],
                [
                  157,
                  22
                ],
                [
                  162,
                  33
                ],
                [
                  168,
                  46
                ],
                [
                  173,
                  57
                ],
                [
                  178,
                  67
                ],
                [
                  184,
                  79
                ],
                [
                  190,
                  92
                ],
                [
                  195,
                  105
                ],
                [
                  200,
                  117
                ],
                [
                  205,
                  126
                ],
                [
                  209,
                  137
                ],
                [
                  213,
                  146
                ],
                [
                  216,
                  157
                ],
                [
                  221,
                  166
                ],
                [
                  226,
                  174
                ],
                [
                  233,
                  166
                ],
                [
                  239,
                  156
                ],
                [
                  243,
                  146
                ],
                [
                  246,
                  136
                ],
                [
                  247,
                  126
                ],
                [
                  247,
                  115
                ],
                [
                  247,
                  105
                ],
                [
                  245,
                  116
                ],
                [
                  244,
                  126
                ],
                [
                  245,
                  121
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_14",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 4.8,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 160,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -4,
                  -18
                ],
                [
                  121,
                  -134
                ],
                [
                  128,
                  -127
                ],
                [
                  134,
                  -118
                ],
                [
                  138,
                  -108
                ],
                [
                  141,
                  -97
                ],
                [
                  142,
                  -87
                ],
                [
                  143,
                  -76
                ],
                [
                  144,
                  -66
                ],
                [
                  144,
                  -54
                ],
                [
                  144,
                  -43
                ],
                [
                  144,
                  -32
                ],
                [
                  143,
                  -21
                ],
                [
                  141,
                  -10
                ],
                [
                  139,
                  1
                ],
                [
                  136,
                  11
                ],
                [
                  134,
                  22
                ],
                [
                  132,
                  33
                ],
                [
                  130,
                  43
                ],
                [
                  128,
                  54
                ],
                [
                  126,
                  66
                ],
                [
                  123,
                  78
                ],
                [
                  122,
                  89
                ],
                [
                  119,
                  99
                ],
                [
                  117,
                  110
                ],
                [
                  113,
                  120
                ],
                [
                  110,
                  130
                ],
                [
                  107,
                  140
                ],
                [
                  115,
                  146
                ],
                [
                  125,
                  148
                ],
                [
                  135,
                  149
                ],
                [
                  145,
                  152
                ],
                [
                  146,
                  157
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_15",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 4.8,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 130,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  3,
                  1
                ],
                [
                  68,
                  -9
                ],
                [
                  78,
                  -9
                ],
                [
                  89,
                  -10
                ],
                [
                  100,
                  -11
                ],
                [
                  111,
                  -12
                ],
                [
                  122,
                  -14
                ],
                [
                  132,
                  -16
                ],
                [
                  142,
                  -19
                ],
                [
                  153,
                  -20
                ],
                [
                  163,
                  -19
                ],
                [
                  171,
                  -13
                ],
                [
                  182,
                  -11
                ],
                [
                  190,
                  -5
                ],
                [
                  195,
                  4
                ],
                [
                  203,
                  12
                ],
                [
                  208,
                  21
                ],
                [
                  216,
                  27
                ],
                [
                  225,
                  31
                ],
                [
                  235,
                  34
                ],
                [
                  246,
                  34
                ],
                [
                  253,
                  27
                ],
                [
                  256,
                  17
                ],
                [
                  259,
                  6
                ],
                [
                  262,
                  -5
                ],
                [
                  268,
                  -13
                ],
                [
                  276,
                  -14
                ],
                [
                  279,
                  -4
                ],
                [
                  279,
                  8
                ],
                [
                  278,
                  19
                ],
                [
                  278,
                  29
                ],
                [
                  278,
                  39
                ],
                [
                  278,
                  45
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_16",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 6,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 180,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  4,
                  -4
                ],
                [
                  122,
                  -50
                ],
                [
                  127,
                  -40
                ],
                [
                  132,
                  -31
                ],
                [
                  137,
                  -21
                ],
                [
                  142,
                  -10
                ],
                [
                  147,
                  0
                ],
                [
                  152,
                  11
                ],
                [
                  157,
                  22
                ],
                [
                  162,
                  33
                ],
                [
                  168,
                  46
                ],
                [
                  173,
                  57
                ],
                [
                  178,
                  67
                ],
                [
                  184,
                  79
                ],
                [
                  190,
                  92
                ],
                [
                  195,
                  105
                ],
                [
                  200,
                  117
                ],
                [
                  205,
                  126
                ],
                [
                  209,
                  137
                ],
                [
                  213,
                  146
                ],
                [
                  216,
                  157
                ],
                [
                  221,
                  166
                ],
                [
                  226,
                  174
                ],
                [
                  233,
                  166
                ],
                [
                  239,
                  156
                ],
                [
                  243,
                  146
                ],
                [
                  246,
                  136
                ],
                [
                  247,
                  126
                ],
                [
                  247,
                  115
                ],
                [
                  247,
                  105
                ],
                [
                  245,
                  116
                ],
                [
                  244,
                  126
                ],
                [
                  245,
                  121
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_17",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 6,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 160,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  -4,
                  -18
                ],
                [
                  121,
                  -134
                ],
                [
                  128,
                  -127
                ],
                [
                  134,
                  -118
                ],
                [
                  138,
                  -108
                ],
                [
                  141,
                  -97
                ],
                [
                  142,
                  -87
                ],
                [
                  143,
                  -76
                ],
                [
                  144,
                  -66
                ],
                [
                  144,
                  -54
                ],
                [
                  144,
                  -43
                ],
                [
                  144,
                  -32
                ],
                [
                  143,
                  -21
                ],
                [
                  141,
                  -10
                ],
                [
                  139,
                  1
                ],
                [
                  136,
                  11
                ],
                [
                  134,
                  22
                ],
                [
                  132,
                  33
                ],
                [
                  130,
                  43
                ],
                [
                  128,
                  54
                ],
                [
                  126,
                  66
                ],
                [
                  123,
                  78
                ],
                [
                  122,
                  89
                ],
                [
                  119,
                  99
                ],
                [
                  117,
                  110
                ],
                [
                  113,
                  120
                ],
                [
                  110,
                  130
                ],
                [
                  107,
                  140
                ],
                [
                  115,
                  146
                ],
                [
                  125,
                  148
                ],
                [
                  135,
                  149
                ],
                [
                  145,
                  152
                ],
                [
                  146,
                  157
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            },
            {
              "id": "em_slime_c_4_18",
              "name": "轨迹",
              "type": "path",
              "enabled": true,
              "start": 6,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 130,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": false,
              "homing": 0,
              "speedAuto": false,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 1,
              "path": [
                [
                  3,
                  1
                ],
                [
                  68,
                  -9
                ],
                [
                  78,
                  -9
                ],
                [
                  89,
                  -10
                ],
                [
                  100,
                  -11
                ],
                [
                  111,
                  -12
                ],
                [
                  122,
                  -14
                ],
                [
                  132,
                  -16
                ],
                [
                  142,
                  -19
                ],
                [
                  153,
                  -20
                ],
                [
                  163,
                  -19
                ],
                [
                  171,
                  -13
                ],
                [
                  182,
                  -11
                ],
                [
                  190,
                  -5
                ],
                [
                  195,
                  4
                ],
                [
                  203,
                  12
                ],
                [
                  208,
                  21
                ],
                [
                  216,
                  27
                ],
                [
                  225,
                  31
                ],
                [
                  235,
                  34
                ],
                [
                  246,
                  34
                ],
                [
                  253,
                  27
                ],
                [
                  256,
                  17
                ],
                [
                  259,
                  6
                ],
                [
                  262,
                  -5
                ],
                [
                  268,
                  -13
                ],
                [
                  276,
                  -14
                ],
                [
                  279,
                  -4
                ],
                [
                  279,
                  8
                ],
                [
                  278,
                  19
                ],
                [
                  278,
                  29
                ],
                [
                  278,
                  39
                ],
                [
                  278,
                  45
                ]
              ],
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": [],
              "src": {
                "keys": [
                  "count",
                  "spacing",
                  "life"
                ],
                "vals": {
                  "count": 1,
                  "spacing": 30,
                  "life": 7
                }
              }
            }
          ]
        },
        {
          "id": "pat_slime_c_5",
          "name": "第 5 段",
          "nameLocked": false,
          "note": "",
          "color": "#66d980",
          "boss": {
            "x": 91,
            "y": 180
          },
          "once": true,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_slime_c_5_1",
              "name": "重锤",
              "type": "hammer",
              "enabled": true,
              "start": 0,
              "duration": 0.1,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 0,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#66d980",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.9,
              "beamLife": 0.12,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 2,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 32,
              "points": [],
              "src": {
                "keys": [
                  "shape",
                  "w",
                  "h",
                  "r",
                  "telegraph",
                  "damage"
                ],
                "vals": {
                  "shape": "rect",
                  "w": 96,
                  "h": 64,
                  "r": 32,
                  "telegraph": 0.9,
                  "damage": 2
                }
              }
            }
          ]
        }
      ]
    },
    {
      "id": "enc_elite",
      "name": "精英",
      "kind": "elite",
      "theme": "#f2bf40",
      "note": "",
      "godot": {
        "id": "elite",
        "name": "精英",
        "kind": "elite",
        "accent": "#f2bf40",
        "accentExact": {
          "r": 0.95,
          "g": 0.75,
          "b": 0.25,
          "a": 1
        },
        "hp": 90,
        "mode": "chase",
        "afterPlayerTurn": "player_reset",
        "field": "res://scenes/battle_cover.tscn",
        "requires": [],
        "rounds": [
          [
            0,
            1
          ],
          [
            1,
            2,
            0
          ]
        ],
        "roundOnce": [
          false,
          false
        ],
        "roundModes": [
          "",
          ""
        ],
        "roundOnceDefined": false,
        "roundModesDefined": false,
        "stats": {}
      },
      "patterns": [
        {
          "id": "pat_elite_1",
          "name": "第 1 段",
          "nameLocked": false,
          "note": "",
          "color": "#f2bf40",
          "boss": {
            "x": 520,
            "y": 180
          },
          "once": false,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_elite_1_1",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 0.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#f2bf40",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "pierce": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_elite_1_2",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 1,
              "duration": 0.05,
              "interval": 1,
              "count": 9,
              "arc": 70,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#f2bf40",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_elite_1_3",
              "name": "蓄力扇形",
              "type": "fan",
              "enabled": true,
              "start": 2.6,
              "duration": 0.05,
              "interval": 1,
              "count": 9,
              "arc": 80,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#f2bf40",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0.6,
              "extra": {
                "_burst": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            }
          ]
        },
        {
          "id": "pat_elite_2",
          "name": "第 2 段",
          "nameLocked": false,
          "note": "",
          "color": "#f2bf40",
          "boss": {
            "x": 120,
            "y": 200
          },
          "once": false,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_elite_2_1",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 0.2,
              "duration": 0.05,
              "interval": 1,
              "count": 9,
              "arc": 90,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#f2bf40",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "pierce_middle": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_elite_2_2",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 1.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#f2bf40",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "high": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_elite_2_3",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 2.4,
              "duration": 0.05,
              "interval": 1,
              "count": 11,
              "arc": 70,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#f2bf40",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            }
          ]
        },
        {
          "id": "pat_elite_3",
          "name": "第 3 段",
          "nameLocked": false,
          "note": "",
          "color": "#f2bf40",
          "boss": {
            "x": 320,
            "y": 90
          },
          "once": false,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_elite_3_1",
              "name": "蓄力扇形",
              "type": "fan",
              "enabled": true,
              "start": 1,
              "duration": 0.05,
              "interval": 1,
              "count": 11,
              "arc": 90,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#f2bf40",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0.7,
              "extra": {
                "_burst": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_elite_3_2",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 1.8,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#f2bf40",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "pierce": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            }
          ]
        }
      ]
    },
    {
      "id": "enc_boss",
      "name": "BOSS",
      "kind": "boss",
      "theme": "#bf73ff",
      "note": "",
      "godot": {
        "id": "boss",
        "name": "BOSS",
        "kind": "boss",
        "accent": "#bf73ff",
        "accentExact": {
          "r": 0.75,
          "g": 0.45,
          "b": 1,
          "a": 1
        },
        "hp": 140,
        "mode": "chase",
        "afterPlayerTurn": "player_reset",
        "field": "res://scenes/battle_boss.tscn",
        "requires": [
          "slime_a",
          "slime_b",
          "slime_c"
        ],
        "rounds": [
          [
            0,
            1,
            2
          ],
          [
            2,
            1,
            0
          ],
          [
            0,
            2
          ]
        ],
        "roundOnce": [
          false,
          false,
          false
        ],
        "roundModes": [
          "",
          "",
          ""
        ],
        "roundOnceDefined": false,
        "roundModesDefined": false,
        "stats": {}
      },
      "patterns": [
        {
          "id": "pat_boss_1",
          "name": "第 1 段",
          "nameLocked": false,
          "note": "",
          "color": "#bf73ff",
          "boss": {
            "x": 600,
            "y": 180
          },
          "once": false,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_boss_1_1",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 0.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "pierce": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_boss_1_2",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 0.9,
              "duration": 0.05,
              "interval": 1,
              "count": 7,
              "arc": 70,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "pierce_all": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_boss_1_3",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 1.8,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "pierce": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_boss_1_4",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 2.7,
              "duration": 0.05,
              "interval": 1,
              "count": 9,
              "arc": 60,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_boss_1_5",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 3.4,
              "duration": 0.05,
              "interval": 1,
              "count": 9,
              "arc": 60,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            }
          ]
        },
        {
          "id": "pat_boss_2",
          "name": "第 2 段",
          "nameLocked": false,
          "note": "",
          "color": "#bf73ff",
          "boss": {
            "x": 120,
            "y": 240
          },
          "once": false,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_boss_2_1",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 0.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "high": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_boss_2_2",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 1,
              "duration": 0.05,
              "interval": 1,
              "count": 9,
              "arc": 80,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "high_middle": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_boss_2_3",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 2.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_boss_2_4",
              "name": "蓄力扇形",
              "type": "fan",
              "enabled": true,
              "start": 3.5,
              "duration": 0.05,
              "interval": 1,
              "count": 9,
              "arc": 70,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0.6,
              "extra": {
                "_burst": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            }
          ]
        },
        {
          "id": "pat_boss_3",
          "name": "第 3 段",
          "nameLocked": false,
          "note": "",
          "color": "#bf73ff",
          "boss": {
            "x": 320,
            "y": 90
          },
          "once": false,
          "spawnOn": false,
          "playerSpawn": {
            "x": 120,
            "y": 180
          },
          "rawActions": [],
          "emitters": [
            {
              "id": "em_boss_3_1",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 0.3,
              "duration": 0.05,
              "interval": 1,
              "count": 9,
              "arc": 100,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {},
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_boss_3_2",
              "name": "瞄准",
              "type": "fan",
              "enabled": true,
              "start": 1.2,
              "duration": 0.05,
              "interval": 1,
              "count": 1,
              "arc": 0,
              "angle": 90,
              "angleStep": 0,
              "speed": 210,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "pierce": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_boss_3_3",
              "name": "扇形",
              "type": "fan",
              "enabled": true,
              "start": 2,
              "duration": 0.05,
              "interval": 1,
              "count": 11,
              "arc": 70,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0,
              "extra": {
                "pierce_middle": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            },
            {
              "id": "em_boss_3_4",
              "name": "蓄力扇形",
              "type": "fan",
              "enabled": true,
              "start": 3.8,
              "duration": 0.05,
              "interval": 1,
              "count": 13,
              "arc": 90,
              "angle": 90,
              "angleStep": 0,
              "speed": 189,
              "accel": 0,
              "maxSpeed": 640,
              "jitter": 0,
              "aim": true,
              "homing": 0,
              "speedAuto": true,
              "size": 6,
              "color": "#bf73ff",
              "life": 7,
              "offsetX": 0,
              "offsetY": 0,
              "gap": 120,
              "gapAim": true,
              "wallSpacing": 28,
              "gapIndex": null,
              "gapWidth": 1,
              "spacing": 30,
              "pathRev": 0,
              "path": null,
              "charge": 0.8,
              "extra": {
                "_burst": true
              },
              "telegraph": 0.75,
              "beamLife": 0.65,
              "spin": 0,
              "length": 1000,
              "width": 14,
              "positions": [],
              "damage": 1,
              "shape": "rect",
              "w": 96,
              "h": 64,
              "r": 48,
              "points": []
            }
          ]
        }
      ]
    }
  ]
};

if (typeof module !== 'undefined' && module.exports) module.exports = DEFAULT_DATA;
