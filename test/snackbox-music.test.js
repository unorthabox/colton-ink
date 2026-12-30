import test from 'node:test';
import assert from 'node:assert/strict';
import { MENU_TUNE, compile } from '../src/snackbox/music.js';
import { TUNES } from '../src/snackbox/games/fighter/tunes.js';
import { MAPS } from '../src/snackbox/games/fighter/maps.js';

test('every map has a tune, and every tune is whole bars in a playable range', () => {
  for (const [id, tune] of [['menu', MENU_TUNE], ...MAPS.map((m) => [m.id, TUNES[m.id]])]) {
    assert.ok(tune, `no tune for ${id}`);
    const steps = compile(tune);
    assert.equal(steps.length, 16 * 16);
    for (const s of steps) {
      if (s.lead) assert.ok(s.lead[0] >= 60 && s.lead[0] <= 90, `${id} lead ${s.lead[0]}`);
      if (s.bass) assert.ok(s.bass[0] >= 28 && s.bass[0] <= 60, `${id} bass ${s.bass[0]}`);
    }
  }
});
