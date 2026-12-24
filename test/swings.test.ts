// SWINGS: the rendered strokes of melee blows and what a fighter leaves as it falls (docs/notes/swings.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BLINK_CUT, BFX_SCALE, bfxClip, blinkCut, strandLay } from '../src/render/blenderFxRules';
import { deathKind } from '../src/render/fxRules';
import { BRUSH_CELLS } from '../src/render/brushFxData';
import { BRUSH_TIME, brushFall } from '../src/render/brushFxRules';
import { BODY } from '../src/render/onFighterRules';

test('a blow is a painted arc, quick, turned along the blow, whole over a body only for the rule\'s flash', () => {
  assert.ok(BRUSH_TIME.slash.ms <= 300 && BRUSH_TIME.slash.ms > BODY.FLASH_MS);
  assert.ok(BRUSH_TIME.crit.ms <= 450);
  const fx = readFileSync('src/render/fx.ts', 'utf8');
  assert.match(fx, /return this\.brushPlay\(crit \? 'crit' : 'slash', sx, sy, \{ size, turn:/);
  assert.match(fx, /Math\.max\(2, Math\.min\(frames\.length - 1, Math\.round\(UNDER\.FLASH_MS \/ per\)\)\);/);
});

test('every kind of fall is painted, each in its own stuff, and none of the rendered ones is left to download', () => {
  const seen = new Map<string, string>();
  for (const [name, side] of [['Skeleton', 'foe'], ['Imp', 'foe'], ['Ogre', 'foe'], ['Gorgon', 'foe'], ['Knight', 'hero'], ['Goblin', 'foe']] as const) {
    const kind = deathKind(name, side);
    const clip = brushFall(kind);
    assert.ok(clip in BRUSH_CELLS && BRUSH_TIME[clip].ms <= 1000, kind);
    seen.set(clip, kind);
    assert.ok(!bfxClip(`death-${kind}`), kind);
  }
  // (flesh and a big brute's bulk both go down in dust)
  assert.equal(seen.size, 5);
});

test('a blink that strikes has its rendered streak, fitted to the hop, and the crossed cut on the foe; the painted ones are the fallback', () => {
  const look = blinkCut();
  assert.ok(look);
  const [streak, cut] = [bfxClip(BLINK_CUT.streak)!, bfxClip(BLINK_CUT.cut)!];
  // (both in the atlases every fight holds, and quick: the streak a long thin stroke)
  assert.ok(streak.a <= 1 && cut.a <= 1 && BLINK_CUT.ms < 300 && BLINK_CUT.CUT_MS < 300);
  assert.ok(streak.w > streak.h * 4);
  // (the cut lands after the streak sets off)
  assert.ok(BLINK_CUT.CUT_LAG > 0 && BLINK_CUT.CUT_LAG < BLINK_CUT.ms);
  // (one stroke for a hop of up to one and a half of its length, never stretched beyond that; two for a longer one)
  const own = streak.w * BFX_SCALE;
  assert.equal(strandLay(0, 0, own * 1.4, 0, own, BLINK_CUT.STRETCH).at.length, 1);
  assert.equal(strandLay(0, 0, own * 1.6, 0, own, BLINK_CUT.STRETCH).at.length, 2);
  assert.ok(strandLay(0, 0, own * 2.9, 0, own, BLINK_CUT.STRETCH).stretch <= BLINK_CUT.STRETCH);
  const fx = readFileSync('src/render/fx.ts', 'utf8');
  assert.match(fx, /if \(foe && !this\.bfxBlinkCut\(x0, y0 - lift, x1, y1 - lift, foe\.x, foe\.y - foe\.tall \* 0\.5, delay\)\) \{/);
  assert.match(fx, /this\.paintAlong\(PAINT\.slash, x0, y0 - lift, x1, y1 - lift, \{ delay \}\);/);
});
