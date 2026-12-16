import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyOf, KITS } from '../src/sim/abilities';
import { ALL_HEROES } from '../src/sim/units';
import { SHOWCASES } from '../src/ultShowRules';
import { artBoxAt, strikeArt } from '../src/ultCameraRules';
import { abilitySource } from '../src/render/abilityLooks';
import { spellPart } from '../src/render/spellLooks';
import { HERO_PAINT, paintBounds, stageWidth } from '../src/render/ultimatePaintRules';

test('every ultimate has a distinct painted subject and a pair of animated strips', () => {
  const kinds = Object.keys(HERO_PAINT);
  assert.deepEqual(kinds.sort(), Object.keys(SHOWCASES).sort());
  for (const k of ALL_HEROES) assert.ok(HERO_PAINT[k], k);
  const cells = new Set(), strips = new Set();
  for (const k of kinds) {
    const id = keyOf(KITS[k].ultimate!);
    const cell = abilitySource('skill:' + id);
    assert.ok(cell, k);
    assert.ok(!cells.has(cell), k);
    cells.add(cell);
    const { gather, hit } = HERO_PAINT[k];
    assert.ok(!strips.has(gather + hit), k);
    strips.add(gather + hit);
    for (const key of [gather, hit]) {
      const part = spellPart(key);
      assert.ok(part && part.frames >= 3, k + ' ' + key);
    }
  }
});

test('camera preserves the painted strike and all smaller echoes at their contact point', () => {
  for (const [kind, art] of Object.entries(HERO_PAINT)) {
    const frame = strikeArt(kind)!;
    for (const size of [0.4, 0.7, 1, 1.35]) {
      const w = stageWidth(art, 'strike', size);
      assert.ok(stageWidth(art, 'windup', size) <= w);
      assert.ok(stageWidth(art, 'aftermath', size) <= w);
      const { side, top, bottom } = paintBounds(w);
      const box = artBoxAt(frame, 0, 0, size);
      assert.ok(box.x0 <= -side + 0.001 && box.x1 >= side - 0.001, kind);
      assert.ok(box.y0 <= -top + 0.001 && box.y1 >= bottom - 0.001, kind);
    }
  }
});
