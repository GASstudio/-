extends Node
## ============================================================
## 命令行截图工具（给 MCP / CI / 人工都用得上）
## ============================================================
## 用法：
##   Godot --path <工程> res://tools/godot/capture.tscn -- \
##       --scene=res://scenes/arenas/test_wall.tscn --wait=1.5 --out=res://_shots/x.png
##
## 参数（都在 -- 之后）：
##   --scene=res://...   要截图/要跑的场景（必须）
##   --wait=1.5          加载场景后等多久再截（秒，默认 1.2）
##   --out=res://...     输出 PNG 路径（默认 res://_shots/capture.png）
##
## 注意：**必须开窗口跑**（截图靠渲染），不能加 --headless。
## ============================================================

func _ready() -> void:
	var scene_path := ""
	var wait_time := 1.2
	var out_path := "res://_shots/capture.png"

	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--scene="):
			scene_path = arg.trim_prefix("--scene=")
		elif arg.begins_with("--wait="):
			wait_time = float(arg.trim_prefix("--wait="))
		elif arg.begins_with("--out="):
			out_path = arg.trim_prefix("--out=")

	if scene_path == "":
		push_error("capture.tscn 缺少 --scene= 参数")
		get_tree().quit(2)
		return

	if not ResourceLoader.exists(scene_path):
		push_error("场景不存在：%s" % scene_path)
		get_tree().quit(3)
		return

	# 输出目录可能还不存在
	var dir := out_path.get_base_dir()
	if dir != "":
		DirAccess.make_dir_recursive_absolute(dir)

	add_child(load(scene_path).instantiate())
	await get_tree().create_timer(wait_time).timeout

	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	var err := img.save_png(out_path)
	if err != OK:
		push_error("写 PNG 失败：%s（错误码 %d）" % [out_path, err])
		get_tree().quit(4)
		return

	print("CAPTURE_OK %s %dx%d" % [ProjectSettings.globalize_path(out_path), img.get_width(), img.get_height()])
	get_tree().quit()
