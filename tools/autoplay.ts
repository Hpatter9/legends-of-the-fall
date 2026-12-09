// A greedy player for the armies, shared by the balance report (`tools/balance.ts`) and the tests: it summons whenever
// the gold allows, takes the best free pick of an event, fields the five strongest heroes (fighters in front, shooters
// behind, on high ground; see `src/sim/autoplay.ts`, which the Auto button and the auto-replay share) and plays an army's waves from wave 1 until a fight is lost or the last boss falls. Hero levels come from, and
// XP goes into, the save's meta, as the page does.

import { withoutHall } from '../src/sim/hall';
import { PROVISIONS, oathOffer, provisionsOf, swearOath } from '../src/sim/calJourney';
import { DEPLOY_ROWS, standable, tileAt } from '../src/sim/board';
import { fight, place, playOut, type Battle, type Boost } from '../src/sim/battle';
import { planRun } from '../src/sim/revenge';
import { noteWar } from '../src/sim/council';
import { endHunt } from '../src/sim/hunt';
import { endInformant, slayKneeler, spareKneeler } from '../src/sim/spare';
import { acceptDuel, championFor, duelOffer, settleDuelRun, startDuel } from '../src/sim/duel';
import { playOutTallied } from '../src/sim/nemesisLog';
import { chooseOption, leaveEvent } from '../src/sim/events';
import { fightXp, gainXp, xpFor } from '../src/sim/levels';
import { newCastle, xpRate, type Castle } from '../src/sim/castle';
import { newMeta, pickStarter, startedMeta, type Meta } from '../src/sim/meta';
import { STARTER_PACKS } from '../src/sim/starter';
import { ARMIES, armyById, armyCleared } from '../src/sim/armies';
import { LIVES_RULE } from '../src/sim/lives';
import { partyFalls, armyRun, finish, isBossRun, noteFight, squadLimit, startStage, summon, tierOfRun, waveArmyOf, type Owned, type Run } from '../src/sim/run';
import { autoMerge } from '../src/sim/merge';
import { heroLevel, localBoost } from '../src/sim/climb';
import { armyRules } from '../src/sim/armyStars';
import { ratingOf } from '../src/sim/stars';
import { autoDeploy, autoRound, botBoost, dressSquad, strengthOf } from '../src/sim/autoplay';
import { settleFinds } from '../src/sim/runGear';
import { UNITS } from '../src/sim/units';
import { takeRelic } from '../src/sim/elites';
import { buy, hire, choices, sideChoices, clearNode, enterNode, finishMystery, finishTower, mapFor, openTreasure, rest, takeXp, train, type MapNode, type NodeKind } from '../src/sim/tower';
import { calamityRun, dailyBonus, dailyRun, towerRun } from '../src/sim/modes';
import { dropLoanXp, trialCleared, trialLoans, trialEntrants, trialRun } from '../src/sim/trial';
import { chooseAltar, pendingAltar } from '../src/sim/rift';
import { squadHealth } from '../src/sim/health';
import { CAL_MAPS, CAL_ROWS } from '../src/sim/calamity';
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

/** The deploy tiles front row first, the middle of a row first: where the tower climb's greedy player puts the heroes that hold the line. */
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


/** One fight of a climb, as the balance tool wants it: the map, the heroes that fought, the mean share of their hp the fight took (a fallen hero is a whole one), the heroes that fell, the squad's mean hp share at the end, and whether it was won. */
export interface FightLog {
  map: number;
  kind: string;
  heroes: number;
  lost: number;
  fell: number;
  left: number;
  won: boolean;
}
/** The fights of every climb played since the log was last emptied (the balance tool reads and empties it). */
export const fightLog: FightLog[] = [];

/** Fields the five strongest of the run's roster (fighters in front, shooters behind) and plays the node's battle out. Returns the battle. */
function fightNode(meta: Meta, run: Run): Battle {
  const squad = [...run.roster].sort((a, b) => strengthOf(meta, b, run) - strengthOf(meta, a, run)).slice(0, squadLimit(run));
  const before = squad.map((h) => run.tower!.hp[String(h.id)] ?? 1);
  run.squad = squad.map((h) => h.id);
  dressSquad(run, meta);
  const b = startStage(run);
  const spots = frontSpots(b);
  const order = [...squad].sort((a, c) => Number(UNITS[a.kind].range > 1) - Number(UNITS[c.kind].range > 1));
  order.forEach((h, i) => place(b, h.kind, spots[i][0], spots[i][1], h.id, { ...(run.local ? localBoost(h, run) : botBoost(meta, h, run)), carry: run.tower!.hp[String(h.id)] }));
  fight(b);
  maybeSpells(b, meta, run.castle ?? newCastle());
  playOut(b);
  const ends = squad.map((h) => {
    const u = b.units.find((x) => x.side === 'hero' && x.tag === h.id);
    return u && u.alive ? u.hp / u.maxHp : 0;
  });
  fightLog.push({
    map: run.tower!.act,
    kind: run.tower!.cur?.kind ?? 'fight',
    heroes: squad.length,
    lost: ends.reduce((n, e, i) => n + Math.max(0, before[i] - e), 0) / squad.length,
    fell: ends.filter((e) => e === 0).length,
    left: ends.reduce((n, e) => n + e, 0) / squad.length,
    won: b.phase === 'won',
  });
  return b;
}

/** How much a greedy player wants each node now: hurt parties want fires and shops, healthy ones elites, the rich shops. */
function wantOf(run: Run, n: MapNode): number {
  const hurt = 1 - squadHealth(run);
  const want: Record<NodeKind, number> = {
    fight: 3,
    elite: squadHealth(run) > 0.7 ? 5 : 1,
    recruit: run.mode?.kind === 'calamity' && run.roster.length < squadLimit(run) ? 7 : 1,
    campfire: 2 + 9 * hurt,
    shop: run.gold >= 80 ? 4 + 4 * hurt : 1 + 3 * hurt,
    treasure: 6,
    mystery: 3.5,
    boss: 9,
  };
  return want[n.kind];
}

/** What the greedy player does at a shop: a draught when hurt, then the relics, gear and heroes it can afford, dearest first. */
function shopAll(run: Run): void {
  const stock = run.tower!.cur!.shop!;
  for (let again = true; again; ) {
    again = false;
    const hurt = squadHealth(run) < 0.6;
    const order = stock.map((it, i) => ({ it, i })).filter((x) => !x.it.sold && x.it.cost <= run.gold).sort((a, b) => Number(b.it.kind === 'heal' && hurt) - Number(a.it.kind === 'heal' && hurt) || Number(a.it.kind === 'heal' || a.it.kind === 'elixir') - Number(b.it.kind === 'heal' || b.it.kind === 'elixir') || b.it.cost - a.it.cost);
    for (const { it, i } of order) {
      if ((it.kind === 'heal' || it.kind === 'elixir') && squadHealth(run) > 0.75) continue;
      if (buy(run, i)) {
        again = true;
        break;
      }
    }
  }
}

/**
 * One climb of the endless tower as a greedy player: picks the node it wants most from those joined to the last, spends at shops,
 * rests when hurt, opens every chest and takes the first option of a mystery. Plays until a fight is lost or `maxFloors`
 * floors are cleared. Gains the fights' XP (and the campfires') into `meta`. Returns the floors cleared and the bosses felled.
 */
export function playTower(meta: Meta, seed: number, party: readonly string[] = meta.party, castle: Castle = newCastle(), maxFloors = 90, lasting = false): { floors: number; bosses: number; act: number; level: number } {
  const run = towerRun(seed, { ...meta, party: [...party], castle } as Meta);
  // (`lasting`: the heroes fight at the meta's levels, as a tower run saved before the climbs were reset does)
  if (lasting) run.local = false;
  return playClimb(meta, run, maxFloors);
}

/** What a greedy player hires at a recruit node: the dearest it can afford, while the squad has room. */
function hireAll(run: Run): void {
  const stock = run.tower!.cur!.hires!;
  for (let again = true; again; ) {
    again = false;
    const order = stock.map((h, i) => ({ h, i })).filter((x) => !x.h.hired && x.h.cost <= run.gold).sort((a, b) => b.h.cost - a.h.cost || a.i - b.i);
    for (const { i } of order) {
      if (hire(run, i)) {
        again = true;
        break;
      }
    }
  }
}

/** One calamity (at an ascension level) as a greedy player: the heroes hired whenever the gold allows. Returns the maps cleared, the floors, whether it was cleared whole and the heroes held. */
export function playCalamity(meta: Meta, seed: number, hero: string, castle: Castle = newCastle(), ascension = 0, prep?: (run: Run) => void): { maps: number; floors: number; cleared: boolean; heroes: number; level: number } {
  // (the ascension asked for is open: the meta has cleared the one before)
  const run = calamityRun(seed, { ...meta, castle, ...(ascension ? { calamity: { best: 6, clears: 1, asc: ascension - 1 } } : {}) } as Meta, hero, ascension);
  // (`prep` can turn the new run into another shape first: e.g. a calamity saved before the Rift Sanctuary, `legacyCalamity`)
  prep?.(run);
  const r = playClimb(meta, run, 80);
  return { maps: run.tower!.bosses, floors: r.floors, cleared: !!run.cleared, heroes: run.roster.length, level: r.level };
}

/** Turn a new calamity run into one saved before the Rift Sanctuary and its altars: the six-map graph, no starter altar (a save from main before CAL-RIFT). */
export function legacyCalamity(run: Run): void {
  const t = run.tower!;
  delete run.rift;
  t.rows = [...CAL_ROWS];
  t.maps = CAL_MAPS;
  t.map = mapFor(run, 1);
}

/** The node kind and act of the fight the last climb lost (for tuning). */
export let lostAt = '';
/** The starting hero's level after each boss of the last calamity (index 0 is map 1's), and at its end (for tuning). */
export let starterLevels: number[] = [];
export let starterEnd = 1;
/** After each boss of the last calamity: the share of the roster at tier 2 or more, and at tier 3 (for tuning `CAL_TIER_LEVELS`), and the starting hero's tier. */
export let tierShares: { t2: number; t3: number; starter: number }[] = [];

/**
 * The greedy explorer's policy on a calamity's free map: clear every spot it can reach, the best-wanted first (fires and shops when hurt, recruits while there is room, a hoard
 * always, a mini-boss while the squad is hale), take each hidden side spot as it shows (a hoard always, a mini-boss while the squad is above 70%), look in again at a cleared shop with
 * 70 gold or more before the boss, and only then face the boss: so a map is cleared in full before the next. `--explore n` of the balance tool limits it to the first n spots a map.
 */
export const explore = { visitShops: true, limit: Infinity };

function playClimb(meta: Meta, run: Run, maxFloors: number): { floors: number; bosses: number; act: number; level: number } {
  lostAt = '';
  starterLevels = [];
  tierShares = [];
  const calamity = run.mode?.kind === 'calamity';
  const starter = run.roster[0];
  const again = new Set<string>();
  let guard = 0;
  while (!run.over && run.stage <= maxFloors && guard++ < 2000) {
    const altar = pendingAltar(run);
    if (altar) chooseAltar(run, altar === 'patron' ? 'bastion' : altar === 'offering' ? 'vitality' : 'together');
    // (the tower's greedy player summons while the gold lasts; a calamity hires instead)
    // (summons while the gold lasts, merging every pair as the Auto merge button does; a calamity has no merging)
    if (!calamity) autoMerge(run);
    while (!calamity && summon(run)) autoMerge(run);
    const front = choices(run);
    const others = calamity ? front.filter((n) => n.kind !== 'boss') : front;
    const cleared = calamity ? run.tower!.path.length : 0;
    const pick = [...(others.length && cleared < explore.limit ? others : front)].sort((a, b) => wantOf(run, b) - wantOf(run, a) || a.id - b.id)[0];
    // (a hidden side spot of a calamity's map is taken when it is there: a hoard always, a mini-boss while the squad is hale)
    const side = calamity && cleared < explore.limit ? sideChoices(run).find((s) => s.kind === 'treasure' || squadHealth(run) > 0.7) : undefined;
    // (nothing left but the boss: a look in at a shop it has cleared, with gold to spend, first)
    let shopId: number | undefined;
    if (calamity && !run.rift?.expedition && explore.visitShops && (!others.length || cleared >= explore.limit) && run.gold >= 70) {
      const t = run.tower!;
      shopId = t.map.find((n) => n.kind === 'shop' && t.path.includes(n.id) && !again.has(`${t.act}:${n.id}`))?.id;
      if (shopId !== undefined) again.add(`${t.act}:${shopId}`);
    }
    if (!pick && shopId === undefined && !side) break;
    if (!enterNode(run, side ? side.id : shopId ?? pick.id)) break;
    const cur = run.tower!.cur!;
    const fightIt = () => {
      const b = fightNode(meta, run);
      const ok = b.phase === 'won';
      if (!ok) lostAt = `${cur.kind}${run.tower!.act}`;
      if (ok && calamity && cur.kind === 'boss') starterLevels.push(-1);
      if (!run.local) gainXp(meta, fightXp(b, xpRate(run.castle ?? newCastle())));
      finishTower(run, b, ok, ratingOf(b, cur.kind === 'boss').stars);
      if (starterLevels.length && starterLevels[starterLevels.length - 1] === -1) {
        starterLevels[starterLevels.length - 1] = heroLevel(starter);
        const n = run.roster.length;
        tierShares.push({ t2: run.roster.filter((h) => h.grade >= 2).length / n, t3: run.roster.filter((h) => h.grade >= 3).length / n, starter: starter.grade });
      }
      // (an elite offers three relics: the greedy player takes the first, a piece of a set it has begun when there is one)
      if (run.tower!.offer) takeRelic(run, run.tower!.offer[0]);
    };
    if (cur.fight) fightIt();
    else if (cur.kind === 'campfire') {
      // (DEPTH-BUILD: the greedy bot rests while it has provisions, and trains when it has none, `calJourney.ts`)
      const fed = !(run.mode?.kind === 'calamity' && run.rift && PROVISIONS.on) || provisionsOf(run.tower!.journey) > 0;
      // (DEPTH-BUILD: CAL_OATHS=1 has the bot swear every oath a campfire offers, in place of its rest or training, to measure them)
      const oath = process.env.CAL_OATHS === '1' && run.mode?.kind === 'calamity' && run.rift ? oathOffer(run.seed, run.tower!.act, cur.id, run.tower!.journey) : undefined;
      if (oath) {
        swearOath((run.tower!.journey ??= {}), oath);
        cur.camp = 'oath';
      } else if (squadHealth(run) < 0.75 && fed) rest(run);
      else {
        const hero = [...run.roster].sort((a, b) => strengthOf(meta, b) - strengthOf(meta, a))[0];
        const t = train(run, hero.id);
        if (t) gainXp(meta, { [t.kind]: t.xp });
      }
      clearNode(run);
    } else if (cur.kind === 'recruit') {
      hireAll(run);
      clearNode(run);
    } else if (cur.kind === 'shop') {
      shopAll(run);
      clearNode(run);
    } else if (cur.kind === 'treasure') {
      openTreasure(run);
      clearNode(run);
    } else {
      // (the first option, but the greedy player never gives a hero away: an offering is passed over)
      while (run.event) {
        const i = run.event.options.findIndex((o) => !(o.effect.t === 'mystery' && o.effect.act.k === 'sacrifice'));
        if (chooseOption(run, Math.max(0, i)) === null) leaveEvent(run);
      }
      finishMystery(run);
      // (a mimic's chest turns into a fight; a trainer's lesson goes into the meta)
      const xp = takeXp(run);
      if (xp) gainXp(meta, xp);
      if (run.tower!.cur?.fight) fightIt();
    }
  }
  starterEnd = heroLevel(starter);
  settleFinds(meta, run);
  return { floors: calamity ? run.tower!.spots ?? 0 : run.stage - 1, bosses: run.tower!.bosses, act: run.tower!.act, level: run.roster.reduce((n, h) => n + heroLevel(h), 0) / run.roster.length };
}
