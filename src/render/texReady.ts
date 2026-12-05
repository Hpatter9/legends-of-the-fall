// WAVE-DELAY (docs/notes/wave-delay.md): the sheets kept ready for a fight (`texReadyRules.ts` has the rules). The loaders name their
// sheets here (`keepReady`); the page calls `readyStep` each frame with its renderer.
import type { TextureSource } from 'pixi.js';
import { mayRelease, mayWarm, nextToWarm, regroup } from './texReadyRules';
import { diagMark, diagTimed } from '../diag';

const KEPT = new Map<string, TextureSource>();
let released: boolean | null = null;

/** Name a sheet to be kept ready (once is enough; a sheet named again under the same id takes the place of the old one). */
export function keepReady(id: string, source: TextureSource): void {
  KEPT.set(id, source);
  released = null;
}

/** EIDOLON-SMOOTH: name a whole group of sheets afresh (a fight's fighters): the group's earlier sheets that are not among these are
 *  kept no longer, and may be taken back by the graphics memory's own tidying again. */
export function keepGroup(group: string, sheets: ReadonlyMap<string, TextureSource>): void {
  const { drop } = regroup([...KEPT.keys()], group, [...sheets.keys()]);
  for (const k of drop) {
    const s = KEPT.get(k);
    if (s && !s.destroyed) s.autoGarbageCollect = true;
    KEPT.delete(k);
  }
  for (const [name, source] of sheets) KEPT.set(`${group}:${name}`, source);
  released = null;
}

/** The renderer's part this needs: its id, and its way of handing a texture to the graphics card. */
interface Card {
  uid: number;
  texture: { initSource(s: TextureSource): void };
}

/** Each frame: at most one kept sheet not on the graphics card is handed to it, on a still frame outside a fight (`still`), and the sheets
 *  are held there while the board is up (`onBoard`: a fight, a deploy, a march). A fault here is never the fight's: it is logged once
 *  and the sheet goes up when it is first drawn, as it always did. */
let faulted = false;
export function readyStep(renderer: unknown, fighting: boolean, onBoard = true, still = true): void {
  const card = renderer as Card;
  const free = mayRelease(onBoard);
  if (free !== released) {
    released = free;
    for (const s of KEPT.values()) if (!s.destroyed) s.autoGarbageCollect = free;
  }
  if (!mayWarm(fighting, still)) return;
  try {
    const live = [...KEPT.values()].filter((s) => !s.destroyed);
    const next = nextToWarm(live, (s) => !!(s as unknown as { _gpuData: Record<number, unknown> })._gpuData?.[card.uid]);
    if (next) {
      diagMark('a kept sheet handed to the graphics card');
      diagTimed('a kept sheet handed over', () => card.texture.initSource(next));
    }
  } catch (err) {
    if (!faulted) console.warn('a sheet could not be handed to the graphics card ahead of its fight', err);
    faulted = true;
  }
}

/** BOSS-ENTRANCE: whether a kept sheet is still to be handed to the graphics card (the entrance waits for none, so its walk and its card
 *  never share a frame with a sheet going up). */
export function readyPending(renderer: unknown): boolean {
  const card = renderer as Card;
  try {
    return !!nextToWarm([...KEPT.values()].filter((s) => !s.destroyed), (s) => !!(s as unknown as { _gpuData: Record<number, unknown> })._gpuData?.[card.uid]);
  } catch {
    return false;
  }
}
