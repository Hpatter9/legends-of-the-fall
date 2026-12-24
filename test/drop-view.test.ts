// DROP-VIEW (docs/notes/drop-view.md): a hanging drop (a rune a fallen foe dropped) keeps clear of the top bar, the wave's card and the panel:
// where its tile would put it under one, it shows at the nearest clear spot on the screen, the drops of one fall kept apart as a group.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clearSpot, easeTo, DROP_GAP, DROP_HALF, type Box } from '../src/runeFloatRules';

const W = 393;
const H = 852;
const TOP: Box = { l: 0, t: 0, r: W, b: 90 };
const CARD: Box = { l: 18, t: 85, r: 375, b: 245 };
const PANEL: Box = { l: 0, t: 730, r: W, b: H };
const covers = [TOP, CARD, PANEL];
const under = (x: number, y: number, c: Box, hx = DROP_HALF) => x + hx > c.l && x - hx < c.r && y + DROP_HALF > c.t && y - DROP_HALF < c.b;

test('a drop with nothing over it stays where its tile puts it', () => {
  assert.deepEqual(clearSpot(200, 400, covers, W, H), { x: 200, y: 400 });
});

test('a drop under the top bar or the wave\'s card goes to the nearest clear spot: below the card', () => {
  for (const [x, y] of [[200, 40], [120, 150], [300, 230], [200, 100]]) {
    const p = clearSpot(x, y, covers, W, H);
    assert.ok(covers.every((c) => !under(p.x, p.y, c)), `${x},${y} → ${p.x},${p.y}`);
    assert.equal(p.y, CARD.b + DROP_HALF + DROP_GAP, 'just below the card');
    assert.equal(p.x, x, 'straight down');
  }
});

test('a drop off the screen, or under the panel, comes back onto the clear board', () => {
  const off = clearSpot(440, 150, covers, W, H);
  assert.ok(off.x <= W - DROP_HALF - DROP_GAP && covers.every((c) => !under(off.x, off.y, c)));
  const low = clearSpot(200, 760, covers, W, H);
  assert.equal(low.y, PANEL.t - DROP_HALF - DROP_GAP, 'just above the panel');
});

test('the drops of one fall are kept clear as a group: pushed to an edge, they stay side by side', () => {
  const wide = 26;
  const mid = clearSpot(430, 150, covers, W, H, wide);
  const xs = [mid.x - 26, mid.x + 26];
  assert.ok(xs.every((x) => x - DROP_HALF >= 0 && x + DROP_HALF <= W), `on the screen: ${xs}`);
  assert.ok(covers.every((c) => !under(mid.x, mid.y, c, DROP_HALF + wide)));
});

test('a cover with no clear spot round it leaves the drop on the screen where it was', () => {
  const all: Box = { l: 0, t: 0, r: W, b: H };
  const p = clearSpot(200, 400, [all], W, H);
  assert.deepEqual(p, { x: 200, y: 400 });
});

test('the shown place eases to the clear spot (still for reduced motion), and the page hands the covers in', () => {
  assert.equal(easeTo(0, 100, 0, false), 0);
  assert.equal(easeTo(0, 100, 70, false), 50);
  assert.equal(easeTo(0, 100, 500, false), 100);
  assert.equal(easeTo(0, 100, 0, true), 100);
  const page = readFileSync('src/main.ts', 'utf8');
  assert.match(page, /covers: \(\) =>\s*\['top', 'bossBar', 'result', 'panel'\]/);
  const rune = readFileSync('src/runeFloat.ts', 'utf8');
  // (WAVE-START: the covers are asked for as the drop is hung and again every `COVERS_MS`, and each frame's clear spot is found among them)
  assert.match(rune, /let covers = this\.hooks\.covers\?\.\(\) \?\? \[\];/);
  assert.match(rune, /if \(t - coversAt > COVERS_MS\) \{\s*covers = this\.hooks\.covers\?\.\(\) \?\? \[\];/);
  assert.match(rune, /clearSpot\(held\.at\.x - side, held\.at\.y \+ p\.dy, covers, winW\(\), winH\(\), wide\)/);
});
