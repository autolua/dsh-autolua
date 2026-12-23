import assert from 'node:assert/strict';
import net from 'node:net';
import { DevServerClient } from '../devserver.js';

const sockets = new Set();
const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const client = new DevServerClient({ ports: [port] });

try {
    const started = Date.now();
    const pending = client.connect('127.0.0.1', 5000, [port]);
    await new Promise((resolve) => setImmediate(resolve));
    client.disconnect();
    await assert.rejects(pending, (error) => /取消/.test(error.message));
    assert.ok(Date.now() - started < 2000, 'disconnect should cancel a pending connect promptly');
    assert.equal(client.connected, false);
    assert.equal(client._connecting, null);
    assert.equal(client._connectSockets.size, 0);
    console.log('AutoLua DevServer disconnect-during-connect test passed');
} finally {
    client.disconnect();
    for (const socket of sockets) socket.destroy();
    await new Promise((resolve) => server.close(resolve));
}
