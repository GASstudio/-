extends CharacterBody2D
## ============================================================
## 探索场景里的玩家（半俯视角）
## ============================================================
## 半俯的三条规矩（这里全用上了）：
##   1. 人物**永远站直**，不跟着移动方向旋转 —— 只做左右翻面
##   2. 节点原点在**脚底**，贴图往上偏移，这样 y 排序才正确
##   3. 脚下一块**阴影**，人看起来才"站在地上"而不是飘着
## ============================================================

const SPEED := 150.0

## 贴图相对脚底的偏移（贴图是 32×48，中心对齐，所以往上挪一半多）
const SPRITE_OFFSET_Y := -14.0

@onready var sprite: Sprite2D = $Sprite2D


func _ready() -> void:
	add_to_group("player")


func _physics_process(_delta: float) -> void:
	# 八方向移动，先归一化再乘速度，斜着走才不会更快
	var dir := Vector2(
		Input.get_axis("move_left", "move_right"),
		Input.get_axis("move_up", "move_down")
	).normalized()

	velocity = dir * SPEED
	move_and_slide()

	# 只翻面，不旋转
	if dir.x < -0.1:
		sprite.flip_h = true
	elif dir.x > 0.1:
		sprite.flip_h = false

	# 走路时轻微上下起伏，让人一眼看出"在动"
	if dir.length() > 0.1:
		sprite.position.y = SPRITE_OFFSET_Y + sin(Time.get_ticks_msec() / 90.0) * 1.5
	else:
		sprite.position.y = SPRITE_OFFSET_Y
