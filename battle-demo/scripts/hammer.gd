extends Node2D
## ============================================================
## 重锤：空中出现锤子 + 地面受击范围 → 等待 → 砸下 → 判一次伤害
## ============================================================
## 由 enemy.gd 的 hammer 动词生成，挂在 Bullets 下。
## 节点原点 = 受击范围中心；锤子图片是子节点，先在范围上方悬停，
## telegraph 秒后沿垂直方向加速砸到中心，命中一次后淡出。
## 受击范围支持四种形状（都围绕节点原点）：
##   rect    矩形：w / h
##   circle  圆：r（不写 r 时 = min(w, h) / 2）
##   ellipse 椭圆：w / h 是外接矩形的宽 / 高
##   polygon 多边形：points 是相对中心的 [x, y] 列表（至少 3 个点）
## 判定只看玩家中心是否落在形状内；冲刺 / 受伤无敌帧仍然有效。
## ============================================================

const HAMMER_TEX := preload("res://assets/hammer.png")
const SLAM_TIME := 0.12          ## 砸下过程时长；落地瞬间才判定
const FADE_TIME := 0.22          ## 落地后的余波淡出
const WARN_COLOR := Color(1.0, 0.42, 0.22)
const COUNT_COLOR := Color(1.0, 0.86, 0.5)
const HAMMER_TINT := Color(0.965, 0.941, 0.878)
const SHAPE_SEGMENTS := 40       ## 圆 / 椭圆绘制时的分段数

var w := 96.0
var h := 64.0
var shape := "rect"              ## rect / circle / ellipse / polygon
var radius := 32.0               ## circle 专用
var polygon := PackedVector2Array()  ## polygon 专用（相对中心）
var telegraph := 0.9
var damage := 2
var drop_height := 64.0          ## 锤子初始悬停高度（相对受击范围中心的 y 偏移）

var _t := 0.0
var _struck := false
var _dead := false
var _sprite: Sprite2D = null


func _ready() -> void:
	_sprite = Sprite2D.new()
	_sprite.texture = HAMMER_TEX
	_sprite.modulate = HAMMER_TINT
	_sprite.z_index = 1
	add_child(_sprite)

	# 占位锤子图按受击范围的宽度缩放，避免不同形状下锤子忽大忽小
	var tex_size := HAMMER_TEX.get_size()
	var shape_width := _shape_width()
	var scale_factor := maxf(shape_width * 0.82, 42.0) / maxf(tex_size.x, 1.0)
	_sprite.scale = Vector2.ONE * scale_factor
	_sprite.position = Vector2(0.0, -drop_height)
	queue_redraw()


func _process(delta: float) -> void:
	if _dead:
		return

	_t += delta
	var impact_time := telegraph + SLAM_TIME

	if _t < telegraph:
		# 悬停时轻轻上下浮动，让玩家知道"锤子已经出现了"
		_sprite.position = Vector2(0.0, -drop_height + sin(_t * 5.0) * 3.0)
	elif _t < impact_time:
		# 等待结束，开始加速下落
		var k := (_t - telegraph) / SLAM_TIME
		_sprite.position = Vector2(0.0, lerpf(-drop_height, 0.0, k * k))
	else:
		if not _struck:
			_strike()
		var after := _t - impact_time
		_sprite.position = Vector2.ZERO
		var fade := clampf(1.0 - after / FADE_TIME, 0.0, 1.0)
		_sprite.modulate = Color(HAMMER_TINT.r, HAMMER_TINT.g, HAMMER_TINT.b, fade)
		if after >= FADE_TIME:
			queue_free()
			return

	queue_redraw()


func _shape_width() -> float:
	match shape:
		"circle":
			return radius * 2.0
		"polygon":
			if polygon.size() >= 3:
				var min_x := INF
				var max_x := -INF
				for p in polygon:
					min_x = minf(min_x, p.x)
					max_x = maxf(max_x, p.x)
				return maxf(max_x - min_x, 8.0)
			return w
		_:
			return w


## 当前形状绕中心缩放后的本地轮廓点（按顺序连起来就是闭合形状）
func _local_shape_points(k: float = 1.0) -> PackedVector2Array:
	var pts := PackedVector2Array()

	match shape:
		"circle":
			for i in SHAPE_SEGMENTS:
				var a := TAU * float(i) / float(SHAPE_SEGMENTS)
				pts.append(Vector2(cos(a), sin(a)) * radius * k)
		"ellipse":
			var rx := w * 0.5 * k
			var ry := h * 0.5 * k
			for i in SHAPE_SEGMENTS:
				var a := TAU * float(i) / float(SHAPE_SEGMENTS)
				pts.append(Vector2(cos(a) * rx, sin(a) * ry))
		"polygon":
			if polygon.size() >= 3:
				for p in polygon:
					pts.append(p * k)
			else:
				_append_rect_points(pts, k)
		_:
			_append_rect_points(pts, k)

	return pts


func _append_rect_points(pts: PackedVector2Array, k: float) -> void:
	pts.append(Vector2(-w * 0.5, -h * 0.5) * k)
	pts.append(Vector2(w * 0.5, -h * 0.5) * k)
	pts.append(Vector2(w * 0.5, h * 0.5) * k)
	pts.append(Vector2(-w * 0.5, h * 0.5) * k)


## 玩家中心（世界坐标）是否在受击形状内
func _hit_test(world_pos: Vector2) -> bool:
	var local := world_pos - global_position
	match shape:
		"circle":
			return local.length() <= radius
		"ellipse":
			if w <= 0.0 or h <= 0.0:
				return false
			var nx := local.x / (w * 0.5)
			var ny := local.y / (h * 0.5)
			return nx * nx + ny * ny <= 1.0
		"polygon":
			return polygon.size() >= 3 and Geometry2D.is_point_in_polygon(local, polygon)
		_:
			return absf(local.x) <= w * 0.5 and absf(local.y) <= h * 0.5


## 落地：只判定一次，玩家中心在形状里才吃伤害
func _strike() -> void:
	_struck = true

	var player := get_tree().get_first_node_in_group("player") as Node2D
	if player != null and is_instance_valid(player):
		if _hit_test(player.global_position):
			var hit_dir := player.global_position - global_position
			if hit_dir.length() < 0.01:
				hit_dir = Vector2.DOWN
			if player.has_method("take_hit"):
				player.call("take_hit", damage, hit_dir.normalized())
			elif player.has_method("take_damage"):
				player.call("take_damage", damage)

	# 运行时再找 Fx：这个脚本会被 enemy.gd 预载，别让 --script 工具在
	# autoload 还没注册时因为直接写 Fx 而编译失败
	var fx := get_node_or_null("/root/Fx")
	if fx != null and fx.has_method("burst"):
		fx.call("burst", global_position, Color(1.0, 0.86, 0.5), 14, 150.0, 2.4, 0.4)
	queue_redraw()


func _draw() -> void:
	var outer := _local_shape_points(1.0)
	if outer.size() < 3:
		return

	if not _struck:
		var progress := clampf(_t / maxf(telegraph, 0.001), 0.0, 1.0)
		var pulse := 0.5 + 0.5 * sin(_t * 18.0)

		# 受击范围：淡淡的危险底 + 醒目的轮廓
		draw_colored_polygon(outer, Color(1.0, 0.24, 0.14, 0.07 + 0.04 * pulse))
		draw_polyline(_closed(outer), WARN_COLOR, 2.5, true)

		# 矩形保留四角加粗；其它形状没有"角"就只画轮廓
		if shape == "rect":
			_draw_corners(Rect2(-Vector2(w, h) * 0.5, Vector2(w, h)), 14.0, 4.0, WARN_COLOR)

		# 往里收的倒计时轮廓
		var inner_scale := maxf(1.0 - progress * 0.82, 0.18)
		var inner := _local_shape_points(inner_scale)
		if inner.size() >= 3:
			draw_polyline(_closed(inner),
				Color(COUNT_COLOR.r, COUNT_COLOR.g, COUNT_COLOR.b, 0.7), 1.5, true)

		# 中心点：锤子瞄准哪里
		draw_circle(Vector2.ZERO, 2.5,
			Color(COUNT_COLOR.r, COUNT_COLOR.g, COUNT_COLOR.b, 0.75))
		return

	# 落地后的余波：同形状向外扩一圈
	var after := _t - (telegraph + SLAM_TIME)
	var k := clampf(after / FADE_TIME, 0.0, 1.0)
	var alpha := 1.0 - k
	draw_colored_polygon(outer, Color(1.0, 0.45, 0.25, 0.45 * alpha))
	var grown := _local_shape_points(1.0 + 0.22 * k)
	if grown.size() >= 3:
		draw_polyline(_closed(grown), Color(1.0, 0.86, 0.5, 0.85 * alpha), 2.5, true)


func _closed(points: PackedVector2Array) -> PackedVector2Array:
	var out := PackedVector2Array(points)
	if out.size() > 0:
		out.append(out[0])
	return out


func _draw_corners(rect: Rect2, corner_len: float, line_w: float, color: Color) -> void:
	var l := rect.position
	var r := rect.end
	var dx := minf(corner_len, rect.size.x * 0.5)
	var dy := minf(corner_len, rect.size.y * 0.5)

	# 左上
	draw_line(Vector2(l.x, l.y), Vector2(l.x + dx, l.y), color, line_w, true)
	draw_line(Vector2(l.x, l.y), Vector2(l.x, l.y + dy), color, line_w, true)
	# 右上
	draw_line(Vector2(r.x, l.y), Vector2(r.x - dx, l.y), color, line_w, true)
	draw_line(Vector2(r.x, l.y), Vector2(r.x, l.y + dy), color, line_w, true)
	# 左下
	draw_line(Vector2(l.x, r.y), Vector2(l.x + dx, r.y), color, line_w, true)
	draw_line(Vector2(l.x, r.y), Vector2(l.x, r.y - dy), color, line_w, true)
	# 右下
	draw_line(Vector2(r.x, r.y), Vector2(r.x - dx, r.y), color, line_w, true)
	draw_line(Vector2(r.x, r.y), Vector2(r.x, r.y - dy), color, line_w, true)


## battle.gd 清场时调用：还没砸下来的锤子直接撤掉，不造成伤害
func shatter() -> void:
	if _dead:
		return
	_dead = true
	queue_free()
