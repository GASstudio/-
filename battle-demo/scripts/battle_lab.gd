extends Node2D
## ============================================================
## 战斗调试场（开发用；正式流程永远进不到这里）
## ============================================================
## 怎么用：
##   编辑器里打开 scenes/battle_lab.tscn → 按 **F6**（只跑这个场景）
##   不用走地图、不用等对话、不用碰探索相关的任何文件。
##
## 屏幕上会实时摊开战斗内部状态：敌人血量、模式、当前段、
## QTE 的正确顺序、已经按到第几拍、现在结算会打多少伤害、
## 玩家坐标/高度/冲刺数、场上子弹数。
##
## 按键：
##   Tab      换场地（battle / battle_cover / battle_boss）
##   R        重开当前这一场
##   H        收起/展开左边面板
##   G + J    **测试敌人界面**：只列 test_* 测试敌人，选一只回车开打
##   G + K    **开发者面板**：切目标敌人、无敌、慢放、直接开打（dev_panel.gd）
##
## 注意：这里**没有数字键切敌人**了。切目标用开发者面板（G+K）：
## 「战斗目标」选好 → 回车开打，或者「跳转到场景」选"调试场"再进；
## 换测试敌人用 G+J 的测试敌人界面（只列 test_*）。
## 调试场第一次进来时，用的就是面板里当前选中的那只敌人。
##
## 作弊开关不在这里做：无敌和慢放统一由 DevPanel 管一份，
## 这里只负责"换敌人、换场地、看数值"。
##
## 设计原则：**这里不复制任何战斗逻辑**。
## 它只是把原来的 battle 场景实例化进来，跑的仍然是 battle.gd / enemy.gd /
## player.gd 那一套。改了战斗代码，调试场里看到的就是改完的样子。
##
## 改数值要注意：每只敌人的数据在 scripts/enemies/<id>.gd 里，改完要**重新跑**（F6），
## 不能在这个界面里热更。
## ============================================================

## 用 preload 而不是 class_name：全局类缓存不刷新时 class_name 会直接找不到
const BattleEnemyScript := preload("res://scripts/enemy.gd")

## 敌人列表共用数据表里的顺序（开发者面板也用这一份，不各写一遍）
const ENEMY_IDS := BattleEnemyScript.ENEMY_ORDER

## Tab 轮换的场地表。每只敌人"默认"用哪张，写在它自己数据文件的 "field" 里。
const ARENAS := [
	"res://scenes/battle.tscn",
	"res://scenes/battle_cover.tscn",
	"res://scenes/battle_boss.tscn",
]

const SPEED_TEXT := {1.0: "x1.00", 0.5: "x0.50", 0.25: "x0.25"}
const ARROWS := {"up": "↑", "down": "↓", "left": "←", "right": "→"}
const STATE_NAMES := ["我方回合", "结算停顿", "敌方回合", "已结束"]

var _index := 0
var _arena_path := ""
var _arena: Node = null

@onready var holder: Node2D = $Arena
@onready var panel: ColorRect = $HUD/Panel
@onready var info: Label = $HUD/Panel/Info
@onready var help: Label = $HUD/Help


func _ready() -> void:
	# 初始敌人 = 开发者面板里「战斗目标」选中的那只（默认第一只）
	_load(DevPanel.enemy_choice)


# ============================================================
#  载入 / 切换
# ============================================================

func _load(enemy_index: int, arena_override: String = "") -> void:
	_index = clampi(enemy_index, 0, ENEMY_IDS.size() - 1)
	var id: String = ENEMY_IDS[_index]

	# 场地优先用调用方指定的（Tab），否则用数据表里这只敌人的默认场地
	var data := BattleEnemyScript.get_data(id)
	_arena_path = arena_override if arena_override != "" \
		else str(data.get("field", BattleEnemyScript.DEFAULT_FIELD))

	# 换场子前先把旧的那个整棵摘掉，否则场上会短暂存在两个玩家（敌人瞄错人）
	if _arena != null:
		holder.remove_child(_arena)
		_arena.queue_free()
		_arena = null

	Game.current_enemy_id = id          # battle.gd 就是靠这个知道要打谁

	_arena = load(_arena_path).instantiate()
	_arena.skip_result_screen = true    # 打完不跳结算界面
	holder.add_child(_arena)

	help.text = "%s　|　Tab 换场地　R 重开　H 收面板　G+J 测试敌人　G+K 开发者面板" % id


# ============================================================
#  输入
# ============================================================

func _input(event: InputEvent) -> void:
	var key := event as InputEventKey
	if key == null or not key.pressed or key.echo:
		return

	match key.keycode:
		KEY_TAB:
			var next := (ARENAS.find(_arena_path) + 1) % ARENAS.size()
			_load(_index, ARENAS[next])
		KEY_R:
			_load(_index, _arena_path)
		KEY_H:
			panel.visible = not panel.visible
			help.visible = panel.visible
		_:
			return

	get_viewport().set_input_as_handled()


# ============================================================
#  每帧刷新面板
# ============================================================

func _process(_delta: float) -> void:
	if panel.visible:
		_update_info()


func _player() -> Node:
	return get_tree().get_first_node_in_group("player")


func _update_info() -> void:
	var b := _arena
	if b == null:
		info.text = "（没有战斗场景）"
		return

	var e: Node = b.enemy
	var lines: PackedStringArray = []

	# ---- 这一场是谁、在哪里 ----
	lines.append("敌人  %s  [%d/4]  HP %d/%d"
		% [str(ENEMY_IDS[_index]), _index + 1, e.hp, e.max_hp])
	lines.append("场地  %s" % _arena_path.get_file().get_basename())

	# ---- 模式 / 段 ----
	if e.mode_name == "chase":
		lines.append("模式  追猎  段 %d/%d  路线 %d"
			% [b._route_step + 1, b._route.size(), b._route_index + 1])
	else:
		lines.append("模式  循环  段 %d/%d"
			% [b._module_index + 1, e.module_count()])

	# ---- 状态机 ----
	lines.append("状态  %s" % STATE_NAMES[int(b.state)])

	# ---- 敌方这段放到哪了（调节奏看这个）----
	if b.state == 2:      # ENEMY_TURN
		lines.append("本段  %.1f / %.1f 秒" % [e._elapsed, e._script_end])
		lines.append("子弹  %d 枚" % b.bullets.get_child_count())

	# ---- QTE ----
	if b.state == 0:      # PLAYER_TURN
		var seq := ""
		for d in b.sequence:
			seq += str(ARROWS.get(str(d), "?"))
		lines.append("QTE   %s  [%s]" % [seq, str(b.cue_phase)])
		lines.append("拍    %d/4   命中 %d   结算 %d"
			% [b.step, b.hits, b._damage_for(b.hits)])

	# ---- 玩家 ----
	var p: Node2D = _player()
	if p != null:
		lines.append("玩家  (%d,%d)  台 %d  冲刺 %d"
			% [int(p.global_position.x), int(p.global_position.y), p.elevation, p.dash_count])
		lines.append("      HP %d/%d  无敌 %.1f" % [p.hp, p.max_hp, p.invuln])

	# ---- 全局作弊开关（都在开发者面板里） ----
	var speed_text: String = SPEED_TEXT.get(Engine.time_scale, "x%.2f" % Engine.time_scale)
	lines.append("速度  %s   无敌 %s   无限冲 %s"
		% [speed_text, "开" if DevPanel.god else "关", "开" if DevPanel.infinite_dash else "关"])

	if int(b.state) == 3:   # OVER
		lines.append("—— 本场结束：R 重开 ——")

	info.text = "\n".join(lines)
