import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNES, compile } from '../src/snackbox/music.js';
import { MAPS } from '../src/snackbox/maps.js';

test('every map has a tune, and every tune is whole bars in a playable range', () => {
  for (const id of ['menu', ...MAPS.map((m) => m.id)]) {
    assert.ok(TUNES[id], `no tune for ${id}`);
    const steps = compile(TUNES[id]);
    assert.equal(steps.length, 16 * 16);
    for (const s of steps) {
      if (s.lead) assert.ok(s.lead[0] >= 60 && s.lead[0] <= 90, `${id} lead ${s.lead[0]}`);
      if (s.bass) assert.ok(s.bass[0] >= 28 && s.bass[0] <= 60, `${id} bass ${s.bass[0]}`);
    }
  }
});
