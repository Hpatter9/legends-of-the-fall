// The quest board's bundle on the war table (HERO-FIELD part 2, docs/notes/hero-field.md; WAR-TABLE-NOTES): where it lies, the taps, its
// seal's glow.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARMIES } from '../src/sim/armies';
import { KEEP_AT, MAP, campAt } from '../src/warTableRules';
import { BUNDLE_H, BUNDLE_W, bundleGlow, layBundle, onBundle, pieceBox } from '../src/warTableQuestRules';

// (WAR-TABLE-NOTES, the owner's call: the notes once pinned for each quest are gone; the quest board's bundle by the keep alone stays)

const coversBox = (l: { x: number; y: number; w: number; h: number }, b: { x0: number; y0: number; x1: number; y1: number }) => l.x + l.w / 2 > b.x0 && l.x - l.w / 2 < b.x1 && l.y + l.h / 2 > b.y0 && l.y - l.h / 2 < b.y1;

test('the quest board\'s bundle lies by the keep, covering no camp or the keep, on the map, the same every time', () => {
  const camps = ARMIES.map((_, i) => campAt(i));
  const l = layBundle(camps);
  assert.deepEqual([l.w, l.h], [BUNDLE_W, BUNDLE_H]);
  for (const b of [...camps.map((c) => pieceBox(c)), pieceBox(KEEP_AT, true)]) assert.ok(!coversBox(l, b), 'the bundle covers a piece');
  assert.ok(l.x - l.w / 2 >= MAP.x && l.x + l.w / 2 <= MAP.x + MAP.w && l.y - l.h / 2 >= MAP.y && l.y + l.h / 2 <= MAP.y + MAP.h, 'on the map');
  // (beside the keep: within about two plinths)
  assert.ok(Math.hypot(l.x - KEEP_AT[0], l.y - KEEP_AT[1]) < 400, 'near the keep');
  assert.deepEqual(layBundle(camps), l);
});

test('a tap on the bundle, or within a finger\'s size of it at any zoom, finds it', () => {
  const l = layBundle(ARMIES.map((_, i) => campAt(i)));
  assert.ok(onBundle([l.x, l.y], 1, l));
  // (zoomed far out, a finger's 22 px is many world px: still found just off its edge)
  assert.ok(onBundle([l.x + l.w / 2 + 60, l.y], 0.3, l));
  assert.ok(!onBundle([l.x + l.w / 2 + 60, l.y], 1.5, l));
  assert.ok(!onBundle([0, 0], 1, l));
});

test('the bundle\'s seal glows while the board has something to do, steady with motion reduced', () => {
  assert.equal(bundleGlow(1000, false, false), 0);
  assert.equal(bundleGlow(1234, true, true), 1);
  const a = bundleGlow(0, true, false);
  const b = bundleGlow(1300, true, false);
  assert.ok(a > 0 && b > 0 && a !== b, 'it pulses');
});

test('the war table draws the board\'s bundle alone, a tap on it opens the quest board, and no note is pinned for a quest', () => {
  const view = readFileSync('src/warTableView.ts', 'utf8');
  assert.match(view, /this\.bundle = this\.hooks\.board \? layBundle\(this\.camps\) : null/);
  assert.match(view, /onBundle\(p, this\.cam!\.s, this\.bundle\)\) \{\n\s*this\.hooks\.board\?\.\(\)/);
  assert.match(view, /this\.drawBundle\(b\)/);
  // (no note for each quest: none drawn, none laid, none tapped, and their pictures gone)
  assert.doesNotMatch(view, /drawNote|questNotes|layNotes|noteAt|quest-note|quest-seal|hooks\.quest\b/);
  const rules = readFileSync('src/warTableQuestRules.ts', 'utf8');
  assert.doesNotMatch(rules, /export function (placeOf|questNotes|layNotes|noteAt|tiltOf)/);
  const home = readFileSync('src/home.ts', 'utf8');
  assert.doesNotMatch(home, /onQuest:/);
  assert.match(home, /onQuestBoard: \(\) => this\.openQuests\('board'\)/);
});
