# MCP server：让 Qoder 也能跑这个工程

一个 **stdio MCP server**，把"跑 Godot 校验 / 截图 / 列敌人"包成工具，
给 Qoder（或任何 MCP 客户端）调用。

**零依赖**：只用 PowerShell 5.1 + 本机 Godot，不需要 node / python。

---

## 1. 接到 Qoder 上

1. Qoder 右上角头像 → **Settings → MCP tools**
2. 点 **+** → 选"通过配置文件添加"（Qoder CN IDE 不支持界面白屏添加）
3. 把 [`qoder-mcp.json`](qoder-mcp.json) 里的内容贴进去：

```json
{
  "mcpServers": {
    "godot-battle": {
      "command": "C:\\windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe",
      "args": ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
               "D:\\work_on_use\\巅峰之作_战斗\\tools\\mcp\\godot-mcp.ps1"],
      "timeout": 600000
    }
  }
}
```

4. 回到对话，问它"现在工程状态怎么样"或"跑一下自检"，它应该能调到
   `project_status` / `check_all`。

> `-ExecutionPolicy Bypass` 是必须的：这台机器禁止直接运行 .ps1，
> 不加这个参数会报"在此系统上禁止运行脚本"。它只对这一个进程生效。

## 2. 六个工具

| 工具 | 作用 | 会启动 Godot |
|---|---|---|
| `project_status` | git 分支 / 最近提交 / 未提交改动 / Godot 是否存在 | 否 |
| `run_import` | `--import` 刷新资源与类缓存，顺带暴露语法错误 | 是（约 2s） |
| `run_scene` | 无头跑某场景 N 帧，返回退出码与错误 | 是（约 2s） |
| `check_all` | 导入 + 主场景 120 帧 + 调试场 120 帧，给总判定 | 是（约 10s） |
| `capture_scene` | **开窗口**跑某场景并截图成 PNG，返回绝对路径 | 是（约 3s，会弹一下窗口） |
| `list_enemies` | 列出 11 只敌人的 id/名字/血量/模式/场地/段数 | 是（约 2s） |

"通过"的判定和 `AGENTS.md` 一致：退出码 0 且没有 `SCRIPT ERROR` / `Parse Error`；
`resources still in use at exit` 是强制退出的正常噪音，不算失败。

## 3. 自己手动调（不经 MCP）

```powershell
# 截图
& "D:\normal\Godot_v4.7.2-stable_win64_console.exe" --path "D:\work_on_use\巅峰之作_战斗" `
  res://tools/godot/capture.tscn -- --scene=res://scenes/arenas/test_wall.tscn --wait=1.6

# 列敌人
& "D:\normal\Godot_v4.7.2-stable_win64_console.exe" --headless --path "D:\work_on_use\巅峰之作_战斗" `
  res://tools/godot/list_enemies.tscn
```

## 4. 踩过的两个坑（别再重走）

**① `Start-Process -PassThru` 拿不到退出码。**
重定向输出之后，`WaitForExit()` 返回 True，但 `$p.ExitCode` 一直是空。
改用 `[System.Diagnostics.Process]::Start($psi)` + 异步读流
（`ReadToEndAsync`），才能可靠拿到退出码，也不会被管道写满卡死。

**② `--script` 跑带 `class_name` 的工程脚本会卡死。**
`godot --headless --script res://xxx.gd` 如果那个脚本 `preload` 了工程里
带 `class_name` 的脚本，会一直不退出（实测 20 秒无响应）。
所以 `list_enemies` 改成了普通场景 `list_enemies.tscn`，不再用 `--script`。

**③ .ps1 必须带 UTF-8 BOM。**
Windows PowerShell 5.1 读**没有 BOM** 的 .ps1 时按 GBK 解码，脚本里的中文
（包括路径）会全变乱码，报一堆看不懂的语法错误。改完这个文件记得确认
前 3 字节是 `EF BB BF`。

## 5. 文件

| 文件 | 作用 |
|---|---|
| `godot-mcp.ps1` | MCP server 本体（stdio JSON-RPC） |
| `qoder-mcp.json` | 贴进 Qoder 的配置片段 |
| `../godot/capture.gd` + `.tscn` | 命令行截图工具 |
| `../godot/list_enemies.gd` + `.tscn` | 导出敌人数据为 JSON |

> 日志：server 的所有日志走 **stderr**（前缀 `[godot-mcp]`），stdout 只输出协议 JSON。
> 出问题时先看 stderr。
