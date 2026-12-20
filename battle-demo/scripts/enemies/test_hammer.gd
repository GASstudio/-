extends RefCounted
## 测试 · 重锤（hammer）
## ============================================================
## 演示重锤弹幕在游戏里的落地：
##   · 生成时锤子占位图出现在受击范围上方，地上画出受击范围
##   · 等待 telegraph 秒后锤子砸下，玩家中心在范围内才吃伤害
##   · 不写 x/y → 打玩家当前位置；写 x/y → 固定落点（范围中心）
##   · 受击范围形状可改：shape = rect（默认）/ circle / ellipse / polygon
##     rect 用 w/h，circle 用 r，ellipse 用 w/h，polygon 用相对中心的 points
##   · 锤子落地只判一次伤害，走开就行；冲刺 / 无敌帧也能躲
##
## 本文件两块：
##   第 1 段：圆（打当前位置）→ 椭圆 → 矩形 → 菱形多边形
##   第 2 段：三角形多边形（打当前位置）→ 圆（固定中心）
##
## 调这只就改这个文件；动作写法见 scripts/enemy.gd 顶部注释。
## ============================================================

const DATA := {
	"name": "测试 · 重锤",
	"kind": "normal",
	"accent": Color(0.95, 0.58, 0.28),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_hammer.tscn",
	"modules": [
		{
			# 第 1 段：四种受击形状轮流来一遍
			"pos": Vector2(520, 180),
			"script": [
				# 圆：打玩家当前位置，r=50
				{"t": 0.4, "do": "hammer", "shape": "circle", "r": 50.0, "telegraph": 0.9},
				# 椭圆：固定打场地中央，外接矩形宽 140、高 80
				{"t": 1.7, "do": "hammer", "x": 320.0, "y": 180.0,
				 "shape": "ellipse", "w": 140.0, "h": 80.0, "telegraph": 0.8},
				# 矩形：固定打左侧
				{"t": 3.0, "do": "hammer", "x": 120.0, "y": 180.0,
				 "shape": "rect", "w": 90.0, "h": 64.0, "telegraph": 0.8},
				# 菱形多边形：固定打右侧，points 是相对范围中心的坐标
				{"t": 4.3, "do": "hammer", "x": 520.0, "y": 180.0,
				 "shape": "polygon", "points": [[0.0, -48.0], [48.0, 0.0], [0.0, 48.0], [-48.0, 0.0]],
				 "telegraph": 0.9},
			],
		},
		{
			# 第 2 段：三角形（打当前位置）→ 圆（固定中心）
			"pos": Vector2(320, 180),
			"script": [
				{"t": 0.5, "do": "hammer", "shape": "polygon",
				 "points": [[0.0, -55.0], [55.0, 35.0], [-55.0, 35.0]], "telegraph": 0.9},
				{"t": 2.2, "do": "hammer", "x": 320.0, "y": 180.0,
				 "shape": "circle", "r": 52.0, "telegraph": 0.8},
			],
		},
	],
	"rounds": [[0], [1]],
}
