// SHOTS: the rendered orbs of the shots and the rendered strands between two fighters (docs/notes/shots.md).
import { brushMissile } from '../src/render/brushFxRules';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARC_STRAND, BFX_SCALE, GUN, STRAND_STRETCH, bfxClip, shotClip, shotOrb, strandLay } from '../src/render/blenderFxRules';
import { ELEMENTS, arcStyle, missileOf } from '../src/render/fxRules';

/** Fire's and lightning's are painted (BATTLE-FX). */
const PAINTED = ELEMENTS.filter((el) => brushMissile({ look: 'orb', el }));

test('every element has an orb, painted or rendered: a rendered one a short loop held with the atlases every fight has', () => {
  assert.deepEqual([...PAINTED].sort(), ['fire', 'lightning']);
  for (const el of ELEMENTS.filter((e) => !PAINTED.includes(e))) {
    const key = shotOrb(el);
    assert.ok(key, el);
    const c = bfxClip(key!)!;
    assert.ok(c.loop && c.a <= 1, key);
    // (the ball is at the clip's leading end, its tail behind it: the anchor sits right of the middle)
    assert.ok(c.ax > c.w / 2, key);
  }
  assert.equal(shotOrb('nothing'), undefined);
});

test('arrows and bones stay painted sprites: only an orb and a bullet take a rendered clip', () => {
  // (the bullet's tracer was ordered after the orbs, so the rule that named the orb alone now names both; arrows and bones as before)
  const src = readFileSync('src/render/fx.ts', 'utf8');
  assert.match(src, /const rkey = shotClip\(m\.look, m\.el\);/);
  assert.equal(shotClip('orb', 'ice'), 'shot-orb-ice');
  assert.equal(shotClip('tracer', 'fire'), GUN.tracer);
  assert.equal(shotClip('arrow', 'wind'), undefined);
  assert.equal(shotClip('bone', 'dark'), undefined);
  assert.equal(missileOf('arrow', 'Archer').look, 'arrow');
});

test('a gun has its rendered flash and tracer, in the atlases every fight holds', () => {
  for (const key of [GUN.muzzle, GUN.tracer]) {
    const c = bfxClip(key);
    assert.ok(c && c.a <= 1, key);
  }
  // (the tracer is a loop the renderer flies; the flash plays once and is over in under 300 ms)
  assert.ok(bfxClip(GUN.tracer)!.loop && !bfxClip(GUN.muzzle)!.loop && bfxClip(GUN.muzzle)!.ms < 300);
  // (the hand-drawn streak and the painted flash stay as the fallback)
  const src = readFileSync('src/render/fx.ts', 'utf8');
  assert.match(src, /const g = m\.look === 'tracer' && !made \? new Graphics\(\) : undefined;/);
  assert.match(src, /\} else if \(m\.muzzle\) \{/);
});

test('each kind of arc has its strand, a loop in the atlases every fight has', () => {
  for (const def of ['kitsune', 'warlock'] as const) {
    const c = bfxClip(ARC_STRAND[arcStyle(def) as 'charm' | 'hex']);
    assert.ok(c && c.loop && c.a <= 1, def);
    // (it runs along its clip, anchored at its middle)
    assert.ok(Math.abs(c.ax - c.w / 2) <= 1 && c.w > c.h * 2, def);
  }
});

test('a strand is laid from one fighter to the other, never stretched beyond its limit', () => {
  const own = bfxClip('arc-charm')!.w * BFX_SCALE;
  for (const len of [10, own, own * 1.3, own * 1.4, own * 3.1, own * 6]) {
    const lay = strandLay(100, 50, 100 + len * 0.6, 50 + len * 0.8, own);
    assert.ok(lay.stretch <= STRAND_STRETCH + 1e-9, String(len));
    // (its lengths cover the whole line: the first starts at one end and the last ends at the other)
    assert.ok(Math.abs(lay.at.length * lay.stretch * own - len) < 1e-6);
    const first = lay.at[0];
    const half = (lay.stretch * own) / 2;
    assert.ok(Math.abs(Math.hypot(first.x - 100, first.y - 50) - half) < 1e-6);
    assert.ok(Math.abs(lay.turn - Math.atan2(0.8, 0.6)) < 1e-9);
  }
  assert.equal(strandLay(0, 0, own, 0, own).at.length, 1);
  assert.equal(strandLay(0, 0, own * 2, 0, own).at.length, 2);
});

test('the hand-drawn line and the painted orb stay as the fallback when a clip is not held', () => {
  const src = readFileSync('src/render/fx.ts', 'utf8');
  assert.match(src, /if \(this\.bfxStrand\(ARC_STRAND\[style\], x0, y0, x1, y1, life\)\) return;/);
  assert.match(src, /const orb = m\.look === 'orb' && !made \? PACK/);
});
