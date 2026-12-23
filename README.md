# AutoLua

[English](README.en.md) | 中文

面向 DSH 的插件：用于管理本机 AutoLua 工程，并在已连接的 AutoLua 设备上运行。

## 功能

- 本地工程管理：创建、打开、重命名、删除、导入/导出 `.alp`、导出全部工程
- 本地文件管理：读写、创建、重命名、移动、复制、导入/导出文件与目录
- Lua 工具：格式化、语法检查、API 搜索、分析/大纲、符号重命名
- 设备能力：连接设备、推送/拉取工程、运行/停止工程和脚本、查看日志、截图、
  保存截图、取色与生成颜色命令
- 内置 `autolua` skill，提供 Lua/LuaJava、Android SDK 和自动化参考文档

## 演示

![AutoLua 自动登录演示结果](demo/login_result.png)

![使用自然语言生成 AutoLua 工程与脚本](demo/natural-language-codegen.png)

![运行脚本、读取日志并排查登录结果](demo/run-and-troubleshoot.png)

## 环境要求

- **DSH**：`>= 0.2.2-rc.5`；已在 `0.2.2-rc.5` 和 `0.3.0-rc.4` 上验证。
- **Node.js**：建议使用 DSH 0.3 支持的版本（`^24.22.3 || >=26.13.1`）；其他 DSH 版本可使用其自身支持的 Node 版本。
- **AutoLua**：Android 设备或模拟器需安装并打开 AutoLua，并开启“远程开发”。
- **连接方式**：设备和电脑需能互相通信（同一局域网，或模拟器使用 ADB 本地转发）；插件默认尝试 `8080–8085` 端口。模拟器本地连接需开启模拟器的 ADB 调试。

## 安装

1. 将插件安装到 `web` profile（将路径替换为 `dsh-autolua` 目录的绝对路径）：

```bash
npx @deepseek-ai/dsh@0.3.0-rc.4 plugin --profile web add /path/to/dsh-autolua
```

发布到 npm 后也可以直接使用包名：

```bash
npx @deepseek-ai/dsh@0.3.0-rc.4 plugin --profile web add dsh-autolua
```

2. 启动 DSH Web：

```bash
npx @deepseek-ai/dsh@0.3.0-rc.4 web
```

如果本机已经全局安装了 `dsh`，也可以直接使用 `dsh plugin --profile web add ...` 和 `dsh web`。也可以在 DSH Web 的 **插件（Plugins）** 页面使用 **添加插件**，选择本地目录或输入包名。`npx` 只是临时运行 DSH CLI；插件会安装到 DSH 数据目录下的 `web` profile（默认 `~/.dsh/profiles/web`），不会安装到全局 npm。如果 DSH Web 已在运行，安装后重启或重载并刷新页面，在插件页面确认 AutoLua 已启用。

## 使用

安装后在 DSH Web 新建会话，直接用自然语言描述目标即可，无需额外配置：

- 连接设备：“连接 `192.168.1.100` 这台设备”“连接我的模拟器”
- 创建或修改工程：“在当前工程写一个自动登录 Demo 应用的脚本”
- 运行与排查：“运行 script.lua 并查看日志”“截一张图并对登录按钮取色”

工程根目录使用当前 DSH 会话目录；首次没有打开工程时，按 Agent 的提示打开已有工程或创建新工程。

## 安全与权限

- 插件运行在 DSH Host 侧，可读取、创建、修改、重命名和删除本机工程文件；导入/导出工具还可以访问你显式提供的本机路径。请只在可信工程和工作区使用。
- 工具执行权限由 DSH 的权限与审批设置控制；这些操作属于本机文件操作，插件不会绕过 DSH 的权限策略。
- 设备连接通过 WebSocket 与 AutoLua 设备通信，可能传输工程压缩包、脚本、日志和截图。请只在可信局域网和可信设备上使用。
- 截图会临时保存到系统临时目录，并在插件卸载时清理；日志和截图可能包含敏感信息。
- 模拟器连接时会为本机 ADB 建立端口转发，断开连接或插件卸载时清理。

## 已知限制与排查

- 设备连接失败时，先确认 AutoLua 的“远程开发”已开启、手机与电脑在同一网络且 `8080–8085` 端口可达；模拟器需开启 ADB 调试，并确认 `adb devices` 能看到设备。
- 找不到设备时可以直接说明设备 IP 或模拟器名称/序列号；检测到多个 ADB 设备时需要指定名称、序列号或 IP。
- 没有当前工程时，请先打开或创建工程，再编辑文件或运行脚本。
- 同一 DSH Host 进程中的多个会话共享设备连接和日志缓冲；建议同一时间只让一个会话控制设备。
- 测试使用 mock 设备；真实设备上的运行、截图以及无障碍/root 操作取决于 AutoLua 运行时和设备权限。当前离线取色解析主要针对 PNG 截图。

## License

本项目采用 [MIT License](LICENSE)，版权归 AutoLua Team 所有。内置第三方组件的许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
