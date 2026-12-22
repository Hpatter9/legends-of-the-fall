// FIX-LATE-GAME, part 4 (docs/notes/fix-late-game-play.md): the saves the late game is played with, made by the game's own rules and then
// read back through the game's own loader (`loadMeta`), so they are saves the page would keep and open.
//
//   maxedMeta      a save with nothing left to earn: every hero owned at level 100, at the top rank and awakened twice, the shard points
//                  bought and every talent point spent (`autoSpend`), every skill at its top level by use, the castle's buildings at their
//                  tops, the king at his cap with his tree spent, every Eidolon bound, every army's eleven stars and every tier cleared.
//   yearMeta       a player a year in who is not finished: the first sixty-odd heroes at level 60, rank 3, half the castle, the first six
//                  armies' Legendary cleared.
import { ARMIES, type ArmyRecord } from '../../src/sim/armies';
import { BUILDINGS, maxLevel, type BuildingId } from '../../src/sim/castle';
import { unlockAllEidolons } from '../../src/sim/devGrant';
import { KING_AT, KING_CAP } from '../../src/sim/king';
import { enhance, KEYS, learn, PASSIVES, passiveUp, pointsFree, rankUp, takeKey } from '../../src/sim/kingTree';
import { xpFor } from '../../src/sim/levels';
import { loadMeta, startedMeta, type Meta } from '../../src/sim/meta';
import { MAX_AWAKEN, SHARD_CAP } from '../../src/sim/awakenRules';
import { DEFAULT_SCHOOL, SCHOOLS, type SchoolId } from '../../src/sim/schools';
import { MAX_USE, slotKeysOf } from '../../src/sim/skillLevels';
import { buyPoint } from '../../src/sim/talents';
import { autoSpend } from '../../src/sim/talentAuto';
import { MILESTONES, TIERS } from '../../src/sim/tiers';
import { ALL_HEROES } from '../../src/sim/units';

export { ROAD_BOON_IDS } from '../../src/sim/roadBoons';

/** The party the late game is played with (the long-road tools' own). */
export const LATE_PARTY: readonly string[] = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];

/** An army's record with every tier up to `top` cleared `clears` times and all its stars met. */
function armyDone(top: number, clears: number): ArmyRecord {
  const rec: ArmyRecord = { waves: 15, best: 15, won: 15, clears, stars: {}, met: {}, hard: {}, first: 0, chests: [] };
  for (let n = 1; n <= 15; n++) rec.stars[String(n)] = 3;
  let stars = 0;
  for (let t = 0; t <= top; t++) {
    rec.met![String(t)] = (1 << TIERS[t].stars) - 1;
    stars += TIERS[t].stars;
    if (t) rec.hard![String(t)] = { won: 15, clears };
    rec.first! |= 1 << t;
  }
  rec.chests = MILESTONES.filter((n) => n <= stars);
  return rec;
}

/** Spend every king's point in a school: every spell learnt, ranked and enhanced, the passives and a Key Passive, as far as the points go. */
function spendKing(m: Meta, school: SchoolId): void {
  const s = SCHOOLS[school];
  for (const id of s.spells) learn(m, school, id);
  for (let pass = 0; pass < 4 && pointsFree(m, school) > 0; pass++) {
    for (const id of s.spells) rankUp(m, school, id);
    for (const id of s.spells) enhance(m, school, id);
    for (const p of PASSIVES[school] ?? []) passiveUp(m, school, p.id);
    const key = KEYS[school]?.[0];
    if (key) takeKey(m, school, key.id);
  }
}

/** A hero taken as far as a level and a count of shards allow. */
function raise(m: Meta, kind: string, level: number, shards: number, awakened: number, skills: boolean): void {
  if (!m.unlocked.includes(kind)) m.unlocked.push(kind);
  m.xp[kind] = xpFor(level);
  m.shards[kind] = shards;
  if (awakened) (m.awakened ??= {})[kind] = awakened;
  while (buyPoint(m, kind)) {
    /* (the three shard points) */
  }
  autoSpend(m, kind);
  if (skills) for (const key of slotKeysOf(m, kind)) ((m.skillUse ??= {})[kind] ??= {})[key] = MAX_USE;
  (m.ultSeen ??= {})[kind] = 1;
}

/** The parts of a save that say "this player has seen it all": no tutorial, notice or film left to hold a fight. */
function settle(m: Meta, tutorials: readonly string[]): void {
  m.tutorials = [...tutorials];
  m.featuresTold = ['autoMerge', 'autoRunes', 'autoPlace'];
  m.firstSteps = { done: [], ran: true, off: true };
  m.gatesSettled = true;
  m.fastTold = true;
  m.heroesSeen = [...m.unlocked];
  m.armySeen = ARMIES.map((a) => a.id);
  m.runsBegun = 400;
}

/** Read a save back through the game's own loader, as the page would on its next visit. */
export function reread(m: Meta): Meta {
  const raw = JSON.stringify(m);
  return loadMeta(m.seed, { getItem: () => raw });
}

export interface LateOpts {
  /** The waystones claimed and the best road stage (none: the road not walked). */
  road?: { paid: number; best: number };
  tutorials?: readonly string[];
}

export function maxedMeta(seed = 7, opts: LateOpts = {}): Meta {
  const m = startedMeta(seed);
  m.crowns = 2_500_000;
  m.stones = 900;
  for (const id of Object.keys(BUILDINGS) as BuildingId[]) m.castle[id] = maxLevel(id);
  m.chapel = true;
  for (const a of ARMIES) m.armies[a.id] = armyDone(TIERS.length - 1, 40);
  m.king = { ...(m.king ?? { xp: 0 }), xp: KING_AT[KING_CAP], told: KING_CAP, owned: Object.keys(SCHOOLS), quests: true };
  spendKing(m, DEFAULT_SCHOOL);
  for (const kind of ALL_HEROES) raise(m, kind, 100, SHARD_CAP, MAX_AWAKEN, true);
  m.party = [...LATE_PARTY];
  unlockAllEidolons(m);
  m.longRoad = { best: opts.road?.best ?? 0, paid: opts.road?.paid ?? 0, told: true, filmed: true };
  m.bestStage = 60;
  settle(m, opts.tutorials ?? []);
  return m;
}

export function yearMeta(seed = 11, opts: LateOpts = {}): Meta {
  const m = startedMeta(seed);
  m.crowns = 60_000;
  m.stones = 40;
  for (const id of Object.keys(BUILDINGS) as BuildingId[]) m.castle[id] = Math.ceil(maxLevel(id) / 2);
  ARMIES.forEach((a, i) => (m.armies[a.id] = armyDone(i < 6 ? 3 : 1, 12)));
  m.king = { ...(m.king ?? { xp: 0 }), xp: KING_AT[20], told: 20, owned: Object.keys(SCHOOLS).slice(0, 5), quests: true };
  spendKing(m, DEFAULT_SCHOOL);
  for (const kind of ALL_HEROES.slice(0, 44)) raise(m, kind, 60, 6, 0, false);
  for (const kind of LATE_PARTY) raise(m, kind, 60, 6, 0, false);
  m.party = [...LATE_PARTY];
  m.longRoad = { best: opts.road?.best ?? 0, paid: opts.road?.paid ?? 0, told: true, filmed: true };
  settle(m, opts.tutorials ?? []);
  return m;
}
