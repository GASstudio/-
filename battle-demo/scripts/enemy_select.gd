extends Control
## ============================================================
## 敌方选择界面（本作入口）
## ============================================================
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

# ---- 滚动 ----
const EDGE_ZONE := 96.0      ## 鼠标进入左右这么多像素就开始滚
const SCROLL_SPEED := 560.0  ## 每秒滚多少像素

var selected := 0
var scroll := 0.0            ## 已经滚了多少（0 = 最左）
var english := false
var noob_mode := false

var _enemies: Array = []     ## 由数据文件生成
var _track: Control
var _slots: Array = []
var _name_label: Label


func _ready() -> void:
	_enemies = _build_enemy_list()

	# 上次打完停在哪只，回来还停在哪只
	if Game.last_picked_id != "":
		var previous := BattleEnemyScript.ENEMY_ORDER.find(Game.last_picked_id)
		if previous >= 0:
			selected = previous

	_build_slots()
	_build_hud()
	_ensure_visible(selected)
	_refresh()


## 把数据表变成界面要用的列表（顺序就是 ENEMY_ORDER）
func _build_enemy_list() -> Array:
	var out: Array = []
	for id in BattleEnemyScript.ENEMY_ORDER:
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
	if event.is_action_pressed("ui_right"):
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
	Game.start_battle(str(enemy["id"]), str(enemy["field"]))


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

	# 选中的名字（居中，在格子下面）
	_name_label = Label.new()
	_name_label.position = Vector2(0.0, ROW_Y + SLOT_SIZE + 14.0)
	_name_label.size = Vector2(vw, 22.0)
	_name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_name_label.add_theme_font_size_override("font_size", 15)
	_name_label.add_theme_color_override("font_color", Color(0.95, 0.95, 0.95))
	_name_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_name_label)

	# 两个勾选框
	_add_check("ENGLISH", Vector2(238.0, 264.0), 86.0, func(on: bool): english = on)
	_add_check("NOOB MODE", Vector2(238.0, 294.0), 112.0, func(on: bool): noob_mode = on)

	# 底部操作提示
	var hint := Label.new()
	hint.position = Vector2(0.0, 334.0)
	hint.size = Vector2(vw, 18.0)
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.text = "鼠标移到左右两侧滚动　·　点击选择　·　←→ 切换　·　回车开打"
	hint.add_theme_font_size_override("font_size", 11)
	hint.add_theme_color_override("font_color", Color(0.45, 0.45, 0.5))
	hint.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(hint)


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
		_name_label.text = str(_enemies[selected]["name"])
