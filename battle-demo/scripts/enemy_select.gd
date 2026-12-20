extends Control
## ============================================================
## 选敌界面（两种用法共用这个脚本）
## ============================================================
##   正常选敌（scenes/enemy_select.tscn）：只列正式敌人
##   测试敌人（scenes/test_enemy_select.tscn，test_only = true）：只列 test_* 测试敌人
##
## 照着参考图做的：纯黑底、一排方格子、选中的边框变黄、
## 里面是白色剪影；下面两个勾选框（ENGLISH / NOOB MODE）。
##
## 敌人列表**不在这里写死**：直接读 enemy.gd 的 ENEMY_ORDER + 每只自己的数据文件，
## 名字 / 体型 / 配色 / 打哪张场地都在数据表里。加敌人只改数据表一处。
##
## 交互：
##   · 鼠标移到屏幕**左/右边缘** → 整排格子往左/右滚（界面移动）
##   · 点击格子 → 选中
##   · ← / → 也能选，会自动把选中的滚进画面
##   · 回车 / 空格 → 确认，进战斗
## ============================================================

const SlotScript := preload("res://scripts/enemy_slot.gd")
const CheckScript := preload("res://scripts/check_box.gd")
const BattleEnemyScript := preload("res://scripts/enemy.gd")

# ---- 排版参数（改这里就能调间距/大小）----
const SLOT_SIZE := 108.0     ## 格子边长
const PITCH := 192.0         ## 两个格子中心距（含间距）
const PAD := 60.0            ## 第一个格子离屏幕左边的距离
const ROW_Y := 82.0          ## 格子顶部

## 测试敌人界面的场景路径（从测试敌人开打，结算后也回这里）
const TEST_SELECT_SCENE := "res://scenes/test_enemy_select.tscn"

# ---- 滚动 ----
const EDGE_ZONE := 96.0      ## 鼠标进入左右这么多像素就开始滚
const SCROLL_SPEED := 560.0  ## 每秒滚多少像素

## true = 测试敌人界面：只列 test_* 的测试敌人，不显示 ENGLISH / NOOB MODE
@export var test_only := false

var selected := 0
var scroll := 0.0            ## 已经滚了多少（0 = 最左）
var english := false
var noob_mode := false

var _enemies: Array = []     ## 由数据文件生成
var _track: Control
var _slots: Array = []
var _name_label: Label
var _tutorial: Control = null   ## 开局「操作按键」教程（显示时为全屏遮罩）


func _ready() -> void:
	_enemies = _build_enemy_list()

	# 上次打完停在哪只，回来还停在哪只（在当前这份列表里找：正式和测试分开）
	if Game.last_picked_id != "":
		for i in _enemies.size():
			if str(_enemies[i]["id"]) == Game.last_picked_id:
				selected = i
				break

	_build_slots()
	_build_hud()
	_ensure_visible(selected)
	_refresh()
	_maybe_show_tutorial()


## 把数据表变成界面要用的列表（顺序就是 ENEMY_ORDER，按 test_ 前缀过滤）
func _build_enemy_list() -> Array:
	var out: Array = []
	for id in BattleEnemyScript.ENEMY_ORDER:
		if BattleEnemyScript.is_test_enemy(str(id)) != test_only:
			continue
		var data := BattleEnemyScript.get_data(id)
		out.append({
			"id": str(id),
			"name": str(data.get("name", str(id))),
			"kind": str(data.get("kind", "normal")),
			"accent": data.get("accent", Color(0.9, 0.3, 0.3)),
			"field": str(data.get("field", BattleEnemyScript.DEFAULT_FIELD)),
		})
	return out


# ============================================================
#  每帧：鼠标贴边就滚
# ============================================================

func _process(delta: float) -> void:
	if _tutorial != null:
		return                       # 教程开着：不响应贴边滚动

	var vp := _view_size()
	var m := get_local_mouse_position()

	if m.x >= 0.0 and m.x <= vp.x and m.y >= 0.0 and m.y <= vp.y:
		if m.x < EDGE_ZONE:
			scroll -= SCROLL_SPEED * delta
		elif m.x > vp.x - EDGE_ZONE:
			scroll += SCROLL_SPEED * delta

	scroll = clampf(scroll, 0.0, _max_scroll())
	_track.position.x = -scroll


# ============================================================
#  输入
# ============================================================

func _unhandled_input(event: InputEvent) -> void:
	if _tutorial != null:
		# 教程开着：回车 / 空格 / Esc 只负责关掉教程，不能顺手开打
		if event.is_action_pressed("ui_accept") or event.is_action_pressed("ui_cancel"):
			_close_tutorial()
			get_viewport().set_input_as_handled()
		return

	if test_only and event.is_action_pressed("ui_cancel"):
		_back_to_select()
	elif event.is_action_pressed("ui_right"):
		_select(selected + 1)
	elif event.is_action_pressed("ui_left"):
		_select(selected - 1)
	elif event.is_action_pressed("ui_accept"):
		_confirm()


func _on_picked(index: int) -> void:
	_select(index)


func _select(index: int) -> void:
	if _enemies.is_empty():
		return
	selected = wrapi(index, 0, _enemies.size())   # 首尾循环
	_ensure_visible(selected)
	_refresh()


## 确认 → 直接开打。用哪张场地由该敌人数据文件里的 "field" 决定
func _confirm() -> void:
	if _enemies.is_empty():
		return
	var enemy: Dictionary = _enemies[selected]
	Sfx.play("click")
	# 从测试敌人界面开打 → 结算后回测试敌人界面；正式选敌 → 回主选敌界面
	var return_scene := TEST_SELECT_SCENE if test_only else Game.SELECT_SCENE
	Game.start_battle(str(enemy["id"]), str(enemy["field"]), return_scene)


## 测试敌人界面按 Esc / 点"返回"：回主选敌界面
func _back_to_select() -> void:
	Sfx.play("click")
	get_tree().call_deferred("change_scene_to_file", Game.SELECT_SCENE)


# ============================================================
#  滚动范围 / 把选中的滚进画面
# ============================================================

func _view_size() -> Vector2:
	return get_viewport_rect().size


func _max_scroll() -> float:
	var content := PAD * 2.0 + float(_enemies.size() - 1) * PITCH + SLOT_SIZE
	return maxf(content - _view_size().x, 0.0)


func _ensure_visible(index: int) -> void:
	var left := PAD + float(index) * PITCH
	var right := left + SLOT_SIZE
	var vw := _view_size().x
	var margin := 40.0

	if left - margin < scroll:
		scroll = maxf(left - margin, 0.0)
	elif right + margin > scroll + vw:
		scroll = minf(right + margin - vw, _max_scroll())


# ============================================================
#  界面搭建
# ============================================================

func _build_slots() -> void:
	_track = Control.new()
	_track.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_track)

	for i in _enemies.size():
		var slot := SlotScript.new()
		slot.setup(i, _enemies[i])
		slot.position = Vector2(PAD + float(i) * PITCH, ROW_Y)
		slot.size = Vector2(SLOT_SIZE, SLOT_SIZE)
		slot.picked.connect(_on_picked)
		_track.add_child(slot)
		_slots.append(slot)


func _build_hud() -> void:
	var vw := _view_size().x

	if test_only:
		var title := Label.new()
		title.position = Vector2(0.0, 14.0)
		title.size = Vector2(vw, 28.0)
		title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		title.text = "测试敌人"
		title.add_theme_font_size_override("font_size", 20)
		title.add_theme_color_override("font_color", Color(0.98, 0.86, 0.42))
		title.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(title)

		var sub := Label.new()
		sub.position = Vector2(0.0, 44.0)
		sub.size = Vector2(vw, 18.0)
		sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		sub.text = "每只只演示一种新弹幕，选好回车开打"
		sub.add_theme_font_size_override("font_size", 11)
		sub.add_theme_color_override("font_color", Color(0.55, 0.6, 0.7))
		sub.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(sub)

	# 选中的名字（居中，在格子下面）
	_name_label = Label.new()
	_name_label.position = Vector2(0.0, ROW_Y + SLOT_SIZE + 14.0)
	_name_label.size = Vector2(vw, 22.0)
	_name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_name_label.add_theme_font_size_override("font_size", 15)
	_name_label.add_theme_color_override("font_color", Color(0.95, 0.95, 0.95))
	_name_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_name_label)

	if test_only:
		# 测试界面不放 ENGLISH / NOOB MODE（它们本来也只是占位）；
		# 留一行说明 + 一个可点的返回按钮，鼠标用户不用记 Esc
		var tip := Label.new()
		tip.position = Vector2(0.0, 258.0)
		tip.size = Vector2(vw, 18.0)
		tip.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		tip.text = "这里只放测试敌人；正式敌人请回主选敌界面"
		tip.add_theme_font_size_override("font_size", 11)
		tip.add_theme_color_override("font_color", Color(0.55, 0.6, 0.7))
		tip.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(tip)

		var back := Button.new()
		back.text = "← 返回主选敌界面（Esc）"
		back.position = Vector2(vw * 0.5 - 92.0, 284.0)
		back.size = Vector2(184.0, 26.0)
		back.focus_mode = Control.FOCUS_NONE
		back.pressed.connect(_back_to_select)
		add_child(back)
	else:
		# 两个勾选框
		_add_check("ENGLISH", Vector2(238.0, 264.0), 86.0, func(on: bool): english = on)
		_add_check("NOOB MODE", Vector2(238.0, 294.0), 112.0, func(on: bool): noob_mode = on)

	# 底部操作提示
	var hint := Label.new()
	hint.position = Vector2(0.0, 334.0)
	hint.size = Vector2(vw, 18.0)
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.text = "鼠标移到左右两侧滚动　·　点击选择　·　←→ 切换　·　回车开打"
	if test_only:
		hint.text = "鼠标移到左右两侧滚动　·　点击选择　·　←→ 切换　·　回车开打　·　Esc 返回"
	hint.add_theme_font_size_override("font_size", 11)
	hint.add_theme_color_override("font_color", Color(0.45, 0.45, 0.5))
	hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(hint)


# ============================================================
#  开局教程：只列操作按键（每次启动游戏第一次进主选敌界面时显示）
# ============================================================

func _maybe_show_tutorial() -> void:
	if test_only or Game.tutorial_seen:
		return
	_tutorial = _build_tutorial()
	add_child(_tutorial)


func _close_tutorial() -> void:
	if _tutorial == null:
		return
	_tutorial.queue_free()
	_tutorial = null
	Game.tutorial_seen = true
	Sfx.play("click")


func _build_tutorial() -> Control:
	var vp := _view_size()
	var vw := vp.x

	var layer := Control.new()
	layer.size = vp
	layer.mouse_filter = Control.MOUSE_FILTER_STOP
	layer.z_index = 50

	var dim := ColorRect.new()
	dim.color = Color(0.02, 0.03, 0.05, 0.82)
	dim.size = vp
	dim.mouse_filter = Control.MOUSE_FILTER_STOP
	layer.add_child(dim)

	var panel_w := 420.0
	var panel_h := 290.0
	var panel := Panel.new()
	panel.position = Vector2((vw - panel_w) * 0.5, (vp.y - panel_h) * 0.5)
	panel.size = Vector2(panel_w, panel_h)
	panel.mouse_filter = Control.MOUSE_FILTER_STOP
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.07, 0.09, 0.13, 0.98)
	sb.border_color = Color(0.98, 0.86, 0.42, 0.85)
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(8)
	panel.add_theme_stylebox_override("panel", sb)
	layer.add_child(panel)

	var title := Label.new()
	title.text = "操作按键"
	title.position = Vector2(0.0, 12.0)
	title.size = Vector2(panel_w, 26.0)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 20)
	title.add_theme_color_override("font_color", Color(0.98, 0.86, 0.42))
	title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	panel.add_child(title)

	var rows := [
		["WASD", "移动"],
		["Shift", "冲刺"],
		["F", "吃食物"],
		["方向键", "QTE 输入"],
		["← →", "选择敌人"],
		["鼠标点击", "选择敌人"],
		["回车 / 空格", "确认 / 继续"],
		["R", "重开（战斗结束后）"],
	]
	var grid := GridContainer.new()
	grid.columns = 2
	grid.position = Vector2((panel_w - 308.0) * 0.5, 50.0)
	grid.add_theme_constant_override("h_separation", 28)
	grid.add_theme_constant_override("v_separation", 4)
	for row in rows:
		var key := Label.new()
		key.text = str(row[0])
		key.custom_minimum_size = Vector2(130.0, 20.0)
		key.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		key.add_theme_font_size_override("font_size", 14)
		key.add_theme_color_override("font_color", Color(0.98, 0.86, 0.42))
		key.mouse_filter = Control.MOUSE_FILTER_IGNORE
		grid.add_child(key)

		var what := Label.new()
		what.text = str(row[1])
		what.custom_minimum_size = Vector2(150.0, 20.0)
		what.add_theme_font_size_override("font_size", 14)
		what.add_theme_color_override("font_color", Color(0.95, 0.95, 0.95))
		what.mouse_filter = Control.MOUSE_FILTER_IGNORE
		grid.add_child(what)
	panel.add_child(grid)

	var start := Button.new()
	start.text = "开始（回车 / 空格）"
	start.focus_mode = Control.FOCUS_NONE
	start.position = Vector2((panel_w - 200.0) * 0.5, panel_h - 42.0)
	start.size = Vector2(200.0, 30.0)
	start.pressed.connect(_close_tutorial)
	panel.add_child(start)

	return layer


func _add_check(text: String, pos: Vector2, box_x: float, on_changed: Callable) -> void:
	var cb := CheckScript.new()
	cb.text = text
	cb.box_x = box_x
	cb.position = pos
	cb.size = Vector2(180.0, 22.0)
	cb.changed.connect(on_changed)
	add_child(cb)


func _refresh() -> void:
	for i in _slots.size():
		var slot: Control = _slots[i]
		slot.set_selected(i == selected)

	if not _enemies.is_empty():
		if test_only:
			_name_label.text = "%s　·　%s" % [_enemies[selected]["name"], _enemies[selected]["id"]]
		else:
			_name_label.text = str(_enemies[selected]["name"])
