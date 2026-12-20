extends RefCounted
## 测试 · 瞄准弹（aimed）
## 只打一种东西：单发瞄准弹。0.7 秒一发，最后一发是穿甲，用来对比弹型。
## 调这一招就改这个文件，不影响别的敌人。

const DATA := {
	"name": "测试 · 瞄准",
	"kind": "normal",
	"accent": Color(0.95, 0.85, 0.35),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_aimed.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.3, "do": "aimed"},
				{"t": 1.0, "do": "aimed"},
				{"t": 1.7, "do": "aimed"},
				{"t": 2.4, "do": "aimed", "pierce": true},
			],
		},
	],
	"rounds": [[0]],
}
