// KEEP-MAP 4: the Castle page is the map alone; each open plot stands out with a "+", and a tap on one opens the list of the buildings
// that can go on it. These are its rules (pure, for the tests): what a plot shows (open, built, or shut with its reason), which buildings
// the list offers and in what state, how the list pages (it never scrolls), and the map's glides.

import { buildMs, siteCosts, siteName, type SiteId } from './sim/castle';
import { GATE_ORDER, gateOfSite } from './sim/castleGates';
import { innerOf, plotOpen, ringOf, sideOf, sitesToPlace, type KeepMap, type KeepMeta, type PlotId } from './sim/keepMap';
import { commas } from './sim/numWords';

/** A row of the list: ready to build, short of crowns (it opens all the same, to show its card), or greyed with its reason. */
export type BuildState = 'ready' | 'poor' | 'busy' | 'locked';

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

/** A row the player cannot tap: the builders elsewhere, or the Chapel waiting for its stars. */
export const greyed = (s: BuildState): boolean => s === 'busy' || s === 'locked';

/** What a plot shows on the map: a building, an open plot with its "+" (a tap lists what can go on it), or a far plot still shut (shown
 *  dimmer; a tap says why). An open plot with nothing left to raise shows no "+". */
export type PlotLook = 'built' | 'open' | 'shut' | 'idle';
export function plotLook(k: KeepMap, p: PlotId, toRaise: number): PlotLook {
  if (k.plots[p]) return 'built';
  if (!toRaise) return 'idle';
  return plotOpen(k, p) ? 'open' : 'shut';
}

const SIDE_WORDS: Record<string, string> = { N: 'north', NE: 'north-east', SE: 'south-east', SW: 'south-west', NW: 'north-west' };

/** Why a shut plot is shut (a far plot opens once the near plot of its side has a building). */
export const shutWords = (p: PlotId): string => `Raise a building on the near plot of the ${SIDE_WORDS[sideOf(p)]} side first (${innerOf(sideOf(p))}), and this one opens.`;

/** The "+" on an open plot: its radius in screen pixels, the same at every zoom so it is always a finger's size (44 px across at least). */
export const PLOT_MARK_R = 24;
/** Its gentle pulse (a scale about 1), still with motion reduced. */
export const markPulse = (ms: number, reduced: boolean, phase = 0): number => (reduced ? 1 : 1 + 0.08 * Math.sin(ms / 420 + phase));

/** Every building not yet raised (the Chapel first while it is unbuilt), the ones that can be tapped before the greyed ones. Each can go
 *  on any open plot: the list is the tapped plot's. */
export function buildRows(m: BuildMeta, chapel: ChapelGate, offer: (id: SiteId) => string | null = () => null): BuildRow[] {
  const rows = sitesToPlace(m).map((id): BuildRow => {
    const cost = siteCosts(id)[0];
    const ms = buildMs(id, 1);
    const at = (state: BuildState, reason = ''): BuildRow => ({ id, cost, ms, state, reason });
    // (CASTLE-GATES: a building offered by its stars, `siteOffer`)
    const why = offer(id);
    if (why) return at('locked', why);
    if (id === 'chapel' && !chapel.open) return at('locked', chapel.waits);
    if (m.works) return at('busy', `The builders are at the ${siteName(m.works.id)}`);
    return at(m.crowns >= cost ? 'ready' : 'poor', m.crowns >= cost ? '' : `${commas(cost - m.crowns)} crowns short`);
  });
  // (a stable sort: the tappable rows first, each part in the list's own order; CASTLE-GATES: a building that opens a feature before the
  // rest, so the next gate is the first thing a new castle offers; FIRST-HOUR-3: the gates in their own order, so the building the camp's
  // call names (the next one, `campGate`) heads the list, not the Reliquary before the Mage Tower)
  const gate = (r: BuildRow): number => { const g = gateOfSite(r.id); return g ? GATE_ORDER.indexOf(g.feature) : GATE_ORDER.length; };
  return rows.map((r, i) => [r, i] as const).sort((a, b) => Number(greyed(a[0].state)) - Number(greyed(b[0].state)) || gate(a[0]) - gate(b[0]) || a[1] - b[1]).map(([r]) => r);
}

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

/** Where the camera stands for a point of the world to sit at a screen height `sy` (the strip above the list's drawer): its centre moved
 *  up or down by the difference, at the zoom it has. */
export function camFor(wx: number, wy: number, s: number, sy: number, vh: number): GlideCam {
  return { x: wx, y: wy - (sy - vh / 2) / s, s };
}

/** The map's glides (the tapped plot into the strip above the list; a new building's plot once Build is pressed): how long they take,
 *  and the camera on the way (eased in and out). */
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

/** LOOSE-ENDS: a building's plate on the map, at every zoom, as the Hall of Heroes' is: its name and level ("Library 1/5"), or its name
 *  and the time left while it is being built ("Library ⚒ 4:12"). */
export const plateText = (name: string, level: number, top: number, works?: string): string => (works ? `${name} ⚒ ${works}` : `${name} ${level}/${top}`);

/** LOOSE-ENDS: the building card's button: "Build" for a building not yet standing, "Upgrade" for one that stands (it was "Build" on both). */
export const buildVerb = (standing: boolean): { go: 'Build' | 'Upgrade'; going: 'Building' | 'Upgrading' } => (standing ? { go: 'Upgrade', going: 'Upgrading' } : { go: 'Build', going: 'Building' });

/** ART-WIRE-7c: where a plate's middle is drawn across the view: under its building, but held whole inside the view (`edge` px clear of
 *  each side), so a plate is never read cut at the screen's edge ("Chape" on one shot and "apel 1/3" on the next were read together as
 *  "Chapepel"). It is held while any of it would show; once all of it would be past the edge it is left there, off the screen. */
export function plateX(x: number, width: number, view: number, edge = 3): number {
  const half = width / 2;
  if (x + half < 0 || x - half > view) return x;
  return Math.min(view - edge - half, Math.max(edge + half, x));
}
