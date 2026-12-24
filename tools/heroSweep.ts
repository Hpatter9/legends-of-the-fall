import { isMythic } from '../src/sim/mythicRules';
// The hero sweep: random five-hero teams on the field bands, played headless with the sim. `tools/balance.ts` prints it as
// table 1 (hero value) and `test/hero-balance.test.ts` holds every hero to the roster average. Every fight is seeded, so the
// same numbers come out again on the same code.

import { DEPLOY_ROWS, standable, tileAt, type Area } from '../src/sim/board';
import { fight, place, startBattle, stepBattle, type Battle, type Boost, type Stage } from '../src/sim/battle';
import { FIELD_BANDS } from '../src/sim/foes';
import { gradeBoost, stageBoost } from '../src/sim/run';
import { mixSeed, Rng } from '../src/sim/rng';
import { ALL_HEROES, COMING_HEROES, UNITS } from '../src/sim/units';
import type { EquipStats } from '../src/sim/equipment';
import { masteryAt, MASTERY_AUTO } from './skills/mastery';

export const TEAM = 5;

/** The level every hero's three skills fight at (the skills overhaul's batch 5, `skillLevels.ts`): `--skill-level <1-5>` on the command line, or
 *  `SKILL_LEVEL` in the environment (which the tools' forked children inherit). Level 1, the default, is the skills as learnt. */
const argLevel = process.argv.includes('--skill-level') ? process.argv[process.argv.indexOf('--skill-level') + 1] : process.env.SKILL_LEVEL;
export const SWEEP_SKILL_LEVEL = Math.max(1, Math.min(5, Math.floor(Number(argLevel ?? 1)) || 1));
if (SWEEP_SKILL_LEVEL > 1) process.env.SKILL_LEVEL = String(SWEEP_SKILL_LEVEL);

/** A sweep hero's boost: its grade and level, and its skills at `SWEEP_SKILL_LEVEL` (or, with `--mastery auto`, at the levels a player of that
 *  hero level has, `tools/skills/mastery.ts`). */
export function sweepBoost(grade: number, level: number): Boost {
  const lv = MASTERY_AUTO ? masteryAt(level) : [SWEEP_SKILL_LEVEL, SWEEP_SKILL_LEVEL, SWEEP_SKILL_LEVEL];
  return { ...gradeBoost(grade, 0, level), ...(lv.some((x) => x > 1) ? { skillLv: lv } : {}) };
}

/** The boost of a field band at stage s: a field band has no boss, even on a boss stage. */
export const fieldBoost = (s: number): Stage => ({ ...stageBoost(s), boss: undefined });

/** The heroes the sweep draws teams from: the roster, and with `COMING=1` in the environment (which the tools' forked children inherit)
 *  the coming heroes too (docs/notes/twenty-heroes.md), so the tuner can tune them against the roster before they join. */
// Mythics have a separate power budget and cannot be stacked. Their trials and
// composition are tested separately; this preserves ordinary hero parity.
export const SWEEP_POOL: readonly string[] = (process.env.COMING === '1' ? [...ALL_HEROES, ...COMING_HEROES] : ALL_HEROES).filter(k => !isMythic(k));

/** A random team of `TEAM` different hero kinds (from every hero there is). */
export function pickTeam(rng: Rng): string[] {
  const pool = [...SWEEP_POOL];
  const team: string[] = [];
  for (let i = 0; i < TEAM; i++) team.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]);
  return team;
}

/** The deploy tiles (the heroes' rows), shuffled by the side stream `rng`, so a team lands at random. */
export function deploySpots(b: Battle, rng: Rng): [number, number][] {
  const spots: [number, number][] = [];
  for (let v = b.board.d - DEPLOY_ROWS; v < b.board.d; v++) for (let u = 0; u < b.board.w; u++) if (standable(tileAt(b.board, u, v))) spots.push([u, v]);
  for (let i = spots.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  return spots;
}

/** What the sweep's fights are laid with beyond their stage: the level of the land's traps and hazards (0, none, unless a tool sets it). */
export const SWEEP: { hazards: number; /** What a hero wears in the sweep beyond its level (FIX-PAID 3: its talents, `tools/fix-paid/pow-sweep.ts`); nothing unless a tool sets it. */ equip?: (kind: string) => EquipStats | undefined; /** The lands the sweep's fights are played on in turn, each band on each (MAP-SENSE); nothing unless a tool sets it: every fight is on the highlands, `makeBoard`'s own. */ lands?: readonly Area[] } = { hazards: 0 };

const dressed = (kind: string, boost: Boost): Boost => {
  const equip = SWEEP.equip?.(kind);
  return equip ? { ...boost, equip } : boost;
};

export interface Played {
  won: boolean;
  /** Damage each hero kind dealt, and took, in this fight. */
  dealt: Map<string, number>;
  taken: Map<string, number>;
}

/**
 * One fight: the foes of `band` (boosted by `foes`) against `team`, placed at random on the heroes' rows, every hero at
 * `grade` (1 = plain, 2 = merged once) and `level` (a hero's ultimate unlocks at `ULT_LEVEL`). The placing draws from a side stream of the seed, so it is the same every time.
 */
export function play(seed: number, band: string, foes: Stage, team: string[], grade = 1, level = 1): Played {
  // (LIVING-FIELDS: a fight made outside a run has no traps or hazards; the balance tools set a level so the table sees them: `tools/living-fields/switch.ts`)
  const b = startBattle(seed, band, SWEEP.hazards ? { ...foes, hazards: SWEEP.hazards } : foes);
  const spots = deploySpots(b, new Rng(mixSeed(seed, 0xba1a)));
  team.forEach((id, i) => place(b, id, spots[i][0], spots[i][1], undefined, dressed(id, sweepBoost(grade, level))));
  const out: Played = { won: false, dealt: new Map(), taken: new Map() };
  // (the events name fighters by id; a fighter can be added mid-fight, so look each one up as it comes)
  const unitOf = (id: number) => b.units.find((x) => x.id === id)!;
  fight(b);
  while (b.phase === 'fight') {
    for (const e of stepBattle(b)) {
      if (e.kind !== 'hit') continue;
      const by = unitOf(e.by);
      const to = unitOf(e.to);
      if (UNITS[by.def].side === 'hero' && UNITS[to.def].side === 'foe') out.dealt.set(by.def, (out.dealt.get(by.def) ?? 0) + e.dmg);
      if (UNITS[to.def].side === 'hero' && UNITS[by.def].side === 'foe') out.taken.set(to.def, (out.taken.get(to.def) ?? 0) + e.dmg);
    }
  }
  out.won = b.phase === 'won';
  return out;
}

/** What a sweep counts: how many of the random teams each hero was in, and how many of those won. */
export interface Tally {
  inN: Map<string, number>;
  inW: Map<string, number>;
}

/** How many of the random teams (over `games` fights at `stage`, from seed `seedOffset` + 1) each hero was in, and how many of those won.
 *  `part` of `parts` plays only every `parts`-th fight from `part` on (TEST-SPLIT: each fight has a seed of its own, so the parts can be played
 *  side by side and added up, `addTallies`, to the very same table). */
export function heroTally(games: number, stage: number, seedOffset = 0, level = 1, part = 0, parts = 1): Tally {
  const inN = new Map<string, number>(SWEEP_POOL.map((h) => [h, 0]));
  const inW = new Map<string, number>(SWEEP_POOL.map((h) => [h, 0]));
  for (let g = part; g < games; g += parts) {
    const seed = g + 1 + seedOffset;
    const team = pickTeam(new Rng(mixSeed(seed, 0x7ea4)));
    const area = SWEEP.lands?.[Math.floor(g / FIELD_BANDS.length) % SWEEP.lands.length];
    const won = play(seed, FIELD_BANDS[g % FIELD_BANDS.length], area ? { ...fieldBoost(stage), area } : fieldBoost(stage), team, 1, level).won;
    for (const h of team) {
      inN.set(h, inN.get(h)! + 1);
      if (won) inW.set(h, inW.get(h)! + 1);
    }
  }
  return { inN, inW };
}

/** The parts of a sweep added up. */
export function addTallies(parts: readonly Tally[]): Tally {
  const sum = (k: keyof Tally) => new Map(SWEEP_POOL.map((h) => [h, parts.reduce((n, p) => n + (p[k].get(h) ?? 0), 0)]));
  return { inN: sum('inN'), inW: sum('inW') };
}

/** Each hero's win rate (percent) in the random teams it was in, and its lift over the roster average, from a sweep's counts. */
export function liftsOf({ inN, inW }: Tally): { kind: string; win: number; lift: number }[] {
  const win = SWEEP_POOL.map((h) => (100 * inW.get(h)!) / Math.max(1, inN.get(h)!));
  const average = win.reduce((a, b) => a + b, 0) / win.length;
  return SWEEP_POOL.map((kind, i) => ({ kind, win: win[i], lift: win[i] - average }));
}

/** Each hero's win rate (percent) in the random teams it was in, over `games` fights at `stage` (every hero at `level`), and its lift over the roster average. */
export const heroLifts = (games: number, stage: number, seedOffset = 0, level = 1): { kind: string; win: number; lift: number }[] =>
  liftsOf(heroTally(games, stage, seedOffset, level));
