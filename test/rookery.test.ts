// RAVENS stage 2 (docs/notes/ravens-2.md): the Rookery's flight as data (`rookeryRules.ts`): the seal, a raven a pull out to its hero's land
// and home in the order the draw is told, the heroes who answer last with their tokens, a lost outrider now and then (flavour only: the
// draw pays exactly as it did), and each hero's report with its reply. Where a raven is in the tower's room is `rookery-tower.test.ts`'s.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BACK_MS, CALM_AT, flightPlan, landedBy, lostOf, OUT_MS, reportsOf, SEAL_MS } from '../src/rookeryRules';
import { heroRegion, regionAt } from '../src/ravenShared';
import { HERO_LETTERS, letterOf } from '../src/ravenLetters';
import { drawOrder } from '../src/render/summonRules';
import { ALL_HEROES } from '../src/sim/units';
import type { Pull } from '../src/sim/meta';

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
});

test('reduced motion: no flight, the replies in at once', () => {
  const plan = flightPlan(ten(3), 'snow', true);
  assert.ok(plan.ravens.every((r) => r.homeAt === CALM_AT));
  assert.equal(plan.doneAt > CALM_AT, true);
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
