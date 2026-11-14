class_name BattlePlayer
extends CharacterBody2D
## 战斗中的玩家：只负责移动、受伤，以及"用颜色表现动作"

signal died

const SPEED := 150.0
const MAX_HP := 20
const KNOCK_TIME := 0.3        # 击退持续时间

var hp := MAX_HP
var max_hp := MAX_HP
var can_move := false
var invuln := 0.0
var elevation := 0

var _knock := Vector2.ZERO
var _knock_timer := 0.0

@onready var sprite: Sprite2D = $Sprite2D
@onready var shadow: Sprite2D = $Shadow
@onready var aura: Polygon2D = $Aura


func _ready() -> void:
	add_to_group("player")
	_build_aura()


## 生成一个圆形光环（半径 24），用来表示动作
func _build_aura() -> void:
	var pts := PackedVector2Array()
	for i in 20:
		var a := TAU * float(i) / 20.0
		pts.append(Vector2(cos(a), sin(a)) * 24.0)
	aura.polygon = pts
	aura.color = Color(1, 1, 1, 0)


func _flash_aura(c: Color) -> void:
	aura.color = c
	aura.scale = Vector2(1.45, 1.45)
	var tween := create_tween()
	tween.tween_property(aura, "color:a", 0.0, 0.28)
	tween.parallel().tween_property(aura, "scale", Vector2.ONE, 0.28)


func _physics_process(delta: float) -> void:
	# 受伤无敌 + 闪烁
	if invuln > 0.0:
		invuln -= delta
		modulate.a = 0.4 if int(invuln * 20.0) % 2 == 0 else 1.0
	else:
		modulate.a = 1.0

	if can_move:
		var dir := Vector2(
			Input.get_axis("move_left", "move_right"),
			Input.get_axis("move_up", "move_down")
		).normalized()
		velocity = dir * SPEED
	else:
		velocity = Vector2.ZERO

	# 击退：叠在移动之上，随时间线性衰减
	if _knock_timer > 0.0:
		_knock_timer -= delta
		velocity += _knock * maxf(_knock_timer / KNOCK_TIME, 0.0)

	move_and_slide()

	global_position.x = clampf(global_position.x, 40.0, 600.0)
	global_position.y = clampf(global_position.y, 50.0, 320.0)


func take_damage(amount: int) -> void:
	if invuln > 0.0:
		return

	hp = maxi(hp - amount, 0)
	invuln = 0.8

	if hp <= 0:
		died.emit()


func teleport_to(pos: Vector2) -> void:
	global_position = pos
	velocity = Vector2.ZERO


func set_facing_left(is_left: bool) -> void:
	sprite.flip_h = is_left


## 被击退：从 from_pos 的反方向推开，保证落点在场地内、且离敌人足够远
func knock_away_from(from_pos: Vector2, distance: float = 160.0) -> void:
	var away := global_position - from_pos
	if away.length() < 1.0:
		away = Vector2.DOWN
	away = away.normalized()

	# 算落点：先朝远离敌人的方向推，再夹进场地边界
	var target := global_position + away * distance
	target.x = clampf(target.x, 60.0, 580.0)
	target.y = clampf(target.y, 60.0, 310.0)

	# 被墙角夹住时（推完反而离敌人更近），改成上下推开
	if target.distance_to(from_pos) < 110.0:
		var up_down := -1.0 if global_position.y > 185.0 else 1.0
		target = global_position + Vector2(0.0, up_down * 110.0)
		target.y = clampf(target.y, 60.0, 310.0)

	# 用速度冲量实现：速度线性衰减时，位移 ≈ v * t / 2
	var offset := target - global_position
	var speed := 2.0 * offset.length() / KNOCK_TIME
	_knock = offset.normalized() * speed
	_knock_timer = KNOCK_TIME

	# 视觉：白色光环闪一下，让人知道"我被推了"
	_flash_aura(Color(1.0, 1.0, 1.0, 0.85))


## 由高台调用：0 = 地面，1 = 台上
func set_elevation(level: int) -> void:
	if level == elevation:
		return

	elevation = level

	# 身体抬起来，阴影跟着贴在台面上（比地面高 14px）
	var body_y := -14.0 if level == 1 else 0.0
	var shadow_y := 6.0 if level == 1 else 20.0

	var tween := create_tween()
	tween.tween_property(sprite, "position:y", body_y, 0.12)
	tween.parallel().tween_property(shadow, "position:y", shadow_y, 0.12)


# ---------------- 用颜色表现动作（以后换成动画） ----------------

## 出手攻击：红色光环 + 向前压一下
func play_attack() -> void:
	_flash_aura(Color(1.0, 0.25, 0.25, 0.85))
	sprite.scale = Vector2(1.3, 0.8)

	var tween := create_tween()
	tween.tween_property(sprite, "scale", Vector2.ONE, 0.22)


## 按错：灰色光环，表现"挥空了"
func play_miss() -> void:
	_flash_aura(Color(0.6, 0.6, 0.7, 0.7))
