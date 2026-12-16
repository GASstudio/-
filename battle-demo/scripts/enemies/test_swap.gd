extends RefCounted
## 测试 · 换边（swap）
## ============================================================
## 演示 swap 动作：敌人跨过中线换到另一侧（x>320 → 80，否则 → 560），
## 贴脸落点会把玩家击退，并带 0.9 秒保护期。测试场无掩体。
## 调这只就改这个文件；动作写法见 scripts/enemy.gd 顶部注释。

const DATA := {
	"name": "测试 · 换边",
	"kind": "normal",
	"accent": Color(0.82, 0.52, 1.00),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_swap.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.5, "do": "swap"},
				{"t": 1.6, "do": "fan", "count": 5, "spread": 60.0},
				{"t": 2.8, "do": "swap"},
				{"t": 3.8, "do": "aimed"},
			],
		},
	],
	"routes": [[0]],
}
