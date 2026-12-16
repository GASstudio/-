extends Node
## ============================================================
## 音效播放器（Autoload）
## ============================================================
## 用法就一行：
##     Sfx.play("ok")
##
## 为什么要 6 个播放器轮流用？
##   一个 AudioStreamPlayer 同一时间只能放一个声音。
##   连续按 QTE 时，用同一个播放器会"掐断"上一个音。
##   轮流用几个就不会互相打断。
##
## 想加新音效：把 wav 放进 assets/sfx/，然后在 SOUNDS 里加一行。
## ============================================================

## 用 load() 而不是 preload()：
##   新工程刚拉下来时素材还没导入（没有 .import），preload 会在**解析阶段**就报错，
##   整个脚本连带自动加载一起挂掉。load() 是运行时才找，缺文件最多没声音。
var SOUNDS := {
	"hit": load("res://assets/sfx/hit.wav"),        ## 打击 / 造成伤害
	"ok": load("res://assets/sfx/ok.wav"),          ## QTE 按对
	"wrong": load("res://assets/sfx/wrong.wav"),    ## QTE 按错 / 失败
	"win": load("res://assets/sfx/win.wav"),        ## 战斗胜利
	"select": load("res://assets/sfx/select.wav"),  ## 确认 / 进场
	"click": load("res://assets/songs/button04b.wav"),  ## 按钮 / 继续

	# 放光阶段：四个方向四个音高（从高到低：上 > 右 > 左 > 下）
	"cue_up": load("res://assets/sfx/uppress.wav"),
	"cue_right": load("res://assets/sfx/rightpress.wav"),
	"cue_left": load("res://assets/sfx/leftpress.wav"),
	"cue_down": load("res://assets/sfx/downpress.wav"),
}

## 同时能播放几个音（多了会互相打断，一般 4~8 够用）
const VOICE_COUNT := 6

var _players: Array[AudioStreamPlayer] = []
var _next := 0

## 放光提示音专用播放器：保证同一时间只响一个
var _cue_player: AudioStreamPlayer


func _ready() -> void:
	for i in VOICE_COUNT:
		var player := AudioStreamPlayer.new()
		add_child(player)
		_players.append(player)

	_cue_player = AudioStreamPlayer.new()
	add_child(_cue_player)


## 播放一个音效。名字不在 SOUNDS 里就什么都不做（不会报错）。
func play(sound_name: String, volume_db: float = 0.0) -> void:
	if not SOUNDS.has(sound_name):
		push_warning("没有这个音效：%s" % sound_name)
		return

	var player := _players[_next]
	_next = (_next + 1) % VOICE_COUNT

	player.stream = SOUNDS[sound_name]
	player.volume_db = volume_db
	player.pitch_scale = randf_range(0.9, 1.1)
	player.play()


## 放光提示音：**新的会打断旧的**，保证同一时间只响一个。
## 用在 QTE 放光阶段 —— 那里每 0.57 秒就响一下，
## 如果音效本身比这还长（比如 1 秒），用普通 play() 就会两三个音叠在一起。
func play_cue(sound_name: String, volume_db: float = 0.0) -> void:
	if not SOUNDS.has(sound_name):
		push_warning("没有这个音效：%s" % sound_name)
		return

	_cue_player.stop()
	_cue_player.stream = SOUNDS[sound_name]
	_cue_player.volume_db = volume_db
	_cue_player.pitch_scale = 1.0     # 提示音不要随机变调，不然音高会乱
	_cue_player.play()
