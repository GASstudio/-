extends RefCounted
## 测试 · 轨迹（path）
## ============================================================
## 轨迹是「手划折线生成的普通弹」：
##   · points 是一串世界坐标折线，至少 2 个点
##   · count 颗普通弹按 spacing 排在折线上，一起沿折线前进
##   · 走完整条线后沿最后一段方向继续直飞
##   · 子弹仍是普通弹：默认被掩体挡、受高度规则约束；可写 pierce / high
##   · 没有预警；从 t 开始直接生成，可写 speed / life / flashable
##
## 本文件两块：
##   第 1 段：S 形折线 → 扇形
##   第 2 段：左右往返折线 → 短折线
##
## 调这只就改这个文件；动作写法见 scripts/enemy.gd 顶部注释。

const DATA := {
	"name": "测试 · 轨迹",
	"kind": "normal",
	"accent": Color(0.35, 0.78, 0.95),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_path.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				# 一条 S 形折线：10 颗普通弹沿它排队走
				{"t": 0.5, "do": "path",
				 "points": [[520, 180], [430, 90], [320, 210], [180, 120], [60, 220]],
				 "count": 10, "spacing": 30, "speed": 220},
				{"t": 2.4, "do": "fan", "count": 5, "spread": 60.0},
			],
		},
		{
			"pos": Vector2(120, 180),
			"script": [
				# 左右往返的长折线
				{"t": 0.5, "do": "path",
				 "points": [[120, 180], [200, 300], [340, 220], [470, 300], [590, 180]],
				 "count": 12, "spacing": 26, "speed": 240},
				# 一条更短的折线，速度更快
				{"t": 2.2, "do": "path",
				 "points": [[520, 90], [420, 180], [520, 270]],
				 "count": 6, "spacing": 36, "speed": 280, "life": 8.0},
			],
		},
	],
	"rounds": [[0], [1]],
}
