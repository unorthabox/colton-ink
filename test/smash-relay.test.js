// Runs against relay/local.mjs, or against a running Worker with RELAY=http://localhost:8788
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { startRelay } from '../relay/local.mjs';

const local = process.env.RELAY ? null : await startRelay({ port: 0, grace: 300 });
const http = process.env.RELAY || `http://localhost:${local.port}`;
after(() => { local?.wss.clients.forEach((c) => c.terminate()); local?.server.close(); });

function open(query) {
  const ws = new WebSocket(`${http.replace('http', 'ws')}/super-smashed-bros/ws?${new URLSearchParams(query)}`, { origin: http });
  const got = [], waits = [];
  ws.on('message', (d) => { const m = String(d) === 'pong' ? 'pong' : JSON.parse(d); const w = waits.shift(); if (w) w(m); else got.push(m); });
  return {
    ws, closed: new Promise((r) => ws.on('close', (code) => r(code))),
    send: (o) => ws.send(typeof o === 'string' ? o : JSON.stringify(o)),
    next: () => (got.length ? Promise.resolve(got.shift()) : Promise.race([new Promise((r) => waits.push(r)), new Promise((_, r) => setTimeout(() => r(new Error('no message')), 4000).unref())])),
  };
}
const A = 'a'.repeat(24), B = 'b'.repeat(24);

test('messages reach the right people and nobody else', async () => {
  const host = open({ role: 'host' }), room = await host.next();
  assert.match(room.code, /^\d{4}$/);
  const a = open({ role: 'player', code: room.code, pid: A });
  assert.deepEqual(await a.next(), { t: 'host', up: true });
  assert.deepEqual(await host.next(), { t: 'join', pid: A });
  const b = open({ role: 'player', code: room.code, pid: B });
  await b.next(); await host.next();
  a.send({ hello: 'Al' });
  assert.deepEqual(await host.next(), { t: 'm', pid: A, d: { hello: 'Al' } });
  host.send({ to: B, d: 'just b' }); host.send({ to: '*', d: 'both' });
  assert.deepEqual(await a.next(), { d: 'both' });
  assert.deepEqual(await b.next(), { d: 'just b' });
  a.send('ping'); assert.equal(await a.next(), 'pong');

  // same phone again: the old tab is replaced and the TV is not told it left
  const a2 = open({ role: 'player', code: room.code, pid: A });
  await a2.next();
  assert.equal(await a.closed, 4000);
  assert.deepEqual(await host.next(), { t: 'join', pid: A });
  b.ws.close();
  assert.deepEqual(await host.next(), { t: 'leave', pid: B });

  // TV reload: same code back, phones are told
  host.ws.close();
  assert.deepEqual(await a2.next(), { t: 'host', up: false });
  const host2 = open({ role: 'host', code: room.code, key: room.key });
  assert.equal((await host2.next()).code, room.code);
  assert.deepEqual(await host2.next(), { t: 'join', pid: A });
  assert.deepEqual(await a2.next(), { t: 'host', up: true });
  // Only the TV that made the room can take it back.
  const thief = open({ role: 'host', code: room.code, key: 'guess' });
  assert.deepEqual(await thief.next(), { t: 'err', why: 'no-room' });
  host2.send({ kick: A });
  assert.deepEqual(await a2.next(), { t: 'err', why: 'full' });
  assert.equal(await a2.closed, 4004);
  host2.ws.close();
});

test('a code nobody is using is refused', async () => {
  for (const code of ['', 'abcd', '99999']) {
    const p = open({ role: 'player', code, pid: A });
    assert.deepEqual(await p.next(), { t: 'err', why: 'no-room' });
  }
});

test('the room ends after the TV has been gone a while', { skip: !local }, async () => {
  const host = open({ role: 'host' }), { code } = await host.next();
  const a = open({ role: 'player', code, pid: A });
  await a.next(); host.ws.close(); await a.next();
  assert.deepEqual(await a.next(), { t: 'err', why: 'ended' });
  assert.equal(await a.closed, 4004);
});
