import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AREAS } from '../src/sim/board';
import { REVIVE_MS } from '../src/sim/lives';
import { FLOORS } from '../src/render/floorRules';
import { CAST_MS, facingTo, FACINGS, KING_CELL, KING_SHEETS, kingFacing, kingGround, kingPose, MARGIN, REVIVE_HOLD, REVIVE_LEAD, RISE_MS, reviveBeats, sheetFile, SHEET_FRAMES, sheetFrame, standIn, type PoseState } from '../src/kingRigRules';
import { kingShown } from '../src/kingFieldRules';

// COMBAT-KING: the king on the field as a rig: facing the foes, its poses, the revive's beats on the sim's own clock, the sheets it takes.

test('the king faces the foes: the middle of those standing, on the screen', () => {
  const king = { x: 0, y: 0 };
  assert.equal(kingFacing(king, [{ x: 120, y: -200 }]), 'ne');
  assert.equal(kingFacing(king, [{ x: -120, y: -200 }]), 'nw');
  assert.equal(kingFacing(king, [{ x: 120, y: 40 }]), 'se');
  assert.equal(kingFacing(king, [{ x: -60, y: 80 }, { x: -100, y: 20 }]), 'sw');
  // (two foes either side, the left one further: their middle is to the left)
  assert.equal(kingFacing(king, [{ x: 50, y: -100 }, { x: -200, y: -100 }]), 'nw');
  // (none standing: as it was)
  assert.equal(kingFacing(king, [], 'sw'), 'sw');
});

test('a foe straight ahead does not turn the king to and fro', () => {
  assert.equal(facingTo(MARGIN - 1, -200, 'nw'), 'nw');
  assert.equal(facingTo(-(MARGIN - 1), -200, 'ne'), 'ne');
  assert.equal(facingTo(MARGIN + 1, -200, 'nw'), 'ne');
  assert.equal(facingTo(100, MARGIN - 1, 'ne'), 'ne');
});

test('the revive starts REVIVE_LEAD before a fallen hero rises, and its thread reaches the hero as it stands', () => {
  const fallen = [{ id: 7, diedAt: 1000 }];
  const rise = 1000 + REVIVE_MS;
  assert.deepEqual(reviveBeats(rise - REVIVE_LEAD - 50, fallen, 3), []);
  assert.equal(reviveBeats(rise - REVIVE_LEAD, fallen, 3)[0].p, 0);
  assert.ok(Math.abs(reviveBeats(rise - REVIVE_LEAD / 2, fallen, 3)[0].p - 0.5) < 1e-9);
  assert.equal(reviveBeats(rise, fallen, 3)[0].p, 1);
  // (the fight's own revive time, when it has one)
  assert.equal(reviveBeats(1000 + 3000, fallen, 3, 3000)[0].p, 1);
  // (no life left: nobody is being raised)
  assert.deepEqual(reviveBeats(rise, fallen, 0), []);
});

test('only as many as the lives left are raised, the longest down first (as the sim raises them)', () => {
  const fallen = [{ id: 3, diedAt: 2000 }, { id: 1, diedAt: 1000 }, { id: 2, diedAt: 1500 }];
  const t = 2000 + REVIVE_MS;
  assert.deepEqual(reviveBeats(t, fallen, 1).map((r) => r.id), []);
  assert.deepEqual(reviveBeats(1000 + REVIVE_MS, fallen, 1).map((r) => r.id), [1]);
  assert.deepEqual(reviveBeats(1000 + REVIVE_MS, fallen, 2).map((r) => r.id), [1, 2]);
});

test('the pose, the most important first: knees on a loss, both arms as the party rises, a hand for a revive, a cast, at ease', () => {
  const base: PoseState = { phase: 'fight', t: 10000, riseAt: null, reviving: false, now: 5000, castAt: null };
  assert.equal(kingPose(base).pose, 'idle');
  assert.equal(kingPose({ ...base, castAt: 4800 }).pose, 'cast');
  assert.equal(kingPose({ ...base, castAt: 5000 - CAST_MS }).pose, 'idle');
  assert.equal(kingPose({ ...base, castAt: 4800, reviving: true }).pose, 'revive');
  assert.equal(kingPose({ ...base, reviving: true, riseAt: 9800 }).pose, 'rise');
  assert.equal(kingPose({ ...base, riseAt: 10000 - RISE_MS }).pose, 'idle');
  assert.equal(kingPose({ ...base, phase: 'lost', riseAt: 9900, reviving: true, castAt: 4900 }).pose, 'kneel');
  assert.ok(REVIVE_HOLD > 0 && REVIVE_HOLD < 1000);
});

test('the king stays on the field through a loss, to kneel under the card', () => {
  const s = { phase: 'lost', duel: false, stand: false, home: false, marching: false, on: true };
  assert.equal(kingShown(s), true);
  assert.equal(kingShown({ ...s, duel: true }), false);
});

test('every sheet a king can drop in: an idle each facing, a cast, a kneel, a revive and a rise; idles loop, moments hold', () => {
  assert.deepEqual([...KING_SHEETS].sort(), ['cast', 'idle-ne', 'idle-nw', 'idle-se', 'idle-sw', 'kneel', 'revive', 'rise']);
  for (const f of FACINGS) assert.ok(KING_SHEETS.includes(`idle-${f}`));
  assert.equal(sheetFile('iron_stag', 'idle-ne'), 'iron_stag-idle-ne');
  assert.equal(KING_CELL, 224);
  const n = SHEET_FRAMES['idle-ne'];
  assert.equal(sheetFrame('idle', 'nw', 0, false).sheet, 'idle-nw');
  assert.equal(sheetFrame('idle', 'ne', 160 * n, false).frame, 0);
  assert.equal(sheetFrame('kneel', 'ne', 99999, false).frame, SHEET_FRAMES.kneel - 1);
  // (reduced motion: one frame; a moment's last)
  assert.equal(sheetFrame('cast', 'ne', 0, true).frame, SHEET_FRAMES.cast - 1);
  assert.equal(sheetFrame('idle', 'sw', 999, true).frame, 0);
});

test('the stand-in: mirrored to face west, breathing at ease, crouched in defeat, still for reduced motion', () => {
  assert.equal(standIn('idle', 'ne', 0, 0, false).flip, false);
  assert.equal(standIn('idle', 'nw', 0, 0, false).flip, true);
  const breaths = [0, 400, 800, 1200].map((ms) => standIn('idle', 'ne', 0, ms, false).scaleY);
  assert.ok(new Set(breaths).size > 1 && breaths.every((k) => Math.abs(k - 1) < 0.02));
  assert.equal(standIn('idle', 'ne', 0, 777, true).scaleY, 1);
  assert.deepEqual([standIn('kneel', 'se', 1, 0, false).action, standIn('kneel', 'se', 1, 0, false).col], ['hurt', 2]);
  assert.equal(standIn('cast', 'ne', 0.9, 0, false).col, 3);
  assert.equal(standIn('revive', 'ne', 1, 0, false).action, 'cast');
});

test('the dais is laid in every land\'s own ground', () => {
  for (const area of AREAS) {
    const g = kingGround(area);
    assert.equal(g.hold, FLOORS[area].hold, area);
    assert.ok(g.slot >= 0 && g.slot < 16, area);
  }
  // (two lands on one sheet still differ by their own colour)
  const tints = new Set(AREAS.map((a) => `${kingGround(a).hold}:${kingGround(a).slot}:${kingGround(a).tint}`));
  assert.ok(tints.size > 6);
});
