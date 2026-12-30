import { mythicFits } from './mythicRules';
// A run, King God Castle style: gold, a stage number and a roster of owned heroes. Gold buys a random hero (grade 1, now and then grade 2)
// (`summon`); two of a kind and grade merge into one of the next grade when the player merges them (`merge.ts`: by hand, or the Auto
// merge button), never on their own; grade 4 is the top. At most four fight, the rest wait on the bench. Stage n meets a band of foes made tougher by n, and every fifth stage a boss (its own band, led by the boss). A win pays gold; a lost
// fight ends the run. Pure rules: no Pixi, no DOM; the summon draws from a side stream of the run's seed.

import { FALL_LIVES, FALL_WAVES, fallStage, isFall, type FallMode } from './theFall';
import { guardedSave, KEEP_KEY, saveAfter } from './saveGuard';
import { FALL_GOLD_FALLS, HEART_LIVES, LIVES } from './lives';
import { roomOpen } from './rooms';
import { heartsLost, marchFx, readOrders, shopShut, skipsWave, type Orders } from './march';
import { keepSummons, keptBoost, type KeptForm, type KeptSummon } from './carry';
import { duchessModeOk, type DuchessWish } from './duchessFight';
import { startBattle, type Battle, type Boost, type Stage } from './battle';
import { AREAS, CLASSIC_AREAS, type Area, type Land } from './board';
import { buildChain, type Section } from './chain';
import { roadSenseNow, type RoadSense } from './landSense';
import { isScenario, planScenario, scenarioForArmy, type ScenarioId } from './scenario';
import { hazardLevel } from './fieldTraps';
import { BOSS_BANDS, FIELD_BANDS } from './foes';
import { armyById, armyIndex, armyWaveBand, landOf, waveBoost, waveFoes, type Army } from './armies';
import { NEMESIS, readRunNemesis, type RunNemesis } from './nemesis';
import { readRunDuel, type RunDuel } from './duel';
import { dailyArmy } from './daily';
import { questArmy, questBattleById } from './questBattles';
import { musterArmy } from './muster';
import { roadArmy, roadFoeArmy, roadPay, roadSeed, roadStage, roadTrapTier, ROAD_MAPS, type RoadMode } from './road';
import { SWARM_HP, themeById, themeFx, themeGoalMet, type DailyTheme } from './dailyThemes';
import { kindsOf } from './traits';
import { bonusGold, heroBoost, manaRate, moveRate, newCastle, towerMana, type Castle } from './castle';
import { rankMult } from './meta';
import { lastingBoost } from './levels';
import { starGold } from './stars';
import { mixSeed, Rng } from './rng';
import { freshHire, hireStep } from './firstHires';
import { drawEvent, eventAfter, RUN_EVENTS, type EventCard } from './events';
import { gearBoost, type Gear, type Slot } from './gear';
import type { EquipStats } from './equipment';
import { newRunes, readRunes, waveGivesRune, type RuneState } from './runes';
import { settleWounds } from './wounds';
import type { RemedyId } from './remedies';
import { findGear, floorRunes, foundLine, lastRuneLet, noteDrop, SOURCE, stow, waveRune, type FoundHome, type RuneDrop } from './runGear';
import { convertRelics, fightRelics, RELIC_BOOK, RELIC_NOTE, RELIC_RENAMES, relicEffects, RELICS, type RelicCtx, type RelicMarks } from './relics';
import { noteGold, type RunRecap } from './runRecap';
import { TIER_PROFICIENCY } from './stats';
import type { RoadState } from './midEvents';
import { TWISTS } from './twists';
import { HEROES, UNITS } from './units';
import { KEPT_RELICS, readLoadout as readKeptLoadout, type KeptLoadout } from './keptRelics';
import { keptLives } from './keptFight';
import { mayFightAgain } from './lastWave';
import { readClearLog, type WaveFacts } from './clearLog';

/** The top grade (rank): 1+1 make 2, 2+2 make 3, 3+3 make 4 (MERGE-TWO; it was three of a kind up to 3). */
export const MAX_GRADE = 4;
/** PARTY-FOUR (docs/notes/party-four.md, the owner's ask): how many heroes a run fields. */
export const SQUAD = 4;
/** The size a new run is given (`SQUAD`; the measuring tool plays fives beside fours, `tools/party-four`). */
export const PARTY = { size: SQUAD };
/** How many a run begun before PARTY-FOUR fields, to its end (`Run.field` unset). */
export const OLD_SQUAD = 5;
/** The Daily's own share of PARTY-FOUR: its four fight this much stronger, for the day's foes were set against five and `FOUR` gives nothing at
 *  level 1. `lift` until their ultimates open, falling to `late` once they all have: the day's foes answer the heroes' power (`dailyScale`), by about 3
 *  before the ultimates and 5.4 with them (`docs/notes/party-four.md`). */
export const DAILY_FOUR = { lift: 1.13, late: 1.04, from: 3, to: 5.4 };
export const dailyLift = (scale = 1): number => DAILY_FOUR.lift + (DAILY_FOUR.late - DAILY_FOUR.lift) * Math.max(0, Math.min(1, (scale - DAILY_FOUR.from) / (DAILY_FOUR.to - DAILY_FOUR.from)));
export const START_GOLD = 70;
export const SUMMON_BASE = 30;
export const SUMMON_STEP = 5;
/** A recycled hero pays back this share of the current Hire price (rounded, at least 1). */
export const RECYCLE_SHARE = 0.5;
/** At most this many heroes wait on the bench (the heroes not chosen for the squad); a Hire that would add an eleventh is refused. */
export const BENCH_MAX = 10;
/** Hp and attack of a hero at each grade (1 to 4), as a multiple of grade 1 (MERGE-TWO, `docs/notes/merge-two.md`). Two of a kind make the
 *  next grade, so grade g holds 2^(g-1) hires (it was three of a kind and 3^(g-1)): the steps are smaller than the old x1.6 a grade so a run
 *  reaches the strength it did at the same gold, and the last step is the biggest, so rank 4 is a prize. Since the skills overhaul's batch 3 a grade
 *  gives health and attack only (the tier skills and the tier 3 discount went, the owner's rule): the steps were [1, 1.3, 1.6, 2.4] while they
 *  came with a better skill, and were raised so a merged party wins about what it won with them (`npm run balance -- --heroes-only
 *  --hero-grade G ...`, docs/notes/skills-1.md). */
export const GRADE_BOOST: readonly number[] = [1, 1.38, 1.85, 3.0];
/** The first grade step (grade 2 over grade 1); a merge's step is at least this. */
export const GRADE_MULT = GRADE_BOOST[1];
/** Hp and attack multiplier of a grade from merging (`GRADE_BOOST`; past the top it keeps the top's). */
export const gradeMult = (grade: number): number => GRADE_BOOST[Math.max(0, Math.min(GRADE_BOOST.length, Math.round(grade)) - 1)];
/** Foes' hp and attack at stage 1, as a share of their stats in `foes.ts`. */
export const FOE_START = 0.55;
/** Foes' hp and attack grow by this share for each stage after the first. */
export const STAGE_GROWTH = 0.2;
export const BOSS_EVERY = 5;
/** Gear drops rise a tier every 8 stages; each army further on drops as if this many stages further. */
const GEAR_STAGES = 6;
/** The stage a run's gear is drawn for at stage n: an army further on drops as if further on (`GEAR_STAGES`), so its shops and finds keep pace. */
export const gearStage = (run: Run, n: number): number => {
  const army = waveArmyOf(run);
  return n + (army ? GEAR_STAGES * Math.max(0, armyIndex(army.id)) : 0);
};
/** A boss is drawn half as big again; its kind (`foes.ts`) carries its own stats and skill. */
export const BOSS: Boost = { size: 1.5 };

export interface Owned {
  /** Never reused, so a placed hero stays itself when others merge away. */
  id: number;
  kind: string;
  grade: number;
  /** The gold paid into this hero: the price of the summon that brought it out, plus what the heroes merged into it paid (`paidOf`). */
  paid?: number;
  /** The gear worn, one piece a slot; it stays for the run (a merge or a recycle hands it back to the pack). */
  gear?: Partial<Record<Slot, Gear>>;
  /** A guest's run XP (its share of the fights' XP, kept on the guest itself: GUEST-HERO, `guest.ts`). */
  xp?: number;
  /** Lasting bumps from a training ground, added to the hero's multipliers. */
  bump?: { hp: number; atk: number };
  /** Skill charge (and an ultimate's charge) kept from the last wave, so a skill half-filled is not lost between waves. */
  charge?: number;
  charge2?: number;
  /** If this hero is a temporary mirror clone, how many floors it remains for. */
  cloneFloors?: number;
  /** Whether this hero is an inverted mirror clone (with snarky quips). */
  inverted?: boolean;
  /** A mirror's clone that stands in for its original on the field (ONE-OF-EACH, the owner's call): the original's roster id. The original
   *  sits out on the bench for the clone's floors and takes its place again when the clone goes (`sitsOut`). Absent in an older save. */
  standsFor?: number;
  /** A guest hero (GUEST-HERO, `guest.ts`): hired at the passing cart for this run only, it fights beside the four, in a place of its own, never
   *  merges or is recycled, earns no lasting XP and leaves when the run ends. Absent in an older save. */
  guest?: boolean;
  /** SUMMON-TIMERS (`carry.ts`): the summons this hero kept standing at the end of the last wave won (each with its share of health and the
   *  ms of its timer left), and the shapes it wore. Put back as the next wave's fight begins if it is fielded; absent in an older save. */
  summons?: KeptSummon[];
  form?: KeptForm[];
}

/** What the next fight carries over from an event: heroes' multipliers, foes' multiplier, a prize for a win. */
export interface Buff {
  hp?: number;
  atk?: number;
  foes?: number;
  gold?: number;
  gear?: Gear;
  /** Move speed multiplier for heroes (e.g. 1.25 for +25% move speed from Wandering Bard). */
  speed?: number;
  /** How many stages/floors this buff lasts (default 1). */
  duration?: number;
  /** A twist (`twists.ts`, by id) the next fight is fought under: a storm, an ambush, a blessing from the road's events (`midEvents.ts`). One fight only. */
  twist?: string;
}

export interface Run {
  seed: number;
  gold: number;
  stage: number;
  /** Summons so far: the price and the draw both follow it. */
  summons: number;
  /** QUEST-POSSIBLE: outside help hired this run: the passing cart's sellsword and guest, and a deserters' captain paid his wages (not the
   *  party's own heroes bought with Hire, `summons`). Optional: a run saved before it has hired none. A quest's "no sellsword hired" reads it. */
  hired?: number;
  /** MAP-SENSE: how the ground of this run's army road is put in order (`landSense.ts`), fixed as the run begins, so a run under way keeps its
   *  road. Optional: a run saved before it walks its road as it was planned. */
  roadSense?: RoadSense;
  /** FIX-RULES: the run's waves as the quests' riders read them, from its first (`clearLog.ts`): a clear asked for a certain way is held
   *  to every one. Optional: a run saved before it has none, and is judged by its last wave as it was. */
  clearLog?: WaveFacts[];
  /** FIRST-HOUR-2 B: a brand-new save's first runs: no copy hired before the band is all held, and the Hire's price rising more slowly
   *  (`firstHires.ts`). Set by the page as such a run begins; any other run has none. */
  easyStart?: boolean;
  roster: Owned[];
  nextId: number;
  /** PARTY-FOUR: how many heroes the run fields, fixed as it began. Unset in a run saved before it, which finishes with its five
   *  (`squadLimit`), at the strength heroes had then (`Stage.oldFive`). */
  field?: number;
  /** Heroes chosen to fight (roster ids), at most `squadLimit`. */
  squad: number[];
  over: boolean;
  /** The stage reached when it ended. */
  best: number;
  /** The hero kinds summons draw from (the party); the starting five when unset. */
  /** SECRET-HEROES: the heroes secret to the save when the run was opened (earned in play, not joined yet); no guest
   *  is drawn from them. Set by the page; a run without it (an old save, the tools) draws from every hero as before. */
  hide?: string[];
  pool?: string[];
  /** DEPTH-BUILD: the march orders the run took (`march.ts`); none is a plain march. */
  orders?: Orders;
  /** DEPTH-BUILD: the Chapel's Last Rites has been spent this run (`chapelRooms.ts`). */
  ritesUsed?: boolean;
  /** DEPTH-BUILD: the bonds' snapshot as the run began (`bonds.ts`: each pair's level, -1 rivals); none is no bonds. */
  bonds?: Record<string, number>;
  /** KEPT-RELICS: the king's relics this run carries, with their ranks, as they were set when it began (`keptRelics.ts`). */
  keptRelics?: KeptLoadout;
  /** FIX-SAVES 2: the tile each hero of the squad was set on at the deploy, by roster id (the page's, for a deploy loaded again to look
   *  as it was left; the fight's rules never read it). */
  spots?: Record<string, [number, number]>;
  /** The Nemesis War (`nemesis.ts`): the nemeses this army run meets, frozen as it began, and the waves they stand in; none is none. */
  nemesis?: RunNemesis;
  /** The Nemesis War, phase 4 (`duel.ts`): the run's one challenge, once a nemesis has made it: whom, and what became of it. */
  duel?: RunDuel;
  /** DEPTH-BUILD: the mentors' perks for the party as the run began (`legacy.ts`); none is none. */
  legacy?: Record<string, { hp?: number; atk?: number; shield?: number }>;
  /** HALL-OF-HEROES (FIX-PAID): this run's end has been counted for the heroes' rest (`noteRest` in `hall.ts`): once a run. */
  restNoted?: true;
  /** The castle's levels when the run began (the fights keep them); none when unset. */
  castle?: Castle;
  /** Relic ids held (`relics.ts`). */
  relics?: string[];
  /** RELICS-2: the run's tally the growing relics read (waves won, elites felled, heroes fallen, the Phoenix's rises); absent until a fight is noted. */
  relicMarks?: RelicMarks;
  /** The relics' catalogue the run was saved with (`RELIC_BOOK`); absent in a save from before RELICS-2, which is converted as it loads. */
  relicBook?: number;
  /** A line for the next prep screen, once (the relics converted); cleared when shown. */
  relicNote?: string;
  /** Gear in the pack, not worn by anyone (a run on the old rules, before RUN-GEAR). */
  items?: Gear[];
  /** RUN-GEAR (`runGear.ts`): a run started since then is on the new rules (it finds runes since SEVEN-SLOT GEAR batch 4). Absent in an
   *  older save, which finishes on the old rules with its simple gear. (Such a run's lasting pieces, `pack` and `worn`, are gone with the
   *  gear, KEPT-RELICS 5: an old save's are no longer read.) */
  real?: true;
  /** SEVEN-SLOT GEAR batch 4: a run started since runes finds runes, not pieces (`runes.ts`): the bag, what each hero kind wears, the next
   *  id. Absent in a run from before, which finishes on its finds. */
  runes?: RuneState;
  /** The trophies a rune run's bosses left (KEPT-RELICS 4: each worth relic shards at the run's end, `settleFinds`). Only the count is read:
   *  a run saved before KEPT-RELICS 5 kept a piece for each. */
  trophies?: unknown[];
  /** SEVEN-SLOT GEAR batch 6 (`wounds.ts`): the heroes standing again at part of their hp after a won wave, by roster id (missing: whole). */
  wounds?: Record<string, number>;
  /** The heroes risen at half after the last wave, for the wave card. */
  risen?: number[];
  /** The remedies taken into this run, by id (`remedies.ts`); unused ones go home at its end. Missing: not yet packed. */
  satchel?: Partial<Record<RemedyId, number>>;
  /** RUN-GEAR: the finds have been brought home (`settleFinds`), and what came, for the result card's Found row. */
  findsHome?: boolean;
  foundHome?: FoundHome;
  /** The next gear id. */
  nextGear?: number;
  /** An event waiting between two fights (`events.ts`). */
  event?: EventCard;
  /** ROAD-BOONS: the Boons offered at a road mid-boss's win, waiting for the pick (`roadBoons.ts`). */
  boons?: string[];
  /** The next fight's boons and curses; cleared when it ends. */
  buff?: Buff;
  /** Lines about what the last win dropped, for the result screen. */
  found?: string[];
  /** RUNE-FLOOR: the runes the last won fight dropped and where each went (`noteDrop`), for the page to show each fall from the foe. */
  dropped?: RuneDrop[];
  /** Which mode the run is (`modes.ts`); an ordinary run has none. */
  mode?: RunMode;
  /** The land every stage is fought in (a daily challenge keeps one); by stage when unset. */
  area?: Area;
  /** Stars won across the run (the daily challenge's score counts them). */
  stars?: number;
  /** An army run's last boss has fallen, or a daily's boss of the day (the run is over, and won). */
  cleared?: boolean;
  /** An army run's tally for its stars (`armyStars.ts`): the battle time so far, heroes lost over the run, heroes lost in the fight with the last boss, and heroes lost in all the boss fights (the mid-bosses too). */
  tally?: { ms: number; lost: number; bossLost: number; bossFell?: number };
  /** LIVES-KEPT (`livesKept.ts`): written into the saved run the moment its fight is lost for good, so a page closed before the result is
   *  settled finds the run ended, not the wave to be fought again. */
  fell?: boolean;
  /** LAST-WAVE RETRY (`lastWave.ts`): an army run as its last wave's deploy opened, for the one more try a loss there may take. */
  lastWave?: Run;
  /** LAST-WAVE RETRY: the last wave is being fought again (once a run). */
  again?: boolean;
  /** LIVES-KEPT: the heroes (by roster id) who had fallen in this wave with no life left to raise them when its page closed: they stand out
   *  of the wave as it is fought again (`sitsOut`), and are back for the next. */
  down?: number[];
  /** LIVES-KEPT: how many of `falls` never paid their Hire, their page having closed before the wave's end: the wave fought again pays its own. */
  fallsUnpaid?: number;
  /** TEN-LIVES (`lives.ts`): the lives spent so far (`LIVES` in all), and how many times the whole party was down at once or the clock
   *  ran out (what a burnt heart was: the stars and quests that ask for "no heart" ask for none). */
  lives?: number;
  falls?: number;
  /** The hearts an older save's run had burnt before there were lives (each cost `HEART_LIVES` of them, and counts as a fall). Never
   *  written now. */
  retries?: number;
  /** The whole run's figures for the recap shown when it ends (`runRecap.ts`). */
  recap?: RunRecap;
  /** A themed daily's goal was met when the boss of the day fell (`dailyThemes.ts`). */
  themeMet?: boolean;
  /** The road's memory for the events between waves (MID-EVENTS, `midEvents.ts`): the kinds seen this run, and debts and favours that come back later. Absent in an older save. */
  road?: RoadState;
}

/** A run that is not an ordinary one: an army's campaign (its stages are the army's waves), today's daily challenge (`practice` for a replay that does not count), the Warchief's Muster, a quest battle or the Long Road. */
export type RunMode = { kind: 'army'; army: string; tier?: number; scenario?: ScenarioId | 'classic'} | MusterMode | { kind: 'daily'; date: number; practice: boolean; scale?: number; theme?: string } | QuestMode | RoadMode | FallMode;
/** The Nemesis War's Warchief's Muster (`muster.ts`): three waves on the warchief's army's land; `chief` is the warchief's id and `base`
 *  his fighter, fixed as it began. */
export type MusterMode = { kind: 'muster'; army: string; tier?: number; chief: number; base: string };
/** A quest battle (`questBattles.ts`): the battle, the heroes of its required cast who came (slot by slot), and `practice` for a
 *  replay of one already won (it pays nothing). */
export type QuestMode = { kind: 'quest'; quest: string; cast: string[]; practice?: boolean };

/** A new run drawing from `party` (the hero kinds its summons and starting heroes come from). */
export function newRun(seed: number, party: readonly string[] = HEROES, castle: Castle = newCastle(), free = 2, gold = START_GOLD): Run {
  const run: Run = { seed, gold: gold + bonusGold(castle), stage: 1, summons: 0, roster: [], nextId: 1, squad: [], field: PARTY.size, over: false, best: 1, pool: [...party], castle: { ...castle }, real: true, runes: newRunes() };
  // (an ordinary run gets) two grade-1 heroes, drawn from the same stream as every summon but free
  // (a second of a kind waits on the bench: one of each hero on the field, ONE-OF-EACH)
  for (let i = 0; i < free; i++) {
    const h = add(run, draw(run), SUMMON_BASE);
    if (canJoin(run, h.id)) run.squad.push(h.id);
  }
  return run;
}

/** A run that begins on an army's big map: its road's ground as the game lays it now, kept with the run. */
export function setRoadSense(run: Run): void {
  const how = roadSenseNow();
  if (how) run.roadSense = how;
}

/** An army run's starting gold: exactly the first two hires (`summonCost` at 0 and 1 summons), and no hero to start with (`docs/notes/menus-unlocks.md`). */
export const ARMY_START_GOLD = SUMMON_BASE + (SUMMON_BASE + SUMMON_STEP);

/** A run that fights an army: from wave 1, with the party and castle as they stand, no hero on the bench and the gold for two hires. */
export function armyRun(seed: number, army: string, party: readonly string[] = HEROES, castle: Castle = newCastle(), tier = 0): Run {
  const run = newRun(seed, party, castle, 0, ARMY_START_GOLD);
  run.mode = tier > 0 ? { kind: 'army', army, tier } : { kind: 'army', army };
  setRoadSense(run);
  return run;
}
/** The difficulty tier an army run is fought on (0 Normal, for any other run too). */
export const tierOfRun = (run: Run): number => (run.mode?.kind === 'army' || run.mode?.kind === 'muster' ? run.mode.tier ?? 0 : 0);

/** The foes' proficiency in a run's fight (the joint rebalance, `Boost.prof`): an army's by its tier (the daily and the quests fight the Normal tier's). */
export const foeProfOf = (run: Run): number => TIER_PROFICIENCY[tierOfRun(run)] ?? TIER_PROFICIENCY[0];

/** Keep each hero's skill charge for the next wave of the run: a hero still standing keeps what it had built up; one that fell, or that sat
 *  out the fight, starts the next one empty. */
export function keepCharges(run: Run, b: Battle): void {
  for (const h of run.roster) {
    const u = b.units.find((x) => x.side === 'hero' && x.tag === h.id);
    // (phase 4: a hero who stood out of a duel keeps what it had)
    if (!u && b.duel) continue;
    const alive = !!u && u.alive;
    h.charge = alive && u.charge > 0 ? u.charge : undefined;
    h.charge2 = alive && (u.charge2 ?? 0) > 0 ? u.charge2 : undefined;
  }
  // (and its summons and shapes, with what is left of their timers: SUMMON-TIMERS)
  keepSummons(run, b);
}

/** Add a finished fight to an army run's tally: its time, the heroes that fell (summoned helpers do not count), and whether this was the last boss. */
export function noteFight(run: Run, b: Battle): void {
  addRelicMarks(run, b);
  // (TEN-LIVES: the lives the fight spent are the run's)
  settleLives(run, b);
  // (TRAIT-PERKS, Pirate I: what the Pirates' kills dropped)
  if (b.perk?.plunder) {
    run.gold += b.perk.plunder;
    noteGold(run, 'earned', b.perk.plunder);
  }
  // (SEVEN-SLOT GEAR batch 6: a won wave's fallen stand again at half, `wounds.ts`)
  settleWounds(run, b);
  const army = waveArmyOf(run);
  if (!army) return;
  // (TEN-LIVES: a hero a life raised fell each time, though it stands at the end)
  const fell = b.units.filter((u) => u.side === 'hero' && !UNITS[u.def].summon).reduce((n, u) => n + (u.alive ? 0 : 1) + (u.lifeRises ?? 0), 0);
  const t = (run.tally ??= { ms: 0, lost: 0, bossLost: 0 });
  t.ms += b.t;
  t.lost += fell;
  if (run.stage >= army.waves.length) t.bossLost = fell;
  if (army.waves[run.stage - 1]?.boss) t.bossFell = (t.bossFell ?? 0) + fell;
  // (a themed daily: the heroes fielded against the boss of the day, for its goal)
  const theme = runTheme(run);
  if (theme && run.stage >= army.waves.length && b.phase === 'won') run.themeMet = themeGoalMet(theme, kindsOf(b.units));
}
/** RELICS-2: a fight's tally added to the run's, for the relics that grow (a win counts as a wave won). Every run keeps it, relics or none. */
export function addRelicMarks(run: { relicMarks?: RelicMarks }, b: Battle): void {
  const t = b.relicTally ?? {};
  const m = (run.relicMarks ??= {});
  if (b.phase === 'won') m.won = (m.won ?? 0) + 1;
  if (t.elites) m.elites = (m.elites ?? 0) + t.elites;
  if (t.fell) m.fallen = (m.fallen ?? 0) + t.fell;
  if (t.rises) m.rises = (m.rises ?? 0) + t.rises;
}
/** What a run's relics read beside their ids: its tally and its purse. */
export const relicCtx = (run: { relicMarks?: RelicMarks; gold?: number }): RelicCtx => ({ marks: run.relicMarks, gold: run.gold });
/** The army a run is fighting, if it is an army run. */
export const armyOfRun = (run: Run): Army | undefined => (run.mode?.kind === 'army' ? armyById(run.mode.army) : undefined);
/** The fixed run of waves a run is fighting: an army's, or a date's daily (`daily.ts`, an army in shape that is in no list and keeps no army record). */
export const waveArmyOf = (run: Run): Army | undefined =>
  run.mode?.kind === 'daily' ? dailyArmy(run.mode.date, runTheme(run)) : run.mode?.kind === 'quest' ? questArmy(run.mode.quest) : run.mode?.kind === 'muster' ? musterArmy(run.mode.army, run.mode.base) : run.mode?.kind === 'road' ? roadArmy(run.mode.leg) : armyOfRun(run);
/** A themed daily run's theme (DAILY-BUILDS: named in its mode when it began), or null for any other run, a daily before the themes among them. */
export const runTheme = (run: Run): DailyTheme | null => (run.mode?.kind === 'daily' ? themeById(run.mode.theme) : null);
/** Whether stage n of the run (its current one by default) has a boss. */
export const isBossRun = (run: Run, stage = run.stage): boolean => {
  if (isFall(run)) return stage === FALL_WAVES;
  const a = waveArmyOf(run);
  return a ? !!a.waves[stage - 1]?.boss : isBossStage(stage);
};
/** How many waves the run's army has (0 for any other run). */
export const wavesOf = (run: Run): number => waveArmyOf(run)?.waves.length ?? 0;

/** How many heroes the run fields: four, or the five it began with (PARTY-FOUR). */
export const squadLimit = (run: Pick<Run, 'field'>): number => run.field ?? OLD_SQUAD;

/** Hire a particular grade-1 hero for `paid` gold; it waits to be merged like any hire. */
export const recruit = (run: Run, kind: string, paid = SUMMON_BASE): Owned => add(run, kind, paid);

const draw = (run: Run): string => {
  const pool = run.pool?.length ? run.pool : HEROES;
  // (FIRST-HOUR-2 B: a new save's first runs draw a kind not yet held, on its own stream; else as ever)
  const fresh = freshHire(run, pool);
  if (fresh) return fresh;
  return pool[new Rng(mixSeed(run.seed, 0x5033, run.nextId)).int(0, pool.length - 1)];
};
/** Count a hand hired from outside the party (QUEST-POSSIBLE): a sellsword, a guest, a deserters' captain. */
export const noteHired = (run: Run): void => void (run.hired = (run.hired ?? 0) + 1);

export const summonCost = (run: Run) => SUMMON_BASE + hireStep(run, SUMMON_STEP) * run.summons;

/** The hero the next Hire would bring: its kind, and its grade (now and then a summon arrives a grade up, from its own side stream so the draws stay as they were). */
const nextHire = (run: Run): { kind: string; grade: number } => ({
  kind: draw(run),
  grade: new Rng(mixSeed(run.seed, 0x1c4b, run.nextId)).chance(luckyChance(run)) ? 2 : 1,
});

/** Whether the bench is at its limit (`BENCH_MAX`). */
export const benchFull = (run: Run): boolean => benched(run).length >= BENCH_MAX;

/** Why a Hire is refused now, if it is: the run is over, gold is short, or the bench is full (nothing merges on its own any more, so the
 *  player merges a pair, recycles a hero or fields one to make room). */
export function hireBlock(run: Run): 'over' | 'gold' | 'bench' | null {
  if (run.over) return 'over';
  if (run.gold < summonCost(run)) return 'gold';
  return benchFull(run) ? 'bench' : null;
}

/** Buy a random hero: grade 1, or now and then grade 2 (`luckyChance`). Returns it, or null when too poor, the bench is full or the run is over. */
export function summon(run: Run): Owned | null {
  if (hireBlock(run)) return null;
  const cost = summonCost(run);
  run.gold -= cost;
  noteGold(run, 'spent', cost);
  run.summons++;
  const { kind, grade } = nextHire(run);
  return add(run, kind, cost, grade);
}

/** The chance a bought summon arrives already at grade 2 (two stars). */
export const LUCKY_SUMMON = 0.05;
/** A run's chance of a grade-2 summon: the base for now; castle buildings or items can add to it later. */
export const luckyChance = (_run: Run): number => LUCKY_SUMMON;

/** Add a hero bought at `paid` gold (grade 1 unless told otherwise). It does not merge: the player merges pairs (`merge.ts`). */
function add(run: Run, kind: string, paid: number, grade = 1): Owned {
  const made: Owned = { id: run.nextId++, kind, grade, paid };
  run.roster.push(made);
  return made;
}

/** The gold paid into a hero. A hero from an older save has no record: it is taken to have cost the base price of a summon for each grade-1 hero in it (two a grade). */
export const paidOf = (h: Owned): number => h.paid ?? SUMMON_BASE * 2 ** (h.grade - 1);
/** The gold recycling a hero pays back: half the Hire price as it stands now, rounded, at least 1 (whatever the hero's grade or cost). */
export const recycleValue = (run: Run): number => Math.max(1, Math.round(summonCost(run) * RECYCLE_SHARE));

/** Recycle a hero for gold: it leaves the roster and the squad, its gear goes back to the pack, and `recycleValue` is paid. The price of the next summon does not
 *  change, so this is no way to reroll for free. Returns the gold paid, or null when the hero is unknown, the run is over, or it is the last hero. */
export function recycle(run: Run, heroId: number): number | null {
  const h = heroOf(run, heroId);
  // (a guest is not the party's to sell: GUEST-HERO)
  if (!h || h.guest || run.over || run.roster.length <= 1) return null;
  // (LIVES-KEPT: nor the last who can fight, while the others are down)
  if (!isDown(run, heroId) && run.down?.length && !run.roster.some((x) => x.id !== heroId && !isDown(run, x.id))) return null;
  // (a quest battle's required hero is not recycled while it is the last of its kind: it must fight)
  if (isCastHero(run, h)) return null;
  const gold = recycleValue(run);
  for (const g of Object.values(h.gear ?? {})) (run.items ??= []).push(g);
  run.roster = run.roster.filter((x) => x.id !== heroId);
  run.squad = run.squad.filter((id) => id !== heroId);
  run.gold += gold;
  noteGold(run, 'earned', gold);
  return gold;
}

/** Whether a hero is the last of its kind among a quest battle's required cast (it cannot be recycled). */
export const isCastHero = (run: Run, h: Owned): boolean => run.mode?.kind === 'quest' && run.mode.cast.includes(h.kind) && run.roster.filter((x) => x.kind === h.kind).length <= 1;

/** TEN-LIVES: whether a run has lives at all (every run in the game has: the old climbs that failed their own way are gone). */
export const hasLives = (_run: Run): boolean => true;
/** The lives a run starts with: `LIVES`, less a cursed march's price. */
// (KEPT-RELICS: and the Marrow Chalice's)
// (FIX-PAID: but not in a quest battle fought with no lives, `noHearts`: its ten are spent as it begins (`startQuestBattle`), and the
// Chalice's one to three on top were lives left to a battle whose paper says "No lives")
export const livesMax = (run: Run): number => run.mode?.kind === 'fall' ? FALL_LIVES : Math.max(0, LIVES + (noLives(run) ? 0 : keptLives(run.keptRelics)) - heartsLost(run.orders) * HEART_LIVES);
/** Whether the run is a quest battle with no lives (`questRules.ts` `noHearts`). */
const noLives = (run: Run): boolean => run.mode?.kind === 'quest' && !!questBattleById(run.mode.quest)?.rules?.noHearts;
/** The lives a run has spent: its own count, and `HEART_LIVES` for each heart an older save's run had burnt. */
export const livesSpent = (run: Run): number => (run.lives ?? 0) + (run.retries ?? 0) * HEART_LIVES;
/** The lives left in the run (none in a run without them). */
/** (FIX-RULES: whole lives. A run saved while the Marrow Chalice gave half a life may hold a half spent; it is counted as spent.) */
export const livesLeft = (run: Run): number => (hasLives(run) ? Math.floor(Math.max(0, livesMax(run) - livesSpent(run))) : 0);
/** How many times the run's whole party fell at once or ran out of time (an older save's burnt hearts among them). */
export const partyFalls = (run: Run): number => (run.falls ?? 0) + (run.retries ?? 0);
/** The gold a party's fall pays to help it on, as a burnt heart did: one Hire at the price it stands at. */
export const retryGold = (run: Run): number => summonCost(run);
/** Take lives from the run (a road event's price) or give some back (negative): never below none spent, never past the run's all. */
export function spendLives(run: Run, n: number): void {
  const old = (run.retries ?? 0) * HEART_LIVES;
  run.lives = Math.max(-old, Math.min(livesMax(run) - old, (run.lives ?? 0) + n));
}
/** Write a fight's lives back to the run: the lives it spent, its party falls (the run's first two each pay `retryGold`, for after the wave). Safe to call as often as the page likes: only what is new since the last call
 *  counts. Returns the gold paid. */
export function settleLives(run: Run, b: Battle): number {
  const l = b.lives;
  if (!l) return 0;
  const n = (l.noted ??= { spent: 0, falls: 0 });
  const falls = l.falls - n.falls;
  // (LAST RITES comes once a run)
  if (l.rite === false) run.ritesUsed = true;
  if (l.spent > n.spent) run.lives = (run.lives ?? 0) + l.spent - n.spent;
  let gold = 0;
  // (only the run's first `FALL_GOLD_FALLS` falls pay, as its two hearts did)
  for (let i = 0; i < falls; i++) if (partyFalls(run) - (run.fallsUnpaid ?? 0) + i < FALL_GOLD_FALLS) gold += retryGold(run);
  if (falls) run.falls = (run.falls ?? 0) + falls;
  if (gold) {
    run.gold += gold;
    noteGold(run, 'earned', gold);
  }
  n.spent = l.spent;
  n.falls = l.falls;
  return gold;
}

export const heroOf = (run: Run, id: number) => run.roster.find((h) => h.id === id);
/** Whether a roster hero is a cursed mirror's clone: a guest for a few floors, never counted as one of the party's own (room, hires' catch-up XP). */
export const isClone = (h: Owned): boolean => h.cloneFloors !== undefined;
/** The party's own heroes: the roster without a mirror's clone or a guest (GUEST-HERO). */
export const ownHeroes = (run: Run): Owned[] => run.roster.filter((h) => !isClone(h) && !h.guest);
export const benched = (run: Run) => run.roster.filter((h) => !run.squad.includes(h.id));

/** Hp and attack multipliers of a grade, times the hero kind's rank (from its shards) and its level (from its XP). Every hero kind is alike here: what sets one apart is its own stats and skill. */
export const gradeBoost = (grade: number, rank = 0, level = 1): Boost => {
  const k = gradeMult(grade) * rankMult(rank);
  const lv = lastingBoost(level);
  // (the rank also gives score steps: `statPower.ts`, read by `addUnit`)
  return { hp: k * lv.hp, atk: k * lv.atk, grade, level, ...(rank > 0 ? { rank } : {}) };
};
/** A roster hero's whole boost: grade and rank, its gear, its training bumps, and what the kind brings beyond its stats (`equip`: its talents, awakening, books and runes; none when it has none). */
export function boostOf(h: Owned, rank = 0, level = 1, equip?: EquipStats): Boost {
  const base = gradeBoost(h.grade, rank, level);
  const g = gearBoost(h.gear);
  return { ...base, hp: base.hp! * g.hp! + (h.bump?.hp ?? 0), atk: base.atk! * g.atk! + (h.bump?.atk ?? 0), ...(equip ? { equip } : {}), ...(h.charge ? { charge: h.charge } : {}), ...(h.charge2 ? { charge2: h.charge2 } : {}), ...keptBoost(h) };
}

/** Give a hero a piece of gear from the pack (the piece it replaces goes back). False when it isn't in the pack. */
export function equip(run: Run, heroId: number, gearId: number): boolean {
  const h = heroOf(run, heroId);
  const i = run.items?.findIndex((g) => g.id === gearId) ?? -1;
  if (!h || i < 0) return false;
  const [g] = run.items!.splice(i, 1);
  const old = h.gear?.[g.slot];
  if (old) run.items!.push(old);
  h.gear = { ...h.gear, [g.slot]: g };
  return true;
}

/** Take a hero's gear in a slot back to the pack. */
export function unequip(run: Run, heroId: number, slot: Slot): boolean {
  const h = heroOf(run, heroId);
  const g = h?.gear?.[slot];
  if (!h || !g) return false;
  (run.items ??= []).push(g);
  delete h.gear![slot];
  return true;
}

export const isBossStage = (stage: number) => stage % BOSS_EVERY === 0;
/** The band stage n meets: a boss band on a boss stage, else the next field band in turn (boss stages skipped). */
export const bandFor = (stage: number) => {
  if (isBossStage(stage)) return BOSS_BANDS[(stage / BOSS_EVERY - 1) % BOSS_BANDS.length];
  const fieldsBefore = stage - 1 - Math.floor((stage - 1) / BOSS_EVERY);
  return FIELD_BANDS[fieldsBefore % FIELD_BANDS.length];
};
/** The land stage n is fought in: each area for `AREA_STAGES` stages in turn, then round again. */
export const AREA_STAGES = 5;
export const areaFor = (stage: number): Area => CLASSIC_AREAS[Math.floor((stage - 1) / AREA_STAGES) % CLASSIC_AREAS.length];
/** How the foes of stage n are boosted. */
export function stageBoost(stage: number): Stage {
  const k = FOE_START * (1 + STAGE_GROWTH * (stage - 1));
  return { foes: { hp: k, atk: k }, boss: isBossStage(stage) ? BOSS : undefined };
}
/** Gold a win on stage n pays. */
export const reward = (stage: number) => 20 + 6 * stage + (isBossStage(stage) ? 30 : 0);

/** The fight board a wave is fought on: the seed of its own, as it has always been. */
export const boardSeedOf = (run: Run, stage: number): number => mixSeed(fightSeedOf(run), 0x57a6e, stage);
/** The seed a run's fights, boards and long map are drawn from: the run's own, or (LONG-ROAD) the road's own for its stretch, the same for every
 *  player; the run's hires stay on the run's own seed. */
export const fightSeedOf = (run: Run): number => (run.mode?.kind === 'road' ? roadSeed(run.mode.leg) : run.seed);

const chains = new Map<string, Section[]>();
/** An army run's long map: one section for each wave, joined edge to edge (`chain.ts`). Worked out from the run's seed alone, so a saved run rebuilds it; null for any other run. */
export function chainOf(run: Run): Section[] | null {
  const army = waveArmyOf(run);
  if (!army) return null;
  // (a run with no land of its own fights every wave on the one land its seed picks from its army's: `landOf`)
  const area = run.area ?? landOf(army, fightSeedOf(run));
  // (LONG-ROAD 5: a road stretch is fought on its army's own big map, as the army's runs are)
  const scenario = run.mode?.kind === 'army' ? (run.mode.scenario === 'classic' ? undefined : (run.mode.scenario ?? scenarioForArmy(army.id))) : run.mode?.kind === 'road' && ROAD_MAPS.on ? scenarioForArmy(roadFoeArmy(run.mode.leg)) : undefined;
  const seed = fightSeedOf(run);
  const key = `${seed}:${army.id}:${area}:${scenario ?? 'standard'}:${run.roadSense ?? 0}`;
  let c = chains.get(key);
  if (!c) {
    c = scenario
      ? planScenario(seed, scenario, army.waves.length, (n) => !!army.waves[n - 1].boss, area, run.roadSense).sections
      : buildChain(seed, army.waves.length, area, (n) => boardSeedOf(run, n), (n) => !!army.waves[n - 1].boss);
    if (chains.size > 32) chains.clear();
    chains.set(key, c);
  }
  return c;
}

/** A fresh fight for the run's current stage (a different board each stage; an army's is its section of the long map). */
/** Make the fight for the run's stage. `duchess`: whether Duchess the goat may join (`duchessFight.ts`); the page passes 'roll', and every headless
 *  caller (the tests, the balance tools) leaves it 'never', so their fights are as they were. A mode she stays out of never has her. */
export function startStage(run: Run, duchess: DuchessWish = 'never'): Battle {
  // (THE FALL: a new save's first fight, by its own script)
  if (run.mode?.kind === 'fall') return fallStage(run);
  const rl = relicEffects(run.relics, relicCtx(run));
  const army = waveArmyOf(run);
  const base = army ? waveBoost(army, run.stage, tierOfRun(run)) : stageBoost(run.stage);
  // (DEPTH-BUILD: the march orders, fixed for the run: a cursed run's tougher foes and its curse, a night march)
  const march = marchFx(run.orders);
  const marchBoss = march.secondForm && base.boss?.phase ? { boss: { ...base.boss, phase: march.secondForm } } : {};
  const castle = heroBoost(run.castle);
  const foes = run.buff?.foes ?? 1;
  // (the daily's foes answer the squad's lasting power, `dailyScale`)
  const ans = run.mode?.kind === 'daily' && run.mode.scale ? { hp: run.mode.scale, atk: run.mode.scale } : undefined;
  // (PARTY-FOUR: and its four are stronger for the fifth that is gone; a Daily begun with five fights as it did)
  const day = run.mode?.kind === 'daily' && run.field !== undefined ? dailyLift(run.mode.scale) : 1;
  const { atk, hp, mana, relics } = fightRelics(rl);
  const section = chainOf(run)?.[run.stage - 1];
  // (a themed daily: its twist on every wave, its featured trait, and a swarm's thin foes)
  const theme = runTheme(run);
  const thin = theme?.swarm && army && !army.waves[run.stage - 1]?.boss ? SWARM_HP : 1;
  // (the Nemesis War: an army run's nemeses take their places in the wave's band, from the run's snapshot. OWNER-LIST B: not while the
  // War is off: a run saved with its nemeses planned meets plain foes, its snapshot kept as it is)
  const named = army && (run.mode?.kind === 'army' || run.mode?.kind === 'muster') ? armyWaveBand(army, run.stage, tierOfRun(run), NEMESIS.on ? run.nemesis : undefined) : undefined;
  const b = startBattle(boardSeedOf(run, run.stage), named ? named.band : army ? waveFoes(army, run.stage, tierOfRun(run)) : bandFor(run.stage), {
    ...base,
    ...marchBoss,
    ...(march.heroHeal !== 1 ? { heal: march.heroHeal } : {}),
    ...(march.foeHeal !== 1 ? { foeHeal: march.foeHeal } : {}),
    ...(march.night ? { night: true } : {}),
    // (DEPTH-BUILD: the bonds, in an army run, from its snapshot)
    ...(run.mode?.kind === 'army' && run.bonds ? { bonds: run.bonds } : {}),
    // (ARMY-WEAKNESS: an army run's waves keep its army's weaknesses and resistances, `armyWeakness.ts`)
    ...(army && run.mode?.kind === 'army' ? { foeArmy: army.id } : {}),
    // (LONG-ROAD: a stretch keeps its army's weaknesses and resistances)
    ...(run.mode?.kind === 'road' ? { foeArmy: roadFoeArmy(run.mode.leg) } : {}),
    ...(named?.place.length ? { nemesis: named.place } : {}),
    // (DEPTH-BUILD: the Chapel's Last Rites, in an army run that has not spent it)
    ...(army && run.mode?.kind === 'army' && !run.ritesUsed && roomOpen(run.castle, 'lastRites') ? { rites: true } : {}),
    // (TEN-LIVES: the run's lives, and how the Chapel's Vigil has the party rise)
    ...(hasLives(run) ? { lives: livesLeft(run), ...(run.orders?.vigil ? { vigil: run.orders.vigil } : {}) } : {}),
    area: run.area ?? base.area ?? areaFor(run.stage),
    board: section?.board ?? base.board,
    // (LIVING-FIELDS: the land's traps and hazards, sparse on the first waves, more later and on the harder tiers: `fieldTraps.ts`)
    // (none on a boss's wave: a boss feels only a third of a trap, which would tilt its fight against the heroes; an army's boss arena has
    //  its own strikes already, `hazards.ts`)
    // (LONG-ROAD: a stretch's traps by its stage and its lap, the first lap as Normal's, then Hard's...)
    hazards: isBossRun(run) ? 0 : hazardLevel(run.stage, run.mode?.kind === 'road' ? roadTrapTier(run.mode.leg) : tierOfRun(run)),
    foes: { hp: base.foes!.hp! * foes * (ans?.hp ?? 1) * thin * march.foeHp, atk: base.foes!.atk! * foes * (ans?.atk ?? 1), speed: base.foes!.speed, prof: foeProfOf(run) },
    heroes: { hp: castle.hp! * (hp ?? 1) * (run.buff?.hp ?? 1) * day, atk: castle.atk! * (atk ?? 1) * (run.buff?.atk ?? 1) * day },
    mana: manaRate(run.castle) * (mana ?? 1),
    // (KING-FIRST 1: the Mage Tower's top levels start the fight with more mana; unset below level 5, so those fights play as before)
    ...(towerMana(run.castle) ? { manaStart: towerMana(run.castle) } : {}),
    // (PARTY-FOUR: a run begun with five fights at the strength heroes had then)
    ...(run.field === undefined ? { oldFive: true } : {}),
    move: moveRate(run.castle) * (run.buff?.speed ?? 1),
    relics,
    // (KEPT-RELICS: the king's relics the run carries, `keptFight.ts`)
    ...(KEPT_RELICS.on && run.keptRelics?.length ? { keptRelics: run.keptRelics } : {}),
    ...(theme ? { twist: themeFx(theme), featured: theme.trait } : {}),
    // (a road event's twist for this fight, laid over a themed daily's own: MID-EVENTS)
    ...(run.buff?.twist && TWISTS[run.buff.twist] ? { twist: { ...(theme ? themeFx(theme) : {}), ...TWISTS[run.buff.twist].fx } } : {}),
    // (a quest battle's own rules, if it has any: `questRules.ts`)
    ...(run.mode?.kind === 'quest' && questBattleById(run.mode.quest)?.rules ? { rules: questBattleById(run.mode.quest)!.rules } : {}),
    // (a quest battle has Duchess every time its story has her, and never otherwise: no roll)
    duchess: run.mode?.kind === 'quest' ? (questBattleById(run.mode.quest)?.duchess ? 'always' : 'never') : duchessModeOk(run.mode) ? duchess : 'never',
  });
  // (LAST-WAVE RETRY: the same foes on the same ground, but its own luck: not the same fight blow for blow)
  if (run.again) b.rng = mixSeed(b.rng, 0xa6a1);
  return b;
}

/** Settle a finished fight: a win pays (and its stars pay gold) and moves on to the next stage; a loss ends the run. */
export function finish(run: Run, won: boolean, stars = 0): void {
  run.best = Math.max(run.best, run.stage);
  run.found = [];
  // (LIVES-KEPT: the wave is over: whoever stood out of it is back)
  delete run.down;
  // (LAST-WAVE RETRY: settled, the choice is past)
  delete run.lastWave;
  run.dropped = undefined;
  run.stars = (run.stars ?? 0) + stars;
  if (won) {
    const boss = isBossRun(run);
    const army = waveArmyOf(run);
    const bonus = (relicEffects(run.relics, relicCtx(run)).gold ?? 0) + (run.buff?.gold ?? 0);
    // (a price relic's gold, the Pawned Crown's, may take more than a win pays: never below nothing)
    // (LONG-ROAD: the road pays by its own stage, held flat from stage 30)
    const pay = Math.max(0, (run.mode?.kind === 'road' ? roadPay(roadStage(run.mode.leg, run.stage)) : reward(run.stage)) + starGold(stars) + bonus);
    run.gold += pay;
    noteGold(run, 'earned', pay);
    // a prize for a cursed path, and a sure piece of gear from a boss (one tier up, from its own stream)
    const prizes: Gear[] = run.buff?.gear ? [run.buff.gear] : [];
    // (RUN-GEAR: in a real-gear run each is a real piece, drawn at the same moment from the same stream: `runGear.ts`)
    // (SEVEN-SLOT GEAR batch 4: a rune run's won wave gives a rune of its own, from its side stream; FEWER-RUNES: the first, every fourth
    // wave and the last only, `waveGivesRune`)
    if (run.runes && waveGivesRune(run.stage, army?.waves.length ?? 0)) prizes.push(waveRune(run));
    // (NO-LAST-RUNES: the run's last wave, an army's last boss, the daily's tenth, a quest's or a muster's last: its
    // runes are drawn as ever and let go, for none could be worn after it; a cursed path's prize, already promised, is still paid)
    // (FIX-PAID: not a Long Road stretch's last boss: the warband walks on past the waystone with its runes (`walkOn`), so its runes can be
    // worn after it, and letting them go took the boss's two from every stretch)
    const last = !!army && run.stage >= army.waves.length && run.mode?.kind !== 'road';
    // (RUNE-FLOOR: at least one rune a wave and two a boss's, the drops it has counting towards it (a boss's own find is a rune in a rune
    // run); the rest of level I from their own side stream; on the last wave they go too)
    const promised = run.buff?.gear;
    if (run.runes) prizes.push(...floorRunes(run, prizes.filter((g) => g !== promised && g.rune).length + (boss ? 1 : 0), boss, run.stage));
    if (boss) prizes.push(findGear(run, new Rng(mixSeed(run.seed, 0x6ea2, run.stage)), (run.nextGear = (run.nextGear ?? 1) + 1) - 1, run.stage + (army ? GEAR_STAGES * Math.max(0, armyIndex(army.id)) : 0), 1, SOURCE.boss));
    // (FIRST-HOUR 3: the heroes risen at half are no longer listed among the finds; the wave card reads `run.risen` for a row of its own,
    // `risenLine` in `wounds.ts`)
    prizes.forEach((g, i) => {
      const source = boss && i === prizes.length - 1 ? SOURCE.boss : SOURCE.curse;
      if (g !== promised && lastRuneLet(run, g, source, last)) return;
      const res = stow(run, g, source);
      // (a drop, not a promised prize: the page shows it falling from the foe)
      if (g !== promised) noteDrop(run, g, res);
      // (a rune the full bag broke at once is listed once, by its broken line)
      if (!(g.rune && res?.broke?.id === g.rune.id)) run.found!.push(foundLine(g));
    });
    if (run.buff?.gold) run.found.push(`${run.buff.gold} gold from the cursed path`);
    if (army && run.stage >= army.waves.length) {
      // (the army's last boss has fallen, or the day's: the run is won and over)
      run.cleared = true;
      run.over = true;
      run.event = undefined;
    } else {
      run.stage++;
      // (DEPTH-BUILD: a forced march skips its waves; their gold is not paid)
      while (skipsWave(run.orders, run.stage) && army && run.stage < army.waves.length) run.stage++;
      // (a quest battle has no events: its story is its own. OWNER-LIST B: no run has them while they are off, `RUN_EVENTS`)
      run.event = RUN_EVENTS.on && run.mode?.kind !== 'quest' && eventAfter(run.stage - 1, boss) ? drawEvent(run, run.stage - 1) : undefined;
      // (DEPTH-BUILD: the Empty Stalls curse: no passing cart stops for a cursed march)
      if (shopShut(run.orders) && run.event?.kind === 'merchant') run.event = undefined;
    }
  } else run.over = true;
  spendBuff(run);
}

/** A fight has used the buff: one that lasts more fights (`duration`, the bard's or the void well's) keeps its hp, attack and speed for the next, and
 *  loses its one-fight prizes (gold, gear, a foes' multiplier); any other is gone. Counted by fights, not by the quiet floors between them. */
export function spendBuff(run: Run): void {
  const b = run.buff;
  const left = (b?.duration ?? 1) - 1;
  if (!b || left <= 0) {
    run.buff = undefined;
    return;
  }
  run.buff = { ...(b.hp ? { hp: b.hp } : {}), ...(b.atk ? { atk: b.atk } : {}), ...(b.speed ? { speed: b.speed } : {}), duration: left };
}

/** ONE-OF-EACH (`docs/notes/one-of-each.md`): the hero of kind `kind` in the squad, other than hero `except`, if there is one. The squad is
 *  the heroes on the field, so it holds one hero of each kind at most; copies wait on the bench to be merged. */
export const squadTwin = (run: Run, kind: string, except?: number): Owned | undefined =>
  run.squad.map((id) => heroOf(run, id)).find((h): h is Owned => !!h && h.kind === kind && h.id !== except);

/** Whether hero `id` fell in this wave, before its page closed, with no life left to raise it (LIVES-KEPT). */
export const isDown = (run: Pick<Run, 'down'>, id: number): boolean => !!run.down?.includes(id);

/** Whether hero `id` sits out: a mirror's clone stands in for it on the field for the clone's floors (ONE-OF-EACH), or it is down (LIVES-KEPT). */
export const sitsOut = (run: Run, id: number): boolean => isDown(run, id) || run.roster.some((x) => x.standsFor === id && x.cloneFloors !== undefined);

/** How many of the squad's places are taken: the guest has a place of its own and is not counted (GUEST-HERO). */
export const squadUsed = (run: Run): number => run.squad.filter((id) => !heroOf(run, id)?.guest).length;

/** Whether hero `id` may join the squad now: there is room, no other hero of its kind is in it, and no mirror's clone stands in for it
 *  (ONE-OF-EACH). A guest always has room: its place is an extra one beyond the four (GUEST-HERO). */
export function canJoin(run: Run, id: number): boolean {
  const h = heroOf(run, id);
  return !!h && mythicFits(run.squad.map(id => heroOf(run, id)?.kind ?? ''), h.kind) && !run.squad.includes(id) && (h.guest || squadUsed(run) < squadLimit(run)) && !squadTwin(run, h.kind, id) && !sitsOut(run, id);
}

/** Choose or release a hero for the fight. Returns whether the squad changed. A second hero of a kind already chosen is refused (ONE-OF-EACH). */
export function setSquad(run: Run, id: number, on: boolean): boolean {
  const has = run.squad.includes(id);
  if (on === has || !heroOf(run, id)) return false;
  if (on) {
    if (!canJoin(run, id)) return false;
    run.squad.push(id);
  } else run.squad = run.squad.filter((x) => x !== id);
  return true;
}

const KEY = 'legends.run';
/** The ordinary run's key (the armies', the daily's...): a mode with a slot of its own (`SLOT_KEYS`) is saved there instead. */
export const RUN_KEY = KEY;
/** A quest battle, the Warchief's Muster and the Long Road each keep their own save, so it survives the armies' runs and a reload (`saveSlot`). */
export const SLOT_KEYS = { quest: 'legends.questRun', muster: 'legends.muster', road: 'legends.road' } as const;
export type SlotKind = keyof typeof SLOT_KEYS;
/** Save a run where it belongs: a mode with a slot of its own in it, any other in the ordinary one. FIX-SAVES 3: a finished run never goes in
 *  ahead of a keep the storage refused, which holds its pay (`saveAfter`). */
export function saveSlot(run: Run, store: Pick<Storage, 'setItem'> = localStorage): boolean {
  run.relicBook = RELIC_BOOK;
  const kind = run.mode?.kind;
  const key = kind === 'quest' || kind === 'muster' || kind === 'road' ? SLOT_KEYS[kind] : KEY;
  const text = JSON.stringify(run);
  return run.over || run.cleared ? saveAfter(store, key, text, KEEP_KEY) : guardedSave(store, key, text);
}
/** FIX-SAVES: a run whose gold is not a number (a bad sum is written as `null`) is still that run, with no gold: it is not taken for a
 *  damaged run and dropped. */
export function mendRun<T>(r: T): T {
  const k = r as { roster?: unknown; gold?: unknown; castle?: unknown; area?: unknown } | null;
  if (!k || typeof k !== 'object' || !Array.isArray(k.roster)) return r;
  if (typeof k.gold !== 'number' || !Number.isFinite(k.gold)) k.gold = 0;
  // (a castle that is none reads as a new one; a land the game does not have, as the run's own land by its army and seed)
  if ('castle' in k && (!k.castle || typeof k.castle !== 'object' || Array.isArray(k.castle))) k.castle = newCastle();
  if ('area' in k && !AREAS.includes(k.area as Land)) delete k.area;
  return r;
}
/** FIX-SAVES: whether a run can lay its next board (`startStage`, which changes nothing of the run). The page lays a loaded run's board as
 *  it starts: one that threw there stopped the game at its loading screen on every visit, the keep safe in the storage but out of
 *  reach. A run that cannot is treated as a damaged one: kept aside, and the game goes on without it. */
export function runLays(run: Run): boolean {
  try {
    startStage(run);
    return true;
  } catch {
    return false;
  }
}
/** The run saved in a mode's slot, if it is still going (a lost or cleared one is no run to carry on). */
export function loadSlot(kind: SlotKind, store: Pick<Storage, 'getItem'> = localStorage): Run | null {
  try {
    const r = mendRun(JSON.parse(store.getItem(SLOT_KEYS[kind]) ?? 'null') as Run | null);
    return r && Array.isArray(r.roster) && typeof r.gold === 'number' && r.mode?.kind === kind && !r.over && !r.fell && runFits(r) ? catalogueRun(r) : null;
  } catch {
    return null;
  }
}
/**
 * RELICS-2: a run saved before the relics were catalogued anew is converted as it loads. Merged relics are renamed (a pair that is now one is
 * kept once, and the other's price paid back in gold), as are the relics waiting on an elite's offer and the Pale Lady's due; a run that held
 * any relic gets one line on its next prep screen. A run already in the new catalogue is left as it is.
 */
export function catalogueRun(r: Run): Run {
  // (SEVEN-SLOT GEAR batch 4: a rune run's runes are read safely)
  if (r.runes) r.runes = readRunes(r.runes) ?? newRunes();
  // (REMOVE-DYNASTY: a run saved under the Legend Oath marches on free of it, its slain back in the squad's reach)
  for (const k of ['oath', 'slain', 'oathFalls', 'oathWave']) delete (r as unknown as Record<string, unknown>)[k];
  // (FIX-SAVES: a hero of a kind the game does not have (one taken out or renamed since the run was saved) leaves the run, the squad and the draw pool: the
  // page drew every hired hero as it started, and one with no kind to draw stopped the game at its loading screen on every visit)
  if (Array.isArray(r.roster) && r.roster.some((h) => !h || typeof h !== 'object' || !UNITS[h.kind])) {
    r.roster = r.roster.filter((h) => !!h && typeof h === 'object' && !!UNITS[h.kind]);
    if (Array.isArray(r.squad)) r.squad = r.squad.filter((id) => r.roster.some((h) => h.id === id));
  }
  if (Array.isArray(r.pool) && r.pool.some((k) => !UNITS[k])) r.pool = r.pool.filter((k) => !!UNITS[k]);
  // (LIVES-KEPT: the heroes down, only whole numbers of heroes in the run; they leave the squad for this wave)
  if (r.down !== undefined) {
    const down = Array.isArray(r.down) && Array.isArray(r.roster) ? r.down.filter((id) => r.roster.some((h) => h.id === id)) : [];
    // (never all of them: a save damaged so would leave nobody to fight)
    if (down.length && down.length < r.roster.length) {
      r.down = down;
      if (Array.isArray(r.squad)) r.squad = r.squad.filter((id) => !down.includes(id));
      if (r.spots && typeof r.spots === 'object') for (const id of down) delete r.spots[id];
    } else delete r.down;
  }
  // (FIX-SAVES 2: the heroes' places, only what reads as them: a tile of whole numbers for a hero of the run)
  if (r.spots !== undefined) {
    const ok: Record<string, [number, number]> = {};
    if (r.spots && typeof r.spots === 'object' && !Array.isArray(r.spots))
      for (const [id, at] of Object.entries(r.spots as Record<string, unknown>))
        if (Array.isArray(at) && at.length === 2 && Number.isInteger(at[0]) && Number.isInteger(at[1]) && Array.isArray(r.roster) && r.roster.some((h) => String(h?.id) === id)) ok[id] = [at[0] as number, at[1] as number];
    if (Object.keys(ok).length) r.spots = ok;
    else delete r.spots;
  }
  // (FIX-SAVES: the king's relics the run carries, only what reads as them: anything else threw as the board was laid)
  if (r.keptRelics !== undefined) {
    const kept = readKeptLoadout(r.keptRelics);
    if (kept?.length) r.keptRelics = kept;
    else delete r.keptRelics;
  }
  // (QUEST-POSSIBLE: the outside help hired, a whole count or none)
  if (r.hired !== undefined && !(Number.isInteger(r.hired) && r.hired >= 0)) delete r.hired;
  // (FIX-RULES: the record of the run's waves, read safely; an odd one is dropped, and the run judged by its last wave)
  if (r.clearLog !== undefined) {
    const log = readClearLog(r.clearLog);
    if (log) r.clearLog = log;
    else delete r.clearLog;
  }
  // (ROAD-BOONS: a road mid-boss's offer, only Boons there are)
  if (r.boons !== undefined) {
    const ok = Array.isArray(r.boons) ? r.boons.filter((id): id is string => typeof id === 'string' && !!RELICS[id]) : [];
    if (ok.length) r.boons = ok;
    else delete r.boons;
  }
  if (r.relicBook === RELIC_BOOK) return r;
  // (RELICS-3: a run already in the second catalogue is only quietly moved on; the line is for the first conversion, or a relic that changed)
  const first = r.relicBook === undefined;
  r.relicBook = RELIC_BOOK;
  let had = (r.relics?.length ?? 0) > 0;
  if (Array.isArray(r.relics)) {
    const { ids, refund, changed } = convertRelics(r.relics);
    r.relics = ids;
    r.gold += refund;
    had = had && (first || changed);
  }
  for (const o of r.road?.owed ?? []) if (o.relic) o.relic = RELIC_RENAMES[o.relic] ?? o.relic;
  if (had) r.relicNote = RELIC_NOTE;
  return r;
}
/** Empty a mode's slot (the run was abandoned or ended). */
export const dropSlot = (kind: SlotKind, store: Pick<Storage, 'removeItem'> = localStorage) => store.removeItem(SLOT_KEYS[kind]);
/** Whether a saved run can still be played: a run of fixed waves (an army's, or the daily's ten) must not stand past its last
 *  wave. An endless daily saved by an older version could be on stage 14 of what is now ten waves, and starting it broke. */
export const runFits = (r: Run): boolean => {
  if (r.mode?.kind === 'army' && r.mode.scenario !== undefined && r.mode.scenario !== 'classic' && !isScenario(r.mode.scenario)) return false;
  // (a quest battle no longer in the game, or with no cast, is no run to carry on)
  if (r.mode?.kind === 'quest' && (!questBattleById(r.mode.quest) || !Array.isArray(r.mode.cast))) return false;
  // (FIX-SAVES: a road run's stretch is a whole number from 1: any other has no army to meet)
  if (r.mode?.kind === 'road' && !(Number.isInteger(r.mode.leg) && r.mode.leg >= 1)) return false;
  const army = waveArmyOf(r);
  return !army || (r.stage >= 1 && r.stage <= army.waves.length);
};
/** GUARDED-SAVES: false if the storage refused it; never a throw (`saveGuard.ts`). */
export const saveRun = (run: Run, store: Pick<Storage, 'setItem'> = localStorage): boolean => guardedSave(store, KEY, JSON.stringify(((run.relicBook = RELIC_BOOK), run)));
/** GUARDED-SAVES: where a damaged run save's text is kept before the game goes on without it (the first only). */
export const RUN_UNREADABLE_KEY = 'legends.run.unreadable';
/** The run saved in the ordinary slot, if it can go on. GUARDED-SAVES: a run save that is there but cannot be read (not JSON, or not a run)
 *  is handed to `unreadable` (its text); one that reads but cannot go on here (`runFits`: an old board, say) is no damage and is not. */
export function loadRun(store: Pick<Storage, 'getItem'> = localStorage, unreadable?: (raw: string) => void): Run | null {
  let raw: string | null = null;
  try {
    raw = store.getItem(KEY);
    const r = mendRun(JSON.parse(raw ?? 'null') as Run | null);
    if (r !== null && !(typeof r === 'object' && Array.isArray(r.roster) && typeof r.gold === 'number')) {
      if (raw !== null && raw.trim() !== '') unreadable?.(raw);
      return null;
    }
    if (r && 'orders' in r) {
      // (DEPTH-BUILD: odd orders read as a plain march)
      const o = readOrders(r.orders);
      if (o) r.orders = o;
      else delete r.orders;
    }
    // (the Nemesis War's snapshot: only what reads as one)
    if (r && 'nemesis' in r) {
      const n = readRunNemesis(r.nemesis);
      if (n) r.nemesis = n;
      else delete r.nemesis;
    }
    // (phase 4: the run's one challenge, only what reads as one)
    if (r && 'duel' in r) {
      const d = readRunDuel(r.duel);
      if (d) r.duel = d;
      else delete r.duel;
    }
    // (LIVES-KEPT: a run lost as its page closed has ended)
    // (LAST-WAVE RETRY: unless it may fight that wave again: it waits for the choice, `mayFightAgain`)
    if (r?.fell && !mayFightAgain(r)) r.over = true;
    return r && Array.isArray(r.roster) && typeof r.gold === 'number' && runFits(r) ? catalogueRun(r) : null;
  } catch {
    if (raw !== null && raw.trim() !== '' && raw !== 'null') unreadable?.(raw);
    return null;
  }
}
