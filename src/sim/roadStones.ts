// LONG-ROAD 5 (docs/notes/long-road-5.md): a waystone is a real save point. As a run passes waystone n it walks straight on, and the run as
// it stands then (walked on to stage 1 of the next stretch: the same heroes with their levels, ranks and runes as worn, the same bag, Boons,
// gold, and its lives refilled) is kept as waystone n's snapshot, the latest for each waystone. Restarting from waystone n takes that run up
// again exactly; a waystone with no snapshot (an old save's, or one cleared before this) starts as it did, a fresh warband with the stage's
// gold (`startRoad`). Kept on the device under its own key, beside the road's run slot. Pure: no Pixi, no DOM; the storage is handed in.

import { catalogueRun, runFits, type Run } from './run';
import { RELIC_BOOK } from './relics';

/** Where the waystones' snapshots are kept on the device. */
export const STONES_KEY = 'legends.roadStones';

type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Whether a run is waystone n's snapshot: a road run walked on past it, at the first stage of the stretch after, still going. */
const isStoneRun = (r: unknown, n: number): r is Run => {
  if (!r || typeof r !== 'object') return false;
  const run = r as Run;
  return Array.isArray(run.roster) && typeof run.gold === 'number' && run.mode?.kind === 'road' && run.mode.leg === n + 1 && run.stage === 1 && !run.over && !run.cleared;
};

/** Every snapshot kept, by waystone (an unreadable store is none). */
function readAll(store: Pick<Storage, 'getItem'> | undefined): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(store?.getItem(STONES_KEY) ?? 'null');
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** The waystones that have a snapshot, lowest first. */
export function stonesSaved(store: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): number[] {
  const all = readAll(store);
  return Object.keys(all)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 1 && isStoneRun(all[n], n))
    .sort((a, b) => a - b);
}

/** Whether waystone n has a snapshot. */
export const hasStone = (n: number, store: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): boolean => stonesSaved(store).includes(n);

/**
 * Keep `run` (just walked on past waystone n) as waystone n's snapshot, in place of any earlier one. A copy is kept, so the run going on
 * changes nothing in it. Returns whether it was kept (a full or blocked storage keeps nothing, and the waystone falls back to its gold).
 */
export function saveStone(n: number, run: Run, store: Store | undefined = globalThis.localStorage): boolean {
  if (!isStoneRun(run, n)) return false;
  const all = readAll(store);
  // (stamped with the Boons' catalogue as `saveSlot` stamps a run, so taking it up again converts nothing)
  all[n] = { ...(JSON.parse(JSON.stringify(run)) as Run), relicBook: RELIC_BOOK };
  try {
    store?.setItem(STONES_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}

/** Waystone n's snapshot, read safely and ready to play (a fresh copy each time), or null when it has none. */
export function loadStone(n: number, store: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): Run | null {
  const r = readAll(store)[n];
  if (!isStoneRun(r, n)) return null;
  const run = JSON.parse(JSON.stringify(r)) as Run;
  return runFits(run) ? catalogueRun(run) : null;
}
