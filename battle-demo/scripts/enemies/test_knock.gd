extends RefCounted
## 测试 · 击退（knock）
## ============================================================
## 演示 knock 动作：只推玩家、敌人不动。
## 不写 knock_to 时按"从敌人往外推 160px"算；写了就落到指定世界坐标。
## 调这只就改这个文件；动作写法见 scripts/enemy.gd 顶部注释。

const DATA := {
	"name": "测试 · 击退",
	"kind": "normal",
	"accent": Color(1.00, 0.62, 0.40),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_knock.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.5, "do": "knock"},
				{"t": 1.4, "do": "fan", "count": 5, "spread": 60.0},
				{"t": 2.6, "do": "knock", "knock_to": [320.0, 300.0]},
				{"t": 3.6, "do": "aimed"},
			],
		},
	],
	"rounds": [[0]],
}
