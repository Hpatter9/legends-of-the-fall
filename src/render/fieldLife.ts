// The small animated pieces the battlefields borrow (looks only): the skull totem's frames and a rune's (LIVING-FIELDS: a battlefield's
// totem and ward, `boardView.ts`), and the bats' two frames (LAND-IDENTITY: the caves and the crypt, `boardLife.ts`). Loaded once with the
// board's other art.
//
// The art is from the packs (credited in CREDITS.md): the Undead Tileset's skull totem, DawnLike's bats and the Pixel Effects' runes.

import { Rectangle, Texture } from 'pixi.js';
import { loadImage } from './loadImage';
import totemUrl from '../art/field-life/totem.png';
import batsUrl from '../art/field-life/bats.png';
import runeCrystalUrl from '../art/field-life/rune-crystal.png';
import runeMoonUrl from '../art/field-life/rune-moon.png';

/** The runes' colours: a pale crystal one, and a moonlit one. */
export type RuneKind = 'crystal' | 'moon';

interface Art {
  totem: Texture[];
  bats: Texture[];
  runes: Record<RuneKind, Texture[]>;
}
let art: Art | null = null;

const strip = (t: Texture, w: number, h: number, n: number, y = 0): Texture[] => Array.from({ length: n }, (_, k) => new Texture({ source: t.source, frame: new Rectangle(k * w, y, w, h) }));

export async function loadFieldLifeArt(): Promise<void> {
  if (art) return;
  const [totem, bats, rc, rm] = (await Promise.all([totemUrl, batsUrl, runeCrystalUrl, runeMoonUrl].map(loadImage))).map((i) => Texture.from(i));
  art = {
    totem: strip(totem, 80, 112, 6),
    bats: [new Texture({ source: bats.source, frame: new Rectangle(0, 0, 16, 16) }), new Texture({ source: bats.source, frame: new Rectangle(0, 16, 16, 16) })],
    runes: { crystal: strip(rc, 32, 32, 8), moon: strip(rm, 32, 32, 8) },
  };
}
/** LIVING-FIELDS: the skull totem's and a rune's frames, for a battlefield's totem and ward (`boardView.ts`); null until the art is loaded. */
export const totemFrames = (): Texture[] | null => art?.totem ?? null;
/** LAND-IDENTITY: the bats' two frames (wings up, wings down), for the caves and the crypt (`boardLife.ts`). */
export const batFrames = (): Texture[] | null => art?.bats ?? null;
export const runeFrames = (kind: RuneKind): Texture[] | null => art?.runes[kind] ?? null;
