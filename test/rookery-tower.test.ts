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
  AT_HOME, BEAT_FRAME_MS, CAGE_TALL, FLOCK_BOX, frameOf, LIFT_FRAME_MS, NOTES, notesAt, SKY_FLOCK_BOX, cageAt, DESK_LETTER, DESK_TOP, facesLeft, FLAMES, SCONCES, SEAL_FRAMES, sealFrame, homeOf, homeSpot, HORIZON, horizonOf, landOf, landsOf, letterGoneAt, onScreen, OUT_PARTS, PERCHES, restOf, roomFit, ROOM_TALL, SIDE_CROP, SILL, SKY_BOX, SUMMONER_BOX,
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
  assert.ok(SILL[1] > WINDOW.y1 && SILL[1] < WINDOW.y1 + 0.01, 'the sill is the window’s foot');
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
  assert.equal(homeSpot(homeOf(0))[1], PERCHES[6][1], 'on the beam under the window');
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
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n\s*\.rtHeavens, \.rtStar, \.rtEmber, \.rtMoonlight, \.rtCage, \.rtFlameTip, \.rtFlameGlow, \.rtGlint\.on \.rtSpark \{ animation: none !important; \}/);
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

test('each raven’s frame: lifting off once through and landing the same backwards, the wings beating, and at rest mostly sitting', () => {
  const run = (pose: 'lift' | 'land') => Array.from({ length: 6 }, (_, i) => frameOf(pose, 3, i * LIFT_FRAME_MS + 1, 9999));
  assert.deepEqual(run('lift'), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(run('land'), [5, 4, 3, 2, 1, 0]);
  assert.equal(frameOf('lift', 3, 5000, 9999), 5, 'held on its last, never past it');
  assert.equal(new Set(Array.from({ length: 8 }, (_, i) => frameOf('carry', 0, 0, i * BEAT_FRAME_MS + 1))).size, 8);
  for (let home = 0; home < AT_HOME; home++) {
    const seen = Array.from({ length: 600 }, (_, i) => frameOf('perch', home, 0, i * 100));
    assert.deepEqual([...new Set(seen)].sort(), [0, 1, 2, 3], 'it looks about, ruffles and caws');
    assert.ok(seen.filter((f) => f === 0).length > seen.length * 0.45, 'and mostly sits');
    assert.ok(seen.filter((f) => f === 3).length < seen.length * 0.12, 'a caw now and then');
    assert.equal(frameOf('perch', home, 0, 7777, true), 0, 'still with motion reduced');
  }
});

test('the canvases hold every place a raven flies: the room’s from the perches to the desk, the sky’s the whole window', () => {
  const plan = flightPlan(ten(7), 'swamp');
  for (const r of plan.ravens) {
    const far = horizonOf(landOf(r, plan));
    for (let t = 0; t < plan.doneAt; t += 20) {
      const b = towerRavenAt(r, t, far);
      if (b.pose === 'away') continue;
      const box = b.where === 'sky' ? SKY_FLOCK_BOX : FLOCK_BOX;
      // (a raven is an eighth of the room's width: half of it to each side, and all of it over its feet)
      const half = 0.075 * b.s;
      assert.ok(b.x - half >= box.x0 && b.x + half <= box.x1 && b.y - (0.15 * b.s) / ROOM_TALL >= box.y0 && b.y + 0.02 * b.s <= box.y1, `${b.where} ${b.pose}: ${b.x},${b.y}`);
    }
  }
});

test('the waiting letters lie whole: where they were painted, or moved up clear of the page’s buttons, or put away', () => {
  for (const [w, h, foot] of [[393, 640, 560], [360, 580, 505], [412, 700, 622]]) {
    const fit = roomFit(w, h);
    const at = notesAt(fit, foot)!;
    assert.ok(at, `${w}: room for them`);
    const [x0, y0] = onScreen(fit, [at.x, at.y]);
    const [x1] = onScreen(fit, [at.x + at.w, 0]);
    const y1 = y0 + (x1 - x0) * NOTES.tall;
    assert.ok(x0 >= 0 && x1 <= w && y1 <= foot, `${w}: ${x0}-${x1}, down to ${y1} of ${foot}`);
  }
  const fit = roomFit(377, 708);
  assert.equal(notesAt(fit, Infinity)!.x, NOTES.x, 'with no buttons, where they were painted');
  assert.equal(notesAt(fit, fit.lh * 0.8), null, 'none where the plaque and the buttons leave no room');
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

test('the seal: the wax, the ring down as it is pressed, lifted, the crest left before the first raven goes', () => {
  const seen = Array.from({ length: 200 }, (_, i) => sealFrame(i * 10));
  assert.ok(seen.every((f, i) => f < SEAL_FRAMES && (i === 0 || (f >= seen[i - 1] && f <= seen[i - 1] + 1))), 'one after another');
  assert.equal(sealFrame(0), 0);
  assert.equal(sealFrame(SEAL_MS * 0.45), 2, 'the ring is in the wax at the press');
  assert.ok(sealFrame(SEAL_MS) >= 4, 'the crest bare as the first raven leaves');
  assert.equal(sealFrame(1e6), SEAL_FRAMES - 1);
});

test('the empty cage hangs whole inside the box, clear of the page’s plates and buttons, over the topmost raven', () => {
  // (the tab at each phone: its box, and how much of its top the ledger covers; then a draw's stage, with nothing over it)
  for (const [w, h, under] of [[393, 596, 58], [360, 536, 58], [412, 655, 58], [377, 708, 0], [344, 636, 0], [396, 771, 0]]) {
    const fit = roomFit(w, h);
    const c = cageAt(fit, w, under);
    const [x0, y0] = onScreen(fit, [c.x, c.y]);
    const [x1] = onScreen(fit, [c.x + c.w, 0]);
    const foot = c.y + (c.w * CAGE_TALL) / ROOM_TALL;
    assert.ok(x1 <= w && x1 > w - 14, `${w}: its right side at ${x1}`);
    assert.ok(x0 > w * 0.6, `${w}: clear of the corner’s buttons and the window’s point`);
    assert.ok(x1 - x0 >= 40, `${w}: large enough to read as a cage`);
    // (its chain's top links alone may pass behind the ledger: an eighth of its height)
    assert.ok(y0 + (foot - c.y) * fit.lh * 0.125 >= under - 1, `${w}: its dome at ${y0}, the ledger down to ${under}`);
    assert.ok(foot <= PERCHES[3][1] - 0.064, `${w}: its foot over the raven under it`);
  }
});

test('the paintings are in the tree and to the plan: the ravens’ feet on painted wood, the flames on bare wicks, the window open', async () => {
  const load = async (name: string) => sharp(`src/art/rookery-tower/${name}.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [wall, fore, cage] = await Promise.all(['wall', 'fore', 'cage'].map(load));
  type Pic = typeof wall;
  const px = (img: Pic, x: number, y: number): number[] => {
    const i = (Math.round(y * (img.info.height - 1)) * img.info.width + Math.round(x * (img.info.width - 1))) * 4;
    return [...img.data.subarray(i, i + 4)];
  };
  assert.ok(Math.abs(wall.info.height / wall.info.width - ROOM_TALL) < 0.01, 'the room’s shape');
  assert.ok(px(wall, ...WINDOW_MID)[3] < 16, 'the window is open');
  for (const land of Object.keys(REGION_ON_MAP) as Area[]) assert.ok(px(wall, ...horizonOf(land))[3] < 16, `${land}'s glint shows through the window`);
  for (const [x, y] of [[0.05, 0.3], [0.95, 0.3], [0.5, 0.6], [0.5, 0.05]]) assert.ok(px(wall, x, y)[3] > 240, 'the wall is solid round it');
  // (warm: how much more red than blue. The wood under a raven's feet is warm all along where it stands, the stone just over it is not)
  const warm = (x: number, y: number): number => {
    let sum = 0;
    for (let i = -8; i <= 8; i++) {
      const p = px(wall, x + i / 400, y);
      sum += p[0] - p[2];
    }
    return sum / 17;
  };
  for (const [x, y] of PERCHES) assert.ok(warm(x, y + 0.003) > 25 && warm(x, y + 0.003) - warm(x, y - 0.012) > 15, `a perch at ${x},${y}: wood ${warm(x, y + 0.003).toFixed(0)}, over it ${warm(x, y - 0.012).toFixed(0)}`);
  // (the desk from `DESK_TOP` down, under the letter; a dark wick just under each flame's foot, and no flame painted on it)
  const onDesk = (y: number): number => (y - DESK_TOP) / (1 - DESK_TOP);
  assert.ok(px(fore, DESK_LETTER[0], onDesk(DESK_LETTER[1]))[3] > 240, 'the desk lies under the letter');
  for (const [x, y] of FLAMES) {
    let dark = 255;
    for (let dx = -0.008; dx <= 0.008; dx += 0.001) for (let dy = 0; dy <= 0.008; dy += 0.001) dark = Math.min(dark, Math.max(...px(fore, x + dx, onDesk(y + dy)).slice(0, 3)));
    assert.ok(dark < 60, `a wick at ${x},${y}: ${dark}`);
  }
  // (the wall's candles are painted alight: the page lays only their light)
  for (const [x, y] of SCONCES) {
    let bright = 0;
    for (let dx = -0.012; dx <= 0.012; dx += 0.001) for (let dy = -0.012; dy <= 0.012; dy += 0.001) bright = Math.max(bright, Math.min(...px(wall, x + dx, y + dy).slice(0, 3)));
    assert.ok(bright > 170, `a painted flame at ${x},${y}: ${bright}`);
  }
  assert.ok(Math.abs(cage.info.height / cage.info.width - CAGE_TALL) < 0.01);
  assert.ok((await sharp('src/art/rookery-tower/sky.webp').stats()).isOpaque, 'the sky has no holes');
  const view = readFileSync('src/rookeryTowerView.ts', 'utf8');
  for (const name of ['sky', 'heavens', 'wall', 'fore', 'cage', 'notes']) assert.ok(existsSync(`src/art/rookery-tower/${name}.webp`) && view.includes(`ui/rookery-tower/${name}.webp`), name);
  assert.match(view, /SCONCES\.map\(\(p\) => lamp\(p, false\)\)/);
  // (and they are served and cached for offline play)
  const build = readFileSync('build.mjs', 'utf8');
  assert.match(build, /UI_FILES\.push\(`ui\/rookery-tower\/\$\{f\}`\);/);
  assert.match(build, /UI_FILES\.push\(`ravens\/\$\{f\}\.webp`\);/);
});

test('ROOKERY-SUMMONER: the Summoner stands at the window, clear of the moon and the sill’s raven, the robe’s foot behind the desk', async () => {
  const { x, y, w, h } = SUMMONER_BOX;
  const { data, info } = await sharp('src/art/rookery-tower/summoner.webp').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.ok(Math.abs((h * ROOM_TALL) / w - info.height / info.width) < 0.01, 'its own shape');
  const solid = (px: number, py: number): boolean => data[(Math.floor(py * (info.height - 1)) * info.width + Math.floor(px * (info.width - 1))) * 4 + 3] > 128;
  // (cut straight across at its foot, so the foot must be under the desk)
  assert.ok(solid(0.5, 1) && y + h > DESK_TOP + 0.01, 'the foot is hidden by the desk');
  // (the hood stands in the window, right of its middle)
  let hood = 0;
  while (!solid(0.6, hood)) hood += 0.005;
  assert.ok(x + 0.6 * w > WINDOW_MID[0] && y + hood * h < SILL[1] - 0.1, 'the hood is against the sky');
  // (nothing of it over the moon, or behind the head of the raven on the sill)
  for (const [mx, my] of [[0.41, 0.25], [SILL[0] - 0.03, SILL[1] - 0.05]]) {
    const at = [(mx - x) / w, (my - y) / h];
    assert.ok(at.some((v) => v < 0 || v > 1) || !solid(at[0], at[1]), `clear at ${mx},${my}`);
  }
  assert.match(readFileSync('src/rookeryTower.css', 'utf8'), /\.summonerActor, \.summonerActor > i \{ animation: none !important; \}/, 'still with reduced motion');
  assert.match(readFileSync('src/summoner.ts', 'utf8'), /ui\/rookery-tower\/summoner\.webp/);
});
