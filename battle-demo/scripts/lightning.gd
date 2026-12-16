extends Node2D
## ============================================================
## 落雷（lightning 动作）的单道雷柱（现在可以斜着劈）
## ============================================================
## 由 enemy.gd 的 _fire_lightning() 生成，挂在 battle 的 Bullets 节点下。
## 流程：预警 telegraph 秒（画出危险雷柱）→ 命中线段附近的玩家一次 → 电光 life 秒 → 自动销毁。
## 节点原点 = 雷柱起点；本地 +x 轴 = 雷柱方向；angle 是度（0 右 / 90 下 / 180 左）。
## 判定：玩家中心到雷柱线段（长度 length、宽度 width）的距离 <= width/2 + 4。
## 落雷无视掩体和高台（直接调 take_hit）。进入 QTE 时 battle 会调 shatter() 清掉。
## ============================================================

const HALF_PLAYER_WIDTH := 4.0

var direction := Vector2.DOWN
var hit_width := 28.0
var segment_length := 360.0
var telegraph := 0.6
var life := 0.18
var damage := 2

var _t := 0.0
var _struck := false


## start = 雷柱起点（世界坐标），angle_deg 0=右/90=下，length = 雷柱长度
func setup(start: Vector2, angle_deg: float, length: float, width: float,
		delay: float, beam_life: float, dmg: int) -> void:
	direction = Vector2.RIGHT.rotated(deg_to_rad(angle_deg))
	hit_width = maxf(4.0, width)
	segment_length = maxf(1.0, length)
	telegraph = maxf(0.0, delay)
	life = maxf(0.05, beam_life)
	damage = dmg
	position = start
	rotation = deg_to_rad(angle_deg)


func _process(delta: float) -> void:
	_t += delta
	if not _struck and _t >= telegraph:
		_struck = true
		_strike_hit()
	if _t >= telegraph + life:
		queue_free()
		return
	queue_redraw()


func _segment_end() -> Vector2:
	return global_position + direction * segment_length


## 预警结束的那一帧判定一次；无敌/冲刺仍由 player.take_hit 自己决定
func _strike_hit() -> void:
	var p := get_tree().get_first_node_in_group("player") as Node2D
	if p == null or not is_instance_valid(p):
		return

	var closest := Geometry2D.get_closest_point_to_segment(
		p.global_position, global_position, _segment_end())
	if closest.distance_to(p.global_position) > hit_width * 0.5 + HALF_PLAYER_WIDTH:
		return

	if p.has_method("take_hit"):
		p.call("take_hit", damage, direction)
	elif p.has_method("take_damage"):
		p.call("take_damage", damage)


## 进 QTE / 战斗结束时 battle 会调用；和子弹的 shatter() 同名
func shatter() -> void:
	queue_free()


func _draw() -> void:
	var seg_len := segment_length
	var w := hit_width
	var color := Color(0.62, 0.86, 1.0)

	if not _struck:
		var k := 1.0 if telegraph <= 0.0 else clampf(_t / telegraph, 0.0, 1.0)
		var blink := 0.25 + 0.45 * absf(sin(_t * 24.0))

		# 危险雷柱：沿本地 +x 方向铺开（整节点会跟着 angle 旋转）
		draw_rect(Rect2(0.0, -w * 0.5, seg_len, w),
			Color(color.r, color.g, color.b, 0.05 + 0.06 * k), true)

		var x := 0.0
		while x < seg_len:
			draw_line(
				Vector2(x, 0.0),
				Vector2(minf(x + 7.0, seg_len), 0.0),
				Color(color.r, color.g, color.b, blink * (0.5 + 0.5 * k)),
				2.0, true
			)
			x += 12.0

		# 终点（落点）的小光点
		draw_circle(Vector2(seg_len, 0.0), 4.0 + 4.0 * k,
			Color(color.r, color.g, color.b, 0.55 + 0.3 * blink))
		return

	var left := telegraph + life - _t
	var fade := clampf(left / 0.12, 0.0, 1.0) * clampf((_t - telegraph) / 0.06 + 0.3, 0.0, 1.0)
	draw_rect(Rect2(0.0, -w * 0.5, seg_len, w),
		Color(color.r, color.g, color.b, 0.12 * fade), true)

	var amps := [w * 0.32, w * 0.52, w * 0.18]
	for pass_i in 3:
		var amp: float = amps[pass_i]
		var pts := PackedVector2Array()
		var steps := 16
		for j in steps + 1:
			var xx := seg_len * float(j) / float(steps)
			var off := 0.0
			if j > 0 and j < steps:
				off = randf_range(-amp, amp)
			pts.append(Vector2(xx, off))
		if pass_i == 0:
			draw_polyline(pts, Color(1.0, 1.0, 1.0, 0.75 * fade), maxf(1.2, w * 0.16), true)
		elif pass_i == 1:
			draw_polyline(pts, Color(color.r, color.g, color.b, 0.35 * fade), maxf(4.0, w * 0.45), true)
		else:
			draw_polyline(pts, Color(1.0, 1.0, 1.0, 0.95 * fade), maxf(1.5, w * 0.22), true)

	draw_circle(Vector2(seg_len, 0.0), maxf(4.0, w * 0.22), Color(1.0, 1.0, 1.0, 0.8 * fade))
