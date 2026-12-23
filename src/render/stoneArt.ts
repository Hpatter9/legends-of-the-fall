// EIDOLON-RESTAGE: the pieces Gorm's landing is drawn with (`blowStone.ts`), one sheet rendered from his film's own mountain and stones
// (`node tools/eidolon-shadow/render.mjs --film gormnew-sheet --pieces`): the peak with its snow downwards, four stones turning, two slabs of ground
// tilting up, four heads of dust. Asked for as his films are, and handed to the graphics card before the fight.
import { Assets, Rectangle, Texture } from 'pixi.js';
import { keepReady } from './texReady';

/** Served with the Eidolons' other pictures (`src/art/eidolons/`), and kept offline with them. */
const sheetUrl = 'eidolons/gorm-stones.webp';

export interface StoneArt {
  base: Texture;
  /** Each stone's eight turns; each slab's eight tilts, flat to steep; the heads of dust. */
  stones: Texture[][];
  slabs: Texture[][];
  puffs: Texture[];
}
/** The sheet's size, where the peak is on it, and where its point is in that (px). */
export const STONE_SHEET = { w: 1024, h: 1408, peak: { w: 512, h: 640, tipX: 237, tipY: 548 } };
const CELL = 128;
let art: StoneArt | null = null;
let job: Promise<void> | null = null;

export function loadStoneArt(): Promise<void> {
  return (job ??= Assets.load<Texture>(sheetUrl)
    .then((base) => {
      base.source.scaleMode = 'linear';
      keepReady('gorm-stones', base.source);
      const cut = (x: number, y: number, s: number) => new Texture({ source: base.source, frame: new Rectangle(x, y, s, s) });
      const rows = (y: number, n: number) => Array.from({ length: n }, (_, r) => Array.from({ length: 8 }, (_, i) => cut(i * CELL, y + r * CELL, CELL)));
      art = { base, stones: rows(640, 4), slabs: rows(1152, 2), puffs: Array.from({ length: 4 }, (_, i) => cut(512 + 256 * (i % 2), 256 * (i >> 1), 256)) };
    })
    .catch(() => undefined));
}
/** The pieces, or null while the sheet has not come (the landing plays without them: the cracks, the dust and the throw). */
export const stoneArt = (): StoneArt | null => art;
