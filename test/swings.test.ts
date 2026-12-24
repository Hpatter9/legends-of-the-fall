// SWINGS: the rendered strokes of melee blows and what a fighter leaves as it falls (docs/notes/swings.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BLINK_CUT, BFX_SCALE, bfxClip, blinkCut, deathClip, strandLay } from '../src/render/blenderFxRules';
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

test('every kind of fall has its clip, painted or rendered', () => {
  for (const [name, side] of [['Skeleton', 'foe'], ['Imp', 'foe'], ['Ogre', 'foe'], ['Gorgon', 'foe'], ['Knight', 'hero'], ['Goblin', 'foe']] as const) {
    const kind = deathKind(name, side);
    // (flesh falls in painted dust, a skeleton in painted bones: BATTLE-FX)
    const painted = brushFall(kind);
    if (painted) {
      assert.ok(painted in BRUSH_CELLS && !deathClip('bones'), kind);
      continue;
    }
    const key = deathClip(kind);
    assert.ok(key, kind);
    const c = bfxClip(key!)!;
    assert.ok(c.a <= 1 && !c.loop && c.ms <= 900, key);
  }
  assert.equal(deathClip('nothing'), undefined);
  const fx = readFileSync('src/render/fx.ts', 'utf8');
  assert.match(fx, /\} else deathBurst\(this\.particles, kind, x, y, target\.size \?\? 1\);/);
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
