extends Node2D
## 战斗流程：敌方先手（弹幕剧本）→ 我方回合（贴身 QTE）
##
## 敌方回合的规则：
##   敌人按 enemy.gd 里的 SCRIPT 打一整套弹幕。
##   玩家要在这一套打完之前冲到敌人面前。
##   如果整套打完了玩家还没到 → 敌人回原位、玩家弹回起点、整套重来。

const DIRS := ["up", "down", "left", "right"]
const ACTION := {
	"up": "arrow_up",
	"down": "arrow_down",
	"left": "arrow_left",
	"right": "arrow_right",
}

const SEQ_LEN := 4
const CUE_TIME := 0.9
const GAP_TIME := 0.15
const BASE_DAMAGE := 16
const MIN_RATIO := 0.2
const REACH_DIST := 72.0
const BESIDE_GAP := 80.0

enum State { PLAYER_TURN, RESULT, ENEMY_TURN, OVER }

var state := State.PLAYER_TURN
var sequence: Array = []
var step := 0
var hits := 0

var cue_phase := "gap"
var cue_timer := 0.0
var result_timer := 0.0

var _enemy_home := Vector2.ZERO
var _player_start := Vector2.ZERO

@onready var player: BattlePlayer = $Player
@onready var enemy: BattleEnemy = $Enemy
@onready var ui: BattleUI = $UI
@onready var bullets: Node2D = $Bullets


func _ready() -> void:
	player.died.connect(_on_player_died)
	enemy.died.connect(_on_enemy_died)
	enemy.set_finished.connect(_on_set_finished)
	enemy.bullet_container = bullets
	player.can_move = false
	_refresh_hp()

	# 敌方必然是首先行动
	_start_enemy_turn()


func _process(delta: float) -> void:
	_refresh_hp()

	match state:
		State.PLAYER_TURN:
			_tick_player_turn(delta)
		State.RESULT:
			result_timer -= delta
			if result_timer <= 0.0:
				_start_enemy_turn()
		State.ENEMY_TURN:
			_tick_enemy_turn(delta)


func _refresh_hp() -> void:
	ui.set_hp(player.hp, player.max_hp, enemy.hp, enemy.max_hp)


# ---------------- 我方回合 ----------------

func _start_player_turn() -> void:
	if state == State.OVER:
		return

	state = State.PLAYER_TURN

	sequence.clear()
	for i in SEQ_LEN:
		sequence.append(DIRS[randi() % DIRS.size()])

	step = 0
	hits = 0
	cue_phase = "gap"
	cue_timer = 0.35

	player.can_move = false
	_place_beside_enemy()
	ui.show_message("跟着亮光，按方向键！")


func _place_beside_enemy() -> void:
	var side := -1.0
	if enemy.global_position.x < 320.0:
		side = 1.0

	player.teleport_to(enemy.global_position + Vector2(BESIDE_GAP * side, 0))
	player.set_facing_left(side > 0.0)


func _tick_player_turn(delta: float) -> void:
	cue_timer -= delta

	if cue_phase == "gap":
		if cue_timer <= 0.0:
			cue_phase = "show"
			cue_timer = CUE_TIME
			ui.set_cue(sequence[step])
		return

	if cue_phase != "show":
		return

	for dir in DIRS:
		if Input.is_action_just_pressed(ACTION[dir]):
			_answer(dir == sequence[step])
			return

	if cue_timer <= 0.0:
		_answer(false)


func _answer(ok: bool) -> void:
	if ok:
		hits += 1
		player.play_attack()
		enemy.play_guard()
		ui.set_cue("")
	else:
		player.play_miss()
		ui.set_cue("wrong")

	step += 1

	if step >= SEQ_LEN:
		_finish_attack()
	else:
		cue_phase = "gap"
		cue_timer = GAP_TIME


func _finish_attack() -> void:
	var ratio := float(hits) / float(SEQ_LEN)
	var damage := int(round(BASE_DAMAGE * (MIN_RATIO + (1.0 - MIN_RATIO) * ratio)))

	enemy.take_damage(damage)
	enemy.play_break()

	ui.set_cue("")
	ui.show_message("命中 %d / %d　→　造成 %d 点伤害" % [hits, SEQ_LEN, damage])

	state = State.RESULT
	result_timer = 1.6


# ---------------- 敌方回合 ----------------

func _start_enemy_turn() -> void:
	if state == State.OVER:
		return

	state = State.ENEMY_TURN

	# 记住这一套的"原点"：重播时敌人和玩家都回到这里
	_enemy_home = enemy.global_position
	var far_x := 60.0 if enemy.global_position.x > 320.0 else 580.0
	_player_start = Vector2(far_x, enemy.global_position.y)

	player.teleport_to(_player_start)
	player.can_move = true

	enemy.start_attack()
	ui.show_message("躲开弹幕，冲到敌人面前！")


func _tick_enemy_turn(_delta: float) -> void:
	# 只看"有没有冲到"，没有时间限制 —— 打不完就整套重来
	if enemy.reach_lock <= 0.0:
		if player.global_position.distance_to(enemy.global_position) < REACH_DIST:
			_end_enemy_turn()


func _end_enemy_turn() -> void:
	if state != State.ENEMY_TURN:
		return

	enemy.stop_attack()
	player.can_move = false
	_clear_bullets()
	_start_player_turn()


## 一套行为打完了，但玩家还没冲到 → 弹回起点，整套重来
func _on_set_finished() -> void:
	if state != State.ENEMY_TURN:
		return

	# 刚好在这一帧冲到了，就交给 _tick_enemy_turn 收尾
	if player.global_position.distance_to(enemy.global_position) < REACH_DIST:
		return

	_clear_bullets()

	# 敌人回原位、玩家回起点 —— 保证每一遍都一模一样
	enemy.global_position = _enemy_home
	enemy.start_attack()
	player.teleport_to(_player_start)

	ui.show_message("没冲过去 —— 弹回起点，重来一遍")
	await get_tree().create_timer(1.2).timeout
	if state == State.ENEMY_TURN:
		ui.show_message("躲开弹幕，冲到敌人面前！")


func _clear_bullets() -> void:
	for b in bullets.get_children():
		b.queue_free()


# ---------------- 结束 ----------------

func _on_player_died() -> void:
	state = State.OVER
	enemy.stop_attack()
	player.can_move = false
	ui.set_cue("")
	ui.show_message("你被打倒了 —— 按 R 重来")


func _on_enemy_died() -> void:
	state = State.OVER
	enemy.stop_attack()
	player.can_move = false
	_clear_bullets()
	ui.set_cue("")
	ui.show_message("胜利！按 R 再来一次")


func _unhandled_input(event: InputEvent) -> void:
	if state == State.OVER and event.is_action_pressed("restart"):
		get_tree().reload_current_scene()
