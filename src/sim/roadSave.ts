// LONG-ROAD (docs/notes/long-road-1.md): what a save keeps of the Long Road, read safely (an old save has none). On its own so the meta's
// reader does not pull in the road's rules. Pure: no Pixi, no DOM.

/** The road's switch (on: the Long Road is in the game). Here, with the save's fields, so the moved stones' rule (`movedStones.ts`) can
 *  read it without the road's rules. */
export const LONG_ROAD = { on: true };
/** ROAD-BOONS: the road's mid-bosses offer Boons (`roadBoons.ts`). Here too, so the achievements can read it without the road's rules. */
export const ROAD_BOONS = { on: true };

/** The furthest road stage won, and the waystones paid (they are reached in order, so their count is the highest paid). */
export interface RoadMeta {
  best: number;
  paid: number;
  /** Its opening has been owed to the player (QUIET-NOTICES), so it is told once. */
  told?: boolean;
  /** FILM-WIRE-2: the road's film has had its turn, at the first set-out (`storyFilmRules.ts` `roadFilm`), so it plays once. */
  filmed?: boolean;
  /** LONG-ROAD 2: the waystones' prizes given (`roadPrizes.ts` `prizeKey`), each once, ever. */
  got?: string[];
  /** ROAD-BOONS: the Boons found on the road's mid-bosses (`roadBoons.ts`), for the codex's Boons. */
  boons?: string[];
}

/** The road's save, read safely: missing or broken is none. */
export function readRoad(raw: unknown): RoadMeta | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
  const got = Array.isArray(r.got) ? [...new Set(r.got.filter((g): g is string => typeof g === 'string' && /^[a-z]+:\w+$/.test(g)))] : [];
  const boons = Array.isArray(r.boons) ? [...new Set(r.boons.filter((g): g is string => typeof g === 'string' && /^\w+$/.test(g)))] : [];
  const out: RoadMeta = { best: n(r.best), paid: n(r.paid), ...(r.told === true ? { told: true } : {}), ...(r.filmed === true ? { filmed: true } : {}), ...(got.length ? { got } : {}), ...(boons.length ? { boons } : {}) };
  return out.best || out.paid || out.told || out.filmed || out.got || out.boons ? out : undefined;
}
