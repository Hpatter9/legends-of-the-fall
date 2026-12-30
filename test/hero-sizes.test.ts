// HERO-SIZES (docs/notes/retry-sizes-films.md): every hero's body is drawn about as big as the next one's, whatever it holds over its head.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BODY_SHARE, bodyUp } from '../src/render/bodySize';
import { IDLE_BOX } from '../src/render/idleBoxData';
import { ALL_HEROES, UNITS } from '../src/sim/units';

test('no hero is drawn smaller than the rest, and none is a giant', () => {
  for (const k of ALL_HEROES) {
    const d = UNITS[k];
    const box = IDLE_BOX[d.sheet];
    if (!box) continue;
    const body = box[3] * d.scale * (BODY_SHARE[k] ?? 1);
    assert.ok(body >= 44 && body <= 63, `${k}'s body is ${body.toFixed(1)} high`);
  }
});

test('where heroes are drawn to one height, a hero under a standard or a scythe is drawn bigger', () => {
  assert.equal(bodyUp('knight'), 1);
  for (const k of Object.keys(BODY_SHARE)) assert.ok(bodyUp(k) > 1.1 && bodyUp(k) < 1.35, k);
});
