extends Control
## ============================================================
## 一个勾选框（照片里下面那两行：ENGLISH / NOOB MODE）
## ============================================================
## 左边是文字（用 Label，这样才能吃到项目的中文字体），
## 右边固定位置画一个方框；点一下就勾/取消。
## ============================================================

signal changed(on: bool)

@export var text := "ENGLISH"
@export var box_x := 96.0        ## 方框离左边的距离（按文字长度调）
@export var font_size := 14

var checked := false


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP

	var label := Label.new()
	label.text = text
	label.position = Vector2(0.0, 0.0)
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	label.add_theme_font_size_override("font_size", font_size)
	label.add_theme_color_override("font_color", Color(0.92, 0.92, 0.92))
	add_child(label)


func _draw() -> void:
	var col := Color(0.92, 0.92, 0.92)
	var box := Rect2(Vector2(box_x, 2.0), Vector2(16.0, 16.0))
	draw_rect(box, col, false, 2.0)
	if checked:
		draw_rect(box.grow(-4.0), col)


func _gui_input(event: InputEvent) -> void:
	var mb := event as InputEventMouseButton
	if mb == null:
		return
	if mb.pressed and mb.button_index == MOUSE_BUTTON_LEFT:
		checked = not checked
		queue_redraw()
		changed.emit(checked)
