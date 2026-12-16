extends RefCounted
## 测试 · 弹雨（rain）
## 只打一种东西：从屏幕顶边随机落下。密度和速度都递增。
## 调这一招就改这个文件，不影响别的敌人。

const DATA := {
	"name": "测试 · 弹雨",
	"kind": "normal",
	"accent": Color(0.40, 0.70, 0.95),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_rain.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.5, "do": "rain", "count": 4, "speed": 200},
				{"t": 1.4, "do": "rain", "count": 6, "speed": 220},
				{"t": 2.3, "do": "rain", "count": 8, "speed": 240},
			],
		},
	],
	"routes": [[0]],
}
