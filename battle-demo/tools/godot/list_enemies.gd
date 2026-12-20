extends Node
## ============================================================
## 把敌人数据表打成一行 JSON（给 MCP / 脚本用）
## ============================================================
## 用法：
##   Godot --headless --path <工程> res://tools/godot/list_enemies.tscn
##
## 输出：一行 `ENEMY_JSON=[...]`，前面是引擎横幅，解析时只认那行。
##
## 为什么用场景而不是 --script：
##   --script 跑带 class_name 的工程脚本时，Godot 4.7.2 会在启动阶段卡住不退出
##   （实测 20 秒无响应）；换成普通场景就没这个问题。
## ============================================================

const Enemy := preload("res://scripts/enemy.gd")


func _ready() -> void:
	var rows: Array = []
	for id in Enemy.ENEMY_ORDER:
		var d: Dictionary = Enemy.get_data(id)
		rows.append({
			"id": str(id),
			"name": str(d.get("name", "")),
			"kind": str(d.get("kind", "normal")),
			"hp": int(d.get("hp", 0)),
			"mode": str(d.get("mode", "loop")),
			"field": str(d.get("field", "")),
			"modules": (d.get("modules", []) as Array).size(),
			"rounds": (d.get("rounds", d.get("routes", [])) as Array).size(),
			"bullet_speed": float(d.get("bullet_speed", 210.0)),
		})

	print("ENEMY_JSON=" + JSON.stringify(rows))
	get_tree().quit()
