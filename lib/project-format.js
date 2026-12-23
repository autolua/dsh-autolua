// AutoLua 工程格式校验 — WebEditor 与 DSH Host 共用 (无运行时依赖)
//
// AutoLua 默认工程目录包含 init.lua / layout.aly / main.lua / script.lua。
// 判定一个目录/压缩包是否为有效工程的最小条件是:
//   - 根目录存在 init.lua 与 main.lua
//   - init.lua 中定义了非空字符串 app_name 与 package_name

export const PROJECT_REQUIRED_FILES = Object.freeze(['init.lua', 'main.lua']);
export const PROJECT_REQUIRED_INIT_FIELDS = Object.freeze(['app_name', 'package_name']);

export const PROJECT_IGNORED_DIRS = Object.freeze([
    '.git',
    '.svn',
    '.hg',
    '.idea',
    '.vscode',
    '__MACOSX',
    'node_modules'
]);
export const PROJECT_IGNORED_FILES = Object.freeze(['.DS_Store', 'Thumbs.db', 'desktop.ini']);

/** 目录/文件是否属于应忽略的系统/IDE 垃圾项 */
export function isIgnoredProjectEntry(name, isDirectory) {
    const n = String(name ?? '');
    if (!n) return true;
    if (isDirectory) return n.startsWith('.') || PROJECT_IGNORED_DIRS.includes(n);
    return PROJECT_IGNORED_FILES.includes(n);
}

/** 归一化工程内相对路径 (反斜杠 → /, 去掉前导 ./ 与空段) */
export function normalizeProjectPath(value) {
    return String(value ?? '')
        .replace(/\\/g, '/')
        .trim()
        .split('/')
        .filter((seg) => seg && seg !== '.')
        .join('/');
}

function hasStringAssignment(source, key) {
    const re = new RegExp(`(?:^|[^\\w])${key}\\s*=\\s*(['"])([^'"\\r\\n]+)\\1`);
    const m = re.exec(source);
    return !!(m && m[2].trim());
}

/**
 * 校验工程文件树是否符合 AutoLua 工程格式
 * @param {string[]} paths 工程内文件相对路径
 * @param {(path: string) => string | Promise<string>} readText 读取文本文件内容
 * @returns {Promise<{ok: true} | {ok: false, code: string, file?: string, field?: string}>}
 */
export async function validateProjectStructure(paths, readText) {
    const files = new Set();
    for (const p of paths || []) {
        const normalized = normalizeProjectPath(p);
        if (normalized) files.add(normalized);
    }
    for (const required of PROJECT_REQUIRED_FILES) {
        if (!files.has(required)) return { ok: false, code: 'PROJECT_MISSING_FILE', file: required };
    }
    let initText = '';
    try {
        initText = String((await readText('init.lua')) ?? '');
    } catch (e) {
        return { ok: false, code: 'PROJECT_INVALID_INIT', file: 'init.lua', field: 'init.lua' };
    }
    for (const field of PROJECT_REQUIRED_INIT_FIELDS) {
        if (!hasStringAssignment(initText, field)) {
            return { ok: false, code: 'PROJECT_INVALID_INIT', file: 'init.lua', field };
        }
    }
    return { ok: true };
}

/** 把校验结果转成中文错误说明 (Host / Agent 工具提示用) */
export function formatProjectValidationError(result) {
    if (result?.code === 'PROJECT_MISSING_FILE') {
        return `不是有效的 AutoLua 工程: 根目录缺少 ${result.file}`;
    }
    if (result?.code === 'PROJECT_INVALID_INIT') {
        return `不是有效的 AutoLua 工程: init.lua 缺少有效的 ${result.field} 配置`;
    }
    return '不是有效的 AutoLua 工程';
}
