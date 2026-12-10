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
## 玩家坐标/高度/冲刺数、场上子弹数、当前时间缩放。
##
## 按键（这些键都在 _input 里吃掉，不会传给战斗）：
##   1 2 3 4  秒切四只敌人（slime_a / slime_b / slime_c / boss）
##   Tab      换场地（battle ↔ battle_cover ↔ battle_boss）
##   G        无敌（每帧把血补满，用来专心看弹幕）
##   T        慢放（1.0 → 0.5 → 0.25 循环，调弹幕密度时很有用）
##   R        重开当前这一场
##   H        收起/展开左边面板
##
## 设计原则：**这里不复制任何战斗逻辑**。
## 它只是把原来的 battle 场景实例化进来，跑的仍然是 battle.gd / enemy.gd /
## player.gd 那一套。改了战斗代码，调试场里看到的就是改完的样子。
## 唯一的额外开关是 battle.gd 的 skip_result_screen：打完不跳结算界面。
##
## 改数值要注意：ENEMY_DATA 是脚本里的常量，改完要**重新跑**（F6），
## 不能在这个界面里热更。
## ============================================================

## 调试场自己的"敌人 → 场地"表。
## ⚠️ 正式流程里，场地是写在 explore.tscn 每个敌人的 Battle Scene 上的；
##    这张表只是给调试场用的副本，两边改了记得一起改。
const ENEMIES := [
	{"id": "slime_a", "field": "battle"},
	{"id": "slime_b", "field": "battle"},
	{"id": "slime_c", "field": "cover"},
	{"id": "boss", "field": "boss"},
]

const FIELDS := {
	"battle": "res://scenes/battle.tscn",
	"cover": "res://scenes/battle_cover.tscn",
	"boss": "res://scenes/battle_boss.tscn",
}
const FIELD_ORDER := ["battle", "cover", "boss"]

const SPEEDS := [1.0, 0.5, 0.25]
const ARROWS := {"up": "↑", "down": "↓", "left": "←", "right": "→"}
const STATE_NAMES := ["我方回合", "结算停顿", "敌方回合", "已结束"]

var _index := 0
var _field_key := ""
var _arena: Node = null
var _god := false
var _speed_index := 0

@onready var holder: Node2D = $Arena
@onready var panel: ColorRect = $HUD/Panel
@onready var info: Label = $HUD/Panel/Info
@onready var help: Label = $HUD/Help


func _ready() -> void:
	_load(0)


func _exit_tree() -> void:
	# 慢放是全局设置，离开调试场一定要还原，否则整个游戏都会变慢
	Engine.time_scale = 1.0


# ============================================================
#  载入 / 切换
# ============================================================

func _load(enemy_index: int, field_override: String = "") -> void:
	_index = clampi(enemy_index, 0, ENEMIES.size() - 1)

	var entry: Dictionary = ENEMIES[_index]
	var id := str(entry["id"])
	_field_key = field_override if field_override != "" else str(entry["field"])

	# 换场子前先把旧的那个整棵摘掉，否则场上会短暂存在两个玩家（敌人瞄错人）
	if _arena != null:
		holder.remove_child(_arena)
		_arena.queue_free()
		_arena = null

	# 战斗开始时会从 Game 里读血量；调试场每次都从满血开始
	Game.player_hp = Game.MAX_HP
	Game.current_enemy_id = id          # battle.gd 就是靠这个知道要打谁

	_arena = load(FIELDS[_field_key]).instantiate()
	_arena.skip_result_screen = true    # 打完不跳结算界面
	holder.add_child(_arena)

	_help_hint(id)


# ============================================================
#  输入（在这里吃掉，免得战斗也响应）
# ============================================================

func _input(event: InputEvent) -> void:
	var key := event as InputEventKey
	if key == null or not key.pressed or key.echo:
		return

	match key.keycode:
		KEY_1:
			_load(0)
		KEY_2:
			_load(1)
		KEY_3:
			_load(2)
		KEY_4:
			_load(3)
		KEY_TAB:
			var next := (FIELD_ORDER.find(_field_key) + 1) % FIELD_ORDER.size()
			_load(_index, FIELD_ORDER[next])
		KEY_R:
			_load(_index, _field_key)
		KEY_G:
			_god = not _god
		KEY_T:
			_speed_index = (_speed_index + 1) % SPEEDS.size()
			Engine.time_scale = SPEEDS[_speed_index]
		KEY_H:
			panel.visible = not panel.visible
			help.visible = panel.visible
		_:
			return

	get_viewport().set_input_as_handled()


# ============================================================
#  每帧：无敌 + 刷新面板
# ============================================================

func _process(_delta: float) -> void:
	if _god:
		var p := _player()
		if p != null:
			p.hp = p.max_hp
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
		% [str(ENEMIES[_index]["id"]), _index + 1, e.hp, e.max_hp])
	lines.append("场地  %s" % _field_key)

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

	# ---- 调试开关状态 ----
	lines.append("速度  x%s   无敌 %s"
		% [str(SPEEDS[_speed_index]), "开" if _god else "关"])

	if int(b.state) == 3:   # OVER
		lines.append("—— 本场结束：R 重开 ——")

	info.text = "\n".join(lines)


func _help_hint(id: String) -> void:
	help.text = "%s　|　1~4 切敌人　Tab 换场地　G 无敌　T 慢放　R 重开　H 收面板" % id
