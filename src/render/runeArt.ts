// RUNE-FLOAT: the floating rune's atlas, rendered in Blender (`tools/blender-fx/runes/`): a row a kind, each a strip of `SPIN_FRAMES` square
// cells of a rune stone turning once, its glyph and ghost flames in the kind's colour (`RUNE_FLAME`). The band over the bar draws it as a
// background (`runeFloat.ts`); the board's orbits cut it into Pixi frames (`runeOrbit.ts`).

import atlasUrl from '../art/fx/rune/atlas.webp';
import manifest from '../art/fx/rune/atlas.json';
import type { RuneKind } from '../sim/runes';

export const RUNE_ATLAS = atlasUrl;
/** A cell's side in the atlas (px). */
export const RUNE_CELL: number = (manifest as { cell: number }).cell;
const STRIPS = (manifest as { strips: Record<string, number[]> }).strips;
/** The atlas's columns (frames) and rows (kinds). */
export const RUNE_COLS = Math.max(...Object.values(STRIPS).map((s) => s[2]));
export const RUNE_ROWS = Object.keys(STRIPS).length;

/** A kind's row in the atlas. */
export const runeRow = (kind: RuneKind): number => STRIPS[kind]?.[1] ?? 0;
