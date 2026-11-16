extends Node2D
## ============================================================
## 探索场景（一张房间）
## ============================================================
## 它只干三件事：
##   1. 把玩家放进来
##   2. 进场时数一下还剩几个敌人，显示在左上角
##   3. 全部清完后按 R 可以重开一轮（会清存档）
##
## "碰到敌人就进战斗" 是 world_enemy.gd 的事，不在这里。
## ============================================================

@onready var hint: Label = $UI/Hint


func _ready() -> void:
	Music.play_music("main")
	# 等一帧，让已经打赢的敌人先把自己 queue_free 掉
	await get_tree().process_frame
	_refresh_hint()


func _refresh_hint() -> void:
	var remain := 0
	for child in $Entities.get_children():
		if child.has_method("get_enemy_id"):
			remain += 1

	if remain > 0:
		hint.text = "WASD 移动　·　剩余敌人 %d　·　HP %d" % [remain, Game.player_hp]
	else:
		hint.text = "全部清理完毕！　按 R 重开一轮（会清掉存档）"


func _unhandled_input(event: InputEvent) -> void:
	if not event.is_action_pressed("restart"):
		return

	# 只有全部打完才允许重开，避免误触把进度清掉
	var remain := 0
	for child in $Entities.get_children():
		if child.has_method("get_enemy_id"):
			remain += 1

	if remain > 0:
		return

	Game.reset_progress()
	get_tree().reload_current_scene()
