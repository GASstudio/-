extends Node
## ============================================================
## 全屏切换（Autoload `Screen`）：任意场景按 F11 或 Alt+Enter
## ============================================================
## 这里只负责切窗口模式。窗口变大之后画面怎么缩放，
## 是 project.godot 的 [display] stretch 设置说了算：
##   canvas_items + expand —— 640×360 游戏区**等比放大、不拉伸**（16:9 全屏正好铺满）；
##   16:10 屏多出来的 40 逻辑像素用各场景自己的背景色填（背景多边形已放大到盖住视口）。
## 之前是 keep（等比 + 黑边），在 16:10 屏上全屏上下会留黑边，看着像"比例没变"。
##
## 不这么做的后果：单独运行游戏时 F11 没有任何内置绑定，
## 窗口进不了全屏（编辑器里跑才有，而且和这里的处理是两条路）。
## ============================================================

func _ready() -> void:
	# 开发者面板会暂停整棵树，暂停时也要能切全屏
	process_mode = Node.PROCESS_MODE_ALWAYS


func _unhandled_input(event: InputEvent) -> void:
	var key := event as InputEventKey
	if key == null or not key.pressed or key.echo:
		return

	var toggle := key.keycode == KEY_F11 or key.physical_keycode == KEY_F11
	if key.alt_pressed and (key.keycode == KEY_ENTER or key.keycode == KEY_KP_ENTER):
		toggle = true

	if not toggle:
		return

	# 在编辑器"嵌入游戏"（Game 标签）里跑时，游戏没有独立 OS 窗口，
	# Godot 的嵌入窗口只支持窗口模式 —— F11 不会放大画面（这是编辑器的限制，不是工程设置）。
	if Engine.is_embedded_in_editor():
		print("[Screen] 当前是编辑器的嵌入游戏视图，不支持全屏。"
			+ "请在编辑器 Game 标签右上角取消 Embed Game on Next Play，"
			+ "或直接运行工程 / 导出后再按 F11。")
		get_viewport().set_input_as_handled()
		return

	var mode := DisplayServer.window_get_mode()
	if mode == DisplayServer.WINDOW_MODE_FULLSCREEN \
			or mode == DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
	else:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)

	get_viewport().set_input_as_handled()
