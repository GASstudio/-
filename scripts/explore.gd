extends Node2D
## ============================================================
## 探索场景（第一幕 · 废弃车站）
## ============================================================
## 它只干四件事：
##   1. 把玩家放进来（出生点在站台最左边）
##   2. 放两句开场旁白（只放一次，靠 Game 的剧情标记记住）
##   3. 左上角根据剧情进度显示"现在该干什么"
##   4. 全部清完后按 R 可以重开一轮（会清存档）
##
## 另外两件事不在这个文件里：
##   "碰到敌人就进战斗" → world_enemy.gd
##   "走过去就跟你说话" → talk_npc.gd
## ============================================================

@onready var hint: Label = $UI/Hint

const Lines := preload("res://scripts/lines.gd")


func _ready() -> void:
	Music.play_music("main")
	# 剧情标记一变（比如刚接过委托）就刷新左上角的提示
	Game.flag_set.connect(_on_flag_set)

	# 等一帧：让已经打赢过的敌人先把自己 queue_free 掉，再数人头
	await get_tree().process_frame
	_refresh_hint()

	# 开场旁白。已经看过就直接返回，不会重复播（标记在存档里）
	await Dialog.play_once(Lines.FLAG_INTRO, Lines.lines("intro"))
	_refresh_hint()


func _on_flag_set(_flag_name: String) -> void:
	_refresh_hint()


## 数一下场上还剩几个敌人（还没出现的也算，不然提示会提前说"清空了"）
func _count_enemies() -> int:
	var remain := 0
	for child in $Entities.get_children():
		if child.has_method("get_enemy_id"):
			remain += 1
	return remain


func _refresh_hint() -> void:
	var remain := _count_enemies()

	if not Game.has_flag(Lines.FLAG_TASK):
		hint.text = "WASD 移动　·　去站台尽头跟那个人说话"
	elif remain > 0:
		hint.text = "WASD 移动　·　剩余敌人 %d　·　HP %d" % [remain, Game.player_hp]
	else:
		hint.text = "通道清空了　·　按 R 重开一轮（会清掉存档）"


func _unhandled_input(event: InputEvent) -> void:
	# 对话框开着的时候不接管键盘（空格/回车是给对话框用的）
	if Dialog.is_open:
		return

	if not event.is_action_pressed("restart"):
		return

	# 只有全部打完才允许重开，避免误触把进度清掉
	if _count_enemies() > 0:
		return

	Game.reset_progress()
	get_tree().reload_current_scene()
