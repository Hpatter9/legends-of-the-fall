// STAMINA (docs/notes/stamina.md): what a run costs, how it comes back, and what refills it.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { beginStamina, buyRefill, canStart, chargeWave, forgiveFirstLoss, giveStamina, readStamina, refillPrice, refillsLeft, roadCost, runCost, settleStamina, slotOf, STAMINA, STAMINA_MODES, staminaOf, staminaWait } from '../src/sim/stamina';
import { loadMeta, newMeta, saveMeta, type Meta } from '../src/sim/meta';
import { ARMIES } from '../src/sim/armies';
import { KING_AT } from '../src/sim/king';
import { armyRun, wavesOf } from '../src/sim/run';
import { DAILY_WAVES } from '../src/sim/daily';
import { startDaily } from '../src/sim/modes';
import { startRoad, roadStageOf } from '../src/sim/road';
import { guidedFree } from '../src/firstHourRules';
import { refillLine, STAMINA_PACK, waitLines, waitWords } from '../src/staminaRules';
import { PRODUCT_IDS } from '../src/iapRules';

const T = Date.UTC(2027, 0, 5, 12);
const MIN = 60_000;
const DAY = 20270105;
const { CAP, EVERY_MS: EV } = STAMINA;
const save = (n = STAMINA.CAP): Meta => {
  const m = newMeta(5);
  settleStamina(m, T).n = n;
  return m;
};
afterEach(() => void (STAMINA.on = true));

test('the numbers, the owner’s: 120 the cap, 1 back every 3 minutes, 1 a wave, a refill a full bar', () => {
  assert.deepEqual([STAMINA.CAP, STAMINA.EVERY_MS, STAMINA.WAVE, STAMINA.REFILL], [120, 3 * MIN, 1, 120]);
});

test('what each mode costs: an army its waves, the road the ten to its next waystone, the Daily (a practice too), a quest battle, the Muster and the Fall nothing', () => {
  for (const a of ARMIES) assert.equal(runCost({ kind: 'army', army: a.id }, a.waves.length), a.waves.length);
  assert.equal(roadCost(), 10);
  assert.equal(runCost({ kind: 'daily', date: DAY, practice: false }, DAILY_WAVES), 0);
  assert.equal(runCost({ kind: 'daily', date: DAY, practice: true }, DAILY_WAVES), 0);
  assert.equal(runCost({ kind: 'quest', quest: 'x', cast: [] }, 5), 0);
  assert.equal(runCost({ kind: 'muster', army: 'orcs', chief: 1, base: 'orcGrunt' }, 3), 0);
  assert.equal(runCost({ kind: 'army', army: 'orcs' }, 15, true), 0, 'the guided run');
  assert.deepEqual(Object.keys(STAMINA_MODES).sort(), ['army', 'daily', 'fall', 'muster', 'quest', 'road']);
  // (THE FALL: a new save's first fight costs nothing)
  assert.equal(runCost({ kind: 'fall' }, 3), 0);
});

test('the Daily is free however often it is played in a day', () => {
  const m = save();
  const first = startDaily(m, DAY);
  assert.equal(runCost(first.mode, wavesOf(first)), 0);
  const second = startDaily(m, DAY);
  assert.equal(runCost(second.mode, wavesOf(second)), 0);
});

test('a run begins only with enough for all of its waves', () => {
  assert.ok(canStart(save(15), 15, T));
  assert.ok(!canStart(save(14), 15, T));
  assert.ok(canStart(save(14), 15, T + EV), 'one came back');
  assert.ok(canStart(save(0), 0, T), 'a free run always');
});

test('a wave is paid as its fight begins, once, however often it is opened again; waves never fought are never paid', () => {
  const m = save();
  const run = armyRun(77, 'orcs', m.party);
  beginStamina(m, slotOf(run.mode), run.seed, 1, 15, T);
  assert.equal(staminaOf(m, T), CAP, 'beginning takes nothing');
  assert.equal(chargeWave(m, 'army', 77, 1, T), 1);
  assert.equal(chargeWave(m, 'army', 77, 1, T), 0, 'the same wave again');
  // (the page closed mid-fight and loaded again from the keep)
  const back = loadMeta(1, { getItem: () => JSON.stringify(m) });
  assert.equal(chargeWave(back, 'army', 77, 1, T), 0, 'after a reload');
  assert.equal(chargeWave(back, 'army', 77, 2, T), 1);
  assert.equal(staminaOf(back, T), CAP - 2);
});

test('a run begun is never stopped: short of a wave’s price it takes what there is', () => {
  const m = save(1);
  beginStamina(m, 'army', 9, 1, 15, T);
  assert.equal(chargeWave(m, 'army', 9, 1, T), 1);
  assert.equal(chargeWave(m, 'army', 9, 2, T), 0);
  assert.equal(staminaOf(m, T), 0);
  // (and that wave is settled: it is not paid for later)
  assert.equal(chargeWave(m, 'army', 9, 2, T + 20 * EV), 0);
});

test('a run under way from before stamina goes on free, and so does the Daily, which takes the armies’ slot', () => {
  const m = save();
  assert.equal(chargeWave(m, 'army', 123, 7, T), 0);
  beginStamina(m, 'army', 5, 1, 15, T);
  assert.equal(chargeWave(m, 'army', 123, 7, T), 0, 'another run’s record says nothing of it');
  beginStamina(m, 'army', 6, 1, 0, T);
  assert.equal(chargeWave(m, 'army', 6, 1, T), 0);
  assert.equal(staminaOf(m, T), CAP);
});

test('the road pays a wave at a time past its waystones, and a new start from a waystone pays its waves again', () => {
  const m = save();
  const run = startRoad(m.party, m.castle, 3, 0);
  beginStamina(m, slotOf(run.mode), run.seed, roadStageOf(run), roadCost(), T);
  for (let s = 1; s <= 13; s++) assert.equal(chargeWave(m, 'road', run.seed, s, T), 1);
  assert.equal(staminaOf(m, T), CAP - 13);
  beginStamina(m, 'road', run.seed, 11, roadCost(), T);
  assert.equal(chargeWave(m, 'road', run.seed, 11, T), 1);
  // (an army run meanwhile keeps its own record)
  beginStamina(m, 'army', 8, 1, 15, T);
  assert.equal(chargeWave(m, 'army', 8, 1, T), 1);
  assert.equal(chargeWave(m, 'road', run.seed, 11, T), 0);
});

test('the guided run is free, on a new save only', () => {
  const m = newMeta(3);
  m.firstSteps = undefined;
  assert.equal(guidedFree(m), false);
  m.firstSteps = { done: [] } as unknown as Meta['firstSteps'];
  m.runsBegun = 0;
  assert.equal(guidedFree(m), true);
  m.runsBegun = 40;
  assert.equal(guidedFree(m), false, 'the tutorial played again on an old save');
});

test('the first army run lost gives back what it took, once', () => {
  const m = save();
  beginStamina(m, 'army', 1, 1, 15, T);
  for (let w = 1; w <= 6; w++) chargeWave(m, 'army', 1, w, T);
  assert.equal(forgiveFirstLoss(m, 1, T), 6);
  assert.equal(staminaOf(m, T), CAP);
  beginStamina(m, 'army', 2, 1, 15, T);
  chargeWave(m, 'army', 2, 1, T);
  assert.equal(forgiveFirstLoss(m, 2, T), 0);
  assert.equal(staminaOf(m, T), CAP - 1);
});

test('it comes back by the clock, one at a time to the cap, the part of a wait kept', () => {
  const m = save(10);
  assert.equal(staminaOf(m, T + 0.8 * EV), 10);
  assert.equal(staminaOf(m, T + 2.8 * EV), 12);
  assert.deepEqual(staminaWait(m, T + 2.8 * EV), { next: 0.2 * EV, full: 0.2 * EV + (CAP - 13) * EV });
  assert.equal(staminaOf(m, T + 3 * EV), 13);
  assert.equal(staminaOf(m, T + 365 * 24 * 60 * MIN), CAP);
  assert.deepEqual(staminaWait(m, T + 365 * 24 * 60 * MIN), { next: 0, full: 0 });
});

test('a full bar saves nothing up: the first one spent waits its whole time', () => {
  const m = save();
  const later = T + 7 * 60 * MIN;
  beginStamina(m, 'army', 1, 1, 15, later);
  chargeWave(m, 'army', 1, 1, later);
  assert.equal(staminaOf(m, later + 0.8 * EV), CAP - 1);
  assert.equal(staminaOf(m, later + EV), CAP);
});

test('a clock set back takes nothing and never freezes the refill; one set far forward gives a full bar at most', () => {
  const m = save(20);
  const back = T - 400 * 24 * 60 * MIN;
  assert.equal(staminaOf(m, back), 20);
  assert.equal(staminaOf(m, back + EV), 21, 'counting on from the clock as it stands');
  assert.equal(staminaOf(m, T + 4000 * 24 * 60 * MIN), CAP);
  assert.equal(staminaOf(m, T), CAP, 'and put right, it keeps what it has');
  beginStamina(m, 'army', 1, 1, 15, T);
  chargeWave(m, 'army', 1, 1, T);
  assert.equal(staminaOf(m, T + EV), CAP);
});

test('a king’s level fills the bar once, and never lowers one over the cap', () => {
  const m = save(3);
  m.king = { ...(m.king ?? {}), xp: KING_AT[2] };
  assert.equal(staminaOf(m, T), CAP);
  settleStamina(m, T).n = 5;
  assert.equal(staminaOf(m, T), 5);
  giveStamina(m, CAP + 40, T);
  m.king.xp = KING_AT[3];
  assert.equal(staminaOf(m, T), CAP + 45);
});

test('over the cap by a gift: kept, and nothing comes back until it is under again', () => {
  const m = save(CAP - 10);
  giveStamina(m, 60, T);
  assert.equal(staminaOf(m, T + 600 * MIN), CAP + 50);
  assert.deepEqual(staminaWait(m, T + 600 * MIN), { next: 0, full: 0 });
  settleStamina(m, T + 600 * MIN).n = CAP - 1;
  assert.equal(staminaOf(m, T + 600 * MIN + 0.8 * EV), CAP - 1);
  assert.equal(staminaOf(m, T + 600 * MIN + EV), CAP);
});

test('the refills: a few a day at a rising price, for crowns (dearer with the heroes owned, as the chests are) and for ravens', () => {
  const m = save(0);
  m.crowns = 600 + 1200 + 2400;
  m.stones = 10;
  assert.equal(refillPrice(m, 'crowns', DAY), 600);
  assert.ok(buyRefill(m, 'crowns', DAY, T));
  assert.equal(staminaOf(m, T), CAP);
  assert.equal(refillPrice(m, 'crowns', DAY), 1200);
  assert.ok(buyRefill(m, 'crowns', DAY, T) && buyRefill(m, 'crowns', DAY, T));
  assert.equal(m.crowns, 0);
  assert.equal(staminaOf(m, T), 3 * STAMINA.REFILL);
  assert.equal(refillsLeft(m, 'crowns', DAY), 0);
  m.crowns = 1e6;
  assert.ok(!buyRefill(m, 'crowns', DAY, T), 'the day’s are gone');
  assert.equal(m.crowns, 1e6);
  assert.equal(refillsLeft(m, 'crowns', DAY + 1), 3, 'a new day');
  assert.ok(buyRefill(m, 'stones', DAY, T) && buyRefill(m, 'stones', DAY, T));
  assert.ok(!buyRefill(m, 'stones', DAY, T), 'six ravens wanted, four held');
  assert.equal(m.stones, 4);
  m.unlocked = [...m.unlocked, 'archer', 'wizard', 'cleric', 'samurai', 'knight', 'ninja', 'monk'];
  assert.ok(refillPrice(m, 'crowns', DAY + 1)! > 600);
});

test('a save: an old one starts full; a sane record is kept whole; a damaged one is mended or begins full', () => {
  const old = JSON.stringify({ ...newMeta(5), stamina: undefined });
  const m = loadMeta(1, { getItem: () => old });
  assert.equal(m.stamina, undefined);
  assert.equal(staminaOf(m, T), CAP);
  beginStamina(m, 'road', 4, 11, 10, T);
  chargeWave(m, 'road', 4, 11, T);
  buyRefill(Object.assign(m, { crowns: 9e9 }), 'crowns', DAY, T);
  let kept = '';
  saveMeta(m, { setItem: (_k, v) => void (kept = v) });
  assert.deepEqual(loadMeta(1, { getItem: () => kept }).stamina, m.stamina);
  for (const bad of [null, 7, {}, { n: 'x', at: 1 }, { n: NaN, at: 1 }, { n: 5 }]) assert.equal(readStamina(bad), undefined);
  assert.deepEqual(readStamina({ n: -4, at: T, king: -1, runs: { army: { seed: 'x' } }, bought: { day: 3 } }), { n: 0, at: T, king: 1 });
});

test('switched off, nothing costs, nothing is taken and nothing is sold', () => {
  const m = save(5);
  beginStamina(m, 'army', 1, 1, 15, T);
  STAMINA.on = false;
  assert.equal(runCost({ kind: 'army', army: 'orcs' }, 15), 0);
  assert.equal(chargeWave(m, 'army', 1, 1, T), 0);
  m.crowns = 1e6;
  assert.ok(!buyRefill(m, 'crowns', DAY, T));
  assert.equal(m.stamina!.n, 5);
});

test('the refill for real money is written ready and sold nowhere', () => {
  assert.equal(STAMINA_PACK.ready, false);
  assert.ok(!PRODUCT_IDS.includes(STAMINA_PACK.id));
});

test('the card’s words', () => {
  assert.equal(waitWords(245_000), '4 m 05 s');
  assert.equal(waitWords(2 * 60 * MIN + 14.2 * MIN), '2 h 15 m');
  assert.deepEqual(waitLines(CAP, { next: 0, full: 0 }), ['The bar is full.']);
  assert.match(waitLines(CAP + 15, { next: 0, full: 0 })[0], /Above/);
  assert.equal(refillLine('stones', 1, 3, 1), 'Need 1 more raven');
  assert.equal(refillLine('crowns', 2, 3, 0), '2 of 3 left today');
  assert.equal(refillLine('crowns', 0, 3, null), 'None left today');
});
