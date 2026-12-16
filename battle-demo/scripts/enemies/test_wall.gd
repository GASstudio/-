extends RefCounted
## 测试 · 留缝墙（wall）
## 只打一种东西：弹幕墙。三波，缝从中间 → 左边 → 右边，第三波是穿甲墙。
## 缝的位置（gap_index）就是这招的全部手感，改它试试。
## 调这一招就改这个文件，不影响别的敌人。

const DATA := {
	"name": "测试 · 留缝墙",
	"kind": "normal",
	"accent": Color(0.75, 0.45, 1.00),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_wall.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.3, "do": "wall", "count": 9, "spacing": 30, "gap_index": 4, "gap_width": 1, "speed": 200},
				{"t": 1.3, "do": "wall", "count": 9, "spacing": 30, "gap_index": 1, "gap_width": 1, "speed": 200},
				{"t": 2.3, "do": "wall", "count": 11, "spacing": 26, "gap_index": 8, "gap_width": 2, "speed": 230, "pierce": true},
			],
		},
	],
	"routes": [[0]],
}
