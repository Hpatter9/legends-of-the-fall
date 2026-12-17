// CASTLE-TAP 2 (docs/notes/castle-tap-2.md): a tap on a hero's own figure on the Castle map opens the hero, even in front of the keep or a
// building; a hero merely passing near the finger still gives way to the building behind it (LOOSE-ENDS' rule).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HERO_BODY, onHeroBody, tapWinner } from '../src/keepMapRules';

test('a tap on the figure is the hero\'s, whatever stands behind it; one merely near it still gives way to a building', () => {
  // (on the figure, over the keep, the Hall or a standing building: the hero)
  assert.equal(tapWinner({ kind: 'keep' }, false, true, true), 'hero');
  assert.equal(tapWinner({ kind: 'hall' }, false, true, true), 'hero');
  assert.equal(tapWinner({ kind: 'plot', plot: 'N1' }, true, true, true), 'hero');
  // (near it but not on it: LOOSE-ENDS' rule holds, the piece behind wins)
  assert.equal(tapWinner({ kind: 'keep' }, false, true, false), 'piece');
  assert.equal(tapWinner({ kind: 'plot', plot: 'N1' }, true, true, false), 'piece');
  // (no hero: the piece, or nothing)
  assert.equal(tapWinner({ kind: 'keep' }, false, false, true), 'piece');
  assert.equal(tapWinner(null, false, false, false), null);
  assert.equal(tapWinner(null, false, true, false), 'hero');
});

test('the figure is the body\'s box, scaled by the zoom, never smaller than a finger can hit', () => {
  // (at the closest zoom, 1.1: the body's middle and its edges are on it; past them is not)
  assert.ok(onHeroBody(0, 0, 1.1));
  assert.ok(onHeroBody(HERO_BODY.w * 1.1, HERO_BODY.h * 1.1, 1.1));
  assert.ok(!onHeroBody(HERO_BODY.w * 1.1 + 1, 0, 1.1));
  assert.ok(!onHeroBody(0, HERO_BODY.h * 1.1 + 1, 1.1));
  // (zoomed right out, the box keeps its least size on the screen)
  assert.ok(onHeroBody(HERO_BODY.minW, HERO_BODY.minH, 0.3));
  assert.ok(!onHeroBody(HERO_BODY.minW + 1, 0, 0.3));
  // (and it is smaller than the reach a hero is found within (24 world px, 15 at least), so a hero merely near still loses to a building)
  for (const s of [0.3, 0.6, 1.1]) assert.ok(Math.max(HERO_BODY.minW, HERO_BODY.w * s) < Math.max(15, 24 * s));
});

test('the map asks the rule with the tap\'s place on the hero\'s figure', () => {
  const src = readFileSync('src/keepMapView.ts', 'utf8');
  assert.match(src, /const onBody = !!best && onHeroBody\(/);
  assert.match(src, /const win = tapWinner\(hit, .*, !!best, onBody\);/);
});
