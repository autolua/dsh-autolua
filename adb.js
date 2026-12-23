// ADB discovery and local port forwarding for AutoLua devices, primarily
// emulators. After forwarding, the AutoLua DevServer is reached through the
// same WebSocket client at 127.0.0.1, matching the manual flow documented by
// AutoLua: adb forward tcp:8080 tcp:8080 / tcp:8081 tcp:8081, then connect
// the editor to 127.0.0.1.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import path from 'node:path';

const execFileAsync = promisify(execFile);
let cachedAdb;

function adbNames() {
    return process.platform === 'win32' ? ['adb.exe', 'adb'] : ['adb'];
}

function adbCandidates() {
    const names = adbNames();
    const candidates = [];
    if (process.env.ADB) candidates.push(process.env.ADB);
    for (const root of [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT]) {
        if (!root) continue;
        for (const name of names) candidates.push(path.join(root, 'platform-tools', name));
    }
    const home = os.homedir();
    candidates.push(
        path.join(home, 'AppData', 'Local', 'Android', 'Sdk', 'platform-tools', 'adb.exe'),
        path.join(home, 'Android', 'Sdk', 'platform-tools', 'adb'),
        '/usr/local/bin/adb',
        '/usr/bin/adb',
        ...names
    );
    return [...new Set(candidates)];
}

async function runAdb(command, args, timeout = 4000) {
    const result = await execFileAsync(command, args, {
        timeout,
        windowsHide: true,
        maxBuffer: 1024 * 1024,
        encoding: 'utf8'
    });
    return { stdout: result.stdout || '', stderr: result.stderr || '' };
}

export async function findAdb() {
    if (cachedAdb !== undefined) return cachedAdb;
    for (const candidate of adbCandidates()) {
        try {
            await runAdb(candidate, ['version'], 2000);
            cachedAdb = candidate;
            return candidate;
        } catch (_) {}
    }
    cachedAdb = null;
    return null;
}

export function parseAdbDevices(output) {
    const devices = [];
    for (const rawLine of String(output || '').split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || /^List of devices/i.test(line) || line.startsWith('*') || /^adb /i.test(line)) continue;
        const parts = line.split(/\s+/);
        if (parts.length < 2) continue;
        const [serial, rawState, ...rest] = parts;
        const knownStates = ['device', 'offline', 'unauthorized', 'recovery', 'sideload', 'bootloader', 'connecting', 'authorizing', 'no'];
        if (!knownStates.includes(rawState)) continue;
        const props = {};
        for (const token of rest) {
            const at = token.indexOf(':');
            if (at > 0) props[token.slice(0, at)] = token.slice(at + 1);
        }
        devices.push({
            serial,
            state: rawState === 'no' ? 'no permissions' : rawState,
            model: String(props.model || '').replace(/_/g, ' '),
            product: props.product || '',
            device: props.device || ''
        });
    }
    return devices;
}

export async function listAdbDevices() {
    const adb = await findAdb();
    if (!adb) return { available: false, devices: [], error: '未找到 adb 命令' };
    try {
        const { stdout } = await runAdb(adb, ['devices', '-l'], 4000);
        return { available: true, adb, devices: parseAdbDevices(stdout) };
    } catch (error) {
        return { available: false, adb, devices: [], error: error.message || String(error) };
    }
}

export function matchAdbDevices(devices, target) {
    const wanted = normalize(target);
    if (!wanted) return [];
    return (devices || []).filter((device) => {
        const fields = [device.serial, device.model, device.product, device.device]
            .map(normalize)
            .filter(Boolean);
        return fields.some((field) => field === wanted || field.includes(wanted) || wanted.includes(field));
    });
}

function normalize(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[_\-\s]+/g, ' ')
        .trim();
}

async function addForward(adb, serial, local, remote) {
    if (local > 0) {
        await runAdb(adb, ['-s', serial, 'forward', `tcp:${local}`, `tcp:${remote}`], 4000);
        return local;
    }
    const { stdout } = await runAdb(adb, ['-s', serial, 'forward', 'tcp:0', `tcp:${remote}`], 4000);
    const match = stdout.trim().match(/(\d+)\s*$/m);
    if (!match) throw new Error('adb forward 未返回本地端口');
    return Number(match[1]);
}

/**
 * Forward the AutoLua device ports to the same local ports first (tcp:8080 to
 * tcp:8080, tcp:8081 to tcp:8081, ...), as documented for emulator local
 * connections. If a local port is already occupied, fall back to an
 * ephemeral local port for that device port.
 * @returns the local ports that now forward to the device.
 */
export async function forwardAdbPorts(serial, remotePorts) {
    const adb = await findAdb();
    if (!adb) throw new Error('未找到 adb 命令');
    const locals = [];
    let lastError = null;
    for (const remote of remotePorts) {
        try {
            locals.push(await addForward(adb, serial, Number(remote), remote));
            continue;
        } catch (error) {
            lastError = error;
        }
        try {
            locals.push(await addForward(adb, serial, 0, remote));
        } catch (error) {
            lastError = error;
        }
    }
    if (!locals.length) {
        throw new Error(`ADB 端口转发失败: ${lastError ? lastError.message || lastError : '未知错误'}`);
    }
    return locals;
}

export async function removeAdbForwards(serial, locals) {
    const adb = await findAdb();
    if (!adb) return;
    for (const local of locals) {
        try {
            await runAdb(adb, ['-s', serial, 'forward', '--remove', `tcp:${local}`], 2500);
        } catch (_) {}
    }
}
