# 贡献指南

感谢你愿意参与这个同人游戏项目！提交 Issue 或 Pull Request 前，请先阅读本指南。

## 项目红线

本项目是**非官方、非商业**的《崩坏：星穹铁道》同人作品。请勿提交：

- 从官方客户端拆包、提取或截图拼接的素材、音频、文本
- 官方未公开的泄露内容
- 游戏本体、更新程序、私服、插件或任何绕过官方机制的代码
- 任何形式的付费内容、广告或商业推广
- 带有个人隐私、密钥、令牌、 `save.json` 等本地文件

也请不要暗示本项目与米哈游 / HoYoverse 存在合作、赞助或授权关系。

## 开发环境

- Godot **4.7**（标准版，无需 .NET；建议 4.7.2）
- Git，以及 Git LFS（音频文件由 LFS 管理）

```bash
git lfs install
git clone https://github.com/GASstudio/-.git
```

打开根目录 `project.godot`，按 `F5` 运行；战斗调试请用 `scenes/battle_lab.tscn` + `F6`。
详细说明见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## 工作流程

1. 先开 Issue 描述问题或想法，较大的改动请先讨论
2. Fork 仓库或从 `main` 切出分支，分支名建议 `feat/xxx`、`fix/xxx`、`docs/xxx`
3. 提交时保持改动范围清晰，提交信息建议使用 `feat:`、`fix:`、`docs:`、`chore:` 前缀
4. 使用 `git commit -s` 添加 Signed-off-by 签署，表示同意下面的贡献授权条款
5. 发起 Pull Request，填写模板中的检查清单

## 代码约定

- 使用 GDScript，缩进为 Tab（与现有脚本保持一致）
- 新增行为尽量写清注释，注释使用中文
- 不提交 `.godot/`、`export/`、`build/`、可执行文件、`.pck` 等生成物
- 不提交 keystore、证书、API Key 等敏感文件
- 修改脚本后请至少手动跑一遍相关场景，确认没有解析错误和运行时错误

## 素材贡献

- 只提交你本人创作或已获得明确授权的素材
- 在 PR 中说明素材来源、许可和生成方式（如使用了 AI 工具）
- 同步更新 [assets/README.md](assets/README.md) 的来源登记表
- 音频文件会走 Git LFS；大文件请先确认大小合理
- 素材默认按「保留所有权利」纳入项目，你需授予项目使用、修改和再分发的权利；
  若你希望以其他许可发布，请在 PR 中说明

## 文本与翻译贡献

- 台词统一放在 `scripts/lines.gd`，新剧情请通过 key 引用
- 不引入官方剧情文本，不使用未经授权的同人小说内容

## 贡献授权（Inbound License）

- **代码**：按根目录 `LICENSE` 的 MIT 许可授权
- **素材**：授予 GASstudio 在本项目及相关宣传中免费使用、修改、再分发的非独占许可；
  除非另有书面约定，默认按 [NOTICE.md](NOTICE.md) 第 2 节保留所有权利

提交 PR 即表示你确认拥有所提交内容的相应权利，并同意上述条款。

## 报告问题

- 使用 Bug 报告模板，附上 Godot 版本、操作系统和复现步骤
- 涉及素材授权或权利方要求，请直接通过 Issue 联系维护者
- 社区交流请遵守 [行为准则](CODE_OF_CONDUCT.md)

> 本指南依据米哈游《崩坏：星穹铁道》同人衍生作品创作指引制定，
> 最终以官方最新公告为准。
