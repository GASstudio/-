class_name BattleEnemy
extends Node2D
## ============================================================
## 敌人：血量 + 分段弹幕
## ============================================================
## 这个文件干两件事：
##   1. 存血量、受伤害、破防表现
##   2. 播放"一段"弹幕剧本（MODULES 里的某一项）
##
## 它**不知道**当前是循环模式还是追猎模式 —— 那只由 battle.gd 决定。
## 它只负责：给我一段，我放完，然后发 module_finished 信号。
##
## ★ 想改弹幕？只改下面的 MODULES，逻辑代码一行都不用动。
## ============================================================

signal died              ## 血量归零
signal module_finished   ## 这一段的剧本放完了

# ---------------- 弹幕种类 ----------------
## 三种子弹只是"贴图 + 碰撞层"不同，脚本是同一个 bullet.gd
enum BulletKind {
	NORMAL,   ## 黄色短条：会被掩体挡住
	PIERCE,   ## 紫钻：无视掩体（碰撞层里没有 cover）
	HIGH,     ## 青色球：越过台子（elevation = 1）
}

const BULLET_SCENES := [
	preload("res://scenes/bullet.tscn"),          # NORMAL
	preload("res://scenes/bullet_pierce.tscn"),   # PIERCE
	preload("res://scenes/bullet_high.tscn"),     # HIGH
]

# ---------------- 可调参数 ----------------
const MAX_HP := 40
const BULLET_SPEED := 210.0       ## 子弹基础速度
const FAN_SPEED_RATIO := 0.9      ## 扇形弹比瞄准弹慢一点
const SCRIPT_TAIL := 1.2          ## 最后一下之后，还要留多久给玩家冲刺

const SWAP_SAFE_DIST := 200.0     ## 玩家离落点小于这个距离时，换边会把人击退
const SWAP_KNOCK_DIST := 160.0    ## 击退多远

# ============================================================
#  弹幕剧本
# ============================================================
#  一段 = 一个站位 + 一串"第几秒做什么"
#
#  可用的动作用法：
#    {"t": 秒, "do": "aimed"}                     单发瞄准弹（会预判你 0.3 秒后的位置）
#    {"t": 秒, "do": "aimed", "pierce": true}     穿甲弹
#    {"t": 秒, "do": "aimed", "high": true}       高弹
#    {"t": 秒, "do": "fan", "count": 5, "spread": 60.0}
#    {"t": 秒, "do": "fan", ..., "pierce_middle": true}
#    {"t": 秒, "do": "fan", ..., "high_middle": true}
#    {"t": 秒, "do": "swap"}                      跳到场地另一侧
#    {"t": 秒, "do": "burst", "charge": 0.8, "count": 9, "spread": 70.0}
#
#  ★ 时间 t 是"从这一段开始算的第几秒"，必须从小到大写。
# ============================================================

const MODULES := [
	# ---------------- 第 1 段：站在右侧，先松后紧 ----------------
	{
		"pos": Vector2(520, 180),
		"script": [
			{"t": 0.2, "do": "aimed"},
			{"t": 0.5, "do": "aimed"},
			{"t": 0.7, "do": "fan", "count": 5, "spread": 60.0},
			{"t": 1.4, "do": "aimed", "pierce": true},
			{"t": 1.8, "do": "fan", "count": 7, "spread": 50.0},
		],
	},
	# ---------------- 第 2 段：站在左侧，混特殊弹，最后蓄力爆发 ----------------
	{
		"pos": Vector2(120, 180),
		"script": [
			{"t": 0.2, "do": "aimed", "high": true},
			{"t": 0.8, "do": "fan", "count": 9, "spread": 70.0, "pierce_middle": true},
			{"t": 2.0, "do": "aimed"},
			{"t": 2.6, "do": "burst", "charge": 0.7, "count": 11, "spread": 80.0},
		],
	},
	# ---------------- 第 3 段：站在右侧，先松后紧 ----------------
	{
		"pos": Vector2(520, 180),
		"script": [
			{"t": 0.2, "do": "fan","count": 8, "spread": 80.0},
			{"t": 0.5, "do": "fan", "count": 3, "spread": 10.0},
			{"t": 0.7, "do": "fan", "count": 5, "spread": 60.0},
			{"t": 1.4, "do": "aimed", "pierce": true},
			{"t": 1.8, "do": "fan", "count": 7, "spread": 50.0},
		],
	},
]

# ============================================================
#  追猎模式：路线表（每个敌方回合用哪几个模块，按顺序）
# ============================================================
#  LOOP（循环模式）不用这张表 —— 它一个回合只放一个模块。
#  CHASE（追猎模式）每一回合会挑一条路线，依次走过里面的模块。
#
#  数字 = MODULES 的下标（0 就是第 1 段，1 就是第 2 段）
#  每打一次敌方回合，自动换下一条；到底了回到第一条。
#
#  ★ 想做"每回合不一样的组合"，就多写几条路线。
#  ★ 同一条路线里可以重复用同一段（比如 [0, 1, 0]）。
# ============================================================

const ROUTES := [
	[0, 1, 2],        # 组合 A：右 → 左
	[1, 0],        # 组合 B：左 → 右（起始方向就变了）
	[0, 1, 0],     # 组合 C：右 → 左 → 右（三段，要多抓一次）
]

# ============================================================
#  我方回合结束后的位置处理（和 MODULES / ROUTES 一起改）
# ============================================================
#  "boss_swap"    —— boss 转到自己的下一个站位，玩家原地不动（更紧张）
#  "player_reset" —— 玩家被送回远处起点，boss 留在自己的站位（更公平）
#
#  这个选项在检查器里也能改（选中 Enemy 节点 → After Player Turn）。
#  不管选哪个，都有一个兜底：如果 boss 的新位置离玩家太近（<180px），
#  会自动把玩家送到远处，避免"一开局就贴脸算冲到了"。
# ============================================================

@export var after_player_turn: String = "boss_swap"

# ---------------- 运行时状态 ----------------
var hp := MAX_HP
var max_hp := MAX_HP
var attacking := false        ## 是否正在放剧本
var reach_lock := 0.0         ## 换边后短暂禁止"冲到面前"判定（秒）
var bullet_container: Node2D = null   ## 子弹要挂到哪个节点下（由 battle.gd 传进来）

var _script: Array = []       ## 当前正在放的这一段
var _elapsed := 0.0           ## 这一段已经过了多少秒
var _next_step := 0           ## 下一个要执行第几行
var _script_end := 0.0        ## 这一段总共多长

var _charging := false        ## 是否正在蓄力
var _charge_timer := 0.0
var _pending_burst: Dictionary = {}

@onready var sprite: Sprite2D = $Sprite2D
@onready var aura: Polygon2D = $Aura


func _ready() -> void:
	_build_aura()


# ============================================================
#  给 battle.gd 用的查询接口（避免它直接翻 MODULES 里的字典）
# ============================================================

func module_count() -> int:
	return MODULES.size()


func module_pos(index: int) -> Vector2:
	return MODULES[index]["pos"]


func module_script(index: int) -> Array:
	return MODULES[index]["script"]


## 一共几条路线（追猎模式用）
func route_count() -> int:
	return ROUTES.size()


## 取第 index 条路线，返回一个"模块下标"的数组
func route(index: int) -> Array:
	return ROUTES[index]


## 这一段总共多长 = 最后一行的时间 +（如果是 burst，加上蓄力）+ 尾巴
func module_duration(index: int) -> float:
	return _calc_end(module_script(index))


# ============================================================
#  开始 / 停止某一段
# ============================================================

## 播放第 script_data 这一段，并把敌人摆到 at_pos
func start_module(script_data: Array, at_pos: Vector2) -> void:
	global_position = at_pos
	_script = script_data

	_elapsed = 0.0
	_next_step = 0
	_charging = false
	reach_lock = 0.0
	attacking = true

	sprite.modulate = Color.WHITE
	_set_aura(Color(1, 1, 1, 0))

	_script_end = _calc_end(_script)


func stop_attack() -> void:
	attacking = false
	_charging = false
	sprite.modulate = Color.WHITE
	_set_aura(Color(1, 1, 1, 0))


func _calc_end(script_data: Array) -> float:
	if script_data.is_empty():
		return SCRIPT_TAIL

	var last: Dictionary = script_data[script_data.size() - 1]
	var end_time := float(last["t"])
	if str(last.get("do", "")) == "burst":
		end_time += float(last.get("charge", 0.8))
	return end_time + SCRIPT_TAIL


# ============================================================
#  每帧推进剧本
# ============================================================

func _process(delta: float) -> void:
	reach_lock = maxf(reach_lock - delta, 0.0)

	if not attacking or bullet_container == null:
		return

	_elapsed += delta

	# 蓄力中：只等时间，到点就爆发
	if _charging:
		_tick_charge(delta)
		return

	# 时间到了就执行下一行（一帧里可能连做几个动作）
	while _next_step < _script.size() and _elapsed >= float(_script[_next_step]["t"]):
		_play_step(_script[_next_step])
		_next_step += 1
		if _charging:
			return          # 蓄力会接管，后面的行留到下一帧

	# 整段放完
	if _next_step >= _script.size() and _elapsed >= _script_end:
		attacking = false
		module_finished.emit()


func _tick_charge(delta: float) -> void:
	_charge_timer -= delta
	aura.scale = Vector2.ONE * (1.0 + 0.12 * sin(_elapsed * 22.0))   # 呼吸式红光

	if _charge_timer > 0.0:
		return

	_charging = false
	_set_aura(Color(1, 1, 1, 0))
	_flash_aura(Color(1.0, 0.3, 0.2, 0.9), 1.8, 0.4)

	_fire_fan(
		int(_pending_burst.get("count", 9)),
		float(_pending_burst.get("spread", 70.0)),
		false,
		false
	)


## 执行剧本里的一行
func _play_step(step: Dictionary) -> void:
	match str(step.get("do", "")):
		"aimed":
			_fire_aimed(
				bool(step.get("pierce", false)),
				bool(step.get("high", false))
			)
		"fan":
			_fire_fan(
				int(step.get("count", 5)),
				float(step.get("spread", 60.0)),
				bool(step.get("pierce_middle", false)),
				bool(step.get("high_middle", false))
			)
		"swap":
			_do_swap()
		"burst":
			_charging = true
			_charge_timer = float(step.get("charge", 0.8))
			_pending_burst = step
			_set_aura(Color(1.0, 0.2, 0.2, 0.75))


# ============================================================
#  四种动作的具体实现
# ============================================================

func _player() -> Node2D:
	return get_tree().get_first_node_in_group("player") as Node2D


## 单发瞄准弹：瞄准玩家 0.3 秒后的位置（会"读心"的感觉就来自这里）
func _fire_aimed(pierce: bool = false, high: bool = false) -> void:
	var target := _player()
	if target == null:
		return

	var lead := Vector2.ZERO
	var v: Variant = target.get("velocity")
	if v is Vector2:
		lead = v * 0.3

	var dir := ((target.global_position + lead) - global_position).normalized()
	var kind := BulletKind.NORMAL
	if high:
		kind = BulletKind.HIGH
	elif pierce:
		kind = BulletKind.PIERCE

	_spawn(dir, BULLET_SPEED, kind)


## 扇形：以"朝向玩家"为中心张开
func _fire_fan(count: int, spread_deg: float, pierce_middle: bool = false, high_middle: bool = false) -> void:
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

		var is_middle := (i == mid)
		var kind := BulletKind.NORMAL
		if is_middle and high_middle:
			kind = BulletKind.HIGH
		elif is_middle and pierce_middle:
			kind = BulletKind.PIERCE

		_spawn(Vector2.RIGHT.rotated(base_angle + offset), BULLET_SPEED * FAN_SPEED_RATIO, kind)


## 换边：跳到场地另一侧。如果玩家就在落点附近，把他击退，而不是白送一次"冲到了"。
func _do_swap() -> void:
	var new_x := 80.0 if global_position.x > 320.0 else 560.0
	global_position = Vector2(new_x, 180.0)
	reach_lock = 0.6

	sprite.modulate = Color(1.8, 1.8, 1.8)
	var tween := create_tween()
	tween.tween_property(sprite, "modulate", Color.WHITE, 0.35)

	var target := _player()
	if target == null:
		return

	if absf(target.global_position.x - new_x) >= SWAP_SAFE_DIST:
		return

	var t: Variant = target
	if t.has_method("knock_away_from"):
		t.call("knock_away_from", global_position, SWAP_KNOCK_DIST)


func _spawn(dir: Vector2, speed: float, kind: BulletKind = BulletKind.NORMAL) -> void:
	var bullet: Node2D = BULLET_SCENES[kind].instantiate()
	bullet_container.add_child(bullet)
	bullet.global_position = global_position
	bullet.set("direction", dir)
	bullet.set("speed", speed)
	bullet.set("elevation", 1 if kind == BulletKind.HIGH else 0)


# ============================================================
#  受伤
# ============================================================

func take_damage(amount: int) -> void:
	hp = maxi(hp - amount, 0)
	if hp <= 0:
		attacking = false
		died.emit()


# ============================================================
#  动作表现：用颜色区分敌人的三种状态
# ============================================================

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


# ---------------- 光环的实现（内部） ----------------

func _build_aura() -> void:
	var points := PackedVector2Array()
	for i in 20:
		var angle := TAU * float(i) / 20.0
		points.append(Vector2(cos(angle), sin(angle)) * 26.0)
	aura.polygon = points
	aura.color = Color(1, 1, 1, 0)


func _flash_aura(color: Color, grow: float = 1.4, fade: float = 0.3) -> void:
	aura.color = color
	aura.scale = Vector2(grow, grow)

	var tween := create_tween()
	tween.tween_property(aura, "color:a", 0.0, fade)
	tween.parallel().tween_property(aura, "scale", Vector2.ONE, fade)


func _set_aura(color: Color) -> void:
	aura.color = color
	aura.scale = Vector2.ONE
