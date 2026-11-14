# 游戏骨架 · 探索 → 战斗 → 回探索

这是一个**能跑通整个循环**的最小工程。战斗系统已经接好了，
你在它上面加内容就行，不用再碰场景切换和状态传递。

## 怎么跑

1. Godot 4.7 → 导入 → 选这个文件夹的 `project.godot`
2. `F5` 从探索地图开始（完整流程）
3. **WASD** 走动，**撞到史莱姆**就进战斗

> **F5 = 跑整个项目**（从 `explore.tscn` 开始，会读存档）
> **F6 = 只跑当前打开的场景** —— 调弹幕时用这个最快，
> 直接打开 `battle_boss.tscn` 按 F6 就是真 Boss 战（不用走地图）。
> 这个兜底写在 `battle.gd` 的 `DEBUG_ENEMY_BY_SCENE` 里。

## 循环长什么样

```
探索地图 explore.tscn
   │  碰到敌人（world_enemy.gd）
   ↓
Game.start_battle("slime_a")      ← 记住在打谁，切场景
   │
   ↓
战斗 battle.tscn
   │  打赢 / 打输（停 1.4 秒）
   ↓
结算界面 result.tscn              ← 显示「胜利/被击败」+ 战绩
   │  按 空格 / 回车
   ↓
Game.finish_battle()  → 写存档 → 回 explore.tscn
   │  打赢过的敌人出生时就自己消失
   ↓
（继续找下一只；全清完后按 R 可以重开一轮）
```

## 音效

已经接好了，一行调用：

```gdscript
Sfx.play("ok")              # 默认音量
Sfx.play("hit", -6.0)       # 小声一点
```

| 名字 | 用在哪 |
|---|---|
| `ok` | QTE 按对 |
| `wrong` | QTE 按错 / 战斗失败 |
| `hit` | 造成伤害 |
| `win` | 战斗胜利 |
| `select` | 碰到敌人 |

音频在 `assets/sfx/*.wav`，**是程序生成的占位音**。
找到更好的素材后，**用同名文件覆盖即可，代码一行不用改**。

想加新音效：放进 `assets/sfx/`，然后在 `scripts/sfx.gd` 的 `SOUNDS` 里加一行。

> 完整教程见 [L15 音效怎么做](../../15-音效怎么做.md)。

## 存档

- 位置：`user://save.json`
  （Windows 上在 `C:\Users\你的名字\AppData\Roaming\Godot\app_userdata\回合制战斗 · 骨架\`）
- 存什么：`player_hp`（血量）、`defeated`（打赢过谁）
- 什么时候存：**每次结算界面按继续**时自动存
- 什么时候读：游戏启动时自动读

**想从头玩**：把地图上的敌人全清完，按 `R` 会清存档重开。
（或者直接删上面那个 `save.json`。）

存档是明文的 JSON，打开就能看懂：

```json
{
	"defeated": ["slime_a", "slime_b"],
	"player_hp": 13,
	"version": 1
}
```

## 文件分工

| 文件 | 管什么 |
|---|---|
| `scripts/game.gd` | **全局状态 + 存档**：血量、打赢过谁、当前在打谁、存读盘 |
| `scripts/sfx.gd` | **音效播放器**：`Sfx.play("名字")`，6 个播放器轮流用 |
| `scripts/explore.gd` | 探索场景：数剩余敌人；全清后按 R 重开 |
| `scripts/explore_player.gd` | 半俯视角的玩家（不旋转、只翻面、脚下有阴影） |
| `scripts/world_enemy.gd` | 地图上的敌人：碰到就进战斗；打赢过的不再出现；可设出场条件 |
| `scripts/result.gd` | 结算界面：显示胜负，按空格继续 |
| `scripts/enemy.gd` | 敌人数据表 `ENEMY_DATA` + 弹幕播放器 |
| `scripts/battle.gd` 等 | 战斗系统（从 battle-prototype 搬过来的） |

## 我想加东西，改哪里

### 加一只地图敌人

1. 在 **`scripts/enemy.gd` 的 `ENEMY_DATA` 里加一项**（复制 `slime_b` 改数值）
2. 复制 `scenes/world_enemy.tscn`，拖进 `explore.tscn` 的 `Entities` 下
3. 检查器里改两个值：
   - **Enemy Id**：必须和 `ENEMY_DATA` 里的键一模一样
   - **Battle Scene**：用哪张战斗场地（默认 `battle.tscn`）

> `Entities` 的 `y_sort_enabled` 已经打开了，敌人和玩家会自动按前后遮挡。

### 现在的敌人（数据都在 `enemy.gd` 的 `ENEMY_DATA` 里）

| id | 血量 | 模式 | 段数 | 场地 | 出场条件 |
|---|---|---|---|---|---|
| `slime_a` | 40 | 循环 | 1 段 | `battle.tscn` | 一直在 |
| `slime_b` | 56 | 循环 | 2 段 | `battle.tscn` | 一直在 |
| `slime_c` | 72 | **追猎** | 3 段 + 2 条路线 | `battle_cover.tscn` | 一直在 |
| `boss` | **140** | **追猎** | 3 段 + 3 条路线 | `battle_boss.tscn` | **三只杂兵全打完才出现** |

Boss 的出场条件写在 **`enemy.gd` 的 `ENEMY_DATA`** 里（boss 那一项）：

```gdscript
"boss": {
	"hp": 140,
	"mode": "chase",
	"after_player_turn": "player_reset",
	# 出场条件：这几个敌人 id 都打赢了，我才会出现在地图上
	"requires": ["slime_a", "slime_b", "slime_c"],
	...
```

- 留空或不写 → **一直都在**
- 写了几个 id → **全部打赢才出现**
- **每次进地图都会检查**，所以清完第三只杂兵、回到地图时，Boss 就冒出来了

> 为什么不写在场景里？因为场景属性（`PackedStringArray` 那种）在编辑器重存场景时
> 有概率被丢掉，放在数据表里更稳，而且和自己改弹幕的地方在一起。

### 给某个敌人改弹幕

打开 `scripts/enemy.gd`，找到 `ENEMY_DATA` 里对应的键：

```gdscript
"slime_a": {
	"hp": 40,
	"mode": "loop",                    # loop 循环 / chase 追猎
	"after_player_turn": "boss_swap",  # boss_swap 玩家不动 / player_reset 退回远处
	"modules": [                       # 段落表：站位 + 弹幕
		{
			"pos": Vector2(520, 180),
			"script": [
				{"t": 0.4, "do": "aimed"},
				{"t": 1.6, "do": "fan", "count": 5, "spread": 60.0},
			],
		},
	],
	"routes": [[0]],                   # 追猎模式走哪几段
},
```

**改这一块就够了**，血量、模式、站位、弹幕、路线都在同一个地方。

> ⚠️ **战斗里的"站位"是 `pos` 这一行**，不是 `battle.tscn` 里 Enemy 节点摆的位置。
> 场景里的位置只在**没写 `pos`** 的时候才会被用到 ——
> 想快速试位置：把 `"pos"` 删掉，直接在场景里拖 Enemy。

### 两种模式的"没抓到"分别怎么处理

| 模式 | 一段放完还没抓到 |
|---|---|
| 循环 `loop` | 敌人原地重复这一套，**玩家留在原地**（位置不倒退） |
| 追猎 `chase` | 这一段原地重来，**玩家留在原地**（不会把人拉回起点） |

> 之前追猎模式会把玩家拉回"本回合起点"，但起点是按**第 1 段**的敌人位置算的。
> 如果敌人中途跑到左边，起点（最左边）就正好在敌人旁边 → **一拉回去就立刻算"冲到了"**。
> 所以现在改成**谁也不动，原地重来**。

> 动作的完整写法见 [L14](../../14-弹幕剧本怎么写.md)。

### 做一张新的战斗场地

1. 复制 `scenes/battle.tscn` → 改名（比如 `battle_cover.tscn`）
2. 改 `Cover` 下面的掩体位置和大小（**视觉和 `CollisionShape2D` 要一起改**）
3. 在敌人的 `Battle Scene` 里选它

> 场地不用写脚本，`battle.gd` 只认节点名字：
> `Player` / `Enemy` / `Bullets` / `UI` / `Cover`。
> 台子是可选的（`battle_cover.tscn` 就没有）。

### 加一张新地图

1. 复制 `explore.tscn` → 改名
2. 改 `Game.finish_battle()` 里回去的场景路径
3. （以后要做多地图，就在 `Game` 里记一个 `current_map`）

### 改半俯的观感

`explore_player.gd` 顶部：

```gdscript
const SPEED := 150.0          # 走路速度
const SPRITE_OFFSET_Y := -14.0 # 贴图相对脚底的偏移
```

阴影在 `explore_player.tscn` 的 `Shadow` 节点，改 `position.y` 调它贴不贴地。

### 改战斗

战斗部分完全没动过，还是 [L12](../12-回合制战斗原型.md) 和 [L14](../14-弹幕剧本怎么写.md) 里那套。
弹幕、模式、路线都在 `scripts/enemy.gd` 和 `scripts/battle.gd` 里改。

## 现在还是占位的

- 美术：全是色块和两张小图
- 音效：没有
- 关卡：只有这一个房间
- 战斗入口：碰到就打，没有对话/演出
- 剧情：没有

## 已修过的坑（记一下，以后别踩）

**在碰撞回调里直接切场景会报错**：

```
ERROR: Removing a CollisionObject node during a physics callback is not allowed
```

因为 `change_scene_to_file` 会立刻删掉正在处理碰撞的节点。
解决办法是 `get_tree().call_deferred("change_scene_to_file", 路径)`（`game.gd` 里已经这么写了）。

**JSON 存回来的数字会变成浮点**

`JSON.stringify({"hp": 20})` 存进去是 `20`，读出来 `JSON.parse_string` 给你的是 `20.0`
（float）。所以读档时要用 `int(...)` 转一下，不然血量会变成 `20.0` 这种怪值。
