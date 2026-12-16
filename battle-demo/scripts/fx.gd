extends Node
## ============================================================
## 通用粒子特效（Autoload，名字叫 Fx）
## ============================================================
## 战斗里到处要"闪一下"，统一放这里，谁都能调：
##
##   Fx.burst(pos, color)                      一次爆发
##   Fx.trail(from, to, color, 0.35)           一束粒子沿路径飞（瞬移用）
##   await Fx.travel(fx_node, pos, time)       让某个节点沿直线飞走
##
## 粒子的样子：小方块，边飞边淡出，飞完自己删。
## 想换形状（圆点、星星、贴图）只改 _make_shard()。
## ============================================================

## 粒子默认颜色
const DEFAULT_COLOR := Color(1.0, 0.92, 0.5)


func _parent() -> Node:
	return get_tree().current_scene


func _make_shard(color: Color, size: float) -> Polygon2D:
	var shard := Polygon2D.new()
	shard.polygon = PackedVector2Array([
		Vector2(-size, -size), Vector2(size, -size),
		Vector2(size, size), Vector2(-size, size),
	])
	shard.color = color
	return shard


## 在 pos 处炸开一圈小方块
func burst(pos: Vector2, color: Color = DEFAULT_COLOR, count: int = 10,
		speed: float = 90.0, size: float = 2.0, life: float = 0.45) -> void:
	var parent := _parent()
	if parent == null:
		return

	for i in count:
		var p := _make_shard(color, size * randf_range(0.7, 1.3))
		parent.add_child(p)
		p.global_position = pos

		var dir := Vector2.RIGHT.rotated(randf() * TAU)
		var dist := randf_range(speed * 0.35, speed)
		var tween := p.create_tween()
		tween.set_parallel(true)
		tween.tween_property(p, "global_position", pos + dir * dist, life)
		tween.tween_property(p, "rotation", randf_range(-4.0, 4.0), life)
		tween.tween_property(p, "modulate:a", 0.0, life)
		tween.chain().tween_callback(p.queue_free)


## 一束粒子从 from 飞到 to（瞬移的"流光"）
## 返回飞行时长，方便调用方 await
func trail(from: Vector2, to: Vector2, color: Color = DEFAULT_COLOR,
		duration: float = 0.35, count: int = 12) -> float:
	var parent := _parent()
	if parent == null:
		return 0.0

	var steps := maxi(count, 2)
	for i in steps:
		var p := _make_shard(color, randf_range(1.2, 2.4))
		parent.add_child(p)
		p.global_position = from

		# 每个粒子延迟一点出发，形成"一串流光"
		var delay := duration * 0.45 * float(i) / float(steps)
		var start := from + Vector2(randf_range(-6, 6), randf_range(-6, 6))
		var end := to + Vector2(randf_range(-6, 6), randf_range(-6, 6))

		var tween := p.create_tween()
		tween.tween_interval(delay)
		tween.tween_property(p, "global_position", end, duration * 0.55)
		tween.parallel().tween_property(p, "modulate:a", 0.0, duration * 0.55)
		tween.tween_callback(p.queue_free)
		p.global_position = start

	return duration


## 让一个节点沿直线飞到目标点（位移表现用），返回时长
func travel(node: Node2D, to: Vector2, duration: float = 0.3) -> float:
	if node == null or not is_instance_valid(node):
		return 0.0
	var tween := node.create_tween()
	tween.tween_property(node, "global_position", to, duration) \
		.set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	return duration
