// CAMP-REST (docs/notes/camp-rest.md): the effect atlases that can rest. Each keeps its packed file; at rest its decoded picture is closed
// and it is off the graphics card, and it wakes by being decoded again off the page's own thread, with no connection needed. While one
// rests its parts are "not loaded yet" to whoever asks (`spellFrames`, `bfxFrames`), which also wakes it; a sprite still holding one of its
// frames draws nothing until it is back, and then draws it again. An atlas the graphics card already holds gives back only its copy in
// memory: the board draws from the card as if nothing had happened. The rules are `campRestRules.ts`.
import type { TextureSource } from 'pixi.js';
import { LAZY_AFTER_MS, LAZY_GAP_MS, WAKE_AT_ONCE, wakeOrder, wakesAtOnce } from './campRestRules';

interface Art {
  source: TextureSource;
  file: Blob;
  /** Its decoded picture (null: at rest). */
  pic: ImageBitmap | null;
  waking: boolean;
  /** What the graphics card held of it when only its copy in memory was given back: while that is still what the card holds, it can be
   *  drawn. A lost context, or the card's own tidying, leaves another there or none. */
  card: unknown;
  uid: number;
}
const ART = new Map<string, Art>();
let queue: string[] = [];
let going = 0;

/** Name an atlas that can rest: its texture, its packed file and its decoded picture (which nothing else may draw from). */
export function canRest(id: string, source: TextureSource, file: Blob, pic: ImageBitmap): void {
  ART.set(id, { source, file, pic, waking: false, card: undefined, uid: 0 });
}

export const restable = (): string[] => [...ART.keys()];
const cardOf = (s: TextureSource, uid: number): unknown => (s as unknown as { _gpuData: Record<number, unknown> })._gpuData[uid] ?? undefined;
const onCard = (a: Art): boolean => a.card !== undefined && cardOf(a.source, a.uid) === a.card;
/** Whether an atlas is at rest and cannot be drawn from (asked many times a frame: a look in a map). */
export function resting(id: string): boolean {
  const a = ART.get(id);
  return !!a && a.pic === null && !onCard(a);
}

/** Whether an atlas's copy in memory has been given back, though the graphics card may still hold it (undefined: not one that can rest). */
export const shutArt = (id: string): boolean | undefined => { const a = ART.get(id); return a && a.pic === null; };

/** Put these to rest: off the graphics card, their pixels given back at once. */
export function restArt(ids: readonly string[]): void {
  for (const id of ids) {
    const a = ART.get(id);
    if (!a?.pic || a.source.destroyed) continue;
    a.source.unload();
    a.card = undefined;
    shut(a);
  }
}

/** Give back the copies in memory of those the graphics card (`uid`: its renderer) holds. The rest are left as they are. */
export function lightenArt(ids: readonly string[], uid: number): void {
  for (const id of ids) {
    const a = ART.get(id);
    if (!a?.pic || a.source.destroyed || cardOf(a.source, uid) === undefined) continue;
    a.uid = uid;
    a.card = cardOf(a.source, uid);
    shut(a);
  }
}

function shut(a: Art): void {
  // (with no picture and no way of handing one over, the renderer lays out an empty sheet if anything still draws from it)
  a.source.resource = null;
  a.source.uploadMethodId = 'none';
  a.pic?.close();
  a.pic = null;
}

let lazy: ReturnType<typeof setTimeout> | undefined;
/** Wake at once what a fight would wait for (`wakesAtOnce`), what it is known to draw first; the rest of those that cannot be drawn come
 *  back later, one at a time. One the card holds needs no copy. Asked again while they wake, nothing is done twice. */
export function wakeArt(predicted: ReadonlySet<string> = new Set()): void {
  let later = false;
  const now: string[] = [];
  for (const [id, a] of ART) {
    if (a.pic || a.waking) continue;
    if (!resting(id) || queue.includes(id)) continue;
    if (wakesAtOnce(id, predicted)) now.push(id);
    else later = true;
  }
  if (later) lazy ??= setTimeout(lazyStep, LAZY_AFTER_MS);
  if (!now.length) return;
  queue = [...queue, ...wakeOrder(now, predicted)];
  next();
}

function lazyStep(): void {
  const id = [...ART].find(([i, a]) => resting(i) && !a.waking && !queue.includes(i) && !a.source.destroyed)?.[0];
  lazy = id === undefined ? undefined : setTimeout(lazyStep, LAZY_GAP_MS);
  if (id === undefined) return;
  queue.push(id);
  next();
}

/** The camp is up again: the copies still to come back are not wanted now. */
export function holdWake(): void {
  clearTimeout(lazy);
  lazy = undefined;
}

/** The graphics context was lost, and with it all the card held: every copy given back is made again now, for when it returns. */
export function wakeLost(): void {
  queue = [...new Set([...queue, ...[...ART].filter(([, a]) => !a.pic && !a.waking).map(([id]) => id)])];
  next();
}

/** Wake one, ahead of the others: something asked to draw from it. */
export function wakeOne(id: string): void {
  const a = ART.get(id);
  if (!a || a.pic || a.waking || queue[0] === id) return;
  queue = [id, ...queue.filter((q) => q !== id)];
  next();
}

function next(): void {
  while (going < WAKE_AT_ONCE && queue.length) {
    const a = ART.get(queue.shift()!);
    if (!a || a.pic || a.waking || a.source.destroyed) continue;
    a.waking = true;
    going++;
    createImageBitmap(a.file)
      .then((pic) => {
        if (a.source.destroyed) return pic.close();
        a.pic = pic;
        a.source.resource = pic;
        a.source.uploadMethodId = 'image';
        // (back on the card meanwhile as an empty sheet, because something drew from it: the picture is put in it)
        if (!onCard(a)) a.source.update();
        a.card = undefined;
      })
      // (no memory for it just now: still at rest, and asked for again when something wants to draw from it)
      .catch((err) => console.warn('an effect atlas could not be decoded again', err))
      .finally(() => {
        a.waking = false;
        going--;
        next();
      });
  }
}

/** For the tools: the atlases at rest. */
export const restState = (): { resting: string[]; waking: number } => ({ resting: [...ART].filter(([, a]) => !a.pic).map(([id]) => id), waking: going + queue.length });

/** For the tools: each atlas that can rest, its texture, and whether it can be drawn from now. */
export const restSources = (): [string, TextureSource, boolean][] => [...ART].map(([id, a]) => [id, a.source, !resting(id)]);
