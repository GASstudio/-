extends RefCounted
## ============================================================
## 弹幕盒（全局边界）
## ============================================================
## 所有子弹都认这个盒子：
##   · 飞出盒子 → 立刻回收（不用等 4 秒寿命兜底）
##   · 盒子可以随时改大改小（"压场"：Boss 二阶段把活动区收窄）
##
## 用法：
##   Arena.set_bounds(Rect2(0, 0, 640, 360))    # 整屏
##   Arena.set_bounds(Rect2(80, 60, 480, 240))  # 压缩
##
## ⚠️ bounds 是 **static var，跨场景保留**。
##    每场战斗开始时都要重新 set_bounds()，否则上一场压缩过的盒子会带过来。
##
## 和 DELTARUNE 弹幕包里的 arena.gd 是同一个思路，但没用 class_name
## （这个工程一律 preload，免得类缓存没刷新时 Identifier not declared）。
## ============================================================

## 游戏逻辑区域（设计尺寸）。全屏用 expand 时视口会比它多出一圈背景，
## 弹幕盒 / 压场仍然按这个 640×360 的"游戏区"来算。
const GAME_SIZE := Vector2(640.0, 360.0)

## 盒子。默认整屏（640×360，和 project.godot 的逻辑分辨率一致）
static var bounds := Rect2(Vector2.ZERO, GAME_SIZE)

## 出界宽容度：中心飞出这么多之后才回收，避免边缘闪烁
const MARGIN := 24.0


static func set_bounds(rect: Rect2) -> void:
	bounds = rect


static func reset() -> void:
	bounds = Rect2(Vector2.ZERO, GAME_SIZE)


## 点还在不在盒子里（带宽容度）
static func contains_point(p: Vector2) -> bool:
	return bounds.grow(MARGIN).has_point(p)


static func clamp_point(p: Vector2) -> Vector2:
	return p.clamp(bounds.position, bounds.end)


## 盒子里随机一个点（弹雨用）
static func random_point() -> Vector2:
	return Vector2(
		randf_range(bounds.position.x, bounds.end.x),
		randf_range(bounds.position.y, bounds.end.y)
	)


## 盒子右边缘外一点（横向弹幕用）
static func right_edge(y: float = -1.0) -> Vector2:
	return Vector2(bounds.end.x + MARGIN, y if y >= 0.0 else bounds.get_center().y)


## 盒子左边缘外一点
static func left_edge(y: float = -1.0) -> Vector2:
	return Vector2(bounds.position.x - MARGIN, y if y >= 0.0 else bounds.get_center().y)


static func top() -> float:
	return bounds.position.y


static func bottom() -> float:
	return bounds.end.y
