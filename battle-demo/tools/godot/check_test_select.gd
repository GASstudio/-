extends SceneTree
## 选敌界面 / 测试敌人界面 / G+J 快捷键自检（无头）：
##   Godot --headless --path <工程> --script res://tools/godot/check_test_select.gd

var _failed := 0


func _initialize() -> void:
	_run()


func _check(ok: bool, label: String) -> void:
	print("[SELECT] ", "PASS" if ok else "FAIL", " - ", label)
	if not ok:
		_failed += 1


func _ids(select_node: Node) -> Array:
	var out: Array = []
	for e in select_node.get("_enemies"):
		out.append(str(e["id"]))
	return out


func _key(code: Key, pressed: bool) -> void:
	var ev := InputEventKey.new()
	ev.keycode = code
	ev.physical_keycode = code
	ev.pressed = pressed
	Input.parse_input_event(ev)


func _chord(a: Key, b: Key) -> void:
	_key(a, true)
	await _time_step()
	_key(b, true)
	await _time_step()
	_key(b, false)
	_key(a, false)
	await _time_step()


func _time_step() -> void:
	await process_frame


func _run() -> void:
	await process_frame
	print("[SELECT] start")

	# 主选敌：只列正式敌人
	var normal: Node = load("res://scenes/enemy_select.tscn").instantiate()
	root.add_child(normal)
	await process_frame
	var normal_ids := _ids(normal)
	_check(normal_ids.size() == 5, "主选敌界面只列 5 只正式敌人（实际 %d 只）" % normal_ids.size())
	var leaked := false
	for id in normal_ids:
		if str(id).begins_with("test_"):
			leaked = true
	_check(not leaked, "主选敌界面不含 test_* 测试敌人")
	_check(normal.get_child_count() > 0, "主选敌界面正常搭建")
	normal.queue_free()
	await process_frame

	# 测试敌人界面：只列 test_*，且新弹幕的测试敌人都在
	var test_select: Node = load("res://scenes/test_enemy_select.tscn").instantiate()
	root.add_child(test_select)
	await process_frame
	var test_ids := _ids(test_select)
	var all_test := test_ids.size() > 0
	for id in test_ids:
		if not str(id).begins_with("test_"):
			all_test = false
	_check(all_test, "测试敌人界面只列 test_* 测试敌人（共 %d 只）" % test_ids.size())
	_check(test_ids.has("test_laser") and test_ids.has("test_lightning") and test_ids.has("test_hammer")
		and test_ids.has("test_path") and test_ids.has("test_arena") and test_ids.has("test_swap")
		and test_ids.has("test_knock"),
		"测试敌人界面含激光 / 闪电 / 重锤 / 轨迹 / 压场 / 换边 / 击退测试敌人")
	_check(not test_ids.has("slime_a"), "测试敌人界面不含正式敌人")
	test_select.queue_free()
	await process_frame

	# G+K 开发者面板；G+J 测试敌人界面
	change_scene_to_file("res://scenes/battle_lab.tscn")
	await process_frame
	await process_frame
	await process_frame
	_check(current_scene != null and current_scene.name == "BattleLab", "能进入战斗调试场")

	var dev_panel := root.get_node_or_null("DevPanel")
	await _chord(KEY_G, KEY_K)
	await process_frame
	_check(dev_panel != null and bool(dev_panel.get("is_open")), "G+K 打开开发者面板")
	await create_timer(0.35).timeout      # 面板组合键有 300ms 防抖
	await _chord(KEY_G, KEY_K)
	await process_frame
	_check(dev_panel != null and not bool(dev_panel.get("is_open")), "再按 G+K 收起开发者面板")

	await create_timer(0.35).timeout
	await _chord(KEY_G, KEY_J)
	await process_frame
	await process_frame
	await process_frame
	_check(current_scene != null and current_scene.name == "TestEnemySelect",
		"G+J 进入测试敌人界面（当前场景：%s）"
		% (current_scene.name if current_scene != null else "无"))

	# 在测试敌人界面确认一只：进测试场、记下"打完回测试敌人界面"
	var test_scene := current_scene
	var game := root.get_node_or_null("Game")
	test_scene.call("_confirm")
	await process_frame
	await process_frame
	await process_frame
	_check(current_scene != null and current_scene.name == "TestAimed",
		"测试敌人界面回车开打（当前场景：%s）"
		% (current_scene.name if current_scene != null else "无"))
	_check(game != null and str(game.get("battle_return_scene")) == "res://scenes/test_enemy_select.tscn",
		"测试战记下返回测试敌人界面")

	if game != null:
		game.call("finish_battle")
		await process_frame
		await process_frame
		await process_frame
		_check(current_scene != null and current_scene.name == "TestEnemySelect",
			"测试战结算后回到测试敌人界面（当前场景：%s）"
			% (current_scene.name if current_scene != null else "无"))

	print("[SELECT] done, failed = ", _failed)
	quit(1 if _failed > 0 else 0)
