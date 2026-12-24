// BATTLE-FX (docs/notes/battle-fx.md): the everyday battle effects' one painted sheet, cut into frames. It loads by URL behind the game (the
// service worker keeps it for offline play), is handed to the graphics card ahead of a fight and held there through it (`texReady.ts`), and
// gives its copy in memory back at the camp (`restArt.ts`). Until it is in, or while it wakes, a clip has no frames and nothing is drawn.

import { ImageSource, Rectangle, Texture } from 'pixi.js';
import { loadImage } from './loadImage';
import { keepReady, touchKept } from './texReady';
import { canRest, resting, wakeOne } from './restArt';
import { BRUSH_CELLS, type BrushCell } from './brushFxData';
import { BOLT_CUTS, type BrushClip } from './brushFxRules';
import { brushSheetUrl, spellAtlasRes } from '../memoryRules';
import { memoryLow } from './memory';

const ID = 'brush-fx';
const CLIPS = new Map<BrushClip, Texture[]>();
/** The bolt cut to each of its lengths, by frame. */
const BOLTS = new Map<number, Texture[]>();
let asked: Promise<void> | undefined;

export function loadBrushFx(): Promise<void> {
  return (asked ??= (async () => {
    // (a phone short of memory takes the half-size copy, at a resolution that keeps every frame's place: IPHONE-MEMORY)
    const low = memoryLow();
    const URL = brushSheetUrl(low);
    let img: ImageBitmap | HTMLImageElement;
    let file: Blob | undefined;
    try {
      const res = await fetch(URL);
      if (!res.ok) throw new Error(`${URL}: ${res.status}`);
      file = await res.blob();
      img = await createImageBitmap(file);
    } catch {
      file = undefined;
      try {
        img = await loadImage(URL);
      } catch (err) {
        return void console.warn('the battle effects did not load', err);
      }
    }
    const { source } = low ? new Texture({ source: new ImageSource({ resource: img, resolution: spellAtlasRes(low) }) }) : Texture.from(img);
    source.style.scaleMode = 'linear';
    keepReady(ID, source);
    if (file && 'close' in img) canRest(ID, source, file, img);
    // (a frame is cut to what is painted of it: the rest of its cell is its `trim`, so it is laid as if whole)
    const cut = (c: BrushCell, i: number, wide = c.w): Texture => {
      const [x, y, w, h, ox, oy] = c.at[i];
      const kept = Math.max(1, Math.min(w, wide - ox));
      return new Texture({ source, frame: new Rectangle(x, y, kept, h), orig: new Rectangle(0, 0, wide, c.h), trim: new Rectangle(ox, oy, kept, h) });
    };
    for (const [k, c] of Object.entries(BRUSH_CELLS) as [BrushClip, BrushCell][]) CLIPS.set(k, c.at.map((_, i) => cut(c, i)));
    for (const w of BOLT_CUTS) BOLTS.set(w, BRUSH_CELLS.bolt.at.map((_, i) => cut(BRUSH_CELLS.bolt, i, w)));
  })());
}

/** Whether the sheet can be drawn from now (asked for by whoever draws from it, so it is counted among what this fight uses). */
function here(): boolean {
  if (resting(ID)) return wakeOne(ID), false;
  touchKept(ID);
  return true;
}

export const brushFrames = (clip: BrushClip): Texture[] => (here() ? (CLIPS.get(clip) ?? []) : []);
export const brushBolt = (cut: number): Texture[] => (here() ? (BOLTS.get(cut) ?? []) : []);
