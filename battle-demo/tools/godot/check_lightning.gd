extends SceneTree
## 闪电自检（无头）：
##   Godot --headless --path <工程> --script res://tools/godot/check_lightning.gd
## 覆盖：随机 x 旧行为、positions 数字/[x,y]/[x,y,angle]、统一角度和长度、
##       斜雷命中、斜雷框外躲开、默认长度=弹幕盒高度、shatter、段落时长。

var _failed := 0


func _initialize() -> void:
	_run()


func _check(ok: bool, label: String) -> void:
	print("[LIGHTNING] ", "PASS" if ok else "FAIL", " - ", label)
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
	print("[LIGHTNING] start")

	var player: Node2D = load("res://scenes/player.tscn").instantiate()
	root.add_child(player)
	_reset_player(player, Vector2(200.0, 180.0))
	player.set("max_hp", 20)
	player.set("can_move", false)
	await process_frame

	var enemy: Node = load("res://scenes/enemy.tscn").instantiate()
	root.add_child(enemy)
	enemy.global_position = Vector2(520.0, 180.0)
	enemy.set_process(false)
	enemy.call("load_enemy", "test_lightning")
	_check(int(enemy.get("hp")) == 60 and int(enemy.call("module_count")) == 2,
		"test_lightning 已注册且能载入（hp 60 / 2 段）")

	var container := Node2D.new()
	root.add_child(container)
	enemy.set("bullet_container", container)

	# 1) 不写 positions：仍按 count 随机 x 生成竖柱；默认长度 = 弹幕盒高度
	enemy.call("_fire_lightning", {"do": "lightning", "count": 3, "width": 20.0,
		"telegraph": 9.0, "life": 0.1})
	_check(container.get_child_count() == 3, "不写 positions 时按 count 生成 3 道")
	var random_ok := true
	for child in container.get_children():
		if not is_equal_approx(child.rotation, PI * 0.5) \
				or not is_equal_approx(float(child.get("segment_length")), 360.0) \
				or absf(child.global_position.y) > 0.01:
			random_ok = false
	_check(random_ok, "旧行为保持：从顶边竖直向下、默认长 360")
	await _clear(container)

	# 2) positions 写数字：x 起点在顶边；写了 positions 就不再管 count
	enemy.call("_fire_lightning", {"do": "lightning", "count": 9,
		"positions": [120.0, 320.0, 520.0], "width": 20.0,
		"telegraph": 9.0, "life": 0.1})
	_check(container.get_child_count() == 3, "positions 写了 3 项就只生成 3 道（忽略 count）")
	var xs_ok := true
	var expect_x := [120.0, 320.0, 520.0]
	for i in 3:
		var c: Node2D = container.get_child(i)
		if not c.global_position.is_equal_approx(Vector2(expect_x[i], 0.0)):
			xs_ok = false
	_check(xs_ok, "数字项 = 顶边 x 起点")
	await _clear(container)

	# 3) positions 写 [x, y] + 统一 angle / length
	enemy.call("_fire_lightning", {"do": "lightning",
		"positions": [[100.0, 180.0], [300.0, 100.0]], "angle": 45.0,
		"length": 200.0, "width": 20.0, "telegraph": 9.0, "life": 0.1})
	var angled_ok := container.get_child_count() == 2
	if angled_ok:
		var a: Node2D = container.get_child(0)
		var b: Node2D = container.get_child(1)
		angled_ok = a.global_position.is_equal_approx(Vector2(100.0, 180.0)) \
			and b.global_position.is_equal_approx(Vector2(300.0, 100.0)) \
			and is_equal_approx(a.rotation, PI * 0.25) \
			and is_equal_approx(float(a.get("segment_length")), 200.0)
	_check(angled_ok, "[x,y] 起点 + 统一 angle=45 / length=200")
	await _clear(container)

	# 4) [x, y, angle] 可以每一道单独调角度
	enemy.call("_fire_lightning", {"do": "lightning",
		"positions": [[100.0, 0.0, 90.0], [300.0, 0.0, 60.0], [500.0, 0.0, 120.0]],
		"angle": 10.0, "length": 300.0, "width": 20.0,
		"telegraph": 9.0, "life": 0.1})
	var per_ok := container.get_child_count() == 3 \
		and is_equal_approx(container.get_child(0).rotation, deg_to_rad(90.0)) \
		and is_equal_approx(container.get_child(1).rotation, deg_to_rad(60.0)) \
		and is_equal_approx(container.get_child(2).rotation, deg_to_rad(120.0))
	_check(per_ok, "[x,y,angle] 每道单独角度覆盖统一 angle")
	await _clear(container)

	# 5) 斜雷命中：angle=0 的光柱横在 y=180；玩家在线上
	_reset_player(player, Vector2(200.0, 180.0))
	await process_frame
	enemy.call("_fire_lightning", {"do": "lightning", "positions": [[100.0, 180.0]],
		"angle": 0.0, "length": 300.0, "width": 20.0,
		"telegraph": 0.4, "life": 0.15, "damage": 2})
	await create_timer(0.2).timeout
	_check(int(player.get("hp")) == 20, "预警阶段不造成伤害")
	await create_timer(0.3).timeout
	_check(int(player.get("hp")) == 18, "斜雷（angle=0）命中线上玩家扣 2 血")
	await create_timer(0.3).timeout
	_check(int(player.get("hp")) == 18, "同一道雷只结算一次伤害")
	await _clear(container)

	# 6) 斜雷框外：玩家离线 20px，判定阈值 = width/2 + 4 = 14
	_reset_player(player, Vector2(200.0, 200.0))
	await process_frame
	enemy.call("_fire_lightning", {"do": "lightning", "positions": [[100.0, 180.0]],
		"angle": 0.0, "length": 300.0, "width": 20.0,
		"telegraph": 0.4, "life": 0.15, "damage": 2})
	await create_timer(0.6).timeout
	_check(int(player.get("hp")) == 20, "离斜雷中心线 20px 不被命中")
	await _clear(container)

	# 7) x 只有数字的竖向雷仍然能打中玩家
	_reset_player(player, Vector2(200.0, 180.0))
	await process_frame
	enemy.call("_fire_lightning", {"do": "lightning", "positions": [200.0],
		"width": 20.0, "telegraph": 0.3, "life": 0.15, "damage": 2})
	await create_timer(0.5).timeout
	_check(int(player.get("hp")) == 18, "旧写法 positions:[x] 竖雷仍然命中")
	await _clear(container)

	# 8) shatter 提前清场不伤人
	_reset_player(player, Vector2(200.0, 180.0))
	await process_frame
	enemy.call("_fire_lightning", {"do": "lightning", "positions": [[100.0, 180.0]],
		"angle": 0.0, "length": 300.0, "width": 20.0,
		"telegraph": 0.5, "life": 0.15, "damage": 2})
	await create_timer(0.1).timeout
	container.get_child(0).call("shatter")
	await create_timer(0.6).timeout
	_check(int(player.get("hp")) == 20, "被 shatter 的雷不造成伤害")
	await _clear(container)

	# 9) 段落时长仍按 telegraph + life 计算
	_check(is_equal_approx(float(enemy.call("module_duration", 0)), 4.86),
		"test_lightning 第 1 段时长 = 2.8 + 0.7 + 0.16 + 1.2 = 4.86 秒")
	_check(is_equal_approx(float(enemy.call("module_duration", 1)), 3.4),
		"test_lightning 第 2 段时长 = 1.4 + 0.6 + 0.2 + 1.2 = 3.4 秒")

	print("[LIGHTNING] done, failed = ", _failed)
	quit(1 if _failed > 0 else 0)
