class_name BattleEnemy
extends Node2D
## ============================================================
## 敌人：血量 + 分段弹幕
## ============================================================
## 这个文件干两件事：
##   1. 存血量、受伤害、破防表现
##   2. 播放"一段"弹幕剧本
##
## 它**不知道**当前是循环模式还是追猎模式 —— 那只由 battle.gd 决定。
## 它只负责：给我一段，我放完，然后发 module_finished 信号。
##
## ★ 每只敌人的数据都在 scripts/enemies/<id>.gd，一个文件一只，互不影响。
##   这个文件里只剩"注册表"（ENEMY_FILES / ENEMY_ORDER）和引擎逻辑，
##   再没有大段数据。
##
## 加一只新敌人：
##   1. 复制 scripts/enemies/slime_a.gd → 改名（比如 ghost.gd），改里面的 DATA
##   2. 在下面 ENEMY_FILES 里加一行 preload
##   3. 在 ENEMY_ORDER 里加 id（决定选敌界面 / 调试场的顺序）
##   其它地方一行都不用改。
##
## 字段说明见 scripts/enemies/slime_a.gd 顶部（每只文件里都写着同一份）。
## ============================================================

signal died              ## 血量归零
signal module_finished   ## 这一段的剧本放完了
signal shield_changed(on: bool)   ## 护盾上/破（battle.gd 用来提示玩家）

# ---------------- 弹幕种类 ----------------
## 三种子弹只是"贴图 + 碰撞层"不同，脚本是同一个 bullet.gd
enum BulletKind {
	NORMAL,   ## 黄色短条：会被掩体挡住
	PIERCE,   ## 紫钻：无视掩体（碰撞层里没有 cover）
	HIGH,     ## 青色球：越过台子（elevation = 1）
}

const BULLET_SCENES := [
	preload("res://scenes/bullet.tscn"),          # NORMAL
	preload("res://scenes/bullet_pierce.tscn"),   # PIERCE
	preload("res://scenes/bullet_high.tscn"),     # HIGH
]

## 弹幕盒：子弹飞出它就回收（也用来算弹雨/横向弹幕的出场位置）
const ArenaScript := preload("res://scripts/arena.gd")
## 一道激光（预警线 → 光束 → 淡出）；不用 class_name，避免类缓存没刷新
const LaserScript := preload("res://scripts/laser.gd")
## 一道落雷（预警雷柱 → 电光 → 命中同列玩家）；同样不用 class_name
const LightningScript := preload("res://scripts/lightning.gd")
## 一把重锤（空中占位图 + 地面矩形预警框 → 砸下）；同样不用 class_name
const HammerScript := preload("res://scripts/hammer.gd")

# ---------------- 可调参数 ----------------
# ↓ 这些是**全局默认值**。每只敌人可以在自己的数据文件里用同名字段覆盖：
#     {"bullet_speed": 260, "bullet_damage": 3}
#   覆盖只影响那一只敌人，没写的就是这里的默认值。
const DEFAULTS := {
	"bullet_speed": 210.0,        ## 子弹基础速度（每只敌人/每一步都可以覆盖）
	"fan_speed_ratio": 0.9,       ## 扇形弹比瞄准弹慢一点
	"script_tail": 1.2,           ## 最后一下之后，还要留多久给玩家冲刺
	"bullet_damage": 2,           ## 每颗子弹打玩家多少血
	"bullet_life": 4.0,           ## 子弹存活上限（秒）
	"shield_break_hits": 3,       ## QTE 至少命中几次才能破盾（见 battle.gd）
	"snipe_speed": 520.0,         ## 锁定弹（snipe）默认速度：很快
	"laser_telegraph": 0.75,      ## 激光默认预警（秒）
	"laser_life": 0.65,           ## 激光默认出束时间（秒）
	"laser_width": 14.0,          ## 激光默认宽度（像素）
	"laser_length": 1000.0,       ## 激光默认长度（像素）
	"lightning_telegraph": 0.6,   ## 落雷默认预警（秒）
	"lightning_life": 0.18,       ## 落雷默认电光时长（秒）
	"lightning_width": 28.0,      ## 落雷默认雷柱宽度（像素）
	"lightning_length": 0.0,      ## 落雷默认长度；0 = 弹幕盒高度（随压场变化）
	"hammer_telegraph": 0.9,      ## 重锤默认预警（秒）
	"hammer_width": 96.0,         ## 重锤默认受击范围宽（像素）
	"hammer_height": 64.0,        ## 重锤默认受击范围高（像素）
}

## 能带 "charge" 前缀的发弹招式（蓄力完再执行原本的招式）
const FIRING_VERBS := ["aimed", "fan", "ring", "wall", "rain", "snipe"]

## 蓄力预览线画多长（够穿出屏幕就行）
const PREVIEW_LINE_LEN := 1200.0

const TELEPORT_COLOR := Color(0.62, 0.55, 1.0)   ## 瞬移粒子的颜色
const SWAP_SAFE_DIST := 200.0     ## 玩家离落点小于这个距离时，换边会把人击退
const SWAP_KNOCK_DIST := 160.0    ## 击退多远

# ============================================================
#  敌人注册表
# ============================================================
#  动作写法（t 是"这一段开始后的第几秒"，必须从小到大）：
#    {"t": 秒, "do": "aimed"}                     单发瞄准弹（预判你 0.3 秒后的位置）
#    {"t": 秒, "do": "aimed", "pierce": true}     穿甲弹
#    {"t": 秒, "do": "aimed", "high": true}       高弹
#    {"t": 秒, "do": "fan", "count": 5, "spread": 60.0}
#    {"t": 秒, "do": "fan", ..., "pierce_middle": true}
#    {"t": 秒, "do": "fan", ..., "high_middle": true}
#    {"t": 秒, "do": "ring", "count": 12, "phase": 0}          环形撒一圈（phase 是度）
#    {"t": 秒, "do": "wall", "count": 9, "spacing": 30,
#     "gap_index": 4, "gap_width": 1, "dir": [1, 0]}          弹幕墙（留一条缝）
#    {"t": 秒, "do": "rain", "count": 6, "dir": [0, 1]}        弹雨（顶边随机落下）
#    {"t": 秒, "do": "path", "points": [[520,180], [400,80], [300,220], [120,160]],
#     "count": 8, "spacing": 30, "speed": 220}                 轨迹：普通弹沿手绘折线飞
#                                                              points 是世界坐标折线，走完沿最后方向直飞
#    {"t": 秒, "do": "laser", "count": 4, "arc": 360, "angle": 90,
#     "aim": false, "telegraph": 0.75, "beam_life": 0.65, "spin": 0,
#     "length": 1000, "width": 14, "offset_x": 0, "offset_y": 0,
#     "color": "#fb7185"}                                    激光：先预警线，再出光束
#    {"t": 秒, "do": "lightning", "count": 3, "width": 28,
#     "telegraph": 0.6, "life": 0.18}                          落雷：随机 x 竖雷柱
#    {"t": 秒, "do": "lightning", "positions": [120, 320, 520],
#     "angle": 90, "length": 360}                              指定每道起点（数字 = x / 顶边）
#    {"t": 秒, "do": "lightning", "positions": [[120, 20], [400, 120]],
#     "angle": 105, "length": 430}                             指定每道起点（[x,y]），统一斜角
#    {"t": 秒, "do": "lightning", "positions": [[80, 20, 100], [560, 20, 80]]}
#                                                              每道起点 + [x,y,angle] 单独角度
#                                                              arc=360 是整圈；aim=true 时朝玩家
#                                                              spin 是出束后的旋转速度（度/秒）
#    {"t": 秒, "do": "hammer", "w": 96, "h": 64, "telegraph": 0.9,
#     "x": 320, "y": 180, "damage": 2}                         重锤：锤子图出现，地面画矩形框，
#                                                              telegraph 秒后砸下；不写 x/y 就打玩家当前位置
#    {"t": 秒, "do": "hammer", "shape": "circle", "r": 48}       形状：rect（默认）/ circle /
#     {"t": 秒, "do": "hammer", "shape": "ellipse", "w": 120, "h": 70}   ellipse / polygon（points 相对中心）
#     {"t": 秒, "do": "hammer", "shape": "polygon",
#      "points": [[0,-44],[44,0],[0,44],[-44,0]]}
#    {"t": 秒, "do": "arena", "w": 480, "h": 240, "time": 1.0} 压场（收窄弹幕盒，可带过渡）
#    {"t": 秒, "do": "arena", "reset": true}                   还原整屏
#    {"t": 秒, "do": "swap"}                      跳到场地另一侧（会击退贴脸的玩家）
#    {"t": 秒, "do": "knock"}                     把玩家击退
#    {"t": 秒, "do": "burst", "charge": 0.8, "count": 9, "spread": 70.0}
#    {"t": 秒, "do": "snipe"}                     锁定弹：开火瞬间瞄准玩家，直线高速飞行（不再追踪）
#
#  ★ 任何一步都可以再写 "speed": 240 覆盖速度（只影响这一步，不写就用这只的基础速度）。
#    所以同一段里能做"先慢后快"，不用改整只敌人。
#  ★ 任何"发弹"的步都可以写 "flashable": true —— 那种弹能被冲刺穿过触发闪现。
#    蓄力（charge）步默认 flashable = true（写 false 可关），所以蓄力弹都能闪现穿。
#    不同招式可以写在同一段里混用（aimed + fan + ring + wall + rain + snipe ...）。
#  ★ 任何"发弹"的步都可以写 "charge": 1.2 —— 先进入蓄力 1.2 秒，蓄力结束再执行
#    原本那招（上面这些动词都行）。蓄力时默认会把弹道画出来，写 "preview": false 可关；
#    蓄力开始时锁定目标，所以画出来的线 = 实际弹道。
#    charge 步默认 flashable = true（写 false 可关），也支持 "shield": true（开火时上盾）。
#    （burst 本来就是蓄力招式的老写法，保留；它等价于 fan + charge。）
#
#  每一项的字段：
#    "name"              显示名（选敌界面用）
#    "kind"              剪影体型："normal" / "elite" / "boss"（选敌界面用）
#    "accent"            选敌界面里选中时那块彩色
#    "hp"                这场战斗多少血
#    "mode"              "loop" 循环 / "chase" 追猎
#    "after_player_turn" "boss_swap"（玩家不动）或 "player_reset"（玩家退回远处）
#    "field"             这只敌人默认在哪张战斗场地打（开发者面板/调试场会读）
#    "modules"           段落表：{ "pos": 站位, "once": 本场只放一次, "player_spawn": 玩家出生点, "script": [ 动作... ] }
#    "rounds"            回合表：每个回合按顺序放哪几段（数字 = modules 的下标），回合内循环
#                        旧字段 "routes" 还能读（逐步淘汰），新文件一律写 "rounds"
#    "round_modes"       可选：按回合单独覆盖模式，字符串逗号分隔（如 "chase,loop,chase"），
#                        下标对应 rounds；空项 / 缺省用上面的 "mode"（写成字符串是为了工坊能原样带回）
#    "round_once"        可选：哪些回合组只用一次，字符串逗号分隔（如 "false,true,false"），
#                        下标对应 rounds；true / 1 表示这个回合组本场只被选中一次，空项 = 不限次
# ============================================================

const DEFAULT_ENEMY := "slime_a"

## 没写 "field" 时，默认在哪张场地打
const DEFAULT_FIELD := "res://scenes/battle.tscn"

## 测试敌人统一以 test_ 开头：主选敌界面不列它们，G+J 的测试敌人界面只列它们。
const TEST_PREFIX := "test_"

static func is_test_enemy(enemy_id: String) -> bool:
	return enemy_id.begins_with(TEST_PREFIX)


## 列出来的顺序（开发者面板、调试场按这个来；主选敌界面会过滤掉 test_*）
## 前面五只是正式敌人；后面是弹幕测试敌人（每只只演示一种新弹幕）
const ENEMY_ORDER := [
	"slime_a", "slime_b", "slime_c", "elite", "boss",
	"test_aimed", "test_fan", "test_ring", "test_wall", "test_rain", "test_burst",
	"test_show", "test_shield", "test_snipe", "test_laser",
	"test_lightning", "test_hammer", "test_path", "test_arena", "test_swap", "test_knock",
]

## id → 数据文件。每个文件里只有一个 const DATA，互不干扰。
const ENEMY_FILES := {
	"slime_a": preload("res://scripts/enemies/slime_a.gd"),
	"slime_b": preload("res://scripts/enemies/slime_b.gd"),
	"slime_c": preload("res://scripts/enemies/slime_c.gd"),
	"elite": preload("res://scripts/enemies/elite.gd"),
	"boss": preload("res://scripts/enemies/boss.gd"),

	# ---- 弹幕测试敌人：每只只打一种招，单独调招时用 ----
	"test_aimed": preload("res://scripts/enemies/test_aimed.gd"),
	"test_fan": preload("res://scripts/enemies/test_fan.gd"),
	"test_ring": preload("res://scripts/enemies/test_ring.gd"),
	"test_wall": preload("res://scripts/enemies/test_wall.gd"),
	"test_rain": preload("res://scripts/enemies/test_rain.gd"),
	"test_burst": preload("res://scripts/enemies/test_burst.gd"),
	# 综合课：五个回合轮流教一种手法
	"test_show": preload("res://scripts/enemies/test_show.gd"),
	# 示范机制：蓄力预览 + 闪现穿弹 + 护盾
	"test_shield": preload("res://scripts/enemies/test_shield.gd"),
	# 示范新弹种：高速锁定弹（直线、射出后不追踪）+ 与其他弹幕混用
	"test_snipe": preload("res://scripts/enemies/test_snipe.gd"),
	# 示范新弹种：激光（预警线 → 光束 → 可旋转）+ 竖排 / 整圈 / 扫射
	"test_laser": preload("res://scripts/enemies/test_laser.gd"),
	# 示范落雷：随机 x 雷柱（预警后命中同列；无视掩体/高台）
	"test_lightning": preload("res://scripts/enemies/test_lightning.gd"),
	# 示范重锤：锤子图 + 地面矩形预警框，等待后砸下；可固定落点或打玩家当前位置
	"test_hammer": preload("res://scripts/enemies/test_hammer.gd"),
	# 示范轨迹：普通弹沿手绘折线飞行（走完沿最后方向直飞）
	"test_path": preload("res://scripts/enemies/test_path.gd"),
	# 机制类动作的专属测试敌人
	"test_arena": preload("res://scripts/enemies/test_arena.gd"),
	"test_swap": preload("res://scripts/enemies/test_swap.gd"),
	"test_knock": preload("res://scripts/enemies/test_knock.gd"),
}


## 按 id 取某只敌人的数据。找不到就退回默认那只，不会崩。
## 想直接拿数据（不改状态）的地方都可以调这个，比如选敌界面、开发者面板。
static func get_data(enemy_id: String) -> Dictionary:
	var script: Variant = ENEMY_FILES.get(enemy_id)
	if script == null:
		push_warning("没有这个敌人：%s，退回 %s" % [enemy_id, DEFAULT_ENEMY])
		script = ENEMY_FILES[DEFAULT_ENEMY]

	var data: Variant = script.get_script_constant_map().get("DATA")
	return data if data is Dictionary else {}


# ---------------- 运行时状态 ----------------
var tune: Dictionary = {}         ## 这一场的数值：DEFAULTS + 这只敌人的覆盖
var hp := 40
var max_hp := 40
var mode_name := "loop"           ## 这个敌人建议用哪种模式（battle.gd 会读它）
var after_player_turn := "boss_swap"   ## 我方回合结束后谁动

var attacking := false
var reach_lock := 0.0
var bullet_container: Node2D = null
var _swapping := false            ## 正在播粒子瞬移，防止重入
var _fx_token := 0                ## 瞬移表现序号（后一次覆盖前一次）

var _modules: Array = []          ## 当前敌人的段落表
var _rounds: Array = []           ## 当前敌人的回合表（回合 → 段下标）
var _round_modes: Array = []      ## 按回合的模式覆盖（空 / 空串 = 用 mode_name）
var _round_once: Array = []       ## 哪些回合组只用一次（true / false，按 rounds 下标）
var _scene_pos := Vector2.ZERO    ## 场景里 Enemy 节点的位置（段落没写 pos 时用它）
var _script: Array = []           ## 正在放的那一段
var _elapsed := 0.0
var _next_step := 0
var _script_end := 0.0

var _charging := false
var _charge_timer := 0.0
var _charge_verb := ""              ## 蓄力结束后要执行的招式名
var _pending_step: Dictionary = {}  ## 正在蓄力的那一招（完整参数）
var _arena_tween: Tween = null    ## 压场过渡（连续压场时先掐掉旧的）

## 蓄力开始时锁定的目标/路径（"线 = 实际弹道"）
var _lock_dir := Vector2.ZERO       ## 方向（aimed / snipe / wall）
var _lock_angle := 0.0              ## 基础角（fan / burst）
var _lock_has_angle := false
var _lock_rain_xs: Array = []       ## 弹雨锁定的落点 x
var _charge_track := false          ## 蓄力期间是否跟踪玩家（"track": true）

## 护盾：burst 射出时获得（步里写 "shield": true）。
## 有盾时 QTE 伤害被挡；QTE 命中 ≥ shield_break_hits 或玩家闪现穿弹 → 破盾。
var shield := false
var _shield_line: Line2D = null
var _shield_pulse := 0.0

## 蓄力预览（charge 步默认开启，可写 "preview": false 关掉）
var _preview_root: Node2D = null

@onready var sprite: Sprite2D = $Sprite2D
@onready var aura: Polygon2D = $Aura


func _ready() -> void:
	_build_aura()
	_build_shield()
	# 打个组，开发者面板/调试工具靠它找"场上那只敌人"
	add_to_group("battle_enemy")
	# 先记住场景里摆的位置，段落里没写 "pos" 时就用它
	_scene_pos = global_position
	load_enemy(DEFAULT_ENEMY)


# ============================================================
#  读取某个敌人的数据
# ============================================================

## 按 id 载入敌人配置。数据在 scripts/enemies/<id>.gd 里。
func load_enemy(enemy_id: String) -> void:
	var data := get_data(enemy_id)

	# 数值：全局默认 → 这只自己的覆盖（只写想改的那几项就行）
	tune = DEFAULTS.duplicate()
	for key in DEFAULTS.keys():
		if data.has(key):
			tune[key] = data[key]

	_modules = data.get("modules", [])
	# 旧文件只写了 "routes"，先当回合表读（逐步淘汰）
	_rounds = data.get("rounds", data.get("routes", [[0]]))
	_round_modes = _parse_round_modes(data.get("round_modes", ""))
	_round_once = _parse_round_once(data.get("round_once", ""))

	max_hp = int(data.get("hp", 40))
	hp = max_hp

	mode_name = str(data.get("mode", "loop"))
	after_player_turn = str(data.get("after_player_turn", "boss_swap"))

	# 每场开打都从"没有盾"开始
	shield = false
	if _shield_line != null:
		_shield_line.visible = false
	_clear_preview()
	_reset_charge_state()


## 这一场实际生效的数值（battle.gd 会来拿）
func get_tuning() -> Dictionary:
	return tune


## 取某个数值（没载入过就退回默认）
func _t(key: String) -> float:
	return float(tune.get(key, DEFAULTS.get(key, 0.0)))


# ============================================================
#  给 battle.gd 用的查询接口
# ============================================================

func module_count() -> int:
	return _modules.size()


## 这一段的站位。
## 段落里写了 "pos" 就用它；没写就用战斗场景里 Enemy 节点摆的位置。
##   → 想快速试位置：把 "pos" 那行删掉，直接在场景里拖 Enemy 节点。
func module_pos(index: int) -> Vector2:
	return _modules[index].get("pos", _scene_pos)


func module_script(index: int) -> Array:
	return _modules[index]["script"]


## 这一段是不是"一次性"：这场战斗里只放一次，放过就不再出现在回合里，
## 放完也不会原地重来（battle.gd 记着哪些已经放过）。
func module_once(index: int) -> bool:
	return bool(_modules[index].get("once", false))


## 这一段有没有指定玩家出生点。没写就按 battle.gd 原来的规矩摆人。
func module_has_spawn(index: int) -> bool:
	return _modules[index].get("player_spawn", null) != null


## 这一段开始时玩家站的位置（只在 module_has_spawn 为真时调用）。
## Vector2 和 [x, y] 两种写法都收：工坊导出的 JSON 里是数组。
func module_spawn(index: int) -> Vector2:
	var raw: Variant = _modules[index].get("player_spawn", null)
	if raw is Vector2:
		return raw
	return Vector2(float(raw[0]), float(raw[1]))


## 一共几个回合组（没写回合表也算一个）
func round_count() -> int:
	return maxi(_rounds.size(), 1)


## 第 index 个回合组按顺序放哪些段
func round_modules(index: int) -> Array:
	if _rounds.is_empty():
		return [0]
	return _rounds[index]


## 第 index 个回合组用哪种模式："chase" / "loop"。
## 没写 round_modes / 这一项是空 / 写了不认识的值 → 用敌人整体的 mode。
func round_mode(index: int) -> String:
	if index >= 0 and index < _round_modes.size():
		var m := str(_round_modes[index])
		if m == "chase" or m == "loop":
			return m
	return mode_name


## "round_modes" 既收字符串 "chase,loop,chase"，也收数组 ["chase","loop","chase"]
## （工坊的 stats 只保留字符串，所以工程里统一写字符串写法）。
func _parse_round_modes(raw: Variant) -> Array:
	var out: Array = []
	if raw is String:
		for part in str(raw).split(","):
			out.append(part.strip_edges().to_lower())
	elif raw is Array:
		for part in raw:
			out.append(str(part).strip_edges().to_lower())
	return out


## 第 index 个回合组是不是「只用一次」（本场只被选中一次，之后轮换跳过）。
## 没写 round_once / 空项 → false。
func round_once(index: int) -> bool:
	return index >= 0 and index < _round_once.size() and bool(_round_once[index])


## "round_once" 既收字符串 "false,true,false"，也收数组 [false, true, false]。
## true / 1 / yes / on 都算真；其余（含空项）算假。
func _parse_round_once(raw: Variant) -> Array:
	var out: Array = []
	var parts: Array = []
	if raw is String:
		parts = str(raw).split(",")
	elif raw is Array:
		parts = raw
	for part in parts:
		var token := str(part).strip_edges().to_lower()
		out.append(token == "1" or token == "true" or token == "yes" or token == "on")
	return out


func module_duration(index: int) -> float:
	return _calc_end(module_script(index))


# ============================================================
#  开始 / 停止某一段
# ============================================================

## 播放第 script_data 这一段，并把敌人摆到 at_pos
func start_module(script_data: Array, at_pos: Vector2) -> void:
	teleport_fx(at_pos)          # 换位置时带粒子，不会"凭空跳过去"
	_script = script_data

	_elapsed = 0.0
	_next_step = 0
	reach_lock = 0.0
	attacking = true
	_clear_preview()
	_reset_charge_state()

	sprite.modulate = Color.WHITE
	_set_aura(Color(1, 1, 1, 0))

	_script_end = _calc_end(_script)


func stop_attack() -> void:
	attacking = false
	_clear_preview()
	_reset_charge_state()
	sprite.modulate = Color.WHITE
	_set_aura(Color(1, 1, 1, 0))


## 清空蓄力状态（换段 / 停止攻击 / 换敌人时都调）
func _reset_charge_state() -> void:
	_charging = false
	_charge_timer = 0.0
	_charge_verb = ""
	_pending_step = {}
	_lock_dir = Vector2.ZERO
	_lock_has_angle = false
	_lock_rain_xs = []
	_charge_track = false


func _calc_end(script_data: Array) -> float:
	if script_data.is_empty():
		return _t("script_tail")

	# 遍历每一步取最晚结束时刻：蓄力 / 激光 / 落雷 / 重锤在中间时也要把时间算进去
	var end_time := 0.0
	for raw in script_data:
		var step: Dictionary = raw
		var step_end := float(step.get("t", 0.0))
		var verb := str(step.get("do", ""))
		if verb == "laser":
			var cfg := _laser_config(step)
			step_end += float(cfg.telegraph) + float(cfg.beam_life)
		elif verb == "lightning":
			step_end += float(step.get("telegraph", _t("lightning_telegraph"))) \
				+ float(step.get("life", _t("lightning_life")))
		elif verb == "hammer":
			var hammer_cfg := _hammer_config(step)
			step_end += float(hammer_cfg.telegraph) + float(HammerScript.SLAM_TIME)
		elif verb == "burst":
			step_end += float(step.get("charge", 0.8))
		elif step.has("charge") and FIRING_VERBS.has(verb):
			step_end += float(step["charge"])
		end_time = maxf(end_time, step_end)
	return end_time + _t("script_tail")


# ============================================================
#  每帧推进剧本
# ============================================================

func _process(delta: float) -> void:
	reach_lock = maxf(reach_lock - delta, 0.0)
	_tick_shield_visual(delta)

	if not attacking or bullet_container == null:
		return

	_elapsed += delta

	if _charging:
		_tick_charge(delta)
		return

	# 时间到了就执行下一行（一帧里可能连做几个动作）
	while _next_step < _script.size() and _elapsed >= float(_script[_next_step]["t"]):
		_play_step(_script[_next_step])
		_next_step += 1
		if _charging:
			return

	if _next_step >= _script.size() and _elapsed >= _script_end:
		attacking = false
		module_finished.emit()


func _tick_charge(delta: float) -> void:
	_tick_preview_pulse()
	_charge_timer -= delta
	aura.scale = Vector2.ONE * (1.0 + 0.12 * sin(_elapsed * 22.0))   # 呼吸式红光

	# "track": true —— 蓄力期间一直跟着玩家转，预览线也实时跟着转，
	# 直到开火那一刻才按玩家当前位置把弹道定死（发射后不再变）。
	if _charge_track and _preview_root != null:
		_lock_targets(_pending_step, _charge_verb)
		_refresh_preview(_pending_step, _charge_verb)

	if _charge_timer > 0.0:
		return

	_charging = false
	_set_aura(Color(1, 1, 1, 0))
	_flash_aura(Color(1.0, 0.3, 0.2, 0.9), 1.8, 0.4)

	var step := _pending_step
	_execute_charge(step)          # 蓄力结束 → 执行原本的那招

	_clear_preview()
	_lock_dir = Vector2.ZERO
	_lock_has_angle = false
	_lock_rain_xs = []
	_charge_track = false

	# 开火的同时上盾（步里写 "shield": true 才有）
	if bool(step.get("shield", false)):
		grant_shield()

	_charge_verb = ""
	_pending_step = {}


## 蓄力结束：执行原本的招式。朝向用蓄力开始时锁定的值；
## 没锁（比如 preview:false）就按原来的行为——开火时再瞄准。
func _execute_charge(step: Dictionary) -> void:
	match _charge_verb:
		"burst":
			_fire_fan(
				int(step.get("count", 9)),
				float(step.get("spread", 70.0)),
				bool(step.get("pierce_middle", false)),
				bool(step.get("high_middle", false)),
				bool(step.get("pierce_all", false)),
				bool(step.get("high_all", false)),
				_step_speed(step, _t("fan_speed_ratio")),
				bool(step.get("flashable", false)),
				_lock_angle if _lock_has_angle else -1000.0
			)
		"aimed":
			_fire_aimed(bool(step.get("pierce", false)), bool(step.get("high", false)),
				_step_speed(step), bool(step.get("flashable", false)), _lock_dir)
		"snipe":
			_fire_snipe(step, _lock_dir)
		"fan":
			_fire_fan(
				int(step.get("count", 5)),
				float(step.get("spread", 60.0)),
				bool(step.get("pierce_middle", false)),
				bool(step.get("high_middle", false)),
				bool(step.get("pierce_all", false)),
				bool(step.get("high_all", false)),
				_step_speed(step, _t("fan_speed_ratio")),
				bool(step.get("flashable", false)),
				_lock_angle if _lock_has_angle else -1000.0
			)
		"ring":
			_fire_ring(
				int(step.get("count", 12)),
				_step_speed(step),
				_kind_from(step),
				float(step.get("phase", 0.0)),
				bool(step.get("flashable", false))
			)
		"wall":
			_fire_wall(
				int(step.get("count", 8)),
				float(step.get("spacing", 28.0)),
				_step_speed(step),
				_wall_kind_from(step),
				int(step.get("gap_index", -1)),
				int(step.get("gap_width", 1)),
				_lock_dir if _lock_dir != Vector2.ZERO else _dir_to_player(),
				bool(step.get("flashable", false))
			)
		"rain":
			_fire_rain(
				int(step.get("count", 8)),
				_step_speed(step),
				_kind_from(step),
				_dir_from(step, Vector2.DOWN),
				bool(step.get("flashable", false)),
				_lock_rain_xs
			)


## 进入蓄力：先锁定这一招的目标/路径并画出预览，蓄力结束由 _execute_charge 放出来
func _begin_charge(step: Dictionary) -> void:
	var verb := str(step.get("do", ""))
	_charging = true
	_charge_verb = verb
	_charge_timer = float(step.get("charge", 0.8 if verb == "burst" else 0.0))

	# "track": true → 蓄力期间持续跟踪玩家（开火瞬间才把方向定死）
	_charge_track = bool(step.get("track", false))

	# 蓄力弹默认**能被闪现穿过**（"flashable": false 可关）：
	# 这样"任何招式 + charge"都自带闪现入口，不会出现扇形蓄力弹闪现不了的情况。
	_pending_step = step.duplicate()
	if not _pending_step.has("flashable"):
		_pending_step["flashable"] = true

	_set_aura(Color(1.0, 0.2, 0.2, 0.75))

	# 蓄力预览默认开启（"线 = 实际弹道"）；写 "preview": false 可关
	if bool(step.get("preview", true)):
		_lock_targets(step, verb)
		_build_preview(step, verb)
	else:
		_lock_dir = Vector2.ZERO
		_lock_angle = 0.0
		_lock_has_angle = false
		_lock_rain_xs = []
		_clear_preview()


func _play_step(step: Dictionary) -> void:
	var verb := str(step.get("do", ""))
	# 发弹招式带 "charge": 先蓄力，蓄力结束再执行它自己。
	# （burst 本来就是"蓄力 → 扇形"的老写法，走同一个入口）
	if verb != "burst" and FIRING_VERBS.has(verb) and float(step.get("charge", 0.0)) > 0.0:
		_begin_charge(step)
		return

	match verb:
		"aimed":
			_fire_aimed(bool(step.get("pierce", false)), bool(step.get("high", false)),
				_step_speed(step), bool(step.get("flashable", false)))
		"snipe":
			_fire_snipe(step)
		"fan":
			_fire_fan(
				int(step.get("count", 5)),
				float(step.get("spread", 60.0)),
				bool(step.get("pierce_middle", false)),
				bool(step.get("high_middle", false)),
				bool(step.get("pierce_all", false)),
				bool(step.get("high_all", false)),
				_step_speed(step, _t("fan_speed_ratio")),
				bool(step.get("flashable", false))
			)
		"ring":
			_fire_ring(
				int(step.get("count", 12)),
				_step_speed(step),
				_kind_from(step),
				float(step.get("phase", 0.0)),
				bool(step.get("flashable", false))
			)
		"wall":
			_fire_wall(
				int(step.get("count", 8)),
				float(step.get("spacing", 28.0)),
				_step_speed(step),
				_wall_kind_from(step),
				int(step.get("gap_index", -1)),
				int(step.get("gap_width", 1)),
				_dir_from(step, _dir_to_player()),
				bool(step.get("flashable", false))
			)
		"rain":
			_fire_rain(
				int(step.get("count", 8)),
				_step_speed(step),
				_kind_from(step),
				_dir_from(step, Vector2.DOWN),
				bool(step.get("flashable", false))
			)
		"path":
			_fire_path(step)
		"laser":
			_fire_laser(step)
		"lightning":
			_fire_lightning(step)
		"hammer":
			_fire_hammer(step)
		"arena":
			_do_arena(step)
		"swap":
			_do_swap(step)
		"knock":
			_knock_player(step)
		"burst":
			_begin_charge(step)


# ============================================================
#  四种动作
# ============================================================

func _player() -> Node2D:
	return get_tree().get_first_node_in_group("player") as Node2D


func _fire_aimed(pierce: bool = false, high: bool = false, speed: float = -1.0,
		flashable: bool = false, explicit_dir: Vector2 = Vector2.ZERO) -> void:
	var dir := explicit_dir
	if dir == Vector2.ZERO:
		var target := _player()
		if target == null:
			return
		var lead := Vector2.ZERO
		var v: Variant = target.get("velocity")
		if v is Vector2:
			lead = v * 0.3
		dir = ((target.global_position + lead) - global_position).normalized()

	var kind := BulletKind.NORMAL
	if high:
		kind = BulletKind.HIGH
	elif pierce:
		kind = BulletKind.PIERCE

	_spawn(dir, speed if speed > 0.0 else _t("bullet_speed"), kind, flashable)


## 锁定弹（snipe）：**开火那一瞬间**自动瞄准玩家，之后沿直线飞 ——
## 弹道锁定后不再变化（不是持续追踪的制导），但速度很快（默认 snipe_speed = 520）。
## 想让它稍微预判走位，写 "lead": 0.15（默认 0 = 打玩家当前位置）。
## 也支持 "pierce" / "high" / "flashable" / "speed"。
## explicit_dir 非零 = 蓄力时锁定的方向（见 _execute_charge / _lock_targets）。
func _fire_snipe(step: Dictionary, explicit_dir: Vector2 = Vector2.ZERO) -> void:
	var dir := explicit_dir
	if dir == Vector2.ZERO:
		var target := _player()
		if target == null:
			return
		var aim := target.global_position
		var lead := float(step.get("lead", 0.0))
		if lead > 0.0:
			var v: Variant = target.get("velocity")
			if v is Vector2:
				aim += (v as Vector2) * lead
		dir = (aim - global_position).normalized()

	var spd := float(step.get("speed", _t("snipe_speed")))
	_spawn(dir, spd, _kind_from(step), bool(step.get("flashable", false)))


func _fire_fan(count: int, spread_deg: float, pierce_middle: bool = false, high_middle: bool = false,
		pierce_all: bool = false, high_all: bool = false, speed: float = -1.0,
		flashable: bool = false, explicit_angle: float = -1000.0) -> void:
	var target := _player()
	var base_angle := 0.0
	if explicit_angle > -999.0:
		base_angle = explicit_angle          # 蓄力预览锁定的朝向
	elif target != null:
		base_angle = (target.global_position - global_position).angle()

	var spd := speed if speed > 0.0 else _t("bullet_speed") * _t("fan_speed_ratio")
	var half := deg_to_rad(spread_deg) * 0.5
	var mid := int(count / 2)

	for i in count:
		var offset := 0.0
		if count > 1:
			offset = -half + 2.0 * half * float(i) / float(count - 1)

		var is_middle := (i == mid)
		var kind := BulletKind.NORMAL

		# 整片都是特殊弹 > 只有正中间是特殊弹
		if high_all:
			kind = BulletKind.HIGH
		elif pierce_all:
			kind = BulletKind.PIERCE
		elif is_middle and high_middle:
			kind = BulletKind.HIGH
		elif is_middle and pierce_middle:
			kind = BulletKind.PIERCE

		_spawn(Vector2.RIGHT.rotated(base_angle + offset), spd, kind, flashable)


# ============================================================
#  蓄力：锁定目标 + 弹道预览（任何发弹招式都能带 "charge"）
# ============================================================

## 蓄力开始时把目标/路径锁下来，这样预览的线 = 真正射出来的弹。
func _lock_targets(step: Dictionary, verb: String) -> void:
	_lock_dir = Vector2.ZERO
	_lock_angle = 0.0
	_lock_has_angle = false
	_lock_rain_xs = []

	var target := _player()
	match verb:
		"aimed":
			if target != null:
				var lead := Vector2.ZERO
				var v: Variant = target.get("velocity")
				if v is Vector2:
					lead = (v as Vector2) * 0.3
				_lock_dir = ((target.global_position + lead) - global_position).normalized()
		"snipe":
			if target != null:
				var aim := target.global_position
				var lead_t := float(step.get("lead", 0.0))
				if lead_t > 0.0:
					var vt: Variant = target.get("velocity")
					if vt is Vector2:
						aim += (vt as Vector2) * lead_t
				_lock_dir = (aim - global_position).normalized()
		"fan", "burst":
			_lock_has_angle = true
			if target != null:
				_lock_angle = (target.global_position - global_position).angle()
		"wall":
			_lock_dir = _dir_from(step, _dir_to_player())
		"rain":
			var count := clampi(int(step.get("count", 8)), 1, 48)
			var b := ArenaScript.bounds
			for _i in count:
				_lock_rain_xs.append(randf_range(b.position.x, b.end.x))


## 按这一招的真实发射公式画预览线（从出膛点沿飞行方向）
func _build_preview(step: Dictionary, verb: String) -> void:
	_clear_preview()
	if _preview_root == null:
		_preview_root = Node2D.new()
		_preview_root.z_index = 1
		add_child(_preview_root)

	match verb:
		"aimed", "snipe":
			_add_preview_line(Vector2.ZERO, _lock_dir, _kind_from(step))
		"fan", "burst":
			var count := int(step.get("count", 9 if verb == "burst" else 5))
			var spread := float(step.get("spread", 70.0 if verb == "burst" else 60.0))
			var half := deg_to_rad(spread) * 0.5
			for i in count:
				var offset := 0.0
				if count > 1:
					offset = -half + 2.0 * half * float(i) / float(count - 1)
				var dir := Vector2.RIGHT.rotated(_lock_angle + offset)
				_add_preview_line(Vector2.ZERO, dir, _burst_kind_for(step, i, count))
		"ring":
			var count_r := clampi(int(step.get("count", 12)), 1, 48)
			var phase := deg_to_rad(float(step.get("phase", 0.0)))
			for i in count_r:
				var ang := TAU * float(i) / float(count_r) + phase
				_add_preview_line(Vector2.ZERO, Vector2.RIGHT.rotated(ang), _kind_from(step))
		"wall":
			var count_w := clampi(int(step.get("count", 8)), 1, 48)
			var spacing := float(step.get("spacing", 28.0))
			var gap_index := int(step.get("gap_index", -1))
			var gap_width := int(step.get("gap_width", 1))
			var side := _lock_dir.orthogonal().normalized()
			for i in count_w:
				if gap_index >= 0 and i >= gap_index and i < gap_index + maxi(gap_width, 1):
					continue
				var offset_w := side * (float(i) - float(count_w - 1) * 0.5) * spacing
				_add_preview_line(offset_w, _lock_dir, _wall_kind_from(step))
		"rain":
			var rain_dir := _dir_from(step, Vector2.DOWN)
			var b := ArenaScript.bounds
			for x in _lock_rain_xs:
				var y := (b.position.y - 8.0) if rain_dir.y > 0.0 else (b.end.y + 8.0)
				var local_from := Vector2(float(x), y) - global_position
				_add_preview_line(local_from, rain_dir, _kind_from(step))


func _add_preview_line(from_local: Vector2, dir: Vector2, kind: BulletKind) -> void:
	var line := Line2D.new()
	line.width = 2.5
	line.antialiased = true
	line.default_color = _preview_color(kind)
	line.points = PackedVector2Array([from_local, from_local + dir * PREVIEW_LINE_LEN])
	_preview_root.add_child(line)


## "track": true 时每帧调用：按最新锁定的方向原地更新预览线（不重建节点）
func _refresh_preview(step: Dictionary, verb: String) -> void:
	if _preview_root == null:
		return
	match verb:
		"aimed", "snipe":
			if _preview_root.get_child_count() > 0:
				var line := _preview_root.get_child(0) as Line2D
				line.points = PackedVector2Array([Vector2.ZERO, _lock_dir * PREVIEW_LINE_LEN])
		"fan", "burst":
			var count := int(step.get("count", 9 if verb == "burst" else 5))
			var spread := float(step.get("spread", 70.0 if verb == "burst" else 60.0))
			var half := deg_to_rad(spread) * 0.5
			for i in count:
				if i >= _preview_root.get_child_count():
					break
				var offset := 0.0
				if count > 1:
					offset = -half + 2.0 * half * float(i) / float(count - 1)
				var line := _preview_root.get_child(i) as Line2D
				line.points = PackedVector2Array([
					Vector2.ZERO,
					Vector2.RIGHT.rotated(_lock_angle + offset) * PREVIEW_LINE_LEN,
				])
		"wall":
			var count_w := clampi(int(step.get("count", 8)), 1, 48)
			var spacing := float(step.get("spacing", 28.0))
			var gap_index := int(step.get("gap_index", -1))
			var gap_width := int(step.get("gap_width", 1))
			var side := _lock_dir.orthogonal().normalized()
			var idx := 0
			for i in count_w:
				if gap_index >= 0 and i >= gap_index and i < gap_index + maxi(gap_width, 1):
					continue
				if idx >= _preview_root.get_child_count():
					break
				var offset_w := side * (float(i) - float(count_w - 1) * 0.5) * spacing
				var line := _preview_root.get_child(idx) as Line2D
				line.points = PackedVector2Array([offset_w, offset_w + _lock_dir * PREVIEW_LINE_LEN])
				idx += 1
		_:
			pass


func _clear_preview() -> void:
	if _preview_root != null:
		_preview_root.queue_free()
		_preview_root = null


## 蓄力时让线一明一暗，看得出还在蓄
func _tick_preview_pulse() -> void:
	if _preview_root == null:
		return
	var a := 0.55 + 0.35 * sin(_elapsed * 16.0)
	for line in _preview_root.get_children():
		line.modulate.a = a


## 这条弹道对应哪种弹（判断顺序和 _fire_fan 完全一致）
func _burst_kind_for(step: Dictionary, i: int, count: int) -> BulletKind:
	var mid := int(count / 2)
	if bool(step.get("high_all", false)):
		return BulletKind.HIGH
	if bool(step.get("pierce_all", false)):
		return BulletKind.PIERCE
	if i == mid and bool(step.get("high_middle", false)):
		return BulletKind.HIGH
	if i == mid and bool(step.get("pierce_middle", false)):
		return BulletKind.PIERCE
	return BulletKind.NORMAL


func _preview_color(kind: BulletKind) -> Color:
	match kind:
		BulletKind.PIERCE:
			return Color(0.8, 0.5, 1.0, 1.0)
		BulletKind.HIGH:
			return Color(0.4, 0.95, 1.0, 1.0)
		_:
			return Color(1.0, 0.85, 0.35, 1.0)


# ============================================================
#  护盾（burst 步里写 "shield": true → 开火时上盾）
# ============================================================
#  护盾期间 QTE 伤害被挡下，直到：
#    · 玩家冲刺穿过带 flashable 的弹幕（闪现）→ 破盾 + 直接进 QTE
#    · 一次 QTE 命中 ≥ shield_break_hits（默认 3）→ 破盾，并且这一击的伤害生效

func grant_shield() -> void:
	if shield:
		return
	shield = true
	_shield_pulse = 0.0
	if _shield_line != null:
		_shield_line.visible = true
	_flash_aura(Color(0.45, 0.85, 1.0, 0.9), 1.6, 0.4)
	Fx.burst(global_position, Color(0.45, 0.85, 1.0), 12, 90.0, 2.0, 0.4)
	shield_changed.emit(true)


func break_shield() -> void:
	if not shield:
		return
	shield = false
	if _shield_line != null:
		_shield_line.visible = false
	_flash_aura(Color(1.0, 0.95, 0.6, 0.95), 2.0, 0.35)
	Fx.burst(global_position, Color(0.55, 0.9, 1.0), 16, 130.0, 2.4, 0.45)
	shield_changed.emit(false)


func is_shielded() -> bool:
	return shield


func _tick_shield_visual(delta: float) -> void:
	if not shield or _shield_line == null:
		return
	_shield_pulse += delta
	_shield_line.modulate.a = 0.65 + 0.35 * sin(_shield_pulse * 4.0)


func _build_shield() -> void:
	_shield_line = Line2D.new()
	_shield_line.width = 2.0
	_shield_line.antialiased = true
	_shield_line.default_color = Color(0.45, 0.85, 1.0, 0.9)
	_shield_line.z_index = 2
	_shield_line.visible = false

	var pts := PackedVector2Array()
	for i in 25:
		var angle := TAU * float(i) / 24.0
		pts.append(Vector2(cos(angle), sin(angle)) * 30.0)
	_shield_line.points = pts
	add_child(_shield_line)


# ============================================================
#  环形 / 弹幕墙 / 弹雨（照 DELTARUNE 弹幕包的招式修的）
# ============================================================

## 环形：以自己为圆心均匀撒一圈。phase 是**度**，用来错开第二环。
func _fire_ring(count: int, speed: float = -1.0, kind: BulletKind = BulletKind.NORMAL,
		phase_deg: float = 0.0, flashable: bool = false) -> void:
	count = clampi(count, 1, 48)
	var spd := speed if speed > 0.0 else _t("bullet_speed")
	var phase := deg_to_rad(phase_deg)

	for i in count:
		var angle := TAU * float(i) / float(count) + phase
		_spawn(Vector2.RIGHT.rotated(angle), spd, kind, flashable)


## 弹幕墙：沿"前进方向的垂直方向"排一排。
## gap_index / gap_width 是这招的灵魂 —— 留一条缝让玩家穿过去。
##   count=9, gap_index=4, gap_width=1  →  ● ● ● ● ○ ● ● ● ●
func _fire_wall(count: int, spacing: float, speed: float, kind: BulletKind,
		gap_index: int, gap_width: int, dir: Vector2, flashable: bool = false) -> void:
	count = clampi(count, 1, 48)
	var spd := speed if speed > 0.0 else _t("bullet_speed")
	var side := dir.orthogonal().normalized()

	for i in count:
		if gap_index >= 0 and i >= gap_index and i < gap_index + maxi(gap_width, 1):
			continue
		var offset := side * (float(i) - float(count - 1) * 0.5) * spacing
		_spawn_from(global_position + offset, dir, spd, kind, flashable)


## 弹雨：盒子顶边随机横坐标落下（默认向下）
## explicit_xs 非空 = 蓄力时已经锁定好落点（预览线 = 实际落点）
func _fire_rain(count: int, speed: float = -1.0, kind: BulletKind = BulletKind.NORMAL,
		dir: Vector2 = Vector2.DOWN, flashable: bool = false,
		explicit_xs: Array = []) -> void:
	count = clampi(count, 1, 48)
	var spd := speed if speed > 0.0 else _t("bullet_speed")
	var b := ArenaScript.bounds

	var xs: Array = []
	if explicit_xs.is_empty():
		for _i in count:
			xs.append(randf_range(b.position.x, b.end.x))
	else:
		xs = explicit_xs.duplicate()

	for x in xs:
		var y := (b.position.y - 8.0) if dir.y > 0.0 else (b.end.y + 8.0)
		_spawn_from(Vector2(float(x), y), dir, spd, kind, flashable)


## 轨迹：把 count 颗普通弹沿 points 折线排好，之后让它们沿折线飞。
## points 是世界坐标折线（至少 2 个点）；子弹走完整条折线后沿最后一段方向直飞。
## 仍是普通弹（默认会被掩体挡；可写 pierce / high / flashable / life 覆盖）。
func _fire_path(step: Dictionary) -> void:
	if bullet_container == null:
		return

	var pts := _polyline_points(step)
	if pts.size() < 2:
		return

	var total := 0.0
	var cum := PackedFloat32Array([0.0])
	for i in range(1, pts.size()):
		total += pts[i].distance_to(pts[i - 1])
		cum.append(total)
	if total < 1.0:
		return

	var count := clampi(int(step.get("count", 8)), 1, 48)
	var spacing := maxf(float(step.get("spacing", 30.0)), 1.0)
	var gap := spacing
	if count > 1:
		gap = minf(spacing, total / float(count - 1))

	var spd := _step_speed(step)
	var kind := _kind_from(step)
	var flashable := bool(step.get("flashable", false))
	var life := float(step.get("life", 10.0))

	for i in count:
		var u := gap * float(i)
		var seg := 0
		while seg < pts.size() - 2 and cum[seg + 1] < u:
			seg += 1
		var seg_len := cum[seg + 1] - cum[seg]
		var t := 0.0 if seg_len <= 0.0 else (u - cum[seg]) / seg_len
		var pos := pts[seg].lerp(pts[seg + 1], t)
		var dir := (pts[seg + 1] - pts[seg]).normalized()

		var bullet: Node2D = BULLET_SCENES[kind].instantiate()
		bullet_container.add_child(bullet)
		bullet.global_position = pos
		bullet.set("direction", dir)
		bullet.set("speed", spd)
		bullet.set("elevation", 1 if kind == BulletKind.HIGH else 0)
		bullet.set("damage", int(_t("bullet_damage")))
		bullet.set("life", life)
		bullet.set("flashable", flashable)
		bullet.set("path_points", pts)
		bullet.set("_path_index", seg)


## 激光：一次发射 count 道光束，arc 内均匀张开（360 = 整圈）。
## 每道光束自己走「预警 → 出束（可旋转）→ 淡出」，互不依赖。
## aim=true 时基准角朝玩家（在开火这一瞬间取）；否则用 angle（度）。
## 规则与辅助工具的 laser 发射器一致；激光自带 telegraph，不参与通用 charge。
func _fire_laser(step: Dictionary) -> void:
	if bullet_container == null:
		return

	var cfg := _laser_config(step)
	var origin := global_position + Vector2(float(cfg.offset_x), float(cfg.offset_y))
	var base_angle := deg_to_rad(float(cfg.angle))

	if bool(cfg.aim):
		var target := _player()
		if target != null:
			base_angle = (target.global_position - origin).angle()

	var count := int(cfg.count)
	var arc := float(cfg.arc)
	var full := arc >= 360.0 - 0.001
	var start_angle := base_angle
	var step_angle := 0.0
	if count > 1:
		if full:
			step_angle = TAU / float(count)
		else:
			start_angle = base_angle - deg_to_rad(arc) * 0.5
			step_angle = deg_to_rad(arc) / float(count - 1)

	for i in count:
		var laser: Node2D = LaserScript.new()
		laser.set("angle_deg", rad_to_deg(start_angle + step_angle * float(i)))
		laser.set("telegraph", float(cfg.telegraph))
		laser.set("beam_life", float(cfg.beam_life))
		laser.set("spin", float(cfg.spin))
		laser.set("length", float(cfg.length))
		laser.set("width", float(cfg.width))
		laser.set("damage", int(cfg.damage))
		laser.set("color", cfg.color)
		bullet_container.add_child(laser)
		laser.global_position = origin


## 落雷：每道先预警 telegraph 秒，然后对雷柱线段附近的玩家造成一次伤害
## （无视掩体/高台）。角度用 angle（0=右 / 90=下），长度用 length（默认弹幕盒高度）。
## positions 写了就按列表逐道生成（count 不生效），没写才随机 x 生成 count 道。
## 不是"发弹"动词：不吃 charge / shield / flashable；闪电自带预警，不参与通用 charge。
func _fire_lightning(step: Dictionary) -> void:
	if bullet_container == null:
		return

	var b := ArenaScript.bounds
	var count := clampi(int(step.get("count", 3)), 1, 16)
	var width := maxf(float(step.get("width", _t("lightning_width"))), 4.0)
	var telegraph := maxf(float(step.get("telegraph", _t("lightning_telegraph"))), 0.0)
	var life := maxf(float(step.get("life", _t("lightning_life"))), 0.05)
	var dmg := int(step.get("damage", _t("bullet_damage")))
	var base_angle := float(step.get("angle", 90.0))
	var length := float(step.get("length", _t("lightning_length")))
	if length <= 0.0:
		length = b.size.y

	for info in _lightning_starts(step, count, b, width, base_angle):
		var bolt: Node2D = LightningScript.new()
		bolt.call("setup", info["pos"], float(info["angle"]), length, width, telegraph, life, dmg)
		bullet_container.add_child(bolt)


## 解析每道雷的起点和角度：
##   positions 写了 → 一道一项，count 不再生效；每项可以是
##      数字 x（起点在弹幕盒顶边）、[x, y]（起点，角度用 step 的 angle）、
##      [x, y, angle]（这一道单独角度）、Vector2。
##   positions 没写/空 → 沿用旧行为：在顶边随机 x 生成 count 道竖柱。
func _lightning_starts(step: Dictionary, count: int, b: Rect2, width: float,
		base_angle: float) -> Array:
	var out: Array = []
	var raw: Variant = step.get("positions", null)

	if raw is Array and not (raw as Array).is_empty():
		for entry in raw:
			var start := Vector2.ZERO
			var ang := base_angle
			if entry is Array:
				var arr: Array = entry
				if arr.size() < 2:
					continue
				start = Vector2(float(arr[0]), float(arr[1]))
				if arr.size() >= 3:
					ang = float(arr[2])
			elif entry is Vector2:
				start = entry
			elif typeof(entry) == TYPE_INT or typeof(entry) == TYPE_FLOAT:
				start = Vector2(float(entry), b.position.y)
			else:
				continue
			out.append({"pos": start, "angle": ang})
		return out

	var min_x := b.position.x + width * 0.5
	var max_x := maxf(min_x, b.end.x - width * 0.5)
	for i in count:
		out.append({
			"pos": Vector2(randf_range(min_x, max_x), b.position.y),
			"angle": base_angle,
		})
	return out


## 重锤：在目标地面区域生成一把锤子（占位图悬在上方 + 矩形受击框）。
## 不写 x/y → 打玩家当前位置；写了 x/y → 固定落点（都是区域中心，世界坐标）。
## 锤子自带 telegraph 预警，不参与通用 charge；命中判定只看玩家中心是否在框里。
func _fire_hammer(step: Dictionary) -> void:
	if bullet_container == null:
		return

	var cfg := _hammer_config(step)
	var center := Vector2(float(cfg.x), float(cfg.y))
	if not bool(cfg.has_pos):
		var target := _player()
		if target == null:
			return
		center = target.global_position
	center = ArenaScript.clamp_point(center)

	var hammer: Node2D = HammerScript.new()
	hammer.set("w", float(cfg.w))
	hammer.set("h", float(cfg.h))
	hammer.set("shape", str(cfg.shape))
	hammer.set("radius", float(cfg.r))
	hammer.set("polygon", cfg.polygon)
	hammer.set("telegraph", float(cfg.telegraph))
	hammer.set("damage", int(cfg.damage))
	hammer.set("drop_height", float(cfg.drop_height))
	bullet_container.add_child(hammer)
	hammer.global_position = center


# ============================================================
#  压场：改弹幕盒
# ============================================================

## 压场 / 还原。剧本里这样写：
##   {"t": 2.0, "do": "arena", "w": 480, "h": 240, "time": 1.0}   收窄到 480×240，用 1 秒过渡
##   {"t": 6.0, "do": "arena", "reset": true, "time": 0.8}         还原整屏
##   w/h 不写或 <=0 → 还原；x/y 不写 → 以当前盒子中心缩放
func _do_arena(step: Dictionary) -> void:
	var target := _arena_target(step)

	if _arena_tween != null and _arena_tween.is_valid():
		_arena_tween.kill()

	var time := float(step.get("time", 0.0))
	if time <= 0.0:
		ArenaScript.set_bounds(target)
		_clamp_into_box(target)
		return

	var from := ArenaScript.bounds
	_arena_tween = create_tween()
	_arena_tween.tween_method(
		func(k: float) -> void:
			ArenaScript.set_bounds(Rect2(
				from.position.lerp(target.position, k),
				from.size.lerp(target.size, k))),
		0.0, 1.0, time)
	_arena_tween.finished.connect(func() -> void: _clamp_into_box(target))


func _arena_target(step: Dictionary) -> Rect2:
	var full := Rect2(Vector2.ZERO, ArenaScript.GAME_SIZE)
	if bool(step.get("reset", false)):
		return full

	var w := float(step.get("w", 0.0))
	var h := float(step.get("h", 0.0))
	if w <= 0.0 or h <= 0.0:
		return full

	var center := ArenaScript.bounds.get_center()
	var pos := Vector2(center.x - w * 0.5, center.y - h * 0.5)
	if step.has("x"):
		pos.x = float(step["x"])
	if step.has("y"):
		pos.y = float(step["y"])
	return Rect2(pos, Vector2(w, h))


## 盒子变了之后，敌人自己得站在盒子里 ——
## 不然它射的弹一出膛就在盒外，会被立刻回收（看着像"技能没反应"）
func _clamp_into_box(target: Rect2) -> void:
	var inner := target.grow(-8.0)
	if inner.size.x <= 0.0 or inner.size.y <= 0.0:
		inner = Rect2(target.get_center(), Vector2(1.0, 1.0))
	var p := global_position
	if inner.has_point(p):
		return
	teleport_fx(p.clamp(inner.position, inner.end))


# ---------------- 剧本取值小工具 ----------------

## 这一步的速度：写了 "speed" 就用它，否则用基础速度 × ratio。
## 所以同一段里可以"先慢后快"，不用改这一整只敌人的速度。
func _step_speed(step: Dictionary, ratio: float = 1.0) -> float:
	if step.has("speed"):
		return float(step["speed"])
	return _t("bullet_speed") * ratio


## 整招的弹型（pierce / high）
func _kind_from(step: Dictionary) -> BulletKind:
	if bool(step.get("high", false)):
		return BulletKind.HIGH
	if bool(step.get("pierce", false)):
		return BulletKind.PIERCE
	return BulletKind.NORMAL


## 弹幕墙专用弹型：pierce/high 单写或 pierce_all/high_all 整排都支持
func _wall_kind_from(step: Dictionary) -> BulletKind:
	if bool(step.get("high_all", false)):
		return BulletKind.HIGH
	if bool(step.get("pierce_all", false)):
		return BulletKind.PIERCE
	return _kind_from(step)


## 方向：写 "dir": [x, y] 就用它，否则用 fallback
func _dir_from(step: Dictionary, fallback: Vector2) -> Vector2:
	var d: Variant = step.get("dir", null)
	if d is Vector2 and (d as Vector2).length() > 0.01:
		return (d as Vector2).normalized()
	if d is Array and (d as Array).size() >= 2:
		var arr: Array = d
		var v := Vector2(float(arr[0]), float(arr[1]))
		if v.length() > 0.01:
			return v.normalized()
	return fallback


## 把 path 的 points 解析成世界坐标折线；相邻重复点直接去掉，避免零长度线段
func _polyline_points(step: Dictionary) -> PackedVector2Array:
	var out := PackedVector2Array()
	var raw: Variant = step.get("points", [])
	if not (raw is Array):
		return out
	for p in raw:
		var pt := Vector2.ZERO
		if p is Array and (p as Array).size() >= 2:
			pt = Vector2(float(p[0]), float(p[1]))
		elif p is Vector2:
			pt = p
		else:
			continue
		if out.is_empty() or out[out.size() - 1].distance_to(pt) > 0.001:
			out.append(pt)
	return out


func _dir_to_player() -> Vector2:
	var p := _player()
	if p == null:
		return Vector2.LEFT
	return (p.global_position - global_position).normalized()


## 解析激光参数：剧本字段 > 这只敌人的覆盖 > 全局默认。
## 同时容忍工坊 JSON 的驼峰写法（beamLife / offsetX / offsetY）。
func _laser_config(step: Dictionary) -> Dictionary:
	return {
		"count": clampi(int(step.get("count", 4)), 1, 64),
		"arc": clampf(float(step.get("arc", 360.0)), 0.0, 360.0),
		"angle": float(step.get("angle", 90.0)),
		"aim": bool(step.get("aim", false)),
		"telegraph": maxf(float(step.get("telegraph", _t("laser_telegraph"))), 0.0),
		"beam_life": maxf(float(step.get("beam_life",
			step.get("beamLife", _t("laser_life")))), 0.05),
		"spin": float(step.get("spin", 0.0)),
		"length": maxf(float(step.get("length", _t("laser_length"))), 1.0),
		"width": maxf(float(step.get("width", _t("laser_width"))), 2.0),
		"damage": int(step.get("damage", _t("bullet_damage"))),
		"offset_x": float(step.get("offset_x", step.get("offsetX", 0.0))),
		"offset_y": float(step.get("offset_y", step.get("offsetY", 0.0))),
		"color": _laser_color(step),
	}


## 激光颜色：接受 Color 或 "#rrggbb" 字符串，非法就回退工坊默认粉红
func _laser_color(step: Dictionary) -> Color:
	var fallback := Color(0.984, 0.443, 0.522)
	var raw: Variant = step.get("color", null)
	if raw is Color:
		return raw
	if raw is String:
		return Color.from_string(raw, fallback)
	return fallback


## 解析重锤参数：x/y（区域中心）要么都写 = 固定落点，要么都不写 = 打玩家当前位置。
## 受击范围形状：rect（默认，w×h）/ circle（r，不写 r 时 = min(w,h)/2）/
## ellipse（w、h 是外接矩形宽高）/ polygon（points 是相对中心的 [x,y] 列表）。
## 多边形不够 3 个点或形状名不认识时退回矩形，避免判定失效。
func _hammer_config(step: Dictionary) -> Dictionary:
	var shape := str(step.get("shape", "rect")).to_lower()
	var w := maxf(float(step.get("w", _t("hammer_width"))), 8.0)
	var h := maxf(float(step.get("h", _t("hammer_height"))), 8.0)
	var r := maxf(float(step.get("r", minf(w, h) * 0.5)), 1.0)
	var polygon := PackedVector2Array()

	if shape == "polygon":
		var raw: Variant = step.get("points", [])
		if raw is Array:
			for p in raw:
				if p is Array and (p as Array).size() >= 2:
					polygon.append(Vector2(float(p[0]), float(p[1])))
				elif p is Vector2:
					polygon.append(p)
		if polygon.size() < 3:
			shape = "rect"
	elif shape != "circle" and shape != "ellipse":
		shape = "rect"

	return {
		"has_pos": step.has("x") and step.has("y"),
		"x": float(step.get("x", 0.0)),
		"y": float(step.get("y", 0.0)),
		"w": w,
		"h": h,
		"shape": shape,
		"r": r,
		"polygon": polygon,
		"telegraph": maxf(float(step.get("telegraph", _t("hammer_telegraph"))), 0.0),
		"damage": int(step.get("damage", _t("bullet_damage"))),
		"drop_height": maxf(float(step.get("drop_height", 64.0)), 0.0),
	}


func _do_swap(step: Dictionary = {}) -> void:
	if _swapping:
		return
	_swapping = true

	var from := global_position
	var new_x := 80.0 if from.x > 320.0 else 560.0
	reach_lock = 0.9

	teleport_fx(Vector2(new_x, 180.0))
	_swapping = false

	# 落点离玩家太近 → 把玩家击退
	var target := _player()
	if target == null:
		return
	if absf(target.global_position.x - new_x) >= SWAP_SAFE_DIST:
		return

	_knock_player(step)


## 把玩家击退。落点优先用剧本里写死的 `knock_to`，没写才按"推开"算。
func _knock_player(step: Dictionary) -> void:
	var target := _player()
	if target == null:
		return

	var t: Variant = target

	var to: Variant = step.get("knock_to", step.get("to", null))
	if to is Array and to.size() >= 2:
		if t.has_method("knock_to"):
			t.call("knock_to", Vector2(float(to[0]), float(to[1])))
		return

	if t.has_method("knock_away_from"):
		t.call("knock_away_from", global_position, SWAP_KNOCK_DIST)


## 敌人"闪现"到目标点：原地炸一下 → 粒子流飞过去 → 新位置出现。
## **逻辑位置立刻到位**（子弹从新位置发射），只有画面做延迟。
func teleport_fx(to: Vector2) -> void:
	var from := global_position
	global_position = to

	if from.distance_to(to) < 6.0:
		return

	_fx_token += 1
	var my_token := _fx_token

	sprite.visible = false
	Fx.burst(from, TELEPORT_COLOR, 12, 100.0, 2.0, 0.4)
	Fx.trail(from, to, TELEPORT_COLOR, 0.3, 14)

	await get_tree().create_timer(0.32).timeout

	if my_token != _fx_token or not is_instance_valid(self):
		return                     # 期间又瞬移了一次，交给新的那次收尾

	sprite.visible = true
	sprite.modulate = Color(1.8, 1.8, 1.8)
	var tween := create_tween()
	tween.tween_property(sprite, "modulate", Color.WHITE, 0.35)
	Fx.burst(to, TELEPORT_COLOR, 14, 110.0, 2.2, 0.45)


func _spawn(dir: Vector2, speed: float, kind: BulletKind = BulletKind.NORMAL,
		flashable: bool = false) -> void:
	_spawn_from(global_position, dir, speed, kind, flashable)


## 从任意位置生成一颗弹（弹幕墙 / 弹雨要用）
func _spawn_from(at: Vector2, dir: Vector2, speed: float,
		kind: BulletKind = BulletKind.NORMAL, flashable: bool = false) -> void:
	var bullet: Node2D = BULLET_SCENES[kind].instantiate()
	bullet_container.add_child(bullet)
	bullet.global_position = at
	bullet.set("direction", dir)
	bullet.set("speed", speed)
	bullet.set("elevation", 1 if kind == BulletKind.HIGH else 0)
	# 伤害和寿命也可以每只敌人单独设（不设就是全局默认）
	bullet.set("damage", int(_t("bullet_damage")))
	bullet.set("life", _t("bullet_life"))
	# 带 flashable 的弹：玩家冲刺穿过它 = 闪现（见 bullet.gd / battle.gd）
	bullet.set("flashable", flashable)


# ============================================================
#  受伤
# ============================================================

func take_damage(amount: int) -> void:
	hp = maxi(hp - amount, 0)
	if hp <= 0:
		attacking = false
		died.emit()


# ============================================================
#  表现
# ============================================================

func play_guard() -> void:
	_flash_aura(Color(0.4, 0.7, 1.0, 0.8), 1.25, 0.25)


## 每次 QTE 按对：敌人身上炸一小片粒子（姿势不变，还是防御）
func play_guard_hit() -> void:
	play_guard()
	Fx.burst(global_position, Color(0.55, 0.8, 1.0), 8, 70.0, 1.8, 0.35)


## 破防：四拍全对才播。
## 如果你的敌人图有第 2 帧，就切到第 2 帧（防御 → 破防姿势）；
## 只有 1 帧的话，就只做光环 + 放大 + 抖动。
func play_broken() -> void:
	if sprite.hframes >= 2:
		sprite.frame = 1

	_flash_aura(Color(1.0, 0.92, 0.25, 0.95), 1.9, 0.5)
	Fx.burst(global_position, Color(1.0, 0.9, 0.35), 18, 130.0, 2.4, 0.5)

	sprite.scale = Vector2(1.35, 1.35)
	var tween := create_tween()
	tween.tween_property(sprite, "scale", Vector2.ONE, 0.4)

	_shake()


## 普通受击（没破防）：只有光环 + 抖动，不换姿势
func play_hit() -> void:
	_flash_aura(Color(1.0, 0.85, 0.4, 0.9), 1.5, 0.35)
	Fx.burst(global_position, Color(1.0, 0.85, 0.4), 10, 90.0, 2.0, 0.4)

	sprite.scale = Vector2(1.2, 1.2)
	var tween := create_tween()
	tween.tween_property(sprite, "scale", Vector2.ONE, 0.3)

	_shake()


## 回到防御姿势（新回合开始）
func reset_pose() -> void:
	sprite.frame = 0
	sprite.scale = Vector2.ONE


## 旧名字，保留兼容
func play_break() -> void:
	play_broken()


func _shake() -> void:
	var base := position
	var tween := create_tween()
	for i in 3:
		var offset := Vector2(randf_range(-6.0, 6.0), randf_range(-4.0, 4.0))
		tween.tween_property(self, "position", base + offset, 0.05)
	tween.tween_property(self, "position", base, 0.06)


func _build_aura() -> void:
	var points := PackedVector2Array()
	for i in 20:
		var angle := TAU * float(i) / 20.0
		points.append(Vector2(cos(angle), sin(angle)) * 26.0)
	aura.polygon = points
	aura.color = Color(1, 1, 1, 0)


func _flash_aura(color: Color, grow: float = 1.4, fade: float = 0.3) -> void:
	aura.color = color
	aura.scale = Vector2(grow, grow)

	var tween := create_tween()
	tween.tween_property(aura, "color:a", 0.0, fade)
	tween.parallel().tween_property(aura, "scale", Vector2.ONE, fade)


func _set_aura(color: Color) -> void:
	aura.color = color
	aura.scale = Vector2.ONE
