# AutoLua 常见工程写法（demo-luasource 总结）

来源：AutoLua 官方示例工程。

## 目录与文件约定

| 文件/目录 | 作用 |
|---|---|
| `init.lua` | 工程配置：`app_name`、`package_name`、`app_code`、`app_ver`、`theme` |
| `main.lua` | 应用入口：设置界面、绑定控件事件、声明生命周期/页面回调 |
| `layout.aly` | 默认布局表 |
| `*.aly` | 可被 `import` 的布局片段或自定义控件表（如 `drawer.aly`、`content.aly`、`item.aly`） |
| `script.lua` | 外部自动化/脚本入口，通常由 `StartScript` 启动 |
| `ui.html` | WebView 界面（`HtmlUI`、`PluginDemo`） |
| `icon/`、图片 | 工程相对路径资源，布局中可写 `src = "icon/xxx.png"` |

`main.lua` 运行在主线程，不要写耗时阻塞操作；耗时工作交给子线程/插件/外部脚本。

## 模式一：原生 Lua + 布局表/Android 控件

典型见 `Demo`、`TabBar`、`FileExplorer`、`DrawerLayout`。

```lua
import "android.os.*"
import "layout"

activity.setContentView(layout)

btn_login.onClick = function(v)
    local username = edit_username.text
    local password = edit_pass.text
    tv_result.text = "登录成功"
end

function onCreate()
    print("demo", "onCreate")
end
```

要点：

- 布局表里的 `id = "btn_login"` 会自动注入默认根表，脚本里可直接使用 `btn_login`，无需手写 `findViewById`。
- 布局可以在 `layout.aly` 中静态声明，也可以在 Lua 里直接构造：
  ```lua
  layout = {
      LinearLayout,
      orientation = "vertical",
      { Button, id = "btn", text = "点击" },
  }
  activity.setContentView(LoadLayout(layout))
  ```
- 子布局可拆分到多个 `.aly`，用 `import "drawer"`、`import "content"` 引入后用 `table.insert(layout, content)` 组合。
- 控件事件直接赋值给 Lua 函数；属性访问支持 Java getter/setter 简写，如 `text`、`onClick`、`Adapter`。
- 可导入 Android/Java 类，例如：
  ```lua
  import "android.widget.*"
  import "android.content.Intent"
  import "java.io.File"
  ```
- 使用 `luajava` 做动态桥接：
  ```lua
  local Bitmap = luajava.bindClass("android.graphics.Bitmap")
  local baos = luajava.newInstance("java.io.ByteArrayOutputStream")
  local files = luajava.astable(File(path).listFiles())
  ```
- 列表界面可用 SDK 的 `LuaAdapter`/`LuaArrayAdapter`/`LuaMultiAdapter`/`LuaExpandableListAdapter`，配合 `ListView`/`GridView`；`FileExplorer` 用 `LuaAdapter(activity, data, item)` 把 `item.aly` 作为列表项布局。
- 多页面/侧栏可用 `TabBar` 的 `PageView`、`DrawerLayout` 的 `openDrawer`/`closeDrawer` 等；具体 API 可查 [android-sdk.md](android-sdk.md) 中的 `LuaView`/适配器等类。
- 生命周期回调按需定义：`onCreate`、`onStart`、`onResume`、`onPause`、`onStop`、`onDestroy`，以及 `onKeyDown` 等页面回调。

## 模式二：WebView + HTML/CSS/JS 界面

典型见 `HtmlUI`、`PluginDemo`。

`main.lua`：

```lua
-- 可选：设置状态栏颜色
activity.getWindow().setStatusBarColor(0xff667eea)

-- 加载工程根目录下的 HTML
activity.loadWebView("ui.html")

-- 供 JS 通过 autolua.callLuaFunction 调用
function login(jsonStr)
    local data = cjson.decode(jsonStr)
    if data.username == "admin" and data.password == "123456" then
        return cjson.encode({ success = true })
    end
    return cjson.encode({ success = false, message = "账号或密码错误" })
end

function onLoginSuccess()
    print("登录成功")
end
```

`ui.html` 中：

```js
// 调用 Lua 全局函数，参数/返回值约定使用 JSON 字符串
var raw = autolua.callLuaFunction(
    'login',
    JSON.stringify({ username: user, password: pwd })
);
var result = JSON.parse(raw);

// 写运行日志
autolua.log('登录成功');
```

要点：

- 原生布局适合普通表单、列表、设置页；需要复杂 CSS/HTML/JS 交互时用 WebView 模式。
- `activity.loadWebView("ui.html")` 加载工程内相对路径 HTML；WebView 暴露 `autolua.callLuaFunction(name, argString)`、`autolua.log(text)` 等桥接。
- Lua 侧通常用 `cjson.encode/decode` 在 Lua 表与 JSON 字符串间转换；函数名需与 JS 调用的名字一致。
- `PluginDemo` 还展示了用 `Bitmap + Canvas + ByteArrayOutputStream` 截取自身 Activity 页面（无需 root/无障碍），以及通过 JS 调 Lua 查询插件状态。

## 模式三：加载 AutoLua 插件

典型见 `PluginDemo`。

```lua
local hello, helloErr
do
    local ok, ret = pcall(require, "plugin.com.example.hello")
    if ok then hello = ret else helloErr = tostring(ret) end
end

if hello then
    local text = hello.Greet("AutoLua")
    print(text)
end
```

要点：

- 插件模块名是 `plugin.<plugin.json 的 id>`，例如 `plugin.com.example.hello`、`plugin.com.example.paddleocr`。
- 用 `pcall` 包住 `require` 和插件方法调用，插件未安装/加载失败时给出可读错误，不要让整个脚本崩掉。
- 插件方法可以接受字符串、Lua 表、二进制数据等；例如 `paddle.OcrText(bytes, { coords = false })`，返回值可能是 Java 对象，必要时 `tostring` 输出到日志。
- 工程内的 `ui.html` 可加载后调用这些 Lua 函数做状态查询/结果展示。

## 模式四：自动化脚本（无障碍 / root）

### 无障碍：`AccessibilityApi`（`LuaAccessibility`）

```lua
local AS = require "AccessibilityApi"

if not AS.IsConnected() then
    ShowToast("请先开启无障碍服务")
    return
end

AS.FindAndSetText("请输入账号", "admin")
AS.FindAndSetText("请输入密码", "123456")
AS.FindAndClick("登录")
```

- `LuaAccessibility/main.lua` 是控制界面，点击开始后 `StartScript("script.lua", param)` 启动 `script.lua`；停止用 `StopScript`。
- `script.lua` 中判断 `AS.IsConnected()`；常用 `AS.FindNode(text)`、`AS.FindAndSetText(text, value)`、`AS.FindAndClick(text)`、`AS.PerformHome()`、`AS.Click(x, y)`、`AS.Swipe(...)`、`AS.PerformBack()` 等。
- 适合有可读文本/节点控件的普通 Android 应用；需要无障碍服务已连接。

### root/图色：`ScriptApi`（`AutoScript`）

```lua
local Script = require "ScriptApi"
Script.Install2Global()

RunApp("com.demo.demo")
SetScreenScale(720, 1280)
KeepCapture()

if CmpColorEx("145|800|D6D7D7,535|802|D6D7D7", 0.9) then
    Tap(481, 538)
    InputText("admin")
    Tap(460, 812)
end
pcall(ReleaseCapture)
```

- `ScriptApi` 封装触控、图色、输入法、启动应用等能力，典型函数：`Tap`、`Swipe`、`InputText`、`KeyPress`、`RunApp`、`KeepCapture`、`ReleaseCapture`、`CmpColorEx`、`FindColor`、`FindMultiColor`、`FindPic`、`SetScreenScale`。
- 图色/触控通常需要设备 root 和 AutoLua root 运行模式；坐标/颜色签名与分辨率相关，换设备后要重新截图/取色。
- `main.lua`/控制器可保存用户输入并通过 `StartScript("script.lua", param)` 传参数；`script.lua` 用 `local param = ...` 接收。
- `TracePrint`、`ShowToast`、`Delay` 适合调试和等待；循环里设置停止标志/超时，避免无限循环。
- 运行前可用 `autolua_lua_check` 校验语法；实际效果需在连接设备后用日志和截图验证。

## 快速选择

- 简单表单/列表/原生 Android 控件 → **原生 Lua + `layout.aly`**。
- 复杂 HTML/CSS/JS 页面、需要 JS-Lua 双向调用 → **`activity.loadWebView("ui.html")`**。
- 需要扩展 Java 能力 → **AutoLua 插件 `require("plugin.<id>")`**，或通过 `luajava` 使用 SDK/Android 类。
- 操作其他应用 UI → 优先 **无障碍 `AccessibilityApi`**；游戏画面或控件不可读时用 **root `ScriptApi` 图色**。
- SDK 中 `LuaAdapter`、`LuaWebView`、`LuaBitmap`、`LuaUtil`、`LuaThread` 等类公开方法见 [android-sdk.md](android-sdk.md)。
