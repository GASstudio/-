class_name BattlePlayer
extends CharacterBody2D
## ============================================================
## 玩家：移动 / 冲刺 / 受伤 / 被击退 / 被击飞（非自愿位移） / 站上高台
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
signal flashed                   ## 冲刺穿过带 flashable 的弹幕时发出（战斗总导演接）
signal fly_finished              ## 击飞落地（battle.gd 等落地后再继续回合流程）

# ---------------- 可调参数 ----------------
const SPEED := 150.0             ## 普通移动速度（像素/秒）

const DASH_SPEED := 430.0        ## 冲刺速度
const DASH_TIME := 0.16          ## 冲刺持续多久
const DASH_COOLDOWN := 0.35      ## 两次冲刺之间的冷却（防止一次花光道具）

const INVULN_TIME := 0.8         ## 受伤后的无敌时间
const KNOCK_TIME := 0.3          ## 被击退持续的时长
const KNOCK_MIN_DIST := 110.0    ## 击退后至少要离敌人这么远（防止被推进墙角反而贴脸）

## 受击后撤：被子弹打中时沿弹道方向被推走这么远，并硬直一小会儿（不能移动 / 冲刺）
const HIT_KNOCKBACK_DIST := 80.0
const HIT_STAGGER_TIME := 0.3

const STEP_UP := 14.0            ## 站上台子时，身体要往上抬多少

## 击飞（非自愿位移）：圆形占位沿抛物线飞到目标点。击飞图还没画，占位圆先顶替。
const FLY_SPEED := 620.0         ## 击飞速度（像素/秒）
const FLY_MIN_TIME := 0.20       ## 最短飞行时间
const FLY_MAX_TIME := 0.60       ## 最长飞行时间
const FLY_ARC_HEIGHT := 36.0     ## 抛物线最高抬升
const FLY_NEAR_DIST := 16.0      ## 离目标点这么近就不产生位移（原地不动）
const FLY_RADIUS := 14.0         ## 占位圆半径
const FLY_COLOR := Color(0.62, 0.85, 0.98, 0.95)
const ARENA_MIN := Vector2(40.0, 50.0)    ## 场地左上边界
const ARENA_MAX := Vector2(600.0, 320.0)  ## 场地右下边界

## 弹幕盒（压场时活动区会跟着缩，见 arena.gd）
const ArenaScript := preload("res://scripts/arena.gd")
## 活动区再比弹幕盒收进来这么多，免得贴边被扫到
const BOX_INSET := Vector2(18.0, 24.0)

# ---- 走路动画（战斗用的精灵表同样是 6 帧：0~1 待机，2~5 走路）----
const FRAMES_IDLE := [0, 1]
const FRAMES_WALK := [2, 3, 4, 5]
const IDLE_FPS := 2.5
const WALK_FPS := 9.0

# ---- 战斗专用帧表（预留，等你画好就自动生效）----
## 现在用的是 assets/hero/hero_side_sheet.png（6 帧：待机 + 走路）。
## 等你画好**侧面**的战斗图，把它放进 assets/hero/battle/battle_side.png，
## 然后在 scenes/player.tscn 里把贴图换成它、hframes 设成 7，帧顺序是：
##
##   帧 0        待机（侧面站着）
##   帧 1,2,3    QTE 三帧 —— 第 1 / 2 / 3 次按对，各推进一帧
##   帧 4,5,6    被击退三帧 —— 看起来像"旋转着飞出去"
##
## 帧数不够（小于 7）时，代码会自动退回现在的旧表现（缩放 + 平滑推走），
## 所以你什么时候画都行，画完换贴图就生效。
const BATTLE_FRAME_IDLE := 0
const BATTLE_FRAME_QTE := 1      ## 1,2,3
const BATTLE_FRAME_KNOCK := 4    ## 4,5,6

## 特殊姿势播放期间，别让走路动画抢帧
var _pose_locked := false

var _anim_time := 0.0
var _moving := false

# ---------------- 运行时状态 ----------------
# 血量会在战斗开始时由 battle.gd 从 Game 里读过来（见 battle.gd 的 _ready）
var hp := 1
var max_hp := 1
var can_move := false            ## 只有敌方回合允许移动
var invuln := 0.0                ## 剩余无敌时间
var elevation := 0               ## 0 = 地面，1 = 台上

var dash_count := 3              ## 道具数量（= 可冲刺次数）
var food_count := 3              ## 食物数量（每场重置，吃一份回血，见 battle.gd）

var _dash_timer := 0.0           ## 冲刺剩余时间
var _dash_cooldown := 0.0        ## 冲刺冷却剩余
var _dash_dir := Vector2.RIGHT   ## 冲刺方向
var _facing_left := false        ## 当前是否面向左（没输入方向时冲刺用它）
var _eat_timer := 0.0            ## 吃东西的剩余时间（期间原地不动）
var _hit_stagger := 0.0          ## 受击硬直剩余时间（期间不能移动 / 冲刺，只受后撤速度摆布）

var _knock_velocity := Vector2.ZERO   ## 击退速度（会随时间衰减）
var _knock_timer := 0.0

## 击飞（所有非自愿位移统一走这里，见 fly_to）
var _flying := false
var _fly_from := Vector2.ZERO
var _fly_to := Vector2.ZERO
var _fly_t := 0.0
var _fly_dur := 0.0
var _fly_arc := 0.0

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
	sprite.frame = FRAMES_IDLE[0]


# ============================================================
#  每帧
# ============================================================

func _physics_process(delta: float) -> void:
	_tick_invuln(delta)
	_dash_cooldown = maxf(_dash_cooldown - delta, 0.0)
	_eat_timer = maxf(_eat_timer - delta, 0.0)
	_hit_stagger = maxf(_hit_stagger - delta, 0.0)

	# 击飞途中：位置只由 _tick_fly 控制，不给输入 / 冲刺 / 击退插手
	if _flying:
		_tick_fly(delta)
		return

	if _dash_timer > 0.0:
		# 冲刺中：速度完全由冲刺接管，无视输入
		_dash_timer -= delta
		velocity = _dash_dir * DASH_SPEED
	else:
		# 吃东西时原地不动（但不无敌 —— 被弹幕打到照样掉血，这就是吃的代价）
		# 受击硬直期间也不吃输入，只让后撤速度把人推走
		if can_move and _eat_timer <= 0.0 and _hit_stagger <= 0.0:
			_tick_move(delta)
		else:
			velocity = Vector2.ZERO

		_apply_knockback(delta)

	move_and_slide()
	_clamp_to_arena()

	# 走路动画：真在动才播走路帧，停下立刻回待机
	_tick_animation(delta, can_move and velocity.length() > 10.0)


## 待机 / 走路两套帧的切换（和探索场景一个逻辑）
func _tick_animation(delta: float, moving: bool) -> void:
	if _pose_locked:
		return              # 正在播 QTE / 击退姿势，别抢帧

	if moving != _moving:
		_moving = moving
		_anim_time = 0.0        # 状态切换时从第一帧开始，动作才干净

	_anim_time += delta

	var frames: Array = FRAMES_WALK if moving else FRAMES_IDLE
	var fps := WALK_FPS if moving else IDLE_FPS
	sprite.frame = frames[int(_anim_time * fps) % frames.size()]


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

	# 跟着移动方向翻面（半俯：只翻面，不旋转）
	# 上下移动时保持上一次的朝向
	if dir.x < -0.1:
		set_facing_left(true)
	elif dir.x > 0.1:
		set_facing_left(false)

	if Input.is_action_just_pressed("dash"):
		try_dash(dir)


## 把击退速度叠加到当前速度上（线性衰减，所以位移 ≈ v × t / 2）
func _apply_knockback(delta: float) -> void:
	if _knock_timer <= 0.0:
		return

	_knock_timer -= delta
	velocity += _knock_velocity * maxf(_knock_timer / KNOCK_TIME, 0.0)


## 活动范围 = 自己的边界 ∩ 弹幕盒。
## 盒子没压的时候（整屏）算出来和原来的 ARENA_MIN/MAX 完全一样，手感不变；
## 压场时活动区跟着缩，玩家就不能站在盒子外面逃弹幕了。
func _clamp_to_arena() -> void:
	global_position = _clamp_to_play_area(global_position)


## 把一个点夹进"活动范围 = 自己的边界 ∩ 弹幕盒"。
func _clamp_to_play_area(pos: Vector2) -> Vector2:
	var b := ArenaScript.bounds
	var lo := Vector2(
		maxf(ARENA_MIN.x, b.position.x + BOX_INSET.x),
		maxf(ARENA_MIN.y, b.position.y + BOX_INSET.y))
	var hi := Vector2(
		minf(ARENA_MAX.x, b.end.x - BOX_INSET.x),
		minf(ARENA_MAX.y, b.end.y - BOX_INSET.y))

	# 盒子小到装不下人 → 直接钉在盒子中心
	if lo.x > hi.x:
		lo.x = b.get_center().x
		hi.x = lo.x
	if lo.y > hi.y:
		lo.y = b.get_center().y
		hi.y = lo.y

	return pos.clamp(lo, hi)


# ============================================================
#  冲刺（消耗道具）
# ============================================================

## 试着冲刺一次：道具不够 / 冷却中 / 不能移动时都不生效。
## 返回 true 表示这次真的冲出去了。
func try_dash(dir: Vector2) -> bool:
	if dash_count <= 0 or _dash_cooldown > 0.0 or not can_move or _eat_timer > 0.0 \
			or _hit_stagger > 0.0:
		return false

	_start_dash(dir)
	return true


## 现在是不是正在冲刺（子弹靠这个判断"冲刺穿弹"）
func is_dashing() -> bool:
	return _dash_timer > 0.0


## 子弹判定到"冲刺中的玩家穿过闪现弹"时调这个。
## 这里只发信号，具体瞬移 / 进 QTE / 破盾由 battle.gd 处理。
func on_flash() -> void:
	flashed.emit()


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
#  食物（开始/结束由 battle.gd 决定，这里只管"停住"和"回血"）
# ============================================================

## 开始吃东西：duration 秒内不能移动、不能冲刺（回血在吃完时由 battle.gd 结算）
func start_eat(duration: float) -> void:
	_eat_timer = duration
	velocity = Vector2.ZERO
	_flash_aura(Color(1.0, 0.85, 0.45, 0.9))   # 暖黄光环 = 开吃


## 正在吃东西吗
func is_eating() -> bool:
	return _eat_timer > 0.0


## 回血（不超过上限）。返回实际回了多少。
func heal(amount: int) -> int:
	var before := hp
	hp = mini(hp + amount, max_hp)
	var gained := hp - before
	if gained > 0:
		_flash_aura(Color(0.55, 1.0, 0.6, 0.9))   # 绿色光环 = 回血
	return gained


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


## 被弹幕命中时由 bullet.gd 调用：扣血 + 受击后撤（沿弹道方向）。
## 返回 true 表示这次真的打中了；无敌中被打返回 false（不后撤）。
func take_hit(amount: int, hit_dir: Vector2) -> bool:
	if invuln > 0.0:
		return false

	take_damage(amount)
	if hp > 0:
		_knock_from_hit(hit_dir)
	return true


## 受击后撤：沿来袭方向被推走 HIT_KNOCKBACK_DIST，并硬直 HIT_STAGGER_TIME。
## 硬直期间不能移动/冲刺（见 _physics_process / try_dash），所以真的会"被推回去"。
func _knock_from_hit(hit_dir: Vector2) -> void:
	if hit_dir.length() < 0.01:
		return

	var target := global_position + hit_dir.normalized() * HIT_KNOCKBACK_DIST
	target.x = clampf(target.x, ARENA_MIN.x + 20.0, ARENA_MAX.x - 20.0)
	target.y = clampf(target.y, ARENA_MIN.y + 10.0, ARENA_MAX.y - 10.0)
	var offset := target - global_position
	if offset.length() < 1.0:
		return

	if battle_frames_ready():
		_play_knock_anim(target)
		return

	_hit_stagger = HIT_STAGGER_TIME
	# 用现有的"速度冲量"后撤：线性衰减，0.3 秒内位移 = 2 * 距离 / 2
	_knock_velocity = offset.normalized() * (2.0 * offset.length() / KNOCK_TIME)
	_knock_timer = KNOCK_TIME
	_flash_aura(Color(1.0, 1.0, 1.0, 0.85))   # 白色光环，提示"我被打了/被推了"


# ============================================================
#  位置 / 朝向 / 高度（给 battle.gd 和 platform.gd 调用）
# ============================================================

## 瞬移（不会保留速度）。
## 冲刺也要一起掐断：闪现进 QTE 时如果 _dash_timer 还在，玩家会在 QTE 里被带着滑走。
func teleport_to(pos: Vector2) -> void:
	global_position = pos
	velocity = Vector2.ZERO
	_knock_timer = 0.0
	_dash_timer = 0.0


## 立刻停下：清掉冲刺 / 击退的残余运动，但不动位置。
## QTE 开始时调用 —— 玩家留在触发那一刻的位置，不会继续滑。
func halt_motion() -> void:
	velocity = Vector2.ZERO
	_dash_timer = 0.0
	_knock_timer = 0.0
	_knock_velocity = Vector2.ZERO


func set_facing_left(is_left: bool) -> void:
	_facing_left = is_left
	sprite.flip_h = is_left


# ============================================================
#  击飞（非自愿位移）—— 圆形占位
# ============================================================

## 现在是不是正在被击飞（battle.gd 靠它决定要不要等落地）
func is_flying() -> bool:
	return _flying


## 击飞：用于摆位 / player_spawn / 追猎没抓到回本段起点 / 闪现到敌人面前
## （击退类动作仍走原来的速度冲量 / 击退动画，不经过这里）。
## 击飞的图还没画 → 用圆形占位沿抛物线飞到目标点，落地发 fly_finished。
## 玩家当前位置离目标点不到 FLY_NEAR_DIST 时不产生位移（原地不动）。
func fly_to(target: Vector2) -> void:
	var t := _clamp_to_play_area(target)
	var dist := global_position.distance_to(t)
	if dist < FLY_NEAR_DIST:
		return

	_flying = true
	_fly_from = global_position
	_fly_to = t
	_fly_t = 0.0
	_fly_dur = clampf(dist / FLY_SPEED, FLY_MIN_TIME, FLY_MAX_TIME)
	_fly_arc = minf(FLY_ARC_HEIGHT, dist * 0.35)

	velocity = Vector2.ZERO
	_dash_timer = 0.0
	_knock_timer = 0.0
	_knock_velocity = Vector2.ZERO
	invuln = maxf(invuln, _fly_dur + 0.05)   # 飞行途中不受伤，免得被弹幕打断落点

	sprite.visible = false
	shadow.visible = false
	queue_redraw()


func _tick_fly(delta: float) -> void:
	_fly_t += delta
	var k := clampf(_fly_t / _fly_dur, 0.0, 1.0)
	var pos := _fly_from.lerp(_fly_to, k)
	pos.y -= sin(k * PI) * _fly_arc        # 抛物线：起跳抬起来再落下
	global_position = pos

	if k >= 1.0:
		_finish_fly()


func _finish_fly() -> void:
	_flying = false
	global_position = _fly_to
	velocity = Vector2.ZERO
	sprite.visible = true
	shadow.visible = true
	queue_redraw()
	Fx.burst(global_position, Color(1.0, 0.85, 0.5), 12)
	fly_finished.emit()


## 击飞占位：一个圆（击飞图还没画，先顶替人物）
func _draw() -> void:
	if not _flying:
		return

	draw_circle(Vector2.ZERO, FLY_RADIUS, FLY_COLOR)
	draw_arc(Vector2.ZERO, FLY_RADIUS, 0.0, TAU, 28, Color(1.0, 1.0, 1.0, 0.9), 1.5, true)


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

	# 有专用帧表 → 播"旋转着飞走"的三帧动画
	if battle_frames_ready():
		_play_knock_anim(target)
		return

	# 旧表现：用"速度冲量"推过去（速度线性衰减时，位移 ≈ v × t / 2）
	var offset := target - global_position
	var speed := 2.0 * offset.length() / KNOCK_TIME
	_knock_velocity = offset.normalized() * speed
	_knock_timer = KNOCK_TIME

	_flash_aura(Color(1.0, 1.0, 1.0, 0.85))   # 白色光环，提示"我被推了"


# ============================================================
#  战斗姿势（预留接口，battle.gd 会调这些）
# ============================================================

## 帧表够不够用（够 7 帧才认为你画好了战斗专用图）
func battle_frames_ready() -> bool:
	return sprite.hframes >= 7


## QTE：每按对一次，推进一帧
func play_qte_step(step_index: int) -> void:
	if battle_frames_ready():
		_pose_locked = true
		sprite.frame = BATTLE_FRAME_QTE + clampi(step_index, 0, 2)
		_flash_aura(Color(1.0, 0.55, 0.35, 0.9))
	else:
		play_attack()          # 没画之前，用旧的"挤压"表现


## 回到待机姿势（每回合开始 / 攻击结束调用）
func reset_pose() -> void:
	_pose_locked = false
	sprite.frame = BATTLE_FRAME_IDLE if battle_frames_ready() else FRAMES_IDLE[0]


## 被击退的"旋转三帧"位移：本体先消失，幻影边转边飞，落地后再出现
func _play_knock_anim(target: Vector2) -> void:
	_pose_locked = true
	can_move = false
	invuln = maxf(invuln, 0.7)
	velocity = Vector2.ZERO

	var from := global_position
	sprite.visible = false
	shadow.visible = false
	Fx.burst(from, Color(1.0, 0.85, 0.5), 12)

	var ghost := Sprite2D.new()
	ghost.texture = sprite.texture
	ghost.hframes = sprite.hframes
	ghost.flip_h = sprite.flip_h
	ghost.position = Vector2(0.0, sprite.position.y)
	ghost.z_index = 5
	add_child(ghost)

	var duration := 0.36
	var move := create_tween()
	move.tween_property(ghost, "global_position", target, duration) \
		.set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)

	for i in 3:
		ghost.frame = BATTLE_FRAME_KNOCK + i
		await get_tree().create_timer(duration / 3.0).timeout

	move.kill()
	ghost.queue_free()

	global_position = target
	sprite.visible = true
	shadow.visible = true
	sprite.frame = BATTLE_FRAME_IDLE
	_pose_locked = false
	can_move = true

	Fx.burst(target, Color(1.0, 0.85, 0.5), 14)
	_flash_aura(Color(1.0, 1.0, 1.0, 0.85))


## 被击退到**剧本里写死的落点**（`knock_to` / `"knock"` 步骤用这个）
## 落点还是会夹进场地内，避免被推到墙里
func knock_to(target: Vector2) -> void:
	var t := target
	t.x = clampf(t.x, ARENA_MIN.x + 20.0, ARENA_MAX.x - 20.0)
	t.y = clampf(t.y, ARENA_MIN.y + 10.0, ARENA_MAX.y - 10.0)

	if battle_frames_ready():
		_play_knock_anim(t)
		return

	# 旧表现：按"冲量"推过去
	var offset := t - global_position
	if offset.length() < 1.0:
		return
	var speed := 2.0 * offset.length() / KNOCK_TIME
	_knock_velocity = offset.normalized() * speed
	_knock_timer = KNOCK_TIME
	_flash_aura(Color(1.0, 1.0, 1.0, 0.85))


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
