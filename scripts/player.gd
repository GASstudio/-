class_name BattlePlayer
extends CharacterBody2D
## ============================================================
## 玩家：移动 / 冲刺 / 受伤 / 被击退 / 站上高台
## ============================================================
## 这个文件只管"玩家自己"的事，不关心回合流程（那是 battle.gd 的事）。
##
## 想改手感，看这几个常量：
##   SPEED       普通移动速度
##   DASH_*      冲刺（速度 / 时长 / 冷却）
##   KNOCK_TIME  被击退的持续时长
##   INVULN_TIME 受伤后的无敌时间
##
## ★ 血量不在这里改！去 game.gd 改 Game.MAX_HP（全游戏唯一一处）。
## ============================================================

signal died                      ## 血量归零时发出

# ---------------- 可调参数 ----------------
const SPEED := 150.0             ## 普通移动速度（像素/秒）

const DASH_SPEED := 430.0        ## 冲刺速度
const DASH_TIME := 0.16          ## 冲刺持续多久
const DASH_COOLDOWN := 0.35      ## 两次冲刺之间的冷却（防止一次花光道具）

const INVULN_TIME := 0.8         ## 受伤后的无敌时间
const KNOCK_TIME := 0.3          ## 被击退持续的时长
const KNOCK_MIN_DIST := 110.0    ## 击退后至少要离敌人这么远（防止被推进墙角反而贴脸）

const STEP_UP := 14.0            ## 站上台子时，身体要往上抬多少
const ARENA_MIN := Vector2(40.0, 50.0)    ## 场地左上边界
const ARENA_MAX := Vector2(600.0, 320.0)  ## 场地右下边界

# ---------------- 运行时状态 ----------------
# 血量会在战斗开始时由 battle.gd 从 Game 里读过来（见 battle.gd 的 _ready）
var hp := 1
var max_hp := 1
var can_move := false            ## 只有敌方回合允许移动
var invuln := 0.0                ## 剩余无敌时间
var elevation := 0               ## 0 = 地面，1 = 台上

var dash_count := 3              ## 道具数量（= 可冲刺次数）

var _dash_timer := 0.0           ## 冲刺剩余时间
var _dash_cooldown := 0.0        ## 冲刺冷却剩余
var _dash_dir := Vector2.RIGHT   ## 冲刺方向
var _facing_left := false        ## 当前是否面向左（没输入方向时冲刺用它）

var _knock_velocity := Vector2.ZERO   ## 击退速度（会随时间衰减）
var _knock_timer := 0.0

# ---------------- 节点 ----------------
@onready var sprite: Sprite2D = $Sprite2D
@onready var shadow: Sprite2D = $Shadow
@onready var aura: Polygon2D = $Aura


# ============================================================
#  生命周期
# ============================================================

func _ready() -> void:
	add_to_group("player")       # 让敌人能通过 group 找到玩家
	_build_aura()


# ============================================================
#  每帧
# ============================================================

func _physics_process(delta: float) -> void:
	_tick_invuln(delta)
	_dash_cooldown = maxf(_dash_cooldown - delta, 0.0)

	if _dash_timer > 0.0:
		# 冲刺中：速度完全由冲刺接管，无视输入
		_dash_timer -= delta
		velocity = _dash_dir * DASH_SPEED
	else:
		if can_move:
			_tick_move(delta)
		else:
			velocity = Vector2.ZERO

		_apply_knockback(delta)

	move_and_slide()
	_clamp_to_arena()


## 无敌期间闪烁（让人看得出"我现在打不到"）
func _tick_invuln(delta: float) -> void:
	if invuln <= 0.0:
		modulate.a = 1.0
		return

	invuln -= delta
	modulate.a = 0.4 if int(invuln * 20.0) % 2 == 0 else 1.0


## 读键盘移动 + 检测冲刺键
func _tick_move(delta: float) -> void:
	var dir := Vector2(
		Input.get_axis("move_left", "move_right"),
		Input.get_axis("move_up", "move_down")
	).normalized()

	velocity = dir * SPEED

	if Input.is_action_just_pressed("dash"):
		try_dash(dir)


## 把击退速度叠加到当前速度上（线性衰减，所以位移 ≈ v × t / 2）
func _apply_knockback(delta: float) -> void:
	if _knock_timer <= 0.0:
		return

	_knock_timer -= delta
	velocity += _knock_velocity * maxf(_knock_timer / KNOCK_TIME, 0.0)


func _clamp_to_arena() -> void:
	global_position.x = clampf(global_position.x, ARENA_MIN.x, ARENA_MAX.x)
	global_position.y = clampf(global_position.y, ARENA_MIN.y, ARENA_MAX.y)


# ============================================================
#  冲刺（消耗道具）
# ============================================================

## 试着冲刺一次：道具不够 / 冷却中 / 不能移动时都不生效。
## 返回 true 表示这次真的冲出去了。
func try_dash(dir: Vector2) -> bool:
	if dash_count <= 0 or _dash_cooldown > 0.0 or not can_move:
		return false

	_start_dash(dir)
	return true


func _start_dash(dir: Vector2) -> void:
	# 没按方向就用"面向"的方向冲
	if dir.length() < 0.01:
		dir = Vector2.LEFT if _facing_left else Vector2.RIGHT

	dash_count -= 1
	_dash_timer = DASH_TIME
	_dash_cooldown = DASH_COOLDOWN
	_dash_dir = dir.normalized()

	# 冲刺全程无敌 —— 这是它能"穿过弹幕"的关键
	invuln = maxf(invuln, DASH_TIME + 0.05)

	_flash_aura(Color(0.5, 1.0, 1.0, 0.85))   # 青色光环


# ============================================================
#  受伤
# ============================================================

func take_damage(amount: int) -> void:
	if invuln > 0.0:
		return

	hp = maxi(hp - amount, 0)
	invuln = INVULN_TIME

	if hp <= 0:
		died.emit()


# ============================================================
#  位置 / 朝向 / 高度（给 battle.gd 和 platform.gd 调用）
# ============================================================

## 瞬移（不会保留速度）
func teleport_to(pos: Vector2) -> void:
	global_position = pos
	velocity = Vector2.ZERO
	_knock_timer = 0.0


func set_facing_left(is_left: bool) -> void:
	_facing_left = is_left
	sprite.flip_h = is_left


## 被从 from_pos 这个点推开 distance 像素。
## 会先把落点夹进场地内，并保证推完离 from_pos 至少 KNOCK_MIN_DIST，
## 否则会出现"被推进墙角 → 反而贴到敌人脸上 → 立刻算冲到了"的 bug。
func knock_away_from(from_pos: Vector2, distance: float = 160.0) -> void:
	var away := global_position - from_pos
	if away.length() < 1.0:
		away = Vector2.DOWN          # 完全重叠时随便挑一个方向
	away = away.normalized()

	var target := global_position + away * distance
	target.x = clampf(target.x, ARENA_MIN.x + 20.0, ARENA_MAX.x - 20.0)
	target.y = clampf(target.y, ARENA_MIN.y + 10.0, ARENA_MAX.y - 10.0)

	# 被墙角夹住时改成正上/正下推开
	if target.distance_to(from_pos) < KNOCK_MIN_DIST:
		var up_or_down := -1.0 if global_position.y > 185.0 else 1.0
		target = global_position + Vector2(0.0, up_or_down * KNOCK_MIN_DIST)
		target.y = clampf(target.y, ARENA_MIN.y + 10.0, ARENA_MAX.y - 10.0)

	# 用"速度冲量"实现：速度线性衰减时，位移 ≈ v × t / 2
	var offset := target - global_position
	var speed := 2.0 * offset.length() / KNOCK_TIME
	_knock_velocity = offset.normalized() * speed
	_knock_timer = KNOCK_TIME

	_flash_aura(Color(1.0, 1.0, 1.0, 0.85))   # 白色光环，提示"我被推了"


## 由高台调用：0 = 回到地面，1 = 站上台子
func set_elevation(level: int) -> void:
	if level == elevation:
		return

	elevation = level

	# 身体抬起来，阴影跟着贴到台面上（这一点是"站在高处"的关键）
	var body_y := -STEP_UP if level == 1 else 0.0
	var shadow_y := 20.0 - STEP_UP if level == 1 else 20.0

	var tween := create_tween()
	tween.tween_property(sprite, "position:y", body_y, 0.12)
	tween.parallel().tween_property(shadow, "position:y", shadow_y, 0.12)


# ============================================================
#  动作表现（暂时用颜色代替动画）
# ============================================================
# 以后接真动画时，只要把这几个函数体换成
#   $AnimationPlayer.play("attack")
# 调用它们的地方（battle.gd）一行都不用改。

## 出手攻击：红色光环 + 身体压扁一下
func play_attack() -> void:
	_flash_aura(Color(1.0, 0.25, 0.25, 0.85))
	sprite.scale = Vector2(1.3, 0.8)

	var tween := create_tween()
	tween.tween_property(sprite, "scale", Vector2.ONE, 0.22)


## 按错：灰色光环，表示"挥空了"
func play_miss() -> void:
	_flash_aura(Color(0.6, 0.6, 0.7, 0.7))


# ---------------- 光环的实现（内部） ----------------

## 生成一个半径 24 的圆，当作"光环"的底子
func _build_aura() -> void:
	var points := PackedVector2Array()
	for i in 20:
		var angle := TAU * float(i) / 20.0
		points.append(Vector2(cos(angle), sin(angle)) * 24.0)
	aura.polygon = points
	aura.color = Color(1, 1, 1, 0)


## 光环闪一下：先变色放大，再淡出回原样
func _flash_aura(color: Color) -> void:
	aura.color = color
	aura.scale = Vector2(1.45, 1.45)

	var tween := create_tween()
	tween.tween_property(aura, "color:a", 0.0, 0.28)
	tween.parallel().tween_property(aura, "scale", Vector2.ONE, 0.28)
