extends Control
## ============================================================
## 结算界面：打赢 / 打输都走这里
## ============================================================
## 它只负责"显示结果 + 等玩家按一下"，真正的记账在 Game.finish_battle()。
## 按完回到开打前的选敌界面（正式选敌 / 测试敌人界面分开）；血量不跨场共享，每场都满血重开。
## ============================================================

const BattleEnemyScript := preload("res://scripts/enemy.gd")

@onready var title: Label = $Panel/Title
@onready var detail: Label = $Panel/Detail
@onready var hint: Label = $Panel/Hint

var _confirmed := false


## 敌人 id 转显示名（数据文件里没写 name 就退回 id）
func _enemy_name() -> String:
	var data := BattleEnemyScript.get_data(Game.current_enemy_id)
	return str(data.get("name", Game.current_enemy_id))


func _ready() -> void:
	var won := Game.pending_won

	if won:
		title.text = "胜　利"
		title.modulate = Color(1.0, 0.9, 0.4)
		detail.text = "击败了「%s」　剩余 HP %d" % [_enemy_name(), Game.pending_hp]
		Sfx.play("win")
	else:
		title.text = "被 击 败"
		title.modulate = Color(1.0, 0.45, 0.45)
		detail.text = "倒在了「%s」面前　HP 已回满" % _enemy_name()
		Sfx.play("wrong")

	hint.text = "按 空格 / 回车 继续"

	# 防止玩家在切换瞬间连按导致重复结算
	await get_tree().create_timer(0.25).timeout
	_confirmed = false


func _unhandled_input(event: InputEvent) -> void:
	if _confirmed:
		return
	if event.is_action_pressed("ui_accept") or event.is_action_pressed("restart"):
		_confirmed = true
		Sfx.play("click")
		Game.finish_battle()
