extends RefCounted
## 普通兵 · 丙 —— 三段，追猎模式，小 Boss 级
## 这个文件只管这一只敌人：血量 / 模式 / 场地 / 弹幕剧本 / 路线。
## 改它不会影响别的敌人。动作写法见 scripts/enemy.gd 顶部注释。

const DATA := {
	"name": "普通兵 · 丙",
	"kind": "normal",
	"accent": Color(0.40, 0.85, 0.50),
	"hp": 72,
	"mode": "chase",
	"after_player_turn": "player_reset",
	"field": "res://scenes/battle_cover.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.2, "do": "aimed"},
				{"t": 0.9, "do": "fan", "count": 7, "spread": 70.0},
				{"t": 2.0, "do": "aimed", "pierce": true},
			],
		},
		{
			"pos": Vector2(120, 180),
			"script": [
				{"t": 0.2, "do": "aimed", "high": true},
				{"t": 0.9, "do": "fan", "count": 9, "spread": 80.0, "high_middle": true},
				{"t": 2.2, "do": "aimed"},
			],
		},
		{
			"pos": Vector2(320, 90),
			"script": [
				{"t": 0.3, "do": "fan", "count": 9, "spread": 90.0},
				{"t": 1.6, "do": "burst", "charge": 0.7, "count": 11, "spread": 90.0},
			],
		},
	],
	"routes": [[0, 1], [1, 2, 0]],
}
