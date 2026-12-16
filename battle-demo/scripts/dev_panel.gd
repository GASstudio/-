extends CanvasLayer
## ============================================================
## 开发者面板（Autoload，名字叫 DevPanel）
## ============================================================
## 唤出：**同时按 G 和 K**（按住一个再按另一个也算）。再按一次收起。
## 另：**同时按 G 和 J** 直接进入「测试敌人界面」（scenes/test_enemy_select.tscn），
## 里面只列 test_* 的测试敌人，选一只回车就能开打。
##
## 打开时会 **暂停游戏**（get_tree().paused = true）：
##   面板自己设成 PROCESS_MODE_ALWAYS，照常响应；
##   战斗、选敌界面全部停住 —— 这很重要，
##   否则选菜单时按方向键会被 QTE 当成输入吃掉。
##
## 操作：↑↓ 选　←→ 改值　回车 执行　Esc / G+K 收起
##
## 它是全局的：选敌界面、战斗、结算、战斗调试场里都能唤出。
##
## ★ 场景跳转也在这里：选敌 / 战斗 / 调试场 / 结算。
## ★ 「无敌 / 慢放 / 无限冲刺」这类作弊只在这里管一份，
##   别在别的地方再写一套（两份状态一定会走岔）。
##
## 和旧工程（先前版本\1）那份的差别只有三处：
##   · 没有剧情标记，所以少了"写入全部剧情标记"那一项
##   · 场景表里"车站"换成"选敌"
##   · "清存档"改成"重置血量并回选敌"（这个工程本来就没有存档）
## ============================================================

## 用 preload 而不是 class_name：全局类缓存不刷新时 class_name 会直接找不到
const BattleEnemyScript := preload("res://scripts/enemy.gd")
const TEST_SELECT_SCENE := "res://scenes/test_enemy_select.tscn"

## 敌人列表直接用数据表里的顺序，面板和战斗调试场共用，不各写一遍
const ENEMY_IDS := BattleEnemyScript.ENEMY_ORDER

## 时间流速档位
const SPEEDS := [1.0, 0.5, 0.25]

## 能跳去的场景。
##   path 为空 = 打"当前选中的敌人"，场地由该敌人数据文件的 "field" 决定
const SCENES := [
	{"name": "选敌", "path": "res://scenes/enemy_select.tscn"},
	{"name": "战斗", "path": ""},
	{"name": "调试场", "path": "res://scenes/battle_lab.tscn"},
	{"name": "结算", "path": "res://scenes/result.tscn"},
]

## 菜单项。kind 决定 ←→ 和回车怎么处理：
##   toggle 开关 / speed 档位 / scene 跳场景 / choice 选一场战斗 / action 执行一次
const ITEMS := [
	{"kind": "toggle", "name": "无敌模式"},
	{"kind": "speed", "name": "时间流速"},
	{"kind": "toggle", "name": "无限冲刺"},
	{"kind": "action", "name": "回满生命"},
	{"kind": "action", "name": "敌人削到 1 血"},
	{"kind": "action", "name": "立即击杀当前敌人"},
	{"kind": "scene", "name": "跳转到场景"},
	{"kind": "choice", "name": "战斗目标（回车开打）"},
	{"kind": "action", "name": "重置血量并回选敌"},
	{"kind": "action", "name": "重开当前场景"},
]

const COL_NAME := Color(0.82, 0.88, 0.98)
const COL_SELECT := Color(1.0, 0.86, 0.42)
const COL_VALUE := Color(0.55, 0.62, 0.75)

# ---- 状态（别的脚本可以读，比如战斗调试场要用 enemy_choice 当初始敌人） ----
var is_open := false
var god := false              ## 无敌：每帧把玩家血补满
var infinite_dash := false    ## 无限冲刺：每帧把冲刺次数补到 99
var speed_index := 0          ## 时间流速档位
var enemy_choice := 0         ## 「战斗目标」选的是哪只（索引进 ENEMY_IDS）
var scene_choice := 0         ## 「跳转到场景」选的是哪个（索引进 SCENES）
var selected := 0             ## 当前选中的菜单项

var _g_down := false
var _j_down := false
var _k_down := false
## 防抖：刚开/关完的 300 毫秒内不再响应组合键。
## 用**真实毫秒**而不是累加 delta —— delta 会被 Engine.time_scale 缩放，
## 慢放到 0.25 时防抖就要 4 倍时间才解除，第二次 G+K 会被吞掉。
var _lock_until := 0

var _root: Control
var _panel: Panel
var _status: Label
var _vbox: VBoxContainer
var _rows: Array = []


func _ready() -> void:
	layer = 200                              # 盖在战斗 UI(1)、调试场(50) 之上
	process_mode = Node.PROCESS_MODE_ALWAYS  # 暂停时照样跑
	_build()
	_root.visible = false


func _exit_tree() -> void:
	get_tree().paused = false
	Engine.time_scale = 1.0


# ============================================================
#  每帧
# ============================================================

func _process(_delta: float) -> void:
	if god:
		_refill_hp()
	if infinite_dash:
		_refill_dash()

	if is_open:
		_refresh()


func _refill_hp() -> void:
	var p := _player()
	if p != null and "hp" in p:
		p.hp = p.max_hp


func _refill_dash() -> void:
	var p := _player()
	if p != null and "dash_count" in p:
		p.dash_count = 99


func _player() -> Node:
	return get_tree().get_first_node_in_group("player")


func _enemy() -> Node:
	return get_tree().get_first_node_in_group("battle_enemy")


# ============================================================
#  输入：组合键 + 菜单
# ============================================================

func _input(event: InputEvent) -> void:
	var key := event as InputEventKey
	if key == null or key.echo:
		return

	# 组合键要先处理：面板开着时它同时也是"收起"
	_track_chord(key)

	if not is_open:
		return

	# 面板开着 → 键盘全归它管，别让下面的场景也响应
	get_viewport().set_input_as_handled()

	if not key.pressed:
		return

	match key.keycode:
		KEY_UP:
			selected = (selected - 1 + ITEMS.size()) % ITEMS.size()
			_refresh()
		KEY_DOWN:
			selected = (selected + 1) % ITEMS.size()
			_refresh()
		KEY_LEFT:
			_adjust(-1)
		KEY_RIGHT:
			_adjust(1)
		KEY_ENTER, KEY_KP_ENTER:
			_activate()
		KEY_ESCAPE:
			_close()


## G+K 开/关开发者面板；G+J 进入测试敌人界面
func _track_chord(key: InputEventKey) -> void:
	if key.keycode == KEY_G:
		_g_down = key.pressed
		if key.pressed:
			if _j_down:
				_open_test_select()
			elif _k_down:
				_toggle()
	elif key.keycode == KEY_J:
		_j_down = key.pressed
		if key.pressed and _g_down:
			_open_test_select()
	elif key.keycode == KEY_K:
		_k_down = key.pressed
		if key.pressed and _g_down:
			_toggle()


func _toggle() -> void:
	var now := Time.get_ticks_msec()
	if now < _lock_until:
		return
	_lock_until = now + 300
	if is_open:
		_close()
	else:
		_open()


func _open() -> void:
	is_open = true
	selected = 0
	_root.visible = true
	get_tree().paused = true
	_refresh()


func _close() -> void:
	is_open = false
	_root.visible = false
	get_tree().paused = false


## G+J：直接去测试敌人界面。已经在测试敌人界面就不重复切场景。
func _open_test_select() -> void:
	var now := Time.get_ticks_msec()
	if now < _lock_until:
		return
	_lock_until = now + 300

	if is_open:
		_close()
	if get_tree().paused:
		get_tree().paused = false

	var current := get_tree().current_scene
	if current != null and current.scene_file_path == TEST_SELECT_SCENE:
		return
	get_tree().call_deferred("change_scene_to_file", TEST_SELECT_SCENE)


# ============================================================
#  菜单行为
# ============================================================

func _adjust(direction: int) -> void:
	match str(ITEMS[selected]["kind"]):
		"toggle":
			if selected == 0:
				god = not god
			elif selected == 2:
				infinite_dash = not infinite_dash
		"speed":
			speed_index = (speed_index + direction + SPEEDS.size()) % SPEEDS.size()
			Engine.time_scale = SPEEDS[speed_index]
		"scene":
			scene_choice = (scene_choice + direction + SCENES.size()) % SCENES.size()
		"choice":
			enemy_choice = (enemy_choice + direction + ENEMY_IDS.size()) % ENEMY_IDS.size()
	_refresh()


func _activate() -> void:
	var kind := str(ITEMS[selected]["kind"])
	match kind:
		"toggle", "speed":
			_adjust(1)          # 开关和档位：回车等于"改一下"
		"scene":
			_go_scene()
		"choice":
			_start_battle()
		"action":
			match selected:
				3: _heal()
				4: _enemy_to_one_hp()
				5: _kill_enemy()
				8: _reset_demo()
				9: _reload_scene()


# ---------------- 场景跳转 ----------------

## 「跳转到场景」：选敌 / 战斗（选中敌人）/ 调试场 / 结算
func _go_scene() -> void:
	var choice := scene_choice
	_close()                 # 先解除暂停：切场景要在非暂停状态下走

	match choice:
		0:
			get_tree().call_deferred("change_scene_to_file", "res://scenes/enemy_select.tscn")
		1:
			_start_battle()
		2:
			# 调试场会自己读 DevPanel.enemy_choice 当初始敌人，这里不用传参
			get_tree().call_deferred("change_scene_to_file", "res://scenes/battle_lab.tscn")
		3:
			# 结算界面读的是 Game.pending_*，这里造一个"刚打赢"的结果出来
			Game.pending_won = true
			Game.pending_hp = Game.MAX_HP
			get_tree().call_deferred("change_scene_to_file", "res://scenes/result.tscn")


## 「战斗目标」回车：直接用选中的这只开打，场地由它数据文件里的 field 决定
func _start_battle() -> void:
	var id: String = ENEMY_IDS[enemy_choice]
	var data := BattleEnemyScript.get_data(id)
	var arena := str(data.get("field", BattleEnemyScript.DEFAULT_FIELD))

	_close()
	Game.start_battle(id, arena)


# ---------------- 一次性动作 ----------------

func _heal() -> void:
	var p := _player()
	if p != null and "hp" in p:
		p.hp = p.max_hp


func _enemy_to_one_hp() -> void:
	var e := _enemy()
	if e != null:
		e.hp = 1


func _kill_enemy() -> void:
	var e := _enemy()
	if e != null:
		e.take_damage(e.hp)      # 打到 0 会走正常的"胜利"流程


## 这个工程没有存档，"重置"就是：忘掉上次选的那只，回选敌界面
## （血量本来就每场满血，不用管）
func _reset_demo() -> void:
	_close()
	Game.last_picked_id = ""
	get_tree().call_deferred("change_scene_to_file", "res://scenes/enemy_select.tscn")


func _reload_scene() -> void:
	_close()
	get_tree().call_deferred("reload_current_scene")


# ============================================================
#  界面
# ============================================================

func _value_of(index: int) -> String:
	match index:
		0:
			return "开" if god else "关"
		1:
			return "x%.2f" % SPEEDS[speed_index]
		2:
			return "开" if infinite_dash else "关"
		6:
			return str(SCENES[scene_choice]["name"])
		7:
			return str(ENEMY_IDS[enemy_choice])
		_:
			return "执行"


func _refresh() -> void:
	for i in _rows.size():
		var row: Dictionary = _rows[i]
		var is_sel := i == selected
		var name_label: Label = row["name"]
		var value_label: Label = row["value"]

		name_label.text = ("▶ " if is_sel else "  ") + str(ITEMS[i]["name"])
		name_label.add_theme_color_override("font_color", COL_SELECT if is_sel else COL_NAME)
		value_label.text = _value_of(i)
		value_label.add_theme_color_override("font_color", COL_SELECT if is_sel else COL_VALUE)

	_status.text = _status_text()


func _status_text() -> String:
	var scene_name := "—"
	if get_tree().current_scene != null:
		scene_name = get_tree().current_scene.name

	var hp_text := "—"
	var p := _player()
	if p != null and "hp" in p:
		hp_text = "%d/%d" % [p.hp, p.max_hp]

	var target := Game.current_enemy_id if Game.current_enemy_id != "" else "—"
	return "场景 %s　HP %s　当前敌人 %s" % [scene_name, hp_text, target]


func _build() -> void:
	_root = Control.new()
	_root.anchor_right = 1.0
	_root.anchor_bottom = 1.0
	_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_root)

	var dim := ColorRect.new()
	dim.anchor_right = 1.0
	dim.anchor_bottom = 1.0
	dim.color = Color(0.0, 0.0, 0.0, 0.62)
	dim.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(dim)

	_panel = Panel.new()
	_panel.position = Vector2(84, 8)
	_panel.size = Vector2(472, 318)
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.04, 0.05, 0.09, 0.97)
	style.border_color = Color(0.45, 0.52, 0.72, 0.95)
	style.set_border_width_all(2)
	style.set_corner_radius_all(3)
	_panel.add_theme_stylebox_override("panel", style)
	_root.add_child(_panel)

	var title := Label.new()
	title.position = Vector2(16, 8)
	title.size = Vector2(300, 24)
	title.text = "开发者面板"
	title.add_theme_font_size_override("font_size", 15)
	title.add_theme_color_override("font_color", Color(0.92, 0.96, 1.0))
	_panel.add_child(title)

	var close_hint := Label.new()
	close_hint.position = Vector2(300, 10)
	close_hint.size = Vector2(160, 20)
	close_hint.text = "G+K / Esc 收起"
	close_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	close_hint.add_theme_font_size_override("font_size", 11)
	close_hint.add_theme_color_override("font_color", COL_VALUE)
	_panel.add_child(close_hint)

	_status = Label.new()
	_status.position = Vector2(16, 34)
	_status.size = Vector2(440, 18)
	_status.add_theme_font_size_override("font_size", 11)
	_status.add_theme_color_override("font_color", Color(0.62, 0.72, 0.88))
	_panel.add_child(_status)

	var divider := ColorRect.new()
	divider.position = Vector2(16, 56)
	divider.size = Vector2(440, 1)
	divider.color = Color(0.3, 0.36, 0.5, 0.9)
	_panel.add_child(divider)

	_vbox = VBoxContainer.new()
	_vbox.position = Vector2(18, 64)
	_vbox.size = Vector2(436, 224)
	_vbox.add_theme_constant_override("separation", 3)
	_panel.add_child(_vbox)

	for item in ITEMS:
		var row := HBoxContainer.new()
		row.name = str(item["name"])

		var name_label := Label.new()
		name_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		name_label.add_theme_font_size_override("font_size", 13)

		var value_label := Label.new()
		value_label.custom_minimum_size = Vector2(112, 0)
		value_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		value_label.add_theme_font_size_override("font_size", 13)

		row.add_child(name_label)
		row.add_child(value_label)
		_vbox.add_child(row)
		_rows.append({"name": name_label, "value": value_label})

	var hint := Label.new()
	hint.position = Vector2(16, 294)
	hint.size = Vector2(440, 16)
	hint.text = "↑↓ 选择　←→ 改值　回车 执行"
	hint.add_theme_font_size_override("font_size", 10)
	hint.add_theme_color_override("font_color", COL_VALUE)
	_panel.add_child(hint)
