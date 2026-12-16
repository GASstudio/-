extends RefCounted
## 精英 —— 比杂兵多一段，弹更密，追猎
## 这个文件只管这一只敌人：血量 / 模式 / 场地 / 弹幕剧本 / 路线。
## 改它不会影响别的敌人。动作写法见 scripts/enemy.gd 顶部注释。

const DATA := {
	"name": "精英",
	"kind": "elite",
	"accent": Color(0.95, 0.75, 0.25),
	"hp": 90,
	"mode": "chase",
	"after_player_turn": "player_reset",
	"field": "res://scenes/battle_cover.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.2, "do": "aimed", "pierce": true},
				{"t": 1.0, "do": "fan", "count": 9, "spread": 70.0},
				{"t": 2.0, "do": "burst", "charge": 0.6, "count": 9, "spread": 80.0},
			],
		},
		{
			"pos": Vector2(120, 200),
			"script": [
				{"t": 0.2, "do": "fan", "count": 9, "spread": 90.0, "pierce_middle": true},
				{"t": 1.2, "do": "aimed", "high": true},
				{"t": 2.4, "do": "fan", "count": 11, "spread": 70.0},
			],
		},
		{
			"pos": Vector2(320, 90),
			"script": [
				{"t": 0.3, "do": "burst", "charge": 0.7, "count": 11, "spread": 90.0},
				{"t": 1.8, "do": "aimed", "pierce": true},
			],
		},
	],
	"routes": [[0, 1], [1, 2, 0]],
}
