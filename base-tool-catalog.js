// Shared tool catalog for the AutoLua DSH bridge.
// This module is intentionally dependency-free so both the browser bundle and
// the Node/DSH Host plugin can consume the same tool names and parameters.

const object = (properties = {}, required = []) => ({
    type: 'object',
    properties,
    ...(required.length ? { required } : {})
});

const str = (description) => ({ type: 'string', ...(description ? { description } : {}) });
const int = (description) => ({ type: 'integer', ...(description ? { description } : {}) });
const bool = (description) => ({ type: 'boolean', ...(description ? { description } : {}) });

export const AUTOLUA_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export const TOOL_CATALOG = [
    {
        name: 'autolua_status',
        description: '查看 AutoLua WebEditor 当前状态：当前工程、打开的文件、工程文件数、手机连接和运行状态。',
        parameters: object()
    },
    {
        name: 'autolua_list_projects',
        description: '列出 AutoLua WebEditor 浏览器中已有的工程。只返回工程名和元数据，不打开工程。',
        parameters: object()
    },
    {
        name: 'autolua_open_project',
        description: '打开一个已有工程到 WebEditor。会关闭当前工程的编辑器标签；当前工程有未保存修改时拒绝打开。',
        parameters: object({ name: str('要打开的工程名') }, ['name'])
    },
    {
        name: 'autolua_save_project',
        description: '将当前 AutoLua 工程保存到 WebEditor 的浏览器存储（IndexedDB）。',
        parameters: object()
    },
    {
        name: 'autolua_create_project',
        description:
            '在 WebEditor 中创建一个新 AutoLua 工程并打开它。仅在用户明确要求新建工程时使用；已有工程内写脚本/改代码不要调用本工具。当前工程有未保存修改时拒绝创建。',
        parameters: object({ name: str('新工程名，不能包含路径分隔符') }, ['name'])
    },
    {
        name: 'autolua_rename_project',
        description: '重命名一个已有工程；name 省略时重命名当前工程。不会更改工程内文件。',
        parameters: object(
            {
                name: str('可选：要重命名的工程名；省略时使用当前工程'),
                new_name: str('新的工程名')
            },
            ['new_name']
        )
    },
    {
        name: 'autolua_delete_project',
        description:
            '删除一个已有工程（浏览器 IndexedDB 中的工程）。name 省略时删除当前工程；当前工程有运行任务时拒绝删除。',
        parameters: object({ name: str('可选：要删除的工程名；省略时删除当前工程') })
    },
    {
        name: 'autolua_close_project',
        description: '保存并关闭当前工程，关闭编辑器标签。',
        parameters: object()
    },
    {
        name: 'autolua_import_project',
        description:
            '从本机 .alp/.zip 压缩包或 AutoLua 工程目录导入一个工程到 WebEditor。path 是 DSH Host 所在机器的本地路径；导入前会校验工程格式（根目录需有 init.lua、main.lua，且 init.lua 定义 app_name/package_name）。目标工程已存在或当前编辑器有未保存修改时会拒绝。',
        parameters: object({ path: str('本机 .alp/.zip 文件或工程目录的绝对路径') }, ['path'])
    },
    {
        name: 'autolua_export_project',
        description:
            '把当前工程导出为 .alp 到本机路径。path 省略时写入系统临时目录；path 指向已有文件时需 overwrite=true。返回真实保存路径。',
        parameters: object({
            path: str('可选：目标 .alp 文件路径，或一个存在的目录'),
            overwrite: bool('可选：目标文件存在时是否覆盖，默认 false')
        })
    },
    {
        name: 'autolua_export_all_projects',
        description: '把浏览器 IndexedDB 中全部工程导出为一个备份 zip 到本机路径；dest_path 省略时写入临时目录。',
        parameters: object({
            dest_path: str('可选：目标 zip 文件路径，或一个存在的目录'),
            overwrite: bool('可选：目标文件存在时是否覆盖，默认 false')
        })
    },
    {
        name: 'autolua_package_apk',
        description: '把当前工程打包成已签名 APK 并写到本机路径（对应界面“打包 APK”）。dest_path 省略时写入临时目录。',
        parameters: object({
            dest_path: str('可选：目标 .apk 文件路径，或一个存在的目录'),
            overwrite: bool('可选：目标文件存在时是否覆盖，默认 false')
        })
    },
    {
        name: 'autolua_push_project',
        description: '把当前工程推送到手机（对应界面“推送工程到手机”）。需要设备已连接。',
        parameters: object()
    },
    {
        name: 'autolua_pull_project',
        description: '从手机拉取指定工程并导入 WebEditor。需要设备已连接，目标工程名在本地已存在时会拒绝。',
        parameters: object({ name: str('手机上的工程名') }, ['name'])
    },
    {
        name: 'autolua_list_device_projects',
        description: '列出手机上的工程（对应界面“手机工程”列表）。',
        parameters: object()
    },
    {
        name: 'autolua_app_info',
        description: '获取手机 AutoLua 应用信息（包名、版本、设备等）。',
        parameters: object()
    },
    {
        name: 'autolua_list_files',
        description: '列出当前工程的文件路径和空目录。',
        parameters: object()
    },
    {
        name: 'autolua_read_file',
        description: '读取当前工程中的一个文本文件。已打开的编辑器文件优先返回编辑器内容，否则读取工程 zip。',
        parameters: object({ path: str('工程内相对路径，例如 script.lua') }, ['path'])
    },
    {
        name: 'autolua_write_file',
        description: '写入或覆盖当前工程中的文本文件。会同步更新已打开的 Monaco 编辑器和文件树。',
        parameters: object(
            {
                path: str('工程内相对路径，例如 script.lua'),
                content: str('完整的文件文本内容')
            },
            ['path', 'content']
        )
    },
    {
        name: 'autolua_create_file',
        description: '在当前工程中创建新文本文件；目标文件已存在时返回错误。',
        parameters: object(
            {
                path: str('新文件的工程内相对路径'),
                content: str('可选初始内容；省略时写入一个 Lua 注释头')
            },
            ['path']
        )
    },
    {
        name: 'autolua_delete_file',
        description: '删除当前工程中的一个文件。',
        parameters: object({ path: str('工程内相对路径') }, ['path'])
    },
    {
        name: 'autolua_rename_file',
        description: '重命名或移动当前工程中的一个文件。若文件在编辑器中打开，会保留其当前内容。',
        parameters: object(
            {
                path: str('原工程内相对路径'),
                new_path: str('新的工程内相对路径')
            },
            ['path', 'new_path']
        )
    },
    {
        name: 'autolua_create_directory',
        description: '在当前工程中创建一个空目录。',
        parameters: object({ path: str('工程内目录相对路径') }, ['path'])
    },
    {
        name: 'autolua_move_file',
        description: '把当前工程中的一个文件移动到指定目录（保持文件名）。dest_dir 为空字符串表示工程根目录。',
        parameters: object(
            {
                path: str('原文件路径'),
                dest_dir: str('目标目录；空字符串表示工程根目录')
            },
            ['path', 'dest_dir']
        )
    },
    {
        name: 'autolua_import_file',
        description:
            '从 Host 本机文件导入到当前工程（对应界面“导入外部文件”）。默认放入工程目录；提供 zip_path 时把文件放入工程内已有的嵌套 zip。path 是本机文件路径。',
        parameters: object(
            {
                path: str('本机文件绝对路径'),
                dest_dir: str('可选：工程内目标目录'),
                zip_path: str('可选：工程内目标 zip 文件路径；提供后改为导入该嵌套 zip')
            },
            ['path']
        )
    },
    {
        name: 'autolua_export_file',
        description: '导出当前工程中的一个文件到 Host 本机（对应界面“导出文件”）。dest_path 省略时写入临时目录。',
        parameters: object(
            {
                path: str('工程内文件路径'),
                dest_path: str('可选：本机目标文件路径或存在的目录'),
                overwrite: bool('可选：目标文件存在时是否覆盖，默认 false')
            },
            ['path']
        )
    },
    {
        name: 'autolua_export_directory',
        description: '把工程内一个目录打包为 zip 导出到 Host 本机（对应界面“导出目录”）。dir 省略表示工程根目录。',
        parameters: object({
            dir: str('可选：工程内目录路径'),
            dest_path: str('可选：本机目标 zip 路径或存在的目录'),
            overwrite: bool('可选：目标文件存在时是否覆盖，默认 false')
        })
    },
    {
        name: 'autolua_format_lua',
        description: '格式化一个 Lua 文件（对应界面“格式化”）。path 省略时格式化当前打开文件；会同步回工程和编辑器。',
        parameters: object({ path: str('可选：Lua 文件路径') })
    },
    {
        name: 'autolua_duplicate_file',
        description: '复制当前工程中的一个文件，生成 <name>_copy.<ext>（重名时使用 _copy2 等）。',
        parameters: object({ path: str('要复制的工程内文件路径') }, ['path'])
    },
    {
        name: 'autolua_undo',
        description: '撤销当前工程最近一次文件操作（对应界面“撤销文件操作”）。',
        parameters: object()
    },
    {
        name: 'autolua_open_file',
        description: '在 WebEditor 中打开并激活一个工程文件，方便用户查看或手动编辑。',
        parameters: object({ path: str('工程内相对路径') }, ['path'])
    },
    {
        name: 'autolua_lua_check',
        description: '用 luaparse 检查 Lua 语法。指定 path 时检查该文件；省略时检查当前打开的文件。',
        parameters: object({ path: str('可选：工程内 Lua 文件路径') })
    },
    {
        name: 'autolua_device_connect',
        description: '连接 AutoLua 手机设备。可传入 ip；省略时使用 WebEditor 中最近保存的设备 IP。',
        parameters: object({ ip: str('可选：手机 IP，例如 192.168.1.100') })
    },
    {
        name: 'autolua_run_script',
        description:
            '检查 script.lua 的 Lua 语法后推送工程并运行独立脚本（对应 WebEditor 的运行脚本）。需要设备已连接且当前没有正在运行的任务。',
        parameters: object()
    },
    {
        name: 'autolua_run_project',
        description:
            '检查工程中的 Lua 语法后推送工程并运行工程（对应 WebEditor 的运行工程）。需要设备已连接且当前没有正在运行的任务。',
        parameters: object()
    },
    {
        name: 'autolua_stop_script',
        description: '停止当前运行的脚本（发送 [stopScript]）。',
        parameters: object()
    },
    {
        name: 'autolua_stop_project',
        description: '停止当前运行的工程（发送 [stopProject]）。',
        parameters: object()
    },
    {
        name: 'autolua_logs',
        description:
            '读取设备运行日志。可按 since 游标分页；wait_ms 大于 0 时，如果正在运行，会等待脚本/工程结束或超时后返回日志和运行状态。',
        parameters: object({
            since: int('可选：只返回序号大于该值的日志'),
            wait_ms: int('可选：等待运行结束的最长毫秒数，默认不等待'),
            limit: int('可选：最多返回多少条，默认 200，最大 500')
        })
    },
    {
        name: 'autolua_api_search',
        description: '在内置 AutoLua Lua API 补全数据中搜索 API（如 FindColor、Tap、CmpColor），返回函数签名和说明。',
        parameters: object(
            {
                query: str('API 名称、方法或说明关键字'),
                limit: int('可选：最多返回多少条，默认 20，最大 50')
            },
            ['query']
        )
    },
    {
        name: 'autolua_lua_analyze',
        description:
            '分析 Lua 文件并返回编辑器语言功能数据：outline 大纲、diagnostics 诊断、definitions 定义、references 引用。',
        parameters: object({
            path: str('可选：Lua 文件路径；省略当前打开文件'),
            kind: {
                type: 'string',
                enum: ['outline', 'diagnostics', 'definitions', 'references'],
                description: '可选：分析类型，默认 outline'
            },
            symbol: str('可选：只保留 key 包含该字符串的定义/引用条目')
        })
    },
    {
        name: 'autolua_lua_rename',
        description:
            '按编辑器 F2 重命名规则，在指定行/列解析符号并重命名该文件内的定义与引用（作用域感知）。默认写回文件；write=false 时只返回新内容。',
        parameters: object(
            {
                path: str('可选：Lua 文件路径；省略当前打开文件'),
                line_number: int('1 起始行号'),
                column: int('1 起始列号（定位到符号上）'),
                new_name: str('新的 Lua 标识符'),
                write: bool('可选：是否写回文件，默认 true')
            },
            ['line_number', 'column', 'new_name']
        )
    },
    {
        name: 'autolua_ai',
        description:
            '调用 WebEditor AI 面板/菜单能力。action 可选 chat、generate、fix、abort、clear_history；chat/generate 使用 prompt（generate 省略 prompt 时取当前选区），fix 修复指定代码；write=true 时把结果写回文件。',
        parameters: object(
            {
                action: {
                    type: 'string',
                    enum: ['chat', 'generate', 'fix', 'abort', 'clear_history'],
                    description: '默认 chat'
                },
                prompt: str('chat/generate 的提示词'),
                code: str('可选：附加上下文代码或待修复代码'),
                path: str('可选：工程内文件路径'),
                error: str('fix 的错误信息'),
                write: bool('可选：chat/generate/fix 是否把结果写回 path')
            },
            ['action']
        )
    },
    {
        name: 'autolua_ui_command',
        description:
            '调用 WebEditor 已注册的界面命令，或省略 id 列出可用命令。覆盖格式/复制/撤销/编辑器插入与选区/主题/语言/字体/面板切换/AI 面板开关/存储设置/帮助与快速打开等；文件、工程、设备类命令请优先使用专用 autolua_* 工具。',
        parameters: object({
            id: str(
                '可选：要调用的命令 id，例如 file.format、editor.insert、theme.set、storage.get、workbench.quickOpen；省略时返回命令清单'
            ),
            params: { description: '命令参数，可以是任意 JSON（对象、字符串、数字等）' }
        })
    },
    {
        name: 'autolua_color_pick',
        description:
            '从最近一次 autolua_screenshot 抓取的图片中读取指定像素颜色，并把该点加入当前取色点集。需要先调用 autolua_screenshot。',
        parameters: object(
            {
                x: int('图片像素 X 坐标（从 0 开始）'),
                y: int('图片像素 Y 坐标（从 0 开始）')
            },
            ['x', 'y']
        )
    },
    {
        name: 'autolua_color_command',
        description:
            '根据当前取色点集生成 AutoLua 找色/比色 Lua 命令。mode 可选 CmpColorEx、CmpColor、FindMultiColor、FindColor；sim 默认 0.9。',
        parameters: object({
            mode: {
                type: 'string',
                enum: ['CmpColorEx', 'CmpColor', 'FindMultiColor', 'FindColor'],
                description: '可选：生成哪种命令，默认 CmpColorEx'
            },
            sim: { type: 'number', description: '可选：相似度，默认 0.9' }
        })
    },
    {
        name: 'autolua_color_clear',
        description: '清空当前由 Agent 取色点集（不影响 WebEditor 抓抓面板的手动取色点）。',
        parameters: object()
    },
    {
        name: 'autolua_save_screenshot',
        description:
            '把最近一次 autolua_screenshot 抓取的截图保存为当前工程中的文件；path 省略时自动命名为 screenshot-<时间>.png。',
        parameters: object({
            path: str('可选：工程内保存路径'),
            overwrite: bool('可选：目标文件存在时是否覆盖，默认 false')
        })
    },
    {
        name: 'autolua_screenshot',
        description:
            '截取当前连接的 AutoLua 手机屏幕。需要 AutoLua 设备已连接且 WebEditor 页面在线；返回图片和临时保存路径，需要支持图像输入的模型才能看到图片内容。',
        parameters: object()
    }
];

export const TOOL_NAMES = TOOL_CATALOG.map((tool) => tool.name);

export const TOOL_BY_NAME = Object.fromEntries(TOOL_CATALOG.map((tool) => [tool.name, tool]));

// Exported for the Host plugin's output schema. The integer helper above is
// kept local to this file; Host defines its own image output schema.
export { int };
