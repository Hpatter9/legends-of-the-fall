// RAVENS stage 2 (docs/notes/ravens-2.md): the Rookery's flight as data (`rookeryRules.ts`): the seal, a raven a pull out to its hero's land
// and home in the order the draw is told, the heroes who answer last with their tokens, a lost outrider now and then (flavour only: the
// draw pays exactly as it did), the map laid to hold every land, and each hero's report with its reply.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BACK_MS, bigScale, CALM_AT, flightPlan, landedBy, LOST_AT, lostOf, mapFit, OUT_MS, ravenAt, reportsOf, SEAL_MS } from '../src/rookeryRules';
import { heroRegion, regionAt, REGION_ON_MAP } from '../src/ravenShared';
import { HERO_LETTERS, letterOf } from '../src/ravenLetters';
import { drawOrder } from '../src/render/summonRules';
import { ALL_HEROES } from '../src/sim/units';
import { KEEP_AT, MAP } from '../src/warTableRules';
import type { Pull } from '../src/sim/meta';
import type { Area } from '../src/sim/board';

const plea = (kind: string, have: number, need = 14): Pull => ({ kind, isNew: false, shards: 0, unlock: 1, have, need });
const oath = (kind: string): Pull => ({ kind, isNew: false, shards: 1 });
const answer = (kind: string, lucky = false): Pull => ({ kind, isNew: true, shards: 0, ...(lucky ? { lucky } : {}) });
const ten = (salt = 0): Pull[] => ALL_HEROES.slice(salt % 50, (salt % 50) + 10).map((k, i) => (i % 3 ? oath(k) : plea(k, 3)));

test('a lost raven: only in a draw of ten, about one in three, steady, over a land a pulled hero calls home', () => {
  assert.equal(lostOf(ten().slice(0, 1), 0), null);
  assert.equal(lostOf(ten().slice(0, 9), 0), null);
  let lost = 0;
  for (let salt = 0; salt < 600; salt++) {
    const got = ten(salt);
    const land = lostOf(got, salt);
    assert.equal(land, lostOf(got, salt), 'the same draw tells the same');
    if (!land) continue;
    lost++;
    assert.ok(got.some((p) => HERO_LETTERS[p.kind].land === land), land);
  }
  assert.ok(lost > 600 * 0.25 && lost < 600 * 0.42, `${lost} of 600`);
  // (and nothing in it can reach the draw: the rules take the pulls and give words and times back)
  const src = readFileSync('src/rookeryRules.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(src, /Math\.random|Date\.now|useStones|saveMeta/);
});

test('the flight: the seal first, a raven a pull out to its land, home in the order the draw is told, a reply each, the answers last', () => {
  const got = [plea('samurai', 4), answer('knight'), oath('archer'), plea('wizard', 9), answer('cleric', true)];
  const before = JSON.stringify(got);
  const plan = flightPlan(got, null);
  assert.equal(JSON.stringify(got), before, 'the draw itself untouched');
  assert.equal(plan.ravens.length, got.length);
  assert.deepEqual(plan.order, [...drawOrder(got).cards, ...drawOrder(got).heroes]);
  for (const r of plan.ravens) {
    assert.ok(r.outAt >= SEAL_MS, 'none leaves before the seal is pressed');
    assert.deepEqual(r.to, heroRegion(r.kind));
    assert.ok(r.homeAt >= r.outAt + OUT_MS + BACK_MS);
    assert.equal(r.token, got[r.idx].isNew);
  }
  // (home one after another in the told order; the last rests before the arrivals)
  const homes = plan.order.map((i) => plan.ravens[i].homeAt);
  assert.ok(homes.every((h, i) => i === 0 || h > homes[i - 1]));
  assert.ok(plan.doneAt > homes[homes.length - 1]);
  assert.deepEqual(landedBy(plan, homes[1]), plan.order.slice(0, 2));
  assert.deepEqual(landedBy(plan, plan.doneAt), plan.order);
});

test('a lost raven is one more than the draw: every pull still comes home, and the lost one never does', () => {
  const got = ten(7);
  const plan = flightPlan(got, 'swamp');
  assert.equal(plan.ravens.length, got.length + 1);
  const outrider = plan.ravens.find((r) => r.idx < 0)!;
  assert.equal(outrider.homeAt, Infinity);
  assert.deepEqual(outrider.to, regionAt('swamp'));
  assert.equal(plan.lost?.line, 'One raven was lost over the Mire');
  assert.deepEqual(landedBy(plan, plan.doneAt).sort((a, b) => a - b), got.map((_, i) => i));
  assert.ok(plan.lost!.at > SEAL_MS && plan.lost!.at < plan.doneAt);
  // (seen leaving, gone before it gets there)
  assert.ok(ravenAt(outrider, outrider.outAt + 50));
  assert.equal(ravenAt(outrider, outrider.outAt + OUT_MS * 0.95), null);
  assert.ok(LOST_AT < 1);
});

test('a raven in the air: from the keep to its land and back, upright whichever way it flies, out of the air between', () => {
  const plan = flightPlan([plea('knight', 2)], null);
  const r = plan.ravens[0];
  assert.equal(ravenAt(r, r.outAt - 1), null);
  const start = ravenAt(r, r.outAt)!;
  assert.ok(Math.hypot(start.x - KEEP_AT[0], start.y - KEEP_AT[1]) < 1);
  const there = ravenAt(r, r.outAt + OUT_MS - 1)!;
  assert.ok(Math.hypot(there.x - r.to[0], there.y - r.to[1]) < 2);
  assert.equal(ravenAt(r, r.outAt + OUT_MS + 10), null, 'resting at its land');
  const home = ravenAt(r, r.homeAt - 1)!;
  assert.ok(Math.hypot(home.x - KEEP_AT[0], home.y - KEEP_AT[1]) < 2);
  assert.equal(ravenAt(r, r.homeAt), null);
  for (let t = r.outAt; t < r.homeAt; t += 37) {
    const at = ravenAt(r, t);
    if (at) assert.ok(Math.abs(at.rot) <= 40, `${at.rot}`);
  }
});

test('reduced motion: no flight, the replies in at once', () => {
  const plan = flightPlan(ten(3), 'snow', true);
  assert.ok(plan.ravens.every((r) => r.homeAt === CALM_AT));
  assert.ok(plan.ravens.every((r) => ravenAt(r, 10) === null || r.outAt === 0));
  assert.equal(plan.doneAt > CALM_AT, true);
});

test('the map is laid to hold every land, the keep in the middle, at each phone', () => {
  for (const [w, h] of [[377, 396], [344, 356], [396, 427], [560, 420]]) {
    const fit = mapFit(w, h);
    const [kx, ky] = fit.at(KEEP_AT);
    assert.ok(Math.abs(kx - w / 2) < 0.01 && Math.abs(ky - h / 2) < 0.01);
    for (const land of Object.keys(REGION_ON_MAP) as Area[]) {
      const [x, y] = fit.at(regionAt(land));
      assert.ok(x >= 20 && x <= w - 20 && y >= 20 && y <= h - 20, `${land} at ${w}x${h}: ${x},${y}`);
    }
  }
});

test('the reports: a row a hero, its ravens counted, its pleas and its reply at its stage, an answer\'s "coming", an oath no letter', () => {
  const got = [plea('samurai', 3), oath('archer'), plea('samurai', 4), answer('knight'), plea('wizard', 9), oath('archer')];
  const r = reportsOf(got, [0, 1, 2, 4, 5, 3]);
  assert.deepEqual(r.map((x) => x.kind), ['samurai', 'archer', 'wizard', 'knight']);
  const [sam, arc, wiz, kni] = r;
  assert.equal(sam.ravens, 2);
  assert.equal(sam.pleas, 2);
  assert.equal(sam.have, 4);
  assert.equal(sam.stage, 'read');
  assert.equal(sam.line, letterOf('samurai', 'read'));
  assert.equal(wiz.stage, 'considering');
  assert.equal(arc.oaths, 2);
  assert.equal(arc.line, undefined);
  assert.equal(kni.answers, true);
  assert.equal(kni.line, letterOf('knight', 'coming'));
  // (a report only of what has landed)
  assert.deepEqual(reportsOf(got, [0]).map((x) => [x.kind, x.ravens]), [['samurai', 1]]);
});

test('RAVENS 2c: through the seal and the flight the whole parchment fills the stage, then eases to its place over the reports', () => {
  // (the stage's map box at each phone: its width, its height over the reports, and its height with the stage to itself)
  for (const [w, small, tall] of [[377, 396, 762], [344, 356, 692], [396, 427, 819]]) {
    const fit = mapFit(w, small);
    const k = bigScale(w, tall, fit.s);
    assert.ok(k > 1.2, `${w}: larger by ${k}`);
    const s = fit.s * k;
    // (every edge of the parchment in view, and as large as that allows: it meets the stage's sides or its top and foot)
    assert.ok(MAP.w * s <= w + 0.01 && MAP.h * s <= tall + 0.01);
    assert.ok(Math.abs(MAP.w * s - w) < 0.5 || Math.abs(MAP.h * s - tall) < 0.5);
  }
  assert.equal(bigScale(377, 762, mapFit(377, 396).s, true), 1, 'reduced motion: at its place from the start');
  assert.equal(bigScale(377, 300, mapFit(377, 396).s), 1, 'never smaller than its place');
  // (the view eases it once, as the first reply lands, by the stylesheet's transitions)
  const view = readFileSync('src/rookeryView.ts', 'utf8');
  assert.match(view, /private report\(landed: number\[\], fresh: number\[\]\): void \{\n\s*this\.shrink\(\);/);
  assert.match(readFileSync('src/summonFlip.css', 'utf8'), /\.rkLayer \{[^}]*transition: transform \.85s/);
});
