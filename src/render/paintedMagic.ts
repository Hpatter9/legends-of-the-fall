// Painted magic. One 1.25 MiB texture, borrowed by the ultimates and a dragon's breath.
import { Rectangle, Texture } from 'pixi.js';
import url from '../art/fx/painted-magic.webp';
import { loadImage } from './loadImage';
import { keepReady } from './texReady';
import { MAGIC_ROWS } from './paintedMagicRules';

const CELL = 128;
const strips = new Map<typeof MAGIC_ROWS[number], Texture[]>();
let loading: Promise<void> | undefined;

export function loadPaintedMagic(): Promise<void> {
  return loading ??= loadImage(url).then(image => {
    const source = Texture.from(image).source;
    source.style.scaleMode = 'linear';
    // (PAINTED-MAGIC merge, WAVE-DELAY: handed to the graphics card ahead of a fight and held there while it is on, so its first cast
    //  never waits for the upload: `texReady.ts`)
    keepReady('painted-magic', source);
    MAGIC_ROWS.forEach((key, row) => {
      strips.set(key, Array.from({ length: 4 }, (_, i) => new Texture({
        source, frame: new Rectangle(i * CELL, row * CELL, CELL, CELL),
      })));
    });
  });
}

export const magicFrames = (key: typeof MAGIC_ROWS[number]) => strips.get(key)!;
