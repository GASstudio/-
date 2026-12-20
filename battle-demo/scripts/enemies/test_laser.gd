extends RefCounted
## 测试 · 激光（laser）
## ============================================================
## 演示辅助工具里的 laser 发射器在游戏里的落地：
##   · 先画预警线（telegraph 秒），之后才出束，出束时才伤人
##   · 命中是线段判定：站在光束上 / 贴着光束走会被打，横穿要挑空档
##   · count + arc 控制一次几道、张多开；arc = 360 就是整圈
##   · aim = true 时朝玩家；spin 是出束后的旋转速度（度/秒）
##   · 光束无视掩体和高低差（这个测试场里没有掩体）
##
## 本文件两块：
##   第 1 段：单发瞄准 → 三连扇面，略微旋转
##   第 2 段：四向十字，持续 1 秒、45°/秒旋转扫射
##
## 调这只就改这个文件；动作写法见 scripts/enemy.gd 顶部注释。

const DATA := {
	"name": "测试 · 激光",
	"kind": "normal",
	"accent": Color(0.98, 0.55, 0.65),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_laser.tscn",
	"modules": [
		{
			# 第 1 段：一发瞄准线 → 三连扇面（朝玩家），出束后慢慢转
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.5, "do": "laser", "count": 1, "aim": true,
				 "telegraph": 0.9, "beam_life": 0.6, "width": 14},
				{"t": 2.6, "do": "laser", "count": 3, "arc": 90,
				 "aim": true, "telegraph": 0.8, "beam_life": 0.5,
				 "spin": 20, "width": 12},
			],
		},
		{
			# 第 2 段：四向十字，出束后 45°/秒旋转
			"pos": Vector2(320, 180),
			"script": [
				{"t": 0.5, "do": "laser", "count": 4, "arc": 360,
				 "angle": 90, "telegraph": 0.9, "beam_life": 1.0,
				 "spin": 45, "length": 700, "width": 10},
				{"t": 2.8, "do": "laser", "count": 2, "arc": 30,
				 "angle": 90, "telegraph": 0.8, "beam_life": 0.5,
				 "width": 12},
			],
		},
	],
	"rounds": [[0], [1]],
}
