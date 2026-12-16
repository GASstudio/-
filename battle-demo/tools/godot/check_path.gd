extends SceneTree
## 轨迹 path 与段落时长自检（无头）：
##   Godot --headless --path <工程> --script res://tools/godot/check_path.gd
## 覆盖：沿折线拐弯、走完延伸、count/spacing 排布、test_path 注册、
##       中间步骤的蓄力/激光/落雷/重锤也计入段落时长、弹幕墙 pierce_all 弹型。

var _failed := 0


func _initialize() -> void:
	_run()


func _check(ok: bool, label: String) -> void:
	print("[PATH] ", "PASS" if ok else "FAIL", " - ", label)
	if not ok:
		_failed += 1


func _run() -> void:
	await process_frame
	print("[PATH] start")

	var enemy: Node = load("res://scenes/enemy.tscn").instantiate()
	root.add_child(enemy)
	enemy.set_process(false)
	enemy.call("load_enemy", "test_path")
	_check(int(enemy.get("hp")) == 60 and int(enemy.call("module_count")) == 2,
		"test_path 已注册且能载入（hp 60 / 2 段）")

	var container := Node2D.new()
	root.add_child(container)
	enemy.set("bullet_container", container)

	# 1) 单颗弹沿折线拐弯，走完后沿最后方向直飞
	enemy.call("_fire_path", {"do": "path",
		"points": [[100.0, 100.0], [200.0, 100.0], [200.0, 200.0]],
		"count": 1, "spacing": 30.0, "speed": 200.0, "life": 10.0})
	_check(container.get_child_count() == 1, "path 生成一颗弹")
	var bullet: Node2D = container.get_child(0)
	bullet.set_physics_process(false)
	_check(bullet.global_position.is_equal_approx(Vector2(100.0, 100.0)),
		"单颗弹从折线起点出发")
	_check((bullet.get("path_points") as PackedVector2Array).size() == 3,
		"子弹带上了 3 个折线点")
	bullet.call("_physics_process", 0.5)
	_check(bullet.global_position.is_equal_approx(Vector2(200.0, 100.0)),
		"第一段走完到达拐点")
	bullet.call("_physics_process", 0.5)
	_check(bullet.global_position.is_equal_approx(Vector2(200.0, 200.0))
		and (bullet.get("direction") as Vector2).is_equal_approx(Vector2.DOWN),
		"第二段拐向向下并走完到达折线终点")
	bullet.call("_physics_process", 0.5)
	_check(bullet.global_position.is_equal_approx(Vector2(200.0, 300.0))
		and (bullet.get("direction") as Vector2).is_equal_approx(Vector2.DOWN),
		"走完整条折线后沿最后方向继续直飞")

	for child in container.get_children():
		child.queue_free()
	await process_frame

	# 2) count / spacing：3 颗排在长度 100 的直线上
	enemy.call("_fire_path", {"do": "path",
		"points": [[100.0, 150.0], [200.0, 150.0]],
		"count": 3, "spacing": 50.0, "speed": 200.0})
	_check(container.get_child_count() == 3, "count=3 生成 3 颗弹")
	var placed := true
	var expect_x := [100.0, 150.0, 200.0]
	for i in 3:
		if not container.get_child(i).global_position.is_equal_approx(Vector2(expect_x[i], 150.0)):
			placed = false
	_check(placed, "按 spacing 排在折线上（100 / 150 / 200）")
	for child in container.get_children():
		child.queue_free()
	await process_frame

	# 3) _calc_end 取所有步骤的最晚结束时刻，而不是只看最后一步
	var dur: float = float(enemy.call("_calc_end", [
		{"t": 0.0, "do": "laser", "telegraph": 1.0, "beam_life": 0.5},
		{"t": 0.1, "do": "aimed"},
	]))
	_check(is_equal_approx(dur, 2.7),
		"中段 laser 的结束时间也计入本段（1.5 + 尾巴 1.2 = 2.7）")
	dur = float(enemy.call("_calc_end", [
		{"t": 0.0, "do": "fan", "count": 3, "charge": 1.0},
		{"t": 0.2, "do": "aimed"},
	]))
	_check(is_equal_approx(dur, 2.2),
		"中段 charge 的结束时间也计入本段（1.0 + 尾巴 1.2 = 2.2）")

	# 4) 弹幕墙 pierce_all / high_all
	_check(int(enemy.call("_wall_kind_from", {"pierce_all": true})) == 1,
		"wall 的 pierce_all 换成穿甲弹型")
	_check(int(enemy.call("_wall_kind_from", {"high_all": true})) == 2,
		"wall 的 high_all 换成高弹弹型")
	_check(int(enemy.call("_wall_kind_from", {"pierce": true})) == 1,
		"wall 的 pierce 仍然有效")

	print("[PATH] done, failed = ", _failed)
	quit(1 if _failed > 0 else 0)
