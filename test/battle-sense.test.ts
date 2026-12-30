// BATTLE-SENSE (docs/notes/battle-sense.md): the plain numbers behind how a blow feels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECAL_NAMES } from '../src/render/boardLifeRules';
import { AIL_STUFF, blend, FALL_MS, fallPose, fellBy, FLASH_MS, flashAt, force, holdMs, HOLD_EASE_MS, growAt, hop, HOP_MS, lightAt, LIGHTS, MARKS, marks, SHINE, shareOf, paceAfter, softOut, squash, SQUASH_MS, swell, type Fell } from '../src/render/feelRules';

const KINDS = Object.keys(FALL_MS) as Fell[];
const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

test('one picture passes into the next with no gap and no jump', () => {
  assert.deepEqual(blend(0), { now: 1, next: 0 });
  assert.deepEqual(blend(1), { now: 0, next: 1 });
  let was = blend(0);
  for (const k of steps(60)) {
    const is = blend(k);
    // (laid one over the other, the pair always covers most of what one picture does)
    assert.ok(1 - (1 - is.now) * (1 - is.next) > 0.9, `thin at ${k}`);
    assert.ok(Math.abs(is.now - was.now) < 0.12 && Math.abs(is.next - was.next) < 0.12);
    was = is;
  }
});

test('a clip opens all its life and goes softly', () => {
  assert.equal(softOut(0), 1);
  assert.equal(softOut(1), 0);
  assert.ok(softOut(0.85) > 0.3 && softOut(0.85) < 0.7);
  for (const k of steps(20).slice(1)) assert.ok(swell(k) >= swell(k - 0.05));
});

test('only a great blow holds the fight, and never for long', () => {
  assert.equal(holdMs(0.05, false, false, false), 0);
  assert.equal(holdMs(0.15, true, false, false), 0);
  assert.ok(holdMs(0.3, false, false, false) >= 60);
  assert.ok(holdMs(0.6, true, true, false) > holdMs(0.3, false, false, false));
  for (const share of steps(20)) for (const heavy of [true, false]) assert.ok(holdMs(share * 3, true, heavy, true) <= 110);
  assert.ok(paceAfter(0) < 0.05);
  assert.equal(paceAfter(HOLD_EASE_MS), 1);
});

test('the struck are pressed down and out, then stand as they were', () => {
  const at = squash(0, 1);
  assert.ok(at.y < 0.85 && at.x > 1.1);
  assert.deepEqual(squash(SQUASH_MS, 1), { x: 1, y: 1, lean: 0 });
  const end = squash(SQUASH_MS - 1, 1);
  assert.ok(Math.abs(end.x - 1) < 0.005 && Math.abs(end.y - 1) < 0.005);
  assert.ok(force(0.02, false) < force(0.3, false) && force(5, true) === 1);
  assert.ok(flashAt(0, 1) > flashAt(0, 0.3));
  assert.equal(flashAt(FLASH_MS, 1), 0);
});

test('a foe falls by what felled it; a boss, and one a plain blow felled, as before', () => {
  assert.equal(fellBy('fire', 0.1, false, false), 'ash');
  assert.equal(fellBy('ice', 0.1, false, false), 'shatter');
  assert.equal(fellBy('lightning', 0.1, false, false), 'jolt');
  assert.equal(fellBy(undefined, 0.5, true, false), 'hurl');
  assert.equal(fellBy(undefined, 0.5, false, false), undefined);
  assert.equal(fellBy('wind', 0.1, true, false), undefined);
  for (const el of ['fire', 'ice', undefined] as const) assert.equal(fellBy(el, 1, true, true), undefined);
  assert.equal(AIL_STUFF.burn, 'fire');
});

test('every fall ends with nothing left, and reduced motion keeps the body where it is', () => {
  for (const how of KINDS) {
    assert.equal(fallPose(how, FALL_MS[how]).alpha, 0, how);
    assert.ok(fallPose(how, 0).alpha === 1, how);
    for (const k of steps(12)) {
      const p = fallPose(how, k * FALL_MS[how], true);
      assert.deepEqual([p.sx, p.sy, p.dx, p.lift, p.rot, p.glow], [1, 1, 0, 0, 0, 0], how);
    }
  }
});

test('a landing great enough leaves a mark the land has a picture for, and a scratch leaves none', () => {
  assert.equal(marks(0.05, false), false);
  assert.ok(marks(0.05, true) && marks(0.3, false));
  for (const [what, look] of Object.entries(MARKS)) assert.ok(DECAL_NAMES.includes(look.name), what);
  // (frost and holy light lie as light; what is burnt or broken does not)
  assert.ok(MARKS.ice?.add && MARKS.light?.add && !MARKS.fire?.add && !MARKS.shell?.add);
});

test('light comes up quickly, goes slowly, and falls off with distance', () => {
  assert.equal(lightAt(0), 0);
  assert.equal(lightAt(1), 0);
  assert.ok(lightAt(0.12) > 0.95 && lightAt(0.3) > lightAt(0.7));
  assert.ok(shareOf(0, 0, 100) === 1 && shareOf(100, 0, 100) === 0 && shareOf(20, 0, 100) > shareOf(60, 0, 100));
  assert.ok(growAt(0.8) > growAt(0.3) && growAt(1) === 0);
  assert.ok(Object.values(SHINE).every((k) => k > 0 && k <= 1) && LIGHTS.SAVER < LIGHTS.MOST);
  assert.equal(SHINE.wind, undefined);
});

test('one thrown off its feet comes down again', () => {
  assert.equal(hop(0), 0);
  assert.equal(hop(HOP_MS), 0);
  assert.ok(Math.max(...steps(20).map((k) => hop(k * HOP_MS))) > 0.95);
});
