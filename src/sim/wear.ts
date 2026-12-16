// What mending worn gear cost (the owner's ask: "If gear is going to be purchasable, it needs to be able to break. So it can either be
// replaced or be repaired."; docs/notes/shop-books-gear.md). A piece wore a point for each wave a hero fought in it, kept as
// `Equipment.wear` (points lost). With the gear gone (KEPT-RELICS 4 and 5) nothing wears or is mended any more: what is kept is the price,
// for the pay-back of a save's gear, which pays what mending each worn piece would have cost (`gearGone.ts`). Pure rules: no Pixi, no DOM,
// no randomness.

import type { Equipment } from './equipment';

/** Crowns a point of repair cost by grade, at item level 1 (index 0 is unused): SEVEN-SLOT GEAR's economy, 1.6 times the old 0.2 to 0.55
 *  (the owner's answer to the design's question 4). */
export const REPAIR: readonly number[] = [0, 0.32, 0.4, 0.56, 0.72, 0.88];
/** Each enchanting glyph made a piece's repairs this much dearer. */
export const GLYPH_REPAIR = 0.25;
/** The castle's Armoury took this much off repairs a level (up to 28% at level 7). */
export const ARMOURY_REPAIR_CUT = 0.04;

/** What mending `points` of a piece cost, with an Armoury of `armoury` levels: the grade's price a point, a little more for each item level
 *  and a quarter more for each glyph; rounded up, at least 1 (0 for none). */
export function pointsCost(it: Equipment, points: number, armoury = 0): number {
  const lost = Math.ceil(points - 1e-9);
  if (lost <= 0) return 0;
  const cut = 1 - ARMOURY_REPAIR_CUT * Math.max(0, Math.min(7, armoury));
  return Math.max(1, Math.ceil(REPAIR[it.rarity] * (1 + 0.04 * (it.level - 1)) * (1 + GLYPH_REPAIR * (it.glyphs?.length ?? 0)) * lost * cut - 1e-9));
}
/** What mending a piece to full cost (0 for a full piece). */
export const repairCost = (it: Equipment, armoury = 0): number => pointsCost(it, it.wear ?? 0, armoury);
