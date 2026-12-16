extends RefCounted
## BOSS —— 三段、追猎模式、路线最长
## 这个文件只管这一只敌人：血量 / 模式 / 场地 / 弹幕剧本 / 路线。
## 改它不会影响别的敌人。动作写法见 scripts/enemy.gd 顶部注释。

const DATA := {
	"name": "BOSS",
	"kind": "boss",
	"accent": Color(0.75, 0.45, 1.00),
	"hp": 140,
	"mode": "chase",
	"after_player_turn": "player_reset",
	"field": "res://scenes/battle_boss.tscn",
	# 出场条件（这个工程暂时没用到，留给以后的关卡系统）
	"requires": ["slime_a", "slime_b", "slime_c"],
	"modules": [
		# 第 1 段：右侧，稳住节奏
		{
			"pos": Vector2(600, 180),
			"script": [
				{"t": 0.2, "do": "aimed", "pierce": true},
				{"t": 0.9, "do": "fan", "pierce_all": true, "count": 7, "spread": 70.0},
				{"t": 1.8, "do": "aimed", "pierce": true},
				{"t": 2.7, "do": "fan", "count": 9, "spread": 60.0},
				{"t": 3.4, "do": "fan", "count": 9, "spread": 60.0},
			],
		},
		# 第 2 段：左下，混高弹，末尾蓄力
		{
			"pos": Vector2(120, 240),
			"script": [
				{"t": 0.2, "do": "aimed", "high": true},
				{"t": 1.0, "do": "fan", "count": 9, "spread": 80.0, "high_middle": true},
				{"t": 2.2, "do": "aimed"},
				{"t": 2.9, "do": "burst", "charge": 0.6, "count": 9, "spread": 70.0},
			],
		},
		# 第 3 段：上方，压轴，最密
		{
			"pos": Vector2(320, 90),
			"script": [
				{"t": 0.3, "do": "fan", "count": 9, "spread": 100.0},
				{"t": 1.2, "do": "aimed", "pierce": true},
				{"t": 2.0, "do": "fan", "count": 11, "spread": 70.0, "pierce_middle": true},
				{"t": 3.0, "do": "burst", "charge": 0.8, "count": 13, "spread": 90.0},
			],
		},
	],
	"routes": [[0, 1, 2], [2, 1, 0], [0, 2]],
}
