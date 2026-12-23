// Direct client for the AutoLua device-side DevServer WebSocket protocol
// (ports 8080-8085). This is the headless replacement for WebEditor's
// ConnectionService + DeviceService.
import { EventEmitter } from 'node:events';
import { WebSocket } from './vendor/ws/wrapper.mjs';

export class DevServerClient extends EventEmitter {
    constructor(options = {}) {
        super();
        this._ports = Array.isArray(options.ports) && options.ports.length
            ? options.ports.map(Number).filter((n) => Number.isInteger(n) && n > 0)
            : [8080, 8081, 8082, 8083, 8084, 8085];
        if (!this._ports.length) this._ports = [8080, 8081, 8082, 8083, 8084, 8085];
        this._ws = null;
        this._connected = false;
        this._ip = '';
        this._pending = new Map();
        this._binaryWaiters = [];
        this._connectSockets = new Set();
        this._connecting = null;
        this._cancelConnect = null;
        this._connectId = 0;
    }

    get connected() {
        return this._connected;
    }

    get ip() {
        return this._ip;
    }

    get ports() {
        return [...this._ports];
    }

    setPorts(ports) {
        this._ports =
            Array.isArray(ports) && ports.length
                ? ports.map(Number).filter((n) => Number.isInteger(n) && n > 0)
                : [8080, 8081, 8082, 8083, 8084, 8085];
        if (!this._ports.length) this._ports = [8080, 8081, 8082, 8083, 8084, 8085];
    }

    disconnect() {
        this._connectId++;
        const cancelConnect = this._cancelConnect;
        this._cancelConnect = null;
        if (cancelConnect) cancelConnect(new Error('设备连接已取消'));
        for (const socket of this._connectSockets) {
            try {
                socket.terminate();
            } catch (_) {}
        }
        this._connectSockets.clear();
        const ws = this._ws;
        this._ws = null;
        this._connected = false;
        this._rejectAll(new Error('设备连接已断开'));
        if (ws) {
            try {
                ws.close(1000);
            } catch (_) {}
        }
        this.emit('disconnected');
    }

    _rejectAll(err) {
        for (const [cmd, entries] of this._pending) {
            for (const entry of entries) {
                clearTimeout(entry.timer);
                entry.reject(err);
            }
            this._pending.delete(cmd);
        }
        for (const waiter of this._binaryWaiters) {
            clearTimeout(waiter.timer);
            waiter.reject(err);
        }
        this._binaryWaiters = [];
    }

    _connectOne(ip, port, timeoutMs) {
        return new Promise((resolve, reject) => {
            const ws = new WebSocket(`ws://${ip}:${port}`, { handshakeTimeout: timeoutMs });
            this._connectSockets.add(ws);
            let settled = false;
            const finish = (err) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                this._connectSockets.delete(ws);
                if (err) {
                    try {
                        ws.terminate();
                    } catch (_) {}
                    reject(err);
                } else {
                    resolve(ws);
                }
            };
            const timer = setTimeout(() => finish(new Error(`连接端口 ${port} 超时`)), timeoutMs + 250);
            ws.on('open', () => finish());
            ws.on('error', (e) => finish(e));
            ws.on('close', () => finish(new Error('连接已关闭')));
        });
    }

    connect(ip, timeoutMs = 5000, ports = this._ports) {
        const host = String(ip ?? '').trim();
        if (!host) return Promise.reject(new Error('缺少设备地址'));
        if (!/^[A-Za-z0-9][A-Za-z0-9.-]*$/.test(host)) {
            return Promise.reject(new Error(`设备地址格式不正确: ${host}`));
        }
        if (this._connected) return Promise.resolve({ connected: true, alreadyConnected: true, ip: this._ip });
        if (this._connecting) return this._connecting;
        const cid = ++this._connectId;
        this._connecting = new Promise((resolve, reject) => {
            const targets = Array.isArray(ports) && ports.length ? ports : this._ports;
            const socks = [];
            let remaining = targets.length;
            let settled = false;
            let cancelConnect = null;
            const finish = (err, ws) => {
                if (settled) return;
                settled = true;
                if (this._cancelConnect === cancelConnect) this._cancelConnect = null;
                if (err) {
                    this._connecting = null;
                    reject(err);
                    return;
                }
                if (cid !== this._connectId) {
                    try {
                        ws.terminate();
                    } catch (_) {}
                    this._connecting = null;
                    reject(new Error('设备连接已取消'));
                    return;
                }
                for (const other of socks) {
                    if (other !== ws) {
                        try {
                            other.removeAllListeners();
                            other.terminate();
                        } catch (_) {}
                    }
                }
                this._ws = ws;
                this._connected = true;
                this._ip = host;
                this._connecting = null;
                this._install(ws);
                resolve({ connected: true, alreadyConnected: false, ip: host });
            };
            cancelConnect = (err) => finish(err || new Error('设备连接已取消'));
            this._cancelConnect = cancelConnect;
            for (const port of targets) {
                const p = this._connectOne(host, port, timeoutMs);
                p.then(
                    (ws) => {
                        if (settled || cid !== this._connectId) {
                            try {
                                ws.terminate();
                            } catch (_) {}
                            if (!settled) finish(new Error('设备连接已取消'));
                            return;
                        }
                        socks.push(ws);
                        finish(null, ws);
                    },
                    () => {
                        remaining--;
                        if (remaining === 0) finish(new Error(`连接设备超时: ${host}`));
                    }
                );
            }
        });
        return this._connecting;
    }

    _install(ws) {
        ws.on('message', (data, isBinary) => {
            if (isBinary) {
                const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
                this._resolveBinary(buf);
                this.emit('binary', buf);
                return;
            }
            const text = Buffer.isBuffer(data) ? data.toString('utf8') : String(data);
            this._handleText(text);
        });
        ws.on('close', () => {
            if (this._ws !== ws) return;
            this._ws = null;
            this._connected = false;
            this._rejectAll(new Error('设备连接已断开'));
            this.emit('disconnected');
        });
        ws.on('error', () => {});
    }

    _handleText(text) {
        if (!text) return;
        if (text === '[scriptDone]') {
            this.emit('scriptDone');
            this.emit('done', 'script');
            return;
        }
        if (text === '[projectDone]') {
            this.emit('projectDone');
            this.emit('done', 'project');
            return;
        }
        if (text.startsWith('[lua]')) {
            this.emit('log', { source: 'lua', text: text.slice(5) });
            return;
        }
        if (text.startsWith('[srv]')) {
            this.emit('log', { source: 'srv', text: text.slice(5) });
            return;
        }
        if (text.startsWith('[error]')) {
            const msg = text.slice(7);
            this.emit('log', { source: 'error', text: msg });
            if (this._binaryWaiters.length) {
                const err = new Error(msg || '设备返回错误');
                this._rejectBinary(err);
            }
            return;
        }
        try {
            const obj = JSON.parse(text);
            if (obj && typeof obj.code === 'number') {
                if (obj.msg) this.emit('log', { source: obj.code === 0 ? 'host' : 'error', text: obj.msg });
                const entries = this._pending.get(obj.cmd) || [];
                const entry = entries.shift();
                if (entries.length) this._pending.set(obj.cmd, entries);
                else this._pending.delete(obj.cmd);
                if (entry) {
                    clearTimeout(entry.timer);
                    if (obj.code !== 0) {
                        const err = new Error(obj.msg || `设备命令失败: ${obj.cmd}`);
                        err.code = 'DEVICE_COMMAND_FAILED';
                        entry.reject(err);
                    } else {
                        entry.resolve(obj.data);
                    }
                }
                this.emit('response', obj);
                return;
            }
        } catch (_) {}
        this.emit('log', { source: 'device', text });
    }

    _rejectBinary(err) {
        for (const waiter of this._binaryWaiters) {
            clearTimeout(waiter.timer);
            waiter.reject(err);
        }
        this._binaryWaiters = [];
    }

    _resolveBinary(buf) {
        const waiter = this._binaryWaiters.shift();
        if (!waiter) return;
        clearTimeout(waiter.timer);
        waiter.resolve(buf);
    }

    _waitForBinary(timeoutMs = 30000) {
        let waiter;
        const promise = new Promise((resolve, reject) => {
            waiter = { resolve, reject, timer: null };
            waiter.timer = setTimeout(() => {
                const index = this._binaryWaiters.indexOf(waiter);
                if (index >= 0) this._binaryWaiters.splice(index, 1);
                reject(new Error('等待设备二进制响应超时'));
            }, timeoutMs);
            this._binaryWaiters.push(waiter);
        });
        promise.cancel = () => {
            const index = this._binaryWaiters.indexOf(waiter);
            if (index >= 0) this._binaryWaiters.splice(index, 1);
            clearTimeout(waiter.timer);
            waiter.timer = null;
        };
        return promise;
    }

    _removePendingEntry(cmd, entry) {
        const entries = this._pending.get(cmd) || [];
        const index = entries.indexOf(entry);
        if (index >= 0) entries.splice(index, 1);
        if (entries.length) this._pending.set(cmd, entries);
        else this._pending.delete(cmd);
    }

    request(cmd, args = [], timeoutMs = 15000) {
        if (!this._connected || !this._ws) return Promise.reject(new Error('AutoLua 设备未连接'));
        let entry;
        const promise = new Promise((resolve, reject) => {
            entry = { resolve, reject, timer: null };
            entry.timer = setTimeout(() => {
                this._removePendingEntry(cmd, entry);
                reject(new Error(`设备命令超时: ${cmd}`));
            }, timeoutMs);
            const entries = this._pending.get(cmd) || [];
            entries.push(entry);
            this._pending.set(cmd, entries);
            if (!this.send(JSON.stringify(args.length ? { cmd, args } : { cmd }))) {
                clearTimeout(entry.timer);
                this._removePendingEntry(cmd, entry);
                reject(new Error(`无法发送设备命令: ${cmd}`));
            }
        });
        promise.cancel = () => {
            clearTimeout(entry.timer);
            entry.timer = null;
            this._removePendingEntry(cmd, entry);
        };
        return promise;
    }

    send(text) {
        if (!this._ws || !this._connected) return false;
        try {
            this._ws.send(text);
            return true;
        } catch (_) {
            return false;
        }
    }

    sendBinary(buf) {
        if (!this._ws || !this._connected) return false;
        try {
            this._ws.send(buf);
            return true;
        } catch (_) {
            return false;
        }
    }

    getAppInfo() {
        return this.request('getAppInfo');
    }

    listProjects() {
        return this.request('listProjects');
    }

    async pushProject(name, zipBuffer) {
        if (!this._connected || !this._ws) throw new Error('AutoLua 设备未连接');
        const promise = this.request('pushProject', [name], 30000);
        if (!this.sendBinary(zipBuffer)) {
            promise.cancel?.();
            throw new Error('无法发送工程数据');
        }
        return promise;
    }

    async pullProject(name) {
        const bin = this._waitForBinary(30000);
        const resp = this.request('pullProject', [name], 30000);
        try {
            const [zip] = await Promise.all([bin, resp]);
            return zip;
        } catch (e) {
            bin.cancel?.();
            resp.cancel?.();
            // Avoid unhandled rejection / leak if the other promise fails later.
            bin.catch(() => {});
            resp.catch(() => {});
            throw e;
        }
    }

    async screenshot(timeoutMs = 30000) {
        const bin = this._waitForBinary(timeoutMs);
        if (!this.send('[screenShot]')) {
            bin.catch(() => {});
            this._rejectBinary(new Error('无法发送截图命令'));
        }
        return bin;
    }

    runProject(entryScript, zipBuffer) {
        if (!this.send(entryScript ? '[runScript]' : '[runProject]')) return false;
        return this.sendBinary(zipBuffer);
    }

    stopProject() {
        return this.send('[stopProject]');
    }

    stopScript() {
        return this.send('[stopScript]');
    }
}