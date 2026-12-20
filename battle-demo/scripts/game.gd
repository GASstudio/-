extends Node
## ============================================================
## 全局状态（Autoload，跨场景不消失）
## ============================================================
## 这个工程没有剧情和存档，Game 只记战斗之间要传的东西：
##   current_enemy_id 正在和谁打
##   last_picked_id   上次从选敌界面选了谁（打回来自动停在同一格）
##
## 血量**不跨场共享**：每场战斗独立、开场满血（battle.gd 自己置满）。
## 结算界面上显示的"剩余 HP"只是展示，不会带进下一场。
##
## 流程：选敌界面 → 战斗 → 结算 → 回选敌界面
## ============================================================

const MAX_HP := 20

## 结算界面按确认后回到哪
const SELECT_SCENE := "res://scenes/enemy_select.tscn"
## 测试敌人界面的场景路径
const TEST_SELECT_SCENE := "res://scenes/test_enemy_select.tscn"

var current_enemy_id := ""
var last_picked_id := ""
## 这一场打完之后结算界面按"继续"要去哪：
## 正式选敌开打 → 主选敌界面；测试敌人界面开打 → 测试敌人界面
var battle_return_scene := SELECT_SCENE

# 战斗结束到"结算界面"之间要带过去的东西（只给结果页展示用）
var pending_won := false
var pending_hp := 0

## 本次启动是否已经看过开局的「操作按键」教程（一局游戏只弹一次；重新启动会再弹）
var tutorial_seen := false


# ============================================================
#  场景流转
# ============================================================

## 从选敌界面进入战斗
func start_battle(enemy_id: String, scene_path: String = "res://scenes/battle.tscn",
		return_scene: String = SELECT_SCENE) -> void:
	current_enemy_id = enemy_id
	last_picked_id = enemy_id
	battle_return_scene = return_scene
	get_tree().call_deferred("change_scene_to_file", scene_path)


## 战斗结束 → 去结算界面（还没真正结算，只是先把结果带过去）
func go_to_result(won: bool, hp: int) -> void:
	pending_won = won
	pending_hp = hp
	get_tree().call_deferred("change_scene_to_file", "res://scenes/result.tscn")


## 结算界面点"继续"后调用：回选敌界面。
## 血量不跨场共享 —— 每场开打都是满血，这里不需要把血量带回去。
func finish_battle() -> void:
	current_enemy_id = ""
	get_tree().call_deferred("change_scene_to_file", battle_return_scene)
