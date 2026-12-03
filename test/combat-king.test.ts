import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AREAS } from '../src/sim/board';
import { REVIVE_MS } from '../src/sim/lives';
import { FLOORS } from '../src/render/floorRules';
import { CAST_HAND } from '../src/kingHandData';
import { CAST_MS, facingTo, FACINGS, frameAt, IDLE_FULL_MS, IDLE_MS, KING_CELL, KING_SHEETS, kingFacing, kingGround, kingPose, MARGIN, RELEASE_AT, RELEASE_HOLD, REVIVE_HOLD, REVIVE_LEAD, RISE_MS, reviveBeats, sheetFile, SHEET_FRAMES, sheetFrame, standIn, swayAt, type PoseState } from '../src/kingRigRules';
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
  // (LIVELY: an idle is one breath of IDLE_MS, whatever its frames)
  assert.equal(sheetFrame('idle', 'nw', 0, false).sheet, 'idle-nw');
  assert.equal(sheetFrame('idle', 'ne', IDLE_MS, false).frame, 0);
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

test('LIVELY: the frames are timed, not ticked: an idle lingers at the breath\'s top and foot, a cast holds its release, a kneel eases into its last pose', () => {
  // (an idle: the frames at the breath's turn last longer than those between)
  const lengths = new Map<number, number>();
  for (let ms = 0; ms < IDLE_MS; ms += 5) {
    const f = frameAt('idle-ne', 8, ms);
    lengths.set(f, (lengths.get(f) ?? 0) + 5);
  }
  assert.equal(lengths.size, 8, 'every frame plays');
  assert.ok(lengths.get(0)! > lengths.get(2)! && lengths.get(4)! > lengths.get(6)!, 'held at the top and foot of the breath');
  // (a cast: the release frame, the one painted at the third of six, holds for a beat at the release)
  for (const n of [6, 12]) {
    const r = Math.ceil(n * 0.42) - 1;
    assert.equal(frameAt('cast', n, (RELEASE_AT + RELEASE_HOLD / 2) * CAST_MS), r, `${n} frames: the release`);
    assert.ok(frameAt('cast', n, RELEASE_AT * CAST_MS * 0.5) < r, 'the wind-up before it');
    assert.equal(frameAt('cast', n, CAST_MS), n - 1, 'and back at ease by the end');
  }
  // (a kneel eases out into its last pose and holds it, played from its own start)
  const kneel = [0, 150, 300, 600, 900, 2000].map((ms) => frameAt('kneel', 6, ms));
  assert.deepEqual(kneel, [...kneel].sort((a, b) => a - b), 'never goes back');
  assert.ok(kneel[1] >= 1 && kneel[5] === 5, 'quick into it, then held');
  // (a fuller revive loops its last four frames while the hero is being raised; the first sheets hold their last)
  const held = new Set([2000, 2170, 2340, 2510].map((ms) => frameAt('revive', 12, ms)));
  assert.deepEqual([...held].sort((a, b) => a - b), [8, 9, 10, 11]);
  assert.equal(frameAt('revive', 6, 5000), 5);
});

test('LIVELY: a fuller idle is drawn for one view and mirrored for its twin; the moments are mirrored to face west', () => {
  const first = () => 8;
  const fuller = (sheet: string) => (sheet === 'idle-ne' || sheet === 'idle-se' ? 16 : sheet === 'cast' ? 12 : 8);
  assert.deepEqual(sheetFrame('idle', 'nw', 0, false, first).sheet, 'idle-nw', 'the first sheets: each view its own');
  const nw = sheetFrame('idle', 'nw', 0, false, fuller);
  const sw = sheetFrame('idle', 'sw', 0, false, fuller);
  assert.deepEqual([nw.sheet, nw.flip, sw.sheet, sw.flip], ['idle-ne', true, 'idle-se', true], 'fuller: the twin view mirrored');
  assert.equal(sheetFrame('cast', 'nw', 0, false, fuller).flip, true);
  assert.equal(sheetFrame('cast', 'ne', 0, false, fuller).flip, false);
  assert.ok(Math.max(...Array.from({ length: 50 }, (_, i) => sheetFrame('idle', 'ne', (i * IDLE_FULL_MS) / 50, false, fuller).frame)) >= 12, 'a fuller idle plays all its frames (over its own, slower breath: ART-WIRE-5)');
});

test('LIVELY: the body sways a little on its disc, on a period of its own; reduced motion holds it still', () => {
  const sw = Array.from({ length: 40 }, (_, i) => swayAt(i * 100, false).skew);
  assert.ok(Math.max(...sw) > 0.01 && Math.max(...sw.map(Math.abs)) < 0.03);
  assert.deepEqual(swayAt(1234, true), { skew: 0, dx: 0 });
});

test('ART-WIRE-5: a sixteen-frame idle breathes slower, every frame playing, none flickering; a west view with no sheet mirrors its twin', () => {
  const lengths = new Map<number, number>();
  for (let ms = 0; ms < IDLE_FULL_MS; ms += 5) {
    const f = frameAt('idle-ne', 16, ms);
    lengths.set(f, (lengths.get(f) ?? 0) + 5);
  }
  assert.equal(lengths.size, 16, 'every frame plays');
  assert.ok(Math.min(...lengths.values()) >= 120, `no frame shorter than 120 ms (${Math.min(...lengths.values())})`);
  assert.equal(frameAt('idle-ne', 16, IDLE_FULL_MS), 0, 'one breath, then round again');
  // (the eight-frame idles keep their breath)
  assert.equal(frameAt('idle-ne', 8, IDLE_MS), 0);
  // (the west idle not cut: drawn from the east twin, mirrored, as soon as it is known to be missing)
  const noWest = (sheet: string) => (sheet === 'idle-nw' || sheet === 'idle-sw' ? 0 : undefined);
  assert.deepEqual(sheetFrame('idle', 'nw', 0, false, noWest), { sheet: 'idle-ne', frame: 0, flip: true });
  assert.deepEqual(sheetFrame('idle', 'sw', 0, false, noWest), { sheet: 'idle-se', frame: 0, flip: true });
  // (the cast of twelve frames releases on its sixth, frame 5, where the owner's paintings thrust the hand)
  assert.equal(frameAt('cast', 12, (RELEASE_AT + RELEASE_HOLD / 2) * CAST_MS), 5);
});

test('ART-WIRE-5: every ruler\'s casting hand is measured from its painted cast, ahead of it and up at its reach', () => {
  for (const r of ['ash_empress', 'ember_sovereign', 'frost_witch', 'gilded_necromancer', 'iron_stag', 'moon_oracle', 'rose_duchess', 'starlit_empress', 'storm_corsair', 'sun_viper']) {
    const h = CAST_HAND[r];
    assert.ok(h, r);
    assert.ok(h[0] > 0.1 && h[0] < 0.5, `${r}: ahead of the king (${h[0]})`);
    assert.ok(h[1] < -0.6 && h[1] > -1, `${r}: up at the reach of its arm (${h[1]})`);
  }
});
