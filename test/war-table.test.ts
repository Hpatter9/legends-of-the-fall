// WAR-TABLE (docs/notes/war-table.md, `src/warTableRules.ts`): the Armies page as a campaign map on a war-room table: where each camp
// stands, each camp's state, the roads, the camera's limits and the taps' reach.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARMIES } from '../src/sim/armies';
import {
  CAMP_SPOTS, KEEP_AT, KEEP_W, MAP, PIECE_REACH, PIECE_W, TABLE, TAP_MIN_PX, campAt, campStates, clampCam, flicker, homeCam, homeZoom,
  nextGlow, roadOf, tapAt, zoomLimits,
} from '../src/warTableRules';

const camps = ARMIES.map((_, i) => campAt(i));

test('every army has a camp on the map, clear of the keep, the map\'s edge and each other', () => {
  assert.ok(CAMP_SPOTS.length >= ARMIES.length, 'a spot for every army');
  for (const [x, y] of camps) {
    assert.ok(x - PIECE_W / 2 > MAP.x + 30 && x + PIECE_W / 2 < MAP.x + MAP.w - 30, `on the map across (${x})`);
    assert.ok(y - 160 > MAP.y && y + 60 < MAP.y + MAP.h, `on the map down (${y})`);
    assert.ok(Math.hypot(x - KEEP_AT[0], y - KEEP_AT[1]) > (KEEP_W * 1.2) / 2 + PIECE_W / 2 + 30, 'clear of the keep\'s plinth');
  }
  for (let i = 0; i < camps.length; i++)
    for (let j = i + 1; j < camps.length; j++)
      assert.ok(Math.hypot(camps[i][0] - camps[j][0], camps[i][1] - camps[j][1]) > 2 * PIECE_REACH + 20, `${ARMIES[i].id} and ${ARMIES[j].id} apart`);
  // (the first armies nearest the keep, the last furthest out)
  const reach = camps.map(([x, y]) => Math.hypot(x - KEEP_AT[0], y - KEEP_AT[1]));
  assert.ok(reach[0] < reach[reach.length - 1]);
  // (the keep is the map's heart)
  assert.deepEqual(KEEP_AT, [MAP.x + MAP.w / 2, MAP.y + MAP.h / 2]);
  assert.ok(MAP.x > 0 && MAP.y > 0 && MAP.x + MAP.w < TABLE.w && MAP.y + MAP.h < TABLE.h, 'the map lies on the table, its edge showing');
});

test('a camp is beaten, the next to fight, met, or a mystery not yet met', () => {
  assert.deepEqual(campStates([true, true, true, false], [true, false, false, false]), ['beaten', 'next', 'met', 'unmet']);
  assert.deepEqual(campStates([true, false, false], [false, false, false]), ['next', 'unmet', 'unmet'], 'a new save: the first army next');
  assert.deepEqual(campStates([true, true], [true, true]), ['beaten', 'beaten'], 'every army beaten: none next');
  // (an army opened out of turn and not cleared is met; only the first open and uncleared is next)
  assert.deepEqual(campStates([true, true, true], [false, false, true]), ['next', 'met', 'beaten']);
  // (one next at most, and never an army not met)
  for (let mask = 0; mask < 1 << 6; mask++) {
    const open = [0, 1, 2].map((i) => !!(mask & (1 << i)));
    const cleared = [0, 1, 2].map((i) => open[i] && !!(mask & (8 << i)));
    const st = campStates(open, cleared);
    assert.ok(st.filter((s) => s === 'next').length <= 1);
    st.forEach((s, i) => assert.equal(s === 'unmet', !open[i]));
  }
});

test('a road runs from the keep to its camp, bending a little, the same each time', () => {
  camps.forEach((c, i) => {
    const r = roadOf(c, i);
    assert.deepEqual(r.from, [...KEEP_AT]);
    assert.deepEqual(r.to, [...c]);
    const len = Math.hypot(c[0] - KEEP_AT[0], c[1] - KEEP_AT[1]);
    const mid = [(c[0] + KEEP_AT[0]) / 2, (c[1] + KEEP_AT[1]) / 2];
    const bend = Math.hypot(r.via[0] - mid[0], r.via[1] - mid[1]);
    assert.ok(bend > 0 && bend < len * 0.25, 'a gentle bend');
    assert.deepEqual(roadOf(c, i), r);
  });
});

test('the camera stays over the table, zooms from the whole table to about four screens across, and opens on the next army', () => {
  for (const [vw, vh] of [[393, 700], [360, 628], [412, 763]]) {
    const { min, max } = zoomLimits(vw, vh);
    assert.ok(Math.abs(min - Math.min(vw / TABLE.w, vh / TABLE.h)) < 1e-9, 'out to the whole table');
    assert.ok(max * MAP.w >= 3.9 * vw);
    // (it opens with the map two and a half screens across: about two to three screens to pan each way)
    const s = homeZoom(vw, vh);
    assert.ok((s * MAP.w) / vw > 2.3 && (s * MAP.w) / vw < 2.7);
    assert.ok((s * MAP.h) / vh > 2 && (s * MAP.h) / vh < 4);
    for (const c of [{ x: -999, y: -999, s: 9 }, { x: 9999, y: 9999, s: 0.01 }, { x: 700, y: 1100, s }]) {
      const k = clampCam(c, vw, vh);
      assert.ok(k.s >= min - 1e-9 && k.s <= max + 1e-9);
      const hw = vw / 2 / k.s;
      const hh = vh / 2 / k.s;
      if (hw * 2 < TABLE.w) assert.ok(k.x - hw >= -1e-6 && k.x + hw <= TABLE.w + 1e-6, 'never past the table across');
      else assert.equal(k.x, TABLE.w / 2);
      if (hh * 2 < TABLE.h) assert.ok(k.y - hh >= -1e-6 && k.y + hh <= TABLE.h + 1e-6, 'never past the table down');
      else assert.equal(k.y, TABLE.h / 2);
    }
    // (opening on a camp: it is in view, and the keep's side of it too)
    for (const c of camps) {
      const k = homeCam(vw, vh, c);
      const sx = (c[0] - k.x) * k.s + vw / 2;
      const sy = (c[1] - k.y) * k.s + vh / 2;
      assert.ok(sx > 40 && sx < vw - 40 && sy > 60 && sy < vh - 40, `the next camp in view (${sx.toFixed(0)}, ${sy.toFixed(0)})`);
    }
  }
});

test('a tap finds the camp under the finger, a finger\'s size at least at every zoom, or the keep, or nothing', () => {
  camps.forEach(([x, y], i) => {
    assert.deepEqual(tapAt([x, y - 30], 1, camps), { kind: 'camp', i });
    assert.deepEqual(tapAt([x + PIECE_REACH - 2, y - 30], 1, camps), { kind: 'camp', i });
  });
  assert.deepEqual(tapAt([KEEP_AT[0], KEEP_AT[1] - 30], 1, camps), { kind: 'keep' });
  assert.equal(tapAt([MAP.x + 40, MAP.y + 40], 1, camps), null, 'the bare map');
  // (zoomed right out, the reach grows so it is still 44 px across on the screen)
  for (const s of [0.2, 0.26, 0.5, 1, 2]) {
    const reachPx = Math.max(PIECE_REACH, TAP_MIN_PX / s) * s;
    assert.ok(reachPx * 2 >= 44, `at ${s}: ${reachPx * 2} px`);
    const [x, y] = camps[0];
    assert.deepEqual(tapAt([x + (TAP_MIN_PX / s) * 0.95, y - 30], s, camps)?.kind === 'camp' || s >= TAP_MIN_PX / PIECE_REACH, true);
  }
});

test('the candles flicker and the next army glows, both still with motion reduced', () => {
  assert.equal(flicker(1234, 1, true), 1);
  assert.equal(nextGlow(1234, true), 1);
  const f = [0, 100, 200, 300, 400].map((t) => flicker(t, 0.5, false));
  assert.ok(new Set(f.map((v) => v.toFixed(3))).size > 2 && f.every((v) => v > 0.8 && v < 1.2));
  assert.ok(nextGlow(800, false) !== nextGlow(0, false));
});
