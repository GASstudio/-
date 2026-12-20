extends RefCounted
## 测试 · 闪电（lightning）
## ============================================================
## 演示落雷（lightning）在游戏里的落地：
##   · 先预警 telegraph 秒（危险雷柱），再落下折线电光
##   · positions 指定每道起点：数字 = 顶边 x；[x, y] = 起点；[x, y, angle] = 单独角度
##   · angle 调整这一组的方向（0 右 / 90 下），length 调整长度（不写 = 弹幕盒高度）
##   · 不写 positions 时仍然按 count 在顶边随机 x 生成
##   · 雷电无视掩体和高台（直接扣血）；冲刺/无敌帧仍然有效
##   · count 是这一轮几道雷柱，width 是雷柱宽度，life 是电光持续时间
##   · 动作可选 "damage" 覆盖这一发的伤害
##
## 本文件两块：
##   第 1 段：固定 x 三连竖雷 → 扇形 → 统一斜角的三连雷
##   第 2 段：锁定弹 → 四道各自角度的雷
##
## 调这只就改这个文件；动作写法见 scripts/enemy.gd 顶部注释。
## ============================================================

const DATA := {
	"name": "测试 · 闪电",
	"kind": "normal",
	"accent": Color(0.55, 0.85, 1.00),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_lightning.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				# 三连竖雷：positions 写数字 = 各自从顶边的 x 落下来
				{"t": 0.5, "do": "lightning", "positions": [120, 320, 520],
				 "width": 30, "telegraph": 0.8, "life": 0.18},
				{"t": 1.7, "do": "fan", "count": 5, "spread": 60.0},
				# 斜着落：三道都从 [x, 20] 出发，统一 angle=105、length=430
				{"t": 2.8, "do": "lightning", "positions": [[100, 20], [320, 20], [540, 20]],
				 "angle": 105, "length": 430, "width": 24, "telegraph": 0.7, "life": 0.16},
			],
		},
		{
			"pos": Vector2(120, 180),
			"script": [
				{"t": 0.4, "do": "snipe"},
				# 每道各自角度：[x, y, angle] 的第三个数字覆盖这一道的 angle
				{"t": 1.4, "do": "lightning",
				 "positions": [[80, 20, 100], [250, 20, 90], [420, 20, 80], [590, 20, 90]],
				 "length": 420, "width": 24, "telegraph": 0.6, "life": 0.2, "damage": 1},
			],
		},
	],
	"rounds": [[0], [1]],
}
