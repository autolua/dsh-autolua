import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { WebSocketServer } from '../vendor/ws/wrapper.mjs';
import { parseAdbDevices, matchAdbDevices } from '../adb.js';
import { HeadlessService } from '../service.js';

const parsed = parseAdbDevices(
    'List of devices attached\ntest-serial-1\tdevice product:first model:Test_Phone device:first\n' +
        'test-serial-2\tunauthorized product:second model:Test_Phone device:second\n'
);
assert.equal(parsed.length, 2);
assert.equal(parsed[0].serial, 'test-serial-1');
assert.equal(parsed[0].model, 'Test Phone');
assert.equal(parsed[1].state, 'unauthorized');
assert.equal(matchAdbDevices(parsed, 'test-serial-1').length, 1);
assert.equal(matchAdbDevices(parsed, 'Test Phone').length, 2);

const root = await mkdtemp(path.join(os.tmpdir(), 'autolua-adb-'));
const server = new WebSocketServer({ host: '127.0.0.1', port: 0 });
await new Promise((resolve) => server.once('listening', resolve));
const serverPort = server.address().port;
let connections = 0;
server.on('connection', (ws) => {
    connections++;
});

const emulator = { serial: 'test-serial-1', state: 'device', model: 'Test Phone', product: 'first', device: 'first' };
const closedPort = await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
        const port = probe.address().port;
        probe.close(() => resolve(port));
    });
});
const forwardCalls = [];
const removeCalls = [];
let devices = [emulator];
const fakeAdb = {
    list: async () => ({ available: true, devices }),
    forward: async (serial, remotePorts) => {
        forwardCalls.push({ serial, remotePorts: [...remotePorts] });
        return [serverPort];
    },
    remove: async (serial, locals) => {
        removeCalls.push({ serial, locals: [...locals] });
    }
};

const svc = new HeadlessService({ adb: fakeAdb, devPorts: [closedPort] });
try {
    const auto = await svc.callTool('autolua_device_connect', {});
    assert.equal(auto.connected, true);
    assert.equal(auto.via, 'adb');
    assert.equal(auto.serial, 'test-serial-1');
    assert.deepEqual(forwardCalls[0], {
        serial: 'test-serial-1',
        remotePorts: [closedPort]
    });
    assert.equal(connections, 1);
    assert.equal((await svc.status()).deviceTarget, 'test-serial-1');

    svc.dev.disconnect();
    await svc._adbCleanup;
    assert.ok(removeCalls.some((call) => call.serial === 'test-serial-1' && call.locals.includes(serverPort)));

    const bySerial = await svc.callTool('autolua_device_connect', { ip: 'test-serial-1' });
    assert.equal(bySerial.connected, true);
    assert.equal(bySerial.via, 'adb');

    svc.dev.disconnect();
    await svc._adbCleanup;
    const byModel = await svc.callTool('autolua_device_connect', { ip: 'Test Phone' });
    assert.equal(byModel.connected, true);
    assert.equal(byModel.via, 'adb');
    assert.equal(connections, 3);
} finally {
    svc.dispose();
    await svc._adbCleanup;
    await new Promise((resolve) => server.close(resolve));
    await rm(root, { recursive: true, force: true });
}

const ambiguous = new HeadlessService({
    adb: {
        list: async () => ({
            available: true,
            devices: [
                emulator,
                { serial: 'test-serial-2', state: 'device', model: 'Test Phone 2', product: 'second', device: 'second' }
            ]
        }),
        forward: async () => {
            throw new Error('should not forward when ambiguous');
        },
        remove: async () => {}
    }
});
try {
    await assert.rejects(
        () => ambiguous.callTool('autolua_device_connect', { ip: 'Test Phone' }),
        (error) => error.code === 'DEVICE_AMBIGUOUS' && error.message.includes('test-serial-1')
    );
} finally {
    ambiguous.dispose();
}

console.log('AutoLua ADB local-forwarding and device selection tests passed');
