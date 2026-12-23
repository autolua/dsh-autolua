import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { WebSocketServer } from '../vendor/ws/wrapper.mjs';
import { HeadlessService } from '../service.js';

const root = await mkdtemp(path.join(os.tmpdir(), 'autolua-dev-'));
const png = await readFile(new URL('./fixtures/red.png', import.meta.url));
const server = new WebSocketServer({ host: '127.0.0.1', port: 0 });
await new Promise((resolve) => server.once('listening', resolve));
const port = server.address().port;
const pushed = [];
let runStarted = 0;

server.on('connection', (ws) => {
    let pendingPush = null;
    ws.on('message', async (data, isBinary) => {
        if (isBinary) {
            if (pendingPush) {
                pushed.push({ name: pendingPush, data: Buffer.from(data) });
                pendingPush = null;
                ws.send(JSON.stringify({ code: 0, cmd: 'pushProject', msg: '推送完成' }));
                return;
            }
            if (runStarted) {
                const isScript = runStarted === 2;
                setTimeout(() => {
                    ws.send(`[lua]hello ${isScript ? 'script' : 'project'}`);
                    ws.send(isScript ? '[scriptDone]' : '[projectDone]');
                }, 30);
            }
            return;
        }
        const text = Buffer.isBuffer(data) ? data.toString('utf8') : String(data);
        if (text === '[runProject]' || text === '[runScript]') {
            runStarted = text === '[runScript]' ? 2 : 1;
            return;
        }
        if (text === '[stopProject]' || text === '[stopScript]') {
            ws.send(text === '[stopScript]' ? '[scriptDone]' : '[projectDone]');
            return;
        }
        if (text === '[screenShot]') {
            ws.send(png, { binary: true });
            return;
        }
        let obj;
        try {
            obj = JSON.parse(text);
        } catch (_) {
            return;
        }
        if (!obj || !obj.cmd) return;
        if (obj.cmd === 'getAppInfo') {
            ws.send(JSON.stringify({ code: 0, cmd: 'getAppInfo', msg: 'ok', data: { pkg: 'com.autolua.editor', version: 'test' } }));
        } else if (obj.cmd === 'listProjects') {
            ws.send(JSON.stringify({ code: 0, cmd: 'listProjects', msg: 'ok', data: { projects: [{ name: 'RemoteDemo' }] } }));
        } else if (obj.cmd === 'pushProject') {
            pendingPush = obj.args?.[0] || '';
        } else if (obj.cmd === 'pullProject') {
            const zip = await svc.store.zipProjectDir(svc.store.current.dir);
            ws.send(zip, { binary: true });
            ws.send(JSON.stringify({ code: 0, cmd: 'pullProject', msg: '拉取完成' }));
        }
    });
});

const svc = new HeadlessService({ projectsRoot: root, devPorts: [port] });
try {
    await svc.callTool('autolua_create_project', { name: 'demo' });
    await svc.callTool('autolua_write_file', { path: 'script.lua', content: 'print("hello")\n' });
    await svc.callTool('autolua_write_file', { path: 'main.lua', content: 'print("main")\n' });
    await svc.callTool('autolua_write_file', { path: 'init.lua', content: 'app_name = "demo"\npackage_name = "com.demo.demo"\n' });

    const connected = await svc.callTool('autolua_device_connect', {});
    assert.equal(connected.connected, true);
    assert.equal(connected.via, 'loopback');
    assert.equal(connected.ip, '127.0.0.1');
    const status = await svc.callTool('autolua_status', {});
    assert.equal(status.deviceConnected, true);

    const info = await svc.callTool('autolua_app_info', {});
    assert.equal(info.pkg, 'com.autolua.editor');
    const list = await svc.callTool('autolua_list_device_projects', {});
    assert.equal(list.projects[0].name, 'RemoteDemo');

    const push = await svc.callTool('autolua_push_project', {});
    assert.equal(push.pushed, true);
    assert.equal(pushed[0].name, 'demo');

    const pulled = await svc.callTool('autolua_pull_project', { name: 'remoteDemo' });
    assert.equal(pulled.project, 'remoteDemo');
    assert.ok(pulled.files.includes('init.lua'));

    const run = await svc.callTool('autolua_run_project', {});
    assert.equal(run.started, true);
    assert.equal(run.mode, 'project');
    const logs = await svc.callTool('autolua_logs', { wait_ms: 1000, since: 0 });
    assert.equal(logs.waited, true);
    assert.equal(logs.timedOut, false);
    assert.ok(logs.entries.some((e) => e.text.includes('hello project')));
    assert.equal(logs.runningProject, false);

    const shot = await svc.callTool('autolua_screenshot', {});
    assert.equal(shot.image.mimeType, 'image/png');
    assert.ok(shot.image.bytes > 0);
    const pixel = await svc.callTool('autolua_color_pick', { x: 0, y: 0 });
    assert.deepEqual(pixel.rgb, 'FF0000');
    assert.equal(pixel.width, 4);
    assert.equal(pixel.height, 4);
    const command = await svc.callTool('autolua_color_command', { mode: 'CmpColorEx', sim: 0.9 });
    assert.ok(command.command.includes('0|0|FF0000'));
    const saved = await svc.callTool('autolua_save_screenshot', { path: 'shot.png' });
    assert.equal(saved.path, 'shot.png');

    await svc.callTool('autolua_run_project', {});
    const stopped = await svc.callTool('autolua_stop_project', {});
    assert.equal(stopped.stopped, true);
    assert.equal(stopped.wasRunning, true);

    svc.dev.disconnect();
    const reconnected = await svc.callTool('autolua_device_connect', {});
    assert.equal(reconnected.connected, true);
    assert.equal(reconnected.via, 'last');
    assert.equal(reconnected.ip, '127.0.0.1');

    svc.dev.disconnect();
    const explicit = await svc.callTool('autolua_device_connect', { ip: '127.0.0.1' });
    assert.equal(explicit.connected, true);
    assert.equal(explicit.via, 'direct');

    console.log('AutoLua headless DevServer mock E2E tests passed');
} finally {
    svc.dispose();
    await new Promise((resolve) => server.close(resolve));
    await rm(root, { recursive: true, force: true });
}