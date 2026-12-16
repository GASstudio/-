extends Area2D
## ============================================================
## 一颗子弹：直线飞行 / 沿手绘折线飞行，撞到东西就消失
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
##
## 轨迹弹（path 动作）仍是这个脚本、仍是普通弹，只是额外带了 path_points：
## 每帧沿折线走到下一段，折线走完后沿最后一段方向继续直飞。
## ============================================================

## 弹幕盒：飞出它就立刻回收（比等 4 秒寿命更省，收尾也干净）
const ArenaScript := preload("res://scripts/arena.gd")

# ---------------- 由发射方设置的参数 ----------------
## 飞行方向（单位向量）；贴图旋转跟着方向走。
## 必须用 setter：发射方是"先 add_child 再 set direction"，
## _ready 执行时 direction 还是默认值，没法在 _ready 里定旋转。
var direction := Vector2.LEFT:
	set(value):
		direction = value
		rotation = direction.angle()
var speed := 210.0              ## 速度（像素/秒）
var life := 4.0                 ## 存活时间，防止子弹永远飞
var damage := 2                 ## 命中伤害（发射方可以改，比如每只敌人不同）
## 可闪现弹：玩家冲刺穿过它时触发闪现（不扣血），见 bullet.gd 的命中判定
var flashable := false
@export var elevation := 0      ## 0 = 贴地，1 = 高飞（必须 @export，场景里才存得住）
@export var shard_color := Color(1.0, 0.85, 0.3)   ## 破裂时碎片的颜色

## 轨迹弹：沿这串世界坐标折线走；空 = 普通直线弹
var path_points := PackedVector2Array()
var _path_index := 0

# ---------------- 内部状态 ----------------
var _dead := false


func _ready() -> void:
	body_entered.connect(_on_body_entered)
	rotation = direction.angle()      # 让贴图朝着飞行方向


func _physics_process(delta: float) -> void:
	if _dead:
		return

	if path_points.size() >= 2:
		_move_along_path(delta)
	else:
		position += direction * speed * delta

	# 飞出弹幕盒 → 立刻回收（不用等寿命兜底）
	if not ArenaScript.contains_point(global_position):
		queue_free()
		return

	life -= delta
	if life <= 0.0:
		queue_free()


## 轨迹弹推进：到一段的终点就拐向下一段，走完整条线就沿最后方向直飞。
func _move_along_path(delta: float) -> void:
	var remaining := speed * delta

	while remaining > 0.0 and _path_index < path_points.size() - 1:
		var target := path_points[_path_index + 1]
		var to := target - global_position
		var dist := to.length()
		if dist <= 0.001:
			_path_index += 1
			continue

		var step_dir := to / dist
		direction = step_dir

		if dist <= remaining:
			global_position = target
			remaining -= dist
			_path_index += 1
		else:
			global_position += step_dir * remaining
			remaining = 0.0

	if remaining > 0.0:
		global_position += direction * remaining


func _on_body_entered(body: Node) -> void:
	if _dead:
		return

	var target: Variant = body

	if target.has_method("take_damage"):
		# 高度不一样 = 从头顶/脚下过去了，不算命中，子弹继续飞
		var target_elevation: Variant = target.get("elevation")
		if target_elevation is int and target_elevation != elevation:
			return

		# 闪现：这是可闪现弹 + 玩家正在冲刺 → 不扣血，通知玩家"闪现"
		# （伤害 / 护盾 / 瞬移进 QTE 都由 battle.gd 处理）
		if flashable and target.has_method("is_dashing") and bool(target.call("is_dashing")):
			target.call("on_flash")
			shatter()
			return

		# 玩家有专门的受击接口 → 扣血 + 受击后撤（方向 = 弹道方向）
		if target.has_method("take_hit"):
			target.call("take_hit", damage, direction)
		else:
			target.call("take_damage", damage)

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
