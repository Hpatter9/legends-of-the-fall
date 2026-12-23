// DUCHESS-EIDOLON: where the garland, the ribbon and the bell hang on Duchess (pure): each was painted to fit her third look standing, and is carried from the collar there to the collar in any
// other cel (`duchessArtData.ts`, measured off the paintings): the garland lies along the collar and turns with it; the ribbon and the bell are held at the neck and hang.

import { COLLARS, HUNG } from './duchessArtData';

/** The cel they were painted to fit: her third look's first standing cel. */
const [RX, RY, RA] = COLLARS[2].at[6];
export const HUNG_FIT = { look: 3, cel: 6, x: RX, y: RY, deg: RA } as const;

/** Where a thing is held in a cel `size` px across, how far it is turned (radians), and its scale. */
export function hungAt(look: 1 | 2 | 3 | 4, cel: number, thing: number, size: number): { x: number; y: number; rot: number; k: number } {
  const c = COLLARS[look - 1];
  const [x, y, deg] = c.at[cel];
  const s = size / 256;
  const k = c.size / COLLARS[2].size;
  const turn = ((deg - RA) * Math.PI) / 180;
  const h = HUNG[thing];
  const [fx, fy] = h.from;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  // (the garland lies along the collar. The others hang; but their loop is round her neck, so with her head down to the ground they come round under it with the collar)
  const rot = thing === 0 ? turn : turn > 0.5 ? turn * UNDER : 0;
  const at = { x: x + (fx * cos - fy * sin) * k, y: y + (fx * sin + fy * cos) * k };
  // (lying down, a thing that would hang into the ground rests on it)
  const low = at.y + ((h.h - h.hold[1]) * Math.cos(rot) + Math.max(0, h.w - h.hold[0]) * Math.sin(rot)) * k;
  if (thing > 0) at.y -= Math.max(0, low - 255);
  return { x: at.x * s, y: at.y * s, rot, k: k * s };
}
/** How far the ribbon and the bell follow the collar round as she bows. */
const UNDER = 0.85;
