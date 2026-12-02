// KEEP-MAP 4: the Castle page is the map alone; a "+" low on the map opens the list of the buildings that can be built. These are its
// rules (pure, for the tests): which buildings the list offers and in what state, the plot a new building is given, how the list pages
// (it never scrolls), and the map's glide to the new building's plot.

import { buildMs, siteCosts, siteName, type SiteId } from './sim/castle';
import { homeFor, ringOf, sideOf, sitesToPlace, type KeepMeta, type PlotId } from './sim/keepMap';

/** A row of the list: ready to build, short of crowns (it opens all the same, to show its card), or greyed with its reason. */
export type BuildState = 'ready' | 'poor' | 'busy' | 'locked' | 'noPlot';

export interface BuildRow {
  id: SiteId;
  /** The first level's price and time. */
  cost: number;
  ms: number;
  state: BuildState;
  /** Why a greyed row cannot be built now ('' when it can). */
  reason: string;
}

/** The slice of the save the list reads. */
export interface BuildMeta extends KeepMeta {
  crowns: number;
}

/** The Chapel's gate (stars), read by the page from `sim/modeUnlock`: whether it opens, and the words when it does not. */
export interface ChapelGate {
  open: boolean;
  waits: string;
}

/** A row the player cannot tap: the builders elsewhere, the Chapel waiting for its stars, or no plot open. */
export const greyed = (s: BuildState): boolean => s === 'busy' || s === 'locked' || s === 'noPlot';

/** The plot a building raised from the list takes: its own plot when that is open and free, else the first open plot, the near ring
 *  (round the keep) before the far one. The same place the game gives any building it places itself (`homeFor`). */
export const buildPlot = (m: KeepMeta, id: SiteId): PlotId | null => homeFor(m.keep ?? { plots: {} }, id);

/** Every building not yet raised (the Chapel first while it is unbuilt), the ones that can be tapped before the greyed ones. */
export function buildRows(m: BuildMeta, chapel: ChapelGate): BuildRow[] {
  const rows = sitesToPlace(m).map((id): BuildRow => {
    const cost = siteCosts(id)[0];
    const ms = buildMs(id, 1);
    const at = (state: BuildState, reason = ''): BuildRow => ({ id, cost, ms, state, reason });
    if (id === 'chapel' && !chapel.open) return at('locked', chapel.waits);
    if (m.works) return at('busy', `The builders are at the ${siteName(m.works.id)}`);
    if (!buildPlot(m, id)) return at('noPlot', 'No plot is open inside the wall');
    return at(m.crowns >= cost ? 'ready' : 'poor', m.crowns >= cost ? '' : `${cost - m.crowns} crowns short`);
  });
  // (a stable sort: the tappable rows first, each part in the list's own order)
  return rows.map((r, i) => [r, i] as const).sort((a, b) => Number(greyed(a[0].state)) - Number(greyed(b[0].state)) || a[1] - b[1]).map(([r]) => r);
}

const SIDE_WORDS: Record<string, string> = { N: 'north', NE: 'north-east', SE: 'south-east', SW: 'south-west', NW: 'north-west' };

/** Where a new building will stand, in words for its card ("on the north-east side, near the keep"). */
export const plotWords = (p: PlotId): string => `on the ${SIDE_WORDS[sideOf(p)]} side, ${ringOf(p) === 1 ? 'near the keep' : 'out by the wall'}`;

/** How many rows a page of the list holds, by the screen's height: the list is a drawer that leaves the map in sight above it, and it
 *  pages rather than scrolls. Two across, so always an even number. */
export function listPerPage(screenH: number): number {
  return screenH >= 840 ? 6 : 4;
}

/** The pages of a list of `n` rows, `per` a page (one at least). */
export const pagesOf = (n: number, per: number): number => Math.max(1, Math.ceil(n / Math.max(1, per)));

/** The rows on page `page` (clamped to the pages there are). */
export function pageRows<T>(rows: readonly T[], per: number, page: number): T[] {
  const p = Math.max(0, Math.min(pagesOf(rows.length, per) - 1, page));
  return rows.slice(p * per, p * per + per);
}

/** The map's glide to a new building's plot: how long it takes, and the camera on the way (eased in and out). */
export const GLIDE_MS = 750;
export interface GlideCam {
  x: number;
  y: number;
  s: number;
}
export function glideAt(from: GlideCam, to: GlideCam, t: number): GlideCam {
  const k = Math.max(0, Math.min(1, t / GLIDE_MS));
  const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
  return { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, s: from.s + (to.s - from.s) * e };
}
