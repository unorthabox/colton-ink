import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../src/snackbox/games/fighter/sim.js';
import { Bot } from '../src/snackbox/games/fighter/bot.js';
import { MAPS } from '../src/snackbox/games/fighter/maps.js';
import { CHARACTERS, charById } from '../src/snackbox/games/fighter/characters/index.js';
import { BTN } from '../src/snackbox/games/fighter/config.js';

const seeded = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 2 ** 32;
const mk = (n, map = MAPS[0], o = {}) => new Match(map, Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, color: '#f00', char: CHARACTERS[i % CHARACTERS.length] })), { countdown: 0, rng: seeded(7), ...o });
const inp = (o = {}) => ({ x: 0, y: 0, held: 0, pressed: 0, ...o });
const run = (m, n, i = {}) => { for (let k = 0; k < n; k++) m.step(i); };

for (const map of MAPS) test(`8 bots finish a match on ${map.name}`, () => {
  const m = mk(8, map, { rng: seeded(map.id.length * 31) }), bots = m.fighters.map(() => new Bot());
  let kos = 0, selfKo = 0, frames = 0;
  while (!m.over && frames++ < 20000) {
    const i = {}; m.fighters.forEach((f, k) => { i[f.id] = bots[k].input(m, f); });
    for (const e of m.step(i)) if (e.type === 'ko') { kos++; if (!e.by) selfKo++; }
    for (const f of m.fighters) assert.ok([f.x, f.y, f.vx, f.vy, f.kx, f.ky, f.damage].every(Number.isFinite), 'bad number');
  }
  assert.ok(m.over);
  assert.deepEqual(m.fighters.map(f => f.place).sort(), [1, 2, 3, 4, 5, 6, 7, 8]);
  console.log(map.id, 'seconds', (frames / 60).toFixed(0), 'kos', kos, 'unassisted', selfKo, 'winner', m.ranking()[0].char.name);
});

test('standing fighters stay on the floor, every character', () => {
  for (const map of MAPS) { const m = mk(8, map); run(m, 120); for (const f of m.fighters) assert.ok(f.ground && f.y === f.ground.y); }
});

test('every move of every character runs and ends, on the ground and in the air', () => {
  for (const char of CHARACTERS) for (const b of [BTN.ATTACK, BTN.SPECIAL]) for (const [x, y] of [[0, 0], [1, 0], [0, -1], [0, 1]]) for (const air of [false, true]) {
    const m = new Match(MAPS[0], [{ id: 'a', char, color: '' }, { id: 'b', char: charById('bones'), color: '' }], { countdown: 0 });
    const f = m.fighters[0]; f.x = -300;
    if (air) { f.ground = null; f.y = -300; }
    m.step({ a: inp({ x, y, held: b, pressed: b }) });
    assert.equal(f.state, 'attack');
    run(m, 240);
    assert.equal(f.state, 'free', `${char.id} ${b} ${x},${y} air=${air}`);
    assert.equal(f.stocks, 3);
  }
});

test('hits hurt more at higher damage, shield blocks, a big hit takes a life', () => {
  const launch = (dmg, shield) => {
    const m = mk(2); const [a, b] = m.fighters; a.char = b.char = charById('bones');
    a.x = 0; b.x = 70; a.face = 1; b.damage = dmg;
    let ko = false;
    for (let k = 0; k < 200; k++) {
      const ev = m.step({ p0: inp(k === 10 ? { x: 1, held: BTN.ATTACK, pressed: BTN.ATTACK } : {}), p1: inp(shield ? { held: BTN.SHIELD, pressed: k === 0 ? BTN.SHIELD : 0 } : {}) });
      if (ev.some(e => e.type === 'ko')) ko = true;
    }
    return { gained: b.damage - dmg, ko, x: b.x };
  };
  const low = launch(0), blocked = launch(0, true), high = launch(150);
  assert.ok(low.gained > 0 && !low.ko); assert.equal(blocked.gained, 0); assert.ok(high.ko);
});

test('a fighter knocked off can recover with double jump and up special', () => {
  for (const char of CHARACTERS) {
    const m = new Match(MAPS[0], [{ id: 'a', char, color: '' }, { id: 'b', char, color: '' }], { countdown: 0 });
    const f = m.fighters[0], bot = new Bot(); f.ground = null; f.x = -1080; f.y = 40; f.jumps = 1;
    m.fighters[1].x = 600;
    let back = false;
    for (let k = 0; k < 300 && !back; k++) { m.step({ a: bot.input(m, f) }); back = !!f.ground; }
    assert.ok(back && f.stocks === 3, char.id + ' did not make it back');
  }
});

test('a tap shorter than a frame still jumps; ledge can be climbed', () => {
  const m = mk(2); const f = m.fighters[0];
  m.step({ p0: inp({ pressed: BTN.JUMP }) }); assert.ok(f.vy < 0);
  f.x = -800; f.y = 90; f.vy = 1; f.ground = null; f.state = 'free'; f.kx = 0;
  run(m, 2); assert.equal(f.state, 'ledge');
  m.step({ p0: inp({ pressed: BTN.JUMP }) }); for (let k = 0; k < 90; k++) m.step({ p0: inp({ x: f.x < -650 ? 1 : 0 }) }); assert.ok(f.ground && f.stocks === 3);
});
