extends RefCounted
## 测试 · 锁定弹（snipe）+ 通用蓄力（charge）
## ============================================================
## 演示两件事：
##
## 1. 新弹种 "snipe"：
##    · 瞄准玩家（开火瞬间 / 蓄力开始时锁定），之后沿直线飞
##    · 射出后弹道不再变化（不会拐弯追人），速度在剧本里用 "speed" 调
##
## 2. 通用蓄力 "charge"：
##    任何发弹招式（aimed / fan / ring / wall / rain / snipe）都可以加
##    "charge": 秒数 —— 这招**先进入蓄力状态**，蓄力完才执行原本的招式。
##    · 蓄力时默认画弹道预览（"preview": false 可关）
##    · 蓄力弹默认**可被闪现穿过**（"flashable": false 可关）——
##      所以每一回合的蓄力弹都能冲刺穿过去瞬移，不会出现"这个能闪那个不能"
##    · 蓄力招式同样可以配 "shield": true（开火时上盾）
##
## 本文件里每一步都带 charge，画出来的线就是这步真正会放的弹：
##   第 1 模块：蓄力锁定弹（1.4 秒 → 1 条线 → 620 速锁定弹 → 上盾）
##               "track": true → 蓄力这 1.4 秒里一直跟着玩家转，开火瞬间才定死方向
##   第 2 模块：蓄力扇形（1.0 秒 → 5 条线）→ 蓄力锁定弹（1.0 秒 → 1 条线）
##
## 调这只就改这个文件；动作写法见 scripts/enemy.gd 顶部注释。

const DATA := {
	"name": "测试 · 锁定弹",
	"kind": "normal",
	"accent": Color(0.85, 0.55, 1.00),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_snipe.tscn",
	"modules": [
		{
			# 第 1 模块：蓄力 1.4 秒（1 条锁定弹弹道，期间跟着玩家转）→ 620 速锁定弹 → 开火上盾
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.6, "do": "snipe", "charge": 1.4, "speed": 620,
				 "track": true, "shield": true},
			],
		},
		{
			# 第 2 模块：同样"先蓄力 + 画线"再发弹 —— 扇形 5 条线，之后锁定弹 1 条线
			"pos": Vector2(120, 180),
			"script": [
				{"t": 0.4, "do": "fan", "charge": 1.0, "count": 5, "spread": 60.0,
				 "speed": 220, "shield": true},
				{"t": 2.0, "do": "snipe", "charge": 1.0, "speed": 620, "shield": true},
			],
		},
	],
	"rounds": [[0], [1]],
}
