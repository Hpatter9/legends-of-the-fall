// WAR-TABLE (docs/notes/war-table.md, `src/warTableRules.ts`): the Armies page as a campaign map on a war-room table: where each camp
// stands, each camp's state, the roads, the camera's limits and the taps' reach.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARMIES } from '../src/sim/armies';
import {
  CAMP_SPOTS, KEEP_AT, KEEP_W, MAP, PIECE_REACH, PIECE_W, TABLE, TAP_MIN_PX, campAt, campStates, clampCam, flicker, homeCam, homeZoom,
  nextGlow, roadOf, tapAt, zoomLimits, baseRank, FLAME_LEFT, rankUps, rankMoment, RANK_MOMENT_MS, sheenAt, SHEEN_EVERY, SHEEN_MS, glintAt,
} from '../src/warTableRules';
import { ARMY_STARS } from '../src/sim/tiers';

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

test('a piece\'s base is copper to 2 stars, silver from 3, gold from 6, the flame for the last stretch, fallen at every star (WAR-TABLE-RANKS)', () => {
  const most = ARMY_STARS;
  assert.equal(most, 11);
  assert.equal(FLAME_LEFT, 2);
  const want = ['copper', 'copper', 'copper', 'silver', 'silver', 'silver', 'gold', 'gold', 'gold', 'legend', 'legend', 'fallen'];
  for (let s = 0; s <= most; s++) assert.equal(baseRank(s, most), want[s], `${s} of ${most}`);
  // (the marks follow the army's own most: with 22 stars, 6 and 12 move the base, the flame burns on 20 and 21, 22 is the fall)
  assert.equal(baseRank(5, 22), 'copper');
  assert.equal(baseRank(6, 22), 'silver');
  assert.equal(baseRank(11, 22), 'silver');
  assert.equal(baseRank(12, 22), 'gold');
  assert.equal(baseRank(19, 22), 'gold');
  assert.equal(baseRank(20, 22), 'legend');
  assert.equal(baseRank(21, 22), 'legend');
  assert.equal(baseRank(22, 22), 'fallen');
  assert.equal(baseRank(0, 0), 'copper');
});

test('a rank-up plays once for each army whose base rose since the table last showed it, none on an old save\'s first look', () => {
  assert.deepEqual(rankUps(undefined, { orcs: 'gold' }), []);
  assert.deepEqual(rankUps({ orcs: 'copper', undead: 'gold', beasts: 'silver', yokai: 'legend' }, { orcs: 'silver', undead: 'legend', beasts: 'silver', wildwood: 'gold', yokai: 'fallen' }), ['orcs', 'undead', 'yokai']);
  assert.deepEqual(rankUps({ orcs: 'gold' }, { orcs: 'silver' }), []);
});

test('the rank-up moment flashes, washes the new metal up and lights the flame; the last star topples the piece; all at once with motion reduced', () => {
  const at = (ms: number) => rankMoment(ms, false);
  assert.equal(at(0).flash, 0);
  assert.equal(at(250).flash, 1);
  assert.equal(at(900).flash, 0);
  assert.equal(at(100).wash, 0);
  assert.equal(at(1400).wash, 1);
  assert.equal(at(1200).ignite, 0);
  assert.equal(at(2000).ignite, 1);
  // (the topple: the flame out by 0.6 s, the piece still until 0.7 s, down by 1.3 s, a bounce, then still; the dust after it lands)
  assert.equal(at(0).gutter, 1);
  assert.equal(at(600).gutter, 0);
  assert.equal(at(700).fall, 0);
  assert.equal(at(1300).fall, 1);
  assert.ok(at(1450).fall < 1 && at(1450).fall > 0.9);
  assert.equal(at(1700).fall, 1);
  assert.equal(at(1300).dust, 0);
  assert.equal(at(2100).dust, 1);
  assert.equal(at(RANK_MOMENT_MS - 1).done, false);
  assert.equal(at(RANK_MOMENT_MS).done, true);
  assert.deepEqual(rankMoment(10, true), { flash: 0, wash: 1, ignite: 1, gutter: 0, fall: 1, dust: 0, done: false });
});

test('silver and gold catch a sheen now and then and gold glints twinkle, none with motion reduced', () => {
  const sweeps = Array.from({ length: SHEEN_EVERY }, (_, ms) => sheenAt(ms, 0.3, false)).filter((v) => v !== null);
  assert.ok(sweeps.length >= SHEEN_MS - 1 && sweeps.length <= SHEEN_MS + 1);
  assert.ok(sweeps.every((v) => v! >= 0 && v! < 1));
  assert.equal(sheenAt(SHEEN_EVERY * 0.7, 0.3, true), null);
  const glints = Array.from({ length: 5000 }, (_, ms) => glintAt(ms, 2, false));
  assert.ok(Math.max(...glints) > 0.9 && glints.some((v) => v === 0));
  assert.equal(glintAt(1234, 2, true), 0);
});
