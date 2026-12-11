// CASTLE-GATES (docs/notes/castle-gates.md): the king's seal in a run, as rules (pure: no DOM). The relics stay hidden in the fight (the
// owner's call); one seal in the top bar stands for them, on the deploy and in the fight. A tap shows the three the fight carries and what
// each has done this fight, read from the fight's own `{ kind: 'kept' }` events. Each relic that acts pops up named, by the king's disc
// when the disc is well inside the screen (else over the board's middle, never pinned to an edge), then flies into the seal.

import type { BattleEvent } from './sim/battle';
import { KEPT, type KeptId } from './sim/keptRelics';

/** What each relic has done this fight: how many times it acted. */
export type SealTally = Partial<Record<KeptId, number>>;

/** Count the relics' acts in a tick's events. */
export function tallyKept(t: SealTally, events: readonly BattleEvent[]): SealTally {
  for (const e of events) if (e.kind === 'kept') t[e.id] = (t[e.id] ?? 0) + 1;
  return t;
}

/** The relics that act once, as a fight starts (`keptStart` in `sim/keptFight.ts`): their work is done for the whole fight. */
export const AT_START: ReadonlySet<KeptId> = new Set<KeptId>(['squireSignet', 'barracksQuilt', 'greatEmber', 'scribeInkwell', 'kinshipCord']);

/** What the seal's card says a relic has done this fight: "Since the start", "Once", "×4", or "Not yet" (a relic waits for its moment:
 *  a fall, a kill, the Decree). On the deploy, before the fight, "Ready". */
export function sealLine(id: KeptId, n: number, fighting: boolean): string {
  if (!fighting) return 'Ready';
  if (!n) return 'Not yet';
  if (AT_START.has(id)) return 'Since the start';
  return n === 1 ? 'Once' : `×${n}`;
}

/** The seal's words for a screen reader and its title: "The king's relics: Squire's Signet, Barracks Quilt, Blooded Whetstone". */
export const sealLabel = (ids: readonly KeptId[]): string => (ids.length ? `The king's relics: ${ids.map((id) => KEPT[id].name).join(', ')}` : "The king's relics");

// ---- the flourish

/** How long a flourish pops and holds where it rose before it flies to the seal, and how long the flight takes. */
export const FLOURISH_HOLD_MS = 1100;
export const FLOURISH_FLY_MS = 520;
/** How long a flourish lives in all (with reduced motion it fades where it rose in the same time). */
export const FLOURISH_MS = FLOURISH_HOLD_MS + FLOURISH_FLY_MS;
/** How far over the disc's feet a flourish pops up, and its icon's size (CSS px). */
export const FLOURISH_RISE = 70;
export const FLOURISH_PX = 46;
/** How far from the screen's sides, and from the top bar and the panel below the board, a flourish keeps (its name's width under it). */
export const FLOURISH_SAFE = { side: 70, top: 40, bottom: 120 } as const;
/** How far apart two flourishes at once stand (the second to the right, the third to the left...). */
export const FLOURISH_STEP = 64;

/**
 * Where a flourish is centred. Over the king's disc when the disc's spot stands inside the safe area (the screen less `FLOURISH_SAFE`
 * from each side, under the top bar that ends at `top`); otherwise (the disc off the screen, or the camera swinging away as a fight
 * begins) over the board's middle, a third of the way down: never pinned to an edge. The `nth` of those up at once is stepped aside.
 */
export function flourishSpot(feet: { x: number; y: number } | null, nth: number, w: number, h: number, top = 0): { x: number; y: number } {
  const minX = FLOURISH_SAFE.side;
  const maxX = w - FLOURISH_SAFE.side;
  const minY = top + FLOURISH_SAFE.top;
  const maxY = h - FLOURISH_SAFE.bottom;
  const over = feet ? { x: feet.x, y: feet.y - FLOURISH_RISE } : null;
  const inside = !!over && over.x >= minX && over.x <= maxX && over.y >= minY && over.y <= maxY;
  const at = inside ? over! : { x: w / 2, y: top + (h - top) * 0.3 };
  const side = nth === 0 ? 0 : (nth % 2 ? 1 : -1) * Math.ceil(nth / 2) * FLOURISH_STEP;
  return { x: Math.max(minX, Math.min(maxX, at.x + side)), y: at.y };
}
