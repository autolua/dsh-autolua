# 截图、找色与点击自动化

## 工具分工

- `autolua_screenshot`：通过已连接的 AutoLua 设备截取当前屏幕，返回图像附件/临时路径；同时会让上一张截图上的 Agent 取色点失效。
- `autolua_color_pick`：从**最近一次** `autolua_screenshot` 的截图读取指定 `(x, y)` 像素颜色，并加入 Agent 取色点集。
- `autolua_color_command`：根据取色点集生成 `CmpColorEx`、`CmpColor`、`FindMultiColor`、`FindColor` 形式的 AutoLua 命令字符串。
- `autolua_color_clear`：清空 Agent 取色点集（不影响界面抓抓面板的手动取色）。
- `autolua_save_screenshot`：把最近一次截图保存为工程内图片文件（如模板图、验证截图）。
- `autolua_logs`：运行脚本/工程后读取设备日志，用 `wait_ms` 等待执行结束或超时。
- `autolua_run_script` / `autolua_run_project`：运行 `script.lua` 脚本入口或整个工程；需要设备已连接且当前没有运行任务。

## 推荐流程

1. 确认设备：`autolua_status`；未连接时按用户原话中的 IP、主机名或 ADB 设备名/序列号调用 `autolua_device_connect`；原话没有地址时调用不带参数的 `autolua_device_connect`，工具会尝试上次连接的设备、本机回环和单个 ADB 设备的本地转发。连接失败时根据返回的排查信息继续处理，不要要求用户修改配置。
2. 截图：调用 `autolua_screenshot`，根据返回图像观察目标位置与坐标（截图坐标从 0 开始，单位为像素）。
3. 取色：
   - 需要找色/比色时，在截图上对目标特征点调用 `autolua_color_pick { x, y }`，至少取主色以及能区分目标的辅助色点；
   - 用 `autolua_color_command { mode, sim }` 生成可嵌入脚本的命令；
   - 任务完成后可用 `autolua_color_clear` 清理点集。
4. 判断自动化方式：
   - **无障碍/控件方式（优先用于普通 Android 应用）**：`local AS = require("AccessibilityApi")`，使用 `AS.IsConnected()`、`AS.FindAndClick(text)`、`AS.FindAndSetText(text, value)`、`AS.FindNode(text)`、`AS.Click(x, y)`、`AS.Swipe(...)`。需要设备开启无障碍服务，不依赖 root，也不依赖固定分辨率。
   - **ScriptApi/图色方式（用于游戏画面、自绘界面或没有可读文字控件的场景）**：`local Script = require("ScriptApi"); Script.Install2Global()`，使用 `KeepCapture()`、`CmpColorEx(cmd, sim)`、`FindColor(...)`、`FindMultiColor(...)`、`FindPic(...)`、`Tap(x, y)`、`InputText(text)`、`RunApp(pkg)`、`SetScreenScale(w, h)`。此方式需要设备处于 root/图色运行模式；坐标和颜色签名与分辨率相关。
   - 不要凭空假设控件文字或坐标：文字/ID 从工程文件或 `autolua_api_search` 确认，坐标/颜色从最新截图确认。
5. 写入脚本：把选定的逻辑写入当前工程的 `script.lua`，需要模板图片时用 `autolua_save_screenshot { path }` 保存到工程再在 `FindPic` 中引用。
6. 校验并运行：`autolua_lua_check` 检查语法 → 用户需要执行时调用 `autolua_run_script`（或运行工程用 `autolua_run_project`）→ `autolua_logs { wait_ms }` 读取日志 → 再截图确认结果；失败则根据日志迭代修改。

## 简单示例（无障碍方式）

```lua
local AS = require "AccessibilityApi"

if not AS.IsConnected() then
    ShowToast("请先开启无障碍服务")
    return
end

AS.FindAndClick("登录")
```

## 简单示例（root/图色方式）

```lua
local Script = require "ScriptApi"
Script.Install2Global()

SetScreenScale(720, 1280) -- 按截图设计分辨率校准
KeepCapture()
if CmpColorEx("100|200|FFAA00,120|220|00FF00", 0.9) then
    Tap(100, 200)
end
pcall(ReleaseCapture)
```

## 注意

- 不要在设备未连接、截图超时或没有权限时假装操作成功；应明确说明失败原因。
- 涉及输入账号密码、点击支付/删除/发送等有副作用的操作前，确认用户目标与凭据来源；不要擅自暴露或编造凭据。
- 颜色签名会受主题、动画、分辨率和系统 UI 变化影响；运行前说明假设，必要时重新截图/重新取色。
