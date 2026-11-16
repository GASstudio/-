extends Area2D
## ============================================================
## 一颗子弹：直线飞行、撞到东西就消失
## ============================================================
## 三种子弹（普通 / 穿甲 / 高弹）用的都是**这个脚本**，
## 区别全在场景文件的配置里 —— 这就是"碰撞层"的用法：
##
##   普通弹 bullet.tscn       collision_mask = 18 (玩家2 + 掩体16)  elevation = 0
##   穿甲弹 bullet_pierce.tscn collision_mask = 2  (只有玩家)         elevation = 0
##   高弹   bullet_high.tscn   collision_mask = 2                    elevation = 1
##
##   └─ 掩体在第 5 层（值 16）。mask 里有 16 → 会被掩体挡住；没有 → 直接穿过去。
##
## 高度（elevation）只有 0 和 1 两种：
##   0 = 贴地飞，会被"台子"（platform）挡住
##   1 = 高飞，越过台子，能打到站在台上的人
## ============================================================

# ---------------- 由发射方设置的参数 ----------------
var direction := Vector2.LEFT   ## 飞行方向（单位向量）
var speed := 210.0              ## 速度（像素/秒）
var life := 4.0                 ## 存活时间，防止子弹永远飞
@export var elevation := 0      ## 0 = 贴地，1 = 高飞（必须 @export，场景里才存得住）
@export var shard_color := Color(1.0, 0.85, 0.3)   ## 破裂时碎片的颜色

# ---------------- 内部状态 ----------------
var _dead := false


func _ready() -> void:
	body_entered.connect(_on_body_entered)
	rotation = direction.angle()      # 让贴图朝着飞行方向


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
		# 高度不一样 = 从头顶/脚下过去了，不算命中，子弹继续飞
		var target_elevation: Variant = target.get("elevation")
		if target_elevation is int and target_elevation != elevation:
			return

		target.call("take_damage", 2)

	# 不管是打中玩家还是撞上掩体，子弹都消失
	_dead = true
	queue_free()


## 破裂：玩家抓到敌人时，场上还在飞的子弹用这个"碎掉"，而不是直接消失。
## 立刻停止飞行和判定，炸成几块小碎片飞散。
func shatter() -> void:
	if _dead:
		return

	_dead = true
	set_deferred("monitoring", false)      # 马上失效，不会再打到人

	_spawn_shards()
	queue_free()


func _spawn_shards() -> void:
	var parent := get_parent()
	if parent == null:
		return

	for i in 5:
		var size := randf_range(1.5, 3.0)
		var shard := Polygon2D.new()
		shard.polygon = PackedVector2Array([
			Vector2(-size, -size), Vector2(size, -size),
			Vector2(size, size), Vector2(-size, size),
		])
		shard.color = shard_color
		shard.global_position = global_position
		parent.add_child(shard)

		var dir := Vector2.RIGHT.rotated(randf() * TAU)
		var dist := randf_range(8.0, 24.0)
		var target_pos := global_position + dir * dist

		var tween := shard.create_tween()
		tween.set_parallel(true)
		tween.tween_property(shard, "global_position", target_pos, 0.35)
		tween.tween_property(shard, "rotation", randf_range(-4.0, 4.0), 0.35)
		tween.tween_property(shard, "modulate:a", 0.0, 0.35)
		tween.chain().tween_callback(shard.queue_free)
