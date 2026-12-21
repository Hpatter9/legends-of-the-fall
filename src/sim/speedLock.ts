// SPEED-LOCK (the owner's call; docs/notes/speed-lock-quest-wait.md): a fight runs at ×1 only until the save has won `FAST_STARS` army
// stars (`totalStars`, the stars that open the armies, the modes, the spell slots and the rune bench's Auto). Then ×2 opens, told once
// (`Meta.fastTold`). ×3 keeps its own rule (a tier already cleared, or an auto-replay: `maxSpeed` in `autoReplay.ts`), and is never open
// while ×2 is shut. A save from before the lock with the stars already has it open and is told nothing; one that had picked ×2 with fewer
// stars simply fights at ×1 (the page's `setSpeed` holds every speed to `maxSpeed`). Pure rules: no Pixi, no DOM.

import { totalStars } from './armies';
import type { Meta } from './meta';

/** The army stars (over all the armies and tiers) that open the faster fight speeds. */
export const FAST_STARS = 7;

/** Whether the faster speeds are open: the stars are won. */
export const fastOpen = (m: Pick<Meta, 'armies'>): boolean => totalStars(m as Meta) >= FAST_STARS;

/** The stars still to win before they open (0 when open). */
export const fastStarsToGo = (m: Pick<Meta, 'armies'>): number => Math.max(0, FAST_STARS - totalStars(m as Meta));

/** The shut speed button's line, said when it is tapped: "Faster fights open at 7 army stars (you have 3)". */
export const fastLockLine = (m: Pick<Meta, 'armies'>): string => `Faster fights open at ${FAST_STARS} army stars (you have ${totalStars(m as Meta)})`;

/** The line that tells the opening, once. */
export const FAST_LINE = 'Faster fights unlocked · tap the speed button for ×2';

/** The opening told once: its line the first time the speeds are found open on a save not yet told, else nothing. Changes `m`. */
export function tellFast(m: Meta): string[] {
  if (m.fastTold || !fastOpen(m)) return [];
  m.fastTold = true;
  return [FAST_LINE];
}

/** A save as it is loaded: one from before the lock that already has the stars is told nothing (it had ×2 all along); any other is
 *  told when its stars open it. A stored value that is not a yes or no is settled the same way. */
export function settleFast(m: Meta): void {
  if (typeof m.fastTold !== 'boolean') m.fastTold = fastOpen(m);
}
