class_name BattleUI
extends CanvasLayer
## 战斗界面：两侧血条、四面亮光、中央提示

@onready var enemy_bar: ProgressBar = $EnemyHP
@onready var player_bar: ProgressBar = $PlayerHP
@onready var message: Label = $Message

@onready var cue_top: ColorRect = $CueTop
@onready var cue_bottom: ColorRect = $CueBottom
@onready var cue_left: ColorRect = $CueLeft
@onready var cue_right: ColorRect = $CueRight

const DIM := Color(0.16, 0.19, 0.28, 1)
const BRIGHT := Color(1.0, 0.95, 0.55, 1)
const WRONG := Color(1.0, 0.35, 0.35, 1)


func _ready() -> void:
	set_cue("")


func set_hp(player_hp: int, player_max: int, enemy_hp: int, enemy_max: int) -> void:
	player_bar.max_value = player_max
	player_bar.value = player_hp
	enemy_bar.max_value = enemy_max
	enemy_bar.value = enemy_hp


func show_message(text: String) -> void:
	message.text = text


func set_cue(dir: String) -> void:
	if dir == "wrong":
		cue_top.color = WRONG
		cue_bottom.color = WRONG
		cue_left.color = WRONG
		cue_right.color = WRONG
		return

	cue_top.color = BRIGHT if dir == "up" else DIM
	cue_bottom.color = BRIGHT if dir == "down" else DIM
	cue_left.color = BRIGHT if dir == "left" else DIM
	cue_right.color = BRIGHT if dir == "right" else DIM
