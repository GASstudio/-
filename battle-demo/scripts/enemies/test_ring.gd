extends RefCounted
## 测试 · 环形（ring）
## 只打一种东西：360° 环形。第二环用 phase 错开 15 度，第三环减速。
## 调这一招就改这个文件，不影响别的敌人。

const DATA := {
	"name": "测试 · 环形",
	"kind": "normal",
	"accent": Color(0.45, 0.85, 0.95),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_ring.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.5, "do": "ring", "count": 12, "speed": 150},
				{"t": 1.8, "do": "ring", "count": 12, "speed": 150, "phase": 15.0},
				{"t": 3.0, "do": "ring", "count": 8, "speed": 110},
			],
		},
	],
	"routes": [[0]],
}
