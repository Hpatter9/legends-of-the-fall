// The order and the pace of a draw's results, as plain data (no Pixi, no DOM, no sound), so a test can check them. The gacha has already
// decided the pull; this only says in what order it is told. RAVENS 2b: the summoning show, the tarot cards and their rules are gone with
// what drew them; a draw is the Rookery's flight (`rookeryRules.ts`), its replies landing in `drawOrder`'s order.

import type { Pull } from '../sim/meta';

/** The first moments of an arrival, and of its last beat, let a tap go (so a double tap cannot skip a hero). */
export const SKIP_GUARD_MS = 450;

/** How long a hero's arrival stays on its name before going on by itself to the next hero (all but the last; a tap goes sooner). */
export const HERO_ONWARD_MS = 1800;

export interface DrawOrder {
  /** The pleas and renewed oaths (every pull that is not a hero answering), in the order drawn. */
  cards: number[];
  /** The heroes who answer, in the order drawn: each an arrival after every reply is in. */
  heroes: number[];
  /** The hero whose arrival is held until a tap (the last); -1 with no hero answering. */
  held: number;
}

/** The order a draw's results are told in: the pleas and oaths first, then the heroes who answer. */
export function drawOrder(got: readonly Pick<Pull, 'isNew'>[]): DrawOrder {
  const cards: number[] = [];
  const heroes: number[] = [];
  got.forEach((p, i) => (p.isNew ? heroes : cards).push(i));
  return { cards, heroes, held: heroes.length ? heroes[heroes.length - 1] : -1 };
}

/** SUMMON-SMOOTH: "Flip all" turns cards still face down one after another this far apart, not all in one step (the Relic Altar's cards,
 *  `relicAltar.ts`; the heroes' cards are gone). */
export const FLIP_ALL_GAP_MS = 90;
/** When each of `n` cards still face down turns after "Flip all" is pressed (ms). */
export const flipAllTimes = (n: number): number[] => Array.from({ length: Math.max(0, n) }, (_, i) => i * FLIP_ALL_GAP_MS);
