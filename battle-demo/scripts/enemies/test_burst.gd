extends RefCounted
## 测试 · 蓄力爆发（burst）
## 只打一种东西：蓄力后一次爆发。第一发大张角，第二发正中间穿甲。
## 蓄力时长（charge）是这招唯一的"预告"，调它就是调难度。
## 调这一招就改这个文件，不影响别的敌人。

const DATA := {
	"name": "测试 · 蓄力",
	"kind": "normal",
	"accent": Color(0.95, 0.30, 0.35),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_burst.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.5, "do": "burst", "charge": 0.9, "count": 11, "spread": 80.0},
				{"t": 2.4, "do": "burst", "charge": 0.6, "count": 13, "spread": 100.0, "pierce_middle": true},
			],
		},
	],
	"routes": [[0]],
}
