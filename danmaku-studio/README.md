# 弹幕工坊 · 《巅峰之作_战斗》适配版

给 `D:\work_on_use\巅峰之作_战斗` 设计、预览、导出弹幕的工具。纯静态网页，双击就能开；不联网、不需要构建。

![主界面](docs/preview-main.png)

![闪电预览](docs/preview-lightning.png)

> 旧教程版的工坊还在 `C:\Users\killm\Downloads\03-项目与代码\danmaku-studio`，它对应的是旧的 `godot-从零开始\起步工程\game-skeleton`（`ENEMY_DATA` + `danmaku_data.json`）。
> **这份是新的**，目标工程是 `D:\work_on_use\巅峰之作_战斗`（每只敌人一个 `scripts/enemies/<id>.gd`）。

## 快速开始

1. 双击 [index.html](index.html) 打开（推荐 Edge / Chrome）。
2. 左上角选敌人（默认是工程的 5 只正式敌人）；左栏选一段弹幕。
3. 在画布上直接预览。右栏改站位、发射器、参数、敌人数据。
4. 点顶栏 **「剧本」** → 默认输出 `scripts/enemies/<id>.gd` 的完整文件 → 点「下载」。
5. 把下载的 `<id>.gd` 覆盖到 `D:\work_on_use\巅峰之作_战斗\scripts\enemies\`。
6. 回 Godot 重新跑（编辑器里按 F6 调试场 / F5 主流程）。新敌人还需要在 `scripts/enemy.gd` 的 `ENEMY_FILES` 和 `ENEMY_ORDER` 里登记。

![导出 .gd](docs/preview-script.png)

也可以点顶栏 **「导入 .gd」** 一次选一个或多个 `scripts/enemies/*.gd`，按敌人 ID 覆盖或新增；之后在工坊里改，再导出覆盖回去。

## 默认数据：和工程完全对齐

`js/defaults.js` 是从工程 `scripts/enemies/` 的 5 只正式敌人生成的快照（`tools/sync-defaults.js`）：

| 敌人 ID | 显示名 | 体型 | HP | 模式 | 回合后 | 场地 | 段数 / 动作数 | 回合表 |
|---|---|---|---|---|---|---|---|---|
| `slime_a` | 普通兵 · 甲 | normal | 40 | loop | boss_swap | battle.tscn | 3 / 39 | `[[0,1],[2]]` |
| `slime_b` | 普通兵 · 乙 | normal | 56 | loop | boss_swap | battle.tscn | 2 / 8 | `[[0],[1]]` |
| `slime_c` | 普通兵 · 丙 | normal | 72 | chase | boss_swap | battle_cover.tscn | 5 / 45 | `[[0],[4,2,3],[1]]` |
| `elite` | 精英 | elite | 90 | chase | player_reset | battle_cover.tscn | 3 / 8 | `[[0,1],[1,2,0]]` |
| `boss` | BOSS | boss | 140 | chase | player_reset | battle_boss.tscn | 3 / 13 | `[[0,1,2],[2,1,0],[0,2]]` |

一共 5 只敌人、16 段、113 个动作。`boss` 的 `requires` 是 `slime_a, slime_b, slime_c`。回合表里的数字是段号（从 0 开始），一个回合里的段播完就回到这个回合的开头重播，敌人回合不会因为剧本播完而结束。`slime_c` 另带 `round_modes: chase,loop,chase`（第 2 个回合组覆盖为 loop）；其它敌人没有该字段，沿用整体 `mode`。

工程里还有 `test_*.gd` 测试敌人（例如 `test_laser.gd`、`test_lightning.gd`）。默认快照只放 5 只正式敌人；想编辑它们，点顶栏「导入 .gd」选中对应文件即可。

工程里的敌人数据变了以后，在工具目录运行：

```powershell
node tools/sync-defaults.js               # 只同步 5 只正式敌人
node tools/sync-defaults.js --with-tests  # 连 test_*.gd 一起同步（默认不带）
```

就会重新读取对应的 `.gd` 并重写 `js/defaults.js`。弹幕段 / 发射器的 id 按「敌人 id + 下标」固定生成，所以工程数据没变时同步出来是零改动，diff 干净。

默认数据只通过工具/用户自己导出来写回工程；本工具不会自动改 `巅峰之作_战斗` 里的任何文件。

## 界面

- **顶栏**：敌人标签（点 `＋` 加敌人）、兵种标签（小怪/精英/BOSS）、`剧本`、`导入 .gd`、`导出工程`、`导入工程`、`恢复样张`（恢复上面的 5 只快照）、`恢复备份`（整份替换前的自动备份，有备份时才出现）。
- **左栏 · 回合编排**：这只敌人的回合表（工程里叫 `rounds`）。每个回合一个分组，标题写成 `回合1（弹幕段1，弹幕段2）`；组里每一行是这个回合要放的一段。
  - `＋ 新建` 加一段新弹幕（放进当前回合的末尾）；列表最下面的 `＋ 新回合` 加一个空回合，再把段拖进去。
  - 回合标题右侧的 ↑ ↓ ✕：整个回合上移 / 下移 / 删除（至少留一个回合）。
  - 每个回合标题下面有两个控件：**「只用一次」**（回合级 `round_once`，默认关；整个回合组本场只被选中一次，之后轮换跳过）和**模式**下拉（每回合 `round_modes`：沿用 / chase 追猎 / loop 循环）。它们和右栏「弹幕信息」里的段级「一次性」是两回事。
  - 拖动行的 `⋮⋮` 手柄：可以在回合内调整先后，也可以拖到别的回合里（拖到回合标题或空白处 = 放到这个回合的末尾）；行内 ↑ ↓ 在本回合里逐格移动。
  - 同一段可以出现在多个回合里，段本身只有一份：行内 ⧉ 复制一份新段并紧跟在原位置后面，行内 ✕ 只移除这一处引用，最后一处引用被移除时整段才删除。
  - 没被任何回合引用的段会收进底部的「未编排（不会被放到）」，拖回某个回合就能重新编排（这一组只出不进）。
  - 每段前面的勾选框可以多选，`全选` + `删除勾选` 批量删除（至少留一段，支持 Ctrl+Z 撤销）；回合表里的段号会自动跟着换。
  - 左下角的敌人卡片可以改名字 / 备注 / 兵种，也能把整只敌人在顶栏里上移 / 下移或删除。
- **中间**：640×360 俯视角预览，支持暂停、重来、速度 0.25/0.5/1、循环、无敌、判定点、连播本敌人；WASD/方向键躲弹、Shift 冲刺。
- **右栏 · 敌人文件**（对应游戏 `DATA`）：
  - 敌人 ID、显示名、体型 `normal/elite/boss`、accent 颜色
  - 血量、模式 `loop/chase`、回合后 `boss_swap/player_reset`、场地路径
  - 前置（`slime_a, slime_b`）；回合表在左栏编排，这里只做说明
  - 数值覆盖 JSON：`{"bullet_speed": 240, "bullet_damage": 3, "qte_seq_len": 4}`
  - 这些字段会写进导出的 `.gd`
- **右栏 · 弹幕段**：名称、颜色、敌人位置、**一次性**、**玩家出生点（可选）**、备注、**段级特殊动作 JSON**（`swap/knock/arena`，只导出不预览）、上移/下移/复制、时长/发射器数/同屏峰值。
- **右栏 · 发射器**：环形、扇形、弹幕墙、锁定弹、弹雨、闪电、激光、重锤、轨迹；时间（起始/蓄力/持续/间隔）、布置、运动、表现、颜色。
  - **批量编辑**：勾选多个发射器后，点列表下方的「批量编辑」弹窗，勾选要改的字段统一写入；也能批量启用/停用、改颜色、删除。`全选` / 取消全选在发射器列表下方。
  - **复制 / 粘贴**：列表下方的「复制」把勾选的发射器（没勾就是当前选中的那个）放进剪贴板，「粘贴」把它们贴到当前这段弹幕里（跨段、跨敌人都行；剪贴板只在本页有效）。
  - **换类型**：时间 / 数量 / 速度 / 颜色 / 启用这些新类型也支持的字段会原样保留，其余按新类型默认值重置（数量会按新类型的上限夹一下）。
  - **蓄力**字段：填入“开火前蓄力几秒”。工坊的“起始”是**开火时间**，导出时自动写成 `t = 起始 - 蓄力`。
  - **速度用敌人基础值（导出不写 speed）**：勾上后导出动作不带 `speed`，由游戏里的 `bullet_speed` / `fan_speed_ratio` / `snipe_speed` 决定；取消勾选或手动改速度后变为显式速度。
  - **新版剧本字段（JSON）**：`pierce`、`high`、`pierce_middle`、`high_middle`、`pierce_all`、`high_all`、`charge`（请用上面的蓄力字段）、`preview`、`track`、`shield`、`flashable`、`lead`（snipe）、`dir`（wall/rain）等，直接拼进导出的动作；导入时也会保留。

### 回合编排与批量编辑细节

- **回合编排**：拖动左侧 `⋮⋮` 手柄，拖到目标行的上半 → 插在它前面，下半 → 插在它后面，拖到回合标题 / 空白处 → 放到这个回合的末尾；松手后生效。行内或右栏的 ↑↓ 在本回合里逐格移动。
  - 拖动挪的是「这个回合里的一处引用」，不会复制段、也不会改变段的内容；同一段可以被多个回合引用。
  - 增删段之后回合表里的段号会按「同一段的新下标」自动改写，并在提示里写“回合表已同步”；空回合原样留着，回合编号不会乱跳。
  - 例如 BOSS 的回合表 `[[0,1,2],[2,1,0],[0,2]]` 里，把回合 1 的第 3 段拖到最前面就变成 `[[2,0,1],[2,1,0],[0,2]]`。
- **发射器批量编辑**：
  - 勾选多个发射器 → 列表下方「批量编辑 (N)」→ 弹窗里勾选字段并填值。
  - 数值字段按该字段的范围 clamp；`速度` 被批量修改时会关闭「速度用基础值」，之后改敌人 `bullet_speed` 不会回头改它。
  - 开关字段（启用 / 瞄准玩家 / 速度用基础值）可选开或关；命中多个时下拉框显示“多个值”。
  - 修改后可用 `Ctrl+Z` 撤销；批量删除至少保留一个发射器。

![发射器批量编辑](docs/preview-emitter-batch.png)

### 一次性弹幕、玩家出生点与敌人位置

- **段级「一次性」**（右栏「弹幕信息」→ 一次性）：这一段在这场战斗里只放一次。
  - 放过之后它就不再出现在任何回合里；只要还有没放过的段，敌方回合就继续（回合里的普通段放完会回到这个回合的开头重播）。
  - 所有回合都只剩放过的一次性段时，敌方回合才结束（提示「它没新招了 —— 轮到你！」）。
  - 预览同样不循环：放完停在「已结束」，按 `R` 重播；「连播本敌人」按回合表轮流走，放过的一次性段不会再出现。
  - 导出为段落里的 `"once": true`；导入时读回。
- **回合级「只用一次」**（左栏每个回合组下面的「只用一次」开关，`round_once`）：整个回合组在本场战斗里只会被选中一次。
  - 和段级「一次性」不是一回事：段级是「这一段只放一次」，回合级是「这一组回合只被选中一次」；两个可以同时用。
  - 导出为敌人顶层的 `"round_once": "false,true,false"`（逗号分隔、下标对应 `rounds`，不是写进 `rounds` 数组，也不是写到 module 上）。只在有 true 或该字段曾被编辑 / 导入时写全长度；没有这个字段的旧敌人导出保持原样。
  - 导入 `.gd` 时字符串 / 数组都认；`true / 1 / yes / on` 算真，空项 / 缺省 / 其它值算假；`false,true,false` 导入后勾选状态一一对应，再次导出仍是字符串。
  - 预览「连播本敌人」：按回合组依次轮流，每组里的段从前往后放一遍后换下一个回合组；被标「只用一次」的回合组选中一次后，本场后续轮换跳过它。取消勾选后它会重新回到轮换里；普通的单回合重播 / 预览不受影响。
- **每回合模式覆盖**（左栏每个回合组下面的模式下拉，`round_modes`）：可以给某个回合组单独选 `chase`（追猎）或 `loop`（循环），默认「沿用」敌人整体的 `mode`。
  - 导出为敌人顶层的 `"round_modes": "chase,loop,chase"`（逗号分隔、下标对应 `rounds`；空项 = 沿用整体模式）。没有覆盖时不会写这个字段。
  - 导入 `.gd` 时字符串 / 数组都认；不认识的值按「沿用」处理。它只影响游戏的回合模式选择，工坊的预览仍是上面的回合轮流 / 一次性规则。
- **玩家出生点（可选）**：右栏「弹幕信息 → 玩家出生点」的 **「写入剧本」** 开关决定这一段是否指定玩家位置；默认关闭。
  - 开启后：预览玩家从指定 X/Y 开始（重来 / 死亡复活也回这里），画布上有青色「出生 x,y」标记，可以直接拖动；左栏该段徽标显示「出生点 x,y」。X/Y 夹在玩家可活动范围 `PLAYER.minX/maxX/minY/maxY`。
  - 导出 `.gd` / DATA JSON 时，只有开启的段会写 `"player_spawn": Vector2(x, y)`（在 `pos` / `once` 之后、`script` 之前）；游戏切到这一段时把玩家放到这里。
  - 关闭时：不写 `player_spawn`，预览里玩家回到项目默认站位 `PLAYER.startX/Y`（120, 180），并由游戏自己的规则决定站位。关闭后坐标仍保留，方便再次开启。
  - 导入 `.gd` 时，段落里有 `player_spawn`（`Vector2` 或数组写法）就自动开启并保留位置，二次导出稳定；没有该字段的段保持关闭。旧工程数据没有 `spawnOn` 字段但带合法 `playerSpawn` 时视为开启；显式 `spawnOn: false` 仍关闭。
- **敌人位置**：右栏「敌人位置」始终写入段落里的 `"pos": Vector2(x, y)`（640×360 世界坐标，画布上可直接拖敌人）；与玩家出生点开关无关。

![玩家出生点可选开关：勾选写入剧本后显示青色出生点并可拖动](docs/preview-spawn-toggle.png)

![回合只用一次 / 每回合模式：左栏每个回合组下面的开关与模式下拉](docs/preview-round-once.png)

### 段名自动编号与双击改名

- 段名默认按顺序自动编号：`第 1 段`、`第 2 段`……（N = 这一段在敌人段列表里的顺序，和左栏的 `01 / 02`、回合标题里的「弹幕段N」、导出 `.gd` 的段序一致）。
  - 新建、复制、删除、批量删除段之后，自动命名的段名立刻跟着新段号走。
- **双击**左栏里的段名进入行内改名：回车或点别处保存，Esc 取消。
  - 手动改过的段名会被记成“锁定”，之后增删段、撤销重做都不会再自动改它；复制手动命名的段，副本也是手动名（`原名 · 副本`）。
  - 把段名清空再回车 = 交回自动编号。
- 右栏「弹幕信息 → 名称」里改名同样算手动。
- 导出 `.gd` 时每个模块前面的注释就是这个段名（手动名会一起写进去）；导入 `.gd` 时不读回注释里的段名，一律按段号重新自动编号。
- 老工程数据（没有锁定标记）迁移规则：段名长得像 `第 N 段` 的当自动编号，其余一律当手动名保留。

### 坐标与数值（与游戏对齐）

工坊的场地和游戏本体一样是 **640×360**，坐标 1:1 直接对应（不再做 900×640 的拉伸换算）。
敌人的 `modules[].pos` 和 `path` 的 `points` 都是 640×360 世界坐标。

预览用的数值也照抄游戏 `巅峰之作_战斗` 的常量：

| 项 | 值 | 游戏出处 |
|---|---|---|
| 场地 | 640×360（玩家活动区 x 40..600，y 50..320） | `arena.gd` / `player.gd` |
| 玩家移动 | 150 px/s | `player.gd` SPEED |
| 冲刺（Shift） | 430 px/s × 0.16 s，冷却 0.35 s | `player.gd` DASH_* |
| 玩家判定半径 | 9 px | `scenes/player.tscn` |
| 子弹判定半径 | 5 px | `scenes/bullet.tscn` |
| 默认弹速 | `bullet_speed` 210 / `fan_speed_ratio` 0.9 / `snipe_speed` 520 | `enemy.gd` DEFAULTS |
| 受伤无敌 | 0.8 s | `player.gd` INVULN_TIME |

命中规则同 `bullet.gd`：**子弹碰到玩家就消失，只消失命中的那一颗**；激光 / 闪电 / 重锤是各自带预警和存续时间的独立效果，不会因为打到玩家而消失。

## 新旧引擎的对应关系

导出的目标是 `巅峰之作_战斗/scripts/enemy.gd` 里的 `DATA.modules[].script[]`，动作动词：

`aimed` `snipe` `fan` `ring` `wall` `rain` `lightning` `laser` `hammer` `path` `burst` `swap` `knock` `arena`

工坊发射器 → 新版动作：

| 工坊 | 导出 | 说明 |
|---|---|---|
| 扇形，勾瞄准，数量 > 1 | `fan` | `count` / `spread` / `speed` |
| 扇形，勾瞄准，数量 = 1 | `aimed` | 单发瞄准；预判由引擎负责 |
| 扇形，不勾瞄准，数量 = 1 | `wall` + `count: 1` + `dir` | 工程里普通兵 · 甲那种定向弹；方向由角度换算成单位向量 |
| 扇形，不勾瞄准，数量 > 1 | 拆成多条 `wall count=1 dir` | 同 `t` 发多颗；带蓄力时退化成瞬间发射并警告 |
| 环形 | `ring` | `phase` = 角度 + 每发旋转×轮次（整圈 360°） |
| 弹幕墙 | `wall` | `count` / `spacing` / `gap_index` / `gap_width` / `dir` |
| 锁定弹 | `snipe` | 额外字段 `lead` 写在 JSON 里 |
| 弹雨 | `rain` | `dir` 写在 JSON 里，默认向下 |
| 闪电 | `lightning` | `count / width / telegraph / life / angle / length / damage / positions`；没写 positions 就随机 x 竖雷；不支持 `charge` |
| 激光 | `laser` | `count / arc / angle / aim / telegraph / beam_life / spin / length / width / offset_x / offset_y / color`；预警线 → 光束 → 淡出 |
| 重锤 | `hammer` | `shape / w / h / r / points / telegraph / damage`；勾瞄准不写 x/y（打玩家），否则 `x/y` 写敌人位置+偏移映射后的范围中心；不支持 `charge` |
| 轨迹 | `path` | `points / count / spacing / speed / life`；points 是手划折线映射到目标 640×360 后的世界坐标；偏移并入 points；不支持 `charge` |
| 蓄力扇形（导入的 `burst`） | `burst` | 保留原动词；新设计用「扇形 + 蓄力」导出成 `fan` + `charge` |
| 段级特殊动作 | `swap` / `knock` / `arena` | 保存在段的 JSON 里，原样导出，不参与预览 |

发射器的 `speed` 处理：

- 工程文件里**没写 `speed`** 的动作，导入后速度留空自动：导出也不会写 `speed`。
- 工程文件里**写了 `speed`** 的动作，导入后是显式速度；导出会写回。
- 新加发射器默认是显式速度（可用勾选框切成自动）。
- 改右栏「数值覆盖」里的 `bullet_speed / fan_speed_ratio / snipe_speed` 时，自动速度的发射器会立刻重算，预览跟着变。

不支持的发射器字段（`accel` / `homing` / `jitter`）会忽略并写进警告；`offsetX/Y` 会并入激光 / 轨迹 / 重锤的导出参数，其它类型会警告。

其他细节：

- 动作 `t` 是“这一段开始后的第几秒”，工坊的“起始 + 轮次×间隔”直接对应。
- 环形 `phase` 按角度规范化到 0..360。
- 工坊的弹幕墙现在直接按游戏规则算：**子弹间距 / 缺口起始（从第几颗开始空，-1 = 不开口）/ 缺口宽度（空几颗）**，预览和导出用同一份几何；不勾「整面墙朝玩家」时按角度导出 `dir`。旧的像素缺口 `gap` 和「缺口跟玩家」已经去掉，导入的旧数据会自动换算成具体颗数。
- 工程里每个模块的 `pos` 会映射到工坊的 `boss` 位置；反向导出还原。
- 工坊导出**不接管**工程文件里的注释；每个模块前面会生成一行 `# 第 N 段`。

## 导出 / 导入格式

顶栏「剧本」的三个输出：

1. **GDScript · `scripts/enemies/<id>.gd`（完整文件）** —— 默认。结构：
   ```gdscript
   extends RefCounted
   ## 普通兵 · 甲 —— 由弹幕工坊生成
   const DATA := {
       "name": "普通兵 · 甲",
       "kind": "normal",
       "accent": Color(0.902, 0.302, 0.302),
       "hp": 40,
       "mode": "loop",
       "after_player_turn": "boss_swap",
       "field": "res://scenes/battle.tscn",
       "round_once": "false,true,false",
       "round_modes": "chase,loop,chase",
       "modules": [
           {"pos": Vector2(520, 180), "once": true, "script": [{"t": 0.4, "do": "wall", ...}]},
       ],
       "rounds": [[0], [0], [0]],
   }
   ```
   有 `requires` 才会写 `requires`；`stats` 里的键会展开成顶层的 `"bullet_speed": 240` 等。段级 `once` 只在勾了「一次性」时才写；`player_spawn` 只在「玩家出生点 → 写入剧本」开启时才写（默认不写）。`rounds` 是回合表：每个子数组是一个回合，里面是要放的段号（从 0 开始），同一段可以出现在多个回合里；老文件里的 `routes` 还能读进来，导出时一律写成 `rounds`。回合级 `round_once` 写成顶层的 `"false,true,false"` 字符串（有 true 或编辑过才写全长度），每回合模式 `round_modes` 写成顶层的 `"chase,loop,chase"` 字符串（有空项 / 有覆盖才写）；它们都不写进 module，也不是 `rounds` 数组里的一项。
2. **JSON · 当前敌人 DATA** —— 当前敌人的数据对象（`pos` 为 `[x, y]`，accent 为色值）。
3. **JSON · 全部敌人 DATA** —— `{ "slime_a": {...}, ... }`，用于备份/对比。

「导出工程 / 导入工程」是**工坊自己的备份 JSON**（`{name, encounters:[...]}`），和游戏文件不是一回事；换电脑、备份设计时用。

导入 `.gd` 时按文件里的敌人 ID 覆盖（没有就新增）；解析失败或遇到未知动作会在控制台/提示里说明：

- 段落里的 `player_spawn`（`Vector2` / 数组）→ 「玩家出生点」开关自动开启并保留；没写就保持关闭
- 顶层的 `round_once` / `round_modes`（字符串或数组）→ 左栏每个回合组下面的「只用一次」/ 模式下拉；没写就全关 / 沿用；`round_once` 里 `true / 1 / yes / on` 算真，其它算假
- `aimed / fan / burst / ring / wall / snipe / rain / lightning / laser / hammer / path` → 可编辑发射器（laser/lightning/hammer/path 部分字段见上表）
- `swap / knock / arena` → 段的「段级特殊动作 JSON」
- 其他动词 → 警告并跳过

## 与工程的接线

- 目前**没有**把自动生成的文件写回工程；需要手动下载/粘贴。
- 新敌人导出 `<id>.gd` 后，别忘了在 `scripts/enemy.gd` 的 `ENEMY_FILES` 和 `ENEMY_ORDER` 里登记，否则选敌界面看不到它。
- `elite` 在工程里是 `kind: elite`；本工具的默认数据已经是这个 ID（旧工具用的 `elite_1` 已废弃）。
- `requires` 会按工程文件里写的样子一起导出（BOSS 目前是 `slime_a, slime_b, slime_c`）；工程注释里说这个字段暂时还没被关卡系统用到。

## 验证

每次改完可以跑：

```powershell
node test/sim.test.js               # 模拟内核
node test/scriptgen.test.js         # 剧本解析 / 导入 / 导出
node test/project-roundtrip.test.js # 工程里全部 enemies/*.gd 往返（只读）
node test/constants-drift.test.js   # 工坊写死的游戏数值 vs 游戏源码（只读）
```

后两个只在能找到 `..\巅峰之作_战斗` 时才跑，找不到会直接提示跳过。

UI 自检需要先启动无头 Edge（端口 9333，或者设置 `CDP_PORT`）：

```powershell
msedge --headless=new --disable-gpu --remote-debugging-port=9333 `
  --user-data-dir="$env:TEMP\danmaku-edge" `
  "file:///D:/work_on_use/danmaku-studio/index.html"
$env:CDP_PORT = "9333"
node test/cdp-check.js
```

最近一次验证结果（全部通过）：

- 模拟内核 68 项；剧本解析/导入导出 37 项（含轨迹 / 重锤 / 闪电扩展字段的往返；老文件的 `routes` 仍能读入、导出时一律写成 `rounds`；同一段可以出现在多个回合里、空回合原样保留；`round_once` / `round_modes` 字符串与数组导入、顶层导出、缺省不写、二次导出稳定）。
- 工程里 21 个 `scripts/enemies/*.gd` 全部能读入 → 导出 → 再读入，文本稳定、导入不跳动作、导出不报警告、顶层字段不丢（66 项，含合成文件的 `round_once` / `round_modes`）。
- 工坊写死的游戏数值（场地、玩家移动 / 冲刺 / 无敌 / 击退 / 血量 / 冲刺次数、判定半径、激光 / 闪电 / 重锤时长、`enemy.gd` 的 `DEFAULTS`、数量上限）与游戏源码逐项一致（8 项）。
- UI 自检 65 项：默认 5 只敌人的 ID / 血量 / 体型 / 段数；BOSS 导出 `.gd` 的 `requires` / `rounds` / 动作动词；改数值覆盖后预览速度 210→300；导入 `test_snipe` / `test_show` / `test_laser` / `test_lightning` 并原样导出（源文件没写颜色就不写 `color`，改过颜色才写）；批量删除弹幕段；回合编排的标题格式、回合内拖动、跨回合拖动、增删回合；发射器批量编辑 / 删除；弹幕墙新字段、数量上限按类型夹、敌人位置夹在 640×360 内、HUD 生命 20/20 + 3 个冲刺格；检视器改动按一次 Ctrl+Z 就撤销；恢复样张前的自动备份能用「恢复备份」拿回来；敌人下移；发射器复制 / 粘贴；换类型保留通用字段；新增 / 删除段后回合表段号同步；暂停时不重画、改了界面立刻重画；段名自动编号、双击行内改名（回车 / Esc / 清空回自动）、手动名不被自动编号覆盖、老工程迁移；玩家出生点默认关闭且坐标框禁用，开启后把坐标改成 260,120 会同步徽标 / 工具提示 / 预览，导出写 `player_spawn`；关闭后回默认 120,180 且导出不再写；slime_c 的三种回合模式 / `round_once` 开关、改模式导出、增删回合时数组对齐；连播时第 2 回合勾「只用一次」只出现一次（0→1→2→0→2→0），取消勾选后恢复轮流（0→1→2→0→1→2）。全程无 console error、无未捕获异常、无 Log error。
- 工程侧新增的 `lightning` 动作在 Godot 4.7.2 headless 里实测：`test_lightning` 场景可加载，落雷命中扣 2 血（默认 `bullet_damage`）、电光结束自动清理；主场景 / 战斗调试场 / `--import` 退出码都是 0、无 SCRIPT ERROR。
- 这些验证只读工程；`scripts/enemies/*.gd` 没有被本工具改写。

## 已知限制

- `path` / `hammer` 的预览与游戏规则已对齐到手划轨迹 / 形状受击的近似；玩家判定圆和子弹判定半径已经和游戏一致（9 / 5 px）。
- `swap / knock / arena` 只保留/导出 JSON，**不参与预览**；工坊里也没有对应按钮，需要直接编辑段的 JSON。
- 蓄力（`charge`）的蓄力阶段、护盾、闪现、追踪的**视觉表现**没有在工坊预览里模拟；`laser` / `lightning` / `hammer` 的预警已有预览。
- 瞄准扇形一定朝玩家，`angleStep` 对瞄准扇形不保留；环形永远 360°；固定角度扇形数量为 1 时变成 `aimed`。
- 固定角度的多发扇形（不勾瞄准、数量 > 1）导出时拆成多条 `wall count=1 dir`；带蓄力时退化成瞬间发射并警告。
- `speed` 既可以是自动（不写）也可以是显式；若要改敌人的基础速度并让老动作跟随，请保持自动勾选，别去改速度滑条。
- 工坊是俯视角，目标游戏是侧视角；预览里的玩家位置、角度只用于观察，不代表游戏里的实际弹道。
- **没有做**：
  - 一键把导出写回 `scripts/enemies/<id>.gd`（需要 File System Access API，无头环境验证不了，所以仍然手动下载覆盖）。
  - `swap` / `knock` 的可视化编辑（只有 JSON）。
  - 掩体 / 平台的几何预览（需要战斗场景数据，工坊只有 640×360 的弹幕盒）。

## 文件结构

```
danmaku-studio/
  index.html              界面
  css/style.css
  js/sim.js               预览模拟（含 snipe / rain / laser / lightning / 自动速度标记）
  js/scriptgen.js         GDScript DATA 解析 / 导入 / 导出
  js/defaults.js          工程 5 只敌人的快照（自动生成）
  js/render.js            画布渲染
  js/app.js               编辑器
  tools/sync-defaults.js  从工程同步默认数据
  test/sim.test.js
  test/scriptgen.test.js
  test/project-roundtrip.test.js  工程 enemies/*.gd 往返（只读）
  test/constants-drift.test.js    工坊数值 vs 游戏源码（只读）
  test/cdp-check.js       无头 Edge 界面验收
  docs/preview-main.png
  docs/preview-lightning.png
  docs/preview-spawn-toggle.png
  docs/preview-round-once.png
  docs/preview-emitter-batch.png
  docs/preview-script.png
```
