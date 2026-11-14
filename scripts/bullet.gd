extends Area2D
## 弹幕：直线飞行，撞到玩家或掩体就消失
##
## elevation：0 = 贴地飞，1 = 高飞
##   - 贴地飞的会被台子挡住
##   - 高飞的能越过台子，打到站在台上的人

var direction := Vector2.LEFT
var speed := 210.0
var life := 4.0
@export var elevation := 0     # 0 = 贴地飞，1 = 高飞（能越过台子）

var _dead := false


func _ready() -> void:
	body_entered.connect(_on_body_entered)
	rotation = direction.angle()


func _physics_process(delta: float) -> void:
	if _dead:
		return

	position += direction * speed * delta
	life -= delta
	if life <= 0.0:
		queue_free()


func _on_body_entered(body: Node) -> void:
	if _dead:
		return

	var target: Variant = body

	if target.has_method("take_damage"):
		# 高度不一致 = 从头顶/脚下过去了，不算命中，子弹继续飞
		var target_elevation: Variant = target.get("elevation")
		if target_elevation is int and target_elevation != elevation:
			return

		target.call("take_damage", 2)

	_dead = true
	queue_free()
