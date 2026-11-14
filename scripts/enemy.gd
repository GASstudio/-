class_name BattleEnemy
extends Node2D
## 敌人：血量 + 可手写编排的弹幕剧本
##
## ============================================================
##  想改弹幕？只改下面的 SCRIPT 就行，不用碰任何逻辑代码。
## ============================================================
##  每一项的格式：
##      {"t": 第几秒, "do": 动作名, ...该动作的参数}
##
##  可用动作：
##      "aimed"  单发瞄准弹（会预判你 0.3 秒后的位置）
##               pierce = true  紫钻穿甲弹（无视掩体）
##               high   = true  青色高弹（越过台子）
##      "fan"    扇形弹幕
##               count = 发数       spread = 总张角(度)
##               pierce_middle = true  正中间是穿甲弹
##               high_middle   = true  正中间是高弹
##      "swap"   敌人换到场地另一侧（y 固定 180，保证可重复）
##      "burst"  蓄力后爆发
##               charge = 蓄力秒数   count / spread 同上
##
##  剧本按 t 从小到大写，跑完最后一项再等 SCRIPT_TAIL 秒，
##  就算"这一套行为结束" → 发 set_finished 信号，由 battle.gd 决定是
##  "玩家冲到了" 还是 "把玩家弹回起点、整套重来"。
## ============================================================

signal died
signal set_finished

const BulletScene := preload("res://scenes/bullet.tscn")
const BulletPierceScene := preload("res://scenes/bullet_pierce.tscn")
const BulletHighScene := preload("res://scenes/bullet_high.tscn")

const MAX_HP := 40
const BULLET_SPEED := 210.0

# ======================= 弹幕剧本 =======================
const SCRIPT := [
	{"t": 0.2, "do": "aimed"},
	{"t": 0.9, "do": "aimed"},
	{"t": 1.6, "do": "fan", "count": 5, "spread": 60.0},
	{"t": 2.4, "do": "aimed", "pierce": true},
	{"t": 3.2, "do": "swap"},
	{"t": 3.8, "do": "aimed"},
	{"t": 4.6, "do": "fan", "count": 7, "spread": 50.0, "high_middle": true},
	{"t": 5.8, "do": "burst", "charge": 0.8, "count": 9, "spread": 70.0},
]
const SCRIPT_TAIL := 1.2      # 最后一项之后还要等多久才算结束
# =======================================================

var hp := MAX_HP
var max_hp := MAX_HP
var attacking := false
var bullet_container: Node2D = null
var reach_lock := 0.0

var _t := 0.0
var _step := 0
var _script_end := 0.0
var _charging := false
var _charge_timer := 0.0
var _pending: Dictionary = {}

@onready var sprite: Sprite2D = $Sprite2D
@onready var aura: Polygon2D = $Aura


func _ready() -> void:
	_build_aura()


func _build_aura() -> void:
	var pts := PackedVector2Array()
	for i in 20:
		var a := TAU * float(i) / 20.0
		pts.append(Vector2(cos(a), sin(a)) * 26.0)
	aura.polygon = pts
	aura.color = Color(1, 1, 1, 0)


# ---------------- 回合开始 / 结束 ----------------

func start_attack() -> void:
	attacking = true
	_t = 0.0
	_step = 0
	_charging = false
	reach_lock = 0.0
	sprite.modulate = Color.WHITE
	_set_aura(Color(1, 1, 1, 0))

	# 这一套总共多长 = 最后一项的时间 + 它自己的持续时间（如果是蓄力）+ 尾巴
	var last: Dictionary = SCRIPT[SCRIPT.size() - 1]
	var extra := 0.0
	if str(last.get("do", "")) == "burst":
		extra = float(last.get("charge", 0.8))
	_script_end = float(last["t"]) + extra + SCRIPT_TAIL


func stop_attack() -> void:
	attacking = false
	_charging = false
	sprite.modulate = Color.WHITE
	_set_aura(Color(1, 1, 1, 0))


# ---------------- 每帧推进剧本 ----------------

func _process(delta: float) -> void:
	reach_lock = maxf(reach_lock - delta, 0.0)

	if not attacking or bullet_container == null:
		return

	_t += delta

	# 蓄力中：只等时间，到点爆发
	if _charging:
		_charge_timer -= delta
		aura.scale = Vector2.ONE * (1.0 + 0.12 * sin(_t * 22.0))
		if _charge_timer <= 0.0:
			_charging = false
			_set_aura(Color(1, 1, 1, 0))
			_flash_aura(Color(1.0, 0.3, 0.2, 0.9), 1.8, 0.4)
			_shoot_fan(
				int(_pending.get("count", 9)),
				float(_pending.get("spread", 70.0)),
				false,
				false
			)
		return

	# 到点就执行剧本里的步骤
	while _step < SCRIPT.size() and _t >= float(SCRIPT[_step]["t"]):
		_run_step(SCRIPT[_step])
		_step += 1
		if _charging:
			break          # 蓄力会接管这一帧，后面的步骤下帧继续

	# 剧本跑完 + 尾巴时间 → 这套行为结束
	if _step >= SCRIPT.size() and _t >= _script_end:
		attacking = false
		set_finished.emit()


func _run_step(step: Dictionary) -> void:
	match str(step.get("do", "")):
		"aimed":
			_shoot_aimed(bool(step.get("pierce", false)), bool(step.get("high", false)))
		"fan":
			_shoot_fan(
				int(step.get("count", 5)),
				float(step.get("spread", 60.0)),
				bool(step.get("pierce_middle", false)),
				bool(step.get("high_middle", false))
			)
		"swap":
			_swap_side()
		"burst":
			_charging = true
			_charge_timer = float(step.get("charge", 0.8))
			_pending = step
			_set_aura(Color(1.0, 0.2, 0.2, 0.75))


# ---------------- 具体动作 ----------------

func _player() -> Node2D:
	return get_tree().get_first_node_in_group("player") as Node2D


## 单发瞄准弹（带预判）
func _shoot_aimed(pierce: bool = false, high: bool = false) -> void:
	var target := _player()
	if target == null:
		return

	var lead := Vector2.ZERO
	var v: Variant = target.get("velocity")
	if v is Vector2:
		lead = v * 0.3

	var dir := ((target.global_position + lead) - global_position).normalized()
	_spawn(dir, BULLET_SPEED, pierce, high)


## 扇形弹幕
func _shoot_fan(count: int, spread_deg: float, pierce_middle: bool = false, high_middle: bool = false) -> void:
	var target := _player()
	var base_angle := 0.0
	if target != null:
		base_angle = (target.global_position - global_position).angle()

	var half := deg_to_rad(spread_deg) * 0.5
	var mid := int(count / 2)

	for i in count:
		var offset := 0.0
		if count > 1:
			offset = -half + 2.0 * half * float(i) / float(count - 1)

		var is_mid := (i == mid)
		_spawn(
			Vector2.RIGHT.rotated(base_angle + offset),
			BULLET_SPEED * 0.9,
			is_mid and pierce_middle,
			is_mid and high_middle
		)


## 换到场地另一侧（y 固定，保证每次重播都一样）
func _swap_side() -> void:
	var new_x := 80.0 if global_position.x > 320.0 else 560.0
	global_position = Vector2(new_x, 180.0)
	reach_lock = 0.6

	sprite.modulate = Color(1.8, 1.8, 1.8)
	var tween := create_tween()
	tween.tween_property(sprite, "modulate", Color.WHITE, 0.35)

	# 如果玩家就站在落点附近 → 把他击退，而不是"白发一次送到脸上"
	var target := _player()
	if target != null and absf(target.global_position.x - new_x) < 200.0:
		var t: Variant = target
		if t.has_method("knock_away_from"):
			t.call("knock_away_from", global_position, 160.0)


func _spawn(dir: Vector2, speed: float, piercing: bool = false, high: bool = false) -> void:
	var scene := BulletScene
	if high:
		scene = BulletHighScene
	elif piercing:
		scene = BulletPierceScene

	var b: Node2D = scene.instantiate()
	bullet_container.add_child(b)
	b.global_position = global_position
	b.set("direction", dir)
	b.set("speed", speed)
	b.set("elevation", 1 if high else 0)


# ---------------- 表现 ----------------

func _flash_aura(c: Color, grow: float = 1.4, fade: float = 0.3) -> void:
	aura.color = c
	aura.scale = Vector2(grow, grow)
	var tween := create_tween()
	tween.tween_property(aura, "color:a", 0.0, fade)
	tween.parallel().tween_property(aura, "scale", Vector2.ONE, fade)


func _set_aura(c: Color) -> void:
	aura.color = c
	aura.scale = Vector2.ONE


## 防御：蓝色光环
func play_guard() -> void:
	_flash_aura(Color(0.4, 0.7, 1.0, 0.8), 1.25, 0.25)


## 破防：黄色光环 + 放大 + 抖动
func play_break() -> void:
	_flash_aura(Color(1.0, 0.92, 0.25, 0.95), 1.9, 0.5)

	sprite.scale = Vector2(1.35, 1.35)
	var tween := create_tween()
	tween.tween_property(sprite, "scale", Vector2.ONE, 0.4)

	_shake()


func _shake() -> void:
	var base := position
	var tween := create_tween()
	for i in 3:
		var offset := Vector2(randf_range(-6.0, 6.0), randf_range(-4.0, 4.0))
		tween.tween_property(self, "position", base + offset, 0.05)
	tween.tween_property(self, "position", base, 0.06)


func take_damage(amount: int) -> void:
	hp = maxi(hp - amount, 0)
	if hp <= 0:
		attacking = false
		died.emit()
