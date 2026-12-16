extends RefCounted
## 测试 · 扇形（fan）
## 只打一种东西：扇形。数量/张角递增，第二发只有正中间是穿甲弹。
## 调这一招就改这个文件，不影响别的敌人。

const DATA := {
	"name": "测试 · 扇形",
	"kind": "normal",
	"accent": Color(0.95, 0.55, 0.30),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_fan.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.4, "do": "fan", "count": 5, "spread": 60.0},
				{"t": 1.6, "do": "fan", "count": 9, "spread": 80.0, "pierce_middle": true},
				{"t": 2.8, "do": "fan", "count": 11, "spread": 100.0},
			],
		},
	],
	"routes": [[0]],
}
