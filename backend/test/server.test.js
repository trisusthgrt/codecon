const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtemp, rmdir, unlink, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { io: connect } = require('socket.io-client');
const { createServer } = require('../server');
const EVENTS = require('../src/rooms/events');

const receive = (socket, event) => once(socket, event, { signal: AbortSignal.timeout(3000) });

async function startFixture(t, options) {
    const { server, io } = createServer(options);
    const clients = [];
    t.after(async () => {
        for (const client of clients) client.close();
        await new Promise((resolve) => io.close(resolve));
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = `http://127.0.0.1:${server.address().port}`;

    return {
        url,
        async client() {
            const socket = connect(url, { transports: ['websocket'], reconnection: false });
            clients.push(socket);
            await receive(socket, 'connect');
            return socket;
        },
    };
}

async function join(socket, roomId, username, language, code) {
    const joined = receive(socket, EVENTS.JOINED);
    socket.emit(EVENTS.JOIN, { roomId, username, language, code });
    const [result] = await joined;
    return result;
}

test('serves health checks and editor links while missing assets return 404', async (t) => {
    const buildDir = await mkdtemp(path.join(tmpdir(), 'codecon-test-'));
    const index = path.join(buildDir, 'index.html');
    await writeFile(index, '<title>CodeCon fixture</title>');
    t.after(async () => {
        await unlink(index);
        await rmdir(buildDir);
    });
    const { url } = await startFixture(t, { frontendBuildDir: buildDir });

    const health = await fetch(`${url}/healthz`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'ok' });
    const editor = await fetch(`${url}/editor/test-room`);
    assert.match(await editor.text(), /CodeCon fixture/);
    const missingAsset = await fetch(`${url}/static/js/missing.js`);
    assert.equal(missingAsset.status, 404);
});

test('synchronizes active languages and restores drafts for existing and late peers', async (t) => {
    const fixture = await startFixture(t);
    const first = await fixture.client();
    const second = await fixture.client();
    await join(first, 'workspace', 'First', 'rust', 'first draft');
    const joined = await join(second, 'workspace', 'Second', 'javascript', 'ignored starter');
    assert.deepEqual(joined.document, { language: 'rust', code: 'first draft' });

    const updates = Promise.all([receive(first, EVENTS.CODE_CHANGE), receive(second, EVENTS.CODE_CHANGE)]);
    second.emit(EVENTS.CODE_CHANGE, { roomId: 'workspace', language: 'sql', code: 'SELECT 1;', selectLanguage: true });
    const [firstChanged, secondChanged] = await updates;
    assert.deepEqual(firstChanged, [{ language: 'sql', code: 'SELECT 1;' }]);
    assert.deepEqual(secondChanged, firstChanged);

    const edited = receive(first, EVENTS.CODE_CHANGE);
    second.emit(EVENTS.CODE_CHANGE, { roomId: 'workspace', language: 'sql', code: '' });
    assert.deepEqual(await edited, [{ language: 'sql', code: '' }]);
    const restored = receive(first, EVENTS.CODE_CHANGE);
    second.emit(EVENTS.CODE_CHANGE, { roomId: 'workspace', language: 'rust', code: 'other starter', selectLanguage: true });
    assert.deepEqual(await restored, [{ language: 'rust', code: 'first draft' }]);

    const third = await fixture.client();
    const late = await join(third, 'workspace', 'Third', 'sql', 'another starter');
    assert.deepEqual(late.document, { language: 'rust', code: 'first draft' });
    assert.equal(late.clients.length, 3);

    const restoredEmpty = receive(third, EVENTS.CODE_CHANGE);
    second.emit(EVENTS.CODE_CHANGE, { roomId: 'workspace', language: 'sql', code: 'ignored', selectLanguage: true });
    assert.deepEqual(await restoredEmpty, [{ language: 'sql', code: '' }]);
});

test('rejects malformed events and prevents a socket from changing another room', async (t) => {
    const fixture = await startFixture(t);
    const first = await fixture.client();
    const peer = await fixture.client();
    const other = await fixture.client();
    await join(first, 'workspace', 'First', 'go', 'original');
    await join(peer, 'workspace', 'Peer');
    await join(other, 'other', 'Other');

    const nextUpdate = receive(peer, EVENTS.CODE_CHANGE);
    other.emit(EVENTS.JOIN, null);
    other.emit(EVENTS.CODE_CHANGE, null);
    other.emit(EVENTS.CODE_CHANGE, { roomId: 'workspace', language: 'go', code: 'foreign update' });
    other.emit(EVENTS.SYNC_CODE, { socketId: peer.id, code: 'foreign sync' });
    await join(other, 'other', 'Other');

    first.emit(EVENTS.SYNC_CODE, { socketId: peer.id, code: 'same-room sync' });
    assert.deepEqual(await nextUpdate, [{ code: 'same-room sync' }]);
    const newPeer = await fixture.client();
    const joined = await join(newPeer, 'workspace', 'New peer');
    assert.deepEqual(joined.document, { language: 'go', code: 'original' });
});
