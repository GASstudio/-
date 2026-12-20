extends RefCounted
## 普通兵 · 乙 —— 由弹幕工坊生成
## 这个文件只管这一只敌人：血量 / 模式 / 场地 / 弹幕剧本 / 回合。
## 改它不会影响别的敌人。动作写法见 scripts/enemy.gd 顶部注释。
## 工坊导入时不保留手写注释；段备注会重新写成每段前面的 # 行。

const DATA := {
	"name": "普通兵 · 乙",
	"kind": "normal",
	"accent": Color(0.349, 0.651, 0.949),
	"hp": 56,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/battle.tscn",
	"modules": [
		# 第 1 段
		# 备注：导入自 slime_b 的第 1 段
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.3, "do": "aimed"},
				{"t": 1.2, "do": "fan", "count": 5, "spread": 70},
				{"t": 2.4, "do": "aimed", "pierce": true},
			],
		},
		# 第 2 段
		# 备注：导入自 slime_b 的第 2 段
		{
			"pos": Vector2(120, 240),
			"script": [
				{"t": 0, "do": "fan", "count": 3, "spread": 26, "speed": 189},
				{"t": 1.3, "do": "fan", "count": 3, "spread": 26, "speed": 189},
				{"t": 2.6, "do": "fan", "count": 3, "spread": 26, "speed": 189},
				{"t": 3.9, "do": "fan", "count": 3, "spread": 26, "speed": 189},
				{"t": 5.2, "do": "fan", "count": 3, "spread": 26, "speed": 189},
			],
		},
	],
	"rounds": [[0], [1]],
}
