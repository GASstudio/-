extends Node2D
## ============================================================
## 战斗总导演：回合流程、QTE 判定、伤害结算、站位
## ============================================================
## 它是唯一知道"现在轮到谁"的地方。玩家和敌人都只是被它指挥的演员。
##
## 一回合的完整流程：
##
##   敌方回合（敌人放弹幕，你要冲过去）
##        ├─ 冲到了 → 轮到你
##        └─ 没冲到 → 按模式决定怎么重来（见下面 Mode）
##   我方回合（QTE：先看光，再按顺序）
##        └─ 4 个方向按完 → 结算伤害 → 停 1.6 秒 → 回到敌方回合
##
## 两种模式（改 mode 这一行切换）：
##   LOOP  普通战斗 —— 一个敌方回合只打一套；没冲到就原地重放，你位置不倒退；
##         你出手结束后，敌人换到下一个站位。
##   CHASE Boss 战 —— 一个敌方回合连续打完全部段；每抓到一次敌人就移位进下一段；
##         没抓到就退回本回合起点重来；所有段都抓到才轮到你。
## ============================================================

enum Mode {
	LOOP,    ## 循环：一个回合一套，敌人每回合换位，失败不倒退
	CHASE,   ## 追猎：一个回合打完全部段，抓到才换段，失败退回起点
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

## 离敌人多近算"冲到了"
const REACH_DIST := 72.0
## 我方回合时，站得离敌人多远
const BESIDE_GAP := 80.0
## 循环模式换站位时，如果新位置离玩家小于这个距离就跳过它
const LOOP_SKIP_DIST := 180.0
## 伤害结算后停多久
const RESULT_TIME := 1.6
const BREAK_PAUSE := 0.9        ## 破防后额外停顿，让破防帧看清楚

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

# 敌方回合
var _module_index := 0        ## 当前在放第几段
var _loop_index := -1         ## 循环模式：上一次用了哪一段
var _route: Array = []        ## 追猎模式：这一回合要依次经过哪些段
var _route_step := 0          ## 走到路线的第几个了
var _route_index := -1        ## 上一次用了哪条路线（用来轮换）
var _enemy_home := Vector2.ZERO

## 用 F6 单独跑某个战斗场景时，按场景根节点名字去挑敌人数据。
## （正常流程从地图进来时 Game.current_enemy_id 有值，用不到这个表）
const DEBUG_ENEMY_BY_SCENE := {
	"Battle": "slime_a",
	"BattleCover": "slime_c",
	"BattleBoss": "boss",
}

@onready var player: BattlePlayer = $Player
@onready var enemy: BattleEnemy = $Enemy
@onready var ui: BattleUI = $UI
@onready var bullets: Node2D = $Bullets


# ============================================================
#  生命周期
# ============================================================

func _ready() -> void:
	player.died.connect(_on_player_died)
	enemy.died.connect(_on_enemy_died)
	enemy.module_finished.connect(_on_module_finished)

	enemy.bullet_container = bullets      # 子弹统一挂在这个节点下，方便一次性清干净

	# 按 id 载入这个敌人的血量 / 模式 / 弹幕数据（数据都在 enemy.gd 的 ENEMY_DATA 里）
	var enemy_id := Game.current_enemy_id
	if enemy_id == "":
		# 用 F6 直接跑战斗场景时没有"正在打谁"，就按场景名字兜底
		enemy_id = str(DEBUG_ENEMY_BY_SCENE.get(name, BattleEnemy.DEFAULT_ENEMY))
	enemy.load_enemy(enemy_id)
	mode = Mode.CHASE if enemy.mode_name == "chase" else Mode.LOOP

	# 血量只有一个来源：Game.MAX_HP（game.gd）和存档里的 player_hp
	player.max_hp = Game.MAX_HP
	player.hp = clampi(Game.player_hp, 1, player.max_hp)

	player.can_move = false
	_refresh_ui()

	Music.play_music("battle")

	_start_enemy_turn()                   # 敌方必然先行动


func _process(delta: float) -> void:
	_refresh_ui()

	match state:
		State.PLAYER_TURN:
			_tick_player_turn(delta)
		State.RESULT:
			result_timer -= delta
			if result_timer <= 0.0:
				_start_enemy_turn()
		State.ENEMY_TURN:
			_tick_enemy_turn(delta)


## 血条和道具数是每帧刷新的（轮询比到处发信号省事，也不容易漏）
func _refresh_ui() -> void:
	ui.set_hp(player.hp, player.max_hp, enemy.hp, enemy.max_hp)
	ui.set_items(player.dash_count)


# ============================================================
#  我方回合：QTE（先放光，后输入）
# ============================================================

func _start_player_turn() -> void:
	if state == State.OVER:
		return

	state = State.PLAYER_TURN

	# 随机生成这一轮的正确顺序
	sequence.clear()
	for i in SEQ_LEN:
		sequence.append(DIRS[randi() % DIRS.size()])

	step = 0
	hits = 0

	# 先进入"放光"阶段（这段完全不接受输入）
	cue_phase = "preview"
	cue_timer = PREVIEW_LEAD
	preview_index = 0
	preview_lit = false
	flash_timer = 0.0
	ui.set_cue("")

	player.can_move = false
	_place_beside_enemy()

	# 新回合：双方都回到自己的待机 / 防御姿势
	player.reset_pose()
	enemy.reset_pose()

	ui.show_message("记住亮光的顺序！")


## 把玩家摆到敌人旁边（敌人在左就往右站，反之亦然）
func _place_beside_enemy() -> void:
	var side := -1.0
	if enemy.global_position.x < 320.0:
		side = 1.0

	player.teleport_to(enemy.global_position + Vector2(BESIDE_GAP * side, 0))
	player.set_facing_left(side > 0.0)      # 面朝敌人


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
		cue_timer = PREVIEW_GAP
		return

	# 灭的间隔也过了 → 要么亮下一个，要么全部放完
	if preview_index >= SEQ_LEN:
		_start_input_phase()
		return

	preview_lit = true
	ui.set_cue(sequence[preview_index])
	# 每个方向一个音高：上最高、下最低，方便用耳朵记顺序
	# 用 play_cue：新的提示音会打断旧的，保证一次只响一个
	Sfx.play_cue("cue_" + str(sequence[preview_index]), -8.0)
	cue_timer = PREVIEW_LIGHT


func _start_input_phase() -> void:
	cue_phase = "input"
	input_timer = SEQ_LEN * INPUT_TIME_PER_KEY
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

	if step >= SEQ_LEN:
		_finish_attack()


## 结算伤害：命中越多打得越狠，但至少有 20% 保底
func _finish_attack() -> void:
	var damage := _damage_for(hits)
	var perfect := hits >= SEQ_LEN

	enemy.take_damage(damage)

	if perfect:
		enemy.play_broken()           # 四拍全对 → 破防姿势 + 黄光 + 抖动
		ui.show_message("破防！命中 %d / %d　→　造成 %d 点伤害" % [hits, SEQ_LEN, damage])
	else:
		enemy.play_hit()              # 没破防 → 只有受击表现
		ui.show_message("命中 %d / %d　→　造成 %d 点伤害" % [hits, SEQ_LEN, damage])

	Sfx.play("hit")
	ui.set_cue("")

	state = State.RESULT
	# 破防时多停顿一会，让"破防帧"看清楚
	result_timer = RESULT_TIME + (BREAK_PAUSE if perfect else 0.0)


func _damage_for(hit_count: int) -> int:
	var ratio := float(hit_count) / float(SEQ_LEN)
	var multiplier := MIN_RATIO + (1.0 - MIN_RATIO) * ratio
	return int(round(BASE_DAMAGE * multiplier))


# ============================================================
#  敌方回合
# ============================================================

func _start_enemy_turn() -> void:
	if state == State.OVER:
		return

	state = State.ENEMY_TURN

	# 敌我双方都恢复默认姿势（破防帧 / QTE 帧在这里退场）
	player.reset_pose()
	enemy.reset_pose()

	# ① 决定这一回合用哪一段 / 哪条路线
	if mode == Mode.CHASE:
		_prepare_chase_route()
	else:
		_prepare_loop_module()

	_enemy_home = enemy.module_pos(_module_index)

	# ② 按剧本里设定的策略，处理玩家位置
	_place_player_before_turn()

	player.can_move = true
	_begin_module()


## 按 enemy.gd 里的 after_player_turn 决定玩家怎么处理：
##   "player_reset" → 送到远处起点
##   "boss_swap"    → 原地不动（但 boss 贴脸时兜底送走）
func _place_player_before_turn() -> void:
	if enemy.after_player_turn == "player_reset":
		_send_player_to_far_side()
		return

	# boss_swap：玩家原地不动
	# 兜底：boss 正好落在玩家旁边 → 还是把人送走，否则开局就"冲到了"
	if player.global_position.distance_to(_enemy_home) < LOOP_SKIP_DIST:
		_send_player_to_far_side()


## 把玩家送到"离敌人最远的那一边"（只在这里判断一次，之后不管）
func _send_player_to_far_side() -> void:
	var far_x := 60.0 if _enemy_home.x > 320.0 else 580.0
	player.teleport_to(Vector2(far_x, _enemy_home.y))


## 追猎：换下一条路线，从路线的第一段开始
func _prepare_chase_route() -> void:
	_route_index = (_route_index + 1) % enemy.route_count()
	_route = enemy.route(_route_index)
	_route_step = 0
	_module_index = _module_of_route(0)

	ui.show_message("躲开弹幕，冲到敌人面前！　第 1 / %d 段" % _route.size())


## 循环：换到下一个站位（离玩家太近的会跳过）
func _prepare_loop_module() -> void:
	_choose_loop_module()
	ui.show_message("敌人转移到另一侧 —— 再冲一次！")


## 轮转到下一个站位。如果那个位置离玩家太近（<180），就再往后跳一个。
func _choose_loop_module() -> void:
	var total := enemy.module_count()

	for _i in total:
		_loop_index = (_loop_index + 1) % total
		if player.global_position.distance_to(enemy.module_pos(_loop_index)) > LOOP_SKIP_DIST:
			break

	_module_index = _loop_index


## 开始放第 _module_index 段
func _begin_module() -> void:
	enemy.start_module(enemy.module_script(_module_index), enemy.module_pos(_module_index))


## 每帧检查：玩家冲到了吗？
func _tick_enemy_turn(_delta: float) -> void:
	if enemy.reach_lock > 0.0:
		return                                   # 换边后的短暂保护期
	if player.global_position.distance_to(enemy.global_position) >= REACH_DIST:
		return

	# 冲到了
	if mode == Mode.CHASE:
		_advance_module()                        # 追猎：移位，进下一段
	else:
		_end_enemy_turn()                        # 循环：直接换你出手


## 追猎模式：抓到一次 → 沿路线走到下一段；路线走完就结束敌方回合
## 注意：抓到的那一刻**不碎裂、不清空** —— 已经在飞的子弹继续飞，
## 弹幕只在"进入 QTE（敌方回合真正结束）"时才破裂。
func _advance_module() -> void:
	enemy.stop_attack()

	_route_step += 1

	if _route_step >= _route.size():
		_end_enemy_turn()
		return

	_module_index = _module_of_route(_route_step)
	_begin_module()
	ui.show_message("抓到！它移位了 —— 第 %d / %d 段" % [_route_step + 1, _route.size()])


## 取路线里第 step 个"模块下标"，顺便防止 ROUTES 里写错数字导致越界
func _module_of_route(step: int) -> int:
	var raw := int(_route[step])
	var safe := clampi(raw, 0, enemy.module_count() - 1)
	if raw != safe:
		push_warning("ROUTES 里写了不存在的模块下标 %d（只有 %d 段），已临时当成 %d"
			% [raw, enemy.module_count(), safe])
	return safe


## 一段剧本放完了，但玩家还没冲到
func _on_module_finished() -> void:
	if state != State.ENEMY_TURN:
		return

	# 恰好在这一帧冲到了，交给 _tick_enemy_turn 处理
	if player.global_position.distance_to(enemy.global_position) < REACH_DIST:
		return

	# 同样不清空弹幕：让已经在飞的子弹飞完（它们自己有 4 秒寿命）

	if mode == Mode.CHASE:
		# 追猎：这一段没抓到 → 原地重来。
		# 玩家**留在自己现在的位置**，不再被拉回回合起点
		# （拉回去会出现"起点正好在敌人旁边 → 立刻算冲到了"的 bug）
		_begin_module()
		ui.show_message("没抓到 —— 这一段重来")
		return

	# 循环：敌人原地重复这一套，你跑到哪就留在哪
	_begin_module()
	ui.show_message("没冲过去 —— 再来一遍")


func _end_enemy_turn() -> void:
	if state != State.ENEMY_TURN:
		return

	enemy.stop_attack()
	player.can_move = false
	_shatter_bullets()          # 进入 QTE（敌方回合结束）→ 场上子弹破裂
	_start_player_turn()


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

	if skip_result_screen:
		return
	await get_tree().create_timer(1.4).timeout
	Game.go_to_result(false, 0)           # 输了 → 结算界面（回车后回地图，血回满）


func _on_enemy_died() -> void:
	state = State.OVER
	enemy.stop_attack()
	player.can_move = false
	_shatter_bullets()                    # 赢了也让剩下的子弹碎掉，收尾好看
	ui.set_cue("")
	ui.show_message("胜利！")

	if skip_result_screen:
		return
	await get_tree().create_timer(1.4).timeout
	Game.go_to_result(true, player.hp)    # 赢了 → 结算界面（回车后回地图，血带走）


func _unhandled_input(event: InputEvent) -> void:
	if state == State.OVER and event.is_action_pressed("restart"):
		get_tree().reload_current_scene()
