// Headless AutoLua tool catalog. Guidelines for local-file editing are the
// same tool names as the WebEditor bridge where practical, so existing skills
// and prompts keep working after swapping plugins.
import { TOOL_CATALOG as BASE_CATALOG } from './base-tool-catalog.js';

const SUPPORTED = [
    'autolua_status',
    'autolua_list_projects',
    'autolua_open_project',
    'autolua_save_project',
    'autolua_create_project',
    'autolua_rename_project',
    'autolua_delete_project',
    'autolua_close_project',
    'autolua_import_project',
    'autolua_export_project',
    'autolua_export_all_projects',
    'autolua_push_project',
    'autolua_pull_project',
    'autolua_list_device_projects',
    'autolua_app_info',
    'autolua_list_files',
    'autolua_read_file',
    'autolua_write_file',
    'autolua_create_file',
    'autolua_delete_file',
    'autolua_rename_file',
    'autolua_create_directory',
    'autolua_move_file',
    'autolua_import_file',
    'autolua_export_file',
    'autolua_export_directory',
    'autolua_format_lua',
    'autolua_duplicate_file',
    'autolua_open_file',
    'autolua_lua_check',
    'autolua_device_connect',
    'autolua_run_script',
    'autolua_run_project',
    'autolua_stop_script',
    'autolua_stop_project',
    'autolua_logs',
    'autolua_api_search',
    'autolua_lua_analyze',
    'autolua_lua_rename',
    'autolua_color_pick',
    'autolua_color_command',
    'autolua_color_clear',
    'autolua_save_screenshot',
    'autolua_screenshot'
];

const DESCRIPTIONS = {
    autolua_status: '查看当前本地工程、当前文件、设备连接与运行状态。',
    autolua_list_projects: '列出本地工程根目录中的 AutoLua 工程，不打开工程。',
    autolua_open_project: '打开本地工程根目录中的已有工程，设为当前工程。',
    autolua_save_project: '校验并刷新当前本地工程（本地文件即时生效，保存不会执行额外写入）。',
    autolua_create_project: '在本地工程根目录创建新 AutoLua 工程（init/layout/main/script 模板）。',
    autolua_rename_project: '重命名本地工程目录；不要用于打开状态下的外部修改。',
    autolua_delete_project: '删除本地工程目录及其中文件。',
    autolua_close_project: '关闭当前本地工程，释放当前工程与当前文件上下文。',
    autolua_import_project: '从本机 .alp/.zip 压缩包或 AutoLua 工程目录导入为一个本地工程（会校验工程格式）。',
    autolua_export_project: '把当前本地工程导出为 .alp 压缩包到本机路径。',
    autolua_export_all_projects: '把工程根目录中的全部工程导出为一个备份 zip。',
    autolua_push_project: '把当前本地工程推送到手机的持久化工程目录（不运行）。',
    autolua_pull_project: '从手机拉取指定工程 zip 并导入到本地工程根目录。',
    autolua_list_device_projects: '列出手机上的工程。',
    autolua_app_info: '获取手机端 AutoLua 应用与设备信息。',
    autolua_list_files: '列出当前本地工程中的文件与空目录。',
    autolua_read_file: '读取当前本地工程中的文件。',
    autolua_write_file: '替换或写入当前本地工程中的文件（本地文件立即落盘）。',
    autolua_create_file: '在当前本地工程中创建新文件（已存在时报错）。',
    autolua_delete_file: '删除当前本地工程中的文件。',
    autolua_rename_file: '重命名或移动当前本地工程中的文件。',
    autolua_create_directory: '在当前本地工程中创建目录。',
    autolua_move_file: '把当前本地工程中的文件移动到其他目录。',
    autolua_import_file: '从本机文件路径复制文件到当前本地工程（可指定目录或嵌套 zip）。',
    autolua_export_file: '把当前本地工程中的文件复制到本机路径。',
    autolua_export_directory: '把当前本地工程中的目录复制到本机路径。',
    autolua_format_lua: '格式化当前本地工程中的 Lua 文件。',
    autolua_duplicate_file: '复制当前本地工程文件并生成 _copy 名称。',
    autolua_open_file: '把当前本地工程中的一个文件设为当前活动文件。',
    autolua_lua_check: '用 Lua 5.3 解析器检查当前本地工程 Lua 文件语法。',
    autolua_device_connect:
        '通过 WebSocket 连接 AutoLua 设备（默认尝试 8080–8085 端口）。可传入设备 IP、主机名、ADB 设备名或序列号；省略时先尝试上次连接的设备、本机回环，并自动为单个 ADB 设备建立本地端口转发，失败时返回排查信息。',
    autolua_run_script: '通过 DevServer 推送当前本地工程并运行 script.lua（通常需要设备 root）。',
    autolua_run_project: '通过 DevServer 推送当前本地工程并运行工程。',
    autolua_stop_script: '发送停止脚本命令。',
    autolua_stop_project: '发送停止工程命令。',
    autolua_logs: '读取设备日志缓冲；支持 since、limit 和 wait_ms。',
    autolua_api_search: '搜索 AutoLua API 补全与说明。',
    autolua_lua_analyze: '对当前本地工程 Lua 文件做 outline/diagnostics/definitions/references 分析。',
    autolua_lua_rename: '按符号重命名当前本地工程 Lua 文件中的标识符。',
    autolua_color_pick: '从最近一次截图读取指定像素颜色并加入取色点集。',
    autolua_color_command: '根据取色点集生成 CmpColorEx/CmpColor/FindMultiColor/FindColor 命令。',
    autolua_color_clear: '清空当前 Agent 取色点集。',
    autolua_save_screenshot: '把最近一次截图保存到当前本地工程。',
    autolua_screenshot: '通过 DevServer 截取手机屏幕；返回图片附件和临时文件。'
};

const filtered = BASE_CATALOG.filter((tool) => SUPPORTED.includes(tool.name));
if (filtered.length !== SUPPORTED.length) {
    throw new Error(`headless tool catalog mismatch: expected ${SUPPORTED.length}, got ${filtered.length}`);
}
export const TOOL_CATALOG = filtered.map((tool) => {
    const mapped = {
        ...tool,
        description: DESCRIPTIONS[tool.name] || tool.description
    };
    if (tool.name === 'autolua_device_connect') {
        mapped.parameters = {
            type: 'object',
            properties: {
                ip: {
                    type: 'string',
                    description: '可选：设备 IP 或主机名，例如 192.168.1.100'
                }
            }
        };
    }
    return mapped;
});
export const TOOL_NAMES = TOOL_CATALOG.map((tool) => tool.name);
export const TOOL_BY_NAME = Object.fromEntries(TOOL_CATALOG.map((tool) => [tool.name, tool]));
export const AUTOLUA_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
