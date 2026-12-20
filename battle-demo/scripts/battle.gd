extends Node2D
## ============================================================
## 战斗总导演：回合流程、QTE 判定、伤害结算、站位
## ============================================================
## 它是唯一知道"现在轮到谁"的地方。玩家和敌人都只是被它指挥的演员。
##
## 一回合的完整流程：
##
##   敌方回合（敌人放弹幕，你要冲过去）
##        ├─ 冲到了 → 按模式决定（见下面 Mode）
##        └─ 没冲到 → 本回合的段按顺序接着放，放完绕回第一段继续循环
##   我方回合（QTE：先看光，再按顺序）
##        └─ 4 个方向按完 → 结算伤害 → 停 1.6 秒 → 回到敌方回合
##
## 敌人的弹幕按"回合组"编排（数据里的 rounds）：一个敌方回合打一个回合组，
## 组里的段按顺序放，放完最后一段就绕回第一段循环，直到你冲到它面前。
## 标了 once 的一次性段只在第一次经过时放，之后跳过。
##
## 两种模式（改 mode 这一行切换）：
##   LOOP  普通战斗 —— 冲到敌人面前就轮到你。
##   CHASE Boss 战 —— 抓到一次敌人就移位进下一段；本回合的段都抓到才轮到你。
## 敌人数据里可写 "round_modes": "chase,loop,chase" 按回合覆盖模式（见 enemy.gd round_mode()）。
## ============================================================

enum Mode {
	LOOP,    ## 循环：冲到就换你出手
	CHASE,   ## 追猎：抓到才换段，本回合的段都抓到才轮到你
}

enum State {
	PLAYER_TURN,   ## 我方 QTE
	RESULT,        ## 伤害结算停顿
	ENEMY_TURN,    ## 敌方放弹幕
	OVER,          ## 分出胜负，等 R 重开
}

# ============================================================
#  可调参数
# ============================================================

## 当前战斗用哪种模式。普通战斗 LOOP，Boss 战改成 CHASE。
@export var mode: Mode = Mode.LOOP

## 开发用开关：为 true 时打赢/打输都**不跳结算界面**，停在战斗里等测试者处理。
## 只有 scenes/battle_lab.tscn（战斗调试场）会把它设成 true；
## 正常从地图进来的战斗永远是 false，行为一点没变。
var skip_result_screen := false

## ↓ 下面这些都是**默认值**。每只敌人可以在自己的数据文件里用同名字段覆盖，
##   覆盖只影响那一只敌人的战斗（见下面的 _read_tuning）。
##   数据里能写的键：
##     qte_seq_len / qte_preview_light / qte_preview_gap / qte_preview_lead /
##     qte_input_time / base_damage / min_ratio / reach_dist / beside_gap /
##     loop_skip_dist / result_time / break_pause

## QTE：一轮要按几个方向
const SEQ_LEN := 4
## QTE 放光阶段：每一下亮多久 / 两下之间灭多久 / 开始前先黑一下
const PREVIEW_LIGHT := 0.45
const PREVIEW_GAP := 0.12
const PREVIEW_LEAD := 0.35
## QTE 输入阶段：每个方向给多少秒
const INPUT_TIME_PER_KEY := 1.0
## 按键后那一下反馈闪光持续多久
const FLASH_TIME := 0.22

## 伤害：全中打 BASE_DAMAGE，全错也有 MIN_RATIO 的保底
const BASE_DAMAGE := 20
const MIN_RATIO := 0.2

## 离敌人多近算"冲到了"（收紧：72 → 48 → 36，必须真正贴身）
const REACH_DIST := 36.0
## 闪现穿弹后，瞬移到敌人旁边多远（普通靠近触发的 QTE 保持玩家原地）
const BESIDE_GAP := 80.0
## 循环模式换站位时，如果新位置离玩家小于这个距离就跳过它
const LOOP_SKIP_DIST := 180.0
## 伤害结算后停多久
const RESULT_TIME := 1.6
const BREAK_PAUSE := 0.9        ## 破防后额外停顿，让破防帧看清楚
## 非自愿位移的目标离玩家当前位置不超过这个距离时，不产生位移（原地不动）
const NEAR_DIST := 16.0

## 护盾：一次 QTE 至少命中几次才能破盾（敌人数据里可用 shield_break_hits 覆盖）
const SHIELD_BREAK_HITS := 3

## 食物：吃一份回多少血 / 嚼多久（嚼的时候原地停住，且不无敌）
const HEAL_PER_FOOD := 8
const EAT_TIME := 0.65

# ---- 本场实际生效的数值（_ready 时从敌人数据读，没写覆盖就用上面的默认）----
var seq_len := SEQ_LEN
var preview_light := PREVIEW_LIGHT
var preview_gap := PREVIEW_GAP
var preview_lead := PREVIEW_LEAD
var input_time_per_key := INPUT_TIME_PER_KEY
var base_damage := BASE_DAMAGE
var min_ratio := MIN_RATIO
var reach_dist := REACH_DIST
var beside_gap := BESIDE_GAP
var loop_skip_dist := LOOP_SKIP_DIST
var result_time := RESULT_TIME
var break_pause := BREAK_PAUSE
var shield_break_hits := SHIELD_BREAK_HITS

## 弹幕盒（子弹飞出就回收；每场开始重设一次）
const ArenaScript := preload("res://scripts/arena.gd")

const DIRS := ["up", "down", "left", "right"]
const ACTION := {
	"up": "arrow_up",
	"down": "arrow_down",
	"left": "arrow_left",
	"right": "arrow_right",
}

# ============================================================
#  运行时状态
# ============================================================

var state: State = State.PLAYER_TURN

# 我方回合
var sequence: Array = []      ## 这一轮的正确顺序（4 个方向）
var step := 0                 ## 已经输到第几个
var hits := 0                 ## 按对了几个
var cue_phase := "preview"    ## "preview" 放光 / "input" 输入
var cue_timer := 0.0
var preview_index := 0        ## 放光放到第几下了
var preview_lit := false      ## 现在这一下是亮着还是灭着
var input_timer := 0.0
var flash_timer := 0.0

# 通用
var result_timer := 0.0

# 食物
var _eat_left := 0.0          ## 正在嚼东西的剩余时间（嚼完才回血）

# 闪现
var _flash_broke_shield := false   ## 这次闪现有没有顺手破盾（信号回调里记）

# 敌方回合
var _module_index := 0        ## 当前在放第几段
var _round: Array = []        ## 这一回合打的回合组：按顺序放哪些段
var _round_step := 0          ## 走到回合组里的第几个了
var _round_index := -1        ## 上一次用了哪个回合组（用来轮换）
var _round_mode: Mode = Mode.LOOP   ## 当前回合组实际用的模式（round_modes 可按回合覆盖）
var _enemy_home := Vector2.ZERO
var _spent_once := {}         ## 已经放过的一次性段落（段号 → true），本场有效
var _spent_rounds := {}       ## 已经用过的一次性回合组（回合下标 → true），本场有效
var _caught := {}             ## 追猎模式：这一回合里已经抓到过的段（段号 → true）
var _segment_start_pos := Vector2.ZERO   ## 追猎：这一段开始时玩家站的位置（没抓到 → 飞回这里重放这一段）
var _turn_serial := 0         ## 回合流程的"代号"：await 醒来后代号变了就放弃
var _ending_turn := false     ## 敌方回合正在收尾（等玩家落地再进 QTE）

## 用 F6 单独跑某个战斗场景时，按场景根节点名字去挑敌人数据。
## （正常流程从地图进来时 Game.current_enemy_id 有值，用不到这个表）
const DEBUG_ENEMY_BY_SCENE := {
	"Battle": "slime_a",
	"BattleCover": "slime_c",
	"BattleBoss": "boss",
	# 弹幕测试场（每只独立场景，F6 直接跑也能选对敌人）
	"TestAimed": "test_aimed",
	"TestFan": "test_fan",
	"TestRing": "test_ring",
	"TestWall": "test_wall",
	"TestRain": "test_rain",
	"TestBurst": "test_burst",
	"TestShow": "test_show",
	"TestShield": "test_shield",
	"TestSnipe": "test_snipe",
	"TestLaser": "test_laser",
	"TestLightning": "test_lightning",
	"TestHammer": "test_hammer",
	"TestPath": "test_path",
	"TestArena": "test_arena",
	"TestSwap": "test_swap",
	"TestKnock": "test_knock",
}

@onready var player: BattlePlayer = $Player
@onready var enemy: BattleEnemy = $Enemy
@onready var ui: BattleUI = $UI
@onready var bullets: Node2D = $Bullets


## 把这一场要用的数值读进来：敌人数据里写了就用它，没写就用默认常量。
## 只影响"这一只敌人的这一场"，别的敌人不受影响。
func _read_tuning() -> void:
	var t := enemy.get_tuning()
	seq_len = int(t.get("qte_seq_len", SEQ_LEN))
	preview_light = float(t.get("qte_preview_light", PREVIEW_LIGHT))
	preview_gap = float(t.get("qte_preview_gap", PREVIEW_GAP))
	preview_lead = float(t.get("qte_preview_lead", PREVIEW_LEAD))
	input_time_per_key = float(t.get("qte_input_time", INPUT_TIME_PER_KEY))
	base_damage = int(t.get("base_damage", BASE_DAMAGE))
	min_ratio = float(t.get("min_ratio", MIN_RATIO))
	reach_dist = float(t.get("reach_dist", REACH_DIST))
	beside_gap = float(t.get("beside_gap", BESIDE_GAP))
	loop_skip_dist = float(t.get("loop_skip_dist", LOOP_SKIP_DIST))
	result_time = float(t.get("result_time", RESULT_TIME))
	break_pause = float(t.get("break_pause", BREAK_PAUSE))
	shield_break_hits = int(t.get("shield_break_hits", SHIELD_BREAK_HITS))


# ============================================================
#  生命周期
# ============================================================

func _ready() -> void:
	player.died.connect(_on_player_died)
	player.flashed.connect(_on_player_flash)     # 冲刺穿过可闪现弹幕 → 闪现进 QTE
	enemy.died.connect(_on_enemy_died)
	enemy.module_finished.connect(_on_module_finished)
	enemy.shield_changed.connect(_on_shield_changed)

	enemy.bullet_container = bullets      # 子弹统一挂在这个节点下，方便一次性清干净

	# 按 id 载入这个敌人的血量 / 模式 / 弹幕数据（每只的数据在 scripts/enemies/<id>.gd）
	var enemy_id := Game.current_enemy_id
	if enemy_id == "":
		# 用 F6 直接跑战斗场景时没有"正在打谁"，就按场景名字兜底
		enemy_id = str(DEBUG_ENEMY_BY_SCENE.get(name, BattleEnemy.DEFAULT_ENEMY))
	enemy.load_enemy(enemy_id)
	mode = Mode.CHASE if enemy.mode_name == "chase" else Mode.LOOP
	_read_tuning()                        # 数值：默认 + 这只敌人的覆盖

	# 弹幕盒 = 整屏。每场都要重设一次：bounds 是 static，跨场景保留（见 arena.gd）
	ArenaScript.set_bounds(Rect2(Vector2.ZERO, ArenaScript.GAME_SIZE))

	# 血量不跨场共享：每场战斗独立，开场一律满血（上限唯一来源是 Game.MAX_HP）
	player.max_hp = Game.MAX_HP
	player.hp = player.max_hp

	player.can_move = false
	_refresh_ui()

	_make_box_line()

	Music.play_music("battle")

	_start_enemy_turn()                   # 敌方必然先行动


func _process(delta: float) -> void:
	_refresh_ui()
	_sync_box_line()
	_tick_eat(delta)

	match state:
		State.PLAYER_TURN:
			_tick_player_turn(delta)
		State.RESULT:
			result_timer -= delta
			if result_timer <= 0.0:
				_start_enemy_turn()
		State.ENEMY_TURN:
			_tick_enemy_turn(delta)


# ============================================================
#  压场时的可见边界
# ============================================================
#  盒子默认是整屏，不画；一旦被"压场"动词改小，就描一圈淡蓝边，
#  告诉玩家"活动区就到这里"——否则他会撞上看不见的墙。

var _box_line: Line2D = null


func _make_box_line() -> void:
	_box_line = Line2D.new()
	_box_line.width = 2.0
	_box_line.default_color = Color(0.55, 0.62, 0.95, 0.6)
	_box_line.z_index = 8
	_box_line.visible = false
	add_child(_box_line)


func _sync_box_line() -> void:
	if _box_line == null:
		return

	var b := ArenaScript.bounds
	var full := Rect2(Vector2.ZERO, ArenaScript.GAME_SIZE)
	if b == full:
		_box_line.visible = false
		return

	_box_line.visible = true
	var p := b.position
	var e := b.end
	_box_line.points = PackedVector2Array([
		Vector2(p.x, p.y), Vector2(e.x, p.y), Vector2(e.x, e.y),
		Vector2(p.x, e.y), Vector2(p.x, p.y),
	])


## 血条和道具数是每帧刷新的（轮询比到处发信号省事，也不容易漏）
func _refresh_ui() -> void:
	ui.set_hp(player.hp, player.max_hp, enemy.hp, enemy.max_hp)
	ui.set_dash(player.dash_count)
	ui.set_food(player.food_count)


# ============================================================
#  食物
# ============================================================

## 吃一份食物：原地停 EAT_TIME 秒，停完才回血。
## 停的这段时间**不无敌** —— 被弹幕打中照样掉血，这就是吃的代价。
func _try_eat() -> void:
	if not player.can_move or player.is_eating():
		return
	if player.food_count <= 0 or player.hp >= player.max_hp:
		return                    # 没食物 / 满血就不浪费了（HUD 上数字会变灰）

	player.food_count -= 1
	player.start_eat(EAT_TIME)
	_eat_left = EAT_TIME
	ui.show_message("正在吃东西……（原地不能动）")


## 嚼完：回血。中途被打死就没有然后了（食物照样扣掉）。
func _tick_eat(delta: float) -> void:
	if _eat_left <= 0.0:
		return

	_eat_left -= delta
	if _eat_left > 0.0:
		return

	if state == State.OVER or player.hp <= 0:
		return

	var gained := player.heal(HEAL_PER_FOOD)
	if state == State.ENEMY_TURN:
		ui.show_message("吃掉一份食物，回复 %d 点生命" % gained)


# ============================================================
#  我方回合：QTE（先放光，后输入）
# ============================================================

## intro：进 QTE 时显示的那句话（闪现时用；默认是"记住亮光的顺序！"）
func _start_player_turn(intro: String = "") -> void:
	if state == State.OVER:
		return

	state = State.PLAYER_TURN
	_ending_turn = false

	# 随机生成这一轮的正确顺序
	sequence.clear()
	for i in seq_len:
		sequence.append(DIRS[randi() % DIRS.size()])

	step = 0
	hits = 0

	# 先进入"放光"阶段（这段完全不接受输入）
	cue_phase = "preview"
	cue_timer = preview_lead
	preview_index = 0
	preview_lit = false
	flash_timer = 0.0
	ui.set_cue("")

	player.can_move = false
	player.halt_motion()          # 清掉冲刺/击退的余速：QTE 时别继续滑走
	# 位置保持在触发 QTE 的那一刻，不再自动摆到敌人旁边
	# （闪现穿弹是例外：那条路会先瞬移到敌人面前，见 _do_player_flash）
	player.set_facing_left(player.global_position.x > enemy.global_position.x)

	# 新回合：双方都回到自己的待机 / 防御姿势
	player.reset_pose()
	enemy.reset_pose()

	ui.show_message(intro if intro != "" else "记住亮光的顺序！")


## 闪现后玩家要到的位置：敌人旁边的站位（敌人在左就往右站，反之亦然）
func _beside_enemy_pos() -> Vector2:
	var side := -1.0
	if enemy.global_position.x < 320.0:
		side = 1.0

	return enemy.global_position + Vector2(beside_gap * side, 0)


func _tick_player_turn(delta: float) -> void:
	if cue_phase == "preview":
		_tick_preview(delta)
	else:
		_tick_input(delta)


## 放光阶段：亮 → 灭 → 亮 → 灭 …… 一遍走完就切到输入阶段
func _tick_preview(delta: float) -> void:
	cue_timer -= delta
	if cue_timer > 0.0:
		return

	if preview_lit:
		# 这一下亮完了 → 熄灭，等一个间隔
		preview_lit = false
		ui.set_cue("")
		preview_index += 1
		cue_timer = preview_gap
		return

	# 灭的间隔也过了 → 要么亮下一个，要么全部放完
	if preview_index >= seq_len:
		_start_input_phase()
		return

	preview_lit = true
	ui.set_cue(sequence[preview_index])
	# 每个方向一个音高：上最高、下最低，方便用耳朵记顺序
	# 用 play_cue：新的提示音会打断旧的，保证一次只响一个
	Sfx.play_cue("cue_" + str(sequence[preview_index]), -8.0)
	cue_timer = preview_light


func _start_input_phase() -> void:
	cue_phase = "input"
	input_timer = seq_len * input_time_per_key
	ui.set_cue("")
	ui.show_message("按顺序输入！")


## 输入阶段：按顺序按 4 个方向，超时算没按
func _tick_input(delta: float) -> void:
	input_timer -= delta

	# 上一下按键的反馈闪光，时间到了就熄灭
	if flash_timer > 0.0:
		flash_timer -= delta
		if flash_timer <= 0.0:
			ui.set_cue("")

	# 只认"这一帧刚按下"的方向键
	for dir in DIRS:
		if Input.is_action_just_pressed(ACTION[dir]):
			_judge(dir == sequence[step])
			return

	if input_timer <= 0.0:
		_finish_attack()          # 时间到：剩下的算没按，直接结算


## 判定一次输入
func _judge(ok: bool) -> void:
	if ok:
		# QTE 每按对一次 → 我方推进一帧，敌方身上炸一次粒子
		player.play_qte_step(hits)
		enemy.play_guard_hit()
		hits += 1
		ui.set_cue(sequence[step])    # 亮一下，确认你按对了
		Sfx.play("ok")
	else:
		player.play_miss()            # 灰圈
		ui.set_cue("wrong")           # 四边全红
		Sfx.play("wrong")

	flash_timer = FLASH_TIME
	step += 1

	if step >= seq_len:
		_finish_attack()


## 结算伤害：命中越多打得越狠，但至少有 20% 保底
## 护盾规则（有盾时，按 DPE 分档）：
##   · 命中 < shield_break_hits（默认 3）→ 完全被挡下：不破盾、不掉血
##   · 命中 ≥ shield_break_hits 但没全中 → **只破盾，不造成伤害**
##   · 命中全中（seq_len）→ **破盾 + 完整伤害**
##   · 没盾 → 和以前一样
func _finish_attack() -> void:
	var damage := _damage_for(hits)
	var perfect := hits >= seq_len

	var blocked := false
	var broke_shield := false
	var shield_only_break := false

	if enemy.is_shielded():
		if perfect:
			# 全中：破盾 + 完整伤害
			enemy.break_shield()
			broke_shield = true
		elif hits >= shield_break_hits:
			# 够次数但不全中：只把盾打碎，不造成伤害
			enemy.break_shield()
			shield_only_break = true
		else:
			blocked = true

	if blocked:
		enemy.play_guard()            # 蓝色光环：被盾挡了
		ui.show_message("护盾挡下了攻击！命中 %d / %d　——　还差 %d 次命中破盾"
			% [hits, seq_len, shield_break_hits - hits])
	elif shield_only_break:
		enemy.play_guard()
		ui.show_message("破盾！命中 %d / %d　——　本次不造成伤害（全中 %d 次才能破盾+伤害）"
			% [hits, seq_len, seq_len])
	else:
		enemy.take_damage(damage)

		if broke_shield:
			enemy.play_broken()
			ui.show_message("破盾！命中 %d / %d　→　造成 %d 点伤害" % [hits, seq_len, damage])
		elif perfect:
			enemy.play_broken()           # 四拍全对 → 破防姿势 + 黄光 + 抖动
			ui.show_message("破防！命中 %d / %d　→　造成 %d 点伤害" % [hits, seq_len, damage])
		else:
			enemy.play_hit()              # 没破防 → 只有受击表现
			ui.show_message("命中 %d / %d　→　造成 %d 点伤害" % [hits, seq_len, damage])

	Sfx.play("hit")
	ui.set_cue("")

	state = State.RESULT
	# 破防/破盾时多停顿一会，让"破防帧"看清楚
	result_timer = result_time + (break_pause if (perfect or broke_shield or shield_only_break) else 0.0)


func _damage_for(hit_count: int) -> int:
	var ratio := float(hit_count) / float(seq_len)
	var multiplier := min_ratio + (1.0 - min_ratio) * ratio
	return int(round(base_damage * multiplier))


# ============================================================
#  敌方回合
# ============================================================

func _start_enemy_turn() -> void:
	if state == State.OVER:
		return

	state = State.ENEMY_TURN
	_ending_turn = false
	_turn_serial += 1
	var serial := _turn_serial

	# 敌我双方都恢复默认姿势（破防帧 / QTE 帧在这里退场）
	player.reset_pose()
	enemy.reset_pose()

	# ① 决定这一回合打哪个回合组、从哪一段开始
	_caught.clear()
	if not _prepare_round():
		# 一次性段落全放完了：敌人没得放，这一回合直接轮到你
		_end_enemy_turn("它没新招了 —— 轮到你！")
		return

	_enemy_home = enemy.module_pos(_module_index)

	# ② 摆玩家位置：after_player_turn 规则 + 这一段自己的 player_spawn。
	#    非自愿位移改成"击飞"：等落地之后再开打（否则弹幕追着空中的玩家打）。
	player.can_move = false
	await _fly_player_and_wait(_round_start_destination(_module_index))
	if serial != _turn_serial or state != State.ENEMY_TURN:
		return

	_segment_start_pos = player.global_position
	player.can_move = true
	_begin_module()


## 这一回合开始时玩家该站的位置：after_player_turn 规则，再被 player_spawn 覆盖。
func _round_start_destination(module_index: int) -> Vector2:
	var dest := player.global_position
	var home := enemy.module_pos(module_index)
	if enemy.after_player_turn == "player_reset":
		dest = _far_side_of(home)
	elif player.global_position.distance_to(home) < loop_skip_dist:
		# boss_swap：玩家原地不动；兜底：敌人正好落在玩家旁边 → 还是把人送走
		dest = _far_side_of(home)

	if enemy.module_has_spawn(module_index):
		dest = enemy.module_spawn(module_index)
	return dest


## 离敌人最远的那一侧的落点
func _far_side_of(home: Vector2) -> Vector2:
	var far_x := 60.0 if home.x > 320.0 else 580.0
	return Vector2(far_x, home.y)


## 击飞玩家到目标点并等落地（击飞本身见 player.gd 的 fly_to）
func _fly_player_and_wait(target: Vector2) -> void:
	if player.global_position.distance_to(target) < NEAR_DIST:
		return
	player.fly_to(target)
	while player.is_flying():
		await player.fly_finished


## 选这一回合要打的回合组：轮换到下一个还有得放的回合组。
## 循环模式多一条老规矩：开头那一段的站位离玩家太近（<loop_skip_dist）就先跳过去。
## 一个回合组都没得放（全是放完的一次性段）就返回 false。
func _prepare_round() -> bool:
	var total := enemy.round_count()
	var pick := -1

	for _i in total:
		_round_index = (_round_index + 1) % total
		# 只用一次的回合组：本场已经被选中过就跳过，不再参与轮换
		if enemy.round_once(_round_index) and _spent_rounds.has(_round_index):
			continue
		var candidate := enemy.round_modules(_round_index)
		var step := _playable_step(candidate, 0)
		if step < 0:
			continue
		# 按回合模式：loop 回合开头站位离玩家太近就先跳过去；chase 回合不跳
		var candidate_mode := enemy.round_mode(_round_index)
		if candidate_mode == "loop":
			var home := enemy.module_pos(_module_of(candidate, step))
			if player.global_position.distance_to(home) <= loop_skip_dist:
				continue
		pick = _round_index
		_round = candidate
		_round_step = step
		_round_mode = Mode.CHASE if candidate_mode == "chase" else Mode.LOOP
		break

	if pick < 0:
		return false

	if enemy.round_once(pick):
		_spent_rounds[pick] = true
	_module_index = _module_of(_round, _round_step)
	ui.show_message("躲开弹幕，冲到敌人面前！　回合 %d · 第 %d / %d 段"
		% [_round_index + 1, _round_step + 1, _round.size()])
	return true


## 这个回合组里已经没得放了：换下一个还有得放的回合组（没有就返回 false）。
func _switch_round() -> bool:
	var total := enemy.round_count()
	for _i in total:
		_round_index = (_round_index + 1) % total
		if enemy.round_once(_round_index) and _spent_rounds.has(_round_index):
			continue
		var candidate := enemy.round_modules(_round_index)
		var step := _playable_step(candidate, 0)
		if step < 0:
			continue
		_round = candidate
		_round_step = step
		_round_mode = Mode.CHASE if enemy.round_mode(_round_index) == "chase" else Mode.LOOP
		if enemy.round_once(_round_index):
			_spent_rounds[_round_index] = true
		return true
	return false


## 回合组里从 from 开始往后找下一个还能放的段（走到头绕回开头）；一个都没有返回 -1。
## 放完的一次性段不再放；追猎模式下这一回合已经抓到的段也不再放。
func _playable_step(round_list: Array, from: int) -> int:
	var n := round_list.size()
	for k in n:
		var i := (from + k) % n
		var idx := _module_of(round_list, i)
		if not _spent_once.has(idx) and not _caught.has(idx):
			return i
	return -1


## 开始放第 _module_index 段
func _begin_module() -> void:
	if enemy.module_once(_module_index):
		_spent_once[_module_index] = true
	enemy.start_module(enemy.module_script(_module_index), enemy.module_pos(_module_index))


## 每帧检查：玩家冲到了吗？
func _tick_enemy_turn(_delta: float) -> void:
	if _ending_turn or player.is_flying():
		return                                   # 正在等落地 / 收尾，不做判定
	if enemy.reach_lock > 0.0:
		return                                   # 换边后的短暂保护期
	if player.global_position.distance_to(enemy.global_position) >= reach_dist:
		return

	# 冲到了
	if _round_mode == Mode.CHASE:
		_on_caught()                             # 追猎：移位，进下一段
	else:
		_end_enemy_turn()                        # 循环：直接换你出手


## 追猎模式：抓到一次 → 进本回合的下一段；本回合的段都抓到了才轮到你。
## 注意：抓到的那一刻**不碎裂、不清空** —— 已经在飞的子弹继续飞，
## 弹幕只在"进入 QTE（敌方回合真正结束）"时才破裂。
func _on_caught() -> void:
	enemy.stop_attack()
	_caught[_module_index] = true

	var next := _chase_next_step(_round, _round_step + 1)
	if next < 0:
		_end_enemy_turn()
		return

	_enter_step(next)
	ui.show_message("抓到！它移位了 —— 第 %d / %d 段" % [_round_step + 1, _round.size()])


## 追猎：从 from 往后找下一段（不绕回；已经放过的段不会再放）。没有返回 -1。
func _chase_next_step(round_list: Array, from: int) -> int:
	for i in range(from, round_list.size()):
		var idx := _module_of(round_list, i)
		if _spent_once.has(idx):
			continue
		return i
	return -1


## 追猎没抓到这一段：回退到这一段开始前 —— 击飞回这段开始时玩家站的位置，同一段从头重放。
## 不换下一段、也不清空本轮已经抓到过的段。
func _retry_chase_segment() -> void:
	enemy.stop_attack()
	_turn_serial += 1
	var serial := _turn_serial
	player.can_move = false
	ui.show_message("没抓到 —— 回到这一段开始的位置，再来一次！")
	await _fly_player_and_wait(_segment_start_pos)
	if serial != _turn_serial or state != State.ENEMY_TURN:
		return
	player.can_move = true
	_begin_module()


## 取回合组里第 step 个"段下标"，顺便防止 rounds 里写错数字导致越界
func _module_of(round_list: Array, step: int) -> int:
	var raw := int(round_list[step])
	var safe := clampi(raw, 0, enemy.module_count() - 1)
	if raw != safe:
		push_warning("rounds 里写了不存在的段下标 %d（只有 %d 段），已临时当成 %d"
			% [raw, enemy.module_count(), safe])
	return safe


## 切到回合组里的第 step 段并开打。
## 同一段原地重放：玩家留在现在的位置。
## 换段：只有这一段写了 player_spawn 才把玩家击飞过去（等落地）—— 没写就留在原地，
## 所以循环模式重复时玩家可以保留自己已经抵达的位置。
func _enter_step(step: int) -> void:
	var idx := _module_of(_round, step)
	_round_step = step
	if idx == _module_index:
		_segment_start_pos = player.global_position
		_begin_module()
		return

	_module_index = idx
	_enemy_home = enemy.module_pos(idx)
	if enemy.module_has_spawn(idx):
		_turn_serial += 1
		var serial := _turn_serial
		await _fly_player_and_wait(enemy.module_spawn(idx))
		if serial != _turn_serial or state != State.ENEMY_TURN:
			return
	_segment_start_pos = player.global_position
	_begin_module()


## 一段剧本放完了，但玩家还没冲到
func _on_module_finished() -> void:
	if state != State.ENEMY_TURN or _ending_turn:
		return

	# 正在被击飞 / 等落位：这一段已经停了，落地后由对应流程继续
	if player.is_flying():
		return

	# 恰好在这一帧冲到了，交给 _tick_enemy_turn 处理
	if player.global_position.distance_to(enemy.global_position) < reach_dist:
		return

	# 同样不清空弹幕：让已经在飞的子弹飞完（它们自己有 4 秒寿命）

	if _round_mode == Mode.CHASE:
		# 追猎：这一段放完还没抓到 → 回退到这一段开始前（同一段从头重放）
		_retry_chase_segment()
		return

	# 循环：没抓到 → 这一组里（除用过的一次性段）绕回开头接着重复
	var was_once := enemy.module_once(_module_index)
	var next := _playable_step(_round, _round_step + 1)

	if next < 0:
		# 这个回合组没得放了：换下一个还有得放的回合组，一个都没有才轮到你
		if not _switch_round():
			_end_enemy_turn("它没新招了 —— 轮到你！")
			return
		_enter_step(_round_step)
		ui.show_message("这一段只放一次 —— 换到回合 %d · 第 %d / %d 段"
			% [_round_index + 1, _round_step + 1, _round.size()])
		return

	var same := _module_of(_round, next) == _module_index
	_enter_step(next)
	if same:
		# 回合组里只剩这一段了：原地重来，玩家留在现在的位置
		ui.show_message("没冲过去 —— 再来一遍")
		return

	if was_once:
		ui.show_message("这一段只放一次 —— 换到第 %d / %d 段" % [_round_step + 1, _round.size()])
	else:
		ui.show_message("这一段放完了 —— 换到第 %d / %d 段" % [_round_step + 1, _round.size()])


func _end_enemy_turn(intro: String = "") -> void:
	if state != State.ENEMY_TURN or _ending_turn:
		return

	_ending_turn = true
	_turn_serial += 1
	var serial := _turn_serial
	enemy.stop_attack()
	player.can_move = false

	# 玩家还在被击飞途中 → 等落地再进 QTE（弹幕在落地那一刻碎）
	if player.is_flying():
		await player.fly_finished
		if serial != _turn_serial or state != State.ENEMY_TURN:
			return

	_shatter_bullets()          # 进入 QTE（敌方回合结束）→ 场上子弹破裂
	_start_player_turn(intro)


# ============================================================
#  闪现：冲刺穿过可闪现弹幕 → 瞬移到敌人面前进 QTE
# ============================================================

## 子弹在物理回调里通知玩家 → 玩家发信号 → 这里推迟一帧再处理
## （别在物理回调里直接改状态 / 传送）
## 破盾放在信号回调里同步做：万一同一帧里玩家已经贴到敌人（<reach_dist），
## "冲到"会先结束敌方回合，推迟的处理会被 state 检查挡掉 —— 盾至少要先破。
func _on_player_flash() -> void:
	if state != State.ENEMY_TURN:
		return
	_flash_broke_shield = enemy.is_shielded()
	if _flash_broke_shield:
		enemy.break_shield()
	call_deferred("_do_player_flash")


func _do_player_flash() -> void:
	if state != State.ENEMY_TURN or _ending_turn:
		return
	if not is_instance_valid(player) or not is_instance_valid(enemy):
		return

	var broke := _flash_broke_shield
	_flash_broke_shield = false

	# 击飞的起点炸一下
	Fx.burst(player.global_position, Color(0.6, 0.95, 1.0), 14, 120.0, 2.0, 0.4)
	Sfx.play("ok")

	# 闪现的奖励：击飞到敌人面前（普通靠近触发 QTE 则保持原地）
	# 击飞要花时间 → 等落地再进 QTE，免得 QTE 在飞行途中开始
	_turn_serial += 1
	var serial := _turn_serial
	player.can_move = false
	var target := _beside_enemy_pos()
	player.set_facing_left(target.x > enemy.global_position.x)   # 面朝敌人
	await _fly_player_and_wait(target)
	if serial != _turn_serial or state != State.ENEMY_TURN:
		return

	var msg := "闪现！穿过蓄力弹幕，直接到敌人面前"
	if broke:
		msg = "闪现破盾！直接到敌人面前"
	_end_enemy_turn(msg)


func _on_shield_changed(on: bool) -> void:
	if state == State.OVER:
		return
	if on:
		ui.show_message("敌人获得护盾！闪现穿弹，或 QTE 全中（%d 次）才能破盾+伤害" % seq_len)
	else:
		ui.show_message("护盾破碎！")


## 把场上所有子弹"打碎"（带碎片动画），用于"抓到敌人"的瞬间
func _shatter_bullets() -> void:
	for child in bullets.get_children():
		if child.has_method("shatter"):
			child.call("shatter")
		else:
			child.queue_free()


## 直接清空（死了/结束了，不需要效果）
func _clear_bullets() -> void:
	for bullet in bullets.get_children():
		bullet.queue_free()


# ============================================================
#  结束
# ============================================================

func _on_player_died() -> void:
	state = State.OVER
	enemy.stop_attack()
	player.can_move = false
	_clear_bullets()
	ui.set_cue("")
	ui.show_message("你被打倒了……")
	Music.stop_music()                    # 战斗结束 → 战斗曲淡出停掉（结算/选敌界面没有 BGM）

	if skip_result_screen:
		return
	await get_tree().create_timer(1.4).timeout
	Game.go_to_result(false, 0)           # 输了 → 结算界面（回车后回地图，下场满血）


func _on_enemy_died() -> void:
	state = State.OVER
	enemy.stop_attack()
	player.can_move = false
	_shatter_bullets()                    # 赢了也让剩下的子弹碎掉，收尾好看
	ui.set_cue("")
	ui.show_message("胜利！")
	Music.stop_music()                    # 战斗结束 → 战斗曲淡出停掉（结算/选敌界面没有 BGM）

	if skip_result_screen:
		return
	await get_tree().create_timer(1.4).timeout
	Game.go_to_result(true, player.hp)    # 赢了 → 结算界面（剩余 HP 只给结果页看，不带进下一场）


func _unhandled_input(event: InputEvent) -> void:
	if state == State.OVER and event.is_action_pressed("restart"):
		get_tree().reload_current_scene()
		return

	# 敌方回合按 F 吃一份食物（其他时候按了没反应）
	if state == State.ENEMY_TURN and event.is_action_pressed("use_food"):
		_try_eat()
