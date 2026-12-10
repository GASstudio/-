extends Node2D
## ============================================================
## 站着不动的 NPC：走过去就跟你说话
## ============================================================
## 台词不写在这里，写在 scripts/lines.gd 里，这里只填 key。
##
## 三个导出属性：
##   Dialogue Key  用 Lines 里的哪一段（"client"）
##   Flag Key      说完之后记哪个标记（"act1_task_taken"；留空 = 不记）
##   Repeat Key    已经说完之后再撞上他，说哪一段（留空 = 不再搭理）
##
## 头顶那个「！」：还没说过话时亮着，说完了就消失。
## ============================================================

@export var dialogue_key := "client"
@export var flag_key := ""
@export var repeat_key := ""

const Lines := preload("res://scripts/lines.gd")

var _busy := false
var _marker: Label
var _marker_base_y := 0.0
var _bob := 0.0

@onready var touch: Area2D = $Touch


func _ready() -> void:
	_marker = $Marker
	_marker_base_y = _marker.position.y
	touch.body_entered.connect(_on_body_entered)
	_refresh_marker()


func _process(delta: float) -> void:
	if not _marker.visible:
		return
	_bob += delta
	_marker.position.y = _marker_base_y + sin(_bob * 2.6) * 2.0


func _refresh_marker() -> void:
	# 说完话了、又没准备第二段 → 头顶的「！」收掉
	_marker.visible = not _talked_before()


func _talked_before() -> bool:
	return flag_key != "" and Game.has_flag(flag_key)


func _on_body_entered(body: Node2D) -> void:
	# 对话开着、或者已经在这个 NPC 的对话流程里 → 不叠第二次
	if _busy or Dialog.is_open or not body.is_in_group("player"):
		return

	var key := dialogue_key
	if _talked_before():
		if repeat_key == "":
			return
		key = repeat_key

	var lines := Lines.lines(key)
	if lines.is_empty():
		push_warning("NPC 的台词 key 取不到内容：%s" % key)
		return

	_busy = true
	await Dialog.play(lines)
	if flag_key != "":
		Game.set_flag(flag_key)
	_refresh_marker()
	_busy = false
