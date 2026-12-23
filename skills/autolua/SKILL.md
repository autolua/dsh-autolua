---
name: autolua
description: "编写、修改、运行和排查 AutoLua 工程与 Lua 脚本时使用：当前工程优先、文件职责、API 查询、连接设备、截图取色和运行校验。"
whenToUse: "用户要求写脚本、改 AutoLua 工程、做 Android 自动化、写布局、连接设备、截图/取色或排查 Lua 脚本时。"
---

# AutoLua 工程与脚本约定

## 工具优先级（必须遵守）

- 处理 AutoLua 工程、Lua 脚本、设备连接、运行/停止、日志、截图、取色、工程推送/拉取等任务时，优先使用 `autolua_*` 工具和本 skill 约定的 AutoLua API/流程，不要默认用 adb、PowerShell、find/rm 或直接读改设备文件系统。
- 能用现有 `autolua_*` 工具完成的操作，必须优先走工具；不要绕过插件直接操作设备工程目录或应用数据。
- 仅当现有 `autolua_*` 工具和设备端协议确实缺少对应能力时（例如设备端删除工程目前没有 AutoLua 工具/协议），才考虑 adb/root 等外部兜底；使用前要明确说明“AutoLua 当前工具不支持该操作”和具体原因，并在用户确认后再执行。
- 不要把 adb/shell 当作默认流程；发现能力缺口时，优先建议扩展插件工具或 AutoLua 设备端协议。

## 核心原则

- 开始前先调用 `autolua_status`；有工程时再用 `autolua_list_files` / `autolua_read_file` 确认现有内容和风格。
- 只要当前已经打开工程，就默认在当前工程里修改，不要调用 `autolua_create_project`，也不要为了写脚本创建无关文件。
- 用户只说“写一个脚本 / 写个脚本 / 做个自动化 / 写段 Lua”时：
  1. 当前工程已有 `script.lua`：优先修改它；需要整体替换时先确认或保留用户已有逻辑。
  2. 当前工程没有 `script.lua`：直接在当前工程写入 `script.lua`。
  3. 当前没有打开工程：先询问“打开已有工程还是新建工程”，仅在用户明确要求或确认后才调用 `autolua_create_project`。
- 新建工程自带 `init.lua`、`layout.aly`、`main.lua`、`script.lua`；后续编辑时保留 `init.lua` 中的 `app_name`、`package_name`。

## 文件职责

- `init.lua`：工程配置，必须保留非空字符串 `app_name`（名称）和 `package_name`（包名）。
- `main.lua`：应用主入口，放界面和 `onCreate` / `onResume` 等生命周期逻辑。
- `layout.aly`：界面布局文件，通常与 `main.lua` 配合使用。
- `script.lua`：脚本入口；用户说“写脚本”时优先改它。
- 其它 Lua 辅助文件可放在工程子目录，通过 `import` / `require` 引用。
- 导入工程时根目录需有 `init.lua`、`main.lua`，且 `init.lua` 定义 `app_name`、`package_name`。
- `autolua_run_project` 只运行工程 `main.lua` 入口；`script.lua` 需用 `autolua_run_script` 运行。

## 工作流程

1. **读状态与文件**：`autolua_status`，必要时 `autolua_list_files` / `autolua_read_file`。先读项目里的 `init.lua`、`layout.aly`、`main.lua`、`script.lua`，自行提取包名、界面文本、控件 `id`、成功/失败文案和已有风格，不要把这些问题原样抛回给用户。
2. **查 API**：需要具体函数签名或用法时先调用 `autolua_api_search`（如 `Tap`、`FindColor`、`CmpColor`、`Swipe`），不要凭记忆猜测 AutoLua API。
3. **写入**：用 `autolua_write_file` / `autolua_create_file` 落到当前工程；需要设置当前活动文件时用 `autolua_open_file`。
4. **校验**：改完后用 `autolua_lua_check` 检查语法；需要执行时再按用户要求和设备状态使用 `autolua_run_script` / `autolua_run_project`。
5. **迭代**：运行后用 `autolua_logs`（必要时结合截图）读日志并继续修复，不要把“写代码”做成只给片段、让用户自己粘贴。

## 需求不完整时

能合理推断的先写入并做语法校验，再汇报假设；只有以下信息确实无法推断时才询问用户：

- 目标应用是否就是当前工程或具体包名；
- 账号密码（如果工程里没有示例凭据）；
- 运行模式/权限要求（普通、无障碍、root/图色）；
- 是否要在真机上实际运行以及设备是否已连接。

不要让用户一步一步指导工具调用；用户只需描述目标，Agent 负责读工程、查 API、写文件、校验、运行和读日志迭代。

## 设备连接

- 用户说“连接某某设备 / 手机 / 模拟器”时，从原话中提取设备 IP、主机名、ADB 设备名或序列号，调用 `autolua_device_connect { ip }`；原话没有给出地址时调用 `autolua_device_connect {}`。
- 工具通过 WebSocket 连接，并按顺序自动尝试上次连接的设备、本机回环地址，以及为单个 ADB 设备建立本地端口转发（模拟器）；不需要用户修改配置或环境变量。
- 连接失败时，先读取工具返回的已尝试地址/端口、ADB 设备状态和排查建议再处理；需要用户补充时只询问设备 IP 或模拟器名称，不要让用户手动执行 adb 命令。可提示确认模拟器 ADB 调试与 AutoLua 的“远程开发”开关已开启。
- 先调用 `autolua_status` 确认设备连接状态。

## 截图、找色与点击自动化

- 截图用 `autolua_screenshot`，从返回图像确认画面与坐标；需要精确定位颜色时再用 `autolua_color_pick { x, y }` 取点，并用 `autolua_color_command` 生成 `CmpColorEx`/`CmpColor`/`FindMultiColor`/`FindColor` 命令。
- 普通 Android 应用优先用无障碍/控件方式（`AccessibilityApi` 的 `FindAndClick`、`FindAndSetText`、`Click` 等）；游戏画面或无可读控件时用 `ScriptApi` 的图色/触控 API（`KeepCapture`、`CmpColorEx`、`FindColor`、`FindMultiColor`、`Tap` 等，通常需要 root/图色模式）。
- 把自动化逻辑写入当前工程的 `script.lua`，用 `autolua_lua_check` 校验；需要执行时用 `autolua_run_script`（或 `autolua_run_project`），再用 `autolua_logs` 读日志并根据结果迭代。模板图和验证截图可用 `autolua_save_screenshot` 保存到工程。
- 没有现成的“单击一次设备”工具时，点击/滑动/输入通过写入脚本并运行来实现；不要让用户自己粘贴代码运行。
- 详细流程与 API 选择见 [references/automation.md](references/automation.md)。

## Lua / LuaJava 编码规范

- 语法基线是 Lua 5.3（兼容非 ASCII 标识符）；不要混入 JavaScript/Node 风格代码，修改后必须用 `autolua_lua_check` 校验。
- Java/LuaJava 互操作通过 `import()` / `require()` 完成：
  - 通配符懒加载：`import("android.widget.*")`
  - 单个类：`import("android.widget.Button")`
  - 内部类用 `$`：`import("android.view.View$OnClickListener")`
  - `import` 的返回值可赋给 `local` 变量，避免污染全局
  - 其他模块：`require("ScriptApi")`、`require("AccessibilityApi")`、`require("plugin.<id>")`
  - 动态类/跨包调用可用 `luajava.bindClass(...)`
- 不要凭记忆猜 Java 类名、方法名或参数；具体签名先查 `autolua_api_search` 或已有文档/工程代码。
- 代码风格与所在文件保持一致：4 空格缩进、局部变量优先 `local`、可配置常量放文件顶部、保留用户已有注释和逻辑。
- 不破坏工程约定：保留 `init.lua` 中的 `app_name`、`package_name`；`main.lua` / `layout.aly` / `script.lua` 按当前工程职责使用。
- 本插件直接操作本地工程文件，没有浏览器编辑器 UI；`autolua_open_file` 只设置当前活动文件，文本/结构分析使用 `autolua_read_file`、`autolua_lua_check`、`autolua_lua_analyze` 等工具。

## 参考资料（按需加载）

| 需要的内容 | 参考文件 |
|---|---|
| Lua/LuaJava 写法、布局与事件、自动化 API 选择、常见坑 | [references/language.md](references/language.md) |
| 截图、取色、无障碍/root 自动化的完整流程与示例 | [references/automation.md](references/automation.md) |
| 原生布局、WebView、AutoLua 插件、自动化脚本的完整工程模式 | [references/demo-patterns.md](references/demo-patterns.md) |
| `com.autolua.sdk.android.Lua*` 类的公开函数签名 | [references/android-sdk.md](references/android-sdk.md) |
