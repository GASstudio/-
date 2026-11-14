extends Area2D
## 高台：站上去 elevation = 1；地面高度的弹会撞在台子侧面消失
##
## 这里用 Area2D 而不是 StaticBody2D，是因为"台子"不该挡住玩家走路 ——
## 玩家要能直接走上去，只是视觉上抬高。

func _ready() -> void:
	body_entered.connect(_on_body_entered)
	body_exited.connect(_on_body_exited)
	area_entered.connect(_on_area_entered)


## 地面高度的弹撞上台子侧面 → 消失
func _on_area_entered(area: Area2D) -> void:
	var e: Variant = area.get("elevation")
	if e is int and e == 0:
		area.queue_free()


func _on_body_entered(body: Node2D) -> void:
	var t: Variant = body
	if t.has_method("set_elevation"):
		t.call("set_elevation", 1)


func _on_body_exited(body: Node2D) -> void:
	var t: Variant = body
	if t.has_method("set_elevation"):
		t.call("set_elevation", 0)
