// RPG-SPELLS: the painted spell effects' atlases (docs/notes/spell-art.md), one a session, cut into each part's frames, the way
// `statusArt.ts` cuts the ailments' atlas. The atlases load by URL (`fx/spells/<session>.webp`; build.mjs copies them and lists them
// in the service worker, so they play offline) once, without holding up the game: until one has loaded, or for a part no atlas has,
// `spellFrames` is empty and the caller keeps its placeholder look.

import { ImageSource, Rectangle, Texture } from 'pixi.js';
import { loadImage } from './loadImage';
import { keepReady, touchKept } from './texReady';
import { canRest, resting, wakeOne } from './restArt';
import { SPELL_SESSIONS } from './spellLooks';
import { KIT_SESSION } from '../ultEpicRules';
import { spellAtlasRes, spellAtlasUrl } from '../memoryRules';
import { memoryLow } from './memory';

const STRIPS = new Map<string, Texture[]>();
/** The ultimates' kit atlas's picture (ULT-EPIC: the moment's band draws the kit's speed lines from it on a canvas). */
const IMAGES = new Map<string, ImageBitmap | HTMLImageElement>();
let loading: Promise<void> | null = null;

/** Each part's session (KEEP-LEAN: a part asked for marks its session's sheet as drawn in this fight, `touchKept`). */
const SESSION_OF = new Map<string, string>();

/** A painted part's frames (empty before its atlas has loaded, or when none has it). */
export function spellFrames(key: string): Texture[] {
  const frames = STRIPS.get(key);
  if (!frames) return [];
  const id = `spell-sheet-${SESSION_OF.get(key)}`;
  // (CAMP-REST: at rest since the camp: woken, and not loaded until it is)
  if (resting(id)) return wakeOne(id), [];
  touchKept(id);
  return frames;
}
/** A session's atlas picture, kept for `KIT_SESSION` alone, once it has loaded (none before: nothing is ever asked for). */
export const spellImage = (session: string): ImageBitmap | HTMLImageElement | undefined => IMAGES.get(session);
/** IPHONE-MEMORY: how many of the picture's pixels make one of the atlas's own (0.5 for the half-size copy a device short of memory loads):
 *  a canvas drawing from `spellImage` scales the part's place by it. */
export const spellImageScale = (): number => spellAtlasRes(memoryLow());

/** A sheet's picture, fetched and decoded off the page's own thread where the browser can (a bitmap). As a plain image a sheet's
 *  pixels (up to 1536 x 2880) were decoded on the frame it was handed to the graphics card: 165 to 576 ms each at six times CPU
 *  throttle, ten of them one a frame through a deploy, which was a wave's start stopping on a phone. As a bitmap the hand-over is a
 *  copy. A browser without `createImageBitmap`, or a fetch that fails, has the plain image as before. */
async function picture(url: string): Promise<{ img: ImageBitmap | HTMLImageElement; file?: Blob }> {
  if (typeof createImageBitmap !== 'function' || typeof fetch !== 'function') return { img: await loadImage(url) };
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    const file = await res.blob();
    return { img: await createImageBitmap(file), file };
  } catch {
    return { img: await loadImage(url) };
  }
}

/** Load every session's atlas once and cut its parts. A failed atlas is left out (its parts keep their placeholders). */
export function loadSpellArt(): Promise<void> {
  loading ??= Promise.all(
    Object.entries(SPELL_SESSIONS).map(async ([session, m]) => {
      try {
        // (IPHONE-MEMORY: on a device short of memory, the half-size copy at a resolution of 0.5: the parts' frames keep their places)
        const low = memoryLow();
        const { img, file } = await picture(spellAtlasUrl(session, low));
        if (session === KIT_SESSION) IMAGES.set(session, img);
        const base = low ? new Texture({ source: new ImageSource({ resource: img, resolution: spellAtlasRes(low) }) }) : Texture.from(img);
        base.source.style.scaleMode = 'linear';
        // (WAVE-DELAY: a painted sheet is up to 1536 x 3744 px. Each is handed to the graphics card ahead, in a deploy, one a frame,
        // and held there while a fight is on: `texReady.ts`; and it is a bitmap, decoded already, so that hand-over is a copy)
        keepReady(`spell-sheet-${session}`, base.source);
        // (CAMP-REST: its pixels are given back at the camp, its packed file kept to decode it again. Not the ultimates' kit, whose picture
        // itself is drawn on the page's canvases, `spellImage`)
        if (file && 'close' in img && session !== KIT_SESSION) canRest(`spell-sheet-${session}`, base.source, file, img);
        for (const [key, [col, row, n]] of Object.entries(m.parts)) {
          const frames: Texture[] = [];
          for (let i = 0; i < n; i++) frames.push(new Texture({ source: base.source, frame: new Rectangle((col + i) * m.cell, row * m.cell, m.cell, m.cell) }));
          STRIPS.set(key, frames);
          SESSION_OF.set(key, session);
        }
      } catch (err) {
        console.warn(`spell art ${session} did not load`, err);
      }
    }),
  ).then(() => undefined);
  return loading;
}
