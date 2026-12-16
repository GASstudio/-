extends Node
## ============================================================
## 背景音乐（Autoload，名字叫 Music）
## ============================================================
## 和音效的区别：
##   音效   → 短、一次一个、每次重放（Sfx）
##   背景乐 → 长、循环、跨场景不停、切换要淡入淡出（Music）
##
## 用法：
##   Music.play_music("explore")     进入探索
##   Music.play_music("battle")      进入战斗
##   Music.stop_music()              淡出停掉
##
## 它是 Autoload，所以**切场景不会中断**（这正是背景音乐要的效果）。
## ============================================================

## 同样用 load() 而不是 preload()：素材没导入时不要让整个脚本解析失败
var TRACKS := {
	"battle": load("res://assets/bgm/realbattle.wav"),
}

const VOLUME_DB := -14.0    ## 比音效小一截，别盖过人声和打击音
const FADE_TIME := 0.8      ## 切歌的淡入淡出时长

var _player_a: AudioStreamPlayer
var _player_b: AudioStreamPlayer
var _active: AudioStreamPlayer
var _idle: AudioStreamPlayer
var _current := ""
var _fade_tween: Tween = null    ## 当前淡入/淡出 tween（重播/急停时先掐掉旧的）


func _ready() -> void:
	_player_a = _make_player()
	_player_b = _make_player()
	_active = _player_a
	_idle = _player_b


func _make_player() -> AudioStreamPlayer:
	var player := AudioStreamPlayer.new()
	player.volume_db = VOLUME_DB
	add_child(player)
	return player


## 换一首 BGM（同一首正在放就什么都不做）
func play_music(track: String) -> void:
	if _current == track and _active != null and _active.playing:
		return

	var stream: AudioStream = TRACKS.get(track)
	if stream == null:
		push_warning("没有这首 BGM：%s" % track)
		return

	_current = track
	_enable_loop(stream)

	if _fade_tween != null and _fade_tween.is_valid():
		_fade_tween.kill()

	# 两个播放器轮换：新的淡入，旧的淡出
	var old := _active
	_active = _idle
	_idle = old

	_active.stream = stream
	_active.volume_db = -45.0
	_active.play()

	_fade_tween = create_tween()
	_fade_tween.tween_property(_active, "volume_db", VOLUME_DB, FADE_TIME)
	if old.playing:
		_fade_tween.parallel().tween_property(old, "volume_db", -45.0, FADE_TIME)
		_fade_tween.chain().tween_callback(old.stop)


## 淡出停掉（比如进结算、或者想静音）
func stop_music(fade: float = 0.6) -> void:
	_current = ""
	if _active == null or not _active.playing:
		return

	if _fade_tween != null and _fade_tween.is_valid():
		_fade_tween.kill()

	_fade_tween = create_tween()
	_fade_tween.tween_property(_active, "volume_db", -60.0, fade)
	_fade_tween.tween_callback(_active.stop)


## 让音频循环播放
## WAV 可以运行时改；OGG 需要在导入面板里勾 Loop（见教程）
func _enable_loop(stream: AudioStream) -> void:
	if stream is AudioStreamWAV:
		var wav := stream as AudioStreamWAV
		wav.loop_mode = AudioStreamWAV.LOOP_FORWARD
		wav.loop_begin = 0
		wav.loop_end = int(wav.get_length() * wav.mix_rate)
