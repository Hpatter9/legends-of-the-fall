// FIX-PAID, the hall (docs/notes/fix-paid-hall.md): what a player pays for, raises or collects in the Mentors' Lodge, the Hall of Heroes,
// resting, the hero quests and the Mythics' quests, held to what the game says it gives. Each promise is measured: a save built through
// the sim's own functions, a real run of each mode, a real fighter made from the boost the page builds, and the purse before and after a
// claim. Every loop walks a catalogue (the Lodge's levels, every perk, every trait set, every quest), so a new one is checked too.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ultimateOf } from '../src/sim/abilities';
import { ARMIES, armyXpShare } from '../src/sim/armies';
import { autoDeploy, autoRound } from '../src/sim/autoplay';
import { addUnit, fight, playOut, startBattle, stepBattle, type Boost, type Unit } from '../src/sim/battle';
import { liveXp, paidXp, restedFor } from '../src/sim/fightPay';
import { TIERS } from '../src/sim/tiers';
import { liveOf } from '../src/heroLiveRules';
import { maxLevel, ROOM_BUILDINGS, settleWorks, siteNextCost, siteTop, startSite } from '../src/sim/castle';
import { claimSet, claimSets, HALL, HALL_CAP, HALL_RANK_MAX, HALL_STATS, hallBonus, hallLine, isRested, RESTED_RUNS, RESTED_XP, restedOf, restedXp, SET_TRAITS, setOf, setProgress, setTarget, withoutHall, type HallStat } from '../src/sim/hall';
import { chooseKing, settleKings } from '../src/sim/kingsOwned';
import { CALLINGS, callingOf, LEGACY, legacyBoost, mentoredXp, perkFor, perkLine, PERKS, recall, retire, retired, seats, takeLegacy, whyNotRetire } from '../src/sim/legacy';
import { HERO_KINDS_OF_CALLING } from '../src/sim/legacyData';
import { fightXp, gainXp, levelOfKind, xpFor } from '../src/sim/levels';
import { heroRank, loadMeta, saveMeta, startedMeta, type Meta } from '../src/sim/meta';
import { settleRun, startDaily } from '../src/sim/modes';
import { isMythicQuest, MYTHIC_QUESTS } from '../src/sim/mythicQuests';
import { TRIAL_SHARDS, trialShardsLine } from '../src/sim/mythicEcho';
import { MYTHIC_JOIN_LEVEL } from '../src/sim/mythicProgression';
import { isMythic, MYTHIC_KINDS } from '../src/sim/mythicRules';
import { questBattleById } from '../src/sim/questBattles';
import { QUESTS, type QuestDef } from '../src/sim/questData';
import { rewardOf } from '../src/sim/questPay';
import { battleWon, noteBattleWon, startQuestBattle } from '../src/sim/questRun';
import { handIn, isDone, needOf, objectivesOf } from '../src/sim/quests';
import { rewardWords } from '../src/sim/rewardWords';
import { startRoad } from '../src/sim/road';
import { armyRun, boostOf, finish, startStage, summon, type Owned, type Run } from '../src/sim/run';
import { runKitStats } from '../src/sim/runGear';
import { STARTING_SCHOOLS } from '../src/sim/schools';
import { secretsOf } from '../src/sim/secretHeroes';
import { heroStats } from '../src/sim/talents';
import { PULL_HEROES } from '../src/sim/unlockRules';
import { ALL_HEROES, HEROES, UNITS } from '../src/sim/units';
import { heroRows, setRows, statRows, titlesOf } from '../src/hallRules';
import { rewardRows } from '../src/questCompleteRules';
import { ravens } from '../src/ravenWords';
import { takeRead } from './questHelp';

const T = 1_700_000_000_000;
const DAY = 20261221;
const MAIN = readFileSync('src/main.ts', 'utf8');
/** The first number before a "%" in a line of words, as a share ("+0.45% HP" is 0.0045). */
const share = (words: string): number => Number(/(-?\d+(?:\.\d+)?)%/.exec(words)![1]) / 100;
const near = (a: number, b: number, eps = 1e-9): boolean => Math.abs(a - b) <= eps;
const nm = (k: string): string => UNITS[k]?.name ?? k;

/** The boost the page gives a run's hero (`boostFor` in main.ts): its grade, rank, level and lasting stats, its runes, a mentor's perk. */
function pageBoost(m: Meta, run: Run, h: Owned): Boost {
  return legacyBoost(run.legacy, h.kind, boostOf(h, heroRank(m, h.kind), levelOfKind(m, h.kind), runKitStats(m, run, h.kind, heroStats)));
}
/** As the page does when a run starts (`startRun`): every run keeps the mentors' perks, by the sim's own `takeLegacy`. */
const begin = (m: Meta, run: Run): Run => takeLegacy(m, run);
/** A fighter of a run's own next fight, made from the page's boost. */
const fighter = (m: Meta, run: Run, h: Owned, boost = pageBoost(m, run, h)): Unit => addUnit(startStage(run), h.kind, 0, 0, boost, h.id);

/** A save owning these heroes at these ranks (1 to 4 by shards, 5 and 6 by the two awakened steps), every hero at level 60 so a share of
 *  health is more than the rounding of a point. */
function withRanks(ranks: Record<string, number>, seed = 3): Meta {
  const m = startedMeta(seed);
  const SHARDS = [0, 1, 3, 6, 10];
  for (const k of m.unlocked) m.shards[k] = 0;
  for (const [k, r] of Object.entries(ranks)) {
    if (!m.unlocked.includes(k)) m.unlocked.push(k);
    m.shards[k] = SHARDS[Math.min(4, r)];
    if (r > 4) (m.awakened ??= {})[k] = r - 4;
    assert.equal(heroRank(m, k), r, `${k} at rank ${r}`);
  }
  for (const k of m.unlocked) m.xp[k] = xpFor(60);
  return m;
}

/** A real run of each mode for a save, begun as the page begins it. The quest battle is the first on the list a quest opens and any
 *  hero may fight. */
function runsOf(m: Meta): Record<string, Run> {
  const q = QUESTS.find((x) => x.goal.kind === 'battle' && !isMythicQuest(x) && questBattleById(x.goal.battle) && !questBattleById(x.goal.battle)!.cast.length)!;
  m.quests = { active: [], offers: [{ id: q.id, giver: q.giver, day: DAY }], done: [], day: DAY } as unknown as Meta['quests'];
  assert.ok(takeRead(m, q.id, DAY), `the quest ${q.id} is taken`);
  const battle = (q.goal as { battle: string }).battle;
  const out: Record<string, Run> = {
    army: armyRun(11, ARMIES[0].id, m.party, m.castle),
    daily: startDaily(m, DAY),
    road: startRoad(m.party, m.castle, 5),
    quest: startQuestBattle(m, battle, m.party)!,
  };
  for (const [name, run] of Object.entries(out)) {
    assert.ok(run, `a ${name} run`);
    begin(m, run);
  }
  return out;
}
const hire = (run: Run): Owned => summon(run) ?? run.roster[0];

// ------------------------------------------------------------------------------------------------------------ the Mentors' Lodge

test('the Mentors’ Lodge: each level costs its price once, and gives one more seat a mentor can really take', () => {
  const costs = ROOM_BUILDINGS.hall.costs;
  assert.equal(siteTop('hall'), CALLINGS.length, 'a level for each calling ("one for each calling")');
  const m = startedMeta(21);
  m.crowns = costs.reduce((n, c) => n + c, 0);
  // (a hero of each calling, level 60: the one each new seat is tried with)
  const elders = CALLINGS.map((c) => HERO_KINDS_OF_CALLING(c).find((k) => UNITS[k] && ALL_HEROES.includes(k))!);
  for (const k of elders) {
    if (!m.unlocked.includes(k)) m.unlocked.push(k);
    m.xp[k] = xpFor(LEGACY.RETIRE_LEVEL);
  }
  m.party = m.unlocked.filter((k) => !elders.includes(k)).slice(0, 5);
  assert.match(whyNotRetire(m, elders[0], T) ?? '', /Build the Mentors’ Lodge/, 'no seat before the Lodge stands');
  costs.forEach((cost, i) => {
    const before = m.crowns;
    assert.equal(siteNextCost(m.castle, 'hall'), cost);
    assert.ok(startSite(m, 'hall', T), `level ${i + 1} begun`);
    assert.equal(before - m.crowns, cost, `level ${i + 1} costs ${cost}, once`);
    assert.equal(seats(m), i, 'no seat while it is going up');
    assert.equal(settleWorks(m, m.works!.doneAt), 'hall');
    assert.equal(seats(m), i + 1, `level ${i + 1}: ${i + 1} seats ("one mentor seat a level")`);
    assert.ok(retire(m, elders[i], T), `the ${CALLINGS[i]} seat is taken by ${elders[i]}`);
    assert.ok(retired(m, elders[i]) && !m.party.includes(elders[i]));
    if (i + 1 < costs.length) assert.match(whyNotRetire(m, elders[i + 1], T) ?? '', /Every seat of the Lodge is taken/, 'and no more than that');
  });
  assert.equal(m.crowns, 0, 'the four levels cost their four prices, no more');
  assert.equal(startSite(m, 'hall', T), false, 'nothing to buy at the top');
  assert.equal(m.crowns, 0);
});

test('every mentor’s perk, at each of its three bands, gives an apprentice what its line says, in an army run, the Daily, the Long Road and a quest battle', () => {
  let seen = 0;
  for (const [mentor, perk] of Object.entries(PERKS)) {
    const calling = callingOf(mentor);
    assert.ok(calling && UNITS[mentor], `${mentor} has a calling`);
    const pupil = HERO_KINDS_OF_CALLING(calling!).find((k) => k !== mentor && UNITS[k] && ALL_HEROES.includes(k) && !isMythic(k))!;
    const other = ALL_HEROES.find((k) => callingOf(k) !== calling && !isMythic(k))!;
    LEGACY.BANDS.forEach((level, band) => {
      const m = startedMeta(31);
      for (const k of [mentor, pupil, other]) if (!m.unlocked.includes(k)) m.unlocked.push(k);
      m.party = [mentor, pupil, other];
      m.castle.hall = 1;
      m.xp[mentor] = xpFor(level);
      assert.ok(retire(m, mentor, T), `${mentor} retires at ${level}`);
      const p = perkFor(m, pupil)!;
      const said = share(perkLine(p.perk, p.value));
      assert.ok(near(said, perk.steps[band]), `${mentor} at ${level}: the line says ${said}`);
      assert.doesNotMatch(perkLine(p.perk, p.value), /army|daily|road|quest/i, 'the line names no place: it counts in every run');
      // (the same fighter in each kind of run: the first band in all four, the other bands in an army's, to keep the test short)
      const modes = band === 0 ? runsOf(m) : { army: begin(m, armyRun(7, ARMIES[0].id, m.party, m.castle)) };
      for (const [mode, run] of Object.entries(modes)) {
        const b = startBattle(1, []);
        const h: Owned = { id: 1, kind: pupil, grade: 1 };
        const plain = addUnit(b, pupil, 0, 0, boostOf(h, heroRank(m, pupil), levelOfKind(m, pupil), heroStats(m, pupil)));
        const taught = addUnit(b, pupil, 1, 0, pageBoost(m, run, h));
        const where = `${mode}: ${mentor} (${perk.name}) at ${level} on ${pupil}`;
        if (perk.kind === 'atk') assert.ok(near((taught.power ?? 1) / (plain.power ?? 1), 1 + said), `${where}: attack x${(taught.power ?? 1) / (plain.power ?? 1)}`);
        else assert.equal(taught.power, plain.power, `${where}: no attack`);
        if (perk.kind === 'hp') assert.ok(Math.abs(taught.maxHp - plain.maxHp * (1 + said)) <= 1 && taught.maxHp > plain.maxHp, `${where}: health ${plain.maxHp} to ${taught.maxHp}`);
        else assert.equal(taught.maxHp, plain.maxHp, `${where}: no health`);
        if (perk.kind === 'shield') assert.equal(taught.shield?.hp, Math.round(taught.maxHp * said), `${where}: a shield of ${said} of its health`);
        else assert.equal(taught.shield, undefined, `${where}: no shield`);
        // (and only an apprentice: a hero of another calling in the same run is as it was)
        const o: Owned = { id: 2, kind: other, grade: 1 };
        assert.deepEqual(pageBoost(m, run, o), boostOf(o, heroRank(m, other), levelOfKind(m, other), heroStats(m, other)), `${where}: ${other} is no apprentice`);
      }
      seen++;
    });
  }
  assert.equal(seen, ALL_HEROES.length * LEGACY.BANDS.length, 'every hero, every band');
});

test('a mentor’s perk is every run’s: the page takes it for each run it starts, whatever the mode, and a run keeps the one it began with', () => {
  // (FIX-PAID 2, the owner's call: it was an army run's alone. The page's one place a run begins asks the sim, with no mode in the way)
  assert.match(MAIN, /\n    takeLegacy\(this\.meta, run\);\n    this\.run = run;/);
  assert.doesNotMatch(MAIN, /legacySnapshot/);
  const m = startedMeta(33);
  m.castle.hall = 1;
  m.xp.knight = xpFor(100);
  m.party = [...HEROES];
  assert.ok(retire(m, 'knight', T));
  const runs = runsOf(m);
  for (const mode of ['army', 'daily', 'road', 'quest']) assert.deepEqual(runs[mode].legacy?.samurai, { [PERKS.knight.kind]: PERKS.knight.steps[2] }, `${mode}: the samurai has the knight’s perk at its top band`);
  // (a hero of a quest battle's cast or a run's pool that is not in the party has it too)
  m.party = m.party.filter((k) => k !== 'samurai');
  const run = takeLegacy(m, { pool: ['samurai'] } as { pool: string[]; legacy?: Run['legacy'] });
  assert.ok(run.legacy?.samurai, 'a hero the run can field, outside the party');
  // (the mentor recalled mid-run: the run keeps what it began with, so its fights replay; the next run has none)
  const before = JSON.stringify(runs.road.legacy);
  assert.ok(recall(m, callingOf('knight')!, T));
  assert.equal(JSON.stringify(takeLegacy(m, runs.road).legacy), before, 'a run taken up again keeps its snapshot');
  assert.equal(takeLegacy(m, armyRun(12, ARMIES[0].id, m.party, m.castle)).legacy, undefined, 'a new run after the recall has none');
});

test('an apprentice’s +50% XP arrives while it is below half its mentor’s level, and stops there', () => {
  const m = startedMeta(35);
  m.unlocked.push('cleric');
  m.castle.hall = 1;
  m.xp.knight = xpFor(80);
  assert.ok(retire(m, 'knight', T));
  const paid = (kind: string, level: number): number => {
    m.xp[kind] = xpFor(level);
    const before = m.xp[kind];
    gainXp(m, mentoredXp(m, { [kind]: 100 }));
    return m.xp[kind] - before;
  };
  assert.equal(paid('samurai', 1), 100 * (1 + LEGACY.CATCH_UP), 'the first level');
  assert.equal(paid('samurai', 39), 100 * (1 + LEGACY.CATCH_UP), 'the last level below half of 80');
  assert.equal(paid('samurai', 40), 100, 'at half the mentor’s level it stops');
  assert.equal(paid('cleric', 1), 100, 'another calling is no apprentice');
  // (the page pays the sim's own sum, `paidXp`, which lays this on every mode's fight XP before the rest: held, with the page's two
  // lines, by the XP test below)
});

// ------------------------------------------------------------------------------------------------------------ the Hall of Heroes

/** Collections to measure: one hero of each stat at each rank (first to last), a few together below the caps, and everything owned. */
function collections(): { name: string; m: Meta }[] {
  const out: { name: string; m: Meta }[] = [];
  const first: Record<HallStat, string> = { hp: '', atk: '', crit: '', charge: '' };
  for (const k of ALL_HEROES.filter((x) => UNITS[x])) {
    const s = lendsOf(k);
    if (s && !first[s]) first[s] = k;
  }
  for (let r = 1; r <= HALL_RANK_MAX; r++) out.push({ name: `one of each stat at rank ${r}`, m: withRanks(Object.fromEntries(HALL_STATS.map((s) => [first[s], r]))) });
  out.push({ name: 'the starting five at rank 3', m: withRanks(Object.fromEntries(HEROES.map((k) => [k, 3]))) });
  out.push({ name: 'every hero at the top rank', m: withRanks(Object.fromEntries(ALL_HEROES.filter((k) => UNITS[k]).map((k) => [k, HALL_RANK_MAX]))) });
  return out;
}
/** The stat a hero lends, read from its row's words once it is owned at rank 1. */
function lendsOf(kind: string): HallStat | undefined {
  const row = heroRows(withRanks({ [kind]: 1 }), nm).find((r) => r.kind === kind)!;
  return HALL_STATS.find((s) => row.lends.endsWith(` ${{ hp: 'HP', atk: 'ATK', crit: 'Crit', charge: 'Skill charge' }[s]}`));
}

test('every hero’s row in the Hall says exactly what that hero adds, at every rank', () => {
  for (const kind of ALL_HEROES.filter((k) => UNITS[k])) {
    const stat: HallStat = lendsOf(kind)!;
    assert.ok(stat, `${kind} lends one of the four stats`);
    for (let r = 1; r <= HALL_RANK_MAX; r++) {
      const m = withRanks({ [kind]: r });
      const row = heroRows(m, nm).find((x) => x.kind === kind)!;
      // (what the save's Hall holds with this hero and without it)
      const held: number = hallBonus(m)[stat];
      m.unlocked = m.unlocked.filter((k) => k !== kind);
      const added: number = held - hallBonus(m)[stat];
      assert.ok(near(share(row.lends), added), `${kind} at rank ${r}: "${row.lends}" for ${added}`);
    }
  }
});

test('the Hall’s stated bonus is on every hero’s fighter in an army run, the daily, the Long Road and a quest battle', () => {
  for (const { name, m } of collections()) {
    const said = Object.fromEntries(statRows(m).map((r) => [r.stat, share(r.now)])) as Record<HallStat, number>;
    const head = hallLine(hallBonus(m));
    for (const r of statRows(m)) if (said[r.stat] > 0) assert.ok(head.includes(`${r.now} ${r.name}`), `${name}: the head "${head}" tells ${r.stat} as its row does`);
    for (const [mode, run] of Object.entries(runsOf(m))) {
      const h = hire(run);
      const on = fighter(m, run, h);
      HALL.on = false;
      let off: Unit;
      try {
        off = fighter(m, run, h);
      } finally {
        HALL.on = true;
      }
      const at = `${name}, ${mode}, ${h.kind}`;
      assert.ok(Math.abs(on.maxHp - off.maxHp * (1 + said.hp)) <= 1.1, `${at}: health ${off.maxHp} to ${on.maxHp} for +${said.hp}`);
      if (said.hp * off.maxHp > 3) assert.ok(on.maxHp > off.maxHp, `${at}: the health is there`);
      assert.ok(near((on.power ?? 1) / (off.power ?? 1), 1 + said.atk), `${at}: attack x${(on.power ?? 1) / (off.power ?? 1)} for +${said.atk}`);
      assert.ok(near((on.eq?.crit ?? 0) - (off.eq?.crit ?? 0), said.crit), `${at}: crit +${(on.eq?.crit ?? 0) - (off.eq?.crit ?? 0)} for +${said.crit}`);
      assert.ok(near((on.eq?.charge ?? 0) - (off.eq?.charge ?? 0), said.charge), `${at}: charge +${(on.eq?.charge ?? 0) - (off.eq?.charge ?? 0)} for +${said.charge}`);
    }
  }
  // (the page builds every mode's boost from the same lasting stats: read here so a mode given another path is seen)
  assert.match(MAIN, /private boostFor\(h: Owned\): Boost \{[\s\S]{0,900}runKitStats\(this\.meta, this\.run, h\.kind, heroStats\)/);
});

test('each stat stops at the cap its row tells, with every hero owned at the top rank', () => {
  const m = withRanks(Object.fromEntries(ALL_HEROES.filter((k) => UNITS[k]).map((k) => [k, HALL_RANK_MAX])));
  for (const r of statRows(m)) {
    assert.ok(r.full, `${r.stat} is full`);
    assert.equal(r.now, r.cap, `${r.stat}: ${r.now} of ${r.cap}`);
    assert.ok(near(share(r.cap), HALL_CAP[r.stat]));
  }
  const run = runsOf(m).army;
  const h = hire(run);
  const on = fighter(m, run, h);
  HALL.on = false;
  try {
    const off = fighter(m, run, h);
    assert.ok(near((on.power ?? 1) / (off.power ?? 1), 1 + HALL_CAP.atk), 'the fighter has the cap, no more');
    assert.ok(near((on.eq?.crit ?? 0) - (off.eq?.crit ?? 0), HALL_CAP.crit));
  } finally {
    HALL.on = true;
  }
});

test('a duel’s champion fights without the Hall, as its page says, and the Hall lends nothing before it is built', () => {
  const m = withRanks(Object.fromEntries(ALL_HEROES.filter((k) => UNITS[k]).map((k) => [k, HALL_RANK_MAX])));
  const run = runsOf(m).army;
  const h = hire(run);
  const duel = fighter(m, run, h, withoutHall(m, pageBoost(m, run, h)));
  const full = fighter(m, run, h);
  HALL.on = false;
  let off: Unit;
  try {
    off = fighter(m, run, h);
  } finally {
    HALL.on = true;
  }
  assert.ok(full.maxHp > off.maxHp && (full.power ?? 1) > (off.power ?? 1), 'the Hall was there to take out');
  assert.equal(duel.maxHp, off.maxHp, 'health as with no Hall');
  assert.ok(near(duel.power ?? 1, off.power ?? 1), 'attack as with no Hall');
  assert.ok(near(duel.eq?.crit ?? 0, off.eq?.crit ?? 0) && near(duel.eq?.charge ?? 0, off.eq?.charge ?? 0), 'crit and charge as with no Hall');
  // (the one place a duel is begun passes the champion's boost through `withoutHall`)
  assert.equal(MAIN.split('startDuel(').length - 1, 1, 'one place begins a duel');
  assert.match(MAIN, /startDuel\(this\.run, o, heroId, withoutHall\(this\.meta, this\.boostFor\(h\)\)\)/);
  // (CASTLE-GATES: no Hall of Heroes, no bonus: a save in play has no `gatesOpen`)
  delete m.gatesOpen;
  m.castle.heroHall = 0;
  assert.deepEqual(hallBonus(m), { hp: 0, atk: 0, crit: 0, charge: 0 });
  assert.equal(fighter(m, run, h).maxHp, off.maxHp, 'the fighter has none of it');
  m.castle.heroHall = 1;
  assert.equal(fighter(m, run, h).maxHp, full.maxHp, 'and all of it once the Hall stands');
});

test('every trait set pays what its row says, once, and never again after a save and a load', () => {
  const sets = SET_TRAITS();
  assert.ok(sets.length >= 20);
  for (const t of sets) {
    const all = setOf(t.id);
    const m = startedMeta(41);
    m.unlocked = all.slice(0, -1);
    m.party = m.unlocked.slice(0, 5);
    assert.equal(claimSet(m, t.id), false, `${t.id}: not with one missing`);
    m.unlocked.push(all[all.length - 1]);
    const row = setRows(m, nm).find((r) => r.trait === t.id)!;
    assert.ok(row.done && !row.paid, `${t.id}: its row is ready`);
    const [stonesSaid, crownsSaid] = [/(\d+) ravens?/.exec(row.reward), /(\d+) crowns/.exec(row.reward)].map((x) => Number(x![1]));
    const before = { stones: m.stones ?? 0, crowns: m.crowns };
    assert.ok(claimSet(m, t.id), `${t.id}: claimed`);
    assert.equal((m.stones ?? 0) - before.stones, stonesSaid, `${t.id}: ${row.reward}`);
    assert.equal(m.crowns - before.crowns, crownsSaid, `${t.id}: ${row.reward}`);
    assert.ok(titlesOf(m).includes(row.title), `${t.id}: the title ${row.title}`);
    assert.equal(claimSet(m, t.id), false, `${t.id}: once`);
    // (through the save)
    const kept = new Map<string, string>();
    const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
    saveMeta(m, store as unknown as Storage);
    const back = loadMeta(41, store as unknown as Storage);
    assert.ok(back.hallSets?.includes(t.id), `${t.id}: the save keeps it`);
    const purse = { stones: back.stones ?? 0, crowns: back.crowns };
    assert.equal(claimSet(back, t.id), false, `${t.id}: not again after a load`);
    assert.deepEqual(claimSets(back).filter((id) => id === t.id), [], `${t.id}: nor by the sweep`);
    assert.deepEqual({ stones: back.stones ?? 0, crowns: back.crowns }, purse);
    assert.ok(titlesOf(back).includes(row.title), `${t.id}: the title is kept`);
    assert.ok(setRows(back, nm).find((r) => r.trait === t.id)!.paid, `${t.id}: its row says claimed`);
  }
});

test('the Rookery’s set flag: a hero it marks "Completes" really completes the set, and the count left is the count missing', () => {
  let flags = 0;
  for (const t of SET_TRAITS()) {
    const all = setOf(t.id);
    for (const kind of all.filter((k) => PULL_HEROES.includes(k))) {
      // (the set with only this hero missing)
      const m = startedMeta(43);
      m.unlocked = all.filter((k) => k !== kind);
      const target = setTarget(m, kind);
      assert.ok(target, `${kind} is a target of ${t.id}`);
      assert.equal(target!.left, 1, `${kind}: the last of a set`);
      m.unlocked.push(kind);
      assert.ok(setProgress(m, target!.trait).done, `${kind} completes ${target!.trait}`);
      assert.ok(claimSet(m, target!.trait), `${kind}: and the set can be claimed`);
      // (and with only one other of the set owned: the count on the flag is the heroes missing)
      const few = startedMeta(44);
      few.unlocked = [all.find((k) => k !== kind)!];
      const far = setTarget(few, kind);
      if (far) assert.equal(far.left, setProgress(few, far.trait).missing.length, `${kind}: ${far.left} left of ${far.trait}`);
      flags++;
    }
  }
  assert.ok(flags > 40, `${flags} flags tried`);
});

// ------------------------------------------------------------------------------------------------------------ resting

/** An army run of these heroes, each hired, ended in a lost fight the way the page ends it: who came rested is asked before the settle
 *  (`restedOf`), the run is finished and settled, then the fight's XP is paid. Returns the XP each hero really got for 100. */
function playRun(m: Meta, party: readonly string[], seed: number, opts: { win?: boolean; old?: boolean } = {}): Record<string, number> {
  const run = armyRun(seed, ARMIES[0].id, party, m.castle);
  run.gold = 9999;
  for (let i = 0; i < 60 && party.some((k) => !run.roster.some((h) => h.kind === k)); i++) summon(run);
  const kinds = [...new Set(run.roster.map((h) => h.kind))];
  const came = restedOf(m, kinds);
  finish(run, !!opts.win, opts.win ? 3 : 0);
  assert.equal(!!run.over, !opts.win, 'a lost fight ends the run; a won first wave does not');
  settleRun(m, run, { won: !!opts.win, stage: 1, stars: opts.win ? 3 : 0 });
  const before = { ...m.xp };
  gainXp(m, restedXp(m, Object.fromEntries(kinds.map((k) => [k, 100])), opts.old ? undefined : came));
  // (and the page checks the run in hand again after every raven sent: `settleRun` with no fight)
  for (let i = 0; i < 3; i++) settleRun(m, run, { won: false, stage: run.stage, stars: 0 });
  return Object.fromEntries(kinds.map((k) => [k, (m.xp[k] ?? 0) - (before[k] ?? 0)]));
}

test('a rested hero’s +50% XP arrives in every fight of its next army run, the last one too, and its rest is spent when the run ends', () => {
  const m = startedMeta(51);
  m.unlocked = ['knight', 'samurai', 'archer', 'wizard'];
  m.party = [...m.unlocked];
  for (let i = 0; i < RESTED_RUNS; i++) {
    assert.equal(isRested(m, 'wizard'), false, `not after ${i} runs`);
    assert.equal(m.rest?.wizard ?? 0, i, 'one run sat out is one, however often the finished run is looked at again');
    assert.deepEqual(playRun(m, ['knight', 'samurai'], 60 + i), { knight: 100, samurai: 100 });
  }
  assert.ok(isRested(m, 'wizard') && isRested(m, 'archer'), `rested after ${RESTED_RUNS} army runs sat out`);
  assert.equal(isRested(m, 'knight'), false);
  // (a fight won with the run going on: the bonus, and still rested)
  assert.deepEqual(playRun(m, ['wizard', 'knight'], 70, { win: true }), { wizard: 100 * (1 + RESTED_XP), knight: 100 });
  assert.ok(isRested(m, 'wizard'), 'the run is not over: still rested');
  // (the run's last fight: the bonus too, and then the rest is spent)
  assert.deepEqual(playRun(m, ['wizard', 'knight'], 71), { wizard: 100 * (1 + RESTED_XP), knight: 100 });
  assert.equal(isRested(m, 'wizard'), false, 'spent when the run ends');
  assert.equal(m.rest?.wizard, undefined);
  assert.deepEqual(playRun(m, ['wizard', 'knight'], 72), { wizard: 100, knight: 100 }, 'the next run: no bonus');
  // (the archer has sat out all the while, and stays rested, counted no higher)
  assert.equal(m.rest?.archer, RESTED_RUNS);
  // (why the page asks first: the save asked after the settle of a run's last fight knows of no rest)
  assert.deepEqual(playRun(m, ['archer'], 73, { old: true }), { archer: 100 });
  // (the page's order: who came rested, then the settle, then the XP with that answer)
  const asked = MAIN.indexOf('const cameRested = restedFor(this.meta, run);');
  const settled = MAIN.indexOf('const earned = settleRun(this.meta, run, settled);');
  const paid = MAIN.indexOf('paidXp(this.meta, run, b, cameRested)');
  assert.ok(asked > 0 && asked < settled && settled < paid, 'asked before the settle, paid after it');
});

// ------------------------------------------------------------------------------------------------------------ the XP a fight pays

test('the live stats’ "XP from this fight so far" is what the fight pays: the Library’s, the tier’s, a mentor’s and the rested share in it, in every kind of run', () => {
  // (FIX-PAID 2: it was `fightXp(b)` bare, "before bonuses": lower than what was paid with a Library, on a harder tier, under a mentor
  // or rested. The page's two places now ask the sim's one sum)
  assert.match(MAIN, /xpOf: \(u\) => liveXp\(this\.meta, this\.run, this\.b, u\),/);
  assert.match(MAIN, /const xpPay = paidXp\(this\.meta, run, b, cameRested\);/);
  assert.match(MAIN, /const ups = gainXp\(this\.meta, xpPay\.lasting\);/);
  assert.doesNotMatch(MAIN, /fightXp\(/, 'the page multiplies no XP of its own');
  let cases = 0;
  const seen = { library: 0, tier: 0, mentor: 0, rested: 0 };
  for (const library of [0, maxLevel('library')]) {
    for (const tier of TIERS.map((_, i) => i)) {
      const m = startedMeta(91);
      m.castle.library = library;
      m.castle.hall = 1;
      for (const k of HEROES) m.xp[k] = xpFor(20);
      // (a mentor of the knight's calling at 100: its apprentices at 20 are below half its level, +50%; the wizard came rested)
      const mentor = HERO_KINDS_OF_CALLING(callingOf('knight')!).find((k) => !(HEROES as readonly string[]).includes(k) && UNITS[k] && !isMythic(k))!;
      m.unlocked.push(mentor);
      m.xp[mentor] = xpFor(100);
      m.party = [...HEROES, mentor];
      assert.ok(retire(m, mentor, T));
      m.rest = { wizard: RESTED_RUNS };
      const runs: Record<string, Run> = tier ? { army: begin(m, armyRun(11, ARMIES[0].id, m.party, m.castle, tier)) } : runsOf(m);
      for (const [mode, run] of Object.entries(runs)) {
        run.gold = 9999;
        autoRound(run, m, false);
        const b = startStage(run);
        autoDeploy(b, run, m);
        assert.ok(fight(b), `${mode}: the fight begins`);
        for (let i = 0; i < 40 && b.phase === 'fight'; i++) stepBattle(b);
        const check = (when: string): Record<string, number> => {
          const shown: Record<string, number> = {};
          for (const u of b.units.filter((x) => x.side === 'hero' && x.owner === undefined && !UNITS[x.def].summon)) {
            const live = liveXp(m, run, b, u);
            assert.ok(live, `${mode}: ${u.def} is the save's own hero`);
            const bare = fightXp(b)[u.def];
            // (held to the parts, each from its own rule: the Library's 6% a level, the tier's rate, the army's share, the mentor's and the rest's halves)
            const army = mode === 'army' ? ARMIES[0] : undefined;
            const rate = (1 + 0.06 * library) * TIERS[tier].xp * (army ? armyXpShare(army, tier) : 1);
            const pupil = callingOf(u.def) === callingOf(mentor);
            const rested = mode === 'army' && u.def === 'wizard';
            if (mode !== 'road') {
              const want = bare * rate * (pupil ? 1.5 : 1) * (rested ? 1.5 : 1);
              // (each rule rounds to a whole XP: the fight's at its rate, then each half again)
              assert.ok(Math.abs(live!.fight! - want) <= 0.5 * rate * (pupil ? 1.5 : 1) * (rested ? 1.5 : 1) + 1.5, `${mode} tier ${tier} library ${library} ${when}: ${u.def} shows ${live!.fight}, its parts make ${want.toFixed(1)} (bare ${bare})`);
            }
            if (library) seen.library++;
            if (tier) seen.tier++;
            if (pupil) seen.mentor++;
            if (rested) seen.rested++;
            // (and the panel's own line says that number)
            const note = liveOf(b, u, undefined, undefined, { xp: (x) => liveXp(m, run, b, x) }).notes.find((n) => / XP from this fight/.test(n));
            assert.equal(note, `About +${live!.fight} XP from this fight so far (paid when it ends)`);
            shown[u.def] = live!.fight!;
          }
          return shown;
        };
        check('mid-fight');
        playOut(b);
        // (the fight's end, as the page ends it: what the panel shows now, who came rested, the settle, then the save is paid)
        const shown = check('at the end');
        const came = restedFor(m, run);
        const won = b.phase === 'won';
        finish(run, won, won ? 3 : 0);
        settleRun(m, run, { won, stage: 1, stars: won ? 3 : 0, battle: b });
        const before = { ...m.xp };
        gainXp(m, paidXp(m, run, b, came).lasting);
        for (const [k, n] of Object.entries(shown)) assert.equal((m.xp[k] ?? 0) - (before[k] ?? 0), n, `${mode} tier ${tier} library ${library}: ${k} was shown ${n} and paid ${(m.xp[k] ?? 0) - (before[k] ?? 0)}`);
        assert.ok(Object.keys(shown).length > 0, `${mode}: heroes fought`);
        cases++;
      }
    }
  }
  assert.ok(cases >= 2 * (TIERS.length + 3), `${cases} fights`);
  for (const [k, n] of Object.entries(seen)) assert.ok(n > 0, `a hero with the ${k}'s share was checked`);
});

test('the rest is the armies’: a daily, a road or a quest run neither spends a hero’s rest nor counts as a run sat out', () => {
  const m = startedMeta(53);
  m.rest = { wizard: RESTED_RUNS, archer: 1 };
  for (const [mode, run] of Object.entries(runsOf(m))) {
    if (mode === 'army') continue;
    while (summon(run));
    finish(run, false, 0);
    assert.ok(run.over, `${mode} is over`);
    settleRun(m, run, { won: false, stage: run.stage, stars: 0 });
    assert.deepEqual(m.rest, { wizard: RESTED_RUNS, archer: 1 }, `${mode}: the rest is as it was`);
  }
  // (and the bonus is paid, and the bench marked, in an army run alone)
  // (measured: the same 100 for a rested wizard through the sum the page pays, `paidXp`, is 150 in an army run and 100 in any other)
  for (const [mode, run] of Object.entries(runsOf(m))) {
    const b = startBattle(1, []);
    addUnit(b, 'wizard', 0, 0);
    run.roster.push({ id: 999, kind: 'wizard', grade: 1 });
    const bare = paidXp({ ...m, rest: {} } as Meta, run, b, []).lasting.wizard;
    const got = paidXp(m, run, b).lasting.wizard;
    assert.equal(got, mode === 'army' ? Math.round(bare * (1 + RESTED_XP)) : bare, `${mode}: a rested wizard's ${bare} is ${got}`);
  }
  assert.match(MAIN, /this\.run\.mode\?\.kind === 'army' && isRested\(this\.meta, h\.kind\)\) card\.append\(/);
});

// ------------------------------------------------------------------------------------------------------------ quests' rewards

/** A save with this quest read and its goal met, ready to hand in. `have` adds the hero or king its reward would bring. */
function readyFor(q: QuestDef, have: boolean): Meta {
  const m = startedMeta(61);
  // (a save in play has chosen its first king: one still choosing is never paid a king)
  assert.ok(chooseKing(m, STARTING_SCHOOLS[0]));
  settleKings(m, STARTING_SCHOOLS[0]);
  if (have && q.reward.hero && !m.unlocked.includes(q.reward.hero.kind)) m.unlocked.push(q.reward.hero.kind);
  if (have && q.reward.king && !m.king!.owned!.includes(q.reward.king.id)) m.king!.owned!.push(q.reward.king.id);
  m.quests = { active: [], offers: [{ id: q.id, giver: q.giver, day: DAY }], done: [], day: DAY } as unknown as Meta['quests'];
  assert.ok(takeRead(m, q.id, DAY), q.id);
  const a = m.quests!.active[0];
  objectivesOf(q).forEach((_, i) => {
    if (i === 0) a.progress = needOf(q, 0);
    else (a.more ??= [])[i - 1] = needOf(q, i);
  });
  assert.ok(isDone(a), `${q.id} is done`);
  return m;
}

test('every quest’s hand-in pays what its card lists, no more and no less, and only once (the hero quests and the Mythics’ among them)', () => {
  const bad: string[] = [];
  let claims = 0;
  let heroes = 0;
  for (const q of QUESTS) {
    for (const have of q.reward.hero || q.reward.king ? [false, true] : [false]) {
      const m = readyFor(q, have);
      const r = rewardOf(q);
      const rows = rewardRows(r, m.unlocked, secretsOf(m), !!r.king && !m.king!.owned!.includes(r.king.id));
      const words = rewardWords(r, m);
      const n = (kind: string, ref?: string): number => rows.filter((x) => x.kind === kind && (ref === undefined || x.ref === ref)).reduce((s, x) => s + (x.n ?? 1), 0);
      const was = JSON.parse(JSON.stringify(m)) as Meta;
      assert.ok(handIn(m, q.id, DAY + 1, T), `${q.id} is handed in`);
      const at = `${q.id}${have ? ' (had already)' : ''} "${words}"`;
      const check = (what: string, got: number, said: number): void => {
        if (got !== said) bad.push(`${at}: ${what} ${got}, the card says ${said}`);
      };
      const joinedBy = rows.filter((x) => x.kind === 'shards' && !was.unlocked.includes(x.ref!) && m.unlocked.includes(x.ref!)).length;
      check('crowns', m.crowns - was.crowns, n('crowns'));
      check('ravens', (m.stones ?? 0) - (was.stones ?? 0), n('stones'));
      check('chests', m.stash.length - was.stash.length, n('chest'));
      check('heroes joined', m.unlocked.length - was.unlocked.length - joinedBy, n('hero'));
      check('kings joined', m.king!.owned!.length - was.king!.owned!.length, n('king'));
      const sizes = new Set([...Object.keys(m.tomes ?? {}), ...rows.filter((x) => x.kind === 'tome').map((x) => x.ref!)]);
      for (const size of sizes) check(`${size} tomes`, ((m.tomes ?? {}) as Record<string, number>)[size] ?? 0, (((was.tomes ?? {}) as Record<string, number>)[size] ?? 0) + n('tome', size));
      const traits = new Set([...Object.keys(m.ores ?? {}), ...rows.filter((x) => x.kind === 'ore').map((x) => x.ref!)]);
      for (const trait of traits) check(`${trait} ore`, m.ores?.[trait] ?? 0, (was.ores?.[trait] ?? 0) + n('ore', trait));
      const books = new Set([...Object.keys(m.books ?? {}), ...rows.filter((x) => x.kind === 'book').map((x) => x.ref!)]);
      for (const id of books) check(`book ${id}`, m.books?.[id] ?? 0, (was.books?.[id] ?? 0) + n('book', id));
      for (const x of rows.filter((y) => y.kind === 'shards')) {
        // (oaths to a hero owned raise its count; pleas to one not owned raise its pleas, or bring it in)
        if (was.unlocked.includes(x.ref!)) check(`oaths of ${x.ref}`, (m.shards[x.ref!] ?? 0) - (was.shards[x.ref!] ?? 0), x.n!);
        else if (!m.unlocked.includes(x.ref!)) check(`pleas of ${x.ref}`, (m.unlock?.[x.ref!] ?? 0) - (was.unlock?.[x.ref!] ?? 0), x.n!);
      }
      // (the paper's line tells the same sums as the card's rows)
      // (a sum of a thousand or more is written with its comma, "1,500 crowns": read the figures without it)
      const plain = words.replace(/(\d),(?=\d)/g, '$1');
      if (n('crowns') && !plain.includes(`${n('crowns')} crowns`)) bad.push(`${at}: the paper does not tell ${n('crowns')} crowns`);
      if (n('stones') && !words.includes(ravens(n('stones')))) bad.push(`${at}: the paper does not tell ${ravens(n('stones'))}`);
      // (a hero quest's end: the hero joins once, at the level its kind joins at)
      if (r.hero && !have) {
        heroes++;
        assert.equal(m.unlocked.filter((k) => k === r.hero!.kind).length, 1, `${at}: ${r.hero.kind} joins, once`);
        assert.ok(words.includes(r.hero.tease), `${at}: told by its tease`);
        assert.equal(levelOfKind(m, r.hero.kind), isMythic(r.hero.kind) ? MYTHIC_JOIN_LEVEL : 1, `${at}: its level`);
      }
      const after = JSON.stringify(m);
      assert.equal(handIn(m, q.id, DAY + 1, T), false, `${at}: never twice`);
      assert.equal(JSON.stringify(m), after, `${at}: and nothing moves`);
      claims++;
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(claims >= QUESTS.length && heroes >= 15, `${claims} claims, ${heroes} heroes joined`);
});

test('a Mythic joins from its trial with its whole kit: at the level its ultimate opens, in a real fight', () => {
  assert.equal(MYTHIC_QUESTS.length, MYTHIC_KINDS.length * 3);
  for (const kind of MYTHIC_KINDS) {
    const trial = MYTHIC_QUESTS.find((q) => q.reward.hero?.kind === kind)!;
    const m = readyFor(trial, false);
    assert.ok(handIn(m, trial.id, DAY + 1, T));
    const h: Owned = { id: 1, kind, grade: 1 };
    const b = startBattle(1, []);
    const u = addUnit(b, kind, 0, 0, boostOf(h, heroRank(m, kind), levelOfKind(m, kind), heroStats(m, kind)), 1);
    assert.ok(ultimateOf(u), `${kind}: the ultimate is its own as it joins`);
    // (the gate is real: a level short, it would not be)
    m.xp[kind] = xpFor(MYTHIC_JOIN_LEVEL - 1);
    const young = addUnit(b, kind, 1, 0, boostOf(h, heroRank(m, kind), levelOfKind(m, kind), heroStats(m, kind)), 2);
    assert.equal(ultimateOf(young), undefined, `${kind}: not a level sooner`);
    // (the legend is in no raven's reach: only its quest brings it)
    assert.ok(!PULL_HEROES.includes(kind), `${kind} is never drawn`);
  }
});

test('a Mythic’s trial replayed and won pays the oaths its line tells, through the game’s own settle, once a day', () => {
  for (const kind of MYTHIC_KINDS) {
    const trial = MYTHIC_QUESTS.find((q) => q.reward.hero?.kind === kind)!;
    const battle = (trial.goal as { battle: string }).battle;
    const m = startedMeta(71);
    m.quests = { active: [], offers: [{ id: trial.id, giver: trial.giver, day: DAY }], done: [], day: DAY } as unknown as Meta['quests'];
    assert.ok(takeRead(m, trial.id, DAY));
    // (the first win gives the legend, and no oaths)
    const first = startQuestBattle(m, battle, m.party)!;
    assert.ok(first && first.mode?.kind === 'quest' && !first.mode.practice, `${kind}: the first try is no replay`);
    first.cleared = first.over = true;
    const none: Parameters<typeof settleRun>[2] = { won: true, stage: first.stage, stars: 3, battle: startStage(first), day: DAY };
    settleRun(m, first, none);
    assert.equal(none.trialShards, undefined, `${kind}: nothing for the first win`);
    noteBattleWon(m, first);
    assert.ok(battleWon(m, battle), `${kind}: the trial is won`);
    m.quests!.active[0].progress = 1;
    assert.ok(handIn(m, trial.id, DAY, T), `${kind} joins`);
    assert.ok(m.unlocked.includes(kind));
    // (a replay won)
    const replay = (day: number): number => {
      const run = startQuestBattle(m, battle, m.party)!;
      assert.ok(run.mode?.kind === 'quest' && run.mode.practice, `${kind}: a replay`);
      run.cleared = run.over = true;
      const fight: Parameters<typeof settleRun>[2] = { won: true, stage: run.stage, stars: 3, battle: startStage(run), day };
      const before = m.shards[kind] ?? 0;
      settleRun(m, run, fight);
      const got = (m.shards[kind] ?? 0) - before;
      assert.equal(fight.trialShards?.n ?? 0, got, `${kind}: the line's number is what arrived`);
      if (got) assert.ok(trialShardsLine(nm(kind), got).includes(`${got} renewed oath`));
      return got;
    };
    assert.equal(replay(DAY + 1), TRIAL_SHARDS, `${kind}: a replay won`);
    assert.equal(replay(DAY + 1), 0, `${kind}: once a day`);
    assert.equal(replay(DAY + 2), TRIAL_SHARDS, `${kind}: the next day`);
  }
});
