// ROAD-BOONS (docs/notes/road-boons.md): the pick of three Boons at a Long Road mid-boss's win.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { armyRun, catalogueRun, finish, newRun, type Run } from '../src/sim/run';
import { ARMIES } from '../src/sim/armies';
import { newCastle } from '../src/sim/castle';
import { newMeta } from '../src/sim/meta';
import { startRoad, walkOn } from '../src/sim/road';
import { readRoad } from '../src/sim/roadSave';
import { GREAT_RELIC_IDS, RELICS, FOLDED_BOONS } from '../src/sim/relics';
import { SET_RELICS, setOf } from '../src/sim/relicSets';
import { RUN_EVENTS } from '../src/sim/events';
import { BOON_PICKS, BOON_STAGE, boonDue, boonPool, boonsFoundOf, drawBoons, offerBoons, ROAD_BOON_IDS, ROAD_BOONS, takeBoon } from '../src/sim/roadBoons';
import { boonRows } from '../src/codexBoons';
import { boonPickNow } from '../src/roadRules';

/** A road run that has just won stage `j` of stretch `leg`. */
function wonAt(leg: number, j: number): Run {
  const run = startRoad(['knight', 'paladin', 'archer', 'warlock', 'cleric'], newCastle(), 7, leg - 1);
  run.stage = j;
  finish(run, true, 3);
  return run;
}

test('the pools: the eighteen hoard Boons and the five Storied ones, the folded Crown never', () => {
  assert.equal(Object.keys(SET_RELICS).length, 18);
  assert.deepEqual([...GREAT_RELIC_IDS].sort(), ['bookOfNames', 'dragonHeart', 'stormRing', 'unfinishedChronicle', 'voidLens']);
  assert.equal(ROAD_BOON_IDS.length, 23);
  for (const id of ROAD_BOON_IDS) assert.ok(RELICS[id] && (RELICS[id].rarity === 'eidolon' || RELICS[id].rarity === 'storied'), id);
  for (const id of FOLDED_BOONS) assert.ok(!ROAD_BOON_IDS.includes(id), `${id} is a kept relic now`);
  // (a bound Eidolon's hoard is listed twice: drawn twice as often)
  const pool = boonPool([], ['askel']);
  assert.equal(pool.filter((id) => id === 'cinderCollar').length, 2);
  assert.equal(pool.filter((id) => id === 'rimePearl').length, 1);
  assert.equal(pool.filter((id) => id === 'dragonHeart').length, 1);
  assert.ok(!boonPool(['voidShard']).includes('voidShard'), 'none the run holds');
});

test('only at a road mid-boss: stage 5 of a stretch, never another stage, the last boss or another mode', () => {
  for (let j = 1; j <= 10; j++) {
    const run = wonAt(1, j);
    assert.equal(!!offerBoons(run), j === BOON_STAGE, `stage ${j}`);
    assert.equal(!!run.boons, j === BOON_STAGE);
  }
  // (every stretch's mid-boss, the third as the first)
  assert.equal(offerBoons(wonAt(3, 5))?.length, BOON_PICKS);
  // (an army run's mid-boss brings nothing, nor a lost fight)
  const army = armyRun(3, ARMIES[0].id, ['knight', 'paladin', 'archer', 'warlock', 'cleric']);
  army.stage = 5;
  finish(army, true, 3);
  assert.equal(offerBoons(army), undefined);
  const lost = startRoad(['knight'], newCastle(), 7, 0);
  lost.stage = 5;
  finish(lost, false);
  assert.equal(offerBoons(lost), undefined);
  // (an ordinary run, whatever its stage)
  const plain = newRun(4);
  plain.stage = 6;
  assert.equal(boonDue(plain), false);
  // (the run events stay off: no event card comes with it)
  assert.equal(RUN_EVENTS.on, false);
  assert.equal(wonAt(1, 5).event, undefined);
  // (off, nothing)
  ROAD_BOONS.on = false;
  try {
    assert.equal(offerBoons(wonAt(1, 5)), undefined);
  } finally {
    ROAD_BOONS.on = true;
  }
});

test('the offer is deterministic: the same stretch and the same holdings draw the same three, distinct, none held', () => {
  assert.deepEqual(drawBoons(2), drawBoons(2));
  assert.deepEqual(offerBoons(wonAt(2, 5)), offerBoons(wonAt(2, 5)));
  const seen = new Set<string>();
  for (let leg = 1; leg <= 40; leg++) {
    const three = drawBoons(leg, ['voidShard', 'dragonHeart']);
    assert.equal(three.length, 3);
    assert.equal(new Set(three).size, 3);
    assert.ok(!three.includes('voidShard') && !three.includes('dragonHeart'));
    three.forEach((id) => seen.add(id));
  }
  assert.ok(seen.size >= 15, 'the stretches draw across the pool');
  // (fewer left than three: what is left)
  assert.deepEqual(drawBoons(1, ROAD_BOON_IDS.filter((id) => id !== 'mossBell')), ['mossBell']);
  // (Storied ones rarer than a hoard's: over many stretches they come about a third as often each)
  const n: Record<string, number> = {};
  for (let leg = 1; leg <= 3000; leg++) for (const id of drawBoons(leg)) n[id] = (n[id] ?? 0) + 1;
  const mean = (ids: readonly string[]) => ids.reduce((a, id) => a + (n[id] ?? 0), 0) / ids.length;
  assert.ok(mean(GREAT_RELIC_IDS) < mean(Object.keys(SET_RELICS)) * 0.6);
  // (a bound Eidolon's hoard comes more often than it would unbound)
  const b: Record<string, number> = {};
  for (let leg = 1; leg <= 3000; leg++) for (const id of drawBoons(leg, [], ['gorm'])) b[id] = (b[id] ?? 0) + 1;
  assert.ok((b.graniteHeart ?? 0) > (n.graniteHeart ?? 0) * 1.3);
});

test('taking one: it joins the run for the rest of it and the save marks it found; Skip takes none; the offer is gone either way', () => {
  const meta = newMeta(1);
  const run = wonAt(1, 5);
  const offer = offerBoons(run)!;
  assert.equal(takeBoon(run, meta, 'notOffered'), undefined, 'only one of the three');
  offerBoons(run);
  assert.equal(takeBoon(run, meta, offer[1]), offer[1]);
  assert.ok(run.relics?.includes(offer[1]));
  assert.equal(run.boons, undefined);
  assert.deepEqual(boonsFoundOf(meta), [offer[1]]);
  // (walking on past the waystone keeps it)
  run.stage = 10;
  finish(run, true, 3);
  assert.ok(walkOn(run).relics?.includes(offer[1]));
  // (Skip)
  const r2 = wonAt(2, 5);
  offerBoons(r2);
  assert.equal(takeBoon(r2, meta, null), undefined);
  assert.equal(r2.boons, undefined);
  assert.equal(boonsFoundOf(meta).length, 1);
  // (the next stretch's offer leaves out what the run holds)
  const r3 = wonAt(2, 5);
  r3.relics = [...offer];
  assert.ok(!offerBoons(r3)!.some((id) => offer.includes(id)));
});

test('old saves cope: the found list and a waiting offer are read safely', () => {
  assert.equal(readRoad({ best: 3, paid: 0 })?.boons, undefined);
  assert.deepEqual(readRoad({ best: 3, paid: 0, boons: ['voidShard', 7, 'voidShard', 'x y'] })?.boons, ['voidShard']);
  assert.deepEqual(readRoad({ boons: ['dragonHeart'] }), { best: 0, paid: 0, boons: ['dragonHeart'] });
  const run = wonAt(1, 5);
  run.boons = ['voidShard', 'nonsense', 3 as unknown as string];
  assert.deepEqual(catalogueRun(run).boons, ['voidShard']);
  run.boons = 'x' as unknown as string[];
  assert.equal(catalogueRun(run).boons, undefined);
  // (a save from before it: nothing found, the codex's rows all dark)
  assert.deepEqual(boonsFoundOf(newMeta(1)), []);
});

test('the codex lists every road Boon once, by hoard then Storied, found once taken', () => {
  const groups = boonRows(['emberBrand', 'stormRing']);
  assert.equal(groups.length, 7);
  assert.equal(groups.at(-1)!.head, 'The Storied Boons');
  const rows = groups.flatMap((g) => g.rows);
  assert.deepEqual(rows.map((r) => r.id).sort(), [...ROAD_BOON_IDS].sort());
  assert.deepEqual(rows.filter((r) => r.found).map((r) => r.id).sort(), ['emberBrand', 'stormRing']);
  for (const g of groups.slice(0, 6)) for (const r of g.rows) assert.ok(setOf(r.id)?.name === g.head);
  assert.match(readFileSync('src/codexView.ts', 'utf8'), /'boons'/);
});

test('the pick is a standard ornate card with a Skip, raised only when no other card is up', () => {
  const view = readFileSync('src/roadBoonsView.ts', 'utf8');
  assert.match(view, /ornateMenu\(/);
  assert.match(view, /word: 'Skip'/);
  const main = readFileSync('src/main.ts', 'utf8');
  // (FIX-RUNS: the wait is the rule `boonPickNow` now, handed the result card and every other card, and asked again while it says wait)
  assert.match(main, /boonPickNow\(\{ phase: this\.b\.phase, campUp: [^}]*resultUp: !\$\('result'\)\.hidden, cardUp: this\.cardUp\(\) \}\)/);
  assert.match(main, /if \(now === 'wait'\) return void setTimeout\(go, 300\)/);
});

// FIX-RUNS: the pick waited only on cards, never on the fight: a notice still up as the player began the next fight (the king's level
// plate over the mid-boss's result) made it wait, and it then opened in the middle of that fight.
test('the pick is raised only over a deploy with nothing on it; with no deploy it keeps for the next', () => {
  const deploy = { phase: 'deploy', campUp: false, resultUp: false, cardUp: false };
  assert.equal(boonPickNow(deploy), 'show');
  assert.equal(boonPickNow({ ...deploy, resultUp: true }), 'wait', 'under the wave\'s result card: in a moment');
  assert.equal(boonPickNow({ ...deploy, cardUp: true }), 'wait', 'under another card: in a moment');
  for (const phase of ['fight', 'won', 'lost']) assert.equal(boonPickNow({ ...deploy, phase }), 'later', `never over a board in ${phase}`);
  assert.equal(boonPickNow({ ...deploy, phase: 'fight', cardUp: true }), 'later', 'a card up in a fight does not keep it waiting to open there');
  assert.equal(boonPickNow({ ...deploy, campUp: true }), 'later', 'nor over the camp');
  // (and kept means kept: the offer is on the run until it is taken or skipped, so the next deploy finds it)
  const run = startRoad(['knight', 'archer', 'wizard'], newCastle(), 5);
  run.stage = BOON_STAGE + 1;
  assert.ok(offerBoons(run)?.length);
  assert.ok(run.boons?.length, 'still offered a wave later');
});
