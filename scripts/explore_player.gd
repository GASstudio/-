extends CharacterBody2D
## ============================================================
## 探索场景里的玩家（半俯视角，四方向）
## ============================================================
## 半俯的三条规矩（这里全用上了）：
##   1. 人物**永远站直**，不跟着移动方向旋转 —— 左右靠 flip_h 翻转
##   2. 节点原点在**脚底**，贴图往上偏移，这样 y 排序才正确
##   3. 脚下一块**阴影**，人看起来才"站在地上"而不是飘着
##
## ------------------------------------------------------------
## 精灵表：assets/hero/explore/explore_sheet.png
## 每帧 48×64，一共 18 帧 = 3 个朝向 × 6 帧
## ------------------------------------------------------------
##   块        帧号      内容
##   朝下      0~5       站立1 / 站立2 / 迈右脚 / 站立1 / 迈左脚 / 站立2
##   朝上      6~11      同上（背面）
##   朝右      12~17     同上（侧面，朝左用 flip_h 镜像）
##
## 每块内部的 6 帧是同一个规律：
##   0、1        = 待机（呼吸）
##   2、3、4、5  = 走路：迈脚A → 站立 → 迈脚B → 站立
## ============================================================

const SPEED := 150.0

## 贴图相对脚底的偏移（贴图 48×64，人物脚底在第 62 行）
const SPRITE_OFFSET_Y := -21.0

# ---- 每块的起始帧号 ----
const BLOCK_DOWN := 0
const BLOCK_UP := 6
const BLOCK_SIDE := 12

# ---- 块内的帧（相对位置，加上块起始帧才是真正的 sprite.frame）----
const FRAMES_IDLE := [0, 1]
const FRAMES_WALK := [2, 3, 4, 5]
const IDLE_FPS := 1.2      ## 待机：衣角左-右交替，约 0.8 秒换一次
const WALK_FPS := 4.5

var _anim_time := 0.0
var _moving := false
var _facing := "down"          ## down / up / side

@onready var sprite: Sprite2D = $Sprite2D


func _ready() -> void:
	add_to_group("player")
	sprite.position.y = SPRITE_OFFSET_Y
	sprite.frame = BLOCK_DOWN + FRAMES_IDLE[0]


func _physics_process(delta: float) -> void:
	# 对话框开着的时候人不能动（键还留在原地，衣角照旧在飘）
	if Dialog.is_open:
		velocity = Vector2.ZERO
		move_and_slide()
		_tick_animation(delta, false)
		return

	# 八方向移动，先归一化再乘速度，斜着走才不会更快
	var dir := Vector2(
		Input.get_axis("move_left", "move_right"),
		Input.get_axis("move_up", "move_down")
	).normalized()

	velocity = dir * SPEED
	move_and_slide()

	var moving := dir.length() > 0.1

	if moving:
		_tick_facing(dir)

	_tick_animation(delta, moving)


## 按移动方向决定用哪套图 + 要不要翻面
## 规则：谁的轴位移大就算朝哪边（斜着走时不会乱抖）
func _tick_facing(dir: Vector2) -> void:
	if absf(dir.x) > absf(dir.y):
		_facing = "side"
		sprite.flip_h = dir.x < 0.0      # 朝左 = 镜像
	else:
		sprite.flip_h = false
		_facing = "up" if dir.y < 0.0 else "down"


func _block_start() -> int:
	match _facing:
		"up":
			return BLOCK_UP
		"side":
			return BLOCK_SIDE
		_:
			return BLOCK_DOWN


## 切换待机 / 走路两套帧
func _tick_animation(delta: float, moving: bool) -> void:
	if moving != _moving:
		_moving = moving
		_anim_time = 0.0        # 状态切换时从第一帧开始，动作才干净

	_anim_time += delta

	var frames: Array = FRAMES_WALK if moving else FRAMES_IDLE
	var fps := WALK_FPS if moving else IDLE_FPS
	var index := int(_anim_time * fps) % frames.size()

	sprite.frame = _block_start() + frames[index]
