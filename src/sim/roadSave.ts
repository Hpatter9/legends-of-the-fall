// LONG-ROAD (docs/notes/long-road-1.md): what a save keeps of the Long Road, read safely (an old save has none). On its own so the meta's
// reader does not pull in the road's rules. Pure: no Pixi, no DOM.

/** The road's switch (on: the Long Road is in the game). Here, with the save's fields, so the hidden modes' stones (`hiddenModes.ts`) can
 *  read it without the road's rules. */
export const LONG_ROAD = { on: true };

/** The furthest road stage won, and the waystones paid (they are reached in order, so their count is the highest paid). */
export interface RoadMeta {
  best: number;
  paid: number;
  /** Its opening has been owed to the player (QUIET-NOTICES), so it is told once. */
  told?: boolean;
  /** LONG-ROAD 2: the waystones' prizes given (`roadPrizes.ts` `prizeKey`), each once, ever. */
  got?: string[];
}

/** The road's save, read safely: missing or broken is none. */
export function readRoad(raw: unknown): RoadMeta | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
  const got = Array.isArray(r.got) ? [...new Set(r.got.filter((g): g is string => typeof g === 'string' && /^[a-z]+:\w+$/.test(g)))] : [];
  const out: RoadMeta = { best: n(r.best), paid: n(r.paid), ...(r.told === true ? { told: true } : {}), ...(got.length ? { got } : {}) };
  return out.best || out.paid || out.told || out.got ? out : undefined;
}
