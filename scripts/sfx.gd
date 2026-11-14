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

const SOUNDS := {
	"hit": preload("res://assets/sfx/hit.wav"),        ## 打击 / 造成伤害
	"ok": preload("res://assets/sfx/ok.wav"),          ## QTE 按对
	"wrong": preload("res://assets/sfx/wrong.wav"),    ## QTE 按错 / 失败
	"win": preload("res://assets/sfx/win.wav"),        ## 战斗胜利
	"select": preload("res://assets/sfx/select.wav"),  ## 确认 / 进场
}

## 同时能播放几个音（多了会互相打断，一般 4~8 够用）
const VOICE_COUNT := 6

var _players: Array[AudioStreamPlayer] = []
var _next := 0


func _ready() -> void:
	for i in VOICE_COUNT:
		var player := AudioStreamPlayer.new()
		add_child(player)
		_players.append(player)


## 播放一个音效。名字不在 SOUNDS 里就什么都不做（不会报错）。
func play(sound_name: String, volume_db: float = 0.0) -> void:
	if not SOUNDS.has(sound_name):
		push_warning("没有这个音效：%s" % sound_name)
		return

	var player := _players[_next]
	_next = (_next + 1) % VOICE_COUNT

	player.stream = SOUNDS[sound_name]
	player.volume_db = volume_db
	player.play()
