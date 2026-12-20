extends RefCounted
## 测试 · 压场（arena）
## ============================================================
## 演示 arena 动作：收窄弹幕盒（玩家活动区跟着缩）→ 弹幕 → 还原整屏。
## 盒子变了之后，敌人会被自动挪进盒子里；测试场本身无掩体。
## 调这只就改这个文件；动作写法见 scripts/enemy.gd 顶部注释。

const DATA := {
	"name": "测试 · 压场",
	"kind": "normal",
	"accent": Color(0.45, 0.62, 1.00),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_arena.tscn",
	"modules": [
		{
			"pos": Vector2(320, 180),
			"script": [
				{"t": 0.3, "do": "arena", "w": 460.0, "h": 250.0, "time": 0.8},
				{"t": 1.4, "do": "ring", "count": 12, "speed": 150},
				{"t": 2.6, "do": "fan", "count": 5, "spread": 60.0},
				{"t": 3.8, "do": "arena", "reset": true, "time": 0.6},
			],
		},
	],
	"rounds": [[0]],
}
