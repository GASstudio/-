extends RefCounted
## 普通兵 · 乙 —— 两段，开始混特殊弹
## 这个文件只管这一只敌人：血量 / 模式 / 场地 / 弹幕剧本 / 路线。
## 改它不会影响别的敌人。动作写法见 scripts/enemy.gd 顶部注释。

const DATA := {
	"name": "普通兵 · 乙",
	"kind": "normal",
	"accent": Color(0.35, 0.65, 0.95),
	"hp": 56,
	"mode": "loop",
	"after_player_turn": "player_reset",
	"field": "res://scenes/battle.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.3, "do": "aimed"},
				{"t": 1.2, "do": "fan", "count": 5, "spread": 70.0},
				{"t": 2.4, "do": "aimed", "pierce": true},
			],
		},
		{
			"pos": Vector2(120, 240),
			"script": [
				{"t": 0.3, "do": "aimed", "high": true},
				{"t": 1.4, "do": "fan", "count": 7, "spread": 60.0, "pierce_middle": true},
				{"t": 2.8, "do": "burst", "charge": 0.6, "count": 7, "spread": 70.0},
			],
		},
	],
	"routes": [[0, 1]],
}
