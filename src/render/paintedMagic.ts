// Painted magic. One 2.25 MiB texture, shared by spell contacts, healing and magical shots.
import { Rectangle, Texture } from 'pixi.js';
import url from '../art/fx/painted-magic.webp';
import { loadImage } from './loadImage';
import { keepReady } from './texReady';
import { MAGIC_ROWS, magicTiming, type MagicHit } from './paintedMagicRules';
import { BODY } from './onFighterRules';
import { strandLay } from './blenderFxRules';
import type { Particles } from './particles';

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

/** The foot stays on the same point through all poses. The edge of the glow may cross the
 * fighter at contact. Then the normal particle layers put the rest behind its body. */
export function magicHit(pool: Particles, x: number, y: number, hit: MagicHit, still: boolean, delay = 0): void {
  const { shape, ms, width } = hit;
  const frames = strips.get(shape)!;
  // The sun's ground flare sits at 86% of the cell, leaving room for the lower star point.
  const lift = shape === 'spark' ? 0 : shape === 'sun' ? 0.36 : 0.42;
  const pose = { x, y: y - width * lift, scale: width / CELL, half: width / 2, prio: true };
  const { flash, tail } = magicTiming(ms, still);
  if (still) {
    pool.spawn({ ...pose, frames: [frames[1]], life: tail, alpha: 0.84 });
    return;
  }
  pool.spawn({ ...pose, frames: frames.slice(0, 2), life: flash, frameMs: flash / 2, delay, bare: true, solid: true });
  // Keep the peak for a beat as the fighter comes back into view, then scatter.
  pool.spawn({ ...pose, frames: frames.slice(1), life: tail, frameMs: tail / 3, delay: delay + flash });
}

/** Turn the painted fork along the actual endpoints. Divide long jumps rather than fattening the bolt. */
export function magicArc(pool: Particles, x0: number, y0: number, x1: number, y1: number, still: boolean, delay = 0): void {
  const frames = strips.get('arc')!;
  const lay = strandLay(x0, y0, x1, y1, 100);
  for (const [i, p] of lay.at.entries()) {
    pool.spawn({ ...p, delay, frames: still ? [frames[0]] : frames, scale: 100 / CELL, rotation: lay.turn,
      stretchX: lay.stretch * 1.06, stretchY: (i % 2 ? -1 : 1) * 0.52, life: BODY.FLASH_MS,
      frameMs: BODY.FLASH_MS / 4, bare: true, prio: true, alpha: still ? 0.68 : 1 });
  }
}

export const magicFrames = (key: typeof MAGIC_ROWS[number]) => strips.get(key)!;
