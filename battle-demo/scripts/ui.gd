class_name BattleUI
extends CanvasLayer
## ============================================================
## 战斗界面：左上玩家血量 + 食物/冲刺数量，右上敌人血量，
##           四面光带，中央提示
## ============================================================
## 这里**没有任何游戏逻辑**，只有"把数据画出来"。
## 战斗流程去 battle.gd，别往这里加判断。
##
## 布局照手绘草图：
##   血量 20 / 20           敌人血量  40 / 40
##   ▓▓▓▓▓▓▓▓▓▓░░░░          ▓▓▓▓▓▓▓▓▓▓▓▓░
##   食物数量 3  冲刺数量 3
##
## 四个方向的光带就是屏幕四条边：
##   CueTop    上    → "up"
##   CueBottom 下    → "down"
##   CueLeft   左    → "left"
##   CueRight  右    → "right"
## ============================================================

# 光带的三种颜色
const DIM := Color(0.16, 0.19, 0.28, 1)      ## 没亮
const BRIGHT := Color(1.0, 0.95, 0.55, 1)    ## 亮着（暖黄）
const WRONG := Color(1.0, 0.35, 0.35, 1)     ## 按错（红）

## 数量为 0 时数字变淡，"用完了"一眼可见
const EMPTY_ALPHA := 0.35

@onready var enemy_bar: ProgressBar = $EnemyHP
@onready var player_bar: ProgressBar = $PlayerHP
@onready var player_hp_text: Label = $PlayerHPText
@onready var enemy_hp_text: Label = $EnemyHPText
@onready var food_count: Label = $FoodCount
@onready var dash_count: Label = $DashCount
@onready var message: Label = $Message

@onready var cue_top: ColorRect = $CueTop
@onready var cue_bottom: ColorRect = $CueBottom
@onready var cue_left: ColorRect = $CueLeft
@onready var cue_right: ColorRect = $CueRight


func _ready() -> void:
	set_cue("")       # 开局全部熄灭


## 刷新血量：两条血条 + 两段数字
func set_hp(player_hp: int, player_max: int, enemy_hp: int, enemy_max: int) -> void:
	player_bar.max_value = player_max
	player_bar.value = player_hp
	enemy_bar.max_value = enemy_max
	enemy_bar.value = enemy_hp
	player_hp_text.text = "%d / %d" % [player_hp, player_max]
	enemy_hp_text.text = "%d / %d" % [enemy_hp, enemy_max]


## 换中央那行提示
func show_message(text: String) -> void:
	message.text = text


## 冲刺数量（"冲刺数量"后面的数字）
func set_dash(count: int) -> void:
	dash_count.text = str(count)
	dash_count.modulate.a = 1.0 if count > 0 else EMPTY_ALPHA


## 食物数量（占位显示，数据来自 Game.food_count）
func set_food(count: int) -> void:
	food_count.text = str(count)
	food_count.modulate.a = 1.0 if count > 0 else EMPTY_ALPHA


## 点亮指定的边。
##   "up" / "down" / "left" / "right" → 只亮那一条
##   "wrong" → 四条全红
##   ""（空字符串）→ 全部熄灭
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
