// WATCHTOWER-GONE (docs/notes/watchtower-gone.md, the owner: "retire the Watchtower"): its first two levels opened march orders nothing in the
// game chooses any more, and its third sent every march by the army's first land. The building is gone, and a save that raised it is paid
// back once on load, as the Smithy was (`gearGone.ts`), with a card that says what came back:
//
// - every level that stood, at what it cost, and a level still going up, at what was paid for it (the builders are free);
// - its plot, free for another building (one behind it on its side moves in, `freePlot`);
// - its levels still counted in the castle's rank (`Meta.rankKept`, `castleRank`), so no castle's rank or keep looks less than it did.
//
// The flag `towerPaid` says the pay-back is done, so it is never paid twice. A run under way keeps the road and the orders it set out with
// to its end (`Run.orders`); no new march takes one. No save version changes. Pure rules: no Pixi, no DOM.

import { ROOM_BUILDINGS, type Castle } from './castle';
import { freePlot } from './gearGone';
import type { Meta } from './meta';

const COSTS = ROOM_BUILDINGS.watchtower.costs;

/** What a save was paid back, for its card. */
export interface WatchtowerGone {
  crowns: number;
  /** The levels that stood, and whether one was going up. */
  levels: number;
  building?: boolean;
}

/** What a save's Watchtower is worth back, nothing changed. */
export function watchtowerRefund(m: Pick<Meta, 'castle' | 'works'>): WatchtowerGone {
  const levels = Math.max(0, Math.min(COSTS.length, Math.floor(Number((m.castle as Castle | undefined)?.watchtower) || 0)));
  const building = m.works?.id === 'watchtower';
  const paid = COSTS.slice(0, levels).reduce((n, c) => n + c, 0) + (building ? COSTS[(m.works!.level ?? 1) - 1] ?? 0 : 0);
  return { crowns: paid, levels, ...(building ? { building } : {}) };
}

/** Pay a save back for its Watchtower, once: the crowns in, the tower and its works down, its plot freed, its levels kept in the rank.
 *  Returns what was paid (for the card), or undefined when it was settled already or there was no tower. */
export function settleWatchtowerGone(m: Meta): WatchtowerGone | undefined {
  if (m.towerPaid) return undefined;
  m.towerPaid = true;
  const g = watchtowerRefund(m);
  delete (m.castle as Castle).watchtower;
  if (m.works?.id === 'watchtower') delete m.works;
  if (m.keep) freePlot(m.keep, 'watchtower');
  if (g.levels) m.rankKept = g.levels;
  if (!g.crowns) return undefined;
  m.crowns += g.crowns;
  return g;
}

/** What a save kept for the card, read with care: none when it is not one. */
export function readWatchtowerGone(raw: unknown): WatchtowerGone | undefined {
  const g = raw as WatchtowerGone | undefined;
  if (!g || typeof g !== 'object' || !(Number(g.crowns) > 0)) return undefined;
  return { crowns: Math.floor(Number(g.crowns)), levels: Math.max(0, Math.min(COSTS.length, Math.floor(Number(g.levels) || 0))), ...(g.building === true ? { building: true } : {}) };
}

/** The levels a castle's rank keeps for a tower it had: 0 to the tower's three. */
export const readRankKept = (raw: unknown): number | undefined => {
  const n = Math.floor(Number(raw));
  return n > 0 ? Math.min(COSTS.length, n) : undefined;
};

/** The card's words, a line each; `more` is whether the castle has a building left to raise on the freed plot. */
export function watchtowerGoneLines(g: WatchtowerGone, more = true): string[] {
  const what = g.levels ? `every crown its ${g.levels === 1 ? 'one level' : `${g.levels} levels`}${g.building ? ' and the one going up' : ''} cost` : 'every crown it cost, and the builders are free';
  return [`${g.crowns.toLocaleString('en-GB')} crowns back`, `That is ${what}.`, ...(more ? ['Its plot is free for another building.'] : []), ...(g.levels ? ['Your castle keeps its rank.'] : [])];
}
