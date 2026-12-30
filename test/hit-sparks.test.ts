// HIT-SPARKS (docs/notes/hit-sparks.md): what plays where a blow lands is a painted clip, small and quick (BATTLE-FX).
import { BRUSH_CELLS } from '../src/render/brushFxData';
import { CLIP_CELLS, BRUSH_TIME, brushBlow, brushBurst, SHIELD_SHOWN, tickClip } from '../src/render/brushFxRules';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BFX_CLIPS } from '../src/render/blenderFxData';
import { ELEMENTS } from '../src/render/fxRules';
import { BODY } from '../src/render/onFighterRules';

test('every landing is painted, a stab from behind and a blow turned aside too, and the rendered sparks are out of the download', () => {
  assert.ok('parry' in BRUSH_CELLS && 'dodge' in BRUSH_CELLS && 'wardBreak' in BRUSH_CELLS);
  assert.ok(!BFX_CLIPS['hit-block']);
  for (const el of ELEMENTS) {
    assert.ok(brushBurst(el) in BRUSH_CELLS, el);
    assert.ok(!BFX_CLIPS[`hit-blow-${el}`] && !BFX_CLIPS[`shot-orb-${el}`], el);
  }
});

test('a spark is quick, grows with the blow, and a crit is plainly the largest of the painted ones', () => {
  for (const k of ['parry', 'dodge'] as const) assert.ok(BRUSH_TIME[k].ms < 300, k);
  assert.ok(brushBlow(0.02, false) < brushBlow(0.2, false));
  // (a crit's arc is larger on the board than the greatest plain blow's)
  const wide = (k: 'crit' | 'slash') => Math.max(...BRUSH_CELLS[k].at.map((a) => a[3]));
  assert.ok(wide('crit') * 0.82 > wide('slash') * brushBlow(0.3, false), 'a crit no larger than a blow');
});

test('what comes many times a second is small, quick, and never whole over a body', () => {
  for (const ail of ['burn', 'poison', 'bleed', 'curse', undefined]) {
    const clip = tickClip(ail)!;
    assert.ok(CLIP_CELLS[clip].w <= 60 && BRUSH_TIME[clip].ms <= 300, `${ail}`);
  }
  assert.equal(tickClip('shock'), undefined);
  assert.ok(SHIELD_SHOWN.STRUCK_MS >= BRUSH_TIME.parry.ms && SHIELD_SHOWN.RAISED_MS > BRUSH_TIME.guard.ms);
  const fx = readFileSync('src/render/fx.ts', 'utf8');
  for (const k of ['parry', 'dodge', 'wardBreak']) for (const call of fx.matchAll(new RegExp(`brushPlay\\('${k}'[^;]*;`, 'g'))) assert.match(call[0], /soft: true/, k);
});

test('the renderer plays the spark, the painted one only when its clip is not held; over a body it is whole for the brief flash alone', () => {
  const fx = readFileSync('src/render/fx.ts', 'utf8');
  assert.match(fx, /this\.label\('Block'[^\n]*\n\s+this\.parry\(to, this\.sprites\.get\(e\.by\)\);/);
  assert.match(fx, /if \(!this\.brushPlay\('dark', to\.x, to\.y - to\.tall \* 0\.45, \{ size: 0\.85 \}\)\) play\(this\.particles, 'dark-strike'/);
  // (the first frames, no longer than the rule's flash, are drawn as they are; the rest goes under the ON-FIGHTER rule)
  assert.ok(BODY.FLASH_MS <= 150);
  assert.match(fx, /const first = Math\.max\(1, Math\.min\(frames\.length - 1, Math\.round\(UNDER\.FLASH_MS \/ per\)\)\);/);
  // (BATTLE-SENSE: the first part holds the second's first picture too, to pass into it; it lasts no longer)
  // (the spark's two parts are now laid by `bfxFlash`, which a swing's stroke shares: the same two spawns, with a pose)
  assert.match(fx, /\.\.\.pose, frames: feels\('smooth'\) \? frames\.slice\(0, first \+ 1\) : frames\.slice\(0, first\), frameMs: per, life: first \* per, prio: true, solid: true, bare: true \}\);/);
  assert.match(fx, /\.\.\.pose, frames: frames\.slice\(first\), frameMs: per, life: \(frames\.length - first\) \* per, delay: delay \+ first \* per, prio: true \}\);/);
  const parts = readFileSync('src/render/particles.ts', 'utf8');
  assert.match(parts, /const low = b\.bare \? null : this\.under\?\.\(/);
});
