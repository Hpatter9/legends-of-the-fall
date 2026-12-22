// WAVE-DELAY (docs/notes/wave-delay.md): the sheets kept ready for a fight (`texReadyRules.ts` has the rules). The loaders name their
// sheets here (`keepReady`); the page calls `readyStep` each frame with its renderer.
import type { TextureSource } from 'pixi.js';
import { LET_GO_PER_FRAME, fighterSheetUrl, leanKeep, mayLetGo, mayRelease, mayWarm, nextToWarm, regroup, staleSheet } from './texReadyRules';
import { diagMark, diagTimed } from '../diag';
import { lightenArt, resting, shutArt, wakeArt, wakeOne } from './restArt';
import { fighterRests } from './campRestRules';

const KEPT = new Map<string, TextureSource>();
let released: boolean | null = null;
/** KEEP-LEAN: the fight each lean sheet was last drawn in, this fight's number, and what it is predicted to draw (`texReadyRules.ts`). */
const USED = new Map<string, number>();
/** KEEP-LEAN: the fighters' sheets let go from their group (a past party's, past foes'), taken off the card on the quiet frames between
 *  fights once undrawn for a moment (`staleSheet`), rather than a minute or more later by Pixi's own tidying. */
const LET_GO = new Set<TextureSource>();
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
  // (CAMP-REST: what this fight waits for and is still at rest wakes now)
  wakeArt(PREDICTED);
}

/** KEEP-LEAN: what the fight being set up is predicted to draw has changed (a hero hired or swapped in, a spell set): its sheets go to
 *  the graphics card on the next quiet frames, before the fight. */
export function keptNeed(predicted: Iterable<string>): void {
  PREDICTED = new Set(predicted);
  wakeArt(PREDICTED);
}

/** KEEP-LEAN, for the tools: this fight's number, the fight each sheet was last drawn in, and which are kept, on the card or let go. */
export function keptState(renderer?: unknown): { quiet: number; gone: number; fight: number; used: Record<string, number>; predicted: string[]; kept: string[]; dropped: string[]; onCard: string[] } {
  const { keep, drop } = leanKeep([...KEPT.keys()], PREDICTED, USED, FIGHT);
  const uid = (renderer as Card | undefined)?.uid;
  const onCard = uid === undefined ? [] : [...KEPT].filter(([, s]) => onCardOf(s, uid)).map(([k]) => k);
  return { ...LEAN, fight: FIGHT, used: Object.fromEntries(USED), predicted: [...PREDICTED], kept: keep, dropped: drop, onCard };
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
    if (s && !s.destroyed) {
      s.autoGarbageCollect = true;
      LET_GO.add(s);
    }
    KEPT.delete(k);
  }
  for (const [name, source] of sheets) {
    KEPT.set(`${group}:${name}`, source);
    LET_GO.delete(source);
  }
  released = null;
}

/** The renderer's part this needs: its id, and its way of handing a texture to the graphics card. */
interface Card {
  uid: number;
  texture: { initSource(s: TextureSource): void; managedTextures?: readonly (TextureSource | null)[] };
}

/** Each frame: at most one kept sheet not on the graphics card is handed to it, on a still frame outside a fight (`still`), and the sheets
 *  are held there while the board is up (`onBoard`: a fight, a deploy, a march). A fault here is never the fight's: it is logged once
 *  and the sheet goes up when it is first drawn, as it always did. */
let faulted = false;
export function readyStep(renderer: unknown, fighting: boolean, onBoard = true, still = true): void {
  const card = renderer as Card;
  if (onBoard) drawnAt = performance.now();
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
  // (a still frame outside a fight hands over one kept sheet not yet on the card; KEEP-LEAN: before any is let go, so the deploy's quiet
  //  frames go first to what the next fight needs)
  if (mayWarm(fighting, still)) {
    try {
      // (CAMP-REST: an atlas still waking has nothing to hand over yet)
      const live = keep.filter((id) => !resting(id)).map((id) => KEPT.get(id)!).filter((s) => !s.destroyed);
      const next = nextToWarm(live, (s) => onCardOf(s, card.uid));
      if (next) {
        diagMark('a kept sheet handed to the graphics card');
        diagTimed('a kept sheet handed over', () => card.texture.initSource(next));
        return;
      }
      // (CAMP-REST 2: and with nothing left to hand over, the copy in memory of an atlas the card has is given back, one a frame)
      const twice = onBoard && keep.find((id) => shutArt(id) === false && onCardOf(KEPT.get(id)!, card.uid));
      if (twice) return lightenArt([twice], card.uid);
    } catch (err) {
      if (!faulted) console.warn('a sheet could not be handed to the graphics card ahead of its fight', err);
      faulted = true;
    }
  }
  // (KEEP-LEAN: between fights (on the board's quiet frames with nothing to hand over, or anywhere off the board: the camp), the large
  //  sheets this fight will not draw and the past fighters' sheets are taken off the graphics card, a few a frame)
  try {
    if (mayLetGo(fighting, onBoard, still)) {
      LEAN.quiet++;
      letGo(card.uid, drop, card.texture.managedTextures, onBoard ? LET_GO_PER_FRAME : Infinity);
    }
  } catch (err) {
    if (!faulted) console.warn('a sheet could not be taken off the graphics card', err);
    faulted = true;
  }
}

/** KEEP-LEAN: take up to `most` sheets off the graphics card (`LET_GO_PER_FRAME` on the board; all of them as the board is left for the
 *  camp, whose one frame stops the picture's loop, and where nothing of the board is drawn): the large kept sheets this fight will not draw (`drop`), then the
 *  past fighters' sheets undrawn for a moment (`staleSheet`). Whether any went. */
function letGo(uid: number, drop: readonly string[], all: readonly (TextureSource | null)[] | undefined, most: number): boolean {
  let n = 0;
  for (const id of drop) {
    const s = KEPT.get(id);
    if (n >= most || !s || s.destroyed || !onCardOf(s, uid)) continue;
    // (CAMP-REST 2: its copy comes back before it leaves the card, so a fight that draws it after all finds it, as ever)
    if (shutArt(id)) {
      wakeOne(id);
      continue;
    }
    diagMark('a kept sheet no fight now draws taken off the graphics card');
    s.unload();
    n++;
    LEAN.gone++;
  }
  const t = performance.now();
  for (const s of LET_GO) {
    if (n >= most) break;
    if (s.destroyed || !onCardOf(s, uid)) {
      LET_GO.delete(s);
      continue;
    }
    if (!staleSheet((s as unknown as { _gcLastUsed?: number })._gcLastUsed ?? -1, t)) continue;
    LET_GO.delete(s);
    diagMark("a past fighter's sheet taken off the graphics card");
    s.unload();
    n++;
    LEAN.gone++;
  }
  // (and any fighter's sheet the board holds that this fight keeps in no group (a past army's sheets at twice the pixels, a portrait's):
  //  looked over a few times a second, not every frame)
  if (n >= most || (most !== Infinity && t - swept < 250) || !all) return n > 0;
  swept = t;
  const kept = new Set(KEPT.values());
  for (const s of all) {
    if (n >= most) break;
    if (!s || s.destroyed || kept.has(s) || !fighterSheetUrl(srcOf(s)) || !onCardOf(s, uid)) continue;
    if (!staleSheet((s as unknown as { _gcLastUsed?: number })._gcLastUsed ?? -1, t)) continue;
    diagMark("a past fighter's sheet taken off the graphics card");
    s.unload();
    n++;
    LEAN.gone++;
  }
  return n > 0;
}
let swept = 0;
/** When the board was last drawn (ms). */
let drawnAt = 0;

/** CAMP-REST: the fighters' sheets the camp has no use for taken off the graphics card (`fighterRests`). Each goes up again when it is
 *  next drawn, or on a deploy's quiet frame. */
export function restFighters(renderer: unknown): void {
  const card = renderer as Card;
  const kept = new Set(KEPT.values());
  for (const s of [...(card.texture.managedTextures ?? [])]) {
    if (!s || s.destroyed || !fighterSheetUrl(srcOf(s)) || !onCardOf(s, card.uid)) continue;
    if (fighterRests(kept.has(s), (s as unknown as { _gcLastUsed?: number })._gcLastUsed ?? -1, drawnAt)) s.unload();
  }
}
/** KEEP-LEAN, for the tools: the frames sheets could be let go on, and how many went. */
const LEAN = { quiet: 0, gone: 0 };
/** A sheet's file, when it was loaded from one. */
const srcOf = (s: TextureSource): string => {
  const r = s.resource as { src?: unknown } | undefined;
  return typeof r?.src === 'string' ? r.src : '';
};

/** BOSS-ENTRANCE: whether a kept sheet is still to be handed to the graphics card (the entrance waits for none, so its walk and its card
 *  never share a frame with a sheet going up). */
export function readyPending(renderer: unknown): boolean {
  const card = renderer as Card;
  try {
    const { keep } = leanKeep([...KEPT.keys()], PREDICTED, USED, FIGHT);
    return !!nextToWarm(keep.filter((id) => !resting(id)).map((id) => KEPT.get(id)!).filter((s) => !s.destroyed), (s) => onCardOf(s, card.uid));
  } catch {
    return false;
  }
}
