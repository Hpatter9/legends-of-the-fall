// SCENES-ALIVE (docs/notes/scenes-alive.md): the painted films' paintings brought to life. Each land's painting has one seamless ambient
// loop (mist, leaves, water, fire, snow, light; the camera still) and each figure's painting one idle loop (breathing, cloth and hair
// stirring, glows flickering), made per painting, not per shot, by tools/scenes-alive/ and packed into `src/art/cine/alive/<name>.mp4`.
// The panel plays them in place of the stills (`aliveLoop.ts`); the camera's glide, the words and the faces are as they were. Pure: which
// loop a painting has, and whether loops play at all. A painting without its loop, reduced motion or the battery saver shows the still.

import type { FigKey } from './paintedRules';

/** The loops built in (the build lists `src/art/cine/alive/`). */
const BUILT: readonly string[] = typeof __ALIVE__ !== 'undefined' ? __ALIVE__ : [];

/** A painting's loop name, as tools/scenes-alive/paintings.py `name_of` makes it: `land-forest`, `giver-kWitch`, `foe-forestBoss3`,
 *  `hero-knight`, `duchess`; the player's ruler's figure is `king-<ruler>` (each ruler has a painting of their own). */
export function loopName(what: { land: string } | { fig: FigKey; ruler: string }): string {
  if ('land' in what) return `land-${what.land.replace(':', '-')}`;
  return what.fig === 'king' ? `king-${what.ruler}` : what.fig.replace(':', '-');
}

/** Whether loops play: never with reduced motion (the stills hold), never on the battery saver (or the cool mode, `saverOn`). */
export const loopsPlay = (o: { reduced: boolean; saver: boolean }): boolean => !o.reduced && !o.saver;

/** The served file of a painting's loop, or null when it has none (the still stands). `have` is the list built in. */
export function loopUrl(name: string, have: readonly string[] = BUILT): string | null {
  return have.includes(name) ? `cine-alive/${name}.mp4` : null;
}
