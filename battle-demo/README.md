# 巅峰之作_战斗

独立的战斗 demo 工程（和 `先前版本\1` 那个剧情工程**没有代码共享**）。

> **在主游戏解冻之前，所有改动都只在这个工程里做** —— 不碰 `先前版本\1`。

流程：**选敌界面 → 战斗 → 结算 → 回选敌界面**。
测试：战斗 / 调试场 / 选敌界面按 **G+J** → 测试敌人界面 → 战斗 → 结算 → 回测试敌人界面。

## 怎么跑

1. Godot 4.7 → 导入这个文件夹的 `project.godot`
2. **F5**（入口是 `scenes/enemy_select.tscn`）
3. 游戏里按 **F11** 或 **Alt+Enter** 切全屏（640×360 游戏区等比放大、不拉伸；16:10 屏多出来的 40 逻辑像素用场景背景色填，不再留黑边）
   - ⚠️ **在编辑器的 Game（嵌入）视图里跑时，F11 不会放大画面**：Godot 的嵌入窗口只支持窗口模式。
	 想测全屏请点右上角 **Game** 标签 → 右侧四个角图标 → 取消 **Embed Game on Next Play**
	 （或编辑器设置 Run → Window Placement → Game Embed Mode = Disabled），
	 也可以直接运行工程 / 导出后再按 F11。

## 选敌界面

照参考图做的：纯黑底、一排方格子，一屏正好看到 **3 个**。

- 选中的格子**边框变黄**，剪影从"实心白块"变成"白线条 + 一块彩色"
- 五只：3 普通兵 + 1 精英 + 1 BOSS，体型分三档（`normal` / `elite` / `boss`）
- **只列正式敌人**；`test_*` 开头的测试敌人已经移到 G+J 的「测试敌人界面」，不混在这里
- 下面两个勾选框 `ENGLISH` / `NOOB MODE`（目前只记状态，没有实际效果）

| 操作 | 效果 |
|---|---|
| 鼠标移到屏幕**左/右边缘** | 整排格子往左/右滚 |
| 点击格子 | 选中 |
| ← / → | 上一个 / 下一个，会自动滚进画面 |
| 回车 / 空格 | **开打**（场地由数据表的 `field` 决定） |

> 打完回来会**停在刚才那只**上（`Game.last_picked_id`），不用重新找。

## 战斗（从 `先前版本\1` 搬过来的）

一回合：敌方放弹幕 → 你冲过去（距离 < 36px）→ 我方 QTE（4 个方向，先看光再按）→ 结算伤害。
**普通冲到敌人触发 QTE 时玩家留在原地**，不再自动摆到敌人旁边；只有**闪现穿弹**会击飞到敌人面前（80px）。

敌方回合的两种模式（`mode`）：

- **`loop` 循环**：一个回合组里的段没抓到时整组绕回重复（`once` 段跳过）；**玩家保留已经抵达的位置**，不倒退；抓到就轮到你。
- **`chase` 追猎**：一个回合组里的段**只放一遍、不重复**，抓到才进下一段；**任意一段没抓到 → 回退到这一段开始前**（玩家击飞回这一段开始时的位置，同一段从头重放）；所有段都抓到才轮到你。

也可以**按回合**覆盖模式：敌人数据顶层写 `"round_modes": "chase,loop,chase"`（逗号分隔，下标对应 `rounds`，空项用 `mode`）；
例如第三个敌人 `slime_c` 的第二回合就是循环，第一、三回合仍是追猎。

**有些回合组只用一次**：顶层写 `"round_once": "false,true,false"`（逗号分隔，下标对应 `rounds`，`true`/`1` 有效）——
被选中过一次后，之后的回合轮换会跳过它；所有回合组都用完时会直接「它没新招了 → 轮到你」。

**非自愿位移**里的摆位（回合开始 / `player_spawn` / 追猎没抓到回本段起点 / 闪现）
走**击飞**：圆形占位沿抛物线飞到目标点，飞行期间无敌、不能操作（击飞图还没画）；
玩家当前位置离目标点不到 16px 时不产生位移（原地不动）。
**`knock` 击退 / 受击后撤仍是原来的效果**（速度冲量 / 有 7 帧战斗图时的击退三帧），不走击飞。
需要"落地后再继续"的流程（开打、换段、进 QTE）会等 `fly_finished`。

| 操作 | 键 |
|---|---|
| 移动 | WASD（只有敌方回合能动） |
| 冲刺（无敌穿弹，每场 3 次） | Shift |
| 吃食物（回 8 血，原地停 0.65 秒） | **F**（敌方回合、没满血才能吃） |
| QTE 输入 | **方向键**（不是 WASD） |
| 结算界面继续 | 空格 / 回车 |

**开局教程**：每次启动游戏第一次进主选敌界面时，会弹出「操作按键」教程（只列上面这些按键）；
回车 / 空格 / Esc 或点击「开始」关闭，同一局内回到选敌界面不再重复弹出（重新启动游戏会再显示）。

伤害 = `20 × (0.2 + 0.8 × 命中数/4)`，全对 20 点（破防），全错 4 点保底。
子弹 2 点/发，玩家 20 血。

**受击后撤**：被子弹打中会沿弹道方向被推走约 80px，并有 0.3 秒硬直（期间不能移动/冲刺）——
所以硬吃弹幕直冲的代价更大了。冲刺无敌期间不会被打中，也就不会后撤。

血量**每场独立**：不管输赢，下一场都是满血开打（结算页的"剩余 HP"只是展示）。

食物每场 3 份，吃完才回血；嚼的 0.65 秒里原地不能动、**也不无敌**，被弹幕打中照掉血——这就是吃的代价。

三种子弹：普通（被掩体挡）/ 穿甲（穿掩体）/ 高弹（只有站台上才打得中）。
高台能免疫贴地弹，但会被高弹打。

## 测试敌人界面（G + J）

**同时按 G 和 J**（按住一个再按另一个也行）进入 `scenes/test_enemy_select.tscn`。
战斗、调试场、选敌界面里都能直接进；进去后：

- **只列 `test_*` 测试敌人**（每种新弹幕一只，如 `test_laser` / `test_lightning`）
- 鼠标移到左右边缘滚动，点击选择，**←→ 切换，回车开打**
- 按 **Esc** 或点「返回主选敌界面」回正式选敌界面
- 选一只测试敌人开打后，结算按继续会**回到测试敌人界面**，方便连续换着测

主选敌界面不显示测试敌人；测试敌人也不会混进正式敌人的格子列表里。
测试敌人自己的数据在 `scripts/enemies/test_*.gd`，每个只演示一种新弹幕，场地都无掩体、无高台。

## 开发者面板（G + K）

**同时按 G 和 K**（按住一个再按另一个也行）唤出，再按一次或 Esc 收起。
全局可用：选敌界面、战斗、结算、调试场里都能开。

```
┌─ 开发者面板 ─────────────────── G+K / Esc 收起 ┐
│ 场景 EnemySelect  HP —  当前敌人 —              │
├────────────────────────────────────────────────┤
│ ▶ 无敌模式                                    开 │
│   时间流速                                 x1.00 │
│   无限冲刺                                    关 │
│   回满生命                                  执行 │
│   敌人削到 1 血                             执行 │
│   立即击杀当前敌人                          执行 │
│   跳转到场景                                 选敌 │
│   战斗目标（回车开打）                    slime_b │
│   重置血量并回选敌                          执行 │
│   重开当前场景                              执行 │
└────────────────────────────────────────────────┘
```

**↑↓ 选择　←→ 改值　回车 执行　Esc / G+K 收起**

- **打开时会暂停游戏**（面板自己 `PROCESS_MODE_ALWAYS`）。不暂停的话，
  在菜单里按 ↑↓ 会被战斗的 QTE 当成输入吃掉。
- 「跳转到场景」四选一：**选敌 / 战斗 / 调试场 / 结算**。
  选"战斗"时用「战斗目标」那只，场地取 `ENEMY_DATA.field`。
- 「立即击杀当前敌人」走正常死亡流程，所以能看到完整的胜利演出。

## 战斗调试场（F6）

编辑器里打开 `scenes/battle_lab.tscn` 按 **F6**，不用走选敌界面。

| 键 | 作用 |
|---|---|
| **Tab** | 换场地（battle ↔ battle_cover ↔ battle_boss） |
| **R** | 重开当前这一场 |
| **H** | 收起/展开左边面板 |
| **G + J** | 测试敌人界面（只列 test_*，选一只回车开打） |
| **G + K** | 开发者面板（切目标敌人、无敌、慢放都在里面） |

进去时的敌人 = 面板里「战斗目标」选中的那只。左边实时显示：血量、模式、
当前回合/段、**本段放了几秒**、场上子弹数、QTE 正确顺序、已按到第几拍、**当前结算会打多少伤害**。

> 打完之后不跳结算界面（`battle.gd` 的 `skip_result_screen`），方便反复调同一场。

## 弹幕招式（照 DELTARUNE 弹幕包接的）

> **写剧本的完整说明见 [docs/弹幕剧本怎么写.md](docs/弹幕剧本怎么写.md)** —— 动词表、
> 字段、弹型与掩体/高台的关系、节奏经验、完整 BOSS 示例、常见坑，都在那份里。

剧本里 `do` 后面能写这些动作：

| do | 字段 | 效果 |
|---|---|---|
| `aimed` | `pierce` / `high` / `speed` / `flashable` | 瞄准弹（预判你 0.3 秒后的位置） |
| `snipe` | `speed` `lead` `pierce` / `high` | 锁定弹：开火瞬间瞄准玩家，直线高速，射出后不再追踪 |
| `fan` | `count` `spread` `pierce_middle` `high_middle` `pierce_all` `high_all` | 扇形 |
| `ring` | `count` `phase`（度）`pierce`/`high` | 以自己为圆心撒一圈 |
| `wall` | `count` `spacing` `gap_index` `gap_width` `dir` `pierce`/`high`/`pierce_all`/`high_all` | 弹幕墙，**留缝**给玩家穿；整排可换穿甲/高弹 |
| `rain` | `count` `dir` | 从盒子上边随机 x 落下 |
| `path` | `points` `count` `spacing` `speed` `life` `pierce`/`high` | 轨迹：普通弹沿手绘折线飞（走完沿最后方向直飞）；`points` 是世界坐标折线 |
| `laser` | `count` `arc` `angle` `aim` `telegraph` `beam_life` `spin` `length` `width` `offset_x` `offset_y` `color` `damage` | 激光：**先预警线，再出光束**，可旋转扫射；线段判定，无视掩体和高低差，每道只伤人一次 |
| `lightning` | `positions` `angle` `length` `count` `width` `telegraph` `life` `damage` | 落雷：每道起点用 `positions`（数字=顶边 x / `[x,y]` / `[x,y,angle]`），整组角度 `angle`、长度 `length`；可斜劈，无视掩体和高台，不走 charge |
| `hammer` | `shape` `w` `h` `r` `points` `x` `y` `telegraph` `damage` `drop_height` | 重锤：出现锤子占位图 + 地面受击范围；`shape` 可选 `rect` / `circle` / `ellipse` / `polygon`；等待后砸下，范围内判定一次，无视掩体和高台 |
| `arena` | `w` `h` `time` `x` `y` `reset` | **压场**：收窄弹幕盒（带过渡）或还原 |
| `burst` | `charge` `count` `spread` … | 蓄力后一次爆发（内部还是扇形） |
| `swap` | —（固定按中线换边，不看 `to`） | 瞬移到场地另一侧（贴脸时把玩家击退） |
| `knock` | `knock_to` | 把玩家击退（原效果：速度冲量 / 击退三帧，不是击飞） |

**通用蓄力**：任何发弹招式（`aimed` / `fan` / `ring` / `wall` / `rain` / `snipe`）都能加
`"charge": 1.2` —— 先蓄力 1.2 秒（默认显示弹道预览），蓄力结束才执行原本那招；
默认蓄力开始时锁定目标（预览线 = 实际弹道），写 `"track": true` 则蓄力期间持续跟踪玩家、
开火瞬间才定死方向。蓄力弹**默认可以被闪现穿过**（`flashable` 默认 true，写 `false` 关），
也支持 `shield: true`。写 `"preview": false` 可关预览。详见 docs 第 4 节。

> 激光不走通用 `charge`：它自带 `telegraph`（预警线）字段，写完 `telegraph` 秒后才出束。
> 落雷同样不走通用 `charge`，自带 `telegraph` 预警。
> 重锤也不走通用 `charge`，它自带 `telegraph`（等待砸下）。
> 轨迹也不走通用 `charge`，它是直接生成普通弹。

`gap_index` / `gap_width` 是弹幕墙的灵魂：

```
count=9,  gap_index=4, gap_width=1  →  ● ● ● ● ○ ● ● ● ●
count=11, gap_index=5, gap_width=2  →  ● ● ● ● ● ○ ○ ● ● ● ●
```

`wall` 的 `dir` 不写时默认**朝玩家**；`rain` 不写默认向下。

### 每一步都能单独设速度

任何一步加 `"speed": 240` 只改这一步，不写就用这只敌人的基础速度：

```gdscript
{"t": 0.2, "do": "aimed", "speed": 160},                 # 慢
{"t": 1.0, "do": "wall", "count": 9, "speed": 260},      # 快
{"t": 2.0, "do": "fan", "count": 7},                     # 用这只的基础速度 × 扇形比例
```

## 弹幕盒（Arena）：出界回收 + 压场

所有子弹都认一个盒子 `Arena.bounds`（默认整屏 640×360）：

- 子弹**飞出盒子就立刻回收**，不再靠 4 秒寿命兜底
- 改小盒子 = **压场**：Boss 二阶段把活动区收窄，场外的弹瞬间消失

```gdscript
ArenaScript.set_bounds(Rect2(80, 60, 480, 240))   # 压场
ArenaScript.reset()                                # 还原
```

> ⚠️ `bounds` 是 `static`，**跨场景保留**。`battle.gd` 每场开头都会重设一次，
> 手动压场之后记得自己 `reset()`，否则下一场还是压过的盒子。

### 压场动词 `arena`

```gdscript
{"t": 2.0, "do": "arena", "w": 480, "h": 240, "time": 1.0}   # 1 秒过渡到 480×240（以中心缩）
{"t": 6.0, "do": "arena", "reset": true, "time": 0.8}         # 还原整屏
{"t": 7.5, "do": "arena", "w": 300, "h": 200, "x": 170, "y": 80}  # 指定左上角
```

- `w` / `h` 不写（或 ≤0）＝还原整屏；`time` 不写＝瞬间
- 收窄时**玩家活动区也跟着缩**（`player.gd` 里是"自身边界 ∩ 弹幕盒"），
  所以不能站在盒子外面躲弹幕
- 敌人如果被关在盒外，会被自动挪进来（否则它射的弹一出膛就被回收，看着像技能没反应）
- 盒子不等于整屏时，战斗里会描一圈淡蓝边界，告诉玩家活动区到哪

## 弹幕测试敌人

专门用来单独调某一种弹幕。**每只有自己的场景、场内没有任何障碍**（无掩体、无高台），
这样看到的就只有这一招本身的样子。
前六只一招一只；`test_show` 是"五课连上"的综合课——每回合只教一件事，
用来检查多回合组合的节奏；`test_shield` 是**综合机制示范**：
蓄力预览弹道 + 冲刺穿弹闪现 + 护盾破盾。

| id | 显示名 | 打什么 | 场景 |
|---|---|---|---|
| `test_aimed` | 测试 · 瞄准 | 单发瞄准，0.7 秒一发，末发穿甲 | `scenes/arenas/test_aimed.tscn` |
| `test_fan` | 测试 · 扇形 | 5 / 9 / 11 发扇形，中间发穿甲 | `scenes/arenas/test_fan.tscn` |
| `test_ring` | 测试 · 环形 | 两环错开 15°，第三环减速 | `scenes/arenas/test_ring.tscn` |
| `test_wall` | 测试 · 留缝墙 | 三波墙，缝 中间 → 左 → 右，末波穿甲 | `scenes/arenas/test_wall.tscn` |
| `test_rain` | 测试 · 弹雨 | 顶边落下，4 / 6 / 8 发递增 | `scenes/arenas/test_rain.tscn` |
| `test_burst` | 测试 · 蓄力 | 两发蓄力爆发，第二发中间穿甲 | `scenes/arenas/test_burst.tscn` |
| `test_show` | 测试 · 考官 | 五回合小课程：瞄准 → 留缝 → 双层 → 压场 → 组合 | `scenes/arenas/test_show.tscn` |
| `test_shield` | 测试 · 蓄力护盾 | 蓄力画弹道 + 开火上盾 + 闪现穿弹 / QTE 3 中破盾不伤、4 中破盾+完整伤害 | `scenes/arenas/test_shield.tscn` |
| `test_snipe` | 测试 · 锁定弹 | 全部蓄力+预览：第 1 回合蓄力期间追踪的锁定弹，第 2 回合扇形→锁定弹（每发蓄力弹都能闪现） | `scenes/arenas/test_snipe.tscn` |
| `test_laser` | 测试 · 激光 | 单发瞄准线 → 三连扇面 → 四向旋转十字；线段判定和无掩体场地 | `scenes/arenas/test_laser.tscn` |
| `test_lightning` | 测试 · 闪电 | 固定三道竖雷 → 扇形 → 斜向三连雷 → 四道各自角度；演示 positions / angle / length | `scenes/arenas/test_lightning.tscn` |
| `test_hammer` | 测试 · 重锤 | 同一段演示圆、椭圆、矩形、菱形多边形；第二段演示三角形和圆形 | `scenes/arenas/test_hammer.tscn` |
| `test_path` | 测试 · 轨迹 | S 形折线和左右往返折线：普通弹沿手绘折线飞，走完沿最后方向直飞 | `scenes/arenas/test_path.tscn` |
| `test_arena` | 测试 · 压场 | 收窄弹幕盒 → 环/扇弹幕 → 还原整屏 | `scenes/arenas/test_arena.tscn` |
| `test_swap` | 测试 · 换边 | 两次跨中线换边，中间夹扇形与瞄准弹 | `scenes/arenas/test_swap.tscn` |
| `test_knock` | 测试 · 击退 | 默认推开、`knock_to` 固定落点两种击退 | `scenes/arenas/test_knock.tscn` |

- 测试敌人默认 `hp 60`、`mode loop`、`after_player_turn boss_swap`——站着不动也能反复看
  （`test_show` 血 120，够把五课循环听完）
- 在战斗 / 调试场 / 选敌界面按 **G+J** 进「测试敌人界面」，里面只列这些测试敌人；
  选一只回车开打，结算后还会回到这里
- 也可以直接在编辑器里 F6 跑某个 `arenas/test_*.tscn`（根节点名字已经登记进
  `DEBUG_ENEMY_BY_SCENE`，会自动选对敌人）
- 调这一招只改对应的 `scripts/enemies/test_*.gd`，不影响正式敌人
- `test_shield` 的玩法：蓄力 1.4 秒时画出 9 条弹道 → 开火时上盾 →
  **冲刺穿过这轮弹** = 闪现到敌人面前并破盾；
  或者一次 QTE：**命中 3 次 → 只破盾不造成伤害；4 次全中 → 破盾 + 完整伤害**；
  命中不足 3 次 = 被挡下（不破盾也不掉血）。
  相关字段：蓄力招的 `preview` / `shield` / `flashable` / `track`，以及 `shield_break_hits`

> 想给某只测试怪加回障碍：复制一个正式场地（`battle.tscn` 开局第一关是无障碍空场 /
> `battle_cover.tscn` 有掩体）改个名，再把它的 `field` 指过去即可。

## 敌人怎么加 / 怎么改

**每只敌人一个文件**，在 `scripts/enemies/` 下，互不影响：

```
scripts/enemies/
├── slime_a.gd     普通兵 · 甲
├── slime_b.gd     普通兵 · 乙
├── slime_c.gd     普通兵 · 丙
├── elite.gd       精英
└── boss.gd        BOSS
```

每个文件长这样（`const DATA` 就是这只敌人的全部数据）：

```gdscript
extends RefCounted

const DATA := {
	"name": "精英",            # 选敌界面显示的名字
	"kind": "elite",          # 剪影体型 normal / elite / boss
	"accent": Color(...),     # 选中时那块彩色
	"hp": 90,
	"mode": "chase",          # loop 循环 / chase 追猎
	"after_player_turn": "player_reset",
	"field": "res://scenes/battle_cover.tscn",   # 打哪张场地
	"modules": [...],         # 站位 + 弹幕剧本（段里可写 once / player_spawn，见 docs/弹幕剧本怎么写.md 7.5）
	"rounds": [[0, 1]],       # 回合表：回合 1 打 0→1（见 docs/弹幕剧本怎么写.md 7）
}
```

**加一只新敌人**（三步，别处一行都不用改）：

1. 复制 `scripts/enemies/slime_a.gd` → 改名（比如 `ghost.gd`），改里面的 `DATA`
2. 在 `scripts/enemy.gd` 的 `ENEMY_FILES` 里加一行 `"ghost": preload("res://scripts/enemies/ghost.gd"),`
3. 在同文件的 `ENEMY_ORDER` 里加 `"ghost"`（决定选敌界面/调试场的顺序）

选敌界面、战斗、结算、开发者面板、调试场全都通过 `BattleEnemy.get_data(id)` 读数据，
所以加完就自动出现在界面里。

> **新增弹幕动词时的固定规矩**：同步新建一只 `test_<动词>.gd` 测试敌人 +
> 对应的 `scenes/arenas/test_<动词>.tscn`，登记进 `ENEMY_FILES` / `ENEMY_ORDER` 和
> `battle.gd` 的 `DEBUG_ENEMY_BY_SCENE`。`test_` 开头的敌人只会出现在 **G+J 测试敌人界面**，
> 不会出现在主选敌界面。

> `enemy.gd` 现在只剩"注册表 + 引擎逻辑"，没有数据了。
> 动作写法（`aimed` / `fan` / `ring` / `wall` / `rain` / `snipe` / `path` / `laser` / `lightning` / `hammer` / `burst` / `swap` / `knock` / `arena`）
> 的说明在 `enemy.gd` 顶部注释里。

### 每只敌人的数值（弹幕速度 / QTE 节奏 / 伤害）

这些字段**写在哪只的 `DATA` 里就只影响哪只**，不写就吃全局默认。
所以可以做到"甲子弹慢、BOSS 子弹快；甲的 QTE 给 1 秒、BOSS 只给 0.6 秒"。

| 字段 | 默认 | 作用 |
|---|---|---|
| `bullet_speed` | 210.0 | 子弹基础速度（瞄准弹） |
| `fan_speed_ratio` | 0.9 | 扇形弹相对基础速度的比例（0.9 → 189） |
| `snipe_speed` | 520.0 | 锁定弹（`snipe`）默认速度 |
| `bullet_damage` | 2 | 每颗子弹打玩家多少血 |
| `bullet_life` | 4.0 | 子弹存活上限（秒） |
| `laser_telegraph` | 0.75 | 激光默认预警（秒）；步里 `telegraph` 可覆盖 |
| `laser_life` | 0.65 | 激光默认出束时间（秒）；步里 `beam_life` 可覆盖 |
| `laser_width` | 14.0 | 激光默认宽度（px）；步里 `width` 可覆盖 |
| `laser_length` | 1000.0 | 激光默认长度（px）；步里 `length` 可覆盖 |
| `lightning_telegraph` | 0.6 | 落雷默认预警（秒）；步里 `telegraph` 可覆盖 |
| `lightning_life` | 0.18 | 落雷默认电光时长（秒）；步里 `life` 可覆盖 |
| `lightning_width` | 28.0 | 落雷默认雷柱宽度（px）；步里 `width` 可覆盖 |
| `lightning_length` | 0.0 | 落雷默认长度（px）；0 = 弹幕盒高度；步里 `length` 可覆盖 |
| `hammer_telegraph` | 0.9 | 重锤默认等待时间（秒）；步里 `telegraph` 可覆盖 |
| `hammer_width` | 96.0 | 重锤默认受击框宽度（px）；步里 `w` 可覆盖 |
| `hammer_height` | 64.0 | 重锤默认受击框高度（px）；步里 `h` 可覆盖 |
| `script_tail` | 1.2 | 每段最后一个动作后还留几秒（不放到 0 会立刻重放） |
| `qte_seq_len` | 4 | 这一场 QTE 要按几拍 |
| `qte_preview_light` | 0.45 | 放光阶段**每一下亮多久** |
| `qte_preview_gap` | 0.12 | 两下之间灭多久 |
| `qte_preview_lead` | 0.35 | 开始前先黑一下多久 |
| `qte_input_time` | 1.0 | 输入阶段**每键给多少秒**（总时长 = 拍数 × 这个值） |
| `base_damage` | 20 | 四拍全对的伤害 |
| `min_ratio` | 0.2 | 全错时的保底比例（→ 20×0.2 = 4） |
| `reach_dist` | 36.0 | 离敌人多近算"冲到" |
| `beside_gap` | 80.0 | 闪现穿弹后击飞到敌人旁边多远（普通 QTE 保持原地） |
| `loop_skip_dist` | 180.0 | 循环模式换位时跳过太近的站位 |
| `result_time` | 1.6 | 结算停顿 |
| `break_pause` | 0.9 | 破防额外停顿 |

例：让 BOSS 的子弹更快更疼、QTE 更狠，只改 `scripts/enemies/boss.gd`：

```gdscript
const DATA := {
	...
	"bullet_speed": 260.0,
	"bullet_damage": 3,
	"qte_preview_light": 0.32,
	"qte_input_time": 0.75,
	"base_damage": 24,
}
```

> 默认值都写在 `enemy.gd` 的 `DEFAULTS`（弹幕/子弹）和 `battle.gd` 顶部那组 `const`
> （QTE/伤害/判定）里，`battle.gd` 的 `_read_tuning()` 负责合并。

## 给 Qoder 的 MCP 工具（可选）

`tools/mcp/` 里有一个 **stdio MCP server**，把"跑 Godot 校验 / 截图 / 列敌人"
包成工具给外部 AI 用（Qoder 等）。零依赖：PowerShell + 本机 Godot，不需要 node/python。

| 工具 | 作用 |
|---|---|
| `project_status` | git 分支/最近提交/未提交改动 |
| `run_import` / `run_scene` | 跑导入 / 无头跑某场景 N 帧 |
| `check_all` | 导入 + 主场景 + 调试场，一次给总判定 |
| `capture_scene` | 开窗口跑某场景并截成 PNG（会弹一下窗口） |
| `list_enemies` | 列出所有敌人的数据 |

接法见 [tools/mcp/README.md](tools/mcp/README.md)（把 `qoder-mcp.json` 贴进 Qoder 的 MCP 配置）。

## 文件分工

| 文件 | 管什么 |
|---|---|
| `scenes/enemy_select.tscn` | 入口（一个挂脚本的 Control，界面全代码搭） |
| `scenes/test_enemy_select.tscn` | **测试敌人界面**（同一个脚本，`test_only = true`） |
| `scripts/enemy_select.gd` | 选敌：读数据表、边缘滚动、选中、确认开打；兼测试敌人界面 |
| `scripts/enemy_slot.gd` | 一个格子：边框 + 剪影（`draw_*` 画，不依赖贴图） |
| `scripts/check_box.gd` | 一个勾选框 |
| `scripts/battle.gd` | 战斗总导演：回合流程、QTE、伤害、站位 |
| `scripts/player.gd` | 战斗玩家：移动/冲刺/吃食物/受伤/击退（原效果）/击飞（摆位类非自愿位移，圆形占位）/高台 |
| `scripts/enemy.gd` | 敌人**注册表**（`ENEMY_FILES` / `ENEMY_ORDER` / `get_data`）+ 弹幕播放器 |
| `scripts/enemies/*.gd` | **每只敌人一个文件**，只放那一只的 `DATA`（血量/模式/场地/弹幕/回合） |
| `scripts/bullet.gd` | 一颗子弹（三种子弹共用，出盒即回收） |
| `scripts/laser.gd` | 一道激光（预警线 → 光束 → 淡出；线段判定、可旋转） |
| `scripts/hammer.gd` | 一把重锤（占位图悬停 + 矩形受击框 → 砸下；范围判定一次） |
| `scripts/arena.gd` | **弹幕盒**：全局边界 / 出界回收 / 压场 |
| `scripts/ui.gd` | 战斗 HUD（左上：血量 + 食物/冲刺数量；右上：敌人血量；四面光带/中央提示） |
| `scripts/platform.gd` | 高台（站上去免疫贴地弹） |
| `scripts/result.gd` | 结算界面（显示中文名，回车回开打前的选敌界面） |
| `scripts/dev_panel.gd` | **开发者面板**（自动加载 `DevPanel`，G+K）+ G+J 进测试敌人界面 |
| `scripts/screen.gd` | 全屏切换（自动加载 `Screen`，F11 / Alt+Enter） |
| `scripts/battle_lab.gd` | **战斗调试场**（F6）：切敌人/换场地/实时读数 |
| `scripts/game.gd` | 全局状态（自动加载）：当前敌、场景流转（血量每场独立，不进 Game） |
| `scripts/sfx.gd` / `music.gd` / `fx.gd` | 音效 / 音乐 / 粒子（自动加载） |

## 从旧工程搬过来时改了什么

1. **只搬战斗相关**：`battle/player/enemy/bullet/ui/platform/result/fx/sfx/music/game` +
   对应场景与素材。剧情、对话框、探索、存档、开发者面板**都没搬**（要的话再说）。
2. **`game.gd` 重写**：去掉存档和剧情标记，只留当前敌人、场景流转；
   结算后回 `enemy_select.tscn` 而不是回地图。（血量后来改成了每场独立，不进 Game）
3. **音乐只留一首**（`realbattle.wav`）；删掉了探索曲和 60MB 的原创曲。
4. **`result.gd`**：显示 `ENEMY_DATA` 里的中文名，而不是 `slime_a` 这种 id。
5. **`ENEMY_DATA` 加了 `name` / `kind` / `accent` 三个字段**，新增一只 `elite`（90 血）。
6. **`sfx.gd` / `music.gd` 的 `preload` 改成 `load`**（原因见下面的坑）。

## 踩过的坑

**新工程必须自己搬 `[input]` 段。** 战斗用的是自定义动作（`move_*` / `dash` / `arrow_*` / `restart`），
新工程没有这一段，跑起来会刷 `The InputMap action "move_right" doesn't exist`，
玩家完全动不了、QTE 也不响应。

**`preload()` 音频 + 素材还没导入 = 整个工程起不来。** 新工程第一次 `--import` 时，
`sfx.gd` 在**解析阶段**就 `preload` 那些还没有 `.import` 的 wav，直接解析失败 →
自动加载创建失败 → 导入器也跟着中断，`.png/.wav` 永远导不进来（死循环）。
改成运行时 `load()` 之后一次就过。**以后往新工程搬带音频的脚本，先改这个。**

## 还没做的

- 立绘：格子里的剪影还是代码画的（PNG 到了之后换 `enemy_slot.gd` 的 `_draw_figure()`）
- `ENGLISH` / `NOOB MODE` 没有实际效果
- 没有存档；每场战斗都是满血独立开打
- 调试场里没有"直接跳到第 N 段弹幕"的功能，改弹幕还是要重跑
