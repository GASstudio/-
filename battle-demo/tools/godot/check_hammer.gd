extends SceneTree
## 重锤自检（无头）：
##   Godot --headless --path <工程> --script res://tools/godot/check_hammer.gd
## 覆盖：预警不伤人、落地命中、只判一次、框外躲开、不写 x/y 打玩家、
##       固定落点、shatter、段落时长、测试敌人注册。

var _failed := 0


func _initialize() -> void:
	_run()


func _check(ok: bool, label: String) -> void:
	print("[HAMMER] ", "PASS" if ok else "FAIL", " - ", label)
	if not ok:
		_failed += 1


func _clear(container: Node) -> void:
	for child in container.get_children():
		if child.has_method("shatter"):
			child.call("shatter")
		else:
			child.queue_free()
	await process_frame


func _reset_player(player: Node2D, pos: Vector2) -> void:
	player.set("invuln", 0.0)
	player.set("hp", 20)
	player.set("_knock_timer", 0.0)
	player.set("_knock_velocity", Vector2.ZERO)
	player.set("_hit_stagger", 0.0)
	player.set("_dash_timer", 0.0)
	player.set("velocity", Vector2.ZERO)
	player.global_position = pos


func _run() -> void:
	await process_frame
	print("[HAMMER] start")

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
	enemy.set_process(false)
	enemy.call("load_enemy", "test_hammer")
	_check(int(enemy.get("hp")) == 60 and int(enemy.call("module_count")) == 2,
		"test_hammer 已注册且能载入（hp 60 / 2 段）")

	var container := Node2D.new()
	root.add_child(container)
	enemy.set("bullet_container", container)

	# 1) 预警阶段不伤人，砸下命中 2 血，并且只判一次
	player.global_position = Vector2(200.0, 180.0)
	player.set("invuln", 0.0)
	player.set("hp", 20)
	enemy.call("_fire_hammer", {"do": "hammer", "x": 200.0, "y": 180.0,
		"w": 60.0, "h": 40.0, "telegraph": 0.5, "damage": 2})
	_check(container.get_child_count() == 1, "hammer 生成一把重锤节点")
	await create_timer(0.35).timeout
	_check(int(player.get("hp")) == 20, "等待阶段不造成伤害")
	await create_timer(0.35).timeout
	_check(int(player.get("hp")) == 18, "砸下命中扣 2 血（20 → 18）")
	await create_timer(0.35).timeout
	_check(int(player.get("hp")) == 18, "同一把锤子只结算一次伤害")
	await _clear(container)

	# 2) 框外不伤人：玩家 (200,180)，框中心 (260,180)、宽 60 → 框 x 230~290
	player.set("invuln", 0.0)
	player.set("hp", 20)
	player.global_position = Vector2(200.0, 180.0)
	await process_frame
	enemy.call("_fire_hammer", {"do": "hammer", "x": 260.0, "y": 180.0,
		"w": 60.0, "h": 40.0, "telegraph": 0.4, "damage": 2})
	await create_timer(0.75).timeout
	_check(int(player.get("hp")) == 20, "站在受击框外不被砸中")
	await _clear(container)

	# 3) 不写 x/y：打玩家当前位置
	player.set("invuln", 0.0)
	player.set("hp", 20)
	player.global_position = Vector2(200.0, 180.0)
	await process_frame
	enemy.call("_fire_hammer", {"do": "hammer", "w": 70.0, "h": 50.0,
		"telegraph": 0.4, "damage": 2})
	var aimed: Node2D = container.get_child(0)
	_check(aimed.global_position.is_equal_approx(Vector2(200.0, 180.0)),
		"不写 x/y 时落点取玩家当前位置")
	await create_timer(0.75).timeout
	_check(int(player.get("hp")) == 18, "瞄准玩家当前位置的重锤能命中")
	await _clear(container)

	# 4) 写 x/y：固定落点
	player.set("invuln", 0.0)
	player.set("hp", 20)
	player.global_position = Vector2(200.0, 180.0)
	await process_frame
	enemy.call("_fire_hammer", {"do": "hammer", "x": 320.0, "y": 180.0,
		"w": 80.0, "h": 50.0, "telegraph": 0.4, "damage": 2})
	var fixed: Node2D = container.get_child(0)
	_check(fixed.global_position.is_equal_approx(Vector2(320.0, 180.0)),
		"x/y 是固定落点（世界坐标）")
	await create_timer(0.75).timeout
	_check(int(player.get("hp")) == 20, "固定落在别处时不伤人")
	await _clear(container)

	# 5) shatter 提前清场不伤人
	player.set("invuln", 0.0)
	player.set("hp", 20)
	player.global_position = Vector2(200.0, 180.0)
	await process_frame
	enemy.call("_fire_hammer", {"do": "hammer", "x": 200.0, "y": 180.0,
		"w": 60.0, "h": 40.0, "telegraph": 0.5, "damage": 2})
	await create_timer(0.1).timeout
	container.get_child(0).call("shatter")
	await create_timer(0.7).timeout
	_check(int(player.get("hp")) == 20, "被 shatter 的重锤不造成伤害")
	await _clear(container)

	# 6) 圆形范围：圆心 (260,180)、r=40；距离 30 命中、距离 45 躲开
	_reset_player(player, Vector2(290.0, 180.0))
	await process_frame
	enemy.call("_fire_hammer", {"do": "hammer", "x": 260.0, "y": 180.0,
		"shape": "circle", "r": 40.0, "telegraph": 0.4, "damage": 2})
	await create_timer(0.75).timeout
	_check(int(player.get("hp")) == 18, "circle 形状内（距圆心 30）被砸中")
	await _clear(container)

	_reset_player(player, Vector2(305.0, 180.0))
	await process_frame
	enemy.call("_fire_hammer", {"do": "hammer", "x": 260.0, "y": 180.0,
		"shape": "circle", "r": 40.0, "telegraph": 0.4, "damage": 2})
	await create_timer(0.2).timeout
	await create_timer(0.6).timeout
	_check(int(player.get("hp")) == 20, "circle 形状外（距圆心 45）躲开")
	await _clear(container)

	# 7) 椭圆范围：中心 (260,180)、w=100/h=40（rx=50, ry=20）
	_reset_player(player, Vector2(300.0, 180.0))
	await process_frame
	enemy.call("_fire_hammer", {"do": "hammer", "x": 260.0, "y": 180.0,
		"shape": "ellipse", "w": 100.0, "h": 40.0, "telegraph": 0.4, "damage": 2})
	await create_timer(0.75).timeout
	_check(int(player.get("hp")) == 18, "ellipse 形状内（dx=40/50）被砸中")
	await _clear(container)

	_reset_player(player, Vector2(260.0, 225.0))
	await process_frame
	enemy.call("_fire_hammer", {"do": "hammer", "x": 260.0, "y": 180.0,
		"shape": "ellipse", "w": 100.0, "h": 40.0, "telegraph": 0.4, "damage": 2})
	await create_timer(0.75).timeout
	_check(int(player.get("hp")) == 20, "ellipse 形状外（dy=45/20）躲开")
	await _clear(container)

	# 8) 多边形范围：菱形中心 (260,180)，四个顶点相对中心 ±50
	_reset_player(player, Vector2(260.0, 205.0))
	await process_frame
	enemy.call("_fire_hammer", {"do": "hammer", "x": 260.0, "y": 180.0,
		"shape": "polygon", "points": [[0.0, -50.0], [50.0, 0.0], [0.0, 50.0], [-50.0, 0.0]],
		"telegraph": 0.4, "damage": 2})
	await create_timer(0.75).timeout
	_check(int(player.get("hp")) == 18, "polygon 菱形内（中心偏下 25）被砸中")
	await _clear(container)

	_reset_player(player, Vector2(225.0, 225.0))
	await process_frame
	enemy.call("_fire_hammer", {"do": "hammer", "x": 260.0, "y": 180.0,
		"shape": "polygon", "points": [[0.0, -50.0], [50.0, 0.0], [0.0, 50.0], [-50.0, 0.0]],
		"telegraph": 0.4, "damage": 2})
	await create_timer(0.75).timeout
	_check(int(player.get("hp")) == 20, "polygon 菱形外（左下角方向）躲开")
	await _clear(container)

	# 9) 段落时长：t 4.3 + telegraph 0.9 + 砸下 0.12 + 尾巴 1.2 = 6.52
	_check(is_equal_approx(float(enemy.call("module_duration", 0)), 6.52),
		"test_hammer 第 1 段时长含重锤（6.52 秒）")
	_check(is_equal_approx(float(enemy.call("module_duration", 1)), 4.32),
		"test_hammer 第 2 段时长含重锤（4.32 秒）")

	print("[HAMMER] done, failed = ", _failed)
	quit(1 if _failed > 0 else 0)
