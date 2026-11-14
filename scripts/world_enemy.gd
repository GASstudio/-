extends Node2D
## ============================================================
## 地图上的敌人：碰到玩家就进战斗
## ============================================================
## 两个要点：
##   1. 出生时先问 Game"我是不是已经被打赢过" —— 赢过的直接消失
##   2. 用 Area2D 检测碰撞，不用物理阻挡（撞上去不会卡住玩家）
##
## 想加新敌人：复制这个场景，改 enemy_id 和位置即可。
## ============================================================

## 唯一编号。打赢后 Game 会记住它，下次进地图就不再出现。
@export var enemy_id := "slime"

## 打它时用哪张战斗场地。
## 想做"不同敌人不同地形"，复制一份 battle.tscn 改掩体，然后在这里选。
@export_file("*.tscn") var battle_scene := "res://scenes/battle.tscn"

## 出现条件写在 enemy.gd 的 ENEMY_DATA 里（那个敌人的 "requires" 字段）。
## 这里不再用场景属性，避免编辑器重存场景时把属性弄丢。

var _triggered := false

@onready var touch: Area2D = $Touch


func _ready() -> void:
	# 已经打赢过 → 不出现
	if Game.is_defeated(enemy_id):
		queue_free()
		return

	# 出场条件没满足 → 不出现（比如 Boss 要等三只杂兵都打完）
	var data: Dictionary = BattleEnemy.ENEMY_DATA.get(enemy_id, {})
	var requires: Variant = data.get("requires", [])
	if requires is Array:
		for required_id in requires:
			if not Game.is_defeated(str(required_id)):
				queue_free()
				return

	touch.body_entered.connect(_on_body_entered)


func get_enemy_id() -> String:
	return enemy_id


func _on_body_entered(body: Node2D) -> void:
	if _triggered or not body.is_in_group("player"):
		return

	_triggered = true                 # 防止同一帧重复触发
	Sfx.play("select")
	Game.start_battle(enemy_id, battle_scene)
