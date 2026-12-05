// HERO-LIFT (docs/notes/hero-lift.md; the owner: "I want the hero to be enlarged and pulled up to be clearly visible while the rest of the
// screen darkens... They will hover just above the status menu... Then closing that snaps them back down into position."): where the
// lifted hero hovers and how big, the glide up and the quicker snap back, the bob, reduced motion's fade, and what the veil dims.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BOB_PX, HUD_DIMMED, LIFT_BELOW, LIFT_FADE_MS, LIFT_GAP, LIFT_IN_MS, LIFT_MIN_SCALE, LIFT_OUT_MS, LIFT_SCALE, LIFT_TOP, VEIL,
  bobAt, closeLift, dims, hoverAt, liftAt, liftPose, openLift, tapClosesLift, veilAt,
} from '../src/heroLiftRules';
import { PAUSE_SHADE } from '../src/heroLiveRules';

test('the lifted hero hovers centred just above the stats panel, about two and a half to three times its size', () => {
  assert.ok(LIFT_SCALE >= 2.5 && LIFT_SCALE <= 3);
  for (const [w, panelTop] of [[393, 560], [360, 500], [412, 610]]) {
    const h = hoverAt({ w, panelTop }, 60);
    assert.equal(h.x, Math.round(w / 2), 'centred');
    assert.equal(h.scale, LIFT_SCALE);
    // (its ground ring sits just above the panel: the feet a little higher than the gap, never below the panel's top)
    assert.ok(h.y < panelTop - LIFT_GAP + 1 && h.y > panelTop - LIFT_GAP - 60 * h.scale * LIFT_BELOW - 1);
    // (and its head, the aura's shell over it, and the bob all clear the top bar)
    assert.ok(h.y - 60 * h.scale * 1.28 - BOB_PX >= LIFT_TOP);
  }
});

test('a tall hero on a short screen is lifted less, so the whole of it fits; never below the least', () => {
  const big = hoverAt({ w: 360, panelTop: 420 }, 120);
  assert.ok(big.scale < LIFT_SCALE && big.scale >= LIFT_MIN_SCALE);
  assert.ok(big.y - 120 * big.scale * 1.28 >= LIFT_TOP - 0.5);
  assert.equal(hoverAt({ w: 360, panelTop: 120 }, 120).scale, LIFT_MIN_SCALE);
});

test('it glides up over the opening, settles, and snaps back quicker than it rose', () => {
  assert.ok(LIFT_OUT_MS < LIFT_IN_MS);
  const l = openLift(7, 1000);
  assert.equal(liftAt(l, 1000, false).e, 0);
  assert.ok(liftAt(l, 1000 + LIFT_IN_MS / 2, false).e > 0.5);
  // (a small overshoot at the top, then held)
  const peak = Math.max(...Array.from({ length: 20 }, (_, i) => liftAt(l, 1000 + (LIFT_IN_MS * i) / 19, false).e));
  assert.ok(peak > 1 && peak < 1.15);
  assert.equal(liftAt(l, 5000, false).e, 1);
  const c = closeLift(l, 5000, false);
  assert.equal(c.outFrom, 1);
  assert.ok(liftAt(c, 5000 + LIFT_OUT_MS / 2, false).e < 0.2, 'a quick ease back');
  const end = liftAt(c, 5000 + LIFT_OUT_MS, false);
  assert.deepEqual([end.e, end.done], [0, true]);
  // (closing a lift already closing changes nothing)
  assert.equal(closeLift(c, 5100, false), c);
});

test('closed halfway up, it snaps back from where it had got to', () => {
  const l = openLift(3, 0);
  const mid = liftAt(l, LIFT_IN_MS / 3, false).e;
  const c = closeLift(l, LIFT_IN_MS / 3, false);
  assert.equal(c.outFrom, mid);
  assert.ok(liftAt(c, LIFT_IN_MS / 3 + 1, false).e <= mid);
});

test('reduced motion: no glide and no bob, a short fade in and out', () => {
  const l = openLift(1, 0);
  assert.deepEqual(liftAt(l, 0, true), { e: 1, alpha: 0, done: false });
  assert.equal(liftAt(l, LIFT_FADE_MS, true).alpha, 1);
  const c = closeLift(l, 900, true);
  assert.equal(liftAt(c, 900, true).e, 0, 'back on its tile at once');
  assert.ok(liftAt(c, 900 + LIFT_FADE_MS, true).done);
  for (const ms of [0, 400, 900, 1300]) assert.equal(bobAt(ms, true), 0);
});

test('the bob is a gentle breath above the hover point', () => {
  const ys = Array.from({ length: 60 }, (_, i) => bobAt(i * 50, false));
  assert.ok(Math.min(...ys) >= -BOB_PX - 1e-9 && Math.max(...ys) <= 1e-9);
  assert.ok(Math.min(...ys) < -BOB_PX * 0.9);
});

test('the pose blends from the tile to the hover', () => {
  const tile = { x: 100, y: 300 };
  const hover = { x: 196, y: 500, scale: 2.7 };
  assert.deepEqual(liftPose(tile, hover, 0, -3), { x: 100, y: 300, scale: 1 });
  assert.deepEqual(liftPose(tile, hover, 1, -3), { x: 196, y: 497, scale: 2.7 });
});

test('the veil darkens with the lift, never lighter than the fight\'s pause shade', () => {
  assert.ok(VEIL > PAUSE_SHADE);
  assert.equal(veilAt(0, 1, false), 0);
  assert.equal(veilAt(1, 1, false), VEIL);
  assert.equal(veilAt(0, 1, false, PAUSE_SHADE), PAUSE_SHADE);
  // (reduced motion: fading in while up, fading out as it goes back)
  assert.equal(veilAt(1, 0.5, true), VEIL * 0.5);
  assert.equal(veilAt(0, 1, true), 0);
});

test('what dims: the board, foes, other heroes, the king and the HUD; the lifted hero, its aura, runes, glow and the stats stay bright', () => {
  for (const p of ['board', 'foes', 'otherHeroes', 'king', 'sky', 'hud'] as const) assert.ok(dims(p), p);
  for (const p of ['liftedHero', 'itsAura', 'itsRunes', 'itsGlow', 'statsPanel'] as const) assert.ok(!dims(p), p);
  // (the stylesheet dims each part of the HUD listed, and never the stats panel)
  const css = readFileSync('src/heroLift.css', 'utf8');
  for (const sel of HUD_DIMMED) assert.ok(css.includes(`body.heroLift ${sel}`), sel);
  assert.ok(!/fightHud|deployLive|fhLive/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')));
  assert.ok(readFileSync('build.mjs', 'utf8').includes("src/heroLift.css"));
});

test('while lifted, a tap on the board only closes it', () => {
  assert.equal(tapClosesLift(true), true);
  assert.equal(tapClosesLift(false), false);
});

test('the page lifts the sprite, never the unit (looks only)', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  const lay = main.slice(main.indexOf('private layLift'), main.indexOf('private layLift') + 2600);
  assert.ok(lay.includes('root.position.set') && lay.includes('root.scale.set'));
  assert.ok(!/unit\.(x|y|u|v)\s*=|place\(|unplace\(/.test(lay));
});
