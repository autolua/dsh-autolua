# Lua / LuaJava 编程规范（AutoLua）

## 语法基线

- AutoLua 文档以 **Lua 5.3** 为语言基线；语法检查使用 luaparse `luaVersion: '5.3'`，并允许非 ASCII 标识符。
- 只写 Lua 语法，不要把 JavaScript/Node/Java 的语法或标准库写法直接搬进 Lua 文件。
- 每次修改后调用 `autolua_lua_check` 检查语法；运行时错误通过 `autolua_logs` 读取并迭代修复。
- 缩进、注释语言、命名风格跟随当前文件；不确定时保留用户已有代码风格。
- 局部变量优先 `local`；可配置项（包名、账号、坐标、颜色签名、超时）放文件顶部，避免散落在逻辑中。

## 工程约定

- `init.lua`：必须有非空字符串 `app_name`、`package_name`；保留其他工程配置，不要为了改脚本删掉它们。
- `layout.aly`：界面布局表；布局中的 `id` 会注入默认根表，可直接作为 Lua 全局变量访问。
- `main.lua`：应用主入口；生命周期回调按需定义：
  `onCreate`、`onStart`、`onResume`、`onPause`、`onStop`、`onDestroy`。
- `script.lua`：脚本入口；也可以由 `main.lua` 通过 `StartScript("script.lua", param)` 启动。
- 控件事件直接赋值为 Lua 函数，例如 `btn.onClick = function(v) ... end`。
- 编辑前先用 `autolua_status` / `autolua_list_files` / `autolua_read_file` 了解当前工程与现有实现；已有工程优先在当前工程内修改。

## LuaJava / Java 互操作

AutoLua 基于 LuaJava，推荐使用 AutoLua 的 `import()` / `require()` 约定，而不是凭记忆调用底层 LuaJava：

```lua
import("android.widget.*")          -- 懒加载整个包
import("android.widget.Button")      -- 导入单个类
import("android.view.View$OnClickListener") -- 内部类用 $ 分隔

local Button = import("android.widget.Button") -- 返回值可赋给局部变量
```

- `import("包名.*")` 通配符会懒加载包；类名通常取最后一段作为全局变量名。
- 内部类使用 `$`，例如 `android.view.View$OnClickListener`。
- Lua 模块和内置服务用 `require`：
  - `require("ScriptApi")`：root 模式自动化（图色、触控、输入法）。
  - `require("AccessibilityApi")`：无障碍模式（控件查找、点击、输入）。
  - `require("plugin.<id>")`：已加载的 Java 插件 API。
- 具体 Android 类、方法签名和参数先用 `autolua_api_search` 查询；不要编造不存在的 API。
- 调用 Java 对象方法遵循 AutoLua 文档和现有工程写法；需要给类/方法传 Java 类型时参考 API 搜索结果或 demo。
- 动态桥接常用 `luajava.bindClass("android.graphics.Bitmap")`、`luajava.newInstance("java.io.ByteArrayOutputStream")`、`luajava.astable(javaArray)`（Java 数组转 Lua 表）；`import` 适用于常用类，动态/跨包类可用 `luajava`。
- 原生界面用 `layout.aly` + `activity.setContentView(loadLayout(layout))`（当前工程也可能写 `activity.setContentView(layout)`）；复杂界面可用 `activity.loadWebView("ui.html")`，HTML 中通过 `autolua.callLuaFunction(name, jsonArg)` / `autolua.log(text)` 与 Lua 通信。更多示例见 [demo-patterns.md](demo-patterns.md)，SDK `Lua*` 类方法见 [android-sdk.md](android-sdk.md)。

## 布局与事件常见写法

```lua
import "android.widget.*"
import "android.view.View"

layout = {
    LinearLayout,
    orientation = "vertical",
    { TextView, id = "tv", text = "Hello" },
    { Button, id = "btn", text = "点击" },
}

activity.setContentView(loadlayout(layout))

btn.onClick = function(v)
    tv.setText("clicked")
end

function onCreate()
    print("app", "onCreate")
end
```

> 部分工程使用 `import "layout"` 后直接 `activity.setContentView(layout)`；以当前工程已有写法为准，不要无故改写模板约定。

## 自动化 API 选择

- 普通 Android 应用优先使用无障碍/控件方式：`local AS = require("AccessibilityApi")`，常用 `AS.FindNode(text)`、`AS.FindAndClick(text)`、`AS.FindAndSetText(text, value)`、`AS.Click(x, y)`、`AS.Swipe(...)`。
- 游戏画面、自绘界面或无无障碍控件时使用 root/图色方式：`local Script = require("ScriptApi"); Script.Install2Global()`，常用 `KeepCapture`、`CmpColorEx`、`FindColor`、`FindMultiColor`、`FindPic`、`Tap`、`InputText`、`RunApp`、`SetScreenScale`。
- 坐标和颜色签名依赖设备分辨率与主题；修改分辨率/界面后需重新截图和取色校准。
- 图色/触控方式通常需要设备 root 和 AutoLua root/图色运行模式；无障碍方式需要 `AS.IsConnected()`。调用前先检查设备能力并如实报告失败。

## 本地文件模式说明

- 工具直接读写当前会话目录下的工程文件，没有浏览器页面或编辑器 UI。
- `autolua_status` 的 `mode` 为 `headless-local`，返回 `projectsRoot`（即当前会话目录）和当前本地工程路径；`autolua_save_project` 用于刷新/校验本地工程（文件修改即时落盘）。
- `autolua_open_file` 只设置当前活动文件，不会弹出 UI 编辑器；文本/结构分析仍用 `autolua_read_file` / `autolua_lua_check` / `autolua_lua_analyze` 等工具。

## 常见坑

- 不要为了“写一个脚本”新建工程：先检查当前工程，优先复用现有 `script.lua`。
- 不要把 Java 类名/方法名/参数直接猜出来；先查 API。
- 不要在布局表里忘记逗号或把 `id` 写成普通变量；`id` 会自动注入根表。
- 时间/等待逻辑用 AutoLua 的 `Delay(ms)`，不要把浏览器 `setTimeout` 写进 Lua。
- 改完 Lua 后先语法检查，再运行并读日志；没有设备时只能完成静态校验，不能声称真机运行成功。
