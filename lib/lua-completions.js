// ═══════════════════════════════════════════
// Lua 补全/代码片段数据 (独立数据模块, 供 editor-lua-config.js 使用)
// ═══════════════════════════════════════════

export const luaCompletions = [
    // ── ScriptApi 触控 ─────────────────────────────────────
    {
        label: 'Tap',
        detail: 'Tap(x, y)',
        doc: '点击指定坐标。',
        docEn: 'Tap at the specified coordinates.'
    },
    {
        label: 'Swipe',
        detail: 'Swipe(x1,y1,x2,y2,time)',
        doc: '从 (x1,y1) 滑动到 (x2,y2), time 默认 -1(自动速度)。',
        docEn: 'Swipe from (x1,y1) to (x2,y2), time defaults to -1 (auto speed).'
    },
    {
        label: 'Touch',
        detail: 'Touch(x, y, time)',
        doc: '按住坐标持续 time 毫秒, time 默认 -1(一直按住)。',
        docEn: 'Press and hold at a coordinate for time ms, defaults to -1 (hold forever).'
    },
    {
        label: 'TouchDown',
        detail: 'TouchDown(x, y, id)',
        doc: '多点触控按下, id 触点编号(默认0)。',
        docEn: 'Multi-touch down, id is the touch point number (default 0).'
    },
    {
        label: 'TouchUp',
        detail: 'TouchUp(id)',
        doc: '多点触控抬起, id 触点编号(默认0)。',
        docEn: 'Multi-touch up, id is the touch point number (default 0).'
    },
    {
        label: 'TouchMove',
        detail: 'TouchMove(x, y, id, time)',
        doc: '多点触控移动, id 触点编号, time 移动耗时毫秒。',
        docEn: 'Multi-touch move, id is the touch point, time is the move duration in ms.'
    },

    // ── ScriptApi 按键/输入 ────────────────────────────────
    {
        label: 'KeyDown',
        detail: 'KeyDown(key)',
        doc: '发送按键按下事件',
        docEn: 'Send a key-down event.'
    },
    {
        label: 'KeyUp',
        detail: 'KeyUp(key)',
        doc: '发送按键弹起事件',
        docEn: 'Send a key-up event.'
    },
    {
        label: 'KeyPress',
        detail: 'KeyPress(key)',
        doc: '发送完整一次按键',
        docEn: 'Send a complete key press (down + up).'
    },
    {
        label: 'InputText',
        detail: 'InputText(text)',
        doc: '通过输入法输入文本',
        docEn: 'Input text via the AutoLua IME.'
    },
    {
        label: 'RestoreIME',
        detail: 'RestoreIME()',
        doc: '恢复默认输入法',
        docEn: 'Restore the system default IME.'
    },
    {
        label: 'KillApp',
        detail: 'KillApp(packageName)',
        doc: '强制停止指定应用',
        docEn: 'Force-stop the specified app.'
    },
    {
        label: 'Delay',
        detail: 'Delay(ms)',
        doc: '延时等待(毫秒), 使用Java Thread.sleep',
        docEn: 'Wait for ms milliseconds (uses Java Thread.sleep).'
    },

    // ── ScriptApi 屏幕缩放 ─────────────────────────────────
    {
        label: 'SetScreenScale',
        detail: 'SetScreenScale(w, h, scale)',
        doc: '设置屏幕缩放, scale默认1',
        docEn: 'Set the screen scaling, scale defaults to 1.'
    },
    {
        label: 'ResetScreenScale',
        detail: 'ResetScreenScale()',
        doc: '重置屏幕缩放为默认',
        docEn: 'Reset screen scaling to default.'
    },

    // ── ScriptApi 截图 ─────────────────────────────────────
    {
        label: 'KeepCapture',
        detail: 'KeepCapture()',
        doc: '保持截屏状态, 后续复用避免重复截图',
        docEn: 'Keep the screenshot state to reuse the cache and avoid repeated captures.'
    },
    {
        label: 'ReleaseCapture',
        detail: 'ReleaseCapture()',
        doc: '释放截屏保持状态',
        docEn: 'Release the screenshot-keeping state.'
    },
    {
        label: 'SnapShot',
        detail: 'SnapShot(filename)',
        doc: '截图并保存到文件',
        docEn: 'Take a screenshot and save it to a file.'
    },
    {
        label: 'Capture',
        detail: 'Capture(x1,y1,x2,y2,file,deg)',
        doc: `截取矩形区域保存。
**参数：** x1,y1,x2,y2 区域坐标（传 0 表示屏幕边界）；file 保存路径；deg 顺时针旋转次数 0-3。
**返回值：** 无`,
        docEn: `Capture a rectangular region and save it to a file.
**Params:** x1,y1,x2,y2 region coords (0 = screen boundary); file output path; deg clockwise rotation count 0-3.
**Returns:** none`
    },
    {
        label: 'GetScreenBytes',
        detail: 'GetScreenBytes(left,top,right,bottom,deg)',
        insertText: 'GetScreenBytes(${1:0}, ${2:0}, ${3:0}, ${4:0}, ${5:0})',
        doc: `截取屏幕指定区域，返回 PNG 字节数组。
**参数：** left,top,right,bottom 区域坐标（默认 0=屏幕边缘）；deg 旋转序号 0-3（默认 0）。
**返回值：** byte[] PNG 字节数组`,
        docEn: `Capture a screen region and return its PNG bytes.
**Params:** left,top,right,bottom region coords (default 0 = screen edge); deg rotation 0-3 (default 0).
**Returns:** byte[] PNG bytes`
    },
    {
        label: 'GetScreenBitmap',
        detail: 'GetScreenBitmap(left,top,right,bottom,deg)',
        insertText: 'GetScreenBitmap(${1:0}, ${2:0}, ${3:0}, ${4:0}, ${5:0})',
        doc: `截取屏幕指定区域，返回 Bitmap 对象。参数同 GetScreenBytes。
**参数：** left,top,right,bottom 区域坐标（默认 0=屏幕边缘）；deg 旋转序号 0-3（默认 0）。
**返回值：** android.graphics.Bitmap 对象`,
        docEn: `Capture a screen region and return a Bitmap object. Params same as GetScreenBytes.
**Params:** left,top,right,bottom region coords (default 0 = screen edge); deg rotation 0-3 (default 0).
**Returns:** android.graphics.Bitmap`
    },

    // ── ScriptApi 工具 ─────────────────────────────────────
    {
        label: 'ClearLog',
        detail: 'ClearLog()',
        doc: '清除系统日志(logcat -c)',
        docEn: 'Clear the system log (logcat -c).'
    },
    {
        label: 'Install2Global',
        detail: 'Install2Global()',
        doc: '安装接口到全局, require后可全局调用',
        docEn: 'Install APIs to the global scope; callable globally after require.'
    },

    // ── ScriptApi 图色 ─────────────────────────────────────
    {
        label: 'CmpColor',
        detail: 'CmpColor(x, y, color, sim)',
        doc: `单点比色，判断指定坐标颜色是否匹配。
**参数：** x,y 坐标；color 目标颜色（如 "FF0000"）；sim 相似度 0-1（1 完全匹配）。
**返回值：** boolean，匹配 true / 不匹配 false`,
        docEn: `Single-point color compare — check whether the color at a coordinate matches.
**Params:** x,y coords; color target color (e.g. "FF0000"); sim similarity 0-1 (1 = exact match).
**Returns:** boolean — true if matched, false otherwise`
    },
    {
        label: 'CmpColorEx',
        detail: 'CmpColorEx(cmd, sim)',
        doc: `多点比色，一次检查多个坐标的颜色。
**参数：** cmd 格式 "x|y|color,..."，如 "100|200|FF0000,300|400|00FF00"；sim 相似度 0-1。
**返回值：** boolean，全部匹配 true，任一点不匹配 false`,
        docEn: `Multi-point color compare — check several coords at once.
**Params:** cmd format "x|y|color,..." e.g. "100|200|FF0000,300|400|00FF00"; sim similarity 0-1.
**Returns:** boolean — true if all match, false if any point fails`
    },
    {
        label: 'FindColor',
        detail: 'FindColor(x1,y1,x2,y2,c,dir,sim)',
        insertText: 'FindColor(0, 0, 0, 0, ${1:"color"}, ${2:0}, ${3:0.9})',
        doc: `区域内找色。
**参数：** x1,y1,x2,y2 搜索区域（传 0 表示边界）；c 颜色；dir 查找方向（0=从左到右从上到下）；sim 相似度 0-1。
**返回值：** ret ≥0 找到 / <0 未找到；x,y 匹配点坐标。
**示例：**
    local ret, x, y = FindColor(0,0,0,0,"FF0000",0,0.9)
    if ret >= 0 then Tap(x, y) end`,
        docEn: `Find a color within a region.
**Params:** x1,y1,x2,y2 search region (0 = boundary); c color; dir search direction (0 = left-to-right, top-to-bottom); sim similarity 0-1.
**Returns:** ret ≥0 found / <0 not found; x,y matched point coords.
**Example:**
    local ret, x, y = FindColor(0,0,0,0,"FF0000",0,0.9)
    if ret >= 0 then Tap(x, y) end`
    },
    {
        label: 'FindMultiColor',
        detail: 'FindMultiColor(x1,y1,x2,y2,c,off,dir,sim)',
        insertText: 'FindMultiColor(0, 0, 0, 0, ${1:"color"}, ${2:"000000"}, ${3:0}, ${4:0.9})',
        doc: `多点找色，先定位主颜色再逐一校验偏移点。
**参数：** x1,y1,x2,y2 搜索区域（0=边界）；c 主颜色；off 偏移串 "offX|offY|color"；dir 查找方向（0/1/2）；sim 相似度 0-1。
**返回值：** x,y 找到的坐标；x≥0 找到，x<0 未找到`,
        docEn: `Multi-point color find — locate the main color first, then verify offset points.
**Params:** x1,y1,x2,y2 search region (0 = boundary); c main color; off offset string "offX|offY|color"; dir direction (0/1/2); sim similarity 0-1.
**Returns:** x,y found coords; x≥0 found, x<0 not found`
    },
    {
        label: 'FindPic',
        detail: 'FindPic(x1,y1,x2,y2,pic,off,dir,sim)',
        insertText: 'FindPic(0, 0, 0, 0, ${1:"picName"}, ${2:"000000"}, ${3:0}, ${4:0.9})',
        doc: `区域内找图，支持透明图和偏色。⚠️ sim 低于 0.9 时找图极限情况耗时可能大增。
**参数：** x1,y1,x2,y2 搜索区域（0=边界）；pic 图片文件名（相对脚本目录，多个用 | 分隔）；off 偏色 16 进制串（如 "000000" 无偏色）；dir 查找方向 0-8；sim 相似度 0.9~1.0。
**返回值：** ret 图片序号（0 开始）/ -1 未找到；x,y 匹配点左上角坐标。`,
        docEn: `Find an image within a region, supports transparency and color deviation. ⚠️ sim below 0.9 may greatly slow searching.
**Params:** x1,y1,x2,y2 search region (0 = boundary); pic image filename (relative to script dir, multiple separated by |); off color deviation hex string (e.g. "000000" = none); dir direction 0-8; sim similarity 0.9~1.0.
**Returns:** ret image index (0-based) / -1 not found; x,y top-left coords of the match.`
    },
    {
        label: 'GetColor',
        detail: 'GetColor(x, y, type)',
        doc: `获取指定坐标像素颜色。
**参数：** x 横坐标；y 纵坐标；type 0=十六进制（默认）/ 1=十进制。
**返回值：** 颜色字符串，如 "FF0000"。`,
        docEn: `Get the pixel color at a coordinate.
**Params:** x x-coord; y y-coord; type 0 = hex (default) / 1 = decimal.
**Returns:** color string e.g. "FF0000".`
    },
    {
        label: 'GetColorNum',
        detail: 'GetColorNum(x1,y1,x2,y2,c,sim)',
        doc: `统计区域内匹配指定颜色的像素数量。
**参数：** x1,y1,x2,y2 区域（传 0 表示边界）；c 颜色；sim 相似度 0-1。
**返回值：** number 匹配像素数量。`,
        docEn: `Count pixels matching a color within a region.
**Params:** x1,y1,x2,y2 region (0 = boundary); c color; sim similarity 0-1.
**Returns:** number of matched pixels.`
    },

    // ── CommonApi 应用/设备 ────────────────────────────────
    {
        label: 'RunApp',
        detail: 'RunApp(pkg, activityName)',
        doc: '启动指定应用',
        docEn: 'Launch the specified app.'
    },
    {
        label: 'FindApp',
        detail: 'FindApp(packageName)',
        doc: '查找应用是否存在',
        docEn: 'Check whether an app exists.'
    },
    {
        label: 'EnumApp',
        detail: 'EnumApp(packageName)',
        doc: '枚举匹配的包名, 支持模糊匹配, 空串枚举全部应用',
        docEn: 'Enumerate matching package names, supports fuzzy match; empty string lists all apps.'
    },
    {
        label: 'MoveWindow',
        detail: 'MoveWindow(x, y)',
        doc: '移动浮窗到坐标',
        docEn: 'Move the floating window to a coordinate.'
    },
    {
        label: 'IsLandScape',
        detail: 'IsLandScape()',
        doc: '判断当前是否为横屏',
        docEn: 'Check whether the screen is currently landscape.'
    },
    {
        label: 'ShowToast',
        detail: 'ShowToast(msg)',
        doc: '弹出Toast提示',
        docEn: 'Show a Toast message.'
    },

    // ── CommonApi 工具 ─────────────────────────────────────
    {
        label: 'Split',
        detail: 'Split(text, delimiter)',
        doc: '按分隔符拆分字符串, 返回table',
        docEn: 'Split a string by a delimiter, returns a table.'
    },
    {
        label: 'Trim',
        detail: 'Trim(s)',
        doc: '去除字符串首尾空白',
        docEn: 'Trim leading/trailing whitespace from a string.'
    },
    {
        label: 'Round',
        detail: 'Round(n)',
        doc: '四舍五入取整',
        docEn: 'Round a number to the nearest integer.'
    },
    {
        label: 'FileExist',
        detail: 'FileExist(path)',
        doc: '判断文件是否存在',
        docEn: 'Check whether a file exists.'
    },
    {
        label: 'FileRead',
        detail: 'FileRead(path)',
        doc: '读取文件全部内容',
        docEn: 'Read the full contents of a file.'
    },
    {
        label: 'FileWrite',
        detail: 'FileWrite(path, str)',
        doc: '写入文件',
        docEn: 'Write a string to a file.'
    },
    {
        label: 'DeepCopy',
        detail: 'DeepCopy(t, n)',
        doc: '深拷贝表, n=深度(默认3)',
        docEn: 'Deep-copy a table, n is the max depth (default 3).'
    },
    {
        label: 'TracePrint',
        detail: 'TracePrint(...)',
        doc: '连接参数并输出到Log',
        docEn: 'Concatenate arguments and output to the Log.'
    },

    // ── Activity 对象: 常用方法 ────────────────────────────
    {
        label: 'activity.setTitle',
        detail: 'activity.setTitle(title)',
        doc: '设置标题栏文字',
        docEn: 'Set the title bar text.'
    },
    {
        label: 'activity.setContentView',
        detail: 'activity.setContentView(layout)',
        doc: '设置布局内容',
        docEn: 'Set the layout content.'
    },
    {
        label: 'activity.setTheme',
        detail: 'activity.setTheme(id)',
        doc: '设置主题, 如 R.style.Theme_DayNight',
        docEn: 'Set the theme, e.g. R.style.Theme_DayNight.'
    },
    {
        label: 'activity.getLuaDir',
        detail: 'activity.getLuaDir()',
        doc: '获取工程根目录',
        docEn: 'Get the project root directory.'
    },
    {
        label: 'activity.getLuaExtDir',
        detail: 'activity.getLuaExtDir()',
        doc: '获取扩展资源目录',
        docEn: 'Get the extension resource directory.'
    },
    {
        label: 'activity.loadWebView',
        detail: 'activity.loadWebView(assetPath)',
        doc: '加载本地网页(工程内相对路径), 设为内容视图',
        docEn: 'Load a local page relative to the project directory as the content view.'
    },
    {
        label: 'activity.getWidth',
        detail: 'activity.getWidth()',
        doc: '获取屏幕宽度(px)',
        docEn: 'Get the screen width in pixels.'
    },
    {
        label: 'activity.getDecorView',
        detail: 'activity.getDecorView()',
        doc: '获取根视图',
        docEn: 'Get the root decor view.'
    },
    {
        label: 'activity.getWindow',
        detail: 'activity.getWindow()',
        doc: '获取 Window 对象, 可设置状态栏颜色等',
        docEn: 'Get the Window object, e.g. to set the status bar color.'
    },
    {
        label: 'activity.startActivity',
        detail: 'activity.startActivity(intent)',
        doc: '启动 Activity, 参数为 Intent',
        docEn: 'Start an activity with an Intent.'
    },

    // ── import: UI / 任务 ──────────────────────────────────
    {
        label: 'LoadLayout',
        detail: 'LoadLayout(t, root?, group?, p?)',
        doc: '解析布局表, 载入界面',
        docEn: 'Parse a layout table and load the UI.'
    },
    {
        label: 'Thread',
        detail: 'Thread(code, arg?)',
        doc: '新线程执行脚本',
        docEn: 'Run a script in a new thread.'
    },
    {
        label: 'Task',
        detail: 'Task(code, arg?)',
        doc: '异步任务执行脚本',
        docEn: 'Run a script as an async task.'
    },
    {
        label: 'Timer',
        detail: 'Timer(func, delay, period, arg?)',
        doc: '定时器, period=-1 单次',
        docEn: 'Timer; period=-1 runs once.'
    },
    {
        label: 'DumpObj',
        detail: 'DumpObj(obj)',
        doc: '序列化对象为可读字符串, 支持嵌套表和循环引用',
        docEn: 'Serialize an object to a readable string, supports nested tables and circular references.'
    },
    {
        label: 'Log',
        detail: 'Log(...)',
        doc: '输出日志到系统 logcat',
        docEn: 'Output a log to the system logcat.'
    },

    // ── luajava: LuaJava 桥接 ──────────────────────────────
    {
        label: 'luajava.bindClass',
        detail: 'luajava.bindClass(className)',
        doc: '绑定 Java 类, 返回 Class 对象',
        docEn: 'Bind a Java class by name; returns the Class object.'
    },
    {
        label: 'luajava.new',
        detail: 'luajava.new(clazz, ...)',
        doc: '实例化 Java 对象, 第一参为 Class, 其余为构造参数',
        docEn: 'Create a Java object; first arg is the Class, the rest are constructor args.'
    },
    {
        label: 'luajava.newInstance',
        detail: 'luajava.newInstance(className, ...)',
        doc: '通过类名直接实例化 Java 对象',
        docEn: 'Create a Java object by class name directly.'
    },
    {
        label: 'luajava.loadLib',
        detail: 'luajava.loadLib(className, methodName)',
        doc: '加载 so 库中的方法',
        docEn: 'Load a method from a .so library.'
    },
    {
        label: 'luajava.createProxy',
        detail: 'luajava.createProxy(interfaceName, implTable)',
        doc: '用 Lua 表实现 Java 接口, 创建代理对象',
        docEn: 'Create a Java interface proxy backed by a Lua table.'
    },
    {
        label: 'luajava.newArray',
        detail: 'luajava.newArray(clazz)',
        doc: '创建 Java 数组',
        docEn: 'Create a Java array.'
    },
    {
        label: 'luajava.createArray',
        detail: 'luajava.createArray(className, table)',
        doc: '从 Lua 表创建 Java 数组',
        docEn: 'Create a Java array from a Lua table.'
    },
    {
        label: 'luajava.astable',
        detail: 'luajava.astable(obj)',
        doc: '把 Java 对象(如 List/Map)转为 Lua 表',
        docEn: 'Convert a Java object (e.g. List/Map) to a Lua table.'
    },
    {
        label: 'luajava.tostring',
        detail: 'luajava.tostring(obj)',
        doc: '把 Java 对象转字符串, 非 Java 对象等同原生 tostring',
        docEn: 'Stringify a Java object; non-Java values fall back to tostring.'
    },
    {
        label: 'luajava.coding',
        detail: 'luajava.coding(str, from?, to?)',
        doc: '字符串编码转换, 默认 GBK→UTF8',
        docEn: 'Convert string encoding; defaults to GBK→UTF8.'
    },
    {
        label: 'luajava.clear',
        detail: 'luajava.clear(obj)',
        doc: '释放 Java 对象的全局引用',
        docEn: 'Release the global reference of a Java object.'
    },
    {
        label: 'luajava.instanceof',
        detail: 'luajava.instanceof(obj, clazz)',
        doc: '判断对象是否指定类的实例',
        docEn: 'Check whether an object is an instance of the given class.'
    },
    {
        label: 'luajava.getContext',
        detail: 'luajava.getContext()',
        doc: '获取当前 Android 上下文 (Context)',
        docEn: 'Get the current Android Context.'
    },

    // ── cjson: JSON 编解码 ─────────────────────────────────
    {
        label: 'cjson.encode',
        detail: 'cjson.encode(v)',
        doc: '把 Lua 值编码为 JSON 字符串',
        docEn: 'Encode a Lua value to a JSON string.'
    },
    {
        label: 'cjson.decode',
        detail: 'cjson.decode(json)',
        doc: '把 JSON 字符串解码为 Lua 值',
        docEn: 'Decode a JSON string to a Lua value.'
    },

    // Lua 内置: 基础
    { label: 'print', detail: 'print(...)', doc: '输出到控制台', docEn: 'Print to the console.' },
    {
        label: 'type',
        detail: 'type(v)',
        doc: '返回变量类型名字符串',
        docEn: 'Return the type name string of a value.'
    },
    {
        label: 'tonumber',
        detail: 'tonumber(e, base?)',
        doc: '转换为数字, 可选进制',
        docEn: 'Convert to a number, optional base.'
    },
    { label: 'tostring', detail: 'tostring(v)', doc: '转换为字符串', docEn: 'Convert to a string.' },
    {
        label: 'assert',
        detail: 'assert(v, msg?)',
        doc: '断言, 失败抛异常',
        docEn: 'Assert; throws an error on failure.'
    },
    { label: 'error', detail: 'error(msg, level?)', doc: '抛出错误', docEn: 'Raise an error.' },
    {
        label: 'pcall',
        detail: 'pcall(f, ...)',
        doc: '保护模式调用, 返回true/false+结果',
        docEn: 'Protected call, returns true/false + result.'
    },
    {
        label: 'xpcall',
        detail: 'xpcall(f, errHandler)',
        doc: '带错误处理的保护调用',
        docEn: 'Protected call with an error handler.'
    },
    {
        label: 'select',
        detail: 'select(index, ...)',
        doc: '选择参数, index=#返回参数个数',
        docEn: 'Select arguments; index=# returns the argument count.'
    },
    {
        label: 'next',
        detail: 'next(table, key?)',
        doc: '遍历表中下一对key-value',
        docEn: 'Iterate to the next key-value pair.'
    },
    { label: 'ipairs', detail: 'ipairs(t)', doc: '数组迭代器 (1..n)', docEn: 'Array iterator (1..n).' },
    {
        label: 'pairs',
        detail: 'pairs(t)',
        doc: '表迭代器 (所有key-value)',
        docEn: 'Table iterator (all key-value pairs).'
    },
    {
        label: 'rawget',
        detail: 'rawget(t, k)',
        doc: '不触发元方法取表值',
        docEn: 'Read a table value without invoking metatables.'
    },
    {
        label: 'rawset',
        detail: 'rawset(t, k, v)',
        doc: '不触发元方法设表值',
        docEn: 'Set a table value without invoking metatables.'
    },
    {
        label: 'rawequal',
        detail: 'rawequal(a, b)',
        doc: '不触发元方法比较相等',
        docEn: 'Compare equality without invoking metatables.'
    },
    {
        label: 'rawlen',
        detail: 'rawlen(v)',
        doc: '不触发元方法取长度',
        docEn: 'Get length without invoking metatables.'
    },
    { label: 'setmetatable', detail: 'setmetatable(t, mt)', doc: '设置元表', docEn: 'Set a metatable.' },
    { label: 'getmetatable', detail: 'getmetatable(t)', doc: '获取元表', docEn: 'Get a metatable.' },
    { label: 'load', detail: 'load(chunk, name?, mode?)', doc: '加载代码块', docEn: 'Load a code chunk.' },
    {
        label: 'loadfile',
        detail: 'loadfile(filename)',
        doc: '从文件加载代码块',
        docEn: 'Load a code chunk from a file.'
    },
    { label: 'dofile', detail: 'dofile(filename)', doc: '执行Lua文件', docEn: 'Execute a Lua file.' },
    { label: 'require', detail: 'require(modname)', doc: '加载模块', docEn: 'Load a module.' },

    // Lua 内置: 表
    {
        label: 'table.insert',
        detail: 'table.insert(t, pos, v)',
        doc: '表中插入元素',
        docEn: 'Insert an element into a table.'
    },
    {
        label: 'table.remove',
        detail: 'table.remove(t, pos?)',
        doc: '表中移除元素',
        docEn: 'Remove an element from a table.'
    },
    { label: 'table.sort', detail: 'table.sort(t, comp?)', doc: '表排序', docEn: 'Sort a table.' },
    {
        label: 'table.concat',
        detail: 'table.concat(t, sep?, i?, j?)',
        doc: '表元素拼接为字符串',
        docEn: 'Concatenate table elements into a string.'
    },
    {
        label: 'table.pack',
        detail: 'table.pack(...)',
        doc: '打包参数为表(含n字段)',
        docEn: 'Pack arguments into a table (with an n field).'
    },
    {
        label: 'table.unpack',
        detail: 'table.unpack(t, i?, j?)',
        doc: '解包表为多个返回值',
        docEn: 'Unpack a table into multiple return values.'
    },
    {
        label: 'table.move',
        detail: 'table.move(a, f, e, t, b?)',
        doc: '移动表中元素',
        docEn: 'Move elements within a table.'
    },

    // Lua 内置: 字符串
    { label: 'string.len', detail: 'string.len(s)', doc: '字符串长度', docEn: 'String length.' },
    { label: 'string.sub', detail: 'string.sub(s, i, j?)', doc: '截取子串', docEn: 'Extract a substring.' },
    {
        label: 'string.find',
        detail: 'string.find(s, pattern, init?)',
        doc: '查找模式匹配',
        docEn: 'Find a pattern match.'
    },
    {
        label: 'string.gsub',
        detail: 'string.gsub(s, pattern, repl, n?)',
        doc: '全局替换',
        docEn: 'Globally replace matches.'
    },
    {
        label: 'string.match',
        detail: 'string.match(s, pattern, init?)',
        doc: '提取模式匹配',
        docEn: 'Extract a pattern match.'
    },
    {
        label: 'string.gmatch',
        detail: 'string.gmatch(s, pattern)',
        doc: '迭代所有匹配',
        docEn: 'Iterate over all matches.'
    },
    { label: 'string.format', detail: 'string.format(fmt, ...)', doc: '格式化字符串', docEn: 'Format a string.' },
    { label: 'string.rep', detail: 'string.rep(s, n)', doc: '重复字符串n次', docEn: 'Repeat a string n times.' },
    { label: 'string.upper', detail: 'string.upper(s)', doc: '转为大写', docEn: 'Convert to uppercase.' },
    { label: 'string.lower', detail: 'string.lower(s)', doc: '转为小写', docEn: 'Convert to lowercase.' },
    { label: 'string.reverse', detail: 'string.reverse(s)', doc: '反转字符串', docEn: 'Reverse a string.' },
    {
        label: 'string.byte',
        detail: 'string.byte(s, i?, j?)',
        doc: '取字符字节码',
        docEn: 'Get character byte codes.'
    },
    {
        label: 'string.char',
        detail: 'string.char(...)',
        doc: '字节码转字符串',
        docEn: 'Convert byte codes to a string.'
    },

    // Lua 内置: 数学
    { label: 'math.abs', detail: 'math.abs(x)', doc: '绝对值', docEn: 'Absolute value.' },
    { label: 'math.floor', detail: 'math.floor(x)', doc: '向下取整', docEn: 'Round down.' },
    { label: 'math.ceil', detail: 'math.ceil(x)', doc: '向上取整', docEn: 'Round up.' },
    { label: 'math.max', detail: 'math.max(x, ...)', doc: '取最大值', docEn: 'Maximum value.' },
    { label: 'math.min', detail: 'math.min(x, ...)', doc: '取最小值', docEn: 'Minimum value.' },
    { label: 'math.random', detail: 'math.random(m?, n?)', doc: '生成随机数', docEn: 'Generate a random number.' },
    { label: 'math.randomseed', detail: 'math.randomseed(x)', doc: '设随机数种子', docEn: 'Set the random seed.' },
    { label: 'math.sqrt', detail: 'math.sqrt(x)', doc: '平方根', docEn: 'Square root.' },
    { label: 'math.pi', detail: 'math.pi', doc: '圆周率π (3.14159...)', docEn: 'Pi (3.14159...).' },
    { label: 'math.sin', detail: 'math.sin(x)', doc: '正弦', docEn: 'Sine.' },
    { label: 'math.cos', detail: 'math.cos(x)', doc: '余弦', docEn: 'Cosine.' },
    { label: 'math.tan', detail: 'math.tan(x)', doc: '正切', docEn: 'Tangent.' },
    { label: 'math.atan', detail: 'math.atan(y, x?)', doc: '反正切', docEn: 'Arctangent.' },
    { label: 'math.deg', detail: 'math.deg(x)', doc: '弧度转角度', docEn: 'Convert radians to degrees.' },
    { label: 'math.rad', detail: 'math.rad(x)', doc: '角度转弧度', docEn: 'Convert degrees to radians.' },
    {
        label: 'math.type',
        detail: 'math.type(x)',
        doc: '判断数值类型(integer/float)',
        docEn: 'Check the number type (integer/float).'
    },
    { label: 'math.tointeger', detail: 'math.tointeger(x)', doc: '转为整数', docEn: 'Convert to an integer.' },
    {
        label: 'math.ult',
        detail: 'math.ult(m, n)',
        doc: '无符号整数小于比较',
        docEn: 'Unsigned less-than comparison.'
    },

    // Lua 内置: IO
    { label: 'io.open', detail: 'io.open(filename, mode?)', doc: '打开文件', docEn: 'Open a file.' },
    { label: 'io.read', detail: 'io.read(...)', doc: '读文件', docEn: 'Read a file.' },
    { label: 'io.write', detail: 'io.write(...)', doc: '写文件', docEn: 'Write a file.' },
    { label: 'io.close', detail: 'io.close(file?)', doc: '关闭文件', docEn: 'Close a file.' },
    {
        label: 'io.lines',
        detail: 'io.lines(filename?)',
        doc: '按行迭代文件',
        docEn: 'Iterate a file line by line.'
    },
    {
        label: 'io.type',
        detail: 'io.type(obj)',
        doc: '判断是否文件句柄',
        docEn: 'Check whether an object is a file handle.'
    },
    { label: 'io.output', detail: 'io.output(file?)', doc: '设置/获取输出文件', docEn: 'Set/get the output file.' },
    { label: 'io.input', detail: 'io.input(file?)', doc: '设置/获取输入文件', docEn: 'Set/get the input file.' },

    // Lua 内置: OS
    { label: 'os.time', detail: 'os.time(table?)', doc: '返回当前时间戳', docEn: 'Return the current timestamp.' },
    { label: 'os.date', detail: 'os.date(format?, time?)', doc: '格式化时间', docEn: 'Format the time.' },
    { label: 'os.clock', detail: 'os.clock()', doc: 'CPU时钟(秒)', docEn: 'CPU clock time (seconds).' },
    { label: 'os.execute', detail: 'os.execute(cmd)', doc: '执行系统命令', docEn: 'Execute a system command.' },
    { label: 'os.exit', detail: 'os.exit(code?)', doc: '退出程序', docEn: 'Exit the program.' },
    { label: 'os.remove', detail: 'os.remove(filename)', doc: '删除文件', docEn: 'Delete a file.' },
    { label: 'os.rename', detail: 'os.rename(old, new)', doc: '重命名文件', docEn: 'Rename a file.' },
    { label: 'os.tmpname', detail: 'os.tmpname()', doc: '生成临时文件名', docEn: 'Generate a temporary filename.' },
    {
        label: 'os.getenv',
        detail: 'os.getenv(varname)',
        doc: '获取环境变量',
        docEn: 'Get an environment variable.'
    },

    // Lua 内置: 协程
    { label: 'coroutine.create', detail: 'coroutine.create(f)', doc: '创建协程', docEn: 'Create a coroutine.' },
    {
        label: 'coroutine.resume',
        detail: 'coroutine.resume(co, ...)',
        doc: '启动/恢复协程',
        docEn: 'Start/resume a coroutine.'
    },
    {
        label: 'coroutine.yield',
        detail: 'coroutine.yield(...)',
        doc: '协程挂起,返回参数',
        docEn: 'Yield a coroutine, returns the arguments.'
    },
    { label: 'coroutine.status', detail: 'coroutine.status(co)', doc: '协程状态', docEn: 'Coroutine status.' },
    {
        label: 'coroutine.wrap',
        detail: 'coroutine.wrap(f)',
        doc: '创建协程(函数形式)',
        docEn: 'Create a coroutine (function form).'
    },
    {
        label: 'coroutine.running',
        detail: 'coroutine.running()',
        doc: '返回当前协程',
        docEn: 'Return the current coroutine.'
    }
];

export const luaSnippets = [
    {
        label: 'fun',
        insertText: 'function ${1:name}(${2:args})\n\t${0}\nend',
        detail: 'function',
        documentation: '函数定义'
    },
    {
        label: 'forp',
        insertText: 'for ${1:k}, ${2:v} in pairs(${3:t}) do\n\t${0}\nend',
        detail: 'for pairs',
        documentation: 'pairs 遍历'
    },
    {
        label: 'fori',
        insertText: 'for ${1:i} = ${2:1}, ${3:n} do\n\t${0}\nend',
        detail: 'for i = 1, n',
        documentation: '数值 for 循环'
    },
    {
        label: 'if',
        insertText: 'if ${1:cond} then\n\t${0}\nend',
        detail: 'if then',
        documentation: '条件判断'
    },
    {
        label: 'ife',
        insertText: 'if ${1:cond} then\n\t${2}\nelse\n\t${0}\nend',
        detail: 'if else',
        documentation: '条件分支'
    },
    {
        label: 'localf',
        insertText: 'local function ${1:name}(${2:args})\n\t${0}\nend',
        detail: 'local function',
        documentation: '局部函数'
    },
    {
        label: 'while',
        insertText: 'while ${1:cond} do\n\t${0}\nend',
        detail: 'while',
        documentation: 'while 循环'
    },
    {
        label: 'req',
        insertText: 'local ${1:mod} = require("${1:mod}")',
        detail: 'require',
        documentation: '导入模块'
    },
    {
        label: 'repeat',
        insertText: 'repeat\n\t${0}\nuntil ${1:cond}',
        detail: 'repeat until',
        documentation: 'repeat 循环'
    },
    {
        label: 'import',
        insertText: 'import "${1}"',
        detail: 'import',
        documentation: '导入 Java 类'
    },
    {
        label: 'pc',
        insertText: 'pcall(function()\n\t${0}\nend)',
        detail: 'pcall',
        documentation: '保护模式调用'
    },
    {
        label: 'app',
        insertText: 'RunApp("${1:packageName}")',
        detail: 'RunApp',
        documentation: '启动应用'
    },
    {
        label: 'dly',
        insertText: 'Delay(${1:1000})',
        detail: 'Delay',
        documentation: '延时等待(毫秒)'
    },
    {
        label: 'elsec',
        insertText: 'elseif ${1:cond} then\n\t${0}',
        detail: 'elseif',
        documentation: 'elseif 分支'
    },
    {
        label: 'sw',
        insertText: 'Swipe(${1:x1}, ${2:y1}, ${3:x2}, ${4:y2})',
        detail: 'Swipe',
        documentation: '滑动手势'
    },
    {
        label: 'findc',
        insertText: 'FindColor(0, 0, 0, 0, ${1:"color"}, ${2:0}, ${3:0.9})',
        detail: 'FindColor',
        documentation: '区域内找色'
    },
    {
        label: 'findm',
        insertText: 'FindMultiColor(0, 0, 0, 0, ${1:"color"}, ${2:"000000"}, ${3:0}, ${4:0.9})',
        detail: 'FindMultiColor',
        documentation: '多点找色'
    },
    {
        label: 'findp',
        insertText: 'FindPic(0, 0, 0, 0, ${1:"picName"}, ${2:"000000"}, ${3:0}, ${4:0.9})',
        detail: 'FindPic',
        documentation: '区域内找图'
    },
    {
        label: 'key',
        insertText: 'KeyPress("${1:key}")',
        detail: 'KeyPress',
        documentation: '模拟按键'
    },
    {
        label: 'ifn',
        insertText: 'if not ${1:cond} then\n\t${0}\nend',
        detail: 'if not',
        documentation: '否定条件'
    },
    {
        label: 'tap',
        insertText: 'Tap(${1:0}, ${2:0})',
        detail: 'Tap',
        documentation: '点击坐标'
    },
    {
        label: 'touch',
        insertText: 'Touch(${1:0}, ${2:0}, ${3:100})',
        detail: 'Touch',
        documentation: '长按坐标'
    },
    {
        label: 'cmpc',
        insertText: 'CmpColor(${1:0}, ${2:0}, "${3:color}", ${4:0.9})',
        detail: 'CmpColor',
        documentation: '单点比色'
    },
    {
        label: 'snap',
        insertText: 'SnapShot("${1:file}")',
        detail: 'SnapShot',
        documentation: '截图保存'
    },
    {
        label: 'input',
        insertText: 'InputText("${1:text}")',
        detail: 'InputText',
        documentation: '输入文本'
    },
    {
        label: 'finda',
        insertText: 'FindApp("${1:packageName}")',
        detail: 'FindApp',
        documentation: '查找应用是否安装'
    }
];
