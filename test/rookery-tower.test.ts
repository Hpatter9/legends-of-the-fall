// ROOKERY-TOWER (docs/notes/rookery-tower.md): the raven tower's room as data (`rookeryTowerRules.ts`). Where the room's things stand,
// each raven's place at home, where it is through a draw by the flight's own times (on its perch, over the desk, out through the window
// to its land on the horizon, home to its perch with its reply), the outrider lost in the sky, reduced motion, the room laid whole and
// as its upper part at each phone, and that the staging cannot reach the draw.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { BACK_MS, CALM_AT, flightPlan, OUT_MS, SEAL_MS } from '../src/rookeryRules';
import {
  AT_HOME, DESK_LETTER, facesLeft, homeOf, homeSpot, HORIZON, horizonOf, landOf, landsOf, letterGoneAt, onScreen, OUT_PARTS, PERCHES, restOf, roomFit, ROOM_TALL, SIDE_CROP, SILL, SKY_BOX,
  TOWER_LOST_AT, towerRavenAt, UPPER, upperFit, WINDOW, WINDOW_MID, type TowerBird,
} from '../src/rookeryTowerRules';
import { REGION_ON_MAP } from '../src/ravenShared';
import { HERO_LETTERS } from '../src/ravenLetters';
import { ALL_HEROES } from '../src/sim/units';
import type { Pull } from '../src/sim/meta';
import type { Area } from '../src/sim/board';

const sharp: typeof import('sharp').default = createRequire(__filename)('sharp');
const plea = (kind: string, have: number, need = 14): Pull => ({ kind, isNew: false, shards: 0, unlock: 1, have, need });
const oath = (kind: string): Pull => ({ kind, isNew: false, shards: 1 });
const answer = (kind: string): Pull => ({ kind, isNew: true, shards: 0 });
const ten = (salt = 0): Pull[] => ALL_HEROES.slice(salt % 50, (salt % 50) + 10).map((k, i) => (i % 3 ? oath(k) : plea(k, 3)));
const inWindow = (x: number, y: number): boolean => x > WINDOW.x0 && x < WINDOW.x1 && y > WINDOW.y0 && y < WINDOW.y1;

test('the room: ten perches and the sill, none in the window, all in the upper part and clear of the sides', () => {
  assert.equal(PERCHES.length, 10);
  assert.equal(AT_HOME, 11);
  for (const [x, y] of PERCHES) {
    assert.ok(!inWindow(x, y), `a perch in the window: ${x},${y}`);
    assert.ok(y > UPPER.y0 + 0.1 && y < UPPER.y1, `a perch outside the upper part: ${y}`);
    // (a raven is a tenth of the room wide: it stands whole inside what a side may lose)
    assert.ok(x - 0.05 >= SIDE_CROP && x + 0.05 <= 1 - SIDE_CROP, `a perch too near a side: ${x}`);
  }
  // (no two ravens on one another)
  for (let i = 0; i < PERCHES.length; i++)
    for (let j = i + 1; j < PERCHES.length; j++) assert.ok(Math.hypot(PERCHES[i][0] - PERCHES[j][0], (PERCHES[i][1] - PERCHES[j][1]) * ROOM_TALL) > 0.1);
  assert.equal(SILL[1], WINDOW.y1, 'the sill is the window’s foot');
  assert.ok(DESK_LETTER[1] > UPPER.y1, 'the desk is below the upper part');
  assert.ok(inWindow(...WINDOW_MID));
  assert.ok(SKY_BOX.x0 < WINDOW.x0 && SKY_BOX.x1 > WINDOW.x1 && SKY_BOX.y0 < WINDOW.y0 && SKY_BOX.y1 > WINDOW.y1, 'the sky lies behind the whole window');
});

test('each raven of a draw has its own place at home; a single draw’s sits under the window; the outrider has the sill', () => {
  const homes = Array.from({ length: 10 }, (_, i) => homeOf(i));
  assert.equal(new Set(homes).size, 10);
  assert.ok(homes.every((h) => h >= 0 && h < 10));
  assert.equal(homeOf(-1), 10);
  assert.deepEqual(homeSpot(10), SILL);
  assert.equal(homeSpot(homeOf(0))[1], 0.56, 'on the beam under the window');
  // (those right of the window look in towards it)
  assert.equal(facesLeft(3), true);
  assert.equal(facesLeft(0), false);
});

test('every land has its place on the horizon, in the window, west to east as on the map', () => {
  const lands = Object.keys(REGION_ON_MAP) as Area[];
  for (const land of lands) {
    const [x, y] = horizonOf(land);
    assert.ok(x > WINDOW.x0 + 0.03 && x < WINDOW.x1 - 0.03, `${land}: ${x}`);
    assert.ok(y >= HORIZON.y0 && y <= HORIZON.y1, `${land}: ${y}`);
  }
  assert.ok(horizonOf('volcano')[0] < horizonOf('temple')[0], 'the volcano lies west of the temple');
  assert.ok(horizonOf('forest')[1] < horizonOf('forge')[1], 'the far pines higher than the forge at the map’s foot');
  assert.ok(inWindow(...horizonOf(null)));
});

test('a raven through a draw: on its perch, over the desk, out through the window to its land, away, and home to its perch with its reply', () => {
  const plan = flightPlan([plea('knight', 2)], null);
  const r = plan.ravens[0];
  const far = horizonOf(landOf(r, plan));
  const home = homeSpot(homeOf(r.idx));
  const at = (t: number) => towerRavenAt(r, t, far);
  // (at home until it is sent: through the seal's press)
  for (const t of [0, SEAL_MS - 1, r.outAt - 1]) {
    const b = at(t);
    assert.equal(b.pose, 'perch');
    assert.deepEqual([b.x, b.y, b.s, b.where], [home[0], home[1], 1, 'room']);
  }
  assert.equal(at(r.outAt + 30).pose, 'lift');
  // (down to the letter: low over the desk, in the room, and from there carrying it)
  const lows: TowerBird[] = [];
  for (let t = r.outAt; t < r.outAt + OUT_MS; t += 10) lows.push(at(t));
  const lowest = lows.reduce((a, b) => (b.y > a.y ? b : a));
  assert.ok(Math.abs(lowest.x - DESK_LETTER[0]) < 0.03 && lowest.y > DESK_LETTER[1] - 0.06 && lowest.y < DESK_LETTER[1], `${lowest.x},${lowest.y}`);
  assert.equal(lows.find((b) => b.pose === 'carry')!.where, 'room');
  // (out in the sky it is behind the wall, and only ever seen through the window; it shrinks all the way to its land)
  const sky = lows.filter((b) => b.where === 'sky');
  assert.ok(sky.length > 5);
  for (const b of sky) assert.ok(inWindow(b.x, b.y), `in the sky outside the window: ${b.x},${b.y}`);
  assert.ok(sky.every((b, i) => i === 0 || b.s <= sky[i - 1].s));
  const there = at(r.outAt + OUT_MS - 1);
  assert.ok(Math.hypot(there.x - far[0], there.y - far[1]) < 0.01 && there.s < 0.12 && there.alpha < 0.1);
  // (away over its land: not drawn)
  assert.equal(at(r.outAt + OUT_MS + 10).pose, 'away');
  assert.equal(at(r.homeAt - BACK_MS - 1).pose, 'away');
  // (home: out of the sky through the window, growing, with its letter, and down on its own perch)
  const back: TowerBird[] = [];
  for (let t = r.homeAt - BACK_MS; t < r.homeAt; t += 10) back.push(at(t));
  assert.equal(back[0].where, 'sky');
  assert.ok(back.every((b) => b.pose === 'carry' || b.pose === 'land'));
  assert.ok(back.every((b, i) => i === 0 || b.s >= back[i - 1].s - 1e-9));
  for (const b of back.filter((x) => x.where === 'sky')) assert.ok(inWindow(b.x, b.y));
  const last = back[back.length - 1];
  assert.ok(Math.hypot(last.x - home[0], (last.y - home[1]) * ROOM_TALL) < 0.02 && last.s > 0.97);
  const sat = at(r.homeAt);
  assert.equal(sat.pose, 'home');
  assert.deepEqual([sat.x, sat.y, sat.s], [home[0], home[1], 1]);
  // (upright whichever way it flies)
  for (const b of [...lows, ...back]) assert.ok(Math.abs(b.rot) <= 40);
  assert.ok(OUT_PARTS.desk < OUT_PARTS.window && OUT_PARTS.window < 1);
});

test('a ten-raven draw fills the room: ten perches emptied and filled again, each raven to its own; the outrider leaves the sill for good', () => {
  const got = ten(7);
  const plan = flightPlan(got, 'swamp');
  const fars = plan.ravens.map((r) => horizonOf(landOf(r, plan)));
  const at = (t: number) => plan.ravens.map((r, i) => towerRavenAt(r, t, fars[i]));
  assert.ok(at(SEAL_MS - 1).every((b) => b.pose === 'perch'), 'all at home while the seal is pressed');
  const lastOut = Math.max(...plan.ravens.map((r) => r.outAt)) + OUT_MS + 1;
  assert.ok(at(lastOut).every((b) => b.pose === 'away'), 'every perch empty with the ravens away');
  const end = at(plan.doneAt);
  const outrider = plan.ravens.findIndex((r) => r.idx < 0);
  end.forEach((b, i) => assert.equal(b.pose, i === outrider ? 'away' : 'home'));
  const places = end.filter((_, i) => i !== outrider).map((b) => `${b.x},${b.y}`);
  assert.equal(new Set(places).size, 10, 'each home on its own perch');
  // (the outrider: seen leaving the sill, thinning in the sky, gone short of its land; never the letter's bearer home)
  const o = plan.ravens[outrider];
  const seen = towerRavenAt(o, o.outAt + 40, fars[outrider]);
  assert.deepEqual([seen.x, seen.y].map((v) => Math.round(v * 10) / 10), [0.5, 0.5]);
  let fadedInSky = false;
  for (let t = o.outAt; t < o.outAt + OUT_MS; t += 10) {
    const b = towerRavenAt(o, t, fars[outrider]);
    if (b.pose !== 'away' && b.alpha < 1) {
      assert.equal(b.where, 'sky', 'it thins only once it is out of the window');
      fadedInSky = true;
    }
  }
  assert.ok(fadedInSky);
  assert.equal(towerRavenAt(o, o.outAt + OUT_MS * 0.97, fars[outrider]).pose, 'away');
  assert.ok(TOWER_LOST_AT < 1 && TOWER_LOST_AT > OUT_PARTS.window);
  assert.equal(landOf(o, plan), 'swamp');
  assert.ok(landsOf(plan).includes('swamp'));
  // (the desk's letter stays until the last raven sent has swooped over it)
  assert.ok(letterGoneAt(plan) > o.outAt && letterGoneAt(plan) < o.outAt + OUT_MS);
});

test('reduced motion: no raven leaves its perch; its reply is simply there', () => {
  const plan = flightPlan([plea('samurai', 4), answer('knight')], 'snow', true);
  for (const r of plan.ravens) {
    const far = horizonOf(landOf(r, plan));
    const home = homeSpot(homeOf(r.idx));
    for (const t of [0, CALM_AT - 1, CALM_AT, plan.doneAt]) {
      const b = towerRavenAt(r, t, far, true);
      assert.deepEqual([b.x, b.y, b.where], [home[0], home[1], 'room']);
      assert.equal(b.pose, r.idx >= 0 && t >= CALM_AT ? 'home' : 'perch');
    }
  }
  const css = readFileSync('src/rookeryTower.css', 'utf8');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n\s*\.rtStars i, \.rtMoonlight, \.rtFlameTip, \.rtFlameGlow, \.rtGlint\.on \.rtSpark, \.rtSheet, \.rtBird > \.rtSit \{ animation: none !important; \}/);
});

test('the room laid at each phone: whole, every perch and the desk’s letter in the box; then its upper part, the window and every perch', () => {
  // (the stage's box at each phone: its width, its height with the stage to itself, its height over the reports; and the Rookery's tab)
  for (const [w, tall, small] of [[377, 708, 341], [344, 636, 305], [396, 771, 372], [393, 596, 0], [360, 536, 0], [412, 655, 0]]) {
    const whole = roomFit(w, tall);
    assert.ok(Math.abs(whole.lh / whole.lw - ROOM_TALL) < 1e-9);
    assert.ok(whole.lw >= w - 0.01, 'no gap at the sides');
    assert.ok((whole.lw - w) / 2 / whole.lw <= SIDE_CROP + 1e-9, `${w}x${tall}: too much lost off a side`);
    assert.ok(whole.h <= tall + 0.01 && whole.h >= Math.min(tall, whole.lh) - 0.01);
    for (const p of [...PERCHES, SILL, DESK_LETTER]) {
      const [x, y] = onScreen(whole, p);
      assert.ok(x >= 14 && x <= w - 14 && y >= 0 && y <= whole.h - 20, `${w}x${tall}: ${p} at ${x},${y}`);
    }
    if (!small) continue;
    const up = upperFit(whole, w, small);
    assert.ok(up.k > 0 && up.k <= 1.0001, 'never larger than the whole room');
    for (const p of [...PERCHES, SILL, [WINDOW.x0, WINDOW.y0] as const, [WINDOW.x1, WINDOW.y1] as const]) {
      const [x, y] = onScreen(up, p);
      assert.ok(x >= 10 && x <= w - 10 && y >= 0 && y <= small, `${w}x${small}: ${p} at ${x},${y}`);
    }
    // (the same layer, only moved and scaled: the stylesheet eases it)
    assert.deepEqual([up.lw, up.lh], [whole.lw, whole.lh]);
  }
  assert.match(readFileSync('src/summonFlip.css', 'utf8'), /\.rkRoomBox \.rkLayer \{ transition: transform \.85s/);
  assert.match(readFileSync('src/rookeryView.ts', 'utf8'), /private report\(landed: number\[\], fresh: number\[\]\): void \{\n\s*this\.shrink\(\);/);
});

test('at rest no two ravens keep time, and the same raven always keeps its own', () => {
  const rounds = Array.from({ length: AT_HOME }, (_, i) => restOf(i));
  assert.equal(new Set(rounds.map((r) => r.round.toFixed(2))).size, AT_HOME);
  for (const r of rounds) assert.ok(r.round >= 5 && r.round <= 10 && r.from >= 0 && r.from < r.round);
  assert.deepEqual(restOf(4), restOf(4));
});

test('the staging cannot reach the draw: the rules take a plan and give places back', () => {
  const src = readFileSync('src/rookeryTowerRules.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(src, /Math\.random|Date\.now|useStones|saveMeta|document\.|window\./);
  // (every hero's raven has a land to fly to, or the horizon's middle)
  for (const kind of ALL_HEROES) assert.ok(inWindow(...horizonOf(HERO_LETTERS[kind]?.land)), kind);
});

test('the room’s three layers are in the tree at the names the page loads, to the plan: the wall’s window is cut out, the sky is whole', async () => {
  for (const name of ['sky', 'wall', 'fore']) assert.ok(existsSync(`src/art/rookery-tower/${name}.webp`), name);
  const view = readFileSync('src/rookeryTowerView.ts', 'utf8');
  for (const name of ['sky', 'wall', 'fore']) assert.ok(view.includes(`ui/rookery-tower/${name}.webp`), name);
  const wall = await sharp('src/art/rookery-tower/wall.webp').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.ok(Math.abs(wall.info.height / wall.info.width - ROOM_TALL) < 0.01, 'the room’s shape');
  const alphaAt = (img: typeof wall, x: number, y: number): number => img.data[(Math.round(y * (img.info.height - 1)) * img.info.width + Math.round(x * (img.info.width - 1))) * 4 + 3];
  assert.ok(alphaAt(wall, WINDOW_MID[0], WINDOW_MID[1]) < 16, 'the window is open');
  for (const land of Object.keys(REGION_ON_MAP) as Area[]) assert.ok(alphaAt(wall, ...horizonOf(land)) < 16, `${land}'s glint shows through the window`);
  for (const [x, y] of [[0.05, 0.3], [0.95, 0.3], [0.5, 0.6], [0.5, 0.05]]) assert.ok(alphaAt(wall, x, y) > 240, 'the wall is solid round it');
  const fore = await sharp('src/art/rookery-tower/fore.webp').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.ok(alphaAt(fore, DESK_LETTER[0], DESK_LETTER[1]) > 240, 'the desk lies under the letter');
  assert.ok(alphaAt(fore, WINDOW_MID[0], WINDOW_MID[1]) < 16, 'the foreground is clear of the window');
  for (const [x, y] of PERCHES) assert.ok(alphaAt(fore, x, y - 0.03) < 16, 'and of the ravens on their perches');
  const sky = await sharp('src/art/rookery-tower/sky.webp').stats();
  assert.ok(sky.isOpaque, 'the sky has no holes');
  // (and they are served and cached for offline play)
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /UI_FILES\.push\(`ui\/rookery-tower\/\$\{f\}`\);/);
  assert.match(build, /__RAVEN_ART__: JSON\.stringify\(RAVEN_ART\)/);
});
