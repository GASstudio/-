# AGENTS.md

> **协同开工先读**：本工程属于 `D:\work_on_use` 工作区。动手前先读
> `D:\work_on_use\collab\衔接.md`，再读其中列出的 `collab\HANDOFF.md` 和
> `D:\work_on_use\交接.md`；任务范围、分支和验收以 `collab\tasks\` 的当前任务单为准。
> 下面的工程约定同样必须遵守。

## 引擎版本（用户 2026-12-19 定）

**本工程及以后所有项目一律在 Godot 4.8-stable 上运行**（GUI：`D:\normal\Godot_v4.8-stable_win64.exe`；命令行：`D:\normal\Godot_v4.8-stable_win64_console.exe`）。不要再用 4.7.2；它只是回滚备份，只有用户明确要求回滚时才用。

给所有 AI 助手看的约定（Qoder / DSH / 其他 agent）。**工程概览看 `README.md`，
弹幕写法看 `docs/弹幕剧本怎么写.md`**，这份只讲"必须遵守的规矩"。

---

## 1. 边界：改哪里、不能改哪里

| 路径 | 能不能改 |
|---|---|
| `D:\work_on_use\巅峰之作_战斗\`（本工程） | ✅ 随便改 |
| `D:\work_on_use\先前版本\1\` | ❌ **不要碰**，那是另一个游戏的主工程，处于冻结状态 |
| `D:\moredteam\...\DELTARUNE\` | ❌ 只读参考资料 |
| `.godot/` | ❌ 不要提交（已在 `.gitignore`） |

## 2. 引擎与命令

Godot 4.8 控制台版：`D:\normal\Godot_v4.8-stable_win64_console.exe`（4.7.2 只作回滚备份，默认不用）

```powershell
# 导入 / 刷新资源与类缓存
& "D:\normal\Godot_v4.8-stable_win64_console.exe" --headless --path "<工程目录>" --import

# 跑主场景 120 帧
& "..." --headless --path "<工程目录>" --quit-after 120

# 跑指定场景（调试场 / 战斗场）
& "..." --headless --path "<工程目录>" "res://scenes/battle_lab.tscn" --quit-after 120
```

**判定标准**：退出码 `0` 且输出里没有 `SCRIPT ERROR` / `Parse Error`。
`ERROR: 1 resources still in use at exit` 是强制退出时的正常噪音，不算失败。

## 3. GDScript 约定

- **不用 `class_name`**。一律 `const XxxScript := preload("res://scripts/xxx.gd")`。
  原因：全局类缓存没刷新时会报 `Identifier "Xxx" not declared`，命令行跑直接挂。
- 注释用中文，写"为什么"而不是"这行是什么"。
- 文件顶部写清这个文件负责什么、不负责什么。
- 可调数值放数据文件或文件顶部常量区，别散在函数里。

## 4. 敌人数据

- 每只敌人一个文件：`scripts/enemies/<id>.gd`，内部只有一个 `const DATA := {...}`。
- 加敌人三步：新建数据文件 → `scripts/enemy.gd` 的 `ENEMY_FILES` 加一行 `preload` →
  同文件 `ENEMY_ORDER` 加 id。
- 数值默认在 `enemy.gd` 的 `DEFAULTS` 和 `battle.gd` 顶部常量里，
  每只敌人可以在自己 `DATA` 里用同名字段覆盖（`bullet_speed` / `bullet_damage` /
  `qte_*` / `base_damage` / `reach_dist` …）。
- 弹幕动词：`aimed` `snipe` `fan` `ring` `wall` `rain` `path` `laser` `lightning` `hammer` `burst` `swap` `knock` `arena`。
- 每新增一种弹幕动词，同时新建一只 `test_<动词>` 测试敌人 + `scenes/arenas/test_<动词>.tscn`，
  登记进 `ENEMY_FILES` / `ENEMY_ORDER` 和 `battle.gd` 的 `DEBUG_ENEMY_BY_SCENE`。
  `test_*` 只出现在 **G+J 测试敌人界面**，不混进主选敌界面；`G+K` 是开发者面板。

## 5. 改完必须自检

1. `--import` 无 `SCRIPT ERROR`
2. 主场景 `--quit-after 120` 退出码 0
3. `res://scenes/battle_lab.tscn` 也能起（调试场最容易暴露问题）
4. `git status` 只包含你预期改的文件

## 6. 提交

- commit message 用中文，一件事一个提交。
- 不 `push --force`，不改写已经推送的历史。
- 改完数据/逻辑记得同步更新 `README.md` 或 `docs/`。
