// Headless AutoLua service: local filesystem projects + direct DevServer client.
import { AsyncLocalStorage } from 'node:async_hooks';
import { createRequire } from 'node:module';
import { stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { HeadlessError, LocalProjectStore } from './project.js';
import { DevServerClient } from './devserver.js';
import { decodePng } from './lib/png.js';
import { formatLuaCode } from './lib/lua-format.js';
import {
    buildDefinitionIndex,
    buildReferenceIndex,
    buildDiagnostics,
    buildOutline,
    resolveRenameTarget,
    LUA_KEYWORDS
} from './lib/lua-definition.js';
import { luaCompletions } from './lib/lua-completions.js';
import { buildColorCommand } from './lib/color-command.js';
import { TOOL_NAMES, AUTOLUA_IMAGE_TYPES } from './tool-catalog.js';
import {
    listAdbDevices,
    matchAdbDevices,
    forwardAdbPorts,
    removeAdbForwards
} from './adb.js';

const require = createRequire(import.meta.url);
if (!globalThis.luaparse) globalThis.luaparse = require('./vendor/luaparse.cjs');
if (!globalThis.luaBeautify) globalThis.luaBeautify = require('./vendor/luamin.cjs');

function fail(code, message) {
    throw new HeadlessError(code, message);
}

const DEFAULT_PROJECTS_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'project');
const DEFAULT_DEV_PORTS = [8080, 8081, 8082, 8083, 8084, 8085];

function readConfigValue(value) {
    return value && typeof value === 'object' && typeof value.get === 'function' ? value.get() : value;
}

function resolveServiceConfig(config = {}) {
    const source = config || {};
    const projectsRoot = readConfigValue(source.projectsRoot);
    const devPorts = readConfigValue(source.devPorts);
    return {
        projectsRoot: path.resolve(String(projectsRoot || DEFAULT_PROJECTS_ROOT)),
        devPorts: Array.isArray(devPorts) && devPorts.length ? devPorts : DEFAULT_DEV_PORTS
    };
}

function looksLikeNetworkAddress(value) {
    return /^[A-Za-z0-9][A-Za-z0-9.-]*$/.test(value);
}

function describeAdbDevice(device) {
    const name = device.model || device.product || device.device || device.serial;
    return `${name}（序列号 ${device.serial}，状态 ${device.state}）`;
}

function normalizePathArg(args, store, name = 'path') {
    const p = args?.[name];
    if (p !== undefined && p !== null && String(p).trim() !== '') return String(p);
    if (store.activeFile) return store.activeFile;
    fail('NO_ACTIVE_FILE', '当前没有活动文件，请指定 path');
}

function sniffImageMime(bytes) {
    if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
        return 'image/png';
    }
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if (bytes.length >= 6) {
        const sig = String.fromCharCode(...bytes.subarray(0, 6));
        if (sig === 'GIF87a' || sig === 'GIF89a') return 'image/gif';
    }
    if (bytes.length >= 12) {
        const a = String.fromCharCode(...bytes.subarray(0, 4));
        const b = String.fromCharCode(...bytes.subarray(8, 12));
        if (a === 'RIFF' && b === 'WEBP') return 'image/webp';
    }
    return '';
}

class LogBuffer {
    constructor() {
        this.entries = [];
        this.seq = 0;
    }
    push(source, text) {
        const value = String(text ?? '');
        if (!value.trim()) return;
        const entry = {
            seq: ++this.seq,
            at: Date.now(),
            source,
            text: value.length > 4000 ? value.slice(0, 4000) + '…(truncated)' : value
        };
        this.entries.push(entry);
        if (this.entries.length > 2000) this.entries.splice(0, this.entries.length - 2000);
    }
    read({ since, limit } = {}) {
        let max = Number(limit);
        if (!Number.isFinite(max)) max = 200;
        max = Math.max(1, Math.min(500, Math.trunc(max)));
        const list = this.entries;
        let matched;
        if (since !== undefined && since !== null && Number.isFinite(Number(since))) {
            matched = list.filter((e) => e.seq > Number(since)).slice(0, max);
        } else {
            matched = list.slice(-max);
        }
        return matched.map((e) => ({ ...e }));
    }
    nextSeq() {
        return this.seq;
    }
    clear() {
        const n = this.entries.length;
        this.entries = [];
        return n;
    }
}

function luaLineOffsets(code) {
    const starts = [0];
    for (let i = 0; i < code.length; i++) if (code[i] === '\n') starts.push(i + 1);
    return starts;
}

function parseLua(content) {
    try {
        globalThis.luaparse.parse(content, { extendedIdentifiers: true, luaVersion: '5.3' });
        return { ok: true };
    } catch (e) {
        return {
            ok: false,
            error: {
                message: e?.message || String(e),
                line: e?.line ?? null,
                column: e?.column ?? null,
                index: e?.index ?? null
            }
        };
    }
}

function renameModel(code) {
    const lines = String(code).split('\n');
    const isWord = (ch) => !!ch && /[A-Za-z0-9_\u0080-\uFFFF]/.test(ch);
    return {
        getLineContent(lineNumber) {
            return lines[lineNumber - 1] ?? '';
        },
        getWordAtPosition({ lineNumber, column }) {
            const line = lines[lineNumber - 1] ?? '';
            const index = Number(column) - 1;
            if (!isWord(line[index])) return null;
            let start = index;
            let end = index + 1;
            while (start > 0 && isWord(line[start - 1])) start--;
            while (end < line.length && isWord(line[end])) end++;
            return { word: line.slice(start, end), startColumn: start + 1, endColumn: end };
        }
    };
}

export class HeadlessService {
    constructor(config = {}) {
        this.config = config || {};
        const resolved = resolveServiceConfig(this.config);
        this._storeContext = new AsyncLocalStorage();
        this._stores = new Map();
        this._fallbackStore = new LocalProjectStore({ projectsRoot: resolved.projectsRoot });
        this.dev = new DevServerClient({ ports: resolved.devPorts });
        this.logBuffer = new LogBuffer();
        this._adb = config.adb || {
            list: listAdbDevices,
            forward: forwardAdbPorts,
            remove: removeAdbForwards
        };
        this._adbForwards = null;
        this._adbCleanup = Promise.resolve();
        this._activeDevice = null;
        this.lastDevice = null;
        this.runningProject = false;
        this.runningScript = false;
        this.lastScreenshot = null;
        this.lastScreenshotAt = 0;
        this.colorPoints = [];
        this._doneWaiters = [];
        this.dev.on('log', (entry) => this.logBuffer.push(entry.source, entry.text));
        this.dev.on('scriptDone', () => this._markDone('script'));
        this.dev.on('projectDone', () => this._markDone('project'));
        this.dev.on('disconnected', () => {
            this.runningProject = false;
            this.runningScript = false;
            this._activeDevice = null;
            this._resolveDoneWaiters();
            this._cleanupAdbForwards();
        });
        this._handlers = {
            autolua_status: () => this.status(),
            autolua_list_projects: () => this.listProjects(),
            autolua_open_project: (a) => this.openProject(a),
            autolua_save_project: () => this.store.save(),
            autolua_create_project: (a) => this.store.create(a.name),
            autolua_rename_project: (a) => this.store.rename(a.name, a.new_name),
            autolua_delete_project: (a) => this.store.remove(a.name),
            autolua_close_project: () => this.store.close(),
            autolua_import_project: (a) => this.store.importProject(a.path),
            autolua_export_project: (a) => this.store.exportProject(a.path, a.overwrite === true),
            autolua_export_all_projects: (a) => this.store.exportAllProjects(a.dest_path, a.overwrite === true),
            autolua_push_project: () => this.pushProject(),
            autolua_pull_project: (a) => this.pullProject(a),
            autolua_list_device_projects: () => this.listDeviceProjects(),
            autolua_app_info: () => this.appInfo(),
            autolua_list_files: () => this.store.listFiles(),
            autolua_read_file: (a) => this.store.readText(a.path),
            autolua_write_file: (a) => this.store.writeText(a.path, a.content),
            autolua_create_file: (a) => this.store.createFile(a.path, a.content),
            autolua_delete_file: (a) => this.store.deleteFile(a.path),
            autolua_rename_file: (a) => this.store.renameFile(a.path, a.new_path),
            autolua_create_directory: (a) => this.store.createDirectory(a.path),
            autolua_move_file: (a) => this.store.moveFile(a.path, a.dest_dir),
            autolua_import_file: (a) => this.store.importFile(a.path, a.dest_dir, a.zip_path),
            autolua_export_file: (a) => this.store.exportFile(a.path, a.dest_path, a.overwrite === true),
            autolua_export_directory: (a) => this.store.exportDirectory(a.dir, a.dest_path, a.overwrite === true),
            autolua_format_lua: (a) => this.formatLua(a),
            autolua_duplicate_file: (a) => this.store.duplicateFile(a.path),
            autolua_open_file: (a) => this.openFile(a),
            autolua_lua_check: (a) => this.luaCheck(a),
            autolua_device_connect: (a) => this.deviceConnect(a),
            autolua_run_script: () => this.runProject(true),
            autolua_run_project: () => this.runProject(false),
            autolua_stop_script: () => this.stopRun('script'),
            autolua_stop_project: () => this.stopRun('project'),
            autolua_logs: (a) => this.logs(a),
            autolua_api_search: (a) => this.apiSearch(a),
            autolua_lua_analyze: (a) => this.luaAnalyze(a),
            autolua_lua_rename: (a) => this.luaRename(a),
            autolua_color_pick: (a) => this.colorPick(a),
            autolua_color_command: (a) => this.colorCommand(a),
            autolua_color_clear: () => this.colorClear(),
            autolua_save_screenshot: (a) => this.saveScreenshot(a),
            autolua_screenshot: () => this.screenshot()
        };
    }

    get store() {
        return this._storeContext.getStore() || this._fallbackStore;
    }

    _storeFor(projectsRoot) {
        const root = path.resolve(String(projectsRoot));
        let store = this._stores.get(root);
        if (!store) {
            store = new LocalProjectStore({ projectsRoot: root });
            this._stores.set(root, store);
        }
        return store;
    }

    async callTool(name, args = {}, context = {}) {
        const handler = this._handlers[name];
        if (!handler) fail('UNKNOWN_TOOL', `未知 AutoLua headless 工具: ${name}`);
        if (args === null || typeof args !== 'object' || Array.isArray(args)) fail('INVALID_ARGS', '参数必须是 JSON 对象');
        const store = context?.projectsRoot ? this._storeFor(context.projectsRoot) : this._fallbackStore;
        return this._storeContext.run(store, () => handler(args));
    }

    listTools() {
        return TOOL_NAMES;
    }

    dispose() {
        this.dev.disconnect();
        this._cleanupAdbForwards();
        this.logBuffer.clear();
        this._resolveDoneWaiters();
    }

    async status() {
        const current = this.store.current;
        let fileCount = 0;
        let projectPath = '';
        if (current) {
            try {
                const info = await this.store.listFiles();
                fileCount = info.files.length;
                projectPath = current.dir;
            } catch (_) {}
        }
        return {
            project: current?.name || '',
            projectPath,
            activeFile: this.store.activeFile || '',
            editorModified: false,
            fileCount,
            deviceConnected: this.dev.connected,
            deviceIp: this.dev.ip,
            deviceTarget: this.dev.connected ? this._activeDevice?.target || '' : '',
            deviceVia: this.dev.connected ? this._activeDevice?.via || '' : '',
            runningProject: this.runningProject,
            runningScript: this.runningScript,
            projectsRoot: this.store.root,
            tools: this.listTools(),
            mode: 'headless-local'
        };
    }

    async listProjects() {
        return { current: this.store.current?.name || '', projects: await this.store.listProjects() };
    }

    async openProject(args) {
        const opened = await this.store.open(args.name);
        return { project: opened.project, path: opened.path, files: opened.files };
    }

    async openFile(args) {
        const file = await this.store.readText(args.path);
        this.store.activeFile = file.path;
        return { path: file.path, activeFile: file.path, bytes: file.bytes, source: 'local' };
    }

    async formatLua(args) {
        const rel = normalizePathArg(args, this.store);
        if (!/\.lua$/i.test(rel)) fail('NOT_LUA_FILE', `不是 Lua 文件: ${rel}`);
        const { content } = await this.store.readText(rel);
        const formatted = formatLuaCode(content);
        const changed = formatted !== content;
        if (changed) await this.store.writeText(rel, formatted);
        return { path: rel, changed, bytes: Buffer.byteLength(formatted), content: formatted };
    }

    async luaCheck(args) {
        const rel = normalizePathArg(args, this.store);
        const { content } = await this.store.readText(rel);
        const result = parseLua(content);
        return { path: rel, ...result };
    }

    async apiSearch(args) {
        const q = String(args.query ?? '').trim().toLowerCase();
        if (!q) fail('INVALID_ARGS', 'query 不能为空');
        let limit = Number(args.limit ?? 20);
        if (!Number.isFinite(limit)) limit = 20;
        limit = Math.max(1, Math.min(50, Math.trunc(limit)));
        const matched = luaCompletions.filter((item) => {
            const hay = [item.label, item.detail, item.doc, item.docEn].filter(Boolean).join(' ').toLowerCase();
            return hay.includes(q);
        });
        return {
            query: String(args.query).trim(),
            total: matched.length,
            entries: matched.slice(0, limit).map((item) => ({
                label: item.label,
                detail: item.detail,
                doc: item.doc,
                docEn: item.docEn
            }))
        };
    }

    async luaAnalyze(args) {
        const rel = normalizePathArg(args, this.store);
        if (!/\.lua$/i.test(rel)) fail('NOT_LUA_FILE', `不是 Lua 文件: ${rel}`);
        const { content } = await this.store.readText(rel);
        const kind = String(args.kind ?? 'outline');
        let result;
        if (kind === 'outline') result = buildOutline(content);
        else if (kind === 'diagnostics') result = buildDiagnostics(content);
        else if (kind === 'definitions') result = buildDefinitionIndex(content);
        else if (kind === 'references') result = buildReferenceIndex(content);
        else fail('INVALID_ARGS', `不支持的 Lua 分析类型: ${kind}`);
        if (args.symbol && (kind === 'definitions' || kind === 'references')) {
            const needle = String(args.symbol);
            result = result.filter((item) => String(item?.key ?? item?.name ?? '').includes(needle));
        }
        return { path: rel, kind, result };
    }

    async luaRename(args) {
        const rel = normalizePathArg(args, this.store);
        if (!/\.lua$/i.test(rel)) fail('NOT_LUA_FILE', `不是 Lua 文件: ${rel}`);
        const line = Number(args.line_number);
        const column = Number(args.column);
        if (!Number.isInteger(line) || line < 1 || !Number.isInteger(column) || column < 1) {
            fail('INVALID_ARGS', 'line_number、column 必须是正整数');
        }
        const newName = String(args.new_name ?? '').trim();
        if (!/^[A-Za-z_\u0080-\uFFFF][A-Za-z0-9_\u0080-\uFFFF]*$/.test(newName) || LUA_KEYWORDS.includes(newName)) {
            fail('INVALID_ARGS', `不是合法的 Lua 标识符: ${newName || '(空)'}`);
        }
        const { content: code } = await this.store.readText(rel);
        const model = renameModel(code);
        const target = resolveRenameTarget(model, { lineNumber: line, column }, code, {});
        if (!target || !target.allRanges?.length) {
            fail('SYMBOL_NOT_FOUND', `在 ${rel}:${line}:${column} 未找到可重命名的符号`);
        }
        const starts = luaLineOffsets(code);
        const offsetAt = (l, c) => {
            if (l < 1 || l > starts.length) return null;
            return starts[l - 1] + (c - 1);
        };
        const ranges = target.allRanges
            .map((r) => ({ start: offsetAt(r.startLine, r.startCol), end: offsetAt(r.endLine, r.endCol) }))
            .filter((r) => r.start !== null && r.end !== null && r.end >= r.start)
            .sort((a, b) => b.start - a.start);
        if (!ranges.length) fail('SYMBOL_NOT_FOUND', '符号范围无法转换');
        let next = code;
        for (const r of ranges) next = next.slice(0, r.start) + newName + next.slice(r.end);
        const write = args.write !== false;
        if (write) await this.store.writeText(rel, next);
        return {
            path: rel,
            new_name: newName,
            old_name: target.key,
            kind: target.kind,
            ranges: ranges.length,
            changed: next !== code,
            written: write,
            ...(write ? {} : { content: next })
        };
    }

    _cleanupAdbForwards() {
        const current = this._adbForwards;
        if (!current) return this._adbCleanup;
        this._adbForwards = null;
        const previous = this._adbCleanup;
        const cleanup = previous
            .catch(() => {})
            .then(() => this._adb.remove(current.serial, current.locals))
            .catch(() => {});
        this._adbCleanup = cleanup;
        return cleanup;
    }

    async _connectDirect(target, timeoutMs, via) {
        const result = await this.dev.connect(target, timeoutMs);
        const active = { kind: 'direct', target, ip: result.ip || target, via };
        this._activeDevice = active;
        this.lastDevice = active;
        return {
            connected: true,
            ip: active.ip,
            alreadyConnected: !!result.alreadyConnected,
            via,
            ...(target !== active.ip ? { target } : {})
        };
    }

    async _connectAdb(device, timeoutMs = 5000) {
        await this._cleanupAdbForwards();
        let locals = [];
        try {
            locals = await this._adb.forward(device.serial, this.dev.ports);
            const result = await this.dev.connect('127.0.0.1', timeoutMs, locals);
            this._adbForwards = { serial: device.serial, locals };
            const name = device.model || device.product || device.device || device.serial;
            const active = {
                kind: 'adb',
                target: device.serial,
                ip: result.ip || '127.0.0.1',
                via: 'adb',
                serial: device.serial,
                name,
                locals
            };
            this._activeDevice = active;
            this.lastDevice = active;
            return {
                connected: true,
                ip: active.ip,
                alreadyConnected: !!result.alreadyConnected,
                via: 'adb',
                serial: device.serial,
                ...(name ? { name } : {}),
                ports: locals
            };
        } catch (error) {
            if (locals.length) {
                try {
                    await this._adb.remove(device.serial, locals);
                } catch (_) {}
            }
            throw error;
        }
    }

    async deviceConnect(args = {}) {
        if (this.dev.connected) {
            return {
                connected: true,
                ip: this.dev.ip,
                alreadyConnected: true,
                ...(this._activeDevice?.target ? { target: this._activeDevice.target } : {}),
                ...(this._activeDevice?.via ? { via: this._activeDevice.via } : {}),
                ...(this._activeDevice?.serial ? { serial: this._activeDevice.serial } : {})
            };
        }
        const requested = typeof args.ip === 'string' ? args.ip.trim() : '';
        const attempts = [];
        let adbInfo = null;
        const loadAdb = async () => {
            if (adbInfo) return adbInfo;
            try {
                adbInfo = await this._adb.list();
            } catch (error) {
                adbInfo = { available: false, devices: [], error: error.message || String(error) };
            }
            return adbInfo;
        };
        const adbHint = () => {
            if (!adbInfo) return '';
            if (!adbInfo.available) return `ADB 不可用: ${adbInfo.error || '未知原因'}`;
            if (!adbInfo.devices.length) return 'ADB 未检测到设备';
            return `ADB 设备: ${adbInfo.devices.map(describeAdbDevice).join('；')}`;
        };
        const failureHint =
            '请确认 AutoLua 已打开“远程开发”开关；模拟器请确认已开启 ADB 调试；或提供正确的设备 IP/主机名。';

        if (requested) {
            const info = await loadAdb();
            if (info.available) {
                const matches = matchAdbDevices(info.devices, requested);
                const usable = matches.filter((device) => device.state === 'device');
                const blocked = matches.filter((device) => device.state !== 'device');
                if (blocked.length) {
                    attempts.push(`ADB 设备不可用: ${blocked.map(describeAdbDevice).join('；')}`);
                }
                if (usable.length > 1) {
                    fail(
                        'DEVICE_AMBIGUOUS',
                        `匹配到多个 ADB 设备: ${usable.map(describeAdbDevice).join('；')}。请说明设备名称、序列号或 IP。`
                    );
                }
                if (usable.length === 1) {
                    try {
                        return await this._connectAdb(usable[0]);
                    } catch (error) {
                        attempts.push(`ADB 本地转发连接 ${usable[0].serial} 失败: ${error.message || error}`);
                    }
                }
            }
            if (looksLikeNetworkAddress(requested)) {
                try {
                    return await this._connectDirect(requested, 5000, 'direct');
                } catch (error) {
                    attempts.push(`WebSocket 直连 ${requested} 失败: ${error.message || error}`);
                }
            } else if (!attempts.length) {
                attempts.push(`未找到匹配的 ADB 设备或有效地址: ${requested}`);
            }
            fail(
                'DEVICE_CONNECT_FAILED',
                `无法连接 AutoLua 设备「${requested}」。已尝试：${attempts.join('；')}。${adbHint()}。${failureHint}`
            );
        }

        if (this.lastDevice) {
            if (this.lastDevice.kind === 'adb') {
                const info = await loadAdb();
                const previous = info.available
                    ? info.devices.find((device) => device.serial === this.lastDevice.serial && device.state === 'device')
                    : null;
                if (previous) {
                    try {
                        return await this._connectAdb(previous, 5000);
                    } catch (error) {
                        attempts.push(`ADB 本地转发连接 ${previous.serial} 失败: ${error.message || error}`);
                    }
                } else {
                    attempts.push(`上次连接的 ADB 设备 ${this.lastDevice.serial} 当前不可用`);
                }
            } else if (this.lastDevice.target && looksLikeNetworkAddress(this.lastDevice.target)) {
                try {
                    return await this._connectDirect(this.lastDevice.target, 3000, 'last');
                } catch (error) {
                    attempts.push(`上次连接的设备 ${this.lastDevice.target} 失败: ${error.message || error}`);
                }
            }
        }

        try {
            return await this._connectDirect('127.0.0.1', 2000, 'loopback');
        } catch (error) {
            attempts.push(`本机回环 127.0.0.1 失败: ${error.message || error}`);
        }

        const info = await loadAdb();
        if (info.available) {
            const usable = info.devices.filter((device) => device.state === 'device');
            const blocked = info.devices.filter((device) => device.state !== 'device');
            if (usable.length === 1) {
                try {
                    return await this._connectAdb(usable[0], 5000);
                } catch (error) {
                    attempts.push(`ADB 本地转发连接 ${usable[0].serial} 失败: ${error.message || error}`);
                }
            } else if (usable.length > 1) {
                fail(
                    'DEVICE_AMBIGUOUS',
                    `检测到多个 ADB 设备: ${usable.map(describeAdbDevice).join('；')}。请提供设备序列号/名称或 IP 以指定要连接哪一个。`
                );
            } else if (blocked.length) {
                attempts.push(`ADB 设备不可用: ${blocked.map(describeAdbDevice).join('；')}`);
            } else {
                attempts.push('ADB 未检测到设备');
            }
        } else {
            attempts.push(`ADB 不可用: ${info.error || '未知原因'}`);
        }

        fail(
            'DEVICE_CONNECT_FAILED',
            `未发现可连接的 AutoLua 设备。已尝试：${attempts.join('；')}。请直接说明设备 IP（例如“连接 192.168.1.100”），或连接模拟器并确认已开启 ADB 调试和 AutoLua 的“远程开发”开关。`
        );
    }

    async _checkRunIdle() {
        if (this.runningProject || this.runningScript) {
            fail('ALREADY_RUNNING', '已有工程或脚本正在运行，请先停止再重新运行');
        }
        if (!this.dev.connected) {
            fail('DEVICE_NOT_CONNECTED', 'AutoLua 设备未连接，请先调用 autolua_device_connect');
        }
        const { dir, name } = this.store.currentOrFail();
        const files = await this.store.listFiles();
        for (const rel of files.files.filter((f) => /\.lua$/i.test(f))) {
            const { content } = await this.store.readText(rel);
            const parsed = parseLua(content);
            if (!parsed.ok) {
                const e = parsed.error || {};
                fail(
                    'LUA_SYNTAX_ERROR',
                    `Lua 语法错误: ${rel}${e.line != null ? ':' + e.line : ''}${e.column != null ? ':' + e.column : ''} ${e.message || ''}`.trim()
                );
            }
        }
        return { dir, name, files: files.files };
    }

    async runProject(scriptMode) {
        const info = await this._checkRunIdle();
        const entry = scriptMode ? 'script.lua' : null;
        if (scriptMode && !info.files.includes('script.lua')) fail('SCRIPT_NOT_FOUND', '当前工程中不存在 script.lua');
        const zip = await this.store.zipProjectDir(info.dir);
        const ok = this.dev.runProject(entry, zip);
        if (!ok) fail('RUN_START_FAILED', scriptMode ? '启动脚本命令发送失败' : '启动工程命令发送失败');
        if (scriptMode) this.runningScript = true;
        else this.runningProject = true;
        return { started: true, mode: scriptMode ? 'script' : 'project', ...(scriptMode ? { entry } : {}) };
    }

    async stopRun(mode) {
        if (!this.dev.connected) fail('DEVICE_NOT_CONNECTED', 'AutoLua 设备未连接');
        const wasRunning = mode === 'script' ? this.runningScript : this.runningProject;
        const sent = mode === 'script' ? this.dev.stopScript() : this.dev.stopProject();
        if (!sent) fail('STOP_SEND_FAILED', mode === 'script' ? '停止脚本命令发送失败' : '停止工程命令发送失败');
        if (mode === 'script') this.runningScript = false;
        else this.runningProject = false;
        return { mode, stopped: true, wasRunning };
    }

    _markDone(mode) {
        if (mode === 'script') this.runningScript = false;
        else this.runningProject = false;
        this._resolveDoneWaiters();
    }

    _resolveDoneWaiters() {
        const waiters = this._doneWaiters;
        this._doneWaiters = [];
        for (const w of waiters) {
            clearTimeout(w.timer);
            w.resolve({ timedOut: false });
        }
    }

    _waitForDone(waitMs) {
        return new Promise((resolve) => {
            const waiter = { resolve, timer: null };
            waiter.timer = setTimeout(() => {
                const index = this._doneWaiters.indexOf(waiter);
                if (index >= 0) this._doneWaiters.splice(index, 1);
                resolve({ timedOut: true });
            }, waitMs);
            this._doneWaiters.push(waiter);
        });
    }

    async logs(args) {
        const waitMsRaw = Number(args.wait_ms ?? 0);
        const waitMs = Number.isFinite(waitMsRaw) ? Math.max(0, Math.min(55000, Math.trunc(waitMsRaw))) : 0;
        if (args.since !== undefined && args.since !== null && !Number.isFinite(Number(args.since))) {
            fail('INVALID_ARGS', 'since 必须是数字序号');
        }
        let waited = false;
        let timedOut = false;
        const runningBefore = this.runningScript || this.runningProject;
        if (waitMs > 0 && runningBefore) {
            waited = true;
            const outcome = await this._waitForDone(waitMs);
            timedOut = outcome.timedOut;
        }
        const entries = this.logBuffer.read({ since: args.since, limit: args.limit });
        const lastSeq = entries.length ? entries[entries.length - 1].seq : this.logBuffer.nextSeq();
        return {
            entries,
            next_since: lastSeq,
            cursor: lastSeq,
            runningScript: this.runningScript,
            runningProject: this.runningProject,
            waited,
            timedOut,
            deviceConnected: this.dev.connected
        };
    }

    async pushProject() {
        const { name, dir } = this.store.currentOrFail();
        if (!this.dev.connected) fail('DEVICE_NOT_CONNECTED', 'AutoLua 设备未连接，请先连接');
        const zip = await this.store.zipProjectDir(dir);
        await this.dev.pushProject(name, zip);
        return { project: name, pushed: true, bytes: zip.byteLength };
    }

    async pullProject(args) {
        if (!this.dev.connected) fail('DEVICE_NOT_CONNECTED', 'AutoLua 设备未连接，请先连接');
        const name = String(args.name ?? '').trim();
        if (!name) fail('INVALID_ARGS', 'name 必须是非空手机工程名');
        const zip = await this.dev.pullProject(name);
        const imported = await this.store.importPulledProject(name, zip);
        return { ...imported, pulledBytes: zip.byteLength };
    }

    async listDeviceProjects() {
        const data = await this.dev.listProjects();
        return { projects: data?.projects || data || [] };
    }

    async appInfo() {
        return this.dev.getAppInfo();
    }

    async screenshot() {
        if (!this.dev.connected) fail('DEVICE_NOT_CONNECTED', 'AutoLua 设备未连接，请先连接');
        const buf = await this.dev.screenshot(30000);
        const mimeType = sniffImageMime(buf);
        if (!mimeType) fail('UNSUPPORTED_IMAGE_FORMAT', '设备截图不是受支持的图片格式');
        this.lastScreenshot = buf;
        this.lastScreenshotAt = Date.now();
        this.colorPoints = [];
        return {
            image: {
                mimeType,
                base64: buf.toString('base64'),
                bytes: buf.byteLength
            },
            capturedAt: this.lastScreenshotAt
        };
    }

    async saveScreenshot(args) {
        if (!this.lastScreenshot) fail('NO_SCREENSHOT', '请先调用 autolua_screenshot 获取设备截图');
        this.store.currentOrFail();
        const rel = args.path !== undefined ? String(args.path) : `screenshot-${Date.now()}.png`;
        const info = await this.store.writeScreenshot(rel, this.lastScreenshot, args.overwrite === true);
        return { ...info, source: 'device' };
    }

    async colorPick(args) {
        if (!this.lastScreenshot) fail('NO_SCREENSHOT', '请先调用 autolua_screenshot 获取设备截图，再取色');
        const x = Number(args.x);
        const y = Number(args.y);
        if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0) {
            fail('INVALID_ARGS', 'x、y 必须是非负整数');
        }
        let decoded;
        try {
            decoded = decodePng(this.lastScreenshot);
        } catch (e) {
            fail('COLOR_SAMPLE_UNAVAILABLE', `当前截图无法解码为 PNG: ${e.message || e}`);
        }
        if (x >= decoded.width || y >= decoded.height) {
            fail('COORD_OUT_OF_BOUNDS', `坐标超出截图范围: (${x}, ${y})，图片为 ${decoded.width}x${decoded.height}`);
        }
        const i = (y * decoded.width + x) * 4;
        const r = decoded.data[i];
        const g = decoded.data[i + 1];
        const b = decoded.data[i + 2];
        const hex = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0').toUpperCase()).join('');
        const point = { x, y, r, g, b, hex, rgb: hex.slice(1), checked: true };
        const existing = this.colorPoints.findIndex((p) => p.x === x && p.y === y);
        if (existing >= 0) this.colorPoints[existing] = point;
        else this.colorPoints.push(point);
        return { ...point, width: decoded.width, height: decoded.height, points_count: this.colorPoints.length };
    }

    async colorCommand(args) {
        if (!this.colorPoints.length) fail('NO_COLOR_POINTS', '当前没有取色点，请先调用 autolua_screenshot 和 autolua_color_pick');
        const modes = new Set(['CmpColorEx', 'CmpColor', 'FindMultiColor', 'FindColor']);
        const mode = args.mode === undefined ? 'CmpColorEx' : String(args.mode);
        if (!modes.has(mode)) fail('INVALID_ARGS', `不支持的取色命令模式: ${mode}`);
        const simNumber = args.sim === undefined ? 0.9 : Number(args.sim);
        if (!Number.isFinite(simNumber)) fail('INVALID_ARGS', 'sim 必须是数字');
        const command = buildColorCommand(mode, this.colorPoints, String(simNumber));
        return {
            mode,
            sim: simNumber,
            command,
            points_count: this.colorPoints.length,
            points: this.colorPoints.map((p) => ({ x: p.x, y: p.y, rgb: p.rgb, hex: p.hex }))
        };
    }

    colorClear() {
        const cleared = this.colorPoints.length;
        this.colorPoints = [];
        return { cleared };
    }
}