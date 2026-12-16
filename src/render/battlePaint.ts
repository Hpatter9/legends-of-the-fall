// The painted trial. One 640 × 960 sheet, including the fall, the debris and the cooling ground.
// Keep the same rock in the ultimate's close-up and in each of the three timed area events.
import { Rectangle, Sprite, Texture } from 'pixi.js';
import url from '../art/fx/painted-battle.webp';
import { loadImage } from './loadImage';
import { keepReady } from './texReady';
import type { Particles } from './particles';
import { BODY } from './onFighterRules';

const CELL = 160;
let art: { rock: Texture[]; burst: Texture[]; cracks: Texture[]; cut: Texture[]; sparks: Texture[] };
let loading: Promise<void> | undefined;

export function loadBattlePaint(): Promise<void> {
  return loading ??= loadImage(url).then((image) => {
    const source = Texture.from(image).source;
    source.style.scaleMode = 'linear';
    // (PAINTED-MAGIC merge, WAVE-DELAY: handed to the graphics card ahead of a fight and held there while it is on, so its first cast
    //  never waits for the upload: `texReady.ts`)
    keepReady('painted-battle', source);
    const row = (y: number, n = 4) => Array.from({ length: n }, (_, i) => new Texture({
      source, frame: new Rectangle(i % 4 * CELL, (y + Math.floor(i / 4)) * CELL, CELL, CELL),
    }));
    art = { rock: row(0), burst: row(1, 8), cracks: row(3), cut: row(4), sparks: row(5) };
  });
}

/** Centre the bright edge of the crescent on the reach of the swing, and the spark on the contact.
 * The sparks' point is a quarter of the way across the cell. Both layers turn with the blow. */
export function criticalCut(pool: Particles, x: number, y: number, hitX: number, hitY: number, turn: number, left: boolean, still: boolean): void {
  const side = left ? -1 : 1;
  const pose = { rotation: turn, stretchX: side, prio: true, bare: true };
  const life = BODY.FLASH_MS;
  pool.spawn({ ...pose, frames: still ? [art.cut[1]] : art.cut, x, y, scale: 90 / CELL, frameMs: life / 4, life });
  const width = still ? 46 : 66;
  pool.spawn({ ...pose, frames: still ? [art.sparks[0]] : art.sparks,
    x: hitX + side * Math.cos(turn) * width * 0.26, y: hitY + side * Math.sin(turn) * width * 0.26,
    scale: width / CELL, life, frameMs: life / 4, add: true });
}

/** The leading tip, rather than the centre of the fiery tail, meets the tile at the scheduled instant. */
export function fallingRock(x: number, y: number, ms: number, still: boolean, land: () => void,
  flight?: { width: number; height: number; ms: number }) {
  const view = new Sprite(art.rock[0]);
  view.anchor.set(0.13, 0.88);
  view.rotation = -0.28;
  view.visible = false;
  let elapsed = 0;
  return { view, step: (dt: number) => {
    elapsed += dt;
    if (elapsed >= ms) {
      land();
      return false;
    }
    const travel = Math.min(flight?.ms ?? 650, ms);
    const t = 1 - (ms - elapsed) / travel;
    if (still || t < 0) return true;
    const distance = 1 - (0.55 + 0.45 * t) * t;
    view.visible = true;
    const height = flight?.height ?? 245;
    view.position.set(x + distance * height * 135 / 245, y - distance * height);
    view.texture = art.rock[Math.floor(elapsed / 55) % art.rock.length];
    const width = flight ? flight.width * (0.38 + t * 0.62) : 76 + t * 43;
    view.scale.set(width / CELL);
    view.alpha = Math.min(1, t * 6);
    return true;
  } };
}

/** The moment uses its own clock while the encounter is held. The approach ends on its impact cue. */
export function skyRock(pool: Particles, x: number, y: number, ms: number, above: number, right: number): void {
  const k = Math.min(1, (above - 5) / 382, (right - 5) / 252);
  if (k < 0.16) return;
  pool.spawn({ frames: art.rock, loop: true, frameMs: 55, life: ms, scale: 148 * k / CELL, rotation: -0.28,
    x: x + 158 * k, y: y - 288 * k, vx: -120 * k / ms, vy: 220 * k / ms, prio: true, solid: true });
}

export function meteorBurst(pool: Particles, x: number, y: number, width: number, still: boolean, saver: boolean, delay = 0): void {
  // Contact, airborne shards, then the broken rim. The fighters are drawn through the standing part by Fx.
  const life = still ? 280 : 640;
  pool.spawn({ frames: still ? [art.burst[2]] : art.burst, x, y: y - width * 0.35, scale: width / CELL,
    frameMs: life / 8, life, delay, prio: true, bare: true, alpha: still ? 0.75 : 1 });
  if (still) return;
  for (let i = 0; i < (saver ? 3 : 8); i++) {
    const side = i % 2 ? -1 : 1;
    const speed = width * (0.00065 + (i % 3) * 0.00025);
    pool.spawn({ frames: [art.sparks[0]], scale: 0.09 + i % 3 * 0.034, x, y: y - 8, delay: delay + 65 + i * 13,
      vx: side * speed, vy: -0.13 - (i % 4) * 0.05, gravity: 0.00085, life: 420 + i * 22, add: true, spin: 0.007 * side });
  }
}

export function coolingRock(pool: Particles, x: number, y: number, width: number, ms: number, still: boolean): void {
  pool.spawn({ frames: still ? [art.cracks[1]] : art.cracks, x, y, scale: width / CELL, frameMs: ms / 4, life: ms, alpha: 0.88 });
}

export const battleFrames = (key: keyof typeof art) => art[key];
