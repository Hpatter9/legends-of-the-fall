// MAP-SENSE (docs/notes/map-sense.md): each land is a place, its scenes written out (`src/render/landScenes.ts`), and a battlefield's ground is
// put in order (`src/sim/landSense.ts`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, boardOk, DIRS, makeBoard, standable, type Board, type Ground } from '../src/sim/board';
import { BODY_MIN, LAND_SENSE, ROAD_SENSE, roadSenseNow, senseLand } from '../src/sim/landSense';
import { armyRun, chainOf, type Run } from '../src/sim/run';
import { startRoad } from '../src/sim/road';
import { newCastle } from '../src/sim/castle';
import { startBattle } from '../src/sim/battle';
import { rimOf, RIM_PIECES_MAX } from '../src/render/landRimRules';
import { PLANS, sceneAt, stripsFor } from '../src/render/landScenes';
import { dryLand, roadNames, ROADS, roadsideOf, roadTrack } from '../src/render/roadScenes';
import { sceneDepth } from '../src/sim/armyRoad';
import { contactPairs } from '../src/sim/chain';
import { ARMIES, landOf } from '../src/sim/armies';
import { ARMY_SCENARIOS, planScenario } from '../src/sim/scenario';
import { FLOORS } from '../src/render/floorRules';
import { LAND_PIECES } from '../src/render/landPiecesData';
import { readFileSync } from 'node:fs';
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
// (a river's own tiles, between its bridges, are no scraps: `stream`)
const alone = (b: Board, kind: Ground) => b.tiles.filter((t, i) => t.ground === kind && !t.stream && !beside(b, i).some((j) => b.tiles[j].ground === kind || b.tiles[j].ground === 'deep')).length;

test('the ground is put in order: every tile still walkable, no scrap of water or growth by itself, and (with every part on) fewer odd steps', () => {
  // (every part of the rule is held to its word here, the three that are off in the game too)
  const shipped = { ...LAND_SENSE };
  Object.assign(LAND_SENSE, { on: true, levels: true, lava: true, rocks: true });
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
  Object.assign(LAND_SENSE, shipped);
});

test('as the game plays: water, ice and growth are gathered, no height or boulder is moved but a pool\'s own bed', () => {
  assert.deepEqual(LAND_SENSE, { on: true, levels: false, water: true, lava: false, tall: true, rocks: false });
  let [lone0, lone1, moved, tiles] = [0, 0, 0, 0];
  for (const area of AREAS) for (let seed = 1; seed <= 30; seed++) {
    const was = makeBoard(seed, area);
    const b = makeBoard(seed, area);
    senseLand(b);
    assert.ok(boardOk(b), `${area} ${seed}`);
    b.tiles.forEach((t, i) => {
      assert.equal(!!t.rock, !!was.tiles[i].rock, `${area} ${seed}: a boulder at ${i}`);
      assert.equal(t.ground === 'lava', was.tiles[i].ground === 'lava', `${area} ${seed}: the lava at ${i}`);
      if (t.h !== was.tiles[i].h) moved++, assert.ok(t.ground === 'water', `${area} ${seed}: the height of ${i}`);
      tiles++;
    });
    for (const kind of ['water', 'ice', 'tall'] as const) (lone0 += alone(was, kind)), (lone1 += alone(b, kind));
  }
  assert.ok(moved < tiles * 0.02, `${moved} of ${tiles} heights moved`);
  assert.ok(lone1 < lone0 * 0.12, `${lone0} scraps to ${lone1}`);
});

test('with the switch off a fight\'s board is the one it always was', () => {
  LAND_SENSE.on = false;
  for (const area of ['plains', 'forest', 'ruins'] as const) for (let seed = 1; seed <= 5; seed++) assert.deepEqual(startBattle(seed, 'skeletons', { area }).board, makeBoard(seed, area));
  LAND_SENSE.on = true;
});

// ---- an army's road ------------------------------------------------------------------------------------------------------------------

const boss = (n: number) => n === 8 || n === 15;
const atlasOf = (hold: string): string => readFileSync(`src/render/assault${hold === 'orc' ? 'Orc' : hold[0].toUpperCase() + hold.slice(1)}Atlas.ts`, 'utf8');

test('every army\'s road is a journey of five places, in order, each piece of it on the sheets of the lands it is fought on', () => {
  for (const theme of ARMY_SCENARIOS) {
    const plan = ROADS[theme]!;
    assert.ok(plan, theme);
    assert.equal(plan.chapters.length, 5);
    assert.deepEqual([...plan.chapters].sort((a, b) => a.to - b.to), plan.chapters);
    for (const c of plan.chapters) for (const s of c.strips) for (const row of s) {
      assert.equal(row.length, 12, `${theme}: ${c.place}`);
      for (const ch of row) assert.ok(ch === '.' || ch in plan.key, `${theme}: what is "${ch}"?`);
    }
    for (const ch of Object.keys(plan.key)) assert.ok(plan.chapters.some((c) => c.strips.some((s) => s.join('').includes(ch))), `${theme}: "${ch}" stands nowhere`);
    const army = ARMIES.find((a) => a.id === theme)!;
    const lands = new Set(Array.from({ length: 40 }, (_, seed) => landOf(army, seed)));
    for (const area of lands) {
      const atlas = atlasOf(FLOORS[area].hold);
      for (const n of roadNames(theme, area)) assert.ok(n.startsWith('land:') ? n.slice(5) in LAND_PIECES : new RegExp(`\\n  ${n}: \\{ r: \\[`).test(atlas), `${theme} on ${area}: no ${n}`);
    }
  }
});

test('one track runs the whole road: out of each section where the next one\'s comes in, on ground a man can walk', () => {
  for (const theme of ARMY_SCENARIOS)
    for (let seed = 1; seed <= 3; seed++) {
      const c = planScenario(seed, theme, 15, boss).sections;
      c.forEach((s, k) => {
        const track = roadTrack(s.board);
        assert.ok(track.size >= 8, `${theme}/${seed}/${k + 1}: a track of ${track.size}`);
        for (const i of track) assert.ok(standable(s.board.tiles[i]));
        if (!k) return;
        const old = c[k - 1];
        const before = roadTrack(old.board);
        const met = contactPairs(old, s).some(({ n, p }) => track.has(n[1] * s.board.w + n[0]) && [-1, 0, 1].some((by) => before.has(p[1] * old.board.w + p[0] + by) || before.has((p[1] + by) * old.board.w + p[0])));
        assert.ok(met, `${theme}/${seed}: the track breaks between waves ${k} and ${k + 1}`);
      });
    }
});

test('nothing tall stands before the road or by a join, and the road\'s own tiles are left alone', () => {
  for (const theme of ARMY_SCENARIOS) {
    const key = Object.values(ROADS[theme]!.key);
    for (const s of planScenario(2, theme, 15, boss).sections) {
      const b = s.board;
      const beside = roadsideOf(b, sceneDepth(b), s.rot)!;
      let n = 0;
      for (const [i, x] of beside) {
        assert.ok(b.tiles[i].scene && !b.tiles[i].ring);
        if (!x.pieces.length) continue;
        n++;
        const [u, v] = [i % b.w, Math.floor(i / b.w)];
        const low = key.some((m) => m.low && [m.name, ...Object.values(m.by ?? {}).map((x) => (typeof x === 'string' || Array.isArray(x) ? x : x.name))].flat().includes(x.pieces[0].name));
        if (!low) for (const p of [b.road!.in, b.road!.out]) assert.ok(Math.hypot(p[0] - u, p[1] - v) >= 4.6, `${theme}: ${x.pieces[0].name} by a join`);
      }
      assert.ok(n <= 90, `${theme}/${s.wave}: ${n} pieces`);
    }
  }
});

test('beside a road only a stream and a lake are drawn as water: no pool stands by itself on a hillside', () => {
  let dry = 0;
  for (const theme of ['labyrinth', 'infernal', 'yokai'] as const)
    for (const { board: b } of planScenario(4, theme, 15, boss).sections)
      for (const t of b.tiles) {
        if (dryLand(b, t)) dry++;
        else if ((t.scene === 'water' || t.scene === 'lava') && !t.ring) assert.ok(t.stream || t.ground === 'deep');
      }
  assert.ok(dry > 50, `${dry} pools drawn as land`);
});

// ---- the road's ground put in order -----------------------------------------------------------------------------------------------------

test('an army\'s road put in order: no ice or growth alone on it and little lava, its rivers, arenas, heights and what blocks the way as they were', () => {
  let [was, hot0, hot1] = [0, 0, 0];
  for (const theme of ARMY_SCENARIOS) for (let seed = 1; seed <= 3; seed++) {
    const old = planScenario(seed, theme, 15, boss).sections;
    const now = planScenario(seed, theme, 15, boss, undefined, 2).sections;
    now.forEach((s, k) => {
      const [a, b] = [old[k].board, s.board];
      const where = `${theme}/${seed}/${k + 1}`;
      if (s.boss) return assert.deepEqual(b, a, `${where}: an arena is left as it is`);
      assert.ok(boardOk(b), where);
      b.tiles.forEach((t, i) => {
        const o = a.tiles[i];
        assert.deepEqual([t.h, t.rock, t.wall, t.barrel, t.bridge, t.scene, t.stream, t.tree], [o.h, o.rock, o.wall, o.barrel, o.bridge, o.scene, o.stream, o.tree], where);
        if (o.stream || o.scene || o.ground === 'water' || o.ground === 'shrine') assert.equal(t.ground, o.ground, `${where}: ${i}`);
      });
      for (const kind of ['ice', 'tall'] as const) {
        was += alone(a, kind);
        assert.equal(alone(b, kind), 0, `${where}: ${kind} by itself`);
      }
      // (lava is laid where a level place for a body is near; it is never let on to a step)
      hot0 += alone(a, 'lava');
      hot1 += alone(b, 'lava');
    });
  }
  assert.ok(was > 500, `${was} scraps before`);
  assert.ok(hot1 < hot0 * 0.35, `${hot0} tiles of lava by themselves to ${hot1}`);
});

test('a run begun with the road\'s switch on keeps its road, and one begun before it walks the road it had', () => {
  const on = ROAD_SENSE.on;
  try {
    ROAD_SENSE.on = false;
    const before = armyRun(5, 'ogres');
    assert.equal(before.roadSense, undefined);
    ROAD_SENSE.on = true;
    const after = armyRun(5, 'ogres');
    assert.equal(after.roadSense, roadSenseNow());
    assert.equal(startRoad(['knight'], newCastle(), 3).roadSense, roadSenseNow(), 'the Long Road too');
    const saved = (r: Run): Run => JSON.parse(JSON.stringify(r));
    const old = JSON.stringify(chainOf(saved(before)));
    const laid = JSON.stringify(chainOf(saved(after)));
    assert.notEqual(laid, old);
    // (the switch turned under a run already begun changes nothing of it)
    assert.equal(JSON.stringify(chainOf(saved(before))), old);
    ROAD_SENSE.on = false;
    assert.equal(JSON.stringify(chainOf(saved(after))), laid);
  } finally {
    ROAD_SENSE.on = on;
  }
});
