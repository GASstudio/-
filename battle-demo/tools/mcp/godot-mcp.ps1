#requires -Version 5.1
<#
================================================================
 Godot 战斗工程 · MCP stdio server
================================================================
 给 Qoder（或任何 MCP 客户端）用的工具服务。零依赖：只用 PowerShell +
 本机 Godot，不需要 node / python。

 为什么用 PowerShell 而不是 node：
   这台机器没有 node；PATH 里的 python 是 Microsoft Store 的占位符（跑不了）。

 协议要点：
   · stdio，一行一个 JSON-RPC 2.0 消息
   · **stdout 只允许出现协议 JSON**；所有日志走 stderr
   · 子进程（Godot）的输出重定向到临时文件再读回来，绝不直接漏到 stdout

 用法（Qoder 的 MCP 配置里）：
   command: powershell.exe
   args:    -NoProfile -ExecutionPolicy Bypass -File "<本文件>"
================================================================
#>

param(
	[string]$ProjectRoot = "",
	[string]$GodotBin = ""
)

# ---------------- 基本设置 ----------------

$ErrorActionPreference = "Continue"

# UTF-8 双向，且不要 BOM
[Console]::InputEncoding = New-Object System.Text.UTF8Encoding($false)
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)

# 这台机器上 no_proxy / NO_PROXY 重名，.NET 复制环境变量时会炸（Start-Process 会报
# "Item has already been added"），先清掉，只影响本进程
Remove-Item Env:no_proxy -ErrorAction SilentlyContinue
Remove-Item Env:NO_PROXY -ErrorAction SilentlyContinue

if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
	if ($env:GODOT_MCP_PROJECT) { $ProjectRoot = $env:GODOT_MCP_PROJECT }
	else { $ProjectRoot = "D:\work_on_use\巅峰之作_战斗" }
}
if ([string]::IsNullOrWhiteSpace($GodotBin)) {
	if ($env:GODOT_MCP_GODOT) { $GodotBin = $env:GODOT_MCP_GODOT }
	else { $GodotBin = "D:\normal\Godot_v4.7.2-stable_win64_console.exe" }
}
$ProjectRoot = $ProjectRoot.TrimEnd('\')

$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$SERVER_VERSION = "1.0.0"


function Write-Log([string]$Message) {
	[Console]::Error.WriteLine("[godot-mcp] " + $Message)
}

# ---------------- 协议输出（只有这里能碰 stdout） ----------------

function Send-Json($Object) {
	$json = $Object | ConvertTo-Json -Depth 20 -Compress
	[Console]::Out.WriteLine($json)
	[Console]::Out.Flush()
}

function Send-Result($Id, $Result) {
	Send-Json ([ordered]@{ jsonrpc = "2.0"; id = $Id; result = $Result })
}

function Send-Error($Id, [int]$Code, [string]$Message) {
	Send-Json ([ordered]@{ jsonrpc = "2.0"; id = $Id; error = [ordered]@{ code = $Code; message = $Message } })
}


# ---------------- 跑 Godot ----------------

function Invoke-Godot {
	param([string[]]$GodotArgs, [int]$TimeoutSec = 120)

	if (-not (Test-Path $GodotBin)) {
		return @{ exit = -1; out = ""; err = "找不到 Godot：$GodotBin"; timedOut = $false }
	}

	# 带空格的参数要自己加引号
	$argString = ($GodotArgs | ForEach-Object {
		if ($_ -match '\s') { '"' + $_ + '"' } else { $_ }
	}) -join ' '

	# 用 ProcessStartInfo 而不是 Start-Process：
	#   实测 Start-Process -PassThru 在重定向输出时拿不到 ExitCode（一直是空）
	$psi = New-Object System.Diagnostics.ProcessStartInfo
	$psi.FileName = $GodotBin
	$psi.Arguments = $argString
	$psi.UseShellExecute = $false
	$psi.RedirectStandardOutput = $true
	$psi.RedirectStandardError = $true
	$psi.CreateNoWindow = $true

	try {
		$p = [System.Diagnostics.Process]::Start($psi)
	} catch {
		return @{ exit = -2; timedOut = $false; out = ""; err = ("启动 Godot 失败：" + $_.Exception.Message) }
	}

	# 异步读，避免管道写满把子进程卡住
	$outTask = $p.StandardOutput.ReadToEndAsync()
	$errTask = $p.StandardError.ReadToEndAsync()

	$exited = $p.WaitForExit($TimeoutSec * 1000)
	if (-not $exited) {
		try { $p.Kill() } catch { }
		try { $p.WaitForExit(3000) | Out-Null } catch { }
		return @{ exit = -9; timedOut = $true; out = ""; err = "超时 ${TimeoutSec}s 被结束" }
	}

	$outText = ""
	$errText = ""
	try { $outText = $outTask.Result } catch { }
	try { $errText = $errTask.Result } catch { }

	return @{ exit = $p.ExitCode; timedOut = $false; out = $outText; err = $errText }
}


# ---------------- 诊断：挑出真错误 ----------------

function Get-Diagnostics {
	param([string]$StdOut, [string]$StdErr)

	$all = @()
	if ($StdOut) { $all += ($StdOut -split "`r?`n") }
	if ($StdErr) { $all += ($StdErr -split "`r?`n") }

	$fatal = @($all | Where-Object { $_ -match "SCRIPT ERROR|Parse Error|Failed to load|Failed to create an autoload" })
	$errors = @($all | Where-Object { $_ -match "ERROR:" -and $_ -notmatch "resources still in use" })

	return @{ fatal = $fatal; errors = $errors }
}

function Format-RunResult {
	param([string]$Title, $Run)

	$diag = Get-Diagnostics -StdOut $Run.out -StdErr $Run.err
	$ok = ($Run.exit -eq 0) -and ($diag.fatal.Count -eq 0)

	$sb = New-Object System.Text.StringBuilder
	[void]$sb.AppendLine("$Title")
	[void]$sb.AppendLine("  退出码 : $($Run.exit)")
	[void]$sb.AppendLine("  结论   : " + $(if ($ok) { "通过" } else { "失败" }))

	if ($diag.fatal.Count -gt 0) {
		[void]$sb.AppendLine("  致命错误:")
		$diag.fatal | Select-Object -First 12 | ForEach-Object { [void]$sb.AppendLine("    " + $_) }
	}
	$extra = @($diag.errors | Where-Object { $diag.fatal -notcontains $_ })
	if ($extra.Count -gt 0) {
		[void]$sb.AppendLine("  其他 ERROR:")
		$extra | Select-Object -First 8 | ForEach-Object { [void]$sb.AppendLine("    " + $_) }
	}

	return @{ text = $sb.ToString().TrimEnd(); ok = $ok }
}


# ---------------- 路径校验 ----------------

function Assert-ResPath {
	param([string]$Path, [string]$Name)
	if ([string]::IsNullOrWhiteSpace($Path)) { throw "$Name 不能为空" }
	if (-not $Path.StartsWith("res://")) { throw "$Name 必须以 res:// 开头（收到：$Path）" }
	if ($Path.Contains("..")) { throw "$Name 不允许包含 .." }
}


# ---------------- 工具定义 ----------------

$ToolDefs = @(
	[ordered]@{
		name = "project_status"
		description = "工程状态：git 分支/最近提交/工作区改动、Godot 是否存在、当前敌人数量。只读。"
		inputSchema = [ordered]@{ type = "object"; properties = [ordered]@{}; required = @() }
	},
	[ordered]@{
		name = "run_import"
		description = "跑 Godot 的资源导入（--import）。改过资源/新增脚本后用它刷新，顺便暴露语法错误。"
		inputSchema = [ordered]@{ type = "object"; properties = [ordered]@{}; required = @() }
	},
	[ordered]@{
		name = "run_scene"
		description = "无头跑一个场景若干帧，返回退出码和错误。适合验证战斗场景能不能起来。"
		inputSchema = [ordered]@{
			type = "object"
			properties = [ordered]@{
				scene = [ordered]@{ type = "string"; description = "res:// 开头的场景路径，例如 res://scenes/battle_lab.tscn" }
				frames = [ordered]@{ type = "integer"; description = "跑多少帧后退出，默认 120"; minimum = 1; maximum = 3600 }
			}
			required = @("scene")
		}
	},
	[ordered]@{
		name = "check_all"
		description = "完整自检：导入 + 主场景 120 帧 + 调试场 120 帧。改完代码后跑这个。"
		inputSchema = [ordered]@{ type = "object"; properties = [ordered]@{}; required = @() }
	},
	[ordered]@{
		name = "capture_scene"
		description = "开窗口跑一个场景并截图成 PNG，返回绝对路径。注意会短暂弹出游戏窗口。"
		inputSchema = [ordered]@{
			type = "object"
			properties = [ordered]@{
				scene = [ordered]@{ type = "string"; description = "res:// 开头的场景路径" }
				wait = [ordered]@{ type = "number"; description = "加载后等几秒再截，默认 1.5" }
				out = [ordered]@{ type = "string"; description = "输出 PNG 的 res:// 路径，默认 res://_shots/capture.png" }
			}
			required = @("scene")
		}
	},
	[ordered]@{
		name = "list_enemies"
		description = "列出所有敌人的数据（id/名字/血量/模式/场地/段数/子弹速度）。只读。"
		inputSchema = [ordered]@{ type = "object"; properties = [ordered]@{}; required = @() }
	}
)


# ---------------- 工具实现 ----------------

function Invoke-Tool {
	param([string]$Name, $Arguments)

	switch ($Name) {

		"project_status" {
			$lines = @()
			$lines += "工程: $ProjectRoot"
			$lines += "Godot: " + $(if (Test-Path $GodotBin) { $GodotBin } else { "缺失！" })

			if (Test-Path (Join-Path $ProjectRoot ".git")) {
				$branch = (& git -C $ProjectRoot rev-parse --abbrev-ref HEAD 2>&1) -join ""
				$lines += "分支: $branch"
				$lines += "最近提交:"
				(& git -C $ProjectRoot log --oneline -3 2>&1) | ForEach-Object { $lines += "  $_" }
				$dirty = @(& git -C $ProjectRoot status --porcelain 2>&1)
				$lines += "未提交改动: $($dirty.Count) 个文件"
				$dirty | Select-Object -First 10 | ForEach-Object { $lines += "  $_" }
			} else {
				$lines += "（不是 git 仓库）"
			}
			return @{ text = ($lines -join "`n"); ok = $true }
		}

		"run_import" {
			$run = Invoke-Godot -GodotArgs @("--headless", "--path", $ProjectRoot, "--import") -TimeoutSec 180
			$fmt = Format-RunResult -Title "导入资源 (--import)" -Run $run
			return @{ text = $fmt.text; ok = $fmt.ok }
		}

		"run_scene" {
			$scene = [string]$Arguments.scene
			$frames = 120
			if ($null -ne $Arguments.frames) { $frames = [int]$Arguments.frames }
			Assert-ResPath -Path $scene -Name "scene"
			if ($frames -lt 1 -or $frames -gt 3600) { throw "frames 必须在 1..3600" }

			$run = Invoke-Godot -GodotArgs @("--headless", "--path", $ProjectRoot, $scene, "--quit-after", "$frames") -TimeoutSec 120
			$fmt = Format-RunResult -Title "跑场景 $scene（$frames 帧）" -Run $run
			return @{ text = $fmt.text; ok = $fmt.ok }
		}

		"check_all" {
			$parts = @()

			$r1 = Invoke-Godot -GodotArgs @("--headless", "--path", $ProjectRoot, "--import") -TimeoutSec 180
			$f1 = Format-RunResult -Title "① 导入资源" -Run $r1
			$parts += $f1.text

			$r2 = Invoke-Godot -GodotArgs @("--headless", "--path", $ProjectRoot, "--quit-after", "120") -TimeoutSec 120
			$f2 = Format-RunResult -Title "② 主场景 120 帧" -Run $r2
			$parts += $f2.text

			$r3 = Invoke-Godot -GodotArgs @("--headless", "--path", $ProjectRoot, "res://scenes/battle_lab.tscn", "--quit-after", "120") -TimeoutSec 120
			$f3 = Format-RunResult -Title "③ 调试场 120 帧" -Run $r3
			$parts += $f3.text

			$allOk = $f1.ok -and $f2.ok -and $f3.ok
			$parts += ""
			$parts += "总判定: " + $(if ($allOk) { "全部通过" } else { "有失败项" })
			return @{ text = ($parts -join "`n"); ok = $allOk }
		}

		"capture_scene" {
			$scene = [string]$Arguments.scene
			Assert-ResPath -Path $scene -Name "scene"
			$wait = 1.5
			if ($null -ne $Arguments.wait) { $wait = [double]$Arguments.wait }
			$out = "res://_shots/capture.png"
			if (-not [string]::IsNullOrWhiteSpace([string]$Arguments.out)) { $out = [string]$Arguments.out }
			Assert-ResPath -Path $out -Name "out"
			if ($wait -lt 0 -or $wait -gt 30) { throw "wait 必须在 0..30 秒" }

			$run = Invoke-Godot -GodotArgs @(
				"--path", $ProjectRoot,
				"res://tools/godot/capture.tscn",
				"--",
				"--scene=$scene",
				"--wait=$wait",
				"--out=$out"
			) -TimeoutSec 120

			$marker = @()
			if ($run.out) { $marker = @($run.out -split "`r?`n" | Where-Object { $_ -match "CAPTURE_OK" }) }

			if ($marker.Count -eq 0) {
				$fmt = Format-RunResult -Title "截图 $scene" -Run $run
				return @{ text = $fmt.text; ok = $false }
			}

			$abs = ($marker[-1] -replace "^CAPTURE_OK\s+", "").Trim()
			return @{ text = "截图完成`n  $abs"; ok = $true }
		}

		"list_enemies" {
			$run = Invoke-Godot -GodotArgs @("--headless", "--path", $ProjectRoot, "res://tools/godot/list_enemies.tscn") -TimeoutSec 90

			$line = $null
			if ($run.out) {
				$hit = @($run.out -split "`r?`n" | Where-Object { $_ -match "^ENEMY_JSON=" })
				if ($hit.Count -gt 0) { $line = $hit[-1].Substring("ENEMY_JSON=".Length) }
			}
			if ($null -eq $line) {
				$fmt = Format-RunResult -Title "列出敌人" -Run $run
				return @{ text = $fmt.text; ok = $false }
			}

			$rows = $line | ConvertFrom-Json
			$sb = New-Object System.Text.StringBuilder
			[void]$sb.AppendLine("共 $($rows.Count) 只敌人")
			[void]$sb.AppendLine("id            名字            血量  模式   段  场地")
			foreach ($r in $rows) {
				[void]$sb.AppendLine(("{0,-13} {1,-14} {2,4}  {3,-6} {4,2}  {5}" -f `
					$r.id, $r.name, $r.hp, $r.mode, $r.modules, ($r.field -replace '^res://scenes/', '')))
			}
			return @{ text = $sb.ToString().TrimEnd(); ok = $true }
		}

		default {
			throw "未知工具：$Name"
		}
	}
}


# ---------------- 主循环 ----------------

Write-Log "启动：project=$ProjectRoot godot=$GodotBin"

while ($true) {
	$line = [Console]::In.ReadLine()
	if ($null -eq $line) { Write-Log "stdin 关闭，退出"; break }
	if ([string]::IsNullOrWhiteSpace($line)) { continue }

	$msg = $null
	try {
		$msg = $line | ConvertFrom-Json
	} catch {
		Send-Error $null -32700 "JSON 解析失败"
		continue
	}

	$hasId = $null -ne $msg.PSObject.Properties['id']
	$id = $msg.id
	$method = [string]$msg.method

	try {
		switch ($method) {

			"initialize" {
				$pv = "2024-11-05"
				if ($null -ne $msg.params -and $null -ne $msg.params.PSObject.Properties['protocolVersion']) {
					if ($msg.params.protocolVersion) { $pv = [string]$msg.params.protocolVersion }
				}
				Send-Result $id ([ordered]@{
					protocolVersion = $pv
					capabilities = [ordered]@{ tools = [ordered]@{} }
					serverInfo = [ordered]@{ name = "godot-battle-mcp"; version = $SERVER_VERSION }
				})
			}

			"notifications/initialized" {
				Write-Log "客户端握手完成"
			}

			"ping" {
				if ($hasId) { Send-Result $id ([ordered]@{}) }
			}

			"tools/list" {
				Send-Result $id ([ordered]@{ tools = $ToolDefs })
			}

			"tools/call" {
				$name = [string]$msg.params.name
				$arguments = $msg.params.arguments
				if ($null -eq $arguments) { $arguments = @{} }

				Write-Log "tools/call $name"

				try {
					$res = Invoke-Tool -Name $name -Arguments $arguments
					Send-Result $id ([ordered]@{
						content = @(@{ type = "text"; text = $res.text })
						isError = (-not $res.ok)
					})
				} catch {
					Send-Result $id ([ordered]@{
						content = @(@{ type = "text"; text = "工具执行失败：" + $_.Exception.Message })
						isError = $true
					})
				}
			}

			default {
				if ($hasId) { Send-Error $id -32601 "不支持的方法：$method" }
			}
		}
	} catch {
		Write-Log ("处理 $method 出错：" + $_.Exception.Message)
		if ($hasId) { Send-Error $id -32603 ("内部错误：" + $_.Exception.Message) }
	}
}

Write-Log "退出"
