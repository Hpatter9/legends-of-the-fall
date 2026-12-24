// HIT-SPARKS (docs/notes/hit-sparks.md): what plays where a blow lands is a rendered clip in the blow's element, small and quick,
// with the painted spark as its fallback.
import { BRUSH_CELLS } from '../src/render/brushFxData';
import { brushBlow } from '../src/render/brushFxRules';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HIT_SPARK, hitSpark, type HitKind } from '../src/render/blenderFxRules';
import { BFX_CLIPS, BFX_CORE } from '../src/render/blenderFxData';
import { ELEMENTS } from '../src/render/fxRules';
import { BODY } from '../src/render/onFighterRules';

const KINDS = Object.keys(HIT_SPARK) as HitKind[];

test('every kind of landing has its spark in every element, in the atlases every fight holds', () => {
  assert.deepEqual(KINDS.sort(), ['backstab', 'block', 'burst']);
  for (const el of ELEMENTS) {
    // (a crossed cut is a backstab's alone, in shadow)
    for (const clip of el === 'dark' ? ['blow', 'cut'] : ['blow']) {
      const c = BFX_CLIPS[`hit-${clip}-${el}`];
      assert.ok(c, `hit-${clip}-${el}`);
      // (a fight loads nothing more for a spark: it lies with the spells and the ground loops)
      assert.ok(BFX_CORE.includes(c.a), `hit-${clip}-${el} in atlas ${c.a}`);
      assert.ok(!c.loop);
    }
    for (const kind of KINDS) assert.ok(hitSpark(kind, el, 0.2), `${kind} in ${el}`);
  }
  // (a shot's burst is in the shot's own element; a block and a backstab have their own; a blow and a crit are painted: BATTLE-FX)
  assert.equal(hitSpark('burst', 'fire', 0)!.key, 'hit-blow-fire');
  assert.equal(hitSpark('burst', 'poison', 0)!.key, 'hit-blow-poison');
  // (a block has its own shape, the director's order: an arc in pale steel, whatever struck it)
  assert.equal(hitSpark('block', 'fire', 0)!.key, 'hit-block');
  assert.ok(BFX_CORE.includes(BFX_CLIPS['hit-block'].a) && !BFX_CLIPS['hit-block'].loop);
  assert.equal(hitSpark('backstab', 'fire', 0)!.key, 'hit-cut-dark');
});

test('a spark is quick, grows with the blow, and a crit is plainly the largest of the painted ones', () => {
  for (const kind of KINDS) {
    assert.ok(HIT_SPARK[kind].ms < 300, `${kind}: ${HIT_SPARK[kind].ms} ms`);
    assert.ok(BFX_CLIPS[hitSpark(kind, 'light', 0)!.key].ms < 300);
  }
  // (a scratch is small, a third of the target's health is the spark at its largest)
  assert.ok(hitSpark('burst', 'light', 0)!.size < hitSpark('burst', 'light', 0.2)!.size);
  assert.equal(hitSpark('burst', 'light', 0.34)!.size, hitSpark('burst', 'light', 0.9)!.size);
  // (a crit's arc is larger on the board than the greatest plain blow's)
  const wide = (k: 'crit' | 'slash') => Math.max(...BRUSH_CELLS[k].at.map((a) => a[3]));
  assert.ok(wide('crit') * 0.82 > wide('slash') * brushBlow(0.3, false), 'a crit no larger than a blow');
});

test('the renderer plays the spark, the painted one only when its clip is not held; over a body it is whole for the brief flash alone', () => {
  const fx = readFileSync('src/render/fx.ts', 'utf8');
  assert.match(fx, /if \(!this\.bfxHit\('block', 'ice', to\.x, to\.y - to\.tall \* 0\.5, 0\)\) this\.anim\(\{ frames: VFX\.hitLight \}/);
  assert.match(fx, /if \(!this\.bfxHit\('burst', impactElement\(m\), hx, hy, e\.dmg \/ target\.maxHp\)\) \{/);
  assert.match(fx, /if \(!this\.bfxHit\('backstab', 'dark',/);
  // (the first frames, no longer than the rule's flash, are drawn as they are; the rest goes under the ON-FIGHTER rule)
  assert.ok(BODY.FLASH_MS <= 150);
  assert.match(fx, /const first = Math\.max\(1, Math\.min\(frames\.length - 1, Math\.round\(UNDER\.FLASH_MS \/ per\)\)\);/);
  // (the spark's two parts are now laid by `bfxFlash`, which a swing's stroke shares: the same two spawns, with a pose)
  assert.match(fx, /\.\.\.pose, frames: frames\.slice\(0, first\), frameMs: per, life: first \* per, prio: true, solid: true, bare: true \}\);/);
  assert.match(fx, /\.\.\.pose, frames: frames\.slice\(first\), frameMs: per, life: \(frames\.length - first\) \* per, delay: delay \+ first \* per, prio: true \}\);/);
  const parts = readFileSync('src/render/particles.ts', 'utf8');
  assert.match(parts, /const low = b\.bare \? null : this\.under\?\.\(/);
});
