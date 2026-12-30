import { spellbookOpen } from './spellSlots';
import { winKing } from './kingsOwned';
import { welcomeMythic } from './mythicProgression';
// Quests (batch 1 of the quests and Eidolons design, `docs/notes/quests-summons-design.md`, and batch 1b: repeats, drops, the hundred
// and thirty quests and their givers): the givers' offers, taking one, dropping one, the goals counted after each settled fight, and
// the hand-in that pays. Pure rules: no Pixi, no DOM, no clock: the page passes in the date (yyyymmdd, `todayKey()`), as the daily
// and the auto tickets do.
//
// QUEST-BOARD (the owner's ask, `docs/notes/quest-board.md`; the board's own rules are in `questBoard.ts`):
// - **The waiting pool** (`QuestState.offers`) holds every quest that may go up, in a fixed order: `refreshOffers` adds each quest that
//   has come open (its needs met, the part before it handed in, heroes to do it owned, a repeatable's cooldown run) at the pool's foot,
//   uniques before repeatables and the slots taken in turn (`poolOrder`); nothing is drawn by chance and nothing expires. One slot comes
//   after a fight instead: spoils found on an army's boss (`offerAfterFight`, its own side stream of the run's seed and the wave), also
//   at the pool's foot.
// - **A quest that needs particular heroes** (its goal's riders, or a patron who gives it) is not offered until the player owns heroes
//   who could do it (the owner's rule).
// - **Six papers** are up on the board (`BOARD_SLOTS`), each a quest under way at once (`QuestState.active`). A paper is pinned from the
//   pool's head (`pinQuest`) only as the board is opened (`openBoard`); none can be swapped, rerolled or dropped. A unique quest is done
//   once; a repeatable one (`repeat`) joins the pool again its cooldown after its hand-in.
// - **A paper counts nothing until it has been read** (`readQuest`): the goals count only the fights after that moment, and a quest
//   with days to do it in (`within`) runs them from then.
// - **Goals** are counted by `noteQuests`, called with `checkAchievements` (`settleRun`); losing never
//   takes progress away. A done quest is stamped Complete on the board; its claim (`handIn`) pays and tears the paper down, leaving its
//   place empty until the board is opened again.
//
// The Eidolon chains keep their state beside this in `Meta.quests` (`chains`, `pieces`; their rules are in `eidolonChains.ts`).

import type { AchievementCtx } from './achievements';
import { ARMIES, armyCleared, armyUnlocked, clearedCount, recordOf, waveFoes } from './armies';
import { isBoss, kinSheet } from './foes';
import type { Battle, BattleEvent, Unit } from './battle';
import type { FightStats } from './fightStats';
import { mvpOf } from './fightStats';
import { keyOf, ultimateOf } from './abilities';
import { levelOfKind } from './levels';
import type { Meta } from './meta';
import { matchOf } from './armyWeakness';
import { roadOpen } from './road';
import { Rng, hashSeed, mixSeed } from './rng';
import { isBossRun, livesLeft, partyFalls, tierOfRun, waveArmyOf, type Run } from './run';
import { CLEAR_LOG_MAX, type WaveFacts } from './clearLog';
import { traitsOf } from './traits';
import { UNITS } from './units';
import { grantOres } from './awakenMats';
import { grantTomes } from './tomes';
import { giveShards } from './unlock';
import { grantBook } from './books';
import { isSecret } from './secretHeroes';
import { gotOf, totalOf } from './codex';
import { boundOf } from './warHorn';
import { COMBO_FIELD, COMBOS } from './combos';
import { chestHoldsStones, rewardOf } from './questPay';
import { lengthOf } from './questStars';
import { castOwned, questBattleById } from './questBattles';
import { readChainState, type ChainState } from './eidolonChainData';
import {
  BEST_GOALS,
  GIVERS,
  QUESTS,
  SLOTS,
  SLOT_RULES,
  questById,
  type Cond,
  type FightMode,
  type FoeFamily,
  type Goal,
  type GiverSlot,
  type Need,
  type QuestDef,
  type Reward,
  type StatKey,
  type With,
} from './questData';

/** The side streams: a quest's chest, and the offers a fight turns up. */
const CHEST_SALT = 0x9e5c;
const AFTER_SALT = 0x9e5a;
/** QUEST-BOARD: the papers up on the board at once, every one of them under way (the owner's decision). */
export const BOARD_SLOTS = 6;
/** QUESTS-3: a quest that failed (an old save's: since QUEST-BOARD a quest past its days starts again instead) was back after this many days. */
export const FAIL_COOLDOWN = 3;
/** How likely a boss win turns up spoils (the design). */
export const SPOILS_CHANCE = 1 / 3;

export interface QuestActive {
  id: string;
  /** How far on its goal is (a count). */
  progress: number;
  /** The date it was taken (yyyymmdd). */
  took: number;
  /** QUESTS-3: how far on the objectives after the first are (`QuestDef.goals`), in order. */
  more?: number[];
  /** QUESTS-3: the run a one-run quest is counting in, and the last day a streak counted (yyyymmdd). */
  runId?: number;
  streakDay?: number;
  /** FIX-RULES: a streak whose goal asks an amount a day ("fell 80 foes in the daily, 3 days running"): the day being counted (yyyymmdd)
   *  and how much of the amount it has so far. The day joins the streak only when the amount is met. */
  dayOn?: number;
  dayGot?: number;
  /** QUESTS-3 (Q4): taken since the retune (the quest's present goal); a quest taken before has none and keeps its old goal (`defFor`). */
  v?: 1;
  /** QUEST-BOARD: its paper is up on the board but not yet opened and read; until it is, nothing counts towards it. (A quest under way
   *  from before the board has none: it counts as read.) */
  unread?: true;
}
/** A quest in the waiting pool (QUEST-BOARD: the pool is `QuestState.offers`, in the order its papers will go up). */
export interface QuestOffer {
  id: string;
  giver: string;
  /** The date it joined the pool (yyyymmdd). */
  day: number;
}
/** The quests' lasting state (`Meta.quests`; a save from before has none: nothing begun). */
export interface QuestState {
  /** The quests under way: the papers up on the board (QUEST-BOARD). */
  active: QuestActive[];
  /** The waiting pool, in the order its papers go up (QUEST-BOARD; before it, the board's offers). */
  offers: QuestOffer[];
  /** QUEST-BOARD: the board's six places, each the quest whose paper is pinned there, or null: empty (a paper torn down stays empty
   *  until the board is opened again). A save from before has none: its quests are laid out on load (`readQuests`). */
  board?: (string | null)[];
  /** The quests handed in, oldest first (a repeatable once, moved to the end each time it is handed in again). */
  done: string[];
  /** The quest the player pinned to the Battle tab's chip (else the newest taken shows). */
  tracked?: string;
  /** The date the offers were last drawn. */
  day?: number;
  /** QUEST-DAILY: the date the board was last restocked (`restockBoard` in `questBoard.ts`: its empty places filled from the pool, once a
   *  day). A save from before has none: it restocks on its first opening, and is stamped then. */
  stocked?: number;
  /** QUEST-WAIT: when each of the board's places was emptied by a claim (the device's clock, ms; null: not waiting), by place. The place
   *  takes the pool's next paper once `QUEST_WAIT_MS` has passed (`restockBoard`), or at the day's turn, whichever comes first. A save
   *  from before has none: its empty places refill at the next opening. */
  emptied?: (number | null)[];
  /** How many times each repeatable has been handed in (batch 1b; none before). */
  times?: Record<string, number>;
  /** The date each repeatable was last handed in or dropped: its cooldown runs from it. */
  last?: Record<string, number>;
  /** The date each slot with an `every` last drew an offer. */
  drawn?: Partial<Record<GiverSlot, number>>;
  /** Quest battles (batch 2): how many tries each has been begun (its next seed follows), the ones won (a replay of one is practice),
   *  and the ones whose story has been told (it plays before the first deploy, once). */
  tries?: Record<string, number>;
  won?: string[];
  told?: string[];
  /** The Eidolon chains (EIDOLON-CHAINS, `eidolonChains.ts`): each chain begun, its part and count, and the pieces found. */
  chains?: Record<string, ChainState>;
  pieces?: string[];
  /** QUESTS-3: the quests that failed (their days ran out), by the date they did: back on the board after `FAIL_COOLDOWN` days. */
  failed?: Record<string, number>;
  /** QUEST-COMPLETE: how each quest battle was first won (`noteBattleWon`), for the Quest complete card's recap. A battle won before
   *  the card existed has none: the recap then says only what the save knows (the tries, the cast). */
  how?: Record<string, BattleHow>;
}

/** How a quest battle was won: the heroes who fought (kinds, the one who dealt most first), the battle time of the winning try (ms), the
 *  fights it took (a wave fought again after a heart counts), and which try it was. */
export interface BattleHow {
  heroes: string[];
  ms: number;
  fights: number;
  tries: number;
}

export const blankQuests = (): QuestState => ({ active: [], offers: [], done: [] });
const stateOf = (m: Meta): QuestState => (m.quests ??= blankQuests());

/** A date (yyyymmdd) as a count of days, so offers can be aged across months. */
export const dayNumber = (date: number): number => Math.floor(Date.UTC(Math.floor(date / 10000), (Math.floor(date / 100) % 100) - 1, date % 100) / 86_400_000);

/** FIX-LATE-GAME: the days from a day the save wrote (`then`) to `date`, for a wait counted in days. A day later than `date` can only
 *  have been written while the device's clock was ahead (set forward and put right, or a traveller back over the date line): it counts
 *  as long ago, so the wait is over, and a quest is never held for the months the clock was ahead. */
export const daysSince = (then: number, date: number): number => {
  const d = dayNumber(date) - dayNumber(then);
  return d < 0 ? Infinity : d;
};

/* ------------------------------------------------------------------ who may be offered what */

/** The best level of any hero owned. */
const bestLevel = (m: Meta): number => Math.max(1, ...m.unlocked.map((k) => levelOfKind(m, k)));

/** Whether any army has been cleared on this tier or a harder one. */
const tierCleared = (m: Meta, tier: number): boolean =>
  ARMIES.some((a) => {
    const r = recordOf(m, a.id);
    if (tier <= 0) return r.clears > 0;
    for (let t = tier; t <= 4; t++) if (((r.first ?? 0) >> t) & 1 || (r.hard?.[String(t)]?.clears ?? 0) > 0) return true;
    return false;
  });

export function needMet(m: Meta, n: Need): boolean {
  switch (n.kind) {
    case 'army':
      return armyCleared(m, n.army);
    case 'armies':
      return clearedCount(m) >= n.n;
    case 'level':
      return bestLevel(m) >= n.n;
    case 'tier':
      return tierCleared(m, n.tier);
    case 'mode':
      return roadOpen(m);
    case 'duchess':
      return !!(m.duchessTaps || m.duchessLucky || m.duchessHay);
    case 'spell':
      return !!m.spellbook?.owned.includes(n.id as never);
    case 'spellbook':
      // (FIX-RULES: the Mage Tower opens the spells now, not the Chapel)
      return spellbookOpen(m);
    case 'bestiary':
      return gotOf(m, 'bestiary') >= Math.ceil(totalOf('bestiary') * n.share);
    case 'bound':
      return n.eidolons.every((e) => boundOf(m).includes(e));
    case 'all':
      return n.of.every((x) => needMet(m, x));
    default:
      return true;
  }
}

/** Whether a hero kind fits a rider. */
const fits = (w: With, kind: string): boolean => !!w.heroes?.includes(kind) || !!w.traits?.some((t) => traitsOf(kind).includes(t));

/** The owner's rule: a quest that needs particular heroes (or is a patron's) does not show until the player owns heroes who could do it. */
export function heroesOwnedFor(m: Meta, q: QuestDef): boolean {
  const own = (k: string) => m.unlocked.includes(k);
  const some = (w: With) => m.unlocked.some((k) => fits(w, k));
  if (q.hero && !own(q.hero)) return false;
  for (const goal of objectivesOf(q)) {
    const g = goal as Goal & Cond & { by?: With; combo?: string };
    if (g.with && !some(g.with)) return false;
    if (g.only && !some(g.only)) return false;
    if (g.by && !some(g.by)) return false;
    if (g.all && !g.all.every(own)) return false;
    if (g.kind === 'teamCombo' && g.combo && (COMBOS.find((c) => c.id === g.combo)?.heroes ?? []).filter(own).length < COMBO_FIELD) return false;
    // (QUESTS-3: a quest that asks for exactly n heroes, or for the best to sit out, needs enough heroes to do it)
    if (g.exactly !== undefined && m.unlocked.length < g.exactly) return false;
    if (g.benchBest && m.unlocked.length < 2) return false;
    if (g.without && !m.unlocked.some((k) => !g.without!.includes(k))) return false;
    // (a quest battle's required cast: every slot needs an owned hero, batch 2)
    if (g.kind === 'battle') {
      const qb = questBattleById(g.battle);
      if (!qb || !castOwned(m, qb)) return false;
    }
  }
  return true;
}

const isRepeat = (q: QuestDef): boolean => !!q.repeat;

/** The quest a taken one is counted as: its present goal, or, for one taken before its retune, the goal it was taken with. */
export function defFor(q: QuestDef, a: Pick<QuestActive, 'v'>): QuestDef {
  if (!q.was || a.v) return q;
  const { goals, ordered, oneRun, within, streak, steps, was, ...base } = q;
  void goals, ordered, oneRun, within, streak, steps, was;
  return { ...base, goal: q.was.goal, text: q.was.text };
}
/** The quest a taken one is counted as, by its id. */
export const activeDef = (a: QuestActive): QuestDef | undefined => {
  const q = questById(a.id);
  return q ? defFor(q, a) : undefined;
};

/** A quest's objectives: its goal, then any more (`QuestDef.goals`). */
export const objectivesOf = (q: QuestDef): readonly Goal[] => (q.goals?.length ? [q.goal, ...q.goals] : [q.goal]);
/** How much objective `i` needs: its count (a streak's first objective counts the days in a row). */
export const needOf = (q: QuestDef, i: number): number => (i === 0 && q.streak ? q.streak : objectivesOf(q)[i].n);
/** How far on objective `i` a quest taken is. */
export const countOf = (a: QuestActive, i: number): number => (i === 0 ? a.progress : a.more?.[i - 1] ?? 0);
const setCount = (a: QuestActive, i: number, v: number): void => {
  if (i === 0) a.progress = v;
  else {
    const more = (a.more ??= []);
    for (let j = 0; j < i - 1; j++) more[j] ??= 0;
    more[i - 1] = v;
  }
};
const resetCounts = (a: QuestActive): void => {
  a.progress = 0;
  delete a.more;
  delete a.runId;
  delete a.streakDay;
  delete a.dayOn;
  delete a.dayGot;
};
/** Whether objective `i` of a quest taken is done. */
export const objectiveDone = (a: QuestActive, q: QuestDef, i: number): boolean => countOf(a, i) >= needOf(q, i);
/** Whether a quest is a campaign (its own slot in the log). */
export const isCampaign = (q: QuestDef): boolean => lengthOf(q) === 'campaign';

/** Whether a repeatable's cooldown has run on `date` (a unique, or a date not given, has none to wait). */
export function cooledDown(m: Meta, q: QuestDef, date?: number): boolean {
  const last = m.quests?.last?.[q.id];
  // (FIX-LATE-GAME: a day later than today, written while the device's clock was ahead, holds nothing back: `daysSince`)
  return !q.repeat || !last || date === undefined || daysSince(last, date) >= q.repeat;
}

/** Whether a quest could be offered now: its needs met, the quest before it handed in, heroes to do it owned, and not taken, on offer, done already (a unique) or cooling down (a repeatable). */
export function canOffer(m: Meta, q: QuestDef, date?: number): boolean {
  const s = m.quests;
  if (s && (s.active.some((a) => a.id === q.id) || s.offers.some((o) => o.id === q.id))) return false;
  if (!isRepeat(q) && s?.done.includes(q.id)) return false;
  if (q.after && !s?.done.includes(q.after)) return false;
  // (QUESTS-3: a quest that failed waits out its cooldown)
  const failed = s?.failed?.[q.id];
  if (failed && date !== undefined && daysSince(failed, date) < FAIL_COOLDOWN) return false;
  return needMet(m, q.needs) && heroesOwnedFor(m, q) && cooledDown(m, q, date);
}

export const slotOf = (q: QuestDef): GiverSlot => q.slot ?? GIVERS[q.giver].slot;

/** The after-fight slot (spoils) is not pooled with the rest: a fight turns it up (`offerAfterFight`). */
const pooled = (q: QuestDef): boolean => slotOf(q) !== 'spoils';

/**
 * QUEST-BOARD: the fixed order quests join the waiting pool in: each slot's quests in their own order (the uniques before the
 * repeatables), the slots taken in turn, one quest each, so the papers that go up are of every kind. No chance: the same save always
 * pools the same quests the same way.
 */
export function poolOrder(open: readonly QuestDef[]): QuestDef[] {
  const lines = SLOTS.map((slot) => {
    const mine = open.filter((q) => slotOf(q) === slot);
    return [...mine.filter((q) => !isRepeat(q)), ...mine.filter(isRepeat)];
  });
  const out: QuestDef[] = [];
  for (let i = 0; lines.some((l) => i < l.length); i++) for (const l of lines) if (i < l.length) out.push(l[i]);
  return out;
}

/**
 * The waiting pool brought up to date (QUEST-BOARD; called each day, and as the board is opened): the day's turn of the quests under
 * way (`tickQuests`), any pooled quest that no longer fits taken out (its quest gone, hidden, or its heroes not owned), and every quest
 * that has come open since added at the pool's foot, in `poolOrder`, dated `date`. A chain's next part comes open only when its part
 * before is handed in, and joins at the foot like any other. Returns whether the state changed (the page saves it). Calling it again
 * changes nothing until something new comes open.
 */
export function refreshOffers(m: Meta, date: number, pool: readonly QuestDef[] = QUESTS): boolean {
  const s = stateOf(m);
  let changed = tickQuests(m, date).length > 0;
  const before = s.offers.length;
  s.offers = s.offers.filter((o) => {
    const q = pool.find((d) => d.id === o.id);
    return !!q && heroesOwnedFor(m, q);
  });
  if (s.offers.length !== before) changed = true;
  if (offerTales(m, date, pool)) changed = true;
  if (s.day !== date) {
    s.day = date;
    changed = true;
  }
  return changed;
}

/**
 * Every quest that may be offered now joins the waiting pool at its foot, dated `date`, in `poolOrder` (QUEST-BOARD: the tales, SECRET-HEROES'
 * hero quests, and their parts that follow one another by `after`, join as every other quest does, so one part of a tale is in at a
 * time). Nothing is drawn: no stream is used. Returns whether one joined.
 */
export function offerTales(m: Meta, date: number, pool: readonly QuestDef[] = QUESTS): boolean {
  const s = stateOf(m);
  const open = poolOrder(pool.filter((q) => pooled(q) && canOffer(m, q, date)));
  for (const q of open) s.offers.push({ id: q.id, giver: q.giver, day: date });
  return open.length > 0;
}

/**
 * The offers a settled fight may turn up (the slot drawn `after` a fight): spoils on an army's boss wave won (about one in three). Drawn from the run's seed and the wave on a side stream, so the
 * same fight always finds the same; dated the day the board was last drawn (none before the tavern has been seen). Returns the ids
 * offered.
 */
export function offerAfterFight(m: Meta, f: QuestFight, runSeed: number, stage: number, pool: readonly QuestDef[] = QUESTS): string[] {
  const s = m.quests;
  if (!s?.day || !f.won || !f.boss) return [];
  if (f.mode !== 'army') return [];
  const slot: GiverSlot = 'spoils';
  if (s.offers.filter((o) => slotOf(questById(o.id) ?? QUESTS[0]) === slot).length >= SLOT_RULES[slot].cap) return [];
  const rng = new Rng(mixSeed(m.seed, AFTER_SALT, runSeed, stage, SLOTS.indexOf(slot)));
  if (!rng.chance(SPOILS_CHANCE)) return [];
  const felled = f.bosses ?? [];
  const open = pool.filter((q) => slotOf(q) === slot && canOffer(m, q, s.day) && (!q.from || q.from.some((b) => felled.includes(b))));
  // (a unique quest first, with a share of the finds for the repeatables, as the day's draws once were)
  const uniq = open.filter((d) => !isRepeat(d));
  const reps = open.filter(isRepeat);
  const from = uniq.length && (!reps.length || !rng.chance(0.3)) ? uniq : reps;
  const q = from.length ? rng.pick(from) : undefined;
  if (!q) return [];
  s.offers.push({ id: q.id, giver: q.giver, day: s.day });
  return [q.id];
}

/* ------------------------------------------------------------------ taking, dropping, tracking, handing in */

export type TakeRefusal = 'notOffered' | 'full';
/** Why a quest in the pool cannot be pinned now (null: it can): it is not in the pool, or the board has no empty place. */
export function cannotTake(m: Meta, id: string): TakeRefusal | null {
  const s = m.quests;
  if (!s?.offers.some((o) => o.id === id)) return 'notOffered';
  if (s.active.length >= BOARD_SLOTS) return 'full';
  return null;
}

/** QUEST-BOARD: the board's six places, made to match the papers up (a place whose quest is no longer under way is emptied; a quest under
 *  way without a place takes the first empty one). */
export function boardOf(s: QuestState): (string | null)[] {
  const b = Array.from({ length: BOARD_SLOTS }, (_, i) => s.board?.[i] ?? null).map((id) => (id && s.active.some((a) => a.id === id) ? id : null));
  for (const a of s.active) if (!b.includes(a.id)) {
    const i = b.indexOf(null);
    if (i >= 0) b[i] = a.id;
  }
  s.board = b;
  return b;
}

/**
 * Pin a quest from the waiting pool to the board, in place `at` (else the first empty place): it is under way from now but counts
 * nothing until its paper is read (`readQuest`). False (nothing changes) when it is not in the pool or the board is full. The page pins
 * only as the board is opened (`openBoard` in `questBoard.ts`).
 */
export function takeQuest(m: Meta, id: string, date: number, at?: number): boolean {
  if (cannotTake(m, id)) return false;
  const s = m.quests!;
  const b = boardOf(s);
  const place = at !== undefined && b[at] === null ? at : b.indexOf(null);
  if (place < 0) return false;
  s.offers = s.offers.filter((o) => o.id !== id);
  s.active.push({ id, progress: 0, took: date, v: 1, unread: true });
  b[place] = id;
  if (s.failed) delete s.failed[id];
  return true;
}

/** QUEST-BOARD: read a paper on the board (opened once): from now its goals count, and a quest with days to do it in runs them from
 *  `date`. False when it is not up, or was read already. */
export function readQuest(m: Meta, id: string, date: number): boolean {
  const a = m.quests?.active.find((x) => x.id === id);
  if (!a || !a.unread) return false;
  delete a.unread;
  a.took = date;
  resetCounts(a);
  return true;
}

/** How far a quest is: its count and what it needs. */
export function progressOf(a: QuestActive): { now: number; need: number } {
  const q = activeDef(a);
  if (!q) return { now: Math.min(1, a.progress), need: 1 };
  let now = 0;
  let need = 0;
  objectivesOf(q).forEach((_, i) => {
    now += Math.min(needOf(q, i), countOf(a, i));
    need += needOf(q, i);
  });
  return { now, need };
}
export const isDone = (a: QuestActive): boolean => {
  const q = activeDef(a);
  return q ? objectivesOf(q).every((_, i) => objectiveDone(a, q, i)) : a.progress >= 1;
};

/** The quests whose goal is met, waiting to be handed in. */
export const readyQuests = (m: Meta): string[] => (m.quests?.active ?? []).filter((a) => !a.unread && isDone(a)).map((a) => a.id);

/** How many times a quest has been handed in (a unique: 0 or 1). */
export const timesDone = (m: Meta, id: string): number => m.quests?.times?.[id] ?? (m.quests?.done.includes(id) ? 1 : 0);

/** Pin a quest to the Battle tab's chip (or unpin with undefined). */
export function trackQuest(m: Meta, id: string | undefined): void {
  const s = stateOf(m);
  if (id === undefined || !s.active.some((a) => a.id === id)) delete s.tracked;
  else s.tracked = id;
}

/** The quest the chip shows: the pinned one, else the newest read (none when no paper has been read: an unread one counts nothing). */
export function trackedQuest(m: Meta): QuestActive | undefined {
  const act = (m.quests?.active ?? []).filter((a) => !a.unread);
  return act.find((a) => a.id === m.quests?.tracked) ?? act[act.length - 1];
}

/** The chest a reward pays goes in the stash as a chest of the furthest army open (its contents follow that army), told apart by its seed. */
const CHEST_AT = { bronze: 3, silver: 5, gold: 10 } as const;

/** Pay a reward into the meta (`times` tells a repeatable's chests apart). */
export function payReward(m: Meta, r: Reward, id: string, times = 0, stones = true): void {
  if (r.crowns) m.crowns += r.crowns;
  if (r.stones) m.stones = (m.stones ?? 0) + r.stones;
  if (r.chest) {
    const army = [...ARMIES].reverse().find((a) => armyUnlocked(m, a.id)) ?? ARMIES[0];
    m.stash.push({ army: army.id, at: CHEST_AT[r.chest], tier: 0, seed: mixSeed(m.seed, CHEST_SALT, hashSeed(id), times), tower: true, ...(stones ? {} : { dry: true }) });
  }
  if (r.ores?.length) grantOres(m, r.ores);
  if (r.tomes) grantTomes(m, r.tomes);
  // (QUESTS-1b, the owner's ask: some quests pay a fitting hero's shards: unlock shards if not owned, rank shards if owned; a secret
  // hero's, SECRET-HEROES, are stones until it has joined, since its shards could not be held and its name is not to be shown)
  if (r.shards) {
    if (isSecret(m, r.shards.kind)) m.stones = (m.stones ?? 0) + r.shards.n;
    else giveShards(m, r.shards.kind, r.shards.n);
  }
  // (LOST-TECHNIQUES: a lost technique's book, into the bag)
  if (r.book) grantBook(m, r.book);
  // (KING-FIRST 7: a king's quest's end: the king joins, once; a save that has the king already is paid the other reward)
  if (r.king && !winKing(m, r.king.id)) payReward(m, r.king.instead, `${id}:instead`, times, stones);
  // (SECRET-HEROES: a hero quest's end: its hero joins, at rank 0, once; a save that has it already is paid the other reward)
  if (r.hero) {
    if (m.unlocked.includes(r.hero.kind)) payReward(m, r.hero.instead, `${id}:instead`, times, stones);
    else {
      m.unlocked.push(r.hero.kind);
      welcomeMythic(m, r.hero.kind);
      delete m.unlock?.[r.hero.kind];
    }
  }
}

/** Hand in (claim) a done quest: its reward is paid, its paper torn from the board and it moves to the done list (a repeatable's count
 *  goes up, and its cooldown starts on `date`). False (nothing changes) when it is not up, not read or not done. QUEST-WAIT: `now` (the
 *  device's clock, ms, passed in by the page) is when its place was emptied: the place's wait runs from it. */
export function handIn(m: Meta, id: string, date?: number, now?: number): boolean {
  const s = m.quests;
  const a = s?.active.find((x) => x.id === id);
  const q = questById(id);
  if (!s || !a || !q || a.unread || !isDone(a)) return false;
  // (QUEST-BOARD: its paper is torn down; QUEST-WAIT: its place stays empty until its wait is over, or the day turns)
  const b = boardOf(s);
  if (b.includes(id)) {
    const at = b.indexOf(id);
    b[at] = null;
    const e = (s.emptied = Array.from({ length: BOARD_SLOTS }, (_, i) => s.emptied?.[i] ?? null));
    e[at] = now ?? null;
  }
  s.active = s.active.filter((x) => x !== a);
  const times = timesDone(m, id);
  s.done = s.done.filter((x) => x !== id);
  s.done.push(id);
  if (q.repeat) {
    (s.times ??= {})[id] = times + 1;
    const when = date ?? s.day;
    if (when) (s.last ??= {})[id] = when;
  }
  if (s.tracked === id) delete s.tracked;
  payReward(m, rewardOf(q), id, times, chestHoldsStones(q));
  return true;
}

/** Whether anything waits on the quest board (the Battle tab's gold "!", the war table's bundle): a paper not yet read, or one stamped
 *  Complete to claim. QUEST-DAILY: never an empty place, which fills only as its wait ends or the day turns (QUEST-WAIT); the page restocks
 *  as the home screen is drawn (`restockBoard`), so a paper it pins is up, unread, before anything glows for it. */
export function questsWaiting(m: Meta): boolean {
  const s = m.quests;
  if (!s) return false;
  return s.active.some((a) => a.unread) || readyQuests(m).length > 0;
}

/* ------------------------------------------------------------------ counting the goals */

/** One hero's tallies in a fight (as `fightStats.ts` keeps them). */
export interface QuestStat {
  kind: string;
  dealt: number;
  healed: number;
  taken: number;
  kills: number;
}

/** A settled fight, as the goals read it (built by `questFightOf`). */
export interface QuestFight {
  won: boolean;
  /** The army a run fought (army runs only). */
  army?: string;
  /** Waves won in this settle (1 for a won fight). */
  waves: number;
  /** The fight was a boss wave. */
  boss: boolean;
  /** The hero kinds that fought in it. */
  heroes: readonly string[];
  /** No hero fell. */
  flawless: boolean;
  /** The foe kinds felled. */
  kills: readonly string[];
  /** A counted daily was cleared by this fight. */
  dailyCleared: boolean;
  /** The mode it was fought in. */
  mode?: FightMode;
  /** An army run's tier. */
  tier?: number;
  /** The wave (or floor) it was. */
  stage?: number;
  /** The bosses felled in it. */
  bosses?: readonly string[];
  /** How long it took (seconds). */
  secs?: number;
  /** A hero ended it standing on a quarter of its health or less. */
  lowHp?: boolean;
  /** The heroes of each ultimate fired (one entry an ultimate; from the page's tally of the fight's events). */
  ults?: readonly string[];
  /** The king's spells cast, by id. */
  spells?: readonly string[];
  /** Duo combos set off. */
  duos?: number;
  /** The five-hero combo that went off, if one did. */
  team?: string;
  /** The heroes' tallies (from the page's `FightStats`). */
  stats?: readonly QuestStat[];
  /** The MVP's kind (a won fight with tallies). */
  mvp?: string;
  /** It ended a run cleared (an army's last wave). */
  cleared?: boolean;
  /** The quest battle this fight won (its last wave), if it did. */
  battle?: string;
  /** QUESTS-3: the run this fight was in (its seed), whether the run is over now, the party's falls (what burnt a heart before TEN-LIVES) and the outside help (sellswords, guests) hired in it so far. */
  run?: number;
  runOver?: boolean;
  hearts?: number;
  hires?: number;
  /** LONG-ROAD 3: the heroes fielded of a class the army ahead was weak to. */
  weak?: number;
  /** QUESTS-3: the fielded heroes' levels, and the save's highest-level hero (for a level cap and for benching the best). */
  levels?: Readonly<Record<string, number>>;
  best?: string;
  /** FIX-RULES: the run's waves so far, this one among them (`logWave`): a clear asked for a certain way is held to every one. None for
   *  a run with no record (one saved before the record was kept): its clear is judged by this fight alone, as it was. */
  log?: readonly WaveFacts[];
  /** DUCHESS-EIDOLON: the heroes who fell in it (raised again or not), those standing at its end, and the run's lives left after it. */
  fell?: readonly string[];
  standing?: readonly string[];
  lives?: number;
}

/** The foes of a family (by their look's sheet: every skeleton's sheet is a skeleton's). */
const inFamily = (fam: FoeFamily, def: string): boolean => fam === 'skeletons' && kinSheet(UNITS[def]?.sheet ?? '').startsWith('skeleton') && !isBoss(def);

/** Every foe kind that marches in an army's waves (on Normal). */
const armyFoes = new Map<string, Set<string>>();
function foesOfArmy(id: string): Set<string> {
  let set = armyFoes.get(id);
  if (!set) {
    const a = ARMIES.find((x) => x.id === id);
    set = new Set(a ? a.waves.flatMap((_, i) => waveFoes(a, i + 1)) : []);
    armyFoes.set(id, set);
  }
  return set;
}

/** The ultimates fired in a tick's events: the hero kind of each (a `skill` event whose key is its caster's ultimate). The page keeps these for the fight and passes them to `settleRun`. */
export function ultsIn(events: readonly BattleEvent[], units: readonly Unit[]): string[] {
  const out: string[] = [];
  for (const e of events) {
    if (e.kind !== 'skill') continue;
    const u = units.find((x) => x.id === e.by);
    const ult = u && u.side === 'hero' ? ultimateOf(u) : undefined;
    if (u && ult && keyOf(ult) === e.name) out.push(u.def);
  }
  return out;
}

/** What the page adds to a settled fight: its heroes' tallies, and the ultimates fired. */
export interface FightExtra {
  stats?: FightStats;
  ults?: readonly string[];
}

const modeOf = (k: string | undefined): FightMode | undefined => (k === 'army' || k === 'daily' || k === 'road' ? k : undefined);

/** A settled fight's facts, from what the achievements are checked with (and the page's tallies, when it has them). */
export function questFightOf(c: AchievementCtx, extra: FightExtra = {}): QuestFight {
  const b: Battle | undefined = c.battle;
  const units = b?.units ?? [];
  const heroes = units.filter((u) => u.side === 'hero' && !UNITS[u.def]?.summon);
  const run = c.run;
  const army = run.mode?.kind === 'army' ? run.mode.army : undefined;
  const fixed = waveArmyOf(run);
  const bossFoes = units.filter((u) => u.side === 'foe' && isBoss(u.def));
  const boss = (fixed ? !!fixed.waves[c.stage - 1]?.boss : isBossRun(run, c.stage)) || bossFoes.length > 0;
  const daily = run.mode?.kind === 'daily' && !run.mode.practice;
  const mode = modeOf(run.mode?.kind);
  const stats = extra.stats?.map((s) => ({ kind: s.kind, dealt: s.dealt, healed: s.healed, taken: s.taken, kills: s.kills }));
  const mvp = c.won && extra.stats ? mvpOf(extra.stats)?.kind : undefined;
  const spells = (b?.log ?? []).flatMap((e) => (e.kind === 'spell' ? [e.id as string] : []));
  const duos = (b?.duoCombos ?? []).reduce((n, d) => n + d.triggerCount, 0);
  return {
    won: c.won,
    ...(army ? { army } : {}),
    waves: c.won && b ? 1 : 0,
    boss,
    heroes: heroes.map((u) => u.def),
    // (TEN-LIVES: a hero a life raised fell, though it stands at the end)
    flawless: heroes.length > 0 && heroes.every((u) => u.alive && !u.lifeRises),
    kills: units.filter((u) => u.side === 'foe' && !u.alive).map((u) => u.def),
    dailyCleared: c.won && daily && !!run.cleared,
    ...(mode ? { mode } : {}),
    tier: tierOfRun(run),
    stage: c.stage,
    bosses: bossFoes.filter((u) => !u.alive).map((u) => u.def),
    secs: b ? b.t / 1000 : 0,
    lowHp: c.won && heroes.some((u) => u.alive && u.hp <= u.maxHp / 4),
    ults: extra.ults ?? [],
    spells,
    duos,
    ...(b?.combo?.fired ? { team: b.combo.id } : {}),
    ...(stats ? { stats } : {}),
    ...(mvp ? { mvp } : {}),
    cleared: c.won && !!run.cleared,
    ...(run.mode?.kind === 'quest' && c.won && run.cleared ? { battle: run.mode.quest } : {}),
    run: run.seed,
    runOver: run.over || !!run.cleared,
    // (TEN-LIVES: what a burnt heart was: the whole party down at once, or out of time)
    hearts: partyFalls(run),
    // (QUEST-POSSIBLE: outside help hired, not the party's own heroes put on the board, which every army run buys with Hire)
    hires: run.hired ?? 0,
    levels: Object.fromEntries(heroes.map((u) => [u.def, levelOfKind(c.meta, u.def)])),
    // (LONG-ROAD 3: the heroes fielded of a class the army ahead is weak to, an army's or a road stretch's)
    ...(b?.foeArmy ? { weak: heroes.filter((u) => matchOf(b.foeArmy!, u.def) === 'weak').length } : {}),
    ...(bestHero(c.meta) ? { best: bestHero(c.meta) } : {}),
    fell: heroes.filter((u) => !u.alive || !!u.lifeRises).map((u) => u.def),
    standing: heroes.filter((u) => u.alive).map((u) => u.def),
    lives: livesLeft(run),
  };
}

/** The save's highest-level hero (the first owned among equals): the one `benchBest` keeps out of the fight. */
export function bestHero(m: Meta): string | undefined {
  let best: string | undefined;
  let top = -1;
  for (const k of m.unlocked) {
    const l = levelOfKind(m, k);
    if (l > top) {
      top = l;
      best = k;
    }
  }
  return best;
}

/* ------------------------------------------------------------------ the whole clear (FIX-RULES) */

/**
 * Write a settled fight into its run's record of waves (`Run.clearLog`, `clearLog.ts`) and hand the fight back with the record on it.
 * Army runs and the Long Road only (the modes a clear goal counts). The record begins at the run's first wave and not otherwise: a run
 * under way from before it was kept gets none, and its clear is judged by its last wave as it always was. A wave noted twice is kept
 * once (and a hero's fall in either telling stands).
 */
export function logWave(run: Run, f: QuestFight): QuestFight {
  if (f.mode !== 'army' && f.mode !== 'road') return f;
  const stage = f.stage ?? 0;
  if (!run.clearLog) {
    if (stage !== 1) return f;
    run.clearLog = [];
  }
  const log = run.clearLog;
  const levels = f.heroes.map((k) => f.levels?.[k] ?? 1);
  const e: WaveFacts = {
    s: stage,
    h: [...f.heroes],
    fl: f.flawless,
    ...(f.spells?.length ? { sp: [...new Set(f.spells)] } : {}),
    ...(f.ults?.length ? { ul: f.ults.length } : {}),
    ...(levels.length ? { lv: Math.max(...levels) } : {}),
    ...(f.best && f.heroes.includes(f.best) ? { bi: true as const } : {}),
    ...(f.weak ? { wk: f.weak } : {}),
    ...(f.fell?.length ? { fe: [...new Set(f.fell)] } : {}),
  };
  const last = log[log.length - 1];
  if (last && last.s === stage) log[log.length - 1] = { ...e, fl: e.fl && last.fl, ...(e.fe || last.fe ? { fe: [...new Set([...(last.fe ?? []), ...(e.fe ?? [])])] } : {}) };
  else if (log.length < CLEAR_LOG_MAX) log.push(e);
  return { ...f, log };
}

/** The riders a clear is held to in every one of its waves (the others are of one fight: its time, its boss, its wave, a hero left low;
 *  and `noHeart` and `noHires` are the run's own counts already). */
const pickWhole = (c: Cond): Cond => ({
  ...(c.flawless ? { flawless: true } : {}),
  ...(c.most !== undefined ? { most: c.most } : {}),
  ...(c.exactly !== undefined ? { exactly: c.exactly } : {}),
  ...(c.noSpells ? { noSpells: true } : {}),
  ...(c.spellsOnly ? { spellsOnly: c.spellsOnly } : {}),
  ...(c.noUlts ? { noUlts: true } : {}),
  ...(c.with ? { with: c.with } : {}),
  ...(c.all ? { all: c.all } : {}),
  ...(c.only ? { only: c.only } : {}),
  ...(c.without ? { without: c.without } : {}),
  ...(c.levelCap !== undefined ? { levelCap: c.levelCap } : {}),
  ...(c.benchBest ? { benchBest: true } : {}),
  ...(c.weak !== undefined ? { weak: c.weak } : {}),
});

/** A wave of the record as a fight the riders can read. */
const waveFight = (e: WaveFacts): QuestFight => ({
  won: true,
  waves: 1,
  boss: false,
  heroes: e.h,
  flawless: e.fl,
  kills: [],
  dailyCleared: false,
  spells: e.sp ?? [],
  ults: Array.from({ length: e.ul ?? 0 }, () => ''),
  levels: Object.fromEntries(e.h.map((k) => [k, e.lv ?? 1])),
  // (the best hero fought in it, or a name no hero has: it sat out)
  best: e.bi ? e.h[0] : '-',
  weak: e.wk ?? 0,
});

/** Whether every wave of the run met a clear's riders (true for a run with no record: its last wave is all that can be asked). */
export function wholeMet(c: Cond, f: QuestFight): boolean {
  if (!f.log?.length) return true;
  const whole = pickWhole(c);
  return f.log.every((e) => condMet(whole, waveFight(e)));
}

/** Whether a fight meets a goal's riders. */
export function condMet(c: Cond, f: QuestFight): boolean {
  const h = f.heroes;
  if (c.army && f.army !== c.army) return false;
  if (c.mode && f.mode !== c.mode) return false;
  if (c.tier !== undefined && (f.mode !== 'army' || (f.tier ?? 0) < c.tier)) return false;
  if (c.stage !== undefined && (f.stage ?? 0) < c.stage) return false;
  if (c.with && !h.some((k) => fits(c.with!, k))) return false;
  if (c.all && !c.all.every((k) => h.includes(k))) return false;
  if (c.only && (!h.length || !h.every((k) => fits(c.only!, k)))) return false;
  if (c.most !== undefined && (!h.length || h.length > c.most)) return false;
  if (c.flawless && !f.flawless) return false;
  if (c.quick !== undefined && (!f.won || (f.secs ?? Infinity) > c.quick)) return false;
  if (c.lowHp && !f.lowHp) return false;
  if (c.ultsIn !== undefined && (f.ults?.length ?? 0) < c.ultsIn) return false;
  const spells = f.spells ?? [];
  if (c.spellsOnly && (!spells.length || !spells.every((s) => c.spellsOnly!.includes(s)))) return false;
  if (c.noSpells && spells.length) return false;
  if (c.boss && !c.boss.some((b) => f.bosses?.includes(b))) return false;
  // (QUESTS-3: the new rules, each from a fact the fight already carries)
  if (c.noUlts && (f.ults?.length ?? 0) > 0) return false;
  if (c.noHires && (f.hires ?? 0) > 0) return false;
  if (c.noHeart && (f.hearts ?? 0) > 0) return false;
  if (c.levelCap !== undefined && (!h.length || h.some((k) => (f.levels?.[k] ?? 1) > c.levelCap!))) return false;
  if (c.benchBest && (!h.length || !f.best || h.includes(f.best))) return false;
  if (c.without && h.some((k) => c.without!.includes(k))) return false;
  if (c.exactly !== undefined && h.length !== c.exactly) return false;
  if (c.weak !== undefined && (f.weak ?? 0) < c.weak) return false;
  // (DUCHESS-EIDOLON: her chain's deeds)
  if (c.risen && !risenIn(f)) return false;
  if (c.livesMost !== undefined && (f.lives ?? Infinity) > c.livesMost) return false;
  if (c.together && !(f.standing ?? []).some((k) => (f.log ?? []).every((e) => e.h.includes(k)))) return false;
  if (c.lastOne && (!f.won || f.standing?.length !== 1)) return false;
  return true;
}

/** Whether a hero fought who had already fallen in the run: in an earlier wave of its record, or in this fight and raised again. */
const risenIn = (f: QuestFight): boolean => {
  const before = new Set((f.log ?? []).filter((e) => e.s !== f.stage).flatMap((e) => e.fe ?? []));
  return f.heroes.some((k) => before.has(k) || (!!f.fell?.includes(k) && !!f.standing?.includes(k)));
};

/** The sum of a tally over the heroes who fit `by` (or every hero). */
const tallyOf = (f: QuestFight, stat: StatKey, by?: With): number => (f.stats ?? []).filter((s) => !by || fits(by, s.kind)).reduce((n, s) => n + s[stat], 0);

/** How much one settled fight adds to a goal (for a best goal: the value it reached). */
export function goalGain(g: Goal, f: QuestFight): number {
  switch (g.kind) {
    case 'wavesWon':
      return f.won && condMet(g, f) ? f.waves : 0;
    case 'bossDown':
      return f.won && f.boss && condMet(g, f) ? 1 : 0;
    case 'kills':
      if (!condMet(g, f)) return 0;
      return f.kills.filter((d) => (g.family ? inFamily(g.family, d) : true) && (!g.foes || g.foes.includes(d)) && (!g.ofArmy || foesOfArmy(g.ofArmy).has(d))).length;
    case 'clearDaily':
      return f.dailyCleared ? 1 : 0;
    case 'clearArmy':
      // (FIX-RULES: the clear's riders are asked of every wave of it, `wholeMet`)
      return f.won && f.cleared && f.mode === 'army' && condMet(g, f) && wholeMet(g, f) ? 1 : 0;
    case 'tally':
      return condMet(g, f) ? Math.round(tallyOf(f, g.stat, g.by)) : 0;
    case 'ults':
      return condMet(g, f) ? (f.ults ?? []).filter((k) => !g.by || fits(g.by, k)).length : 0;
    case 'spells':
      return condMet(g, f) ? (f.spells ?? []).filter((s) => !g.spells || g.spells.includes(s)).length : 0;
    case 'duos':
      return condMet(g, f) ? f.duos ?? 0 : 0;
    case 'teamCombo':
      return f.team && (!g.combo || f.team === g.combo) && condMet(g, f) ? 1 : 0;
    case 'mvp':
      return f.won && f.mvp && fits(g.by, f.mvp) && condMet(g, f) ? 1 : 0;
    case 'roadStretch':
      return f.won && f.cleared && f.mode === 'road' && condMet(g, f) && wholeMet(g, f) ? 1 : 0;
    case 'battle':
      return f.won && f.battle === g.battle ? 1 : 0;
  }
}

/**
 * Count a settled fight towards every quest taken. Returns the ids whose goals it completed (for the toast). Pure but for the meta.
 * `date` (yyyymmdd) is the day it settled; it defaults to the day the board was last drawn (the page draws it each day), never the clock.
 * QUESTS-3: every objective counts (`goals`), one after another if `ordered` (an objective counts only once the one before was done
 * before this fight); a `oneRun` quest starts again from nothing when its run changes or ends undone; a `streak` counts a day at a time.
 */
export function noteQuests(m: Meta, f: QuestFight, date: number = m.quests?.day ?? 0): string[] {
  const done: string[] = [];
  for (const a of m.quests?.active ?? []) {
    const q = activeDef(a);
    // (QUEST-BOARD: a paper not yet read counts nothing)
    if (!q || a.unread || isDone(a)) continue;
    if (q.oneRun && f.run !== undefined) {
      if (a.runId !== undefined && a.runId !== f.run) resetCounts(a);
      a.runId = f.run;
    }
    const objs = objectivesOf(q);
    const before = objs.map((_, i) => objectiveDone(a, q, i));
    objs.forEach((g, i) => {
      if (q.ordered && i > 0 && !before[i - 1]) return;
      const add = goalGain(g, f);
      if (!add) return;
      const need = needOf(q, i);
      if (i === 0 && q.streak) {
        // (a streak: one count a day; the days in a row are the progress)
        if (a.streakDay === date) return;
        // (FIX-LATE-GAME: a traveller back over the date line lives a day twice: yesterday by the phone, already counted, neither counts
        // again nor breaks the streak. A day further ahead than that is a clock that was set wrong: the streak starts again below)
        if (a.streakDay && date && dayNumber(date) - dayNumber(a.streakDay) === -1) return;
        // (FIX-RULES: a goal that asks an amount a day counts the day only once the amount is met; what the day has so far is kept)
        if (g.n > 1) {
          const got = (a.dayOn === date ? a.dayGot ?? 0 : 0) + add;
          if (got < g.n) {
            a.dayOn = date;
            a.dayGot = got;
            return;
          }
        }
        delete a.dayOn;
        delete a.dayGot;
        const next = a.streakDay && date && dayNumber(date) - dayNumber(a.streakDay) === 1 ? countOf(a, 0) + 1 : 1;
        a.streakDay = date;
        setCount(a, 0, Math.min(need, next));
        return;
      }
      setCount(a, i, Math.min(need, BEST_GOALS.includes(g.kind) ? Math.max(countOf(a, i), add) : countOf(a, i) + add));
    });
    if (isDone(a)) done.push(a.id);
    else if (q.oneRun && f.runOver) resetCounts(a);
  }
  return done;
}

/**
 * The day's turn of the quests under way (QUESTS-3): a quest with `within` days that has run past them undone starts again (QUEST-BOARD:
 * its paper stays up, as no paper is ever taken down undone; its progress is lost and its days run again from `date`), and a streak whose
 * day was missed starts again. Returns the ids that started again. Called with the pool (`refreshOffers`); `date` is passed in, never read
 * from the clock. A paper not yet read has nothing to lose and is left alone.
 */
export function tickQuests(m: Meta, date: number): string[] {
  const s = m.quests;
  if (!s) return [];
  const failed: string[] = [];
  for (const a of [...s.active]) {
    const q = activeDef(a);
    if (!q || a.unread || isDone(a)) continue;
    // (FIX-LATE-GAME: taken on a day later than today, by a clock that was ahead: its days run from today, never more than it gives)
    if (q.within && dayNumber(a.took) > dayNumber(date)) a.took = date;
    if (q.within && dayNumber(date) - dayNumber(a.took) > q.within) {
      resetCounts(a);
      a.took = date;
      failed.push(a.id);
    } else if (q.streak && a.streakDay && dayNumber(date) - dayNumber(a.streakDay) > 1) {
      a.progress = 0;
      delete a.streakDay;
    }
  }
  return failed;
}

/** The days a quest taken has left (none for a quest without a limit); 0 on its last day. */
export const daysLeft = (a: QuestActive, date: number): number | undefined => {
  const q = activeDef(a);
  return q?.within ? Math.max(0, Math.min(q.within, q.within - (dayNumber(date) - dayNumber(a.took)))) : undefined;
};

/* ------------------------------------------------------------------ the save */

const isDate = (x: unknown): x is number => typeof x === 'number' && /^\d{8}$/.test(String(x));

/** A record of numbers by quest id, read safely (only quests still in the game, only sane numbers). */
function readCounts(raw: unknown, ok: (v: number) => boolean): Record<string, number> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Record<string, number> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) if (questById(id) && typeof v === 'number' && ok(v)) out[id] = v;
  return Object.keys(out).length ? out : undefined;
}

/** A quest battle's tries, read safely (only battles still in the game, whole counts). */
function readBattles(raw: unknown): Record<string, number> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Record<string, number> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) if (questBattleById(id) && typeof v === 'number' && Number.isInteger(v) && v > 0 && v < 1e6) out[id] = v;
  return Object.keys(out).length ? out : undefined;
}

/** A saved quest state, read safely: quests no longer in the game are dropped, counts kept sane. Undefined for a save with none. */
export function readQuests(raw: unknown): QuestState | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<QuestState>;
  const s = blankQuests();
  const seen = new Set<string>();
  // (QUEST-BOARD: a save from before the board has no `board`: its quests taken stay up, at most six, and count as read, so no progress
  // is lost; any more go back to the head of the pool, ahead of its offers, which become the pool)
  const old = !Array.isArray(r.board);
  const back: QuestOffer[] = [];
  for (const a of Array.isArray(r.active) ? r.active : []) {
    const q = a && typeof a.id === 'string' ? questById(a.id) : undefined;
    if (!q || seen.has(q.id)) continue;
    seen.add(q.id);
    if (s.active.length >= BOARD_SLOTS) {
      back.push({ id: q.id, giver: q.giver, day: isDate(a.took) ? a.took : isDate(r.day) ? r.day : 0 });
      continue;
    }
    // (QUESTS-3: a quest taken before its retune has no `v`, and is read as the old goal; one taken since is read as the present)
    const taken = a.v === 1 ? 1 : undefined;
    const d = defFor(q, { v: taken });
    const got: QuestActive = { id: q.id, progress: Math.max(0, Math.min(needOf(d, 0), Math.floor(Number(a.progress) || 0))), took: isDate(a.took) ? a.took : 0, ...(taken ? { v: taken } : {}) };
    // (the other objectives' counts, a one-run quest's run and a streak's last day, each read safely)
    const objs = objectivesOf(d);
    if (objs.length > 1 && Array.isArray(a.more)) {
      const more = objs.slice(1).map((_, j) => Math.max(0, Math.min(needOf(d, j + 1), Math.floor(Number(a.more![j]) || 0))));
      if (more.some((n) => n > 0)) got.more = more;
    }
    if (d.oneRun && typeof a.runId === 'number' && Number.isFinite(a.runId)) got.runId = a.runId;
    if (d.streak && isDate(a.streakDay)) got.streakDay = a.streakDay;
    // (FIX-RULES: a streak's day under way, and how much of its amount it has)
    if (d.streak && isDate(a.dayOn) && typeof a.dayGot === 'number' && Number.isFinite(a.dayGot) && a.dayGot > 0) {
      got.dayOn = a.dayOn;
      got.dayGot = Math.floor(a.dayGot);
    }
    if (!old && a.unread === true) got.unread = true;
    s.active.push(got);
  }
  s.offers.push(...back);
  s.done = [...new Set((Array.isArray(r.done) ? r.done : []).filter((id): id is string => typeof id === 'string' && !!questById(id) && (!seen.has(id) || !!questById(id)?.repeat)))];
  for (const o of Array.isArray(r.offers) ? r.offers : []) {
    const q = o && typeof o.id === 'string' ? questById(o.id) : undefined;
    if (!q || seen.has(q.id) || (!q.repeat && s.done.includes(q.id)) || !isDate(o.day)) continue;
    seen.add(q.id);
    s.offers.push({ id: q.id, giver: q.giver, day: o.day });
  }
  // (QUEST-BOARD: the board's places, each a quest up or empty; a save from before lays its quests out in order)
  if (!old) s.board = (r.board as unknown[]).slice(0, BOARD_SLOTS).map((id) => (typeof id === 'string' && s.active.some((a) => a.id === id) ? id : null));
  boardOf(s);
  if (typeof r.tracked === 'string' && s.active.some((a) => a.id === r.tracked)) s.tracked = r.tracked;
  if (isDate(r.day)) s.day = r.day;
  // (QUEST-DAILY: the day the board was last restocked, kept; missing in a save from before, which restocks on its first opening)
  if (isDate(r.stocked)) s.stocked = r.stocked;
  // (QUEST-WAIT: when each empty place was emptied, kept; a place with a paper up, or a time that is not one, has none)
  if (Array.isArray(r.emptied)) {
    const saved: unknown[] = r.emptied;
    const e = boardOf(s).map((id, at) => {
      const t = saved[at];
      return id === null && typeof t === 'number' && Number.isFinite(t) && t > 0 ? t : null;
    });
    if (e.some((t) => t !== null)) s.emptied = e;
  }
  const times = readCounts(r.times, (v) => Number.isInteger(v) && v > 0 && v < 1e6);
  if (times) s.times = times;
  const last = readCounts(r.last, isDate);
  if (last) s.last = last;
  if (r.drawn && typeof r.drawn === 'object') {
    const drawn: Partial<Record<GiverSlot, number>> = {};
    for (const slot of SLOTS) if (isDate(r.drawn[slot])) drawn[slot] = r.drawn[slot];
    if (Object.keys(drawn).length) s.drawn = drawn;
  }
  // (batch 2's quest battles: tries, those won, stories told; only battles still in the game)
  const tries = readBattles(r.tries);
  if (tries) s.tries = tries;
  for (const k of ['won', 'told'] as const) {
    const ids = [...new Set((Array.isArray(r[k]) ? r[k] : []).filter((id): id is string => typeof id === 'string' && !!questBattleById(id)))];
    if (ids.length) s[k] = ids;
  }
  // (QUEST-COMPLETE: how each battle was won, read safely; only battles still in the game)
  if (r.how && typeof r.how === 'object') {
    const how: Record<string, BattleHow> = {};
    for (const [id, h] of Object.entries(r.how as Record<string, Partial<BattleHow> | null>)) {
      if (!questBattleById(id) || !h || typeof h !== 'object' || !Array.isArray(h.heroes)) continue;
      const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
      how[id] = { heroes: h.heroes.filter((k): k is string => typeof k === 'string').slice(0, 12), ms: num(h.ms), fights: num(h.fights), tries: num(h.tries) };
    }
    if (Object.keys(how).length) s.how = how;
  }
  // (QUESTS-3: the quests that failed, by their date)
  const failedAt = readCounts(r.failed, isDate);
  if (failedAt) s.failed = failedAt;
  // (EIDOLON-CHAINS: the chains begun and the pieces found, read safely)
  Object.assign(s, readChainState(r));
  return s;
}
