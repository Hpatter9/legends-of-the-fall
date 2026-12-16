// A greedy player for the armies, shared by the balance report (`tools/balance.ts`) and the tests: it summons whenever
// the gold allows, takes the best free pick of an event, fields the five strongest heroes (fighters in front, shooters
// behind, on high ground; see `src/sim/autoplay.ts`, which the Auto button and the auto-replay share) and plays an army's waves from wave 1 until a fight is lost or the last boss falls. Hero levels come from, and
// XP goes into, the save's meta, as the page does.

import { withoutHall } from '../src/sim/hall';
import { DEPLOY_ROWS, standable, tileAt } from '../src/sim/board';
import { fight, playOut, type Battle, type Boost } from '../src/sim/battle';
import { planRun } from '../src/sim/revenge';
import { noteWar } from '../src/sim/council';
import { endHunt } from '../src/sim/hunt';
import { endInformant, slayKneeler, spareKneeler } from '../src/sim/spare';
import { acceptDuel, championFor, duelOffer, settleDuelRun, startDuel } from '../src/sim/duel';
import { playOutTallied } from '../src/sim/nemesisLog';
import { fightXp, gainXp, xpFor } from '../src/sim/levels';
import { newCastle, xpRate, type Castle } from '../src/sim/castle';
import { newMeta, pickStarter, startedMeta, type Meta } from '../src/sim/meta';
import { STARTER_PACKS } from '../src/sim/starter';
import { ARMIES, armyById, armyCleared } from '../src/sim/armies';
import { LIVES_RULE } from '../src/sim/lives';
import { partyFalls, armyRun, finish, isBossRun, noteFight, startStage, tierOfRun, waveArmyOf, type Owned, type Run } from '../src/sim/run';
import { armyRules } from '../src/sim/armyStars';
import { ratingOf } from '../src/sim/stars';
import { autoDeploy, autoRound, botBoost, strengthOf } from '../src/sim/autoplay';
import { settleFinds } from '../src/sim/runGear';
import { dailyBonus, dailyRun } from '../src/sim/modes';
import { dropLoanXp, trialCleared, trialLoans, trialEntrants, trialRun } from '../src/sim/trial';
import { armEidolon } from '../src/sim/eidolons';
import { orderEidolon } from '../src/sim/orders';
import { RANK_MAX, STARTER_SPELLS, type SpellId } from '../src/sim/spells';
import { castList, DEFAULT_SCHOOL, fitSchool, LOADOUT_SLOTS, schoolOf } from '../src/sim/schools';
import { kingCastList } from '../src/sim/kingTree';
import { spellSlots } from '../src/sim/spellSlots';
import { armDecree } from '../src/sim/decrees';
import { TOWER_SPELLS } from '../src/sim/spellSources';
import { giveMastery, MASTERY_AUTO } from './skills/mastery';
import { GOOD_CASTS, GOOD_REACT } from '../src/sim/autoCast';
import type { KeptLoadout } from '../src/sim/keptRelics';

export { strengthOf };

/** AUTO-CAST and SPELLS-RETUNE (`docs/notes/spells-retune.md`): the balance tools' switch for the king's spells cast on their own
 *  (`src/sim/autoCast.ts`), as the page's Auto does. **On by default** since SPELLS-RETUNE (the owner's call: Auto stays as smart as it is and
 *  the armies are tuned for a player who casts), so every table and difficulty test is measured with spells cast. `BOT_SPELLS=0` in the
 *  environment turns it off (the spell-less bot every table before 0.292 was measured with); `BOT_LOADOUT=heal,meteor,haste` fixes the
 *  loadout. Otherwise each fight casts the loadout a player owns at that stage of the game (`botLoadout`). */
// (TEN-LIVES: the bot plays without the run's lives unless LIVES=1, as it always played without the hearts: every figure in the notes, and
// every band a test holds, is "a lost wave ends the try". `tools/ten-lives/measure.ts` plays both ways.)
if (typeof process === 'undefined' || process.env?.LIVES !== '1') LIVES_RULE.on = false;

// (KING-FIRST 6, hand casting: the player casts every spell by hand, so the bot stands in for a player. `BOT_REACT=ms`: it casts a spell only
// once it has wanted it this long (a human's delay); `BOT_CASTS=n`: at most n casts a wave. "A good player" is 1500 and 4, "a casual
// player" 4000 and 2 (the design, section 12). The director's call: the good player is the tools' default player, so unset is 1500 and 4,
// and every pinned window is measured with it; `BOT_REACT=0` with `BOT_CASTS=0` casts as the chooser did before, at once and without a cap
// ("instant"). `BOT_KING=<school>`: it casts that king's slots as a new save has them (the king's own two spells) and arms its Decree.)
/** The good hand-casting player (the design, section 12): a 1.5 s reaction and at most four casts a wave (kept in `sim/autoCast.ts`, where
 *  an auto-replay reads it too). */
export { GOOD_REACT, GOOD_CASTS };
const env = (k: string): string | undefined => (typeof process === 'undefined' ? undefined : process.env?.[k]);
export const botSpells: { on: boolean; loadout?: SpellId[]; react?: number; casts?: number; king?: string } = {
  on: env('BOT_SPELLS') !== '0',
  loadout: env('BOT_LOADOUT') ? (env('BOT_LOADOUT')!.split(',') as SpellId[]) : undefined,
  react: env('BOT_REACT') !== undefined ? Number(env('BOT_REACT')) : GOOD_REACT,
  casts: env('BOT_CASTS') !== undefined ? Number(env('BOT_CASTS')) : GOOD_CASTS,
  king: env('BOT_KING') || undefined,
};
/**
 * The spells the balance tools cast at a stage of the game (KING-SPELLS batch 6, `docs/notes/king-spells-b6.md`): what a player of the
 * default ruler, the Iron Stag, has then. That is the school of Steel's slots filled from the spells known (the starting three, the school's
 * first two, and what the castle's Mage Tower has taught), with Heal in the open slot, as `fitSchool` fits a save. (Before the schools it was
 * Heal, Meteor and Haste at every stage: `docs/notes/spells-retune.md`.) `BOT_LOADOUT` fixes the list instead.
 */
export function botLoadout(castle: Castle = newCastle(), meta?: Meta): SpellId[] {
  if (botSpells.loadout) return [...botSpells.loadout];
  if (botSpells.king) return kingCastList({ king: { xp: 0 } }, botSpells.king);
  const owned = new Set<SpellId>([...STARTER_SPELLS, ...(meta?.spellbook.owned ?? [])]);
  for (const [id, lvl] of Object.entries(TOWER_SPELLS)) if ((lvl ?? 9) <= castle.mageTower) owned.add(id as SpellId);
  // (SPELL-SLOTS: no more spells than the save has slots open; a tool with no save, or `startedMeta`'s old save, has all four)
  return castList(fitSchool({ owned: [...owned], equipped: [] }, DEFAULT_SCHOOL, meta ? spellSlots(meta) : LOADOUT_SLOTS));
}
/** The ranks the bot's marks buy (KING-SPELLS batch 6): a mark for each Mage Tower level and each army cleared, spent a rank at a time round
 *  the spells it casts, in order (each to rank 2, then each to rank 3). */
export function botRanks(ids: readonly SpellId[], castle: Castle, meta?: Meta): Partial<Record<SpellId, number>> | undefined {
  if (botSpells.loadout || !ids.length) return undefined;
  let marks = castle.mageTower + (meta ? ARMIES.filter((a) => armyCleared(meta, a.id)).length : 0);
  const ranks: Partial<Record<SpellId, number>> = {};
  for (let rank = 2; rank <= RANK_MAX && marks > 0; rank++) for (const id of ids) if (marks > 0) (ranks[id] = rank), marks--;
  return Object.keys(ranks).length ? ranks : undefined;
}
/** Set a fight just begun to cast the stage's spells on its own, when `botSpells` is on (the castle is the run's: it sets the stage); and,
 *  as the page does (KING-SPELLS batches 2 and 3), arm the default ruler's Decree and put the stage's ranks on the fight. */
export function maybeSpells(b: Battle, meta: Meta | undefined, castle: Castle = newCastle()): void {
  if (!botSpells.on) return;
  b.autoSpells = botLoadout(castle, meta);
  // (0 is none: the instant bot)
  if (botSpells.react) b.autoReact = botSpells.react;
  if (botSpells.casts) b.autoCasts = botSpells.casts;
  if (botSpells.loadout) return;
  if (botSpells.king) return armDecree(b, schoolOf(botSpells.king).decree);
  // (BOT_DECREE=0: no Decree, to measure what it is worth)
  if (typeof process === 'undefined' || process.env?.BOT_DECREE !== '0') armDecree(b, schoolOf(DEFAULT_SCHOOL).decree);
  b.spells.ranks = botRanks(b.autoSpells, castle, meta);
}

/** EIDOLONS: the balance tool's `--eidolon <wave>[:<id>]` calls an Eidolon as the fight at that wave of every army attempt begins (0, the
 *  default, never: the greedy player, like Auto, never blows the horn, so every existing table stays as it is). */
export const eidolonAt: { wave: number; id: string } = { wave: 0, id: 'askel' };
/** Call the Eidolon in a fight just begun, when `eidolonAt` asks for this wave (a mid-boss wave counts its boss as a mid-boss). */
export function maybeEidolon(b: Battle, wave: number, mid = false): void {
  if (!eidolonAt.wave || wave !== eidolonAt.wave) return;
  armEidolon(b, eidolonAt.id, { mid });
  orderEidolon(b, eidolonAt.id);
}

/** The deploy tiles front row first, the middle of a row first: where a greedy player puts the heroes that hold the line. */
export function frontSpots(b: Battle): [number, number][] {
  const spots: [number, number][] = [];
  for (let v = b.board.d - DEPLOY_ROWS; v < b.board.d; v++) for (let u = 0; u < b.board.w; u++) if (standable(tileAt(b.board, u, v))) spots.push([u, v]);
  const mid = (b.board.w - 1) / 2;
  return spots.sort((a, c) => a[1] - c[1] || Math.abs(a[0] - mid) - Math.abs(c[0] - mid) || a[0] - c[0]);
}

/** KEPT-RELICS 4: the relics the bot's army runs carry (`tools/balance.ts --kept` sets them); none by default, so every table is as it was. */
export const BOT_KEPT: { load?: KeptLoadout } = {};

/** The Nemesis War in the bot's runs: off, a save's War is met but never changed (the balance tool's frozen Council); on, each wave is
 *  settled for the War as the page settles it (`tools/nemesis/warBot.ts` grows a Council this way). */
export const WAR_BOT = { settle: false, duels: false, spare: false };

/** Phase 4: the duels the bot fought (with `WAR_BOT.duels` on, it accepts every challenge, its champion the hero named or else its
 *  strongest), for the war simulator's report. */
export const duelLog: { army: string; kind: string; why: string; rank: string; out: 'won' | 'lost' | 'timeout' }[] = [];

/**
 * One attempt at an army from wave 1, as a greedy player: returns the waves won and whether the army fell. Gains XP into `meta`.
 * With `castle` the run takes its buildings (and the library's share of XP); `gear` dresses the squad with the pieces the run finds.
 */
export function playArmy(meta: Meta, armyId: string, seed: number, party: readonly string[], castle: Castle = newCastle(), gear = false, tier = 0, boostFor?: (h: Owned) => Boost): { won: number; cleared: boolean; stars: number } {
  const army = armyById(armyId)!;
  const run: Run = armyRun(seed, armyId, party, castle, tier);
  // (KEPT-RELICS 4: the king's relics the bot's runs carry, as the page's `startRun` snapshots them; none unless a tool sets them)
  if (BOT_KEPT.load) run.keptRelics = BOT_KEPT.load;
  // (the Nemesis War: a save with a War meets its army's nemeses, frozen as the run starts; `WAR_BOT.settle` also names and promotes them)
  if (meta.war) run.nemesis = planRun(meta, run);
  const won = playWaves(meta, run, castle, gear, boostFor);
  // (NEMESIS-DEPTH, idea 4: the run is over: a hunt planned into it whose quarry lives has failed, as `settleRun` settles it on the page)
  if (WAR_BOT.settle && meta.war) endHunt(meta, { ...run, over: true });
  // (NEMESIS-DEPTH, idea 6: and the Informant's runs count down)
  if (WAR_BOT.settle && meta.war) endInformant(meta, armyId, run.seed);
  const cleared = !!run.cleared && won === army.waves.length;
  return { won, cleared, stars: cleared ? armyRules(army, tierOfRun(run), run).filter((r) => r.earned).length : 0 };
}

/** A real new save (FIRST-HOUR 2): the three heroes of a starter pack and nothing else, as a player's first hour has it. `pack` is the
 *  pack's place in `FIXED_PACKS` (unset: the saves take the packs in turn). Earned ranks count without a tap, as `startedMeta`'s do. */
export function newSaveMeta(seed: number, pack?: number): Meta {
  const m = newMeta(seed);
  pickStarter(m, pack ?? seed % STARTER_PACKS);
  delete m.ranked;
  return m;
}

/** The save a tool's climb starts from: `startedMeta` (the old five heroes owned, as every table so far was measured), or with
 *  `--new-save` on the command line a real new save (`newSaveMeta`; `--pack 0` or `--pack 1` fixes its starter pack). */
export function climbMeta(seed: number): Meta {
  const argv = typeof process === 'undefined' ? [] : process.argv;
  if (!argv.includes('--new-save')) return startedMeta(seed);
  const i = argv.indexOf('--pack');
  return newSaveMeta(seed, i >= 0 ? Number(argv[i + 1]) : undefined);
}

/** Play a run of fixed waves to its end as the greedy player (an army's, or the Nemesis War's Muster): returns the last wave won. */
export function playWaves(meta: Meta, run: Run, castle: Castle = run.castle ?? newCastle(), gear = false, boostFor?: (h: Owned) => Boost): number {
  const army = waveArmyOf(run)!;
  let won = 0;
  while (!run.over) {
    autoRound(run, meta, gear);
    // (phase 4: a challenge on the wave, accepted when the bot takes duels; a duel won is the wave won)
    const offer = WAR_BOT.duels ? duelOffer(run) : undefined;
    if (offer) {
      const id = championFor(run, offer)!;
      const h = run.roster.find((x) => x.id === id)!;
      acceptDuel(run, offer, id);
      const d = startDuel(run, offer, id, withoutHall(meta, boostFor?.(h) ?? botBoost(meta, h, run)));
      fight(d);
      const dt = WAR_BOT.settle && meta.war ? playOutTallied(d) : (playOut(d), undefined);
      const out = settleDuelRun(run, d)!;
      duelLog.push({ army: army.id, kind: h.kind, why: offer.why, rank: run.nemesis?.members.find((x) => x.id === offer.id)?.rank ?? '', out });
      if (dt) noteWar(meta, run, d, dt, out === 'won', run.stage);
      if (meta.war?.kneel) (WAR_BOT.spare ? spareKneeler : slayKneeler)(meta);
      if (out === 'won') {
        won = run.stage;
        noteFight(run, d);
        finish(run, true, ratingOf(d, isBossRun(run)).stars);
        gainXp(meta, fightXp(d, xpRate(castle)));
        continue;
      }
    }
    const b = startStage(run);
    autoDeploy(b, run, meta, boostFor);
    fight(b);
    maybeSpells(b, meta, castle);
    maybeEidolon(b, run.stage, army.waves[run.stage - 1]?.boss === 'mid');
    const tally = WAR_BOT.settle && meta.war ? playOutTallied(b) : (playOut(b), undefined);
    const ok = b.phase === 'won';
    if (ok) won = run.stage;
    if (tally) noteWar(meta, run, b, tally, ok, run.stage);
    // (idea 6: the bot slays one kneeling, or spares it with `WAR_BOT.spare`)
    if (meta.war?.kneel) (WAR_BOT.spare ? spareKneeler : slayKneeler)(meta);
    noteFight(run, b);
    finish(run, ok, ratingOf(b, isBossRun(run)).stars);
    gainXp(meta, fightXp(b, xpRate(castle)));
  }
  // (RUN-GEAR: what the run found comes home, worn or to the stash, so the save's later runs fight in it; `RUN_GEAR_KEEP=0`, a tuning
  // switch, leaves it in the run, to see what keeping it does)
  if (typeof process === 'undefined' || process.env?.RUN_GEAR_KEEP !== '0') settleFinds(meta, run);
  return won;
}

/**
 * A date's daily as a greedy player: the starting five and the day's gold, summoning and fielding as `playArmy` does, with the run's lives
 * (when `hearts`, as the page plays it: TEN-LIVES) or without them (a lost wave ends it). Returns the waves won, whether the boss
 * of the day fell, the party's falls (what burnt a heart) and the bonus stars of the clear.
 */
export function playDaily(meta: Meta, date: number, hearts = true, gear = true): { won: number; cleared: boolean; hearts: number; bonus: number; stars: boolean[]; ms: number; lost: number; bossFell: number; bossLost: number } {
  const was = LIVES_RULE.on;
  LIVES_RULE.on = hearts;
  const run: Run = dailyRun(date);
  let won = 0;
  while (!run.over) {
    autoRound(run, meta, gear);
    const b = startStage(run);
    autoDeploy(b, run, meta);
    fight(b);
    maybeSpells(b, meta);
    playOut(b);
    const ok = b.phase === 'won';
    // (TEN-LIVES: a fall is raised inside the fight now, by the run's lives: a lost wave is lost for good)
    if (ok) won = run.stage;
    noteFight(run, b);
    finish(run, ok, ratingOf(b, isBossRun(run)).stars);
    gainXp(meta, fightXp(b, xpRate(newCastle())));
  }
  settleFinds(meta, run);
  LIVES_RULE.on = was;
  return { won, cleared: !!run.cleared, hearts: partyFalls(run), bonus: dailyBonus(run).filter((r) => r.earned).length, stars: dailyBonus(run).map((r) => r.earned), ms: run.tally?.ms ?? 0, lost: run.tally?.lost ?? 0, bossFell: run.tally?.bossFell ?? 0, bossLost: run.tally?.bossLost ?? 0 };
}

/**
 * A week's trial as a greedy player (WEEKLY-TRIAL, `src/sim/trial.ts`): the five the week admits from the save's heroes, summoning and fielding
 * as `playDaily` does, with the run's lives (when `hearts`, as the page plays it). Returns the waves cleared and whether the boss fell; null
 * when the save has no hero the week admits.
 */
export function playTrial(meta: Meta, week: number, hearts = true, gear = true): { won: number; cleared: boolean; five: string[] } | null {
  if (!trialEntrants(meta, week).length && !trialLoans(meta, week).length) return null;
  const was = LIVES_RULE.on;
  LIVES_RULE.on = hearts;
  const run: Run = trialRun(meta, week);
  const five = run.roster.map((h) => h.kind);
  while (!run.over) {
    autoRound(run, meta, gear);
    const b = startStage(run);
    autoDeploy(b, run, meta);
    fight(b);
    maybeSpells(b, meta);
    playOut(b);
    noteFight(run, b);
    finish(run, b.phase === 'won', ratingOf(b, isBossRun(run)).stars);
    gainXp(meta, dropLoanXp(run, fightXp(b, xpRate(newCastle()))));
  }
  settleFinds(meta, run);
  LIVES_RULE.on = was;
  return { won: trialCleared(run), cleared: !!run.cleared, five };
}

/** An army's last wave (its final boss) alone, as a greedy player with a party at the level of `meta`: whether it was won. The waves before it are walked over (their foes made frail), so the gold they pay and the heroes it buys are the campaign's. For tuning the final bosses. */
export function playFinal(meta: Meta, armyId: string, seed: number, party: readonly string[], castle: Castle = newCastle()): boolean {
  const army = armyById(armyId)!;
  const run: Run = armyRun(seed, armyId, party, castle);
  for (;;) {
    autoRound(run, meta, false);
    const b = startStage(run);
    const last = run.stage === army.waves.length;
    if (!last) for (const u of b.units) if (u.side === 'foe') u.hp = u.maxHp = 1;
    autoDeploy(b, run, meta);
    fight(b);
    maybeSpells(b, meta, castle);
    playOut(b);
    if (last) return b.phase === 'won';
    noteFight(run, b);
    finish(run, true, 3);
  }
}

/** A save whose party kinds are all at `level` (and nothing else). */
export function savedAt(level: number, party: readonly string[], seed: number): Meta {
  const m = startedMeta(seed);
  for (const k of party) m.xp[k] = xpFor(level);
  // (`--mastery auto`: the skill levels a player of that hero level has, SKILLS-10)
  if (MASTERY_AUTO) giveMastery(m, party, level);
  return m;
}
