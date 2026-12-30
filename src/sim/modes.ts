// The modes beside an ordinary run. The daily challenge is one fixed run a day: a seed from the date, the starting four heroes in
// the squad, a land that is fixed for the day, ten waves that end in the boss of the day (`daily.ts`). Clearing the boss wins the
// daily and pays a daily chest; a loss with the lives spent ends it with a share of the waves' crowns. The first play of a date
// counts; a replay is practice (it pays nothing and does not change the day's record). Pure rules: no Pixi, no DOM; the
// date is passed in as yyyymmdd.

import { MAX_AWAKEN } from './awakenRules';
import { noteRest } from './hall';
import { endHunt } from './hunt';
import { endInformant } from './spare';
import { newRunes } from './runes';
import { grantRemedy } from './remedies';
import { checkAchievements, type Achievement } from './achievements';
import type { Battle } from './battle';
import { dailyArea, dailySeed, dateKey } from './dailySeed';
import { dailyBossName, dailyChestSeed, dailyWaveCrowns, DAILY_WAVES } from './daily';
import { kindPower, powerOf } from './power';
import { levelOfKind } from './levels';
import { ULT_LEVEL } from './abilities';
import { gradeBoost, partyFalls, runTheme, waveArmyOf, bandFor, isBossRun, isBossStage, tierOfRun, SQUAD, START_GOLD, type Run } from './run';
import { armyStars, ARMIES } from './armies';
import { FIRST_CLEAR_CHEST, TENTH_STAR } from './armyStars';
import { mixSeed } from './rng';
import { weekOf } from './council';
import { HEROES } from './units';
import type { Meta, StashChest } from './meta';
import { noteFoes } from './codex';
import { noteWeakness, type WeakNote } from './weakness';
import { noteBonds, type BondNote } from './bonds';
import { NEMESIS, openWar, type NemNote } from './nemesis';
import { endOfRun, noteWar, turnLines } from './council';
import type { NemesisTally } from './nemesisLog';
import { noteCombos } from './combos';
import { dailyTheme, themeGoalText, themePool } from './dailyThemes';
import { logWave, noteQuests, offerAfterFight, questFightOf, type FightExtra } from './quests';
import { noteBattleWon } from './questRun';
import { payTrialShards } from './mythicEcho';
import { noteChains, noteStepLost } from './eidolonChains';

export const SCORE_STAGE = 100;
export const SCORE_STAR = 10;

export { dailyArea, dailySeed, dateKey };

/** A date's daily run: the starting four in the squad, the starting gold, no castle upgrades, and the day's land. */
export function dailyRun(date: number, practice = false, scale = 1): Run {
  // (a themed day brings its own four and the heroes Hire draws from: DAILY-BUILDS)
  const theme = dailyTheme(date);
  const four: readonly string[] = theme?.four ?? HEROES.slice(0, SQUAD);
  const run: Run = {
    seed: dailySeed(date),
    gold: START_GOLD,
    stage: 1,
    summons: 0,
    roster: [],
    nextId: 1,
    squad: [],
    field: SQUAD,
    over: false,
    best: 1,
    pool: theme ? themePool(theme) : [...HEROES],
    area: dailyArea(date),
    mode: { kind: 'daily', date, practice, ...(scale > 1 ? { scale } : {}), ...(theme ? { theme: theme.id } : {}) },
    stars: 0,
    // (SEVEN-SLOT GEAR batch 4: it finds runes)
    real: true,
    runes: newRunes(),
  };
  for (const kind of four) {
    run.roster.push({ id: run.nextId, kind, grade: 1 });
    run.squad.push(run.nextId++);
  }
  return run;
}

/**
 * How much the daily's foes are scaled up for a save: the starting four's lasting power (level, rank, equipment, talents: `kindPower`) over what a fresh
 * save's is, as a mean, so a late save meets foes as strong as its heroes are and clears the daily about as often as a new one (1 for a fresh save, never less).
 * The daily is tuned for a fresh save (`docs/notes/daily-goal.md`); levels past that would otherwise make it trivial (`docs/notes/difficulty.md`).
 */
/** The share of the power ratio the foes answer with (below 1: a hero's power is not all won in a fight, and the daily is short). */
/** `ult`: the foes' answer to the ultimates, which `kindPower` does not count (ULT-CHARGE, `docs/notes/ult-charge.md`): this much stronger again for
 *  each of the four whose ultimate is open (level `ULT_LEVEL` or more), so a levelled save clears the daily about as often as before the ultimates came
 *  round once or twice a fight. A fresh save (no hero at 30) meets the daily as it was. 0.17 until STATUS-FX's ailments (their boss rules made the
 *  day's boss harder for a levelled save), then 0.15, and 0.17 again since MERGE-TWO (two to merge made a levelled squad stronger: 76% and 78% clears at
 *  levels 30 and 50, back to 70% and 75%; `docs/notes/merge-two.md`). */
export const DAILY_ANSWER = { share: 0.75, ult: 0.17 };
/**
 * DAILY-LATE (docs/notes/daily-late.md), the owner's yes to `fix-late-game-proposals.md`: past level 60 a hero outgrew that answer, and from
 * about four months in every daily was cleared. The day's foes grow with each of the day's four heroes past `FROM`, to 1 + `LEVEL` times as
 * strong with all four at `TO`, and by up to `WAKE` of that again as they awaken. A four with no hero past `FROM` is answered as it was.
 */
export const DAILY_LATE = { FROM: 60, TO: 100, LEVEL: 1.45, WAKE: 0.27 };
export function lateAnswer(m: Meta, four: readonly string[]): number {
  let past = 0;
  let wake = 0;
  for (const k of four) {
    const p = Math.min(1, Math.max(0, (levelOfKind(m, k) - DAILY_LATE.FROM) / (DAILY_LATE.TO - DAILY_LATE.FROM)));
    past += p / four.length;
    wake += (p * Math.min(MAX_AWAKEN, m.awakened?.[k] ?? 0)) / MAX_AWAKEN / four.length;
  }
  return (1 + DAILY_LATE.LEVEL * past) * (1 + DAILY_LATE.WAKE * wake);
}
export function dailyScale(m: Meta, date?: number): number {
  const four: readonly string[] = (date !== undefined ? dailyTheme(date)?.four : undefined) ?? HEROES.slice(0, SQUAD);
  const ratio = four.reduce((n, k) => n + kindPower(m, k) / powerOf(k, gradeBoost(1, 0, 1)), 0) / four.length;
  const ults = four.filter((k) => levelOfKind(m, k) >= ULT_LEVEL).length;
  return Math.max(1, Math.round(ratio ** DAILY_ANSWER.share * (1 + DAILY_ANSWER.ult * ults) * lateAnswer(m, four) * 100) / 100);
}

/** Start a date's daily run. The first play of the date counts; a later one is practice. Records the play in the meta. */
export function startDaily(m: Meta, date: number): Run {
  const key = String(date);
  const entry = (m.daily[key] ??= { best: 0, plays: 0 });
  const practice = entry.plays > 0;
  entry.plays++;
  const run = dailyRun(date, practice, dailyScale(m, date));
  return run;
}

/** The daily run saved for a date, if it is still going (so Daily resumes it rather than starting over). */
export const dailyInProgress = (run: Run | null, date: number): Run | null => (run && !run.over && run.mode?.kind === 'daily' && run.mode.date === date ? run : null);

/** The waves of the daily a run has cleared (all of them once the boss of the day has fallen). */
export const dailyCleared = (run: Run): number => (run.cleared ? DAILY_WAVES : Math.max(0, run.stage - 1));

/** A daily run's score as the older saves kept it, the waves cleared x 100 plus the stars x 10 (the record still keeps it; nothing reads it for a goal). */
export const dailyScore = (run: Run): number => dailyCleared(run) * SCORE_STAGE + (run.stars ?? 0) * SCORE_STAR;

/** Battle time that earns the daily chest's time star: 14 s a wave (about half the greedy player's clears come in under it). */
export const DAILY_TIME_MS = DAILY_WAVES * 14_000;
export interface DailyStar {
  text: string;
  earned: boolean;
}
/** The two bonus stars of a cleared daily: the whole party never down at once, nor out of time (TEN-LIVES: what "no heart spent" was; a hero lost in the run is common: the greedy player loses six on average, so it is not asked), and under `DAILY_TIME_MS` of battle. They add to the chest. */
export function dailyBonus(run: Run): DailyStar[] {
  const t = run.tally;
  const won = !!run.cleared;
  const stars = [
    { text: 'The whole party never fell', earned: won && partyFalls(run) === 0 },
    { text: `Cleared in ${Math.floor(DAILY_TIME_MS / 60000)}:${String((DAILY_TIME_MS % 60000) / 1000).padStart(2, '0')} of battle`, earned: won && !!t && t.ms <= DAILY_TIME_MS },
  ];
  // (a themed day's third star: its goal, met on the boss of the day's fight, `noteFight`)
  const theme = runTheme(run);
  if (theme) stars.push({ text: themeGoalText(theme), earned: won && !!run.themeMet });
  return stars;
}

export interface DailyPay {
  /** The play counts for rewards (the first of the date). */
  counted: boolean;
  /** Crowns this fight paid (none for a practice run or a lost fight). */
  crowns: number;
  /** The boss of the day fell in this fight. */
  cleared: boolean;
  /** The daily chest this clear put into the stash (once a date). */
  chest: boolean;
  /** The bonus stars the chest earned. */
  bonus: number;
}

/** The salt of a Warband's chest's seed (with the army and the week, so each is its own chest). */
export const WARBAND_SALT = 0x3a7b;

/** RELEASE-TRIM (`docs/notes/release-trim.md`): the regrouped Warbands' chests the first daily cleared in a week brings (none if another
 *  was cleared before it that week): for each army whose tenth star (its Legendary clear) is won, every second week (the army's own turn,
 *  by its place), the chest a re-storm of its hold at Mythic paid: a gold chest of the army at Mythic, half again its stones, half its
 *  crowns, as the Assault's weekly re-storm paid it about one week in two. */
export function warbandChests(m: Meta, date: number): StashChest[] {
  const wk = weekOf(date);
  if (Object.entries(m.daily).some(([k, e]) => Number(k) !== date && e.cleared && weekOf(Number(k)) === wk)) return [];
  return ARMIES.map((a, i) => ({ a, i }))
    .filter(({ a, i }) => (wk + i) % 2 === 0 && armyStars(m, a).got >= TENTH_STAR)
    .map(({ a, i }) => ({ army: a.id, at: FIRST_CLEAR_CHEST[4], tier: 4, seed: mixSeed(m.seed, WARBAND_SALT, i + 1, wk), conquest: true, half: true }));
}

/**
 * Settle a fought wave of a daily in the meta: the furthest wave, the crowns the wave pays, and for the boss of the day the clear and
 * its chest. A practice run (a replay of the date) pays nothing and changes no record. Call before `settleRun` (the achievements read
 * the record). `stage` is the wave fought; `run` has been through `finish` already.
 */
export function settleDaily(m: Meta, run: Run, fight: { won: boolean; stage: number }): DailyPay {
  const none: DailyPay = { counted: false, crowns: 0, cleared: false, chest: false, bonus: 0 };
  if (run.mode?.kind !== 'daily' || run.mode.practice) return none;
  const date = run.mode.date;
  const entry = (m.daily[String(date)] ??= { best: 0, plays: 1 });
  entry.wave = Math.max(entry.wave ?? 0, fight.stage);
  let crowns = 0;
  if (fight.won) {
    // (a wave is paid when it is won; a lost one pays nothing, and the counted run never wins one twice)
    crowns = dailyWaveCrowns(fight.stage);
    m.crowns += crowns;
  }
  let chest = false;
  let bonus = 0;
  if (run.cleared && !entry.cleared) {
    entry.cleared = true;
    bonus = dailyBonus(run).filter((r) => r.earned).length;
    entry.stars = bonus;
    // (RELEASE-TRIM: the week's first daily clear brings the regrouped Warbands' chests, `warbandChests`)
    const warband = warbandChests(m, date);
    m.stash.push({ army: 'daily', at: 3, tier: 0, seed: dailyChestSeed(m.seed, date), daily: date, bonus }, ...warband);
    chest = true;
    // (SEVEN-SLOT GEAR batch 6: a cleared daily gives a Bandage Roll)
    grantRemedy(m, 'bandage');
  }
  if (run.over) {
    entry.over = true;
    entry.best = Math.max(entry.best, dailyScore(run));
  }
  return { counted: true, crowns, cleared: !!run.cleared, chest, bonus };
}

/**
 * Keep the lasting records of a settled fight: the furthest stage, a boss's band, and a daily run's
 * score once it is over. Then check the achievements. `battle` is the finished fight (absent for a check on the run).
 * Returns the achievements earned now (their crowns are paid).
 */
export function settleRun(m: Meta, run: Run, fight: { won: boolean; stage: number; stars: number; battle?: Battle; /** Filled in: what the fight taught of the bosses' weaknesses (DEPTH-BUILD), for the page. */ weak?: WeakNote; /** Filled in: the bonds risen or settled (DEPTH-BUILD). */ bonds?: BondNote; /** The Nemesis War's tally of the fight (`nemesisLog.ts`, the page's), and filled in: what it meant for the War. */ nemesis?: NemesisTally; war?: NemNote; /** The page's day key (the Council's turn after a run, and the War Trophies' daily cap); the tools leave it out, and no turn is taken. */ day?: number; /** Filled in: a Mythic's rank shards for its trial replayed and won (`mythicEcho.ts`). */ trialShards?: { kind: string; n: number } } & FightExtra): Achievement[] {
  // (an army's waves are not stages of the endless climb: they keep their own record, `settleWave`; nor are a daily's, `settleDaily`)
  const fixed = waveArmyOf(run);
  if (!fixed) m.bestStage = Math.max(m.bestStage, run.best);
  const boss = fixed ? (isBossRun(run, fight.stage) ? fixed.waves[fight.stage - 1].foes[0] : '') : isBossStage(fight.stage) ? bandFor(fight.stage) : '';
  // (a quest battle's boss is a named stand-in on a boss's look: it is not that boss beaten)
  const quest = run.mode?.kind === 'quest';
  // (nor is the Warchief's Muster's last: its boss is the warchief, any fighter at the head of his army's last band)
  if (fight.won && boss && !quest && run.mode?.kind !== 'muster' && !m.bosses.includes(boss)) m.bosses.push(boss);
  // (the codex notes the foes this fight met and felled)
  if (fight.battle) noteFoes(m, fight.battle);
  // (DEPTH-BUILD: the bosses' weaknesses: clues by meeting, escorts and losing; a Hunter's mark for a win with one used; not for a quest's stand-in)
  if (fight.battle && !quest) fight.weak = noteWeakness(m, fight.battle, fight.won, tierOfRun(run));
  // (DEPTH-BUILD: bond points, in the armies only: a won wave gives every pair placed together one)
  if (fight.battle && run.mode?.kind === 'army' && fixed) fight.bonds = noteBonds(m, fight.battle, fight.won);
  // (the Nemesis War: the nemeses met are slain or promoted, and the foes who slew, maimed or escaped are named; the War opens on the
  // Undead Legion's first Normal clear, `nemesis.ts`)
  // (phase 2: and what it means for the Dark Council, `council.ts`; an army run that has ended gives the Council its turn)
  // (OWNER-LIST B: the War off, `NEMESIS`: nothing is noted, and the War does not open)
  if (NEMESIS.on && fight.battle && !quest) fight.war = noteWar(m, run, fight.battle, fight.nemesis, fight.won, fight.stage, fight.day);
  else if (NEMESIS.on) openWar(m);
  // (NEMESIS-DEPTH, idea 4: a hunt planned into the run whose quarry lives has failed)
  const hunted = run.over ? endHunt(m, run) : undefined;
  if (hunted && fight.war) fight.war.council = [...(fight.war.council ?? []), hunted];
  // (idea 6: a run of the Informant's army counts down its runs; at the last it leaves, or betrays you)
  const informed = run.over && run.mode?.kind === 'army' ? endInformant(m, run.mode.army, run.seed) : undefined;
  if (informed && fight.war) fight.war.council = [...(fight.war.council ?? []), informed];
  // (HALL-OF-HEROES: an army run has ended: its heroes' rest starts again, the others have sat out one more, `hall.ts`)
  // (FIX-PAID: once a run, `Run.restNoted`: this is also called to check the run in hand, a finished one included)
  if (run.over && run.mode?.kind === 'army') noteRest(m, run.roster.filter((h) => !h.guest).map((h) => h.kind), run);
  if (fight.day !== undefined && run.over) {
    const turn = endOfRun(m, run, fight.day);
    if (turn?.length && fight.war) fight.war.council = [...(fight.war.council ?? []), ...turnLines(turn)];
  }
  // (and a combo that went off is seen, for the codex)
  if (fight.battle) noteCombos(m, fight.battle);
  const ctx = { battle: fight.battle, won: fight.won, stage: fight.stage, stars: fight.stars, run, meta: m };
  // (the quests taken count the fight too, from the same facts and the page's tallies: `quests.ts`; the page sees a quest done by
  // `readyQuests`; a boss won may turn up spoils on the quest board)
  // (FIX-RULES: and the wave is written into the run's record, so a clear asked for a certain way is held to every wave of it)
  const qf = logWave(run, questFightOf(ctx, { stats: fight.stats, ults: fight.ults }));
  // (DUCHESS-EIDOLON: the Old Road lost: told in other words after the first time)
  if (run.mode?.kind === 'quest' && run.over && !run.cleared && fight.battle) noteStepLost(m, run.mode.quest);
  // (a replay of a quest battle already won is practice: it counts for nothing)
  if (!(run.mode?.kind === 'quest' && run.mode.practice)) {
    noteQuests(m, qf);
    // (EIDOLON-CHAINS: and the Eidolon chain's part going; the page sees a piece found in `Meta.quests.pieces`)
    noteChains(m, qf);
  }
  // (a Mythic's trial replayed and won: a few rank shards for that Mythic, once a day, `mythicEcho.ts`; checked before the win is noted)
  if (fight.won && fight.battle) fight.trialShards = payTrialShards(m, run, fight.day) ?? undefined;
  // (a quest battle's last wave won: remembered, so a replay after is practice)
  if (fight.won && fight.battle) noteBattleWon(m, run);
  if (fight.battle) offerAfterFight(m, qf, run.seed, fight.stage);
  return checkAchievements(ctx);
}

/**
 * FIX-PAID: look at the run in hand for an achievement earned outside a fight (a raven sent can earn one), and change nothing else. The
 * page used to hand the run to `settleRun` as a lost fight for this, after every raven: that wrote a lost, empty wave into the run's
 * record (`logWave`: a raven sent between two waves spoilt a clear asked for with no hero falling), counted a finished run's end again
 * for the heroes' rest and the Informant, and showed the quests a fight that was never fought.
 */
export function checkRun(m: Meta, run: Run): Achievement[] {
  return checkAchievements({ won: false, stage: run.stage, stars: 0, run, meta: m });
}

/** The daily's standing for a date, in words: "not tried", "wave 4/10" (a run going), "fell at 6/10" or "cleared ✓". */
export function dailyStatus(m: Meta, date: number): string {
  const e = m.daily[String(date)];
  if (e?.cleared) return 'cleared ✓';
  if (!e || !e.plays) return 'not tried';
  // (a record from before the fixed daily has a score and no wave: the waves it cleared, 100 a wave, say how far it got)
  const old = e.wave === undefined && e.best > 0;
  const wave = Math.max(1, Math.min(DAILY_WAVES, e.wave ?? (old ? Math.floor(e.best / SCORE_STAGE) + 1 : 1)));
  return e.over || old ? `fell at ${wave}/${DAILY_WAVES}` : `wave ${wave}/${DAILY_WAVES}`;
}

/** The camp's line for the daily board: "Today: Orc Warlord · not tried". */
export const dailyLine = (m: Meta, date: number): string => `Today: ${dailyTheme(date) ? `${dailyTheme(date)!.name}, the ${dailyBossName(date)}` : dailyBossName(date)} · ${dailyStatus(m, date)}`;

/** A line on the result screen for a daily run that has ended ("" for any other run). */
export function modeNote(run: Run): string {
  if (run.mode?.kind !== 'daily' || !run.over) return '';
  return run.cleared ? ` · daily cleared${run.mode.practice ? ' (practice, no reward)' : ''}` : ` · wave ${run.best}/${DAILY_WAVES}${run.mode.practice ? ' (practice, no reward)' : ''}`;
}
