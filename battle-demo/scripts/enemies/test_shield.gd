extends RefCounted
## 测试 · 蓄力护盾（示范机制）
## ============================================================
## 这是一只"演示一种完整玩法"的敌人：
##
##   1. 蓄力时**显示弹幕射击路径**（burst 步的 "preview": true）
##      —— 每条淡色的线就是 1.4 秒后那颗弹会走的路线；蓄力开始时锁定方向。
##   2. 开火瞬间**敌人获得护盾**（"shield": true）
##      —— 护盾期间 QTE 伤害被挡下。
##   3. 破盾两种方式：
##        · **闪现**：冲刺穿过这轮蓄力弹（"flashable": true）→ 不扣血，
##          直接瞬移到敌人面前并进入 QTE（正式版这里换成一段跳过去的动画）。
##        · **QTE 命中 ≥3 次**（"shield_break_hits" 可调，默认 3）→ 破盾，
##          并且这一击的伤害生效。
##   4. 护盾没破之前，QTE 命中再高也只掉盾不掉血。
##
## 调这套机制就改这个文件；动作写法见 scripts/enemy.gd 顶部注释。

const DATA := {
	"name": "测试 · 蓄力护盾",
	"kind": "normal",
	"accent": Color(0.55, 0.85, 1.00),
	"hp": 60,
	"mode": "loop",
	"after_player_turn": "boss_swap",
	"field": "res://scenes/arenas/test_shield.tscn",
	"modules": [
		{
			"pos": Vector2(520, 180),
			"script": [
				# 1.4 秒蓄力：屏幕上画出 9 条弹道；开火时上盾；这 9 颗弹都能被闪现穿过去
				{
					"t": 0.6, "do": "burst", "charge": 1.4,
					"count": 9, "spread": 80.0, "speed": 260,
					"preview": true, "shield": true, "flashable": true,
				},
			],
		},
	],
	"rounds": [[0]],
}
