extends Area2D
## ============================================================
## 高台：一个"能站上去"的区域
## ============================================================
## 为什么用 Area2D 而不是 StaticBody2D？
##   因为台子**不该挡住玩家走路** —— 玩家要能直接走上去，
##   只是视觉上被"抬高"了。所以它只做两件事：
##
##   1. 玩家进来 → 告诉他"你现在在台上"（elevation = 1）
##      玩家出去 → 告诉他"回到地面"（elevation = 0）
##
##   2. 贴地飞的子弹撞进来 → 直接删掉（撞在台子侧面上）
##      高飞子弹（elevation = 1）不受影响，会从上面飞过去
##
## 场景里的配置：
##   collision_layer = 0
##   collision_mask  = 10   ← 玩家(2) + 子弹(8)，两个都要检测
## ============================================================

func _ready() -> void:
	body_entered.connect(_on_body_entered)
	body_exited.connect(_on_body_exited)
	area_entered.connect(_on_area_entered)


## 子弹撞进来：只挡贴地的那种
func _on_area_entered(area: Area2D) -> void:
	var bullet_elevation: Variant = area.get("elevation")
	if bullet_elevation is int and bullet_elevation == 0:
		area.queue_free()


## 有人走进台子范围（目前只有玩家）
func _on_body_entered(body: Node2D) -> void:
	var target: Variant = body
	if target.has_method("set_elevation"):
		target.call("set_elevation", 1)


## 有人走出去了
func _on_body_exited(body: Node2D) -> void:
	var target: Variant = body
	if target.has_method("set_elevation"):
		target.call("set_elevation", 0)
