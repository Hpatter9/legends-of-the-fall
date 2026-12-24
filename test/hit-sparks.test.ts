// HIT-SPARKS (docs/notes/hit-sparks.md): what plays where a blow lands is a rendered clip in the blow's element, small and quick,
// with the painted spark as its fallback.
import { BRUSH_CELLS } from '../src/render/brushFxData';
import { brushBlow, brushBurst } from '../src/render/brushFxRules';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HIT_SPARK, hitSpark, type HitKind } from '../src/render/blenderFxRules';
import { BFX_CLIPS, BFX_CORE } from '../src/render/blenderFxData';
import { ELEMENTS } from '../src/render/fxRules';
import { BODY } from '../src/render/onFighterRules';

const KINDS = Object.keys(HIT_SPARK) as HitKind[];

test('a block has its spark, in the atlases every fight holds; every other landing is painted, a stab from behind too', () => {
  assert.deepEqual(KINDS, ['block']);
  for (const el of ELEMENTS) {
    for (const kind of KINDS) {
      // (its own shape, whatever struck: an arc in pale steel)
      const key = hitSpark(kind, el, 0.2)!.key;
      assert.equal(key, 'hit-block');
      assert.ok(BFX_CORE.includes(BFX_CLIPS[key].a) && !BFX_CLIPS[key].loop);
    }
    assert.ok(brushBurst(el) in BRUSH_CELLS, el);
    // (the rendered sparks the painted ones replaced are out of the download)
    assert.ok(!BFX_CLIPS[`hit-blow-${el}`] && !BFX_CLIPS[`shot-orb-${el}`], el);
  }
});

test('a spark is quick, grows with the blow, and a crit is plainly the largest of the painted ones', () => {
  for (const kind of KINDS) {
    assert.ok(HIT_SPARK[kind].ms < 300, `${kind}: ${HIT_SPARK[kind].ms} ms`);
    assert.ok(BFX_CLIPS[hitSpark(kind, 'light', 0)!.key].ms < 300);
  }
  assert.ok(brushBlow(0.02, false) < brushBlow(0.2, false));
  // (a crit's arc is larger on the board than the greatest plain blow's)
  const wide = (k: 'crit' | 'slash') => Math.max(...BRUSH_CELLS[k].at.map((a) => a[3]));
  assert.ok(wide('crit') * 0.82 > wide('slash') * brushBlow(0.3, false), 'a crit no larger than a blow');
});

test('the renderer plays the spark, the painted one only when its clip is not held; over a body it is whole for the brief flash alone', () => {
  const fx = readFileSync('src/render/fx.ts', 'utf8');
  assert.match(fx, /if \(!this\.bfxHit\('block', 'ice', to\.x, to\.y - to\.tall \* 0\.5, 0\)\) this\.anim\(\{ frames: VFX\.hitLight \}/);
  assert.match(fx, /if \(!this\.brushPlay\('dark', to\.x, to\.y - to\.tall \* 0\.45, \{ size: 0\.85 \}\)\) play\(this\.particles, 'dark-strike'/);
  // (the first frames, no longer than the rule's flash, are drawn as they are; the rest goes under the ON-FIGHTER rule)
  assert.ok(BODY.FLASH_MS <= 150);
  assert.match(fx, /const first = Math\.max\(1, Math\.min\(frames\.length - 1, Math\.round\(UNDER\.FLASH_MS \/ per\)\)\);/);
  // (the spark's two parts are now laid by `bfxFlash`, which a swing's stroke shares: the same two spawns, with a pose)
  assert.match(fx, /\.\.\.pose, frames: frames\.slice\(0, first\), frameMs: per, life: first \* per, prio: true, solid: true, bare: true \}\);/);
  assert.match(fx, /\.\.\.pose, frames: frames\.slice\(first\), frameMs: per, life: \(frames\.length - first\) \* per, delay: delay \+ first \* per, prio: true \}\);/);
  const parts = readFileSync('src/render/particles.ts', 'utf8');
  assert.match(parts, /const low = b\.bare \? null : this\.under\?\.\(/);
});
