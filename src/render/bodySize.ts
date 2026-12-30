// HERO-SIZES (docs/notes/retry-sizes-films.md): a hero is as big as its body, not as its picture. Every sheet is cut to the same height from the feet to
// the highest thing drawn, so a hero who holds something far over their head (Isolde's standard, Vesper's scythe) had a smaller body than the rest.
// On the board each hero's `scale` (`src/sim/units.ts`) allows for it; where heroes are drawn to one set height (the camp's fire, the party's line)
// `bodyUp` does. Pure: no Pixi, no DOM.

/** The heroes whose picture stands well over their head: their body's share of the whole figure's height. */
export const BODY_SHARE: Readonly<Record<string, number>> = { banneret: 0.72, reaper: 0.76 };

/** How much bigger than the set height a hero is drawn so that its body matches the others' (a body is about nine tenths of most figures). */
export const bodyUp = (kind: string): number => (BODY_SHARE[kind] ? 0.9 / BODY_SHARE[kind] : 1);
