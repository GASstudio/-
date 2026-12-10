class_name BattleEnemy
extends Node2D
## ============================================================
## 敌人：血量 + 分段弹幕
## ============================================================
## 这个文件干两件事：
##   1. 存血量、受伤害、破防表现
##   2. 播放"一段"弹幕剧本
##
## 它**不知道**当前是循环模式还是追猎模式 —— 那只由 battle.gd 决定。
## 它只负责：给我一段，我放完，然后发 module_finished 信号。
##
## ★ 想改某个敌人的弹幕？只改下面 ENEMY_DATA 里对应 id 的那一项。
##   逻辑代码一行都不用动。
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
const BULLET_SPEED := 210.0       ## 子弹基础速度
const FAN_SPEED_RATIO := 0.9      ## 扇形弹比瞄准弹慢一点
const SCRIPT_TAIL := 1.2          ## 最后一下之后，还要留多久给玩家冲刺

const TELEPORT_COLOR := Color(0.62, 0.55, 1.0)   ## 瞬移粒子的颜色
const SWAP_SAFE_DIST := 200.0     ## 玩家离落点小于这个距离时，换边会把人击退
const SWAP_KNOCK_DIST := 160.0    ## 击退多远

# ============================================================
#  敌人数据表（按 id 取，每个敌人一套自己的弹幕）
# ============================================================
#  每一项的字段：
#    "hp"                这场战斗多少血
#    "mode"              "loop" 循环 / "chase" 追猎
#    "after_player_turn" "boss_swap"（玩家不动）或 "player_reset"（玩家退回远处）
#    "field"             这只敌人默认在哪张战斗场地打（开发者面板/调试场会读）
#    "modules"           段落表：{ "pos": 站位, "script": [ 动作... ] }
#    "routes"            追猎模式的路线表（数字 = modules 的下标）
#
#  动作写法（t 是"这一段开始后的第几秒"，必须从小到大）：
#    {"t": 秒, "do": "aimed"}                     单发瞄准弹（预判你 0.3 秒后的位置）
#    {"t": 秒, "do": "aimed", "pierce": true}     穿甲弹
#    {"t": 秒, "do": "aimed", "high": true}       高弹
#    {"t": 秒, "do": "fan", "count": 5, "spread": 60.0}
#    {"t": 秒, "do": "fan", ..., "pierce_middle": true}
#    {"t": 秒, "do": "fan", ..., "high_middle": true}
#    {"t": 秒, "do": "swap"}                      跳到场地另一侧（会击退贴脸的玩家）
#    {"t": 秒, "do": "burst", "charge": 0.8, "count": 9, "spread": 70.0}
# ============================================================

const DEFAULT_ENEMY := "slime_a"

## 没写 "field" 时，默认在哪张场地打
const DEFAULT_FIELD := "res://scenes/battle.tscn"

## 调试工具里按什么顺序列这几只（开发者面板、战斗调试场共用同一份）
## 想加新敌人：ENEMY_DATA 里加一项，再把它加到这个表里就行
const ENEMY_ORDER := ["slime_a", "slime_b", "slime_c", "boss"]

const ENEMY_DATA := {
	# ---------------- 杂兵 A：慢，弹少，教学用 ----------------
	"slime_a": {
		"hp": 40,
		"mode": "loop",
		"after_player_turn": "boss_swap",
		"field": "res://scenes/battle.tscn",
		"modules": [
			{
				"pos": Vector2(520, 180),
				"script": [
					{"t": 0.4, "do": "aimed"},
					{"t": 1.6, "do": "fan", "count": 5, "spread": 60.0},
					{"t": 3.0, "do": "aimed"},
				],
			},
		],
		"routes": [[0]],
	},

	# ---------------- 杂兵 B：两段，开始混特殊弹 ----------------
	"slime_b": {
		"hp": 56,
		"mode": "loop",
		"after_player_turn": "player_reset",
		"field": "res://scenes/battle.tscn",
		"modules": [
			{
				"pos": Vector2(520, 180),
				"script": [
					{"t": 0.3, "do": "aimed"},
					{"t": 1.2, "do": "fan", "count": 5, "spread": 70.0},
					{"t": 2.4, "do": "aimed", "pierce": true},
				],
			},
			{
				"pos": Vector2(120, 240),
				"script": [
					{"t": 0.3, "do": "aimed", "high": true},
					{"t": 1.4, "do": "fan", "count": 7, "spread": 60.0, "pierce_middle": true},
					{"t": 2.8, "do": "burst", "charge": 0.6, "count": 7, "spread": 70.0},
				],
			},
		],
		"routes": [[0, 1]],
	},

	# ---------------- 杂兵 C：三段，追猎模式，小 Boss 级 ----------------
	"slime_c": {
		"hp": 72,
		"mode": "chase",
		"after_player_turn": "player_reset",
		"field": "res://scenes/battle_cover.tscn",
		"modules": [
			{
				"pos": Vector2(520, 180),
				"script": [
					{"t": 0.2, "do": "aimed"},
					{"t": 0.9, "do": "fan", "count": 7, "spread": 70.0},
					{"t": 2.0, "do": "aimed", "pierce": true},
				],
			},
			{
				"pos": Vector2(120, 180),
				"script": [
					{"t": 0.2, "do": "aimed", "high": true},
					{"t": 0.9, "do": "fan", "count": 9, "spread": 80.0, "high_middle": true},
					{"t": 2.2, "do": "aimed"},
				],
			},
			{
				"pos": Vector2(320, 90),
				"script": [
					{"t": 0.3, "do": "fan", "count": 9, "spread": 90.0},
					{"t": 1.6, "do": "burst", "charge": 0.7, "count": 11, "spread": 90.0},
				],
			},
		],
		"routes": [[0, 1], [1, 2, 0]],
	},

	# ---------------- Boss：三段、追猎模式、路线最长 ----------------
	"boss": {
		"hp": 140,
		"mode": "chase",
		"after_player_turn": "player_reset",
		"field": "res://scenes/battle_boss.tscn",
		# 出场条件：这几个敌人 id 都打赢了，我才会出现在地图上
		"requires": ["slime_a", "slime_b", "slime_c"],
		"modules": [
			# 第 1 段：右侧，稳住节奏
			{
				"pos": Vector2(600, 180),
				"script": [
					{"t": 0.2, "do": "aimed", "pierce": true},
					{"t": 0.9, "do": "fan", "pierce_all": true, "count": 7, "spread": 70.0},
					{"t": 1.8, "do": "aimed", "pierce": true},
					{"t": 2.7, "do": "fan", "count": 9, "spread": 60.0},
					{"t": 3.4, "do": "fan", "count": 9, "spread": 60.0},
				],
			},
			# 第 2 段：左下，混高弹，末尾蓄力
			{
				"pos": Vector2(120, 240),
				"script": [
					{"t": 0.2, "do": "aimed", "high": true},
					{"t": 1.0, "do": "fan", "count": 9, "spread": 80.0, "high_middle": true},
					{"t": 2.2, "do": "aimed"},
					{"t": 2.9, "do": "burst", "charge": 0.6, "count": 9, "spread": 70.0},
				],
			},
			# 第 3 段：上方，压轴，最密
			{
				"pos": Vector2(320, 90),
				"script": [
					{"t": 0.3, "do": "fan", "count": 9, "spread": 100.0},
					{"t": 1.2, "do": "aimed", "pierce": true},
					{"t": 2.0, "do": "fan", "count": 11, "spread": 70.0, "pierce_middle": true},
					{"t": 3.0, "do": "burst", "charge": 0.8, "count": 13, "spread": 90.0},
				],
			},
		],
		"routes": [[0, 1, 2], [2, 1, 0], [0, 2]],
	},
}

# ---------------- 运行时状态 ----------------
var hp := 40
var max_hp := 40
var mode_name := "loop"           ## 这个敌人建议用哪种模式（battle.gd 会读它）
var after_player_turn := "boss_swap"   ## 我方回合结束后谁动

var attacking := false
var reach_lock := 0.0
var bullet_container: Node2D = null
var _swapping := false            ## 正在播粒子瞬移，防止重入
var _fx_token := 0                ## 瞬移表现序号（后一次覆盖前一次）

var _modules: Array = []          ## 当前敌人的段落表
var _routes: Array = []           ## 当前敌人的路线表
var _scene_pos := Vector2.ZERO    ## 场景里 Enemy 节点的位置（段落没写 pos 时用它）
var _script: Array = []           ## 正在放的那一段
var _elapsed := 0.0
var _next_step := 0
var _script_end := 0.0

var _charging := false
var _charge_timer := 0.0
var _pending_burst: Dictionary = {}

@onready var sprite: Sprite2D = $Sprite2D
@onready var aura: Polygon2D = $Aura


func _ready() -> void:
	_build_aura()
	# 打个组，开发者面板/调试工具靠它找"场上那只敌人"
	add_to_group("battle_enemy")
	# 先记住场景里摆的位置，段落里没写 "pos" 时就用它
	_scene_pos = global_position
	load_enemy(DEFAULT_ENEMY)


# ============================================================
#  读取某个敌人的数据
# ============================================================

## 按 id 载入敌人配置。找不到就用默认那只，不会崩。
func load_enemy(enemy_id: String) -> void:
	var data: Dictionary = ENEMY_DATA.get(enemy_id, ENEMY_DATA[DEFAULT_ENEMY])

	_modules = data.get("modules", [])
	_routes = data.get("routes", [[0]])

	max_hp = int(data.get("hp", 40))
	hp = max_hp

	mode_name = str(data.get("mode", "loop"))
	after_player_turn = str(data.get("after_player_turn", "boss_swap"))


# ============================================================
#  给 battle.gd 用的查询接口
# ============================================================

func module_count() -> int:
	return _modules.size()


## 这一段的站位。
## 段落里写了 "pos" 就用它；没写就用战斗场景里 Enemy 节点摆的位置。
##   → 想快速试位置：把 "pos" 那行删掉，直接在场景里拖 Enemy 节点。
func module_pos(index: int) -> Vector2:
	return _modules[index].get("pos", _scene_pos)


func module_script(index: int) -> Array:
	return _modules[index]["script"]


func route_count() -> int:
	return maxi(_routes.size(), 1)


func route(index: int) -> Array:
	if _routes.is_empty():
		return [0]
	return _routes[index]


func module_duration(index: int) -> float:
	return _calc_end(module_script(index))


# ============================================================
#  开始 / 停止某一段
# ============================================================

## 播放第 script_data 这一段，并把敌人摆到 at_pos
func start_module(script_data: Array, at_pos: Vector2) -> void:
	teleport_fx(at_pos)          # 换位置时带粒子，不会"凭空跳过去"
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

	if _charging:
		_tick_charge(delta)
		return

	# 时间到了就执行下一行（一帧里可能连做几个动作）
	while _next_step < _script.size() and _elapsed >= float(_script[_next_step]["t"]):
		_play_step(_script[_next_step])
		_next_step += 1
		if _charging:
			return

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
		bool(_pending_burst.get("pierce_middle", false)),
		bool(_pending_burst.get("high_middle", false)),
		bool(_pending_burst.get("pierce_all", false)),
		bool(_pending_burst.get("high_all", false))
	)


func _play_step(step: Dictionary) -> void:
	match str(step.get("do", "")):
		"aimed":
			_fire_aimed(bool(step.get("pierce", false)), bool(step.get("high", false)))
		"fan":
			_fire_fan(
				int(step.get("count", 5)),
				float(step.get("spread", 60.0)),
				bool(step.get("pierce_middle", false)),
				bool(step.get("high_middle", false)),
				bool(step.get("pierce_all", false)),
				bool(step.get("high_all", false))
			)
		"swap":
			_do_swap(step)
		"knock":
			_knock_player(step)
		"burst":
			_charging = true
			_charge_timer = float(step.get("charge", 0.8))
			_pending_burst = step
			_set_aura(Color(1.0, 0.2, 0.2, 0.75))


# ============================================================
#  四种动作
# ============================================================

func _player() -> Node2D:
	return get_tree().get_first_node_in_group("player") as Node2D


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


func _fire_fan(count: int, spread_deg: float, pierce_middle: bool = false, high_middle: bool = false,
		pierce_all: bool = false, high_all: bool = false) -> void:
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

		# 整片都是特殊弹 > 只有正中间是特殊弹
		if high_all:
			kind = BulletKind.HIGH
		elif pierce_all:
			kind = BulletKind.PIERCE
		elif is_middle and high_middle:
			kind = BulletKind.HIGH
		elif is_middle and pierce_middle:
			kind = BulletKind.PIERCE

		_spawn(Vector2.RIGHT.rotated(base_angle + offset), BULLET_SPEED * FAN_SPEED_RATIO, kind)


func _do_swap(step: Dictionary = {}) -> void:
	if _swapping:
		return
	_swapping = true

	var from := global_position
	var new_x := 80.0 if from.x > 320.0 else 560.0
	reach_lock = 0.9

	teleport_fx(Vector2(new_x, 180.0))
	_swapping = false

	# 落点离玩家太近 → 把玩家击退
	var target := _player()
	if target == null:
		return
	if absf(target.global_position.x - new_x) >= SWAP_SAFE_DIST:
		return

	_knock_player(step)


## 把玩家击退。落点优先用剧本里写死的 `knock_to`，没写才按"推开"算。
func _knock_player(step: Dictionary) -> void:
	var target := _player()
	if target == null:
		return

	var t: Variant = target

	var to: Variant = step.get("knock_to", step.get("to", null))
	if to is Array and to.size() >= 2:
		if t.has_method("knock_to"):
			t.call("knock_to", Vector2(float(to[0]), float(to[1])))
		return

	if t.has_method("knock_away_from"):
		t.call("knock_away_from", global_position, SWAP_KNOCK_DIST)


## 敌人"闪现"到目标点：原地炸一下 → 粒子流飞过去 → 新位置出现。
## **逻辑位置立刻到位**（子弹从新位置发射），只有画面做延迟。
func teleport_fx(to: Vector2) -> void:
	var from := global_position
	global_position = to

	if from.distance_to(to) < 6.0:
		return

	_fx_token += 1
	var my_token := _fx_token

	sprite.visible = false
	Fx.burst(from, TELEPORT_COLOR, 12, 100.0, 2.0, 0.4)
	Fx.trail(from, to, TELEPORT_COLOR, 0.3, 14)

	await get_tree().create_timer(0.32).timeout

	if my_token != _fx_token or not is_instance_valid(self):
		return                     # 期间又瞬移了一次，交给新的那次收尾

	sprite.visible = true
	sprite.modulate = Color(1.8, 1.8, 1.8)
	var tween := create_tween()
	tween.tween_property(sprite, "modulate", Color.WHITE, 0.35)
	Fx.burst(to, TELEPORT_COLOR, 14, 110.0, 2.2, 0.45)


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
#  表现
# ============================================================

func play_guard() -> void:
	_flash_aura(Color(0.4, 0.7, 1.0, 0.8), 1.25, 0.25)


## 每次 QTE 按对：敌人身上炸一小片粒子（姿势不变，还是防御）
func play_guard_hit() -> void:
	play_guard()
	Fx.burst(global_position, Color(0.55, 0.8, 1.0), 8, 70.0, 1.8, 0.35)


## 破防：四拍全对才播。
## 如果你的敌人图有第 2 帧，就切到第 2 帧（防御 → 破防姿势）；
## 只有 1 帧的话，就只做光环 + 放大 + 抖动。
func play_broken() -> void:
	if sprite.hframes >= 2:
		sprite.frame = 1

	_flash_aura(Color(1.0, 0.92, 0.25, 0.95), 1.9, 0.5)
	Fx.burst(global_position, Color(1.0, 0.9, 0.35), 18, 130.0, 2.4, 0.5)

	sprite.scale = Vector2(1.35, 1.35)
	var tween := create_tween()
	tween.tween_property(sprite, "scale", Vector2.ONE, 0.4)

	_shake()


## 普通受击（没破防）：只有光环 + 抖动，不换姿势
func play_hit() -> void:
	_flash_aura(Color(1.0, 0.85, 0.4, 0.9), 1.5, 0.35)
	Fx.burst(global_position, Color(1.0, 0.85, 0.4), 10, 90.0, 2.0, 0.4)

	sprite.scale = Vector2(1.2, 1.2)
	var tween := create_tween()
	tween.tween_property(sprite, "scale", Vector2.ONE, 0.3)

	_shake()


## 回到防御姿势（新回合开始）
func reset_pose() -> void:
	sprite.frame = 0
	sprite.scale = Vector2.ONE


## 旧名字，保留兼容
func play_break() -> void:
	play_broken()


func _shake() -> void:
	var base := position
	var tween := create_tween()
	for i in 3:
		var offset := Vector2(randf_range(-6.0, 6.0), randf_range(-4.0, 4.0))
		tween.tween_property(self, "position", base + offset, 0.05)
	tween.tween_property(self, "position", base, 0.06)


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
