// FIX-PAID, the heroes' growth (docs/notes/fix-paid-heroes.md): every step a player pays for, earns or collects for a hero, held to what the
// game says it gives. Each check builds a save through the sim's own functions (a tome read, a rank taken, an awakening, a book studied and
// set, a talent respec), then reads the purse and the hero as a real run's fight makes it: an army run, the daily, the Long Road and a quest
// battle. The loops run over the catalogues (every hero, rank, awakening step, tome, book, skill and tree), so a hero, book or level added
// later is checked too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { atkOf, fight, place, stepBattle, unplace, type Battle, type Boost, type Unit } from '../src/sim/battle';
import { keyOf } from '../src/sim/abilities';
import { deployTiles } from '../src/sim/autoplay';
import { PASSIVES, PASSIVE_STRENGTH, awaken, awakenPlan, awakenedOf, canAwaken } from '../src/sim/awaken';
import { AWAKEN_ORES, ORE_TRAITS, oreOf, oresOf } from '../src/sim/awakenMats';
import { AWAKEN_COSTS, AWAKEN_MULT, AWAKEN_SHARDS, MAX_AWAKEN } from '../src/sim/awakenRules';
import { BOOKS, BOOK_PRICE, STUDY, bookById } from '../src/sim/bookData';
import {
  CROSS_TUNE, STUDY_CUT, bookSource, chestBook, canRead, copiesOf, crossBook, grantBook, knownPicks, learnedOf, loadoutOf, ownPicks, readBooks, setSlot, settleStudy, slotFor, startStudy,
  stopStudy, studyLength, suitedTo,
} from '../src/sim/books';
import { newCastle } from '../src/sim/castle';
import { ABILITIES } from '../src/sim/equipBases';
import { EXECUTE_UNDER, LOW_SHARE } from '../src/sim/equipFx';
import { HERO_KITS, heroKitOf } from '../src/sim/heroKits';
import { statsAt } from '../src/sim/jrpgRecap';
import { LOST } from '../src/sim/kits/lost';
import { LV5 } from '../src/sim/kits/lv5';
import { legacyBoost } from '../src/sim/legacy';
import { MAX_LEVEL, MILESTONES, levelOfKind, xpFor, xpOf } from '../src/sim/levels';
import { MAX_RANK, RANK_MULT, RANK_SHARDS, heroRank, newMeta, takenRank, type Meta } from '../src/sim/meta';
import { dailyRun, dailyScale } from '../src/sim/modes';
import { heroFigures, recapMult } from '../src/sim/power';
import { startQuestBattle } from '../src/sim/questRun';
import { saveFigures } from '../src/sim/rankStep';
import { rankUp } from '../src/sim/rankUp';
import { startRoad } from '../src/sim/road';
import { armyRun, boostOf, dailyLift, recruit, startStage, type Owned, type Run } from '../src/sim/run';
import { runKitStats } from '../src/sim/runGear';
import { LEVEL_STEPS, LV5_POW, MAX_USE, SUMMON_BEAST, USE_AT, direShare, levelSlot, levelSteps, settleSkillUse, skillLevelOf, useShare, MAX_LEVEL as MAX_SKILL_LEVEL } from '../src/sim/skillLevels';
import { TOME_WARES, bookPrice, buyWare, stockOf } from '../src/sim/stall';
import {
  DEEP_TREE_POINTS, FULL_TREE_POINTS, MAX_SHARD_POINTS, RESPEC_BASE, RESPEC_PER_POINT, SHARD_POINT_COST, TREES, boughtOf, buyPoint, canBuyPoint, heroStats, learn, levelPoints, picksOf, pointsEarned,
  pointsFree, pointsSpent, respec, respecCost, shardsToSpend, treePaid,
} from '../src/sim/talents';
import { TOMES, TOME_SIZES, canUseTome, grantTomes, tomeGain, tomesOf, useTome } from '../src/sim/tomes';
import { ALL_HEROES, UNITS } from '../src/sim/units';
import { DAILY_FOES, dailyFacts } from '../src/dailyView';

/* ------------------------------------------------------------------ the fight, as the page builds it */

/** A roster hero's boost as the page's `boostFor` makes it for a hero of the save (`main.ts`): its grade, rank, level, what it brings
 *  beyond its stats (talents, awakening, books, skill levels, runes) and its awakened steps. One rule for every mode. */
const pageBoost = (m: Meta, run: Run, h: Owned): Boost =>
  legacyBoost(run.legacy, h.kind, { ...boostOf(h, heroRank(m, h.kind), levelOfKind(m, h.kind), runKitStats(m, run, h.kind, heroStats)), ...(awakenedOf(m, h.kind) ? { awaken: awakenedOf(m, h.kind) } : {}) });

/** A save that owns `kinds`, each at `level`, with every rank still to be taken by a tap. */
function saveWith(kinds: readonly string[], level = 1): Meta {
  const m = newMeta(11);
  delete m.starter;
  m.unlocked = [...kinds];
  m.party = kinds.slice(0, 5);
  m.ranked = {};
  for (const k of kinds) m.xp[k] = xpFor(level);
  return m;
}

type Mode = 'army' | 'daily' | 'road' | 'quest';
const MODES: readonly Mode[] = ['army', 'daily', 'road', 'quest'];
const QUEST = 'bridgeBlades';
const QUEST_CAST = ['samurai', 'samuraiCommander'];
const DAY = 20500;

/** A run of each mode for a save, through the mode's own start. */
function runOf(mode: Mode, m: Meta, kinds: readonly string[]): Run {
  if (mode === 'army') return armyRun(5, 'orcs', kinds);
  if (mode === 'daily') return dailyRun(DAY, false, dailyScale(m, DAY));
  if (mode === 'road') return startRoad(kinds, newCastle(), 5, 0);
  // (a quest battle: its cast owned, and won before, so it may be fought again)
  const q: Meta = { ...m, unlocked: [...new Set([...m.unlocked, ...QUEST_CAST])], quests: { active: [], offers: [], done: [], won: [QUEST] } as Meta['quests'] };
  const run = startQuestBattle(q, QUEST, kinds.filter((k) => !QUEST_CAST.includes(k)).slice(0, 3));
  assert.ok(run, 'the quest battle starts');
  return run!;
}

/** The hero of `kind` as the mode's first fight has it: the run's own battle (`startStage`), the hero placed on a deploy tile with the
 *  page's boost. */
function inFight(mode: Mode, m: Meta, kind: string): { hp: number; atk: number; u: Unit; b: Battle; run: Run } {
  const run = runOf(mode, m, [kind]);
  const b = startStage(run);
  const h = run.roster.find((x) => x.kind === kind) ?? recruit(run, kind);
  const [u0, v0] = deployTiles(b.board)[0];
  assert.ok(place(b, kind, u0, v0, h.id, pageBoost(m, run, h)), `${kind} is placed in ${mode}`);
  const u = b.units.find((x) => x.side === 'hero' && x.tag === h.id)!;
  return { hp: u.maxHp, atk: atkOf(u), u, b, run };
}

/** One battle kept for the many reads of an army fight: a hero is placed, read and taken off again. */
let kept: { b: Battle; run: Run } | undefined;
function armyUnit(m: Meta, kind: string): Unit {
  if (!kept) {
    const run = armyRun(5, 'orcs', ALL_HEROES);
    kept = { b: startStage(run), run };
  }
  const { b, run } = kept;
  const h: Owned = { id: 900, kind, grade: 1 };
  const [u0, v0] = deployTiles(b.board)[0];
  assert.ok(place(b, kind, u0, v0, h.id, pageBoost(m, run, h)), `${kind} is placed`);
  const u = b.units.find((x) => x.tag === h.id)!;
  unplace(b, kind, h.id);
  return u;
}

/** Health is a whole number in the fight: a share of one rounded figure may miss another rounded figure by this much and no more. */
const ROUND = 1.05;

/** The purse a hero's growth can touch. */
const purse = (m: Meta, kind: string) => ({ crowns: m.crowns, stones: m.stones, shards: m.shards[kind] ?? 0, spare: shardsToSpend(m, kind), ores: Object.fromEntries(ORE_TRAITS.map((t) => [t, oresOf(m, t)])) });

test('the page builds every hero of the save one way, whatever the mode', () => {
  // (the page's own function cannot be imported: it is held to the shape `pageBoost` copies, with no branch on the run's mode)
  const src = readFileSync('src/main.ts', 'utf8');
  const body = src.slice(src.indexOf('private boostFor(h: Owned): Boost {'), src.indexOf('/** Carry on with the saved run'));
  assert.ok(body.length > 100, 'boostFor is found');
  for (const need of ['heroRank(this.meta, h.kind)', 'levelOfKind(this.meta, h.kind)', 'runKitStats(this.meta, this.run, h.kind, heroStats)', 'awakenedOf(this.meta, h.kind)']) assert.ok(body.includes(need), `boostFor reads ${need}`);
  assert.doesNotMatch(body, /mode/, 'no mode builds its heroes another way');
  assert.match(src, /autoDeploy\(b, this\.run, this\.meta, \(h\) => this\.boostFor\(h\)/, 'Auto places with the same boost');
});

/* ------------------------------------------------------------------ levels */

test('levels: every level is paid in the fight, the first and the last, in every mode; only levels 16 and 20 can cost a point', () => {
  const dips: string[] = [];
  for (const kind of ALL_HEROES) {
    const m = saveWith([kind]);
    let prev = armyUnit(m, kind);
    const first = prev;
    for (let lv = 2; lv <= MAX_LEVEL; lv++) {
      m.xp[kind] = xpFor(lv);
      const u = armyUnit(m, kind);
      assert.equal(u.level, lv, `${kind} fights at level ${lv}`);
      for (const [what, was, now] of [['health', prev.maxHp, u.maxHp], ['attack', atkOf(prev), atkOf(u)]] as const) {
        if (now >= was) continue;
        // (OPEN, for the owner: the scores' trim, `statPower.ts` `trimOf`, takes back the roster's mean score step at levels 16 and 20,
        // and a hero whose own score did not move there loses a sliver. Never more than a fifth of a percent (and the rounding to a whole
        // point of health), and nowhere else.)
        dips.push(`${kind} ${what} at ${lv}`);
        assert.ok([16, 20].includes(lv) && now > was * 0.998 - 1, `${kind}: level ${lv} lowers ${what} from ${was} to ${now}`);
      }
      prev = u;
    }
    assert.ok(prev.maxHp > first.maxHp * 4 && atkOf(prev) > atkOf(first) * 4, `${kind}: level ${MAX_LEVEL} is far above level 1`);
    // (the first and the last level, each above the one before)
    for (const lv of [2, MAX_LEVEL]) {
      m.xp[kind] = xpFor(lv - 1);
      const a = armyUnit(m, kind);
      m.xp[kind] = xpFor(lv);
      const b = armyUnit(m, kind);
      assert.ok(b.maxHp > a.maxHp && atkOf(b) > atkOf(a), `${kind}: level ${lv} raises health and attack`);
    }
  }
  // (the flaw is pinned as it stands, so a change to it is noticed: only those two levels)
  assert.ok(dips.every((d) => / at (16|20)$/.test(d)));
  // (and the same hero is the same in each mode: no mode levels the heroes out)
  const m = saveWith(['knight', 'archer', 'wizard'], 37);
  const army = inFight('army', m, 'knight');
  for (const mode of MODES) {
    const x = inFight(mode, m, 'knight');
    assert.equal(x.u.level, 37, `${mode}: level 37`);
    // (PARTY-FOUR: but the Daily's four are stronger by its own lift, for the fifth its foes were set against)
    const day = mode === 'daily' ? dailyLift((x.run.mode as { scale?: number }).scale) : 1;
    assert.ok(Math.abs(x.hp - army.hp * day) <= 3, `${mode}: the level's health`);
    assert.ok(Math.abs(x.atk - army.atk * day) < 1e-9, `${mode}: the level's attack`);
  }
});

test('levels: the numbers a level-up shows are the hero sheet\'s and the fight\'s own', () => {
  for (const kind of ALL_HEROES) {
    const m = saveWith([kind]);
    for (const [lv, rank] of [[1, 0], [16, 1], [30, 4], [60, 5], [MAX_LEVEL, 6]] as const) {
      m.xp[kind] = xpFor(lv);
      m.shards[kind] = rank > MAX_RANK ? AWAKEN_SHARDS[rank - MAX_RANK - 1] : rank ? RANK_SHARDS[rank - 1] : 0;
      m.ranked = { [kind]: Math.min(rank, MAX_RANK) };
      m.awakened = rank > MAX_RANK ? { [kind]: rank - MAX_RANK } : {};
      const shown = statsAt(kind, lv, 'lasting', recapMult(m, kind));
      const sheet = heroFigures(m, kind);
      const u = armyUnit(m, kind);
      assert.deepEqual(shown, { hp: sheet.hp, atk: sheet.atk }, `${kind} at level ${lv}, rank ${rank}: the level-up's numbers are the sheet's`);
      assert.equal(u.maxHp, sheet.hp, `${kind} at level ${lv}, rank ${rank}: and the fight's health`);
      assert.equal(Math.round(atkOf(u)), sheet.atk, `${kind} at level ${lv}, rank ${rank}: and the fight's attack`);
    }
  }
});

test('levels: a talent point every three levels and one more at each deep milestone, enough for a whole tree by the last level', () => {
  for (let lv = 1; lv <= MAX_LEVEL; lv++) assert.equal(levelPoints(lv), Math.floor(lv / 3) + MILESTONES.filter((x) => x.point && x.level <= lv).length, `level ${lv}`);
  assert.ok(levelPoints(MAX_LEVEL) >= FULL_TREE_POINTS + DEEP_TREE_POINTS, 'the last level can pay for every row');
});

/* ------------------------------------------------------------------ tomes */

test('tomes: each gives the XP it says to the hero it is read to, one tome spent; the cap takes the rest and says so; none is spent at the cap', () => {
  for (const size of TOME_SIZES) {
    const m = saveWith(['knight', 'archer']);
    grantTomes(m, { [size]: 2 });
    const before = purse(m, 'knight');
    const use = useTome(m, 'knight', size)!;
    assert.equal(xpOf(m, 'knight'), TOMES[size].xp, `${size}: the hero has its XP`);
    assert.deepEqual([use.gain, use.lost], [TOMES[size].xp, 0]);
    assert.equal(xpOf(m, 'archer'), 0, 'and no other hero');
    assert.equal(tomesOf(m, size), 1, 'one tome spent');
    assert.deepEqual(purse(m, 'knight'), before, 'and nothing else');
    // (the level it reaches is the level it fights at)
    assert.equal(armyUnit(m, 'knight').level ?? 1, levelOfKind(m, 'knight'));
    // (near the cap: the page says what is lost before the tap, and that is what happens)
    m.xp.knight = xpFor(MAX_LEVEL) - 60;
    const said = tomeGain(m, 'knight', size);
    assert.deepEqual(said, { gain: 60, lost: TOMES[size].xp - 60 });
    const last = useTome(m, 'knight', size)!;
    assert.deepEqual([last.gain, last.lost, levelOfKind(m, 'knight')], [60, said.lost, MAX_LEVEL]);
    // (at the cap a tome cannot be read, and is not spent)
    grantTomes(m, { [size]: 1 });
    assert.equal(canUseTome(m, 'knight', size), false);
    assert.equal(useTome(m, 'knight', size), null);
    assert.equal(tomesOf(m, size), 1);
    // (a hero not owned cannot be read to)
    assert.equal(useTome(m, 'wizard', size), null);
  }
});

test('tomes: the stall charges the price on the shelf and puts the tome in the bag', () => {
  for (const size of TOME_SIZES) {
    const m = saveWith(['knight']);
    m.stall = { day: 1, sold: {}, spent: 1e6 };
    m.crowns = 50000;
    const w = stockOf(m, 1).tomes.find((x) => x.type === 'tome' && x.size === size)!;
    assert.equal(w.price, TOME_WARES[size].price);
    assert.deepEqual(buyWare(m, w.key, 1), { type: 'tome', size });
    assert.equal(m.crowns, 50000 - w.price, `${size}: the crowns paid are the price shown`);
    assert.equal(tomesOf(m, size), 1);
    // (short of crowns: nothing is taken, nothing given)
    m.crowns = w.price - 1;
    assert.equal(w.copies > 1 ? buyWare(m, w.key, 1) : null, null);
    assert.equal(tomesOf(m, size), 1);
  }
});

/* ------------------------------------------------------------------ ranks */

test('ranks: a rank costs nothing but the tap, and each gives at least its share of health and attack in the fight, for every hero', () => {
  for (const kind of ALL_HEROES)
    for (const level of [1, 30, MAX_LEVEL]) {
      const m = saveWith([kind], level);
      m.crowns = 777;
      let prev = armyUnit(m, kind);
      for (let r = 1; r <= MAX_RANK; r++) {
        m.shards[kind] = RANK_SHARDS[r - 1];
        const before = purse(m, kind);
        const card = saveFigures(m, kind);
        assert.equal(rankUp(m, kind), r, `${kind} takes rank ${r}`);
        assert.deepEqual(purse(m, kind), before, `${kind}: rank ${r} takes nothing from the purse`);
        const u = armyUnit(m, kind);
        assert.equal(u.rank, r);
        // (the words: "+8% hp and attack a rank". The scores' steps can add more, never less; health is a whole number.)
        assert.ok(u.maxHp >= prev.maxHp * RANK_MULT - ROUND, `${kind} level ${level} rank ${r}: health ${prev.maxHp} to ${u.maxHp}`);
        assert.ok(atkOf(u) >= atkOf(prev) * RANK_MULT - 1e-9, `${kind} level ${level} rank ${r}: attack ${atkOf(prev)} to ${atkOf(u)}`);
        // (the Rank up card's before and after are the fight's)
        assert.deepEqual(card, { hp: [prev.maxHp, u.maxHp], atk: [Math.round(atkOf(prev)), Math.round(atkOf(u))] }, `${kind} level ${level} rank ${r}: the card`);
        prev = u;
      }
      // (the top: no fifth rank, however many shards)
      m.shards[kind] = 999;
      assert.equal(rankUp(m, kind), 0);
      assert.equal(takenRank(m, kind), MAX_RANK);
    }
});

/* ------------------------------------------------------------------ awakening */

/** A save whose hero is at the top rank with the shards and ores a step asks for, and no more. */
function readyToAwaken(kind: string, step: number, level = 30): Meta {
  const m = saveWith([kind], level);
  m.shards[kind] = AWAKEN_SHARDS[step - 1];
  m.ranked = { [kind]: MAX_RANK };
  if (step > 1) m.awakened = { [kind]: step - 1 };
  m.ores = { [oreOf(kind)!.trait]: AWAKEN_ORES[step - 1] };
  return m;
}

test('awakening: each step takes exactly the ores and oaths it shows, and gives its share and its passive in the fight, for every hero', () => {
  for (const kind of ALL_HEROES) {
    const ore = oreOf(kind);
    assert.ok(ore && PASSIVES[kind], `${kind} has a class's ore and a passive`);
    for (let step = 1; step <= MAX_AWAKEN; step++) {
      const m = readyToAwaken(kind, step);
      m.crowns = 500;
      const plan = awakenPlan(m, kind);
      assert.deepEqual([plan.step, plan.cost, plan.need, plan.oreCost, plan.can], [step, AWAKEN_COSTS[step - 1], AWAKEN_SHARDS[step - 1], AWAKEN_ORES[step - 1], true]);
      const before = purse(m, kind);
      const was = armyUnit(m, kind);
      const card = saveFigures(m, kind);
      assert.equal(awaken(m, kind), step);
      const after = purse(m, kind);
      // (the purse: the class's ores, and the spare oaths; the oaths in all, the crowns and the stones are as they were)
      assert.equal(before.ores[ore!.trait] - after.ores[ore!.trait], AWAKEN_ORES[step - 1], `${kind} step ${step}: its ores`);
      for (const t of ORE_TRAITS) if (t !== ore!.trait) assert.equal(after.ores[t], before.ores[t], `${kind}: no other ore`);
      assert.equal(before.spare - after.spare, AWAKEN_COSTS[step - 1], `${kind} step ${step}: its oaths used up`);
      assert.deepEqual([after.shards, after.crowns, after.stones], [before.shards, before.crowns, before.stones]);
      // (the gift: "+8% hp and attack", and the passive at the step's strength)
      const u = armyUnit(m, kind);
      assert.deepEqual([u.rank, u.awaken], [MAX_RANK + step, step]);
      assert.ok(u.maxHp >= was.maxHp * AWAKEN_MULT - ROUND, `${kind} step ${step}: health ${was.maxHp} to ${u.maxHp}`);
      assert.ok(atkOf(u) >= atkOf(was) * AWAKEN_MULT - 1e-9, `${kind} step ${step}: attack`);
      assert.deepEqual(card, { hp: [was.maxHp, u.maxHp], atk: [Math.round(atkOf(was)), Math.round(atkOf(u))] }, `${kind} step ${step}: the card`);
      const passive = u.eq?.abilities.find((a) => a.id === PASSIVES[kind].ability);
      assert.ok(passive && passive.s === PASSIVE_STRENGTH[step - 1], `${kind} step ${step}: ${PASSIVES[kind].name} at ${PASSIVE_STRENGTH[step - 1]}`);
      // (it cannot be paid twice: with the ores spent the next tap does nothing)
      const stuck = purse(m, kind);
      assert.equal(awaken(m, kind), 0);
      assert.deepEqual(purse(m, kind), stuck);
    }
    // (an ore short: nothing is taken and nothing given)
    const short = readyToAwaken(kind, 1);
    short.ores![ore!.trait]--;
    const held = purse(short, kind);
    assert.equal(awaken(short, kind), 0);
    assert.deepEqual([purse(short, kind), awakenedOf(short, kind)], [held, 0]);
    // (the top: no third step)
    const top = readyToAwaken(kind, MAX_AWAKEN);
    awaken(top, kind);
    top.ores = { [ore!.trait]: 99 };
    top.shards[kind] = 99;
    assert.equal(awaken(top, kind), 0);
  }
});

test('awakening: the oath points a hero bought never stand in its way, and the oaths left after both steps still buy every point', () => {
  for (const kind of ['knight', 'wizard']) {
    for (let bought = 0; bought <= MAX_SHARD_POINTS; bought++)
      for (let step = 1; step <= MAX_AWAKEN; step++) {
        const m = readyToAwaken(kind, step);
        m.talents = { [kind]: { picks: [], bought } };
        assert.ok(canAwaken(m, kind), `${kind}: step ${step} with ${bought} points bought`);
      }
    const m = readyToAwaken(kind, MAX_AWAKEN);
    awaken(m, kind);
    for (let i = 0; i < MAX_SHARD_POINTS; i++) {
      const spare = shardsToSpend(m, kind);
      assert.ok(buyPoint(m, kind), `point ${i + 1}`);
      assert.equal(spare - shardsToSpend(m, kind), SHARD_POINT_COST, 'a point takes the oaths it says');
    }
    assert.equal(buyPoint(m, kind), false, 'and no more than the most');
  }
});

test('awakening and ranks: the gift is in the fight in every mode, and a hero risen all the way deals more in a played fight', () => {
  for (const kind of ['knight', 'wizard', 'cleric']) {
    const plain = saveWith([kind, 'archer', 'peasant'], 30);
    const risen = readyToAwaken(kind, MAX_AWAKEN);
    risen.unlocked.push('archer', 'peasant');
    awaken(risen, kind);
    for (const mode of MODES) {
      const a = inFight(mode, plain, kind);
      const b = inFight(mode, risen, kind);
      const most = RANK_MULT ** MAX_RANK * AWAKEN_MULT ** MAX_AWAKEN;
      assert.ok(b.hp >= a.hp * most - 2 * ROUND && b.atk >= a.atk * most - 1e-9, `${mode}: ${kind} ${a.hp}/${a.atk.toFixed(1)} to ${b.hp}/${b.atk.toFixed(1)}`);
      assert.deepEqual([b.u.rank, b.u.awaken], [MAX_RANK + MAX_AWAKEN, MAX_AWAKEN], mode);
      assert.ok(b.u.eq?.abilities.some((x) => x.id === PASSIVES[kind].ability && x.s === PASSIVE_STRENGTH[MAX_AWAKEN - 1]), `${mode}: the passive`);
    }
  }
  // (the same seeded wave, the same hero alone: what its blows and skills deal)
  const dealt = (m: Meta): number => {
    const { b } = inFight('army', m, 'knight');
    fight(b);
    let n = 0;
    for (let i = 0; i < 600 && b.phase === 'fight'; i++) for (const e of stepBattle(b)) if (e.kind === 'hit' && b.units.find((x) => x.id === e.by)?.side === 'hero') n += e.dmg;
    return n;
  };
  const risen = readyToAwaken('knight', MAX_AWAKEN, 1);
  awaken(risen, 'knight');
  const lo = dealt(saveWith(['knight'], 1));
  const hi = dealt(risen);
  assert.ok(hi > lo * 1.2, `a Knight at rank ${MAX_RANK + MAX_AWAKEN} dealt ${hi}, at rank 0 ${lo}`);
});

test('awakening: a passive that wakes when the hero is hurt names the share the fight uses, never "a third"', () => {
  for (const kind of ALL_HEROES) {
    const p = PASSIVES[kind];
    assert.doesNotMatch(p.text, /\ba third\b/i, `${kind}: ${p.text}`);
    const a = ABILITIES[p.ability];
    // (the hero's own health: "Below 35% hp ...")
    const own = /^Below (\d+)% hp/.exec(p.text);
    if (own) assert.deepEqual([a.trig, Number(own[1])], ['low', Math.round(LOW_SHARE * 100)], `${kind}: ${p.text}`);
    // (a foe's: "... to a foe below 30% hp")
    const foe = /a foe below (\d+)% hp/.exec(p.text);
    if (foe) assert.deepEqual([a.kind, Number(foe[1])], ['execute', Math.round(EXECUTE_UNDER * 100)], `${kind}: ${p.text}`);
    assert.ok(own || foe || !/\d+% hp/.test(p.text), `${kind}: a share of health is one of the two the fight has: ${p.text}`);
  }
});

/* ------------------------------------------------------------------ skill levels */

/** The strength a Level's line promises, as a multiple of Level 1's: "22% stronger", "15% weaker than Level 1", and "8% stronger again". */
function saidStrength(line: string): number {
  const up = /(\d+)% stronger/.exec(line);
  const down = /(\d+)% weaker than Level 1/.exec(line);
  const again = /(\d+)% stronger again/.exec(line);
  return (down ? 1 - Number(down[1]) / 100 : 1 + Number(up?.[1] ?? 0) / 100) + (again ? Number(again[1]) / 100 : 0);
}
const saidLess = (line: string, re: RegExp): number => 1 - Number(re.exec(line)?.[1] ?? 0) / 100;

test('skill levels: each level of each hero\'s skill is in the fight as its line says: strength, cost and cooldown, to the cap', () => {
  for (const kind of ALL_HEROES) {
    const m = saveWith([kind], 30);
    const base = heroKitOf(armyUnit(m, kind))!.slots;
    for (let lv = 1; lv <= MAX_SKILL_LEVEL; lv++) {
      // (the save's use points, at the level's first point; the fight reads its levels from the save)
      m.skillUse = lv === 1 ? {} : { [kind]: Object.fromEntries(base.map((s) => [keyOf(s.skill), USE_AT[lv - 1]])) };
      const slots = heroKitOf(armyUnit(m, kind))!.slots;
      slots.forEach((s, i) => {
        const key = keyOf(s.skill);
        const line = levelSteps(key, kind)[lv - 1];
        const what = `${kind} ${key} Level ${lv}: "${line}"`;
        assert.equal(s.lv ?? 1, lv, what);
        assert.ok(Math.abs(s.tune / base[i].tune - saidStrength(line)) < 0.0051, `${what}, but its strength is x${(s.tune / base[i].tune).toFixed(3)}`);
        assert.equal(s.cost, Math.round(base[i].cost * saidLess(line, /costs (\d+)% less/) * 10) / 10, `${what}: cost`);
        assert.equal(s.cd, Math.round(base[i].cd * saidLess(line, /(\d+)% shorter cooldown/)), `${what}: cooldown`);
        // ("lasts longer" is said only of a skill that has something that lasts: the probe's step for it, `kits/lv5.ts`, is not `pow`)
        if (lv >= 4) assert.equal(/lasts \d+% longer/.test(line), LV5[key] !== 'pow' || key === SUMMON_BEAST, `${what}: lasting`);
        // (a level's own rule: stronger each time up to Level 4, as `LEVEL_STEPS` climbs)
        assert.ok(LEVEL_STEPS[lv - 1].pow >= LEVEL_STEPS[Math.max(0, lv - 2)].pow);
        // (FIX-PAID 2, the director's call: "Mastered" never lowers a skill. For EVERY hero, whatever its own Level 5 measure, a skill
        // is at least as strong at each level as at the level before, and lasts at least as long.)
        const below = levelSlot(base[i], lv - 1, kind);
        assert.ok(s.tune >= below.tune - 1e-12, `${what}: weaker than Level ${lv - 1} (x${(s.tune / base[i].tune).toFixed(3)} against x${(below.tune / base[i].tune).toFixed(3)})`);
        assert.ok((s.mods?.dur ?? 0) >= (below.mods?.dur ?? 0), `${what}: lasts less than at Level ${lv - 1}`);
        assert.ok(s.cost <= below.cost && s.cd <= below.cd, `${what}: dearer or slower than Level ${lv - 1}`);
        // (the lasting the line says is the lasting the cast is given, a `dur` Level 5 step's own 15% in the one sum)
        const lasting = /lasts (\d+)% longer/.exec(line);
        if (lasting) assert.ok(Math.abs((s.mods?.dur ?? 0) - Number(lasting[1]) / 100) < 0.0051, `${what}, but it lasts ${s.mods?.dur} longer`);
        // (a Level 5 that is not the rule's says it is the hero's own measure)
        if (lv === MAX_SKILL_LEVEL && Math.abs(s.tune / base[i].tune - (LEVEL_STEPS[lv - 1].pow + (LV5[key] === 'pow' && key !== SUMMON_BEAST ? LV5_POW : 0))) > 1e-9) assert.match(line, /this hero's own measure/, `${what}: a Level 5 off the rule says it is the hero's own`);
      });
    }
    // (the cap: points past the top change nothing more)
    const key = keyOf(base[0].skill);
    m.skillUse = {};
    settleSkillUse(m, { [kind]: { [key]: MAX_USE * 3 } });
    assert.deepEqual([m.skillUse?.[kind]?.[key], skillLevelOf(m, kind, key)], [MAX_USE, MAX_SKILL_LEVEL]);
    assert.deepEqual(settleSkillUse(m, { [kind]: { [key]: 500 } }), [], 'nothing more to earn');
  }
});

test('skill levels: the levels reach the fight in every mode, and use is counted in the army runs and on the road alone', () => {
  const m = saveWith(['knight', 'archer', 'wizard'], 30);
  const keys = HERO_KITS().knight.slots.map((s) => keyOf(s.skill));
  m.skillUse = { knight: { [keys[0]]: USE_AT[3], [keys[1]]: USE_AT[1] } };
  for (const mode of MODES) assert.deepEqual(heroKitOf(inFight(mode, m, 'knight').u)!.slots.map((s) => s.lv ?? 1), [4, 2, 1], mode);
  // (the owner's rule, as the skill sheet's progress shows it: the daily and a quest battle count nothing)
  assert.deepEqual(MODES.map((mode) => useShare(runOf(mode, m, ['knight']).mode, false)), [1, 0, 1, 0]);
});

test('skill levels: a lost technique levels by use like any other skill, and fights at its level', () => {
  for (const book of BOOKS.filter((b) => b.lost)) {
    const reader = ALL_HEROES.find((k) => suitedTo(k, book))!;
    const m = saveWith([reader], 30);
    m.learned = { [reader]: [book.id] };
    assert.ok(setSlot(m, reader, 1, book.id));
    const key = keyOf(LOST[book.lost!].skill);
    assert.equal(keyOf(heroKitOf(armyUnit(m, reader))!.slots[0].skill), key);
    const ups = settleSkillUse(m, { [reader]: { [key]: USE_AT[2] } });
    assert.deepEqual(ups, [{ kind: reader, key, level: 3 }], `${book.title}: its use is counted`);
    const slot = heroKitOf(armyUnit(m, reader))!.slots[0];
    assert.equal(slot.lv, 3, `${book.title}: and it fights at Level 3`);
    assert.ok(Math.abs(slot.tune / slotFor(reader, book.id)!.tune - LEVEL_STEPS[2].pow) < 1e-9);
  }
});

/* ------------------------------------------------------------------ skill books */

/** Fights until the hero casts the skill in its slot `n` (0 when it never does in `tries` waves of a Legendary army). */
function castsOf(m: Meta, kind: string, n: number, tries = 14): number {
  const party = [kind, ...['knight', 'cleric', 'archer', 'wizard', 'paladin'].filter((k) => k !== kind)].slice(0, 5);
  for (let t = 0; t < tries; t++) {
    const run = armyRun(1 + t, 'orcs', party, newCastle(), 3);
    run.stage = 4 + (t % 11);
    const b = startStage(run);
    const tiles = deployTiles(b.board);
    party.forEach((k, i) => {
      const h = recruit(run, k);
      place(b, k, tiles[i][0], tiles[i][1], h.id, pageBoost(m, run, h));
    });
    const u = b.units.find((x) => x.side === 'hero' && x.def === kind)!;
    const key = keyOf(heroKitOf(u)!.slots[n - 1].skill);
    fight(b);
    let casts = 0;
    for (let i = 0; i < 2500 && b.phase === 'fight'; i++) for (const e of stepBattle(b)) if (e.kind === 'skill' && e.by === u.id && e.name === key) casts++;
    if (casts) return casts;
  }
  return 0;
}

test('books: bought at the price shown; studied for the fights it says; the skill set in a slot is the one cast there; taken off, it is still known', () => {
  for (const book of BOOKS) {
    const reader = ALL_HEROES.find((k) => suitedTo(k, book) && book.from.hero !== k)!;
    const m = saveWith([...new Set([reader, 'knight', 'cleric', 'archer', 'wizard', 'paladin'])], 30);
    // (the price: a book sold is charged its shelf price; a found one has none)
    if (BOOK_PRICE[book.rarity] !== undefined) assert.equal(bookPrice(m, book), BOOK_PRICE[book.rarity], `${book.id}: the first army's price`);
    else assert.equal(bookPrice(m, book), 0, `${book.id} is found, not sold`);
    grantBook(m, book.id);
    assert.ok(canRead(m, reader, book));
    // (study: the copy leaves the bag; put down, it comes back with the fights kept; picked up again, it goes on)
    assert.ok(startStudy(m, reader, book.id));
    assert.equal(copiesOf(m, book.id), 0);
    settleStudy(m, [reader]);
    assert.ok(stopStudy(m, reader));
    assert.equal(copiesOf(m, book.id), 1, `${book.id}: put down, the copy is back`);
    assert.ok(startStudy(m, reader, book.id));
    let waves = 1;
    while (m.study?.[reader] && waves < 99) {
      // (a wave the hero sat out teaches nothing)
      assert.deepEqual(settleStudy(m, ['paladin'].filter((k) => k !== reader)), []);
      settleStudy(m, [reader]);
      waves++;
    }
    assert.equal(waves, STUDY[book.rarity], `${book.id}: learnt in the fights its rarity says`);
    assert.equal(waves, studyLength(book, 0));
    assert.deepEqual([learnedOf(m, reader), copiesOf(m, book.id)], [[book.id], 0], `${book.id}: learnt, and the copy is used up`);
    // (in a slot: the fight's kit has the book's skill there, at the source's strength times the book's, and the rest are its own)
    const own = HERO_KITS()[reader].slots;
    const src = book.lost ? LOST[book.lost] : { skill: bookSource(book)!.skill, tune: bookSource(book)!.tune * (book.tune ?? 1) };
    for (let n = 1; n <= own.length; n++) {
      assert.ok(setSlot(m, reader, n as 1 | 2 | 3, book.id), `${book.id} into slot ${n}`);
      const slots = heroKitOf(armyUnit(m, reader))!.slots;
      assert.equal(keyOf(slots[n - 1].skill), keyOf(src.skill), `${book.id}: slot ${n} of ${reader} in the fight`);
      assert.ok(Math.abs(slots[n - 1].tune - src.tune) < 1e-9, `${book.id}: at its strength`);
      assert.equal(new Set(slots.map((s) => keyOf(s.skill))).size, slots.length, 'no skill in two slots');
    }
    // (and it is really used: the hero casts it in a fight)
    assert.ok(setSlot(m, reader, 1, book.id));
    assert.ok(castsOf(m, reader, 1) > 0, `${book.id}: ${reader} casts ${src.skill.name} from slot 1`);
    // (a reload keeps it all)
    const again = JSON.parse(JSON.stringify(m)) as Meta;
    readBooks(again);
    assert.deepEqual([again.learned, again.loadout], [m.learned, m.loadout], `${book.id}: a reload`);
    // (taken off: the hero fights with its own skills again, and still knows the book's)
    assert.ok(loadoutOf(m, reader).includes(book.id));
    ownPicks(reader).forEach((pick, i) => assert.ok(setSlot(m, reader, (i + 1) as 1 | 2 | 3, pick)));
    assert.equal(m.loadout?.[reader], undefined);
    assert.deepEqual(heroKitOf(armyUnit(m, reader))!.slots.map((s) => keyOf(s.skill)), own.map((s) => keyOf(s.skill)));
    assert.ok(knownPicks(m, reader).includes(book.id), `${book.id}: never forgotten`);
    assert.equal(copiesOf(m, book.id), 0, 'and the book does not come back');
  }
});

test('books: the stall charges the price on the shelf and puts the book in the bag', () => {
  const m = saveWith([...ALL_HEROES], 10);
  m.stall = { day: 1, sold: {}, spent: 1e6 };
  let seen = 0;
  for (let day = 1; day <= 12; day++)
    for (const w of stockOf(m, day).books) {
      if (w.type !== 'book') continue;
      const book = bookById(w.book)!;
      assert.equal(w.price, bookPrice(m, book), `${book.id}: the shelf's price`);
      m.crowns = w.price;
      const had = copiesOf(m, book.id);
      assert.deepEqual(buyWare(m, w.key, day), { type: 'book', book: book.id });
      assert.deepEqual([m.crowns, copiesOf(m, book.id)], [0, had + 1], `${book.id}: paid in full, one copy`);
      // (a crown short: no sale)
      if (w.copies > 1) {
        m.crowns = w.price - 1;
        assert.equal(buyWare(m, w.key, day), null);
      }
      seen++;
    }
  assert.ok(seen >= 12, 'the shelves had books');
});

test('books: a found book is a Rare one, and the Library shortens a study by what it says, to the nearest fight', () => {
  // (an army's first clear on Hard or above always holds one; a bronze chest never does)
  for (let seed = 1; seed <= 60; seed++) {
    assert.equal(bookById(chestBook(seed, 'gold', true)!)?.rarity, 'rare', `seed ${seed}`);
    assert.equal(chestBook(seed, 'bronze'), undefined);
    const maybe = chestBook(seed, 'silver');
    if (maybe) assert.equal(bookById(maybe)!.rarity, 'rare');
  }
  // (FIX-PAID 2, the director's call: study is whole fights, to the nearest, where it was rounded up and a Common book was no shorter
  // until Library 3. Never longer with more Library, and within half a fight of the share said.)
  for (const book of BOOKS)
    for (let lib = 1; lib <= 5; lib++) {
      const len = studyLength(book, lib);
      assert.ok(len <= studyLength(book, lib - 1) && len >= 1, `${book.id}: Library ${lib}`);
      assert.ok(Math.abs(len - STUDY[book.rarity] * (1 - STUDY_CUT * lib)) <= 0.5 + 1e-9, `${book.id}: Library ${lib} is ${len} fights`);
    }
});

test('books: the Scriptorium\'s book of another calling is learnt at three quarters and is still the hero\'s after a reload', () => {
  const reload = (m: Meta): Meta => {
    const again = JSON.parse(JSON.stringify(m)) as Meta;
    readBooks(again);
    return again;
  };
  for (const book of BOOKS.filter((b) => !b.lost && b.kind !== 'universal')) {
    const reader = ALL_HEROES.find((k) => crossBook(k, book) && book.from.hero !== k)!;
    const m = saveWith([reader], 30);
    grantBook(m, book.id);
    assert.equal(startStudy(m, reader, book.id), false, 'not without the Scriptorium');
    m.castle.library = 5;
    assert.ok(startStudy(m, reader, book.id), `${reader} reads ${book.id} in the Scriptorium`);
    settleStudy(m, [reader]);
    // (half read, the game is closed and opened: the study is as it was, its copy with it)
    const mid = reload(m);
    assert.deepEqual(mid.study, m.study, `${book.id}: a book half read is still being read after a reload`);
    while (m.study?.[reader]) settleStudy(m, [reader]);
    assert.ok(setSlot(m, reader, 1, book.id));
    const slot = heroKitOf(armyUnit(m, reader))!.slots[0];
    assert.equal(keyOf(slot.skill), keyOf(bookSource(book)!.skill));
    assert.ok(Math.abs(slot.tune - bookSource(book)!.tune * (book.tune ?? 1) * CROSS_TUNE) < 1e-9, `${book.id}: three quarters of its strength`);
    const after = reload(m);
    assert.deepEqual([after.learned, after.loadout], [m.learned, m.loadout], `${book.id}: learnt and in its slot after a reload`);
    assert.equal(keyOf(heroKitOf(armyUnit(after, reader))!.slots[0].skill), keyOf(slot.skill), 'and in the fight');
    // (one such book a hero: a second of another calling is still refused, and a reload does not let one in)
    const other = BOOKS.find((b) => !b.lost && b.id !== book.id && crossBook(reader, b))!;
    grantBook(m, other.id);
    assert.equal(startStudy(m, reader, other.id), false);
    const forged = reload({ ...m, learned: { [reader]: [book.id, other.id] } });
    assert.deepEqual(forged.learned, { [reader]: [book.id] });
    // (and without the room a save cannot hold one)
    const none = reload({ ...m, castle: { ...m.castle, library: 0 } });
    assert.equal(none.learned, undefined);
  }
});

/* ------------------------------------------------------------------ talents: the respec */

test('respec: the crowns charged are the crowns shown, and every point comes back, to the last one, for every tree', () => {
  for (const kind of Object.keys(TREES)) {
    const m = saveWith([kind], MAX_LEVEL);
    // (its three oath points bought on the way up: FIX-PAID 2 shuts the button once the levels pay for the whole tree, as they do here)
    m.shards[kind] = MAX_SHARD_POINTS * SHARD_POINT_COST;
    m.talents = { [kind]: { picks: [], bought: MAX_SHARD_POINTS } };
    // (nothing learned: nothing to give back, and no charge)
    m.crowns = 99999;
    assert.equal(respecCost(m, kind), 0);
    assert.equal(respec(m, kind), false);
    assert.equal(m.crowns, 99999);
    // (learn all the tree will take)
    for (let again = true; again; ) {
      again = false;
      for (const n of TREES[kind].nodes) if (learn(m, kind, n.id)) again = true;
    }
    const picks = [...picksOf(m, kind)];
    const earned = pointsEarned(m, kind);
    const spent = pointsSpent(m, kind);
    assert.equal(spent, FULL_TREE_POINTS + DEEP_TREE_POINTS, `${kind}: a whole tree`);
    assert.equal(pointsFree(m, kind), earned - spent);
    const cost = respecCost(m, kind);
    assert.equal(cost, RESPEC_BASE + RESPEC_PER_POINT * spent, `${kind}: the price`);
    const boosted = armyUnit(m, kind);
    // (a crown short: nothing changes)
    m.crowns = cost - 1;
    assert.equal(respec(m, kind), false);
    assert.deepEqual([m.crowns, picksOf(m, kind)], [cost - 1, picks]);
    // (paid: exactly the price, every point back, the bought points and their oaths as they were)
    m.crowns = cost + 7;
    const spare = shardsToSpend(m, kind);
    assert.ok(respec(m, kind));
    assert.equal(m.crowns, 7, `${kind}: charged ${cost}`);
    assert.deepEqual([picksOf(m, kind), pointsSpent(m, kind), pointsFree(m, kind), pointsEarned(m, kind)], [[], 0, earned, earned], `${kind}: every point back`);
    assert.deepEqual([m.talents![kind].bought, shardsToSpend(m, kind)], [MAX_SHARD_POINTS, spare]);
    // (the fight has none of them now, and the same picks can be learnt again, giving the same hero)
    assert.equal(heroStats(m, kind), undefined, `${kind}: no talent in the fight after a respec`);
    for (const id of picks) assert.ok(learn(m, kind, id), `${kind}: ${id} again`);
    assert.equal(pointsFree(m, kind), earned - spent);
    const relearnt = armyUnit(m, kind);
    assert.deepEqual([relearnt.maxHp, atkOf(relearnt), relearnt.eq?.tal, relearnt.eq?.abilities.length], [boosted.maxHp, atkOf(boosted), boosted.eq?.tal, boosted.eq?.abilities.length]);
  }
});

test('talents: what a hero has learned is in the fight in every mode', () => {
  const kind = 'knight';
  const m = saveWith([kind, 'archer', 'wizard'], MAX_LEVEL);
  for (let again = true; again; ) {
    again = false;
    for (const n of TREES[kind].nodes) if (learn(m, kind, n.id)) again = true;
  }
  const want = heroStats(m, kind)!;
  assert.ok(Object.keys(want.tal ?? {}).length > 0);
  for (const mode of MODES) {
    const u = inFight(mode, m, kind).u;
    assert.deepEqual(u.eq?.tal, want.tal, `${mode}: the talents' changes`);
    assert.deepEqual(u.eq?.scores, want.scores, `${mode}: and their score points`);
  }
});

/* ------------------------------------------------------------------ FIX-PAID 2: the director's calls */

test('skill levels: the dire wolf a mastered call brings is the wolf its line says, in a played fight', () => {
  for (const kind of ALL_HEROES) {
    const kit = HERO_KITS()[kind];
    if (!kit?.slots.some((s) => keyOf(s.skill) === SUMMON_BEAST)) continue;
    const share = direShare(kind);
    const line = levelSteps(SUMMON_BEAST, kind)[MAX_SKILL_LEVEL - 1];
    const said = /a dire wolf at (\d+)% of its strength/.exec(line);
    assert.equal(said ? Number(said[1]) / 100 : 1, share, `${kind}: "${line}"`);
    assert.match(line, /a dire wolf/, line);
    // (the fight: the call's wolf and its dire wolf are made by the one cast, from the caller's strength; the dire wolf's share of its
    // own health and attack over the wolf's share of its own is the measure)
    const m = saveWith([kind], 30);
    m.skillUse = { [kind]: { [SUMMON_BEAST]: MAX_USE } };
    const { b } = inFight('army', m, kind);
    fight(b);
    let dire: Unit | undefined;
    for (let i = 0; i < 900 && b.phase === 'fight' && !dire; i++) {
      stepBattle(b);
      dire = b.units.find((x) => x.def === 'direWolf');
    }
    assert.ok(dire, `${kind}: a Level 5 call brings a dire wolf`);
    const wolf = b.units.find((x) => x.def === 'wolf' && x.owner === dire!.owner);
    assert.ok(wolf, 'and the wolf beside it');
    const hp = dire!.maxHp / UNITS.direWolf.hp / (wolf!.maxHp / UNITS.wolf.hp);
    assert.ok(Math.abs(hp - share) < 0.02, `${kind}: the dire wolf's health is x${hp.toFixed(3)} of its own, the line says x${share}`);
    // (the same call at Level 4 brings none)
    m.skillUse = { [kind]: { [SUMMON_BEAST]: USE_AT[MAX_SKILL_LEVEL - 2] } };
    const low = inFight('army', m, kind).b;
    fight(low);
    for (let i = 0; i < 900 && low.phase === 'fight'; i++) {
      stepBattle(low);
      assert.ok(!low.units.some((x) => x.def === 'direWolf'), 'no dire wolf at Level 4');
    }
  }
});

test('oath points: one can be bought only while a talent is left for it to pay for; a hero whose points pay for its whole tree keeps its oaths', () => {
  for (const kind of Object.keys(TREES)) {
    // (what the whole tree takes, counted by learning all of it at the top level)
    const full = saveWith([kind], MAX_LEVEL);
    for (let again = true; again; ) {
      again = false;
      for (const n of TREES[kind].nodes) if (learn(full, kind, n.id)) again = true;
    }
    const whole = pointsSpent(full, kind);
    assert.ok(whole > 0 && pointsFree(full, kind) >= 0, `${kind}: level ${MAX_LEVEL} pays for the whole tree`);
    // (at the top the levels pay for it all: the button is shut and the oaths stay)
    full.shards[kind] = 99;
    const spare = shardsToSpend(full, kind);
    assert.equal(canBuyPoint(full, kind), false, `${kind}: level ${MAX_LEVEL}, nothing left to buy a point for`);
    assert.equal(treePaid(full, kind), true);
    assert.equal(buyPoint(full, kind), false);
    assert.deepEqual([shardsToSpend(full, kind), boughtOf(full, kind)], [spare, 0], 'and no oath is taken');
    // (at every level: a point is sold exactly while the points in hand fall short of the whole tree, three at most)
    for (let level = 1; level <= MAX_LEVEL; level++) {
      const m = saveWith([kind], level);
      m.shards[kind] = 99;
      let bought = 0;
      for (;;) {
        const short = levelPoints(level) + bought < whole;
        const before = shardsToSpend(m, kind);
        assert.equal(canBuyPoint(m, kind), short && bought < MAX_SHARD_POINTS, `${kind} level ${level}, ${bought} bought, ${levelPoints(level) + bought} of ${whole} points`);
        if (!buyPoint(m, kind)) break;
        bought++;
        assert.equal(before - shardsToSpend(m, kind), SHARD_POINT_COST, 'a point takes the oaths it says');
      }
      assert.ok(levelPoints(level) + bought <= Math.max(whole, levelPoints(level)), `${kind} level ${level}: no point bought past the whole tree`);
    }
  }
});

test('the Daily\'s card says the day\'s foes rise with the heroes, and they do', () => {
  const facts = dailyFacts(DAY);
  const foes = facts.find(([k]) => k === 'Foes');
  assert.ok(foes && /rise with your heroes/.test(foes[1]), 'the card has the line');
  assert.equal(foes![1], DAILY_FOES);
  // (it is a row among the run's facts: no longer than the longest of the others, which the card already fits)
  assert.ok(foes![1].length <= Math.max(...facts.filter(([k]) => k !== 'Foes').map(([, v]) => v.length)), 'no longer than the rows beside it');
  // (the rule the words are of: a fresh save meets the day as it is, a risen one meets stronger foes, in the run's own fight)
  const fresh = saveWith(ALL_HEROES, 1);
  const risen = saveWith(ALL_HEROES, 30);
  risen.ranked = Object.fromEntries(ALL_HEROES.map((k) => [k, MAX_RANK]));
  for (const k of ALL_HEROES) risen.shards[k] = 99;
  assert.equal(dailyScale(fresh, DAY), 1);
  assert.ok(dailyScale(risen, DAY) > 1.5, `the risen save's foes: x${dailyScale(risen, DAY)}`);
  const foeHp = (m: Meta): number => startStage(dailyRun(DAY, false, dailyScale(m, DAY))).units.filter((u) => u.side === 'foe').reduce((n, u) => n + u.maxHp, 0);
  assert.ok(foeHp(risen) > foeHp(fresh) * 1.5, `the day's first wave: ${foeHp(fresh)} health for a fresh save, ${foeHp(risen)} for a risen one`);
});
