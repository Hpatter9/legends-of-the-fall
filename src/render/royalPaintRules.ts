// KF-SPELLS (docs/notes/kf-spells.md): the owner's paintings of the 45 royal spells KING-FIRST added: which row each spell has, how it is laid on
// the board and when each of its four stages shows. A spell strikes as it is cast (`sim/spells.ts`), so its first stages are its flash of a
// wind-up (`LEAD`, never longer than an effect may lie over a fighter), its strike shows as the number does (`royalStrikeAt`: the number waits for
// it), and the rest breaks up after. One that falls (Inferno, Falling Star) has the whole of its fall for its first stages.
// All widths are of the painted cell, in tiles (`TW`). Pure: no Pixi, no DOM.

import type { SpellId } from '../sim/spells';
import type { School } from '../kingCastRules';
import { BODY } from './onFighterRules';

/** The rows of each school's sheet, top to bottom (`src/art/fx/royal/<school>.webp`, packed by `tools/painted-battle/pack-royal.mjs`). */
export const ROYAL_ROWS = {
  steel: ['shieldBash', 'spearThrow', 'pikeWall', 'ironSkin', 'unbroken'],
  fire: ['ember', 'hearthfire', 'cinders', 'flameLeap', 'phoenix', 'inferno', 'heatHaze'],
  sun: ['sunspark', 'viperStrike', 'radiance', 'dawn'],
  ice: ['iceShard', 'frostArmour', 'hail', 'mendingFrost', 'glacier', 'absoluteZero'],
  storm: ['spark', 'squall', 'staticShock', 'seaSpray', 'ballLightning', 'eyeOfStorm'],
  thorns: ['thornDart', 'rosewater', 'briarLash', 'thornMantle', 'wilt', 'gardensDue'],
  stars: ['moonbeam', 'fallingStar', 'gravityWell', 'comet', 'timeSlip', 'eclipse'],
  death: ['graveBolt', 'boneSpear', 'deathMark', 'corpseBurst', 'armyOfDead'],
} as const satisfies Record<School, readonly SpellId[]>;
export type Royal = (typeof ROYAL_ROWS)[School][number];
export const ROYAL_CELL = 192;

/** How a spell is laid:
 *  - `touch`: on each fighter it strikes, standing at its feet;
 *  - `guard`: round each hero it helps, whose picture has an empty middle (`front`: seen over the hero too, its middle being clear);
 *  - `ground`: standing on the tile it is cast on, or on several of its tiles (`spots`: [u, v, share of the size, ms later]);
 *  - `flat`: laid along the ground on the tile it is cast on;
 *  - `middle`: once, in the middle of all it reaches (a spell over the whole field);
 *  - `line`: on every tile of its row or column, one after another;
 *  - `roll`: rolling along its row or column, bursting on each it strikes;
 *  - `throw`: thrown up its column to the one it strikes;
 *  - `bodies`: on each fallen foe that bursts;
 *  - `rise`: where each one it calls up rises;
 *  - `wall`: standing on each tile of the wall for as long as the wall does. */
export type RoyalLay = 'touch' | 'guard' | 'ground' | 'flat' | 'middle' | 'line' | 'roll' | 'throw' | 'bodies' | 'rise' | 'wall';
export interface RoyalLook {
  lay: RoyalLay;
  /** The cell's width, in tiles. */
  w: number;
  /** The stage that is the strike: the second (it bursts at its height) or the third (it flies, then bursts). */
  hit: 1 | 2;
  /** How long it plays after its strike (ms). */
  ms: number;
  /** Where its foot is in the cell (its height's share), if not the painter's ground line; and its middle, if not the cell's. */
  foot?: number;
  mid?: number;
  front?: true;
  spots?: readonly (readonly [number, number, number, number])[];
  /** A bolt that flies in: where its head is in its second stage (shares of the cell), and where it comes from (in tiles, from the struck). */
  flight?: { head: readonly [number, number]; from: readonly [number, number] };
  /** It is painted going right and up: turned round to go the board's way. */
  aimed?: true;
}
/** The painter's ground line, a little above it: a picture's front rim lies nearer than its middle. */
export const GROUND_LINE = 0.835;
const spread = (r: number, share: number, late: number): readonly (readonly [number, number, number, number])[] => [[0, 0, 1, 0], [-r, -r, share, late], [r, -r, share, late * 0.5], [-r, r, share, late * 0.7], [r, r, share, late]];

export const ROYAL_LOOKS: Readonly<Record<Royal, RoyalLook>> = {
  // (Steel)
  shieldBash: { lay: 'touch', w: 2.1, hit: 1, ms: 620 },
  spearThrow: { lay: 'throw', w: 2.4, hit: 2, ms: 560, foot: 0.92, mid: 0.75 },
  pikeWall: { lay: 'wall', w: 1.15, hit: 2, ms: 420 },
  ironSkin: { lay: 'guard', w: 1.9, hit: 1, ms: 1000, front: true },
  unbroken: { lay: 'guard', w: 2.3, hit: 1, ms: 1100 },
  // (Fire)
  ember: { lay: 'touch', w: 1.9, hit: 2, ms: 620, flight: { head: [0.2, 0.75], from: [1.5, -1.3] } },
  hearthfire: { lay: 'guard', w: 1.8, hit: 1, ms: 1000, front: true },
  cinders: { lay: 'ground', w: 3.1, hit: 1, ms: 720, aimed: true },
  flameLeap: { lay: 'ground', w: 3.5, hit: 1, ms: 760 },
  phoenix: { lay: 'guard', w: 2.5, hit: 1, ms: 1250 },
  inferno: { lay: 'ground', w: 2.9, hit: 1, ms: 900, spots: spread(1.5, 0.72, 34) },
  heatHaze: { lay: 'guard', w: 1.9, hit: 1, ms: 1000 },
  // (Sun)
  sunspark: { lay: 'touch', w: 2.2, hit: 2, ms: 560, flight: { head: [0.6, 0.55], from: [-1.0, -1.7] } },
  viperStrike: { lay: 'touch', w: 2.0, hit: 1, ms: 680 },
  radiance: { lay: 'guard', w: 2.0, hit: 1, ms: 1050, front: true },
  dawn: { lay: 'middle', w: 4.6, hit: 1, ms: 1300 },
  // (Ice)
  iceShard: { lay: 'touch', w: 1.9, hit: 2, ms: 600, flight: { head: [0.14, 0.83], from: [1.5, -1.5] } },
  frostArmour: { lay: 'guard', w: 1.9, hit: 1, ms: 1050, front: true },
  hail: { lay: 'ground', w: 2.5, hit: 1, ms: 760, spots: spread(1.5, 0.9, 34) },
  mendingFrost: { lay: 'guard', w: 1.9, hit: 1, ms: 1050, front: true },
  glacier: { lay: 'line', w: 1.7, hit: 2, ms: 900 },
  absoluteZero: { lay: 'touch', w: 2.0, hit: 2, ms: 820 },
  // (Storm)
  spark: { lay: 'touch', w: 1.9, hit: 1, ms: 460 },
  squall: { lay: 'ground', w: 4.6, hit: 1, ms: 1400 },
  staticShock: { lay: 'flat', w: 4.4, hit: 1, ms: 620, foot: 0.5 },
  seaSpray: { lay: 'guard', w: 1.9, hit: 1, ms: 1000, front: true },
  ballLightning: { lay: 'roll', w: 1.9, hit: 2, ms: 520, foot: 0.62 },
  eyeOfStorm: { lay: 'touch', w: 2.2, hit: 1, ms: 700 },
  // (Thorns)
  thornDart: { lay: 'touch', w: 1.8, hit: 2, ms: 600, flight: { head: [0.9, 0.7], from: [-1.7, -0.7] } },
  rosewater: { lay: 'guard', w: 1.9, hit: 1, ms: 1050, front: true },
  briarLash: { lay: 'line', w: 1.7, hit: 1, ms: 700 },
  thornMantle: { lay: 'guard', w: 1.9, hit: 1, ms: 1100, front: true },
  wilt: { lay: 'ground', w: 3.9, hit: 1, ms: 900, foot: 0.7 },
  gardensDue: { lay: 'touch', w: 2.2, hit: 2, ms: 760 },
  // (Stars)
  moonbeam: { lay: 'touch', w: 2.1, hit: 1, ms: 700 },
  fallingStar: { lay: 'ground', w: 2.7, hit: 2, ms: 720 },
  gravityWell: { lay: 'ground', w: 3.3, hit: 1, ms: 980 },
  comet: { lay: 'roll', w: 2.6, hit: 2, ms: 480, foot: 0.75 },
  timeSlip: { lay: 'guard', w: 1.8, hit: 1, ms: 1000, front: true },
  eclipse: { lay: 'middle', w: 4.2, hit: 1, ms: 1500 },
  // (Death)
  graveBolt: { lay: 'touch', w: 2.0, hit: 2, ms: 660, mid: 0.36, flight: { head: [0.18, 0.72], from: [1.5, -1.2] } },
  boneSpear: { lay: 'line', w: 1.7, hit: 1, ms: 760 },
  deathMark: { lay: 'touch', w: 2.2, hit: 2, ms: 800 },
  corpseBurst: { lay: 'bodies', w: 2.9, hit: 1, ms: 820 },
  armyOfDead: { lay: 'rise', w: 1.9, hit: 2, ms: 900 },
};
export const isRoyal = (id: string): id is Royal => id in ROYAL_LOOKS;
export const schoolOf = (id: Royal): School => (Object.keys(ROYAL_ROWS) as School[]).find((s) => (ROYAL_ROWS[s] as readonly string[]).includes(id))!;
/** A sheet's name among those kept ready for a fight (`texReadyRules.ts`): a fight keeps only the schools its king's spells are of. */
export const royalSheet = (s: School): string => `royal-${s}`;

/** The wind-up before the strike, by which stage strikes: never longer than an effect may lie over a fighter. */
export const LEAD: Readonly<Record<1 | 2, number>> = { 1: 60, 2: 120 };
/** How long a thing that runs along a row or column takes over all of it (ms). */
export const RUN_MS = 190;
/** A line's stagger (ms): when it comes to the tile `i` of `n`, nearest the king first. */
export const lineAt = (i: number, n: number): number => (n < 2 ? 0 : (RUN_MS * i) / (n - 1));

/** How long a thing that falls is seen coming down (ms). */
export const FALL_MS = 240;

/** The stage showing `t` ms into a picture whose strike is `lead` ms in: the stages before the strike share the lead, the strike holds a little
 *  over a third of `ms`, and the rest share what is left; `mix` is how far the next has come through (none before the strike: that is quick).
 *  Null before it begins and once it is over. */
export function royalStage(t: number, hit: 1 | 2, lead: number, ms: number): { i: number; mix: number; alpha: number } | null {
  if (t < 0 || t >= lead + ms) return null;
  // (a long lead is a fall: its last stage before the strike is the coming down alone)
  if (t < lead) return { i: hit === 2 && t >= (lead > 2 * FALL_MS ? lead - FALL_MS : lead / 2) ? 1 : 0, mix: 0, alpha: Math.min(1, lead > 2 * FALL_MS ? t / 160 : 1) };
  const after = (t - lead) / ms;
  const rest = 3 - hit;
  // (the strike to HOLD of it, each stage after it an even share)
  const HOLD = hit === 1 ? 0.34 : 0.42;
  const part = (1 - HOLD) / rest;
  const k = after < HOLD ? 0 : 1 + Math.min(rest - 1, Math.floor((after - HOLD) / part));
  const from = k ? HOLD + (k - 1) * part : 0;
  const len = k ? part : HOLD;
  const u = (after - from) / len;
  const mix = k < rest ? Math.max(0, (u - 0.62) / 0.38) : 0;
  return { i: hit + k, mix, alpha: k === rest ? Math.min(1, (1 - u) / 0.55) : 1 };
}

/** How strongly a picture lies over a fighter's body: whole from its strike for no longer than a flash may, then as thin as a painted bit may be
 *  (`onFighterRules.ts`); the same picture is drawn whole behind the body. */
export const overBody = (sinceStrike: number, front = false): number => (sinceStrike < BODY.FLASH_MS ? 1 : Math.max(front ? FRONT_ALPHA : BODY.CEILING, 1 - (sinceStrike - BODY.FLASH_MS) / 90));
/** One painted round an empty middle covers less than a third of the body in it, so it may stay this strong over it. */
export const FRONT_ALPHA = 0.5;
/** Its size as it strikes: a little over, settling. */
export const strikePop = (sinceStrike: number): number => (sinceStrike < 0 ? 0.9 : 1 + 0.12 * Math.max(0, 1 - sinceStrike / 130));
