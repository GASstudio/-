extends Node
## ============================================================
## 全局状态（Autoload，跨场景不消失）+ 存档
## ============================================================
## 记四件事：
##   player_hp        玩家当前血量（战斗结束写回，下一场接着用）
##   defeated_enemies 已经打赢过的敌人 id
##   current_enemy_id 正在和谁打
##   flags            剧情进度标记（接过委托、看过开场……）
##
## 存档是 JSON，写在 user://save.json（Windows 上在
## C:\Users\你的名字\AppData\Roaming\Godot\app_userdata\回合制战斗·骨架\ 里）
## ============================================================

const MAX_HP := 20

## 存档路径。测试时可以临时改到别处。
var save_path := "user://save.json"

var player_hp := MAX_HP
var defeated_enemies: Array[String] = []
var current_enemy_id := ""

## 剧情进度标记：已经"发生过什么"（接了委托、看过开场旁白……）
## 和 defeated_enemies 分开：那个是"打赢过谁"，这个是"故事走到哪了"。
## 标记跟着存档走，所以第二次进游戏不会重播开场。
var flags: Array[String] = []

## 某个标记被设上时发一下。地图上的敌人可以靠它"到点才出现"。
signal flag_set(flag_name: String)

# 战斗结束到"结算界面"之间要带过去的东西
var pending_won := false
var pending_hp := 0


func _ready() -> void:
	load_game()


# ============================================================
#  场景流转
# ============================================================


## 从探索场景进入战斗
func start_battle(enemy_id: String, scene_path: String = "res://scenes/battle.tscn") -> void:
	current_enemy_id = enemy_id
	get_tree().call_deferred("change_scene_to_file", scene_path)


## 战斗结束 → 去结算界面（还没真正结算，只是先把结果带过去）
func go_to_result(won: bool, hp: int) -> void:
	pending_won = won
	pending_hp = hp
	get_tree().call_deferred("change_scene_to_file", "res://scenes/result.tscn")


## 结算界面点"继续"后调用：记战绩、写存档、回探索
func finish_battle(won: bool, hp: int) -> void:
	if won:
		player_hp = maxi(hp, 1)
		if current_enemy_id != "" and not defeated_enemies.has(current_enemy_id):
			defeated_enemies.append(current_enemy_id)
	else:
		player_hp = MAX_HP      # 输了回满，骨架阶段不惩罚玩家

	current_enemy_id = ""
	save_game()
	get_tree().call_deferred("change_scene_to_file", "res://scenes/explore.tscn")


func is_defeated(enemy_id: String) -> bool:
	return defeated_enemies.has(enemy_id)


# ============================================================
#  剧情标记
# ============================================================

func has_flag(flag_name: String) -> bool:
	return flags.has(flag_name)


## 记一个标记（记过就不会重复记），顺便存档、顺便通知在等它的敌人
func set_flag(flag_name: String) -> void:
	if flag_name == "" or flags.has(flag_name):
		return
	flags.append(flag_name)
	save_game()
	flag_set.emit(flag_name)


func reset_progress() -> void:
	player_hp = MAX_HP
	defeated_enemies.clear()
	current_enemy_id = ""
	flags.clear()
	save_game()


# ============================================================
#  存档
# ============================================================

func save_game() -> void:
	var data := {
		"version": 2,
		"player_hp": player_hp,
		"defeated": defeated_enemies,
		"flags": flags,
	}
	var file := FileAccess.open(save_path, FileAccess.WRITE)
	if file == null:
		push_warning("存档写入失败：%s" % save_path)
		return
	file.store_string(JSON.stringify(data, "\t"))
	file.close()


func load_game() -> void:
	if not FileAccess.file_exists(save_path):
		return

	var file := FileAccess.open(save_path, FileAccess.READ)
	if file == null:
		return
	var text := file.get_as_text()
	file.close()

	var data: Variant = JSON.parse_string(text)
	if typeof(data) != TYPE_DICTIONARY:
		return

	player_hp = clampi(int(data.get("player_hp", MAX_HP)), 1, MAX_HP)

	defeated_enemies.clear()
	var list: Variant = data.get("defeated", [])
	if list is Array:
		for item in list:
			defeated_enemies.append(str(item))

	# v1 的存档没有 flags 这一段，读不到就当空——旧存档照样能用
	flags.clear()
	var saved_flags: Variant = data.get("flags", [])
	if saved_flags is Array:
		for item in saved_flags:
			flags.append(str(item))


func has_save() -> bool:
	return FileAccess.file_exists(save_path)


## 删掉存档（想从头玩）
func delete_save() -> void:
	if FileAccess.file_exists(save_path):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(save_path))
