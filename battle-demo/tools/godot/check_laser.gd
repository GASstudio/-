extends SceneTree
## 激光自检（无头）：
##   Godot --headless --path <工程> --script res://tools/godot/check_laser.gd
## 覆盖：预警不伤人、到点命中、只结算一次、线段判定、扇面/整圈排布、
##       aim、spin、offset/color、shatter、段落时长。

var _failed := 0


func _initialize() -> void:
	_run()


func _check(ok: bool, label: String) -> void:
	print("[LASER] ", "PASS" if ok else "FAIL", " - ", label)
	if not ok:
		_failed += 1


func _clear(container: Node) -> void:
	for child in container.get_children():
		if child.has_method("shatter"):
			child.call("shatter")
		else:
			child.queue_free()
	await process_frame


func _angles(container: Node) -> Array:
	var out: Array = []
	for child in container.get_children():
		out.append(float(child.get("angle_deg")))
	return out


func _run() -> void:
	await process_frame
	print("[LASER] start")

	var player: Node2D = load("res://scenes/player.tscn").instantiate()
	root.add_child(player)
	player.global_position = Vector2(200.0, 180.0)
	player.set("max_hp", 20)
	player.set("hp", 20)
	player.set("can_move", false)
	await process_frame

	var enemy: Node = load("res://scenes/enemy.tscn").instantiate()
	root.add_child(enemy)
	enemy.global_position = Vector2(520.0, 180.0)
	enemy.set_process(false)        # 只测 _fire_laser，不让空剧本自动推进
	enemy.call("load_enemy", "test_laser")
	_check(int(enemy.get("hp")) == 60 and int(enemy.call("module_count")) == 2,
		"test_laser 已注册且能载入（hp 60 / 2 段）")

	var container := Node2D.new()
	root.add_child(container)
	enemy.set("bullet_container", container)

	# 1) 预警阶段不伤人，到点命中 2 血；同一道只结算一次
	player.global_position = Vector2(200.0, 180.0)
	player.set("invuln", 0.0)
	player.set("hp", 20)
	enemy.call("_fire_laser", {"do": "laser", "count": 1, "angle": 180.0,
		"telegraph": 0.6, "beam_life": 0.25, "width": 14.0, "damage": 2})
	_check(container.get_child_count() == 1, "laser 生成一道光束节点")
	await create_timer(0.3).timeout
	_check(int(player.get("hp")) == 20, "预警阶段不造成伤害")
	await create_timer(0.4).timeout
	_check(int(player.get("hp")) == 18, "出束后站在光束上扣 2 血")
	await create_timer(0.4).timeout
	_check(int(player.get("hp")) == 18, "同一道光束只结算一次伤害")
	await _clear(container)

	# 2) 线段判定：离光束中心线 20px 躲开、10px 命中（默认宽度 14 → 阈值 15.3）
	player.set("invuln", 0.0)
	player.set("hp", 20)
	player.global_position = Vector2(200.0, 200.0)
	await process_frame
	enemy.call("_fire_laser", {"do": "laser", "count": 1, "angle": 180.0,
		"telegraph": 0.3, "beam_life": 0.2, "width": 14.0})
	await create_timer(0.7).timeout
	_check(int(player.get("hp")) == 20, "离光束中心线 20px 不被命中")
	await _clear(container)

	player.set("invuln", 0.0)
	player.set("hp", 20)
	player.global_position = Vector2(200.0, 190.0)
	await process_frame
	enemy.call("_fire_laser", {"do": "laser", "count": 1, "angle": 180.0,
		"telegraph": 0.3, "beam_life": 0.2, "width": 14.0})
	await create_timer(0.7).timeout
	_check(int(player.get("hp")) == 18, "离光束中心线 10px 被命中")
	await _clear(container)

	# 3) 排布：count=3 / arc=90 / aim=true → 朝玩家的 3 道扇面（135° / 180° / 225°）
	player.set("invuln", 0.0)
	player.set("hp", 20)
	player.global_position = Vector2(200.0, 180.0)
	await process_frame
	enemy.call("_fire_laser", {"do": "laser", "count": 3, "arc": 90.0,
		"aim": true, "telegraph": 9.0, "beam_life": 0.1})
	var fan := _angles(container)
	_check(fan.size() == 3
		and is_equal_approx(float(fan[0]), 135.0)
		and is_equal_approx(float(fan[1]), 180.0)
		and is_equal_approx(float(fan[2]), 225.0),
		"count+arc 排布：3 道 90° 扇面，aim 朝玩家")
	await _clear(container)

	# 4) 整圈：count=4 / arc=360 / angle=90 → 90° / 180° / 270° / 360°
	enemy.call("_fire_laser", {"do": "laser", "count": 4, "arc": 360.0,
		"angle": 90.0, "telegraph": 9.0, "beam_life": 0.1})
	var ring := _angles(container)
	_check(ring.size() == 4
		and is_equal_approx(float(ring[0]), 90.0)
		and is_equal_approx(float(ring[1]), 180.0)
		and is_equal_approx(float(ring[2]), 270.0)
		and is_equal_approx(float(ring[3]), 360.0),
		"arc=360 排成整圈")
	await _clear(container)

	# 5) offset / color 解析
	enemy.call("_fire_laser", {"do": "laser", "count": 1, "angle": 90.0,
		"telegraph": 9.0, "beam_life": 0.1, "offset_x": 10.0, "offset_y": -5.0,
		"color": "#00ff00"})
	var shifted: Node2D = container.get_child(0)
	_check(shifted.global_position.is_equal_approx(Vector2(530.0, 175.0)),
		"offset_x / offset_y 改变光束起点")
	_check((shifted.get("color") as Color).is_equal_approx(Color(0.0, 1.0, 0.0)),
		"color 接受 #rrggbb")
	await _clear(container)

	# 6) spin 只在出束后生效
	player.global_position = Vector2(200.0, 350.0)      # 躲开旋转测试的判定
	await process_frame
	enemy.call("_fire_laser", {"do": "laser", "count": 1, "angle": 0.0,
		"telegraph": 0.2, "beam_life": 1.0, "spin": 90.0, "width": 4.0})
	var spinning: Node2D = container.get_child(0)
	await create_timer(0.08).timeout
	_check(absf(float(spinning.get("_angle"))) < 0.2, "预警阶段不旋转")
	await create_timer(0.32).timeout
	var turned := rad_to_deg(float(spinning.get("_angle")))
	_check(turned > 10.0 and turned < 45.0, "出束后按 spin 旋转（测得 %.1f°）" % turned)
	await _clear(container)

	# 7) shatter 提前清场不伤人
	player.set("invuln", 0.0)
	player.set("hp", 20)
	player.global_position = Vector2(200.0, 180.0)
	await process_frame
	enemy.call("_fire_laser", {"do": "laser", "count": 1, "angle": 180.0,
		"telegraph": 0.6, "beam_life": 0.2, "width": 14.0})
	await create_timer(0.1).timeout
	container.get_child(0).call("shatter")
	await create_timer(0.7).timeout
	_check(int(player.get("hp")) == 20, "被 shatter 的激光不造成伤害")
	await _clear(container)

	# 8) 段落时长把最后一道激光的预警 + 出束算进去（+ 1.2 秒尾巴）
	_check(is_equal_approx(float(enemy.call("module_duration", 0)), 5.1),
		"test_laser 第 1 段时长含激光（5.1 秒）")
	_check(is_equal_approx(float(enemy.call("module_duration", 1)), 5.3),
		"test_laser 第 2 段时长含激光（5.3 秒）")

	print("[LASER] done, failed = ", _failed)
	quit(1 if _failed > 0 else 0)
