extends Node2D
## ============================================================
## 一道激光：预警线 → 光束（可旋转） → 淡出
## ============================================================
## 规则对齐辅助工具（弹幕工坊）的 laser 发射器：
##   · 预警阶段只画虚线，不伤人
##   · 出束后按线段判定：玩家中心到线段的距离 <= width * 0.45 + 玩家半径 9
##   · 出束期间按 spin 度/秒旋转；预警阶段不转
##   · 无视掩体和高低差（光打穿过去）
##   · 每道激光只结算一次；命中后这道就不再重复伤人
## 由 enemy.gd 的 laser 动词生成，挂在 Bullets 容器下；
## 进入 QTE / 清场时 battle.gd 会调 shatter() 提前撤掉。
## ============================================================

const PLAYER_RADIUS := 9.0       ## player.tscn 的碰撞圆半径
const HIT_WIDTH_RATIO := 0.45    ## 和工坊一致：判定半边宽 = width * 0.45
const FADE_TIME := 0.14          ## 光束消失后的淡出
const ORIGIN_FLASH_RADIUS := 6.0
const DEFAULT_COLOR := Color(0.984, 0.443, 0.522)   ## 工坊默认 #fb7185

# 由 enemy.gd 生成前设置
var angle_deg := 90.0
var telegraph := 0.75
var beam_life := 0.65
var spin := 0.0                  ## 度/秒，出束后才转
var length := 1000.0
var width := 14.0
var damage := 2
var color := DEFAULT_COLOR

var _t := 0.0
var _angle := 0.0
var _hit_done := false
var _dead := false


func _ready() -> void:
	_angle = deg_to_rad(angle_deg)

	# 叠加发光，和工坊预览里的 lighter 一致
	var mat := CanvasItemMaterial.new()
	mat.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	material = mat

	queue_redraw()


func _process(delta: float) -> void:
	if _dead:
		return

	_t += delta

	if _t >= telegraph:
		if _t < telegraph + beam_life:
			_angle += deg_to_rad(spin) * delta
			_try_hit()
			queue_redraw()
			return

		if _t >= telegraph + beam_life + FADE_TIME:
			queue_free()
			return

	queue_redraw()


## 线段判定；冲刺 / 无敌帧里 take_hit 返回 false，但这一道仍然只判一次
func _try_hit() -> void:
	if _hit_done:
		return

	var player := get_tree().get_first_node_in_group("player") as Node2D
	if player == null or not is_instance_valid(player):
		return

	var dir := Vector2.RIGHT.rotated(_angle)
	var closest := Geometry2D.get_closest_point_to_segment(
		player.global_position, global_position, global_position + dir * length)
	if closest.distance_to(player.global_position) > width * HIT_WIDTH_RATIO + PLAYER_RADIUS:
		return

	if player.has_method("take_hit"):
		player.call("take_hit", damage, dir)
	elif player.has_method("take_damage"):
		player.call("take_damage", damage)
	_hit_done = true


func _draw() -> void:
	if _t < telegraph:
		_draw_telegraph()
		return

	var left := (_t - telegraph - beam_life) / FADE_TIME
	_draw_beam(clampf(1.0 - left, 0.0, 1.0))


## 预警：闪烁的虚线和发光的炮口点
func _draw_telegraph() -> void:
	var k := 1.0
	if telegraph > 0.0:
		k = clampf(_t / telegraph, 0.0, 1.0)

	var tip := Vector2.RIGHT.rotated(_angle) * length
	var blink := 0.28 + 0.42 * absf(sin(_t * 26.0))
	var c := Color(color.r, color.g, color.b, blink * (0.45 + 0.55 * k))

	# 底下垫一层宽一点、很淡的虚线，深色背景上也能一眼看到预警
	draw_dashed_line(Vector2.ZERO, tip, Color(color.r, color.g, color.b,
		0.16 * (0.5 + 0.5 * k)), 7.0 + k * 3.0, 14.0, true)
	draw_dashed_line(Vector2.ZERO, tip, c, 1.5 + k * 2.5, 9.0, true)
	draw_circle(Vector2.ZERO, 3.0 + k * 3.0, Color(color.r, color.g, color.b, 0.82))


## 光束：外发光 + 彩色主束 + 白色内芯 + 炮口闪点
func _draw_beam(alpha: float) -> void:
	if alpha <= 0.0:
		return

	var tip := Vector2.RIGHT.rotated(_angle) * length
	draw_line(Vector2.ZERO, tip, Color(color.r, color.g, color.b, 0.18 * alpha),
		width * 1.9, true)
	draw_line(Vector2.ZERO, tip, Color(color.r, color.g, color.b, 0.55 * alpha),
		width, true)
	draw_line(Vector2.ZERO, tip, Color(1.0, 1.0, 1.0, 0.9 * alpha),
		maxf(1.5, width * 0.28), true)
	draw_circle(Vector2.ZERO, ORIGIN_FLASH_RADIUS, Color(1.0, 1.0, 1.0, 0.85 * alpha))


## battle.gd 清场时调用；预警和出束阶段都直接撤掉
func shatter() -> void:
	if _dead:
		return
	_dead = true
	queue_free()
