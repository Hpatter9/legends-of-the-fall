// MAP-SENSE (docs/notes/map-sense.md): each land is a place, its scenes written out (`src/render/landScenes.ts`), and a battlefield's ground is
// put in order (`src/sim/landSense.ts`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, boardOk, DIRS, makeBoard, standable, type Board, type Ground } from '../src/sim/board';
import { BODY_MIN, LAND_SENSE, senseLand } from '../src/sim/landSense';
import { startBattle } from '../src/sim/battle';
import { rimOf, RIM_PIECES_MAX } from '../src/render/landRimRules';
import { PLANS, sceneAt, stripsFor } from '../src/render/landScenes';
import { pathOf, trackOut } from '../src/render/trackRules';

test('every land says what place it is, in three scenes or more, each a whole map with only letters the land knows', () => {
  for (const area of AREAS) {
    const plan = PLANS[area];
    assert.ok(plan.place.length > 20 && plan.strips.length >= 3, area);
    assert.equal(new Set(plan.strips.map((s) => s.is)).size, plan.strips.length);
    for (const s of plan.strips) {
      for (const row of s.rows) {
        assert.equal(row.length, 11, `${area}, ${s.is}: a row of ${row.length}`);
        for (const ch of row) assert.ok(ch === '.' || ch in plan.key, `${area}, ${s.is}: what is "${ch}"?`);
      }
    }
    for (const row of plan.corner) for (const ch of row) assert.ok(row.length === 3 && (ch === '.' || ch in plan.key), area);
    for (const ch of Object.keys(plan.key)) assert.ok(plan.corner.join('').includes(ch) || plan.strips.some((s) => s.rows.join('').includes(ch)), `${area}: "${ch}" stands nowhere`);
  }
});

test('the two edges tell two different scenes, bare ground is most of it, and nothing stands on the track where it leaves', () => {
  for (const area of AREAS)
    for (let seed = 1; seed <= 15; seed++) {
      const b = makeBoard(seed, area);
      const [one, two] = stripsFor(b);
      assert.notEqual(one, two);
      const rim = rimOf(b);
      const n = rim.reduce((k, r) => k + r.pieces.length, 0);
      assert.ok(n <= RIM_PIECES_MAX && n >= 4, `${area}: ${n} pieces`);
      const track = PLANS[area].track ? trackOut(b) : -1;
      if (track < 0) continue;
      const end = PLANS[area].track!.end;
      for (let ring = 0; ring < 3; ring++) {
        const cell = sceneAt(b, track, -1 - ring, track);
        if (end?.ring === ring) assert.equal(cell.pieces.length, 1);
        else assert.equal(cell.pieces.length, 0, `${area}: something on the track`);
        if (!end || ring <= end.ring) assert.ok(cell.role === 'path' || cell.role === 'lava', `${area}: the track stops at ring ${ring}`);
      }
    }
});

test('the track is one walk from the heroes\' edge to the foes\', and is walked again when the ground changes', () => {
  const b = makeBoard(4, 'plains');
  const p = pathOf(b);
  assert.ok([...p].some((i) => i < b.w) && [...p].some((i) => i >= b.w * (b.d - 1)));
  assert.equal(pathOf(b), p, 'kept for the same board');
  const mid = [...p].find((i) => Math.floor(i / b.w) === 5)!;
  b.tiles[mid].rock = true;
  assert.ok(!pathOf(b).has(mid));
});

const beside = (b: Board, i: number) => DIRS.map(([du, dv]) => [(i % b.w) + du, Math.floor(i / b.w) + dv]).filter(([u, v]) => u >= 0 && v >= 0 && u < b.w && v < b.d).map(([u, v]) => v * b.w + u);
const alone = (b: Board, kind: Ground) => b.tiles.filter((t, i) => t.ground === kind && !beside(b, i).some((j) => b.tiles[j].ground === kind || b.tiles[j].ground === 'deep')).length;

test('the ground is put in order: every tile still walkable, fewer odd steps, no scrap of water or growth by itself', () => {
  assert.equal(LAND_SENSE.on, true);
  let [steps0, steps1, lone0, lone1, water] = [0, 0, 0, 0, 0];
  const steps = (b: Board) => b.tiles.reduce((n, t, i) => n + beside(b, i).filter((j) => b.tiles[j].h !== t.h).length, 0);
  for (const area of AREAS)
    for (let seed = 1; seed <= 30; seed++) {
      const was = makeBoard(seed, area);
      const b = makeBoard(seed, area);
      senseLand(b);
      assert.ok(boardOk(b), `${area} ${seed}`);
      const again = makeBoard(seed, area);
      senseLand(again);
      assert.deepEqual(again, b, 'the same board, the same order');
      steps0 += steps(was);
      steps1 += steps(b);
      for (const kind of ['water', 'ice', 'tall'] as const) {
        lone0 += alone(was, kind);
        lone1 += alone(b, kind);
      }
      // (what blocks the way is moved, never made or lost; both sides keep room to stand)
      for (const k of ['rock', 'wall', 'barrel'] as const) assert.equal(b.tiles.filter((t) => t[k]).length, was.tiles.filter((t) => t[k]).length, `${area}: ${k}`);
      assert.ok(b.tiles.filter((t, i) => standable(t) && i >= b.w * (b.d - 3)).length >= 12);
      // (a pool lies level and its bank holds it, but where nowhere better was found)
      b.tiles.forEach((t, i) => (water += t.ground === 'water' && beside(b, i).some((j) => b.tiles[j].h < t.h && b.tiles[j].ground !== 'water') ? 1 : 0));
    }
  assert.ok(steps1 < steps0 * 0.9, `${steps0} steps to ${steps1}`);
  assert.ok(lone1 < lone0 * 0.12, `${lone0} scraps to ${lone1}`);
  assert.ok(water < 40, `${water} tiles of water over a drop`);
  assert.ok(BODY_MIN >= 3);
});

test('with the switch off a fight\'s board is the one it always was', () => {
  LAND_SENSE.on = false;
  try {
    for (const area of ['plains', 'forest', 'ruins'] as const) for (let seed = 1; seed <= 5; seed++) assert.deepEqual(startBattle(seed, 'skeletons', { area }).board, makeBoard(seed, area));
  } finally {
    LAND_SENSE.on = true;
  }
});
