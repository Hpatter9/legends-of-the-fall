// LONG-ROAD 2: the road map's rules (src/roadMapRules.ts): the stretches shown, where each stage stands, the bands, the waystones' states,
// the camera's limits and what a tap finds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  artUrl, bandWords, clampRoadCam, focusStage, homeRoadCam, LAND_INK, legBand, markLine, ROAD_ART, ROAD_MAP, roadLine, roadTap, roadZoom, shownLegs,
  stageAt, stageKind, stoneGlow, stoneState, SHOWN_AHEAD, SHOWN_MIN, worldH,
} from '../src/roadMapRules';
import { AREAS } from '../src/sim/board';
import { legArmy, roadLand, STRETCH } from '../src/sim/road';

test('the map shows the stretches walked and two past the furthest, never fewer than three', () => {
  assert.equal(shownLegs(0, 0, null), SHOWN_MIN);
  assert.equal(shownLegs(2, 27, null), 3 + SHOWN_AHEAD);
  assert.equal(shownLegs(7, 79, 74), 8 + SHOWN_AHEAD);
  assert.equal(shownLegs(1, 12, 55), 6 + SHOWN_AHEAD);
  assert.equal(worldH(4), 4 * ROAD_MAP.band + ROAD_MAP.pad * 2);
});

test('the road climbs from the foot: each stage above the last, inside the scroll, within its own stretch’s band', () => {
  const legs = 6;
  let prev = Infinity;
  for (let st = 1; st <= legs * STRETCH; st++) {
    const [x, y] = stageAt(st, legs);
    assert.ok(y < prev, `stage ${st} above stage ${st - 1}`);
    prev = y;
    assert.ok(x > 120 && x < ROAD_MAP.w - 120, `stage ${st} inside the scroll (${x})`);
    const b = legBand(Math.ceil(st / STRETCH), legs);
    assert.ok(y > b.y0 && y < b.y1, `stage ${st} in its band`);
  }
  // (it winds: it swings both sides of the middle within a stretch or two)
  const xs = Array.from({ length: 20 }, (_, i) => stageAt(i + 1, legs)[0]);
  assert.ok(Math.min(...xs) < ROAD_MAP.w / 2 - 120 && Math.max(...xs) > ROAD_MAP.w / 2 + 120);
  // (the line drawn runs from below the first stage to past the last)
  const line = roadLine(legs);
  assert.ok(line[0][1] > stageAt(1, legs)[1] && line[line.length - 1][1] < stageAt(legs * STRETCH, legs)[1]);
});

test('every stretch’s band is its army’s and its land’s, with its piece on the scroll clear of the road', () => {
  const legs = 12;
  for (let leg = 1; leg <= legs; leg++) {
    const b = legBand(leg, legs);
    assert.equal(b.army, legArmy(leg).id);
    assert.equal(b.land, roadLand(leg));
    assert.ok(b.piece[0] >= 80 && b.piece[0] <= ROAD_MAP.w - 80, `stretch ${leg}'s piece on the scroll`);
    for (let st = (leg - 1) * STRETCH + 1; st <= leg * STRETCH; st++) {
      const [x, y] = stageAt(st, legs);
      assert.ok(Math.hypot(x - b.piece[0], y - b.piece[1]) > 150, `stretch ${leg}'s piece clear of stage ${st}`);
    }
    assert.match(bandWords(b), new RegExp(legArmy(leg).name));
  }
  assert.match(bandWords(legBand(10, legs)), /lap 2/);
  for (const a of AREAS) assert.match(LAND_INK[a], /^#[0-9a-f]{6}$/);
});

test('the marks: a mid-boss at the fifth, a waystone at the tenth; waystones lit once claimed, the next beckoning', () => {
  assert.equal(stageKind(5), 'boss');
  assert.equal(stageKind(10), 'waystone');
  assert.equal(stageKind(25), 'boss');
  assert.equal(stageKind(7), 'fight');
  assert.deepEqual([1, 2, 3, 4].map((n) => stoneState(n, 2)), ['lit', 'lit', 'next', 'unlit']);
  assert.equal(stoneGlow(1234, 'unlit', false), 0);
  assert.equal(stoneGlow(1234, 'lit', true), 1);
  assert.ok(stoneGlow(0, 'next', true) < stoneGlow(0, 'lit', true));
});

test('the camera: the scroll fills the width at its widest, never past its edges; a visit opens on the player’s place', () => {
  const [vw, vh] = [361, 420];
  const legs = 5;
  const z = roadZoom(vw);
  const far = clampRoadCam({ x: -500, y: -500, s: 0.0001 }, vw, vh, legs);
  assert.equal(far.s, z.min);
  assert.equal(far.x, ROAD_MAP.w / 2);
  assert.ok(far.y - vh / 2 / far.s >= 0);
  const near = clampRoadCam({ x: 1e6, y: 1e6, s: 99 }, vw, vh, legs);
  assert.equal(near.s, z.max);
  assert.ok(near.x + vw / 2 / near.s <= ROAD_MAP.w + 1e-6 && near.y + vh / 2 / near.s <= worldH(legs) + 1e-6);
  // (the home view holds the stage the player stands at, low in the view with the road ahead above it)
  for (const [paid, going] of [[0, null], [2, null], [2, 24], [7, 74]] as const) {
    const st = focusStage(paid, going);
    const c = homeRoadCam(vw, vh, shownLegs(paid, 0, going), st);
    const [x, y] = stageAt(st, shownLegs(paid, 0, going));
    const sy = (y - c.y) * c.s + vh / 2;
    const sx = (x - c.x) * c.s + vw / 2;
    assert.ok(sx > 0 && sx < vw && sy > vh * 0.3 && sy < vh, `stage ${st} on the home view (${sx}, ${sy})`);
  }
  assert.equal(focusStage(2, null), 21);
  assert.equal(focusStage(2, 24), 24);
});

test('a tap finds the waystone, boss or army under the finger, a finger’s size at any zoom, and nothing on bare road', () => {
  const legs = 5;
  const s = 0.4;
  const w2 = stageAt(20, legs);
  assert.deepEqual(roadTap([w2[0] + 20, w2[1] - 30], s, legs), { kind: 'waystone', n: 2 });
  const b3 = stageAt(25, legs);
  assert.deepEqual(roadTap([b3[0] - 10, b3[1] + 10], s, legs), { kind: 'boss', stage: 25 });
  const p = legBand(4, legs).piece;
  assert.deepEqual(roadTap([p[0], p[1] - 70], s, legs), { kind: 'army', leg: 4 });
  // (an ordinary stage between them is nothing to tap)
  const s7 = stageAt(7, legs);
  assert.equal(roadTap([s7[0] + 400 > ROAD_MAP.w ? s7[0] - 380 : s7[0] + 380, s7[1]], 2, legs), null);
  // (zoomed far out, a finger still finds a waystone: 24 px on the screen)
  const out = 0.1;
  assert.deepEqual(roadTap([w2[0] + 200, w2[1]], out, legs), { kind: 'waystone', n: 2 });
});

test('the line under the map says what a mark is: a lit waystone where it starts from and its gold, one ahead what it pays', () => {
  assert.match(markLine(null, 0, 0), /Reach a waystone/);
  assert.match(markLine(null, 2, 27), /Tap a lit waystone/);
  assert.equal(markLine({ kind: 'waystone', n: 1 }, 2, 27), 'Waystone 1 · start from stage 11 with 655 gold');
  assert.match(markLine({ kind: 'waystone', n: 3 }, 2, 27), /^Waystone 3 · stage 30 · .*last boss · pays 12 stones/);
  assert.match(markLine({ kind: 'boss', stage: 15 }, 2, 27), /^Stage 15 · .*mid-boss · beaten$/);
  assert.match(markLine({ kind: 'boss', stage: 35 }, 2, 27), /mid-boss$/);
  assert.match(markLine({ kind: 'army', leg: 10 }, 2, 27), /Stages 91 to 100 .* lap 2/);
});

test('the paintings drop in by file name; until then the war table’s pieces stand in, and the build serves and caches what landed', () => {
  assert.equal(artUrl('waystone-lit', []), null);
  assert.equal(artUrl('pin-boss', []), 'ui/war-table/dagger.webp');
  assert.equal(artUrl('scroll', []), 'ui/war-table/map.webp');
  assert.equal(artUrl('pin-stage', []), null);
  for (const a of ROAD_ART) assert.equal(artUrl(a, [a]), `ui/long-road/${a}.webp`);
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /src\/art\/long-road/);
  assert.match(build, /UI_FILES\.push\(`ui\/long-road\/\$\{f\}\.webp`\)/);
  // (the pack writes the names the map asks for)
  const pack = readFileSync('tools/long-road/pack.py', 'utf8');
  for (const a of ROAD_ART) assert.ok(pack.includes(`'${a}'`), `pack.py writes ${a}`);
});

test('LONG-ROAD 3: the marks\' medals drop in by file name, each mark won shown once its painting lands', async () => {
  const { markPictures, MARK_ART } = await import('../src/roadMapRules');
  const { WAYSTONES } = await import('../src/sim/road');
  for (const r of WAYSTONES) if (r.mark) assert.ok(MARK_ART[r.mark], r.mark);
  assert.deepEqual(markPictures(['Roadwarden', 'Wayfarer'], []), []);
  assert.deepEqual(markPictures(['Roadwarden', 'Wayfarer', 'Long Road: waystone 30'], ['medal-wayfarer']), [{ mark: 'Wayfarer', url: 'ui/long-road/medal-wayfarer.webp' }]);
  const pack = readFileSync('tools/long-road/pack.py', 'utf8');
  for (const f of Object.values(MARK_ART)) assert.ok(pack.includes(`'${f}'`), f);
});
