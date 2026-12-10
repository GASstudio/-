extends CanvasLayer
## ============================================================
## 对话框（Autoload，名字叫 Dialog）
## ============================================================
## 用法就一行，台词放数组：
##
##     await Dialog.play([
##         "旁白两句，可以不带名字。",
##         {"name": "委托人", "text": "护送一批货。", "color": Color(1, 0.8, 0.4)},
##     ])
##
##   空格 / 回车 → 打字机没打完就先打完，打完了就下一句
##   最后一句按完之后 await 才返回，所以可以直接：
##       await Dialog.play(...)
##       print("玩家看完了")
##
## 打开期间 Dialog.is_open == true。
## **探索里的玩家脚本看到这个就别动**（explore_player.gd 已经接好了）。
##
## 只想播一次的剧情用 play_once(flag_key, lines)：
##   标记存在 Game 的存档里，第二次进来直接跳过。
##
## 界面全部用代码搭，不依赖场景文件：
##   改字号/颜色/边距 → 看下面这几个常量
## ============================================================

signal finished          ## 一段台词播完了（不想要 await 的话可以连这个）

# ---- 外观参数（想调就改这里）----
const CHARS_PER_SEC := 34.0             ## 打字机速度（字/秒）
const PANEL_MARGIN_X := 20.0            ## 对话框离屏幕左右边的距离
const PANEL_BOTTOM := 16.0              ## 离屏幕底边
const PANEL_HEIGHT := 102.0             ## 对话框高度
const BG_COLOR := Color(0.04, 0.05, 0.09, 0.94)
const BORDER_COLOR := Color(0.45, 0.52, 0.72, 0.9)
const NAME_COLOR := Color(0.99, 0.78, 0.42)
const TEXT_COLOR := Color(0.93, 0.95, 1.0)
const NARRATION_COLOR := Color(0.72, 0.78, 0.88)   ## 旁白（没有名字时）用这个
const ARROW_COLOR := Color(0.85, 0.9, 1.0)

## 现在有没有对话框开着。玩家脚本靠这个判断"该不该动"。
var is_open := false

var _panel: Panel
var _name_label: Label
var _body: RichTextLabel
var _arrow: Label

var _queue: Array = []
var _index := 0
var _typing := false
var _reveal := 0.0
var _pressed := false
var _advance := false
var _blink := 0.0

## 这段对话是在哪个场景里开的。场景被换掉（开发者面板直接跳场景、
## 或者别的原因切场景）时，对话框要自己收起来 —— 它是 Autoload，
## 不跟着场景一起死，否则台词会飘到下一个场景上继续显示。
var _owner_scene: Node = null


func _ready() -> void:
	layer = 100                  # 盖在战斗 UI 上面也不怕，探索里更没对手
	_build()
	_panel.visible = false


# ============================================================
#  对外接口
# ============================================================

## 播一段台词，await 到玩家全部看完为止。
func play(lines: Array) -> void:
	if is_open:
		push_warning("对话框还开着，这次的 play() 被跳过了")
		return

	_queue = _normalize(lines)
	if _queue.is_empty():
		return

	is_open = true
	_index = 0
	_pressed = false
	_advance = false
	_owner_scene = get_tree().current_scene
	_panel.visible = true

	while _index < _queue.size():
		await _show_line(_queue[_index])
		_index += 1

	_close()
	finished.emit()


## 只播一次：flag_key 已经记在存档里就直接跳过。
## 返回 true 表示这次真的播了。
func play_once(flag_key: String, lines: Array) -> bool:
	if Game.has_flag(flag_key):
		return false
	await play(lines)
	Game.set_flag(flag_key)
	return true


## 强行关掉（比如对话正开着却要切场景）
func close() -> void:
	_close()


# ============================================================
#  每帧推进：打字机 + 等按键
# ============================================================

func _process(delta: float) -> void:
	if not is_open:
		return

	# 场景被换掉了 → 这段对话作废，立刻收起来（见 _owner_scene 的注释）
	if get_tree().current_scene != _owner_scene:
		_close()
		return

	_blink += delta
	_arrow.modulate.a = 0.35 + 0.65 * absf(sin(_blink * 3.0))

	if _typing:
		var total := _body.get_total_character_count()
		if _pressed:
			# 按键先"补完"这句，不直接跳过（免得手快连丢两句）
			_pressed = false
			_finish_typing()
			return

		_reveal += CHARS_PER_SEC * delta
		_body.visible_characters = int(_reveal)
		if _reveal >= float(total):
			_finish_typing()
	else:
		if _pressed:
			_pressed = false
			_advance = true


func _finish_typing() -> void:
	_typing = false
	_body.visible_characters = -1      # -1 = 全部显示
	_arrow.visible = true
	_blink = 0.0


# ============================================================
#  输入
# ============================================================

func _unhandled_input(event: InputEvent) -> void:
	if not is_open:
		return

	# 长按产生的重复事件不算
	if event is InputEventKey and event.echo:
		return

	var is_confirm := event.is_action_pressed("ui_accept")
	if not is_confirm and event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		is_confirm = mb.pressed and mb.button_index == MOUSE_BUTTON_LEFT

	if not is_confirm:
		return

	_pressed = true
	get_viewport().set_input_as_handled()   # 别让空格/回车再触发别的东西


# ============================================================
#  一句台词
# ============================================================

func _show_line(line: Dictionary) -> void:
	if not is_open:
		return

	var speaker := str(line.get("name", ""))
	var is_narration := speaker == ""

	_name_label.text = speaker
	_name_label.visible = not is_narration
	_name_label.add_theme_color_override("font_color", line.get("color", NAME_COLOR))

	_body.text = str(line.get("text", ""))
	_body.visible_characters = 0
	_body.add_theme_color_override(
		"default_color", NARRATION_COLOR if is_narration else TEXT_COLOR
	)

	_reveal = 0.0
	_typing = true
	_advance = false
	_pressed = false        # 上一句的按键不许漏到这一句
	_arrow.visible = false

	while not _advance:
		if not is_open:
			return          # 中途被收起（切场景了），别卡在这个循环里
		await get_tree().process_frame

	_arrow.visible = false


func _close() -> void:
	is_open = false
	_typing = false
	_advance = false
	_pressed = false
	_panel.visible = false


## 把 ["一句话", {"name": ..., "text": ...}] 统一成字典
func _normalize(lines: Array) -> Array:
	var out: Array = []
	for item in lines:
		if item is String:
			out.append({"name": "", "text": item})
		elif item is Dictionary:
			out.append({
				"name": str(item.get("name", "")),
				"text": str(item.get("text", "")),
				"color": item.get("color", NAME_COLOR),
			})
	return out


# ============================================================
#  搭界面（只在 _ready 里跑一次）
# ============================================================

func _build() -> void:
	_panel = Panel.new()
	_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_panel.anchor_left = 0.0
	_panel.anchor_right = 1.0
	_panel.anchor_top = 1.0
	_panel.anchor_bottom = 1.0
	_panel.offset_left = PANEL_MARGIN_X
	_panel.offset_right = -PANEL_MARGIN_X
	_panel.offset_top = -(PANEL_HEIGHT + PANEL_BOTTOM)
	_panel.offset_bottom = -PANEL_BOTTOM

	var style := StyleBoxFlat.new()
	style.bg_color = BG_COLOR
	style.border_color = BORDER_COLOR
	style.set_border_width_all(2)
	style.set_corner_radius_all(3)
	style.content_margin_left = 16.0
	style.content_margin_right = 16.0
	style.content_margin_top = 10.0
	style.content_margin_bottom = 10.0
	_panel.add_theme_stylebox_override("panel", style)

	add_child(_panel)

	_name_label = Label.new()
	_name_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_name_label.anchor_left = 0.0
	_name_label.anchor_right = 1.0
	_name_label.offset_left = 16.0
	_name_label.offset_right = -16.0
	_name_label.offset_top = 6.0
	_name_label.offset_bottom = 24.0
	_name_label.add_theme_font_size_override("font_size", 13)
	_panel.add_child(_name_label)

	_body = RichTextLabel.new()
	_body.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_body.bbcode_enabled = false
	_body.scroll_active = false
	_body.add_theme_font_size_override("normal_font_size", 15)
	_body.add_theme_constant_override("line_separation", 4)
	_body.anchor_left = 0.0
	_body.anchor_right = 1.0
	_body.anchor_top = 0.0
	_body.anchor_bottom = 1.0
	_body.offset_left = 16.0
	_body.offset_right = -16.0
	_body.offset_top = 28.0
	_body.offset_bottom = -10.0
	_panel.add_child(_body)

	_arrow = Label.new()
	_arrow.text = "▼"
	_arrow.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_arrow.anchor_left = 1.0
	_arrow.anchor_right = 1.0
	_arrow.anchor_top = 1.0
	_arrow.anchor_bottom = 1.0
	_arrow.offset_left = -30.0
	_arrow.offset_right = -12.0
	_arrow.offset_top = -26.0
	_arrow.offset_bottom = -6.0
	_arrow.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_arrow.add_theme_font_size_override("font_size", 12)
	_arrow.add_theme_color_override("font_color", ARROW_COLOR)
	_arrow.visible = false
	_panel.add_child(_arrow)
