// WAVE-DELAY (docs/notes/wave-delay.md): the sheets kept ready for a fight (`texReadyRules.ts` has the rules). The loaders name their
// sheets here (`keepReady`); the page calls `readyStep` each frame with its renderer.
import type { TextureSource } from 'pixi.js';
import { leanKeep, mayRelease, mayWarm, nextToWarm, regroup } from './texReadyRules';
import { diagMark, diagTimed } from '../diag';

const KEPT = new Map<string, TextureSource>();
let released: boolean | null = null;
/** KEEP-LEAN: the fight each lean sheet was last drawn in, this fight's number, and what it is predicted to draw (`texReadyRules.ts`). */
const USED = new Map<string, number>();
let FIGHT = 0;
let PREDICTED: ReadonlySet<string> = new Set();

/** KEEP-LEAN: a kept sheet is drawn from (or about to be): it is kept for this fight and the next. */
export function touchKept(id: string): void {
  if (USED.get(id) !== FIGHT) USED.set(id, FIGHT);
}

/** KEEP-LEAN: a new fight is set up, with the lean sheets it is predicted to draw (its party, bench, loadout and army). */
export function keptFight(predicted: Iterable<string>): void {
  FIGHT++;
  PREDICTED = new Set(predicted);
}

/** KEEP-LEAN: what the fight being set up is predicted to draw has changed (a hero hired or swapped in, a spell set): its sheets go to
 *  the graphics card on the next quiet frames, before the fight. */
export function keptNeed(predicted: Iterable<string>): void {
  PREDICTED = new Set(predicted);
}

/** KEEP-LEAN, for the tools: this fight's number, the fight each sheet was last drawn in, and which are kept, on the card or let go. */
export function keptState(renderer?: unknown): { fight: number; used: Record<string, number>; predicted: string[]; kept: string[]; dropped: string[]; onCard: string[] } {
  const { keep, drop } = leanKeep([...KEPT.keys()], PREDICTED, USED, FIGHT);
  const uid = (renderer as Card | undefined)?.uid;
  const onCard = uid === undefined ? [] : [...KEPT].filter(([, s]) => onCardOf(s, uid)).map(([k]) => k);
  return { fight: FIGHT, used: Object.fromEntries(USED), predicted: [...PREDICTED], kept: keep, dropped: drop, onCard };
}

/** KEEP-LEAN, for the recording tool: forget what has been drawn (each recorded content starts clean). */
export function keptForget(): void {
  USED.clear();
}

const onCardOf = (s: TextureSource, uid: number): boolean => !!(s as unknown as { _gpuData: Record<number, unknown> })._gpuData?.[uid];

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
  const { keep, drop } = leanKeep([...KEPT.keys()], PREDICTED, USED, FIGHT);
  if (free !== released) {
    released = free;
    for (const id of keep) {
      const s = KEPT.get(id);
      if (s && !s.destroyed) s.autoGarbageCollect = free;
    }
  }
  // (KEEP-LEAN: a large sheet this fight will not draw may be taken back by the graphics memory's own tidying at any time; it was drawn in
  //  no fight lately, so nothing is drawing it)
  for (const id of drop) {
    const s = KEPT.get(id);
    if (s && !s.destroyed) s.autoGarbageCollect = true;
  }
  if (!mayWarm(fighting, still)) return;
  try {
    // (KEEP-LEAN: on a quiet frame between fights, a large sheet this fight will not draw is taken off the graphics card, one a frame, before
    //  any is handed over)
    const gone = drop.map((id) => KEPT.get(id)!).find((s) => !s.destroyed && onCardOf(s, card.uid));
    if (gone) {
      diagMark('a kept sheet no fight now draws taken off the graphics card');
      gone.unload();
      return;
    }
    const live = keep.map((id) => KEPT.get(id)!).filter((s) => !s.destroyed);
    const next = nextToWarm(live, (s) => onCardOf(s, card.uid));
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
    const { keep } = leanKeep([...KEPT.keys()], PREDICTED, USED, FIGHT);
    return !!nextToWarm(keep.map((id) => KEPT.get(id)!).filter((s) => !s.destroyed), (s) => onCardOf(s, card.uid));
  } catch {
    return false;
  }
}
