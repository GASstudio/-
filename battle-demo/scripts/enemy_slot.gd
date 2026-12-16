extends Control
## ============================================================
## 敌方选择界面里的一个"格子"
## ============================================================
## 照片里的样子：黑色方框 + 白色剪影。选中的那个边框变黄，
## 里面的剪影从"实心白块"变成"白色线条 + 一块彩色"。
##
## 这里全部用 draw_* 画，不依赖任何贴图 —— 先把格子和排版定下来，
## 以后有立绘了把 _draw_figure() 换成 Sprite2D 即可，外面一行不用改。
## ============================================================

signal picked(index: int)

const COL_FRAME := Color(0.9, 0.9, 0.9, 0.8)
const COL_FRAME_SEL := Color(0.86, 0.84, 0.06, 1.0)   ## 照片里那种黄
const COL_SOLID := Color(0.95, 0.95, 0.95, 0.95)      ## 没选中：实心白剪影
const COL_LINE := Color(0.98, 0.98, 0.98, 1.0)        ## 选中：白色线条

var index := 0
var is_selected := false
var data: Dictionary = {}

var _hovered := false


func setup(i: int, enemy: Dictionary) -> void:
	index = i
	data = enemy
	mouse_filter = Control.MOUSE_FILTER_STOP


func set_selected(value: bool) -> void:
	if is_selected == value:
		return
	is_selected = value
	queue_redraw()


func _gui_input(event: InputEvent) -> void:
	var mb := event as InputEventMouseButton
	if mb == null:
		return
	if mb.pressed and mb.button_index == MOUSE_BUTTON_LEFT:
		picked.emit(index)


func _notification(what: int) -> void:
	if what == NOTIFICATION_MOUSE_ENTER:
		_hovered = true
		queue_redraw()
	elif what == NOTIFICATION_MOUSE_EXIT:
		_hovered = false
		queue_redraw()


# ============================================================
#  画
# ============================================================

func _draw() -> void:
	# 边框：选中黄框粗一点，没选中白框
	if is_selected:
		draw_rect(Rect2(Vector2.ZERO, size), COL_FRAME_SEL, false, 3.0)
	else:
		draw_rect(Rect2(Vector2.ZERO, size), COL_FRAME, false, 2.0)
		if _hovered:
			draw_rect(Rect2(Vector2.ONE * 3.0, size - Vector2.ONE * 6.0), Color(1, 1, 1, 0.07))

	_draw_figure()


func _draw_figure() -> void:
	var kind := str(data.get("kind", "normal"))
	var accent: Color = data.get("accent", Color(0.9, 0.3, 0.3))

	# 体型参数：普通 / 精英 / BOSS 三档（越大越"重"）
	var torso_h := 50.0
	var torso_w := 32.0
	var head_r := 11.0
	match kind:
		"elite":
			torso_h = 52.0
			torso_w = 40.0
			head_r = 12.0
		"boss":
			torso_h = 54.0
			torso_w = 48.0
			head_r = 12.0

	var cx := size.x * 0.5
	var foot := size.y - 10.0
	var leg_h := 12.0
	var torso_top := foot - leg_h - torso_h
	var head_cy := torso_top - head_r + 4.0
	var col := COL_LINE if is_selected else COL_SOLID

	# ---- BOSS 的披风先画（在身体后面） ----
	if kind == "boss":
		var half := torso_w * 0.5
		var cape := PackedVector2Array([
			Vector2(cx - half - 8.0, torso_top + 4.0),
			Vector2(cx + half + 8.0, torso_top + 4.0),
			Vector2(cx + half + 15.0, foot - 2.0),
			Vector2(cx - half - 15.0, foot - 2.0),
		])
		if is_selected:
			draw_polyline(cape + PackedVector2Array([cape[0]]), col, 1.4)
		else:
			draw_colored_polygon(cape, col)

	# ---- 腿 ----
	var leg_w := torso_w * 0.26
	var leg_gap := torso_w * 0.14
	_shape_rect(Rect2(cx - leg_gap * 0.5 - leg_w, foot - leg_h, leg_w, leg_h), col)
	_shape_rect(Rect2(cx + leg_gap * 0.5, foot - leg_h, leg_w, leg_h), col)

	# ---- 手臂（贴着躯干两侧） ----
	var arm_w := torso_w * 0.2
	var arm_h := torso_h * 0.72
	var arm_y := torso_top + torso_h * 0.12
	_shape_rect(Rect2(cx - torso_w * 0.5 - arm_w + 1.0, arm_y, arm_w, arm_h), col)
	_shape_rect(Rect2(cx + torso_w * 0.5 - 1.0, arm_y, arm_w, arm_h), col)

	# ---- 躯干 ----
	_shape_rect(Rect2(cx - torso_w * 0.5, torso_top, torso_w, torso_h), col)

	# ---- 头 ----
	_shape_circle(Vector2(cx, head_cy), head_r, col)

	# ---- 精英：两片外挑的肩甲（用三角，别做成"耳朵"） ----
	if kind == "elite":
		var sx := torso_w * 0.5
		_shape_poly(PackedVector2Array([
			Vector2(cx - sx + 4.0, torso_top - 1.0),
			Vector2(cx - sx - 9.0, torso_top + 3.0),
			Vector2(cx - sx + 2.0, torso_top + 11.0),
		]), col)
		_shape_poly(PackedVector2Array([
			Vector2(cx + sx - 4.0, torso_top - 1.0),
			Vector2(cx + sx + 9.0, torso_top + 3.0),
			Vector2(cx + sx - 2.0, torso_top + 11.0),
		]), col)

	# ---- BOSS：三尖冠 ----
	if kind == "boss":
		var top := head_cy - head_r
		_shape_poly(PackedVector2Array([
			Vector2(cx - head_r - 1.0, top + 3.0),
			Vector2(cx - head_r * 0.55, top - 8.0),
			Vector2(cx - head_r * 0.15, top + 2.0),
			Vector2(cx + head_r * 0.2, top - 9.0),
			Vector2(cx + head_r * 0.55, top + 2.0),
			Vector2(cx + head_r + 1.0, top - 7.0),
			Vector2(cx + head_r + 1.0, top + 4.0),
		]), col)

	# ---- 选中时那块彩色（像照片里那截红围巾） ----
	if is_selected:
		draw_rect(Rect2(cx - torso_w * 0.34, torso_top + torso_h * 0.16, torso_w * 0.68, 5.0), accent)


# ---------------- 画形状：实心 or 线条 ----------------

func _shape_rect(r: Rect2, col: Color) -> void:
	if is_selected:
		draw_rect(r, col, false, 1.4)
	else:
		draw_rect(r, col)


func _shape_circle(center: Vector2, radius: float, col: Color) -> void:
	if is_selected:
		draw_arc(center, radius, 0.0, TAU, 24, col, 1.4)
	else:
		draw_circle(center, radius, col)


func _shape_poly(points: PackedVector2Array, col: Color) -> void:
	if is_selected:
		draw_polyline(points + PackedVector2Array([points[0]]), col, 1.4)
	else:
		draw_colored_polygon(points, col)
