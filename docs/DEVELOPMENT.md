# 开发手册 · 探索 → 战斗 → 回探索

> 返回 [README](../README.md) · 项目定位、许可与声明见根目录 README。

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

## 战斗表现：帧表约定（已预留，画好就自动生效）

战斗**只用侧面**，不用正面。代码已经按下面的帧顺序写好了，
你只要把图画对、换贴图，**一行代码都不用改**。

### 我方（`scenes/player.tscn` 的 `Sprite2D`）

| 帧 | 内容 | 什么时候播 |
|---|---|---|
| 0 | 待机（侧面站着） | 平时、每回合开始 |
| 1 | QTE 第 1 次按对 | 按第 1 键 |
| 2 | QTE 第 2 次按对 | 按第 2 键 |
| 3 | QTE 第 3 次按对 | 按第 3 键（第 4 键保持第 3 帧） |
| 4 | 被击退·第 1 帧 | 被敌人震开 |
| 5 | 被击退·第 2 帧 | ↓ |
| 6 | 被击退·第 3 帧 | ↓ 播完才在落点出现 |

**一共 7 帧**（1 待机 + 3 QTE + 3 击退）。
把 `hframes` 改成 **7**，贴图换成你的图即可。

> 帧数 **少于 7** 时，代码自动退回旧表现（挤压放大 / 平滑推走），不会报错。

### 敌人（`scenes/enemy.tscn` 的 `Sprite2D`）

| 帧 | 内容 |
|---|---|
| 0 | 防御姿势（一直用这个） |
| 1 | 破防姿势（四拍全对时切过去） |

**一共 2 帧**，`hframes = 2`。只有 1 帧也行，那就没有破防姿势，只剩光环+抖动。

### 已经做好的表现（现在就能看到）

| 时刻 | 表现 |
|---|---|
| 每次 QTE 按对 | 敌人身上炸一圈**粒子**（蓝色） |
| 四拍全对（破防） | 敌人切破防帧 + 黄光 + 抖动 + **额外停顿 0.9 秒** |
| 敌方位移（**每次换位置都算**：换段、换边、瞬移） | 原地炸粒子 → 粒子流飞到目标点 → 敌人在那边出现 |
| 我方被击退 | 本体消失 → 三帧旋转幻影飞走 → 落地后出现（需要 7 帧图）；落点可由剧本 knock_to 写死 |

粒子效果在 `scripts/fx.gd`（Autoload `Fx`），想改颜色/形状/数量都调这里。
## 占位美术：探索角色（风衣男）

探索角色现在是**AI 生成 + 程序压成像素画**的风衣男：棕色风衣、短胡茬、乱发，
三方向（正面 / 背面 / 侧面），每方向 6 帧。

| 项 | 值 |
|---|---|
| 精灵表 | `assets/hero/explore/explore_sheet.png`（18 帧，每帧 48×64） |
| 人物实际高度 | **56 px** |
| 缩放 | `Sprite2D.scale = 1` |
| 脚底偏移 | `position.y = -21`（脚底在第 61 行） |
| 阴影 | `Shadow.scale = 0.62` |
| 碰撞 | `radius = 10` |

### 帧布局（每块 6 帧）

| 块 | 帧 | 内容 |
|---|---|---|
| 朝下 0~5 | 0、1 | 待机 —— **只有风衣下摆左右摆**（头/肩/腿都不动） |
| | 2~5 | 走路：迈右脚 → 过渡 → 迈左脚 → 过渡 |
| 朝上 6~11 | 同上 | 背面 |
| 朝右 12~17 | 同上 | 侧面，朝左用 `flip_h` |

### 源文件

`assets/hero/explore/src_coat/` 里存着三张原始立绘（front / side / back，28×56 / 22×56 / 24×56），
想重排帧直接改它们再拼表。

> 生成流程：`draw_image` 出品红色底拼豆风图 → `pixelize.py` 压成 db32 像素画 →
> 手定调色板归色 → 程序拼 18 帧（风衣段左右平移 = 摆动，腿段平移 = 走路）。
> 旧的机器人角色备份在 `explore_sheet_prev.png`。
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
| `click` | 结算界面按"继续" |
| `cue_up` / `cue_right` / `cue_left` / `cue_down` | **放光阶段的四个方向**（上最高、下最低） |

音频在 `assets/sfx/*.wav`，**是程序生成的占位音**。
找到更好的素材后，**用同名文件覆盖即可，代码一行不用改**。

想加新音效：放进 `assets/sfx/`，然后在 `scripts/sfx.gd` 的 `SOUNDS` 里加一行。

> 音频文件统一放在 `assets/sfx/`，新增音效时同步更新 `scripts/sfx.gd` 的 `SOUNDS`。

## 背景音乐

也是 Autoload，切场景不断，带淡入淡出：

```gdscript
Music.play_music("explore")    # 探索（explore.gd 里已经调了）
Music.play_music("battle")     # 战斗（battle.gd 里已经调了）
Music.stop_music()             # 淡出停掉
```

| 文件 | 用途 | 时长 |
|---|---|---|
| `assets/bgm/explore.wav` | 探索 | 13 秒循环 |
| `assets/bgm/battle.wav` | 战斗 | 6 秒循环 |

两首都是**程序生成的占位音乐**，换曲子时保持文件名就自动生效。

> 注意：**WAV 可以在代码里开循环，OGG 必须在导入面板勾 Loop**。详见教程第十节。

## 第一幕开场：车站（2026-12-10 加）

现在按 F5 进去看到的是**第一幕开场**，顺序是：

```
出生在站台最左边
   │  自动放两句旁白（只在第一次进游戏时放）
   ↓
往右走，走到戴帽子的委托人身上
   │  对话：给委托 + 问"你为什么要去那座山？"
   ↓
三只史莱姆同时在场上出现（之前是藏起来的）
   │  撞谁打谁
   ↓
通道清空 → 左上角提示按 R 重开
```

### 剧情标记（`Game.flags`）

"故事走到哪一步"和"打赢过谁"是两回事，所以分开存：

| 标记 | 什么时候设上 | 谁在等它 |
|---|---|---|
| `act1_intro` | 开场旁白放完 | 下次进场景不再重播 |
| `act1_task_taken` | 和委托人说完话 | 三只史莱姆靠它"到点才出现" |

用法：

```gdscript
Game.has_flag("act1_task_taken")   # 问
Game.set_flag("act1_task_taken")   # 记（会存档，并发 flag_set 信号）
```

标记写进 `save.json` 的 `flags` 数组，`Game.reset_progress()`（按 R）会一起清掉。
旧存档（v1，没这一段）照样能读。

### 对话框怎么用

```gdscript
await Dialog.play([
    "旁白两句，可以不带名字。",
    {"name": "委托人", "text": "护送一批货。", "color": Color(1, 0.8, 0.4)},
])
```

- 空格 / 回车 / 鼠标左键：打字机没打完就先打完，打完了就下一句
- `await` 到玩家全部看完才返回，所以可以直接接着写剧情
- 打开期间 `Dialog.is_open == true`，`explore_player.gd` 看到就不让动
- 只想播一次：`await Dialog.play_once("act1_intro", Lines.lines("intro"))`（播完自动记标记）
- **切场景时对话框会自己收起**。它是 Autoload，不跟着场景一起死；
  所以记住"这段对话是在哪个场景开的"，一旦 `current_scene` 变了就关掉。
  不这么做的话，用开发者面板从车站跳战斗，车站的开场旁白会飘到战斗画面上继续显示。

**加一段新对话**：在 `scripts/lines.gd` 的 `LINES` 里加一个 key，然后在 NPC 的
`Dialogue Key` 里填这个 key。场景和代码都不用改。

### 加一个 NPC

1. 复制 `scenes/talk_npc.tscn`，拖进 `explore.tscn` 的 `Entities` 下
2. 检查器里填三个值：
   - **Dialogue Key**：`lines.gd` 里的 key
   - **Flag Key**：说完记哪个标记（留空 = 不记，可以反复搭话）
   - **Repeat Key**：已经说过之后再撞他说哪段（留空 = 不再理你）

### 敌人"到点才出现"

`world_enemy.tscn` 新加了一个属性 **Requires Flag**（默认空 = 一直在）。
填了标记名，它就先隐藏、关掉碰撞区，等 `Game.set_flag()` 喊到这个名字才当场出现
（不是 `queue_free` 掉，因为玩家正站在场景里，要它冒出来）。

Boss 的 `requires`（打赢过谁）是另一套，两套可以同时用。

## 中文字体（2026-12-10 修）

**以前全游戏的中文都是方框。** Godot 默认字体是 Open Sans，没有汉字字形，
`Label` 会拿豆腐块顶上 —— 但看上去只是"字怪怪的"，很容易以为是字号问题。

修法：`assets/fonts/cjk_font.tres` 是一个 `SystemFont`，直接用系统里的字体
（微软雅黑 → 雅黑 → 黑体 → 宋体 依次尝试，系统里总有一个），
然后 `project.godot` 里一行：

```ini
[gui]
theme/custom_font="res://assets/fonts/cjk_font.tres"
```

这样**全项目所有 UI 文字**都自动带上中文，不用逐个节点设置，
也不用往仓库里塞几十兆的字体文件。

## 战斗角色（暂时没换）

战斗用的还是旧的一套独立图：

| 用途 | 精灵表 | 每帧 |
|---|---|---|
| 战斗 | `assets/hero/hero_side_sheet.png` | 32×48，6 帧 |

**探索和战斗是两套独立的图，改一边不影响另一边。**
战斗角色以后要换形象时，按上面「战斗表现：帧表约定」那节的 7 帧去画，
换 `scenes/player.tscn` 的贴图 + `hframes = 7` 就自动生效。

## 战斗调试场（开发战斗专用）

调战斗**不用走地图**：编辑器里打开 `scenes/battle_lab.tscn`，按 **F6**。

它不复制任何战斗逻辑——把原来的 `battle.tscn` / `battle_cover.tscn` /
`battle_boss.tscn` 按需实例化进来，跑的仍是 `battle.gd` / `enemy.gd` / `player.gd`。
改了战斗代码，调试场里看到的就是改完的样子。

### 按键

| 键 | 作用 |
|---|---|
| **Tab** | 换场地（battle ↔ battle_cover ↔ battle_boss），可以拿同一个敌人试不同场子 |
| **R** | 重开当前这一场 |
| **H** | 收起/展开左边面板 |
| **G + J** | 唤出开发者面板（切敌人 / 无敌 / 慢放 / 跳场景 都在里面） |

> **切敌人不在这个场景里做了**：数字键 1~4 已经去掉。
> 打开开发者面板（G+J）→「战斗目标」选敌人 → 回车直接开打，
> 或者「跳转到场景」选"调试场"再进。调试场进来时用的就是面板里选中的那只。
>
> 敌人默认用哪张场地，写在 `ENEMY_DATA` 的 `"field"` 里，调试场和开发者面板都读它。

### 面板上能读到什么

```
敌人  slime_c  [3/4]  HP 72/72     ← id、第几只、血量
场地  cover
模式  追猎  段 1/2  路线 1          ← 追猎看路线，循环看段
状态  敌方回合                      ← 状态机当前在哪
本段  0.3 / 3.2 秒                  ← 这段剧本放到哪了（调节奏靠它）
子弹  1 枚
玩家  (60,180)  台 0  冲刺 3
      HP 20/20  无敌 0.0
速度  x0.25  无敌 关
```

我方回合时会多两行：QTE 的正确顺序（`↑←↓→`）、已经按到第几拍、当前命中数，
以及**现在结算会打多少伤害**。

> 打完之后**不跳结算界面**：`battle.gd` 有个 `skip_result_screen` 开关，
> 只有调试场会打开它。所以赢了/输了都停在战斗里，直接 R 重开或 1~4 换人。

> ⚠️ `ENEMY_DATA` 是脚本里的常量，**改完要重新跑**（F6 停掉再来），
> 不能在调试场里热更新。

## 开发者面板（G + J）

**同时按 G 和 J**（按住一个再按另一个也行）唤出，再按一次或 Esc 收起。
它是全局的：车站、战斗、结算、战斗调试场里都能开。

```
┌─ 开发者面板 ─────────────────── G+J / Esc 收起 ┐
│ 场景 BattleLab  HP 20/20  剧情标记 0  已击败 0  │
├────────────────────────────────────────────────┤
│ ▶ 无敌模式                                    开 │
│   时间流速                                 x1.00 │
│   无限冲刺                                    关 │
│   回满生命                                  执行 │
│   敌人削到 1 血                             执行 │
│   立即击杀当前敌人                          执行 │
│   跳转到场景                                 车站 │
│   战斗目标（回车开打）                  slime_c │
│   写入全部剧情标记                          执行 │
│   清存档并回车站                            执行 │
│   重开当前场景                              执行 │
└────────────────────────────────────────────────┘
```

**↑↓ 选择　←→ 改值　回车 执行　Esc / G+J 收起**

### 场景跳转也在面板里

「跳转到场景」←→ 可选项：

| 选项 | 去哪里 |
|---|---|
| 车站 | `explore.tscn`（满血、保留已有存档进度） |
| 战斗 | 用「战斗目标」选中的那只开打，场地取 `ENEMY_DATA` 的 `"field"` |
| 调试场 | `battle_lab.tscn`，**初始敌人 = 面板里选中的那只** |
| 结算 | `result.tscn`（造一个"刚打赢"的结果出来，方便调界面） |

「战斗目标」回车 = 不等「跳转到场景」，直接用这只开打。

> 因为场景能在面板里随便跳，其他场景里就**不再留数字键切敌人**了 —— 入口只有一处，
> 不会出现"面板选的是 slime_c、场景里按 3 却打了别的"这种错位。

### 几个设计上的要点

- **打开时会暂停游戏**（`get_tree().paused = true`，面板自己设成 `PROCESS_MODE_ALWAYS`）。
  这是必须的：战斗里方向键是 QTE 输入，不暂停的话在菜单里按 ↑↓ 会同时被 QTE 吃掉。
- **为什么是 G+J**：字母键里没有游戏在用这两个，而且"两个键同时"不会被正常操作误触。
  单独按 G 或 J 什么都不做。
- **无敌 / 慢放 / 无限冲刺只在这里管一份**。战斗调试场不再自己做这些开关，只显示状态，
  免得两处各记一套、改一处忘另一处。
- **「战斗」和「调试场」都读 `ENEMY_DATA` 的 `"field"`**，所以在面板里选谁就打到它该在的场地，
  不用关心是哪张场景。
- 「回满生命」同时写 `Game.player_hp`，所以打完回地图也是满血（正常流程下血量是带走的）。
- 「立即击杀当前敌人」走的是正常的死亡流程（`take_damage` 到 0），所以能看到胜利演出。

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
| `scripts/game.gd` | **全局状态 + 存档**：血量、打赢过谁、剧情标记、当前在打谁、存读盘 |
| `scripts/lines.gd` | **所有台词**（按 key 取），改剧情只动这个文件 |
| `scripts/dialog.gd` | **对话框**（Autoload `Dialog`）：打字机、空格翻页、播完才返回 |
| `scripts/talk_npc.gd` | 地图 NPC：走过去就说话、说完记标记、头顶「！」 |
| `scripts/battle_lab.gd` | **战斗调试场**（开发用）：秒切敌人/场地、状态面板 |
| `scripts/dev_panel.gd` | **开发者面板**（Autoload `DevPanel`，G+J）：无敌/慢放/无限冲刺/直接开打/改存档 |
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
| `slime_a` | 40 | 循环 | 1 段 | `battle.tscn` | 接过委托后 |
| `slime_b` | 56 | 循环 | 2 段 | `battle.tscn` | 接过委托后 |
| `slime_c` | 72 | **追猎** | 3 段 + 2 条路线 | `battle_cover.tscn` | 接过委托后 |
| `boss` | **140** | **追猎** | 3 段 + 3 条路线 | `battle_boss.tscn` | **三只杂兵全打完才出现** |

> 前三只的"接过委托后"是 `world_enemy.tscn` 的 **Requires Flag** = `act1_task_taken`，
> 不是 `ENEMY_DATA` 里的 `requires`。Boss 用的是 `requires`（打赢过谁）。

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

> 动作的完整写法见 `scripts/enemy.gd` 中 `ENEMY_DATA` 的示例。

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

战斗部分还是原来的回合制战斗原型那套。
弹幕、模式、路线都在 `scripts/enemy.gd` 和 `scripts/battle.gd` 里改。

## 现在还是占位的

- 美术：探索角色是压好的像素画；NPC / 敌人 / 场景还是色块和旧占位图
- 音效：全是程序生成的占位音
- 关卡：第一幕只有"车站"这一个房间。**打完三只史莱姆之后还没有下文**
  （剧本里的第 4 步「仓库」、以及第二幕地牢都还没做）
- 剧情：第一幕的车站开场和委托已经进游戏了；第二、三幕只有剧本，没进游戏

## 已修过的坑（记一下，以后别踩）

**中文全是方框**：Godot 默认字体 Open Sans 没有汉字字形。别去调字号/字距，
要在 `[gui] theme/custom_font` 里挂一个 `SystemFont`（见上面「中文字体」那节）。

**`class_name` 靠全局类缓存，缓存没刷新就报 `Identifier not declared`**：
`lines.gd` 一开始写成 `class_name Lines`，跑起来直接 Parse Error，
只有编辑器重扫过 `.godot/` 才行。现在改成每个用它的脚本头上写
`const Lines := preload("res://scripts/lines.gd")`，每次都当场解析，稳。

**在碰撞回调里直接切场景会报错**：

```
ERROR: Removing a CollisionObject node during a physics callback is not allowed
```

因为 `change_scene_to_file` 会立刻删掉正在处理碰撞的节点。
解决办法是 `get_tree().call_deferred("change_scene_to_file", 路径)`（`game.gd` 里已经这么写了）。

**JSON 存回来的数字会变成浮点**

`JSON.stringify({"hp": 20})` 存进去是 `20`，读出来 `JSON.parse_string` 给你的是 `20.0`
（float）。所以读档时要用 `int(...)` 转一下，不然血量会变成 `20.0` 这种怪值。
