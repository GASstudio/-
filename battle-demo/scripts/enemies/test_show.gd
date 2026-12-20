extends RefCounted
## 测试 · 考官（综合课）
## 不是"一招一只"，而是把回合设计手法排成一门课，每回合只教一件事：
##   第 1 课 瞄准（教） → 第 2 课 留缝（教） → 第 3 课 双层（考）
##   → 第 4 课 压场（变） → 第 5 课 谢幕（组合）
## loop 模式每回合自动换下一段，站着不动就能依次看完五课，循环后回到第 1 课。
## 调课程就改这个文件，不影响别的敌人。动作写法见 scripts/enemy.gd 顶部注释。

const DATA := {
	"name": "测试 · 考官",
	"kind": "normal",
	"accent": Color(0.35, 0.85, 0.65),
	"hp": 120,                     # 血给厚一点：够把五课全听完
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_show.tscn",
	"modules": [
		{
			# 第 1 课 · 瞄准（教）：只有单发和一个小扇形，速度故意慢
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.4, "do": "aimed", "speed": 140},
				{"t": 1.4, "do": "aimed", "speed": 140},
				{"t": 2.4, "do": "fan", "count": 5, "spread": 60.0, "speed": 170},
			],
		},
		{
			# 第 2 课 · 留缝（教）：缝 中 → 左 → 右，逼你跟着缝横向挪
			"pos": Vector2(120, 180),
			"script": [
				{"t": 0.3, "do": "wall", "count": 9, "spacing": 32, "gap_index": 4, "speed": 170},
				{"t": 1.3, "do": "wall", "count": 9, "spacing": 32, "gap_index": 1, "speed": 180},
				{"t": 2.3, "do": "wall", "count": 9, "spacing": 32, "gap_index": 7, "speed": 190},
			],
		},
		{
			# 第 3 课 · 双层（考）：快扇形压走位 + 慢弹雨，快的躲、慢的绕
			"pos": Vector2(320, 90),
			"script": [
				{"t": 0.4, "do": "fan", "count": 7, "spread": 50.0, "speed": 230},
				{"t": 1.6, "do": "rain", "count": 5, "speed": 120},
				{"t": 2.6, "do": "fan", "count": 9, "spread": 70.0, "speed": 230},
			],
		},
		{
			# 第 4 课 · 压场（变）：场地先收窄，再放两环错开的花瓣，收招还原
			"pos": Vector2(320, 180),
			"script": [
				{"t": 0.3, "do": "arena", "w": 480, "h": 240, "time": 0.5},
				{"t": 1.2, "do": "ring", "count": 10, "speed": 150, "phase": 0},
				{"t": 2.2, "do": "ring", "count": 10, "speed": 150, "phase": 18},
				{"t": 3.4, "do": "arena", "reset": true, "time": 0.5},
			],
		},
		{
			# 第 5 课 · 谢幕（组合）：蓄力当预告 → 换位 → 高弹收尾
			"pos": Vector2(320, 180),
			"script": [
				{"t": 0.3, "do": "burst", "charge": 0.8, "count": 11, "spread": 80.0},
				{"t": 1.8, "do": "swap"},
				{"t": 2.0, "do": "ring", "count": 12, "speed": 170},
				{"t": 3.2, "do": "aimed", "high": true, "speed": 260},
			],
		},
	],
	"rounds": [[0], [1], [2], [3], [4]],
}
