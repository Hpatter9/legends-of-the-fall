// KEEP-MAP: where each castle building stands on the Castle tab's map (docs/design/keep-map.md). The castle's rules (`castle.ts`: levels,
// costs, times, effects) are untouched; this is only the plot each site was raised on. Ten plots on five sides of the keep, an inner
// and an outer one a side (the south side is the gate's and has none). A side's outer plot opens once its inner plot has a building.
// Pure rules: no DOM, no randomness.

import { BUILDING_IDS, RETIRED_IDS, ROOM_BUILDING_IDS, chapelLevel, siteLevel, siteTop, type Castle, type SiteId, type Works } from './castle';

export type Side = 'N' | 'NE' | 'SE' | 'SW' | 'NW';
export const SIDES: readonly Side[] = ['N', 'NE', 'SE', 'SW', 'NW'];
export type PlotId = `${Side}${1 | 2}`;
/** The ten plots: the five inner ones first, then the five outer, each round from the north. */
export const PLOT_IDS: readonly PlotId[] = [...SIDES.map((s) => `${s}1` as PlotId), ...SIDES.map((s) => `${s}2` as PlotId)];
export const isPlotId = (x: unknown): x is PlotId => typeof x === 'string' && (PLOT_IDS as readonly string[]).includes(x);
export const sideOf = (p: PlotId): Side => p.slice(0, -1) as Side;
/** 1 for an inner plot (between the keep's wall and ring 1), 2 for an outer one. */
export const ringOf = (p: PlotId): 1 | 2 => (p.endsWith('2') ? 2 : 1);
export const innerOf = (s: Side): PlotId => `${s}1` as PlotId;
export const outerOf = (s: Side): PlotId => `${s}2` as PlotId;

/** Every site that can stand on the map (nine, for ten plots: one plot is always spare; the Smithy went with the gear, KEPT-RELICS 4 and 5,
 *  and the Watchtower after it, WATCHTOWER-GONE). */
export const MAP_SITES: readonly SiteId[] = [...BUILDING_IDS, 'chapel', ...ROOM_BUILDING_IDS, 'shrine'];
/** The sites a saved map is read with: the Smithy and the Watchtower too, so a save's is read where it stood, to be taken down and its
 *  plot freed once (`gearGone.ts` `freePlot`). */
const READ_SITES: readonly SiteId[] = [...MAP_SITES, ...RETIRED_IDS];

/** The map's record in the save: which site stands on which plot. */
export interface KeepMap {
  plots: Partial<Record<PlotId, SiteId>>;
}

/** Where a site goes when the game places it itself (an old save, or a building raised from the ledger): its own plot, else the
 *  first open one. The inner plots are named first so an old castle fills the near ring before the far. */
export const PREFER: Readonly<Record<SiteId, PlotId>> = {
  chapel: 'N1',
  library: 'NW1',
  treasury: 'NE1',
  armoury: 'SW1',
  barracks: 'SE1',
  mageTower: 'N2',
  watchtower: 'NE2',
  stable: 'SE2',
  smithy: 'SW2',
  hall: 'NW2',
  // (CASTLE-GATES: the Eidolon Shrine on the last free plot; the Sanctum and the Hall of Heroes stand on their own spots beside the keep,
  // never on a plot: `FIXED_SITES`, these two named only so the table is whole)
  shrine: 'SW2',
  sanctum: 'SW2',
  heroHall: 'SW2',
};
/** CASTLE-GATES: the look a new building wears on the map until its own render lands. Empty since KEEP-MAP 5: the Eidolon Shrine
 *  (`b-shrine-0`) and the Summoning Sanctum (`sanctum`) are rendered with the rest, as the Hall of Heroes (`heroes-hall`) is. */
export const ART_STAND_IN: Partial<Readonly<Record<SiteId, SiteId>>> = {};
/** CASTLE-GATES: the sites that stand on a fixed spot beside the keep, not on a plot. */
export const FIXED_SITES: readonly SiteId[] = ['sanctum', 'heroHall'];
/** The order of the plots tried after a site's own: the inner ring round from the north, then the outer. */
export const FALLBACK: readonly PlotId[] = PLOT_IDS;

/** The slice of the save these rules read and change. */
export interface KeepMeta {
  castle: Castle;
  chapel?: boolean;
  works?: Works;
  keep?: KeepMap;
  /** WATCHTOWER-GONE: the levels of a Watchtower the save had, still counted in the castle's rank (`watchtowerGone.ts`). */
  rankKept?: number;
}

/** Whether a site stands (any level) or is going up now: such a site has a plot. */
export function siteStands(m: KeepMeta, id: SiteId): boolean {
  const level = id === 'chapel' ? chapelLevel(m) : siteLevel(m.castle, id);
  return level > 0 || m.works?.id === id;
}

export const plotOf = (k: KeepMap, id: SiteId): PlotId | null => PLOT_IDS.find((p) => k.plots[p] === id) ?? null;

/** A plot can take a building: an inner plot always, an outer one once the inner plot of its side has a building. */
export function plotOpen(k: KeepMap, p: PlotId): boolean {
  return ringOf(p) === 1 || !!k.plots[innerOf(sideOf(p))];
}

/** Put a site on a plot. False (and nothing changed) if the plot is locked or taken, or the site already stands elsewhere. */
export function placeSite(k: KeepMap, p: PlotId, id: SiteId): boolean {
  if (!plotOpen(k, p) || k.plots[p] || plotOf(k, id)) return false;
  k.plots[p] = id;
  return true;
}

/** Where the game puts a site itself: its own plot when that is open and free (a far one only once the near ring is full), else the
 *  first open free plot. */
export function homeFor(k: KeepMap, id: SiteId): PlotId | null {
  const own = PREFER[id];
  // (a site whose own plot is a far one takes it only once the near ring is full, so the near ring fills first)
  const nearFree = PLOT_IDS.some((p) => ringOf(p) === 1 && !k.plots[p]);
  if (plotOpen(k, own) && !k.plots[own] && (ringOf(own) === 1 || !nearFree)) return own;
  return FALLBACK.find((p) => plotOpen(k, p) && !k.plots[p]) ?? null;
}

/** The map read from a save: unknown plots or sites dropped, a site named twice kept on its first plot only, an outer plot whose inner
 *  one is empty dropped. */
export function readKeep(raw: unknown): KeepMap {
  const k: KeepMap = { plots: {} };
  const plots = raw && typeof raw === 'object' ? (raw as { plots?: unknown }).plots : null;
  if (!plots || typeof plots !== 'object') return k;
  for (const p of PLOT_IDS) {
    const id = (plots as Record<string, unknown>)[p];
    if (typeof id === 'string' && (READ_SITES as readonly string[]).includes(id) && !plotOf(k, id as SiteId)) k.plots[p] = id as SiteId;
  }
  for (const p of PLOT_IDS) if (ringOf(p) === 2 && k.plots[p] && !k.plots[innerOf(sideOf(p))]) delete k.plots[p];
  return k;
}

/**
 * Bring the map in line with the castle: a site that stands (or is going up) but has no plot is given its home; a plot holding a site
 * that neither stands nor is going up is cleared (a building the player only looked at). An old save, with no map, is laid out here
 * once. Returns true when anything changed. Nothing but `m.keep` is touched.
 */
export function settleKeep(m: KeepMeta): boolean {
  const k = (m.keep ??= { plots: {} });
  let changed = false;
  for (const p of PLOT_IDS) {
    const id = k.plots[p];
    if (id && !siteStands(m, id)) {
      delete k.plots[p];
      changed = true;
    }
  }
  // (clearing an inner plot can strand its outer one: the outer moves in)
  for (const s of SIDES) {
    const out = k.plots[outerOf(s)];
    if (out && !k.plots[innerOf(s)]) {
      k.plots[innerOf(s)] = out;
      delete k.plots[outerOf(s)];
      changed = true;
    }
  }
  // (the inner ones first, so an old castle fills the near ring before the far)
  const order = [...MAP_SITES].sort((a, b) => PLOT_IDS.indexOf(PREFER[a]) - PLOT_IDS.indexOf(PREFER[b]));
  for (const id of order) {
    if (!siteStands(m, id) || plotOf(k, id)) continue;
    const p = homeFor(k, id);
    if (p) {
      k.plots[p] = id;
      changed = true;
    }
  }
  return changed;
}

/** The ring each side's wall stands at: 0 with no building, 1 for an inner plot's, 2 for an outer's. The gate side (S) stands at the
 *  lower of its neighbours (SE and SW), so the gatehouse moves out only when both flanks have. A castle with every building raised has its
 *  wall out all the way round (WATCHTOWER-GONE: there is a plot more than there are buildings, and the spare one is no gap in the wall). */
export type WallRings = Record<Side | 'S', 0 | 1 | 2>;
export function wallRings(k: KeepMap): WallRings {
  const r = {} as WallRings;
  const whole = MAP_SITES.every((id) => plotOf(k, id));
  for (const s of SIDES) r[s] = whole ? 2 : k.plots[outerOf(s)] ? 2 : k.plots[innerOf(s)] ? 1 : 0;
  r.S = Math.min(r.SE, r.SW) as 0 | 1 | 2;
  return r;
}

/** The plots open for a building now (free and unlocked). */
export const openPlots = (k: KeepMap): PlotId[] => PLOT_IDS.filter((p) => plotOpen(k, p) && !k.plots[p]);

/** The sites a plot's card offers: every site with no plot yet, the Chapel first while it is unbuilt (it opens the spellbook). */
export function sitesToPlace(m: KeepMeta): SiteId[] {
  const k = m.keep ?? { plots: {} };
  const free = MAP_SITES.filter((id) => !plotOf(k, id) && !siteStands(m, id));
  return free.sort((a, b) => (a === 'chapel' ? -1 : b === 'chapel' ? 1 : 0));
}

/** The castle's rank: every site's level added, the Chapel's too (KEEP-MAP 3), and the levels of a Watchtower the save had before it was
 *  retired (`rankKept`), never past the most there is: a castle's share of the top, and so its keep's look, is never less than it was. */
export const castleRank = (m: KeepMeta): number => Math.min(castleTopRank(), MAP_SITES.reduce((n, id) => n + (id === 'chapel' ? chapelLevel(m) : siteLevel(m.castle, id)), 0) + (m.rankKept ?? 0));
/** The most the castle's rank can be: every site that can stand at its top. The Smithy and the Watchtower are not (they are gone),
 *  so a castle built to its top reaches the keep's top stage. */
export const castleTopRank = (): number => MAP_SITES.reduce((n, id) => n + siteTop(id), 0);

/** KEEP-MAP 3: the keep's stage (0 to 5) by the castle's rank (every site's level added) as a share of the most it can be: a tower-house;
 *  a tower with turrets and a hall; a donjon of four towers; a gothic chapel wing; spires and heraldry; the great citadel at the top. */
export const KEEP_STAGES = 6;
export const keepLookOf = (rank: number, maxRank: number): number =>
  Math.max(0, Math.min(KEEP_STAGES - 1, Math.floor((KEEP_STAGES * rank) / Math.max(1, maxRank) + 1e-9)));

/** KEEP-MAP 3: a building's look at a level: one look a level (the owner's ask: every upgrade shows on the map), 0 for its first. */
export function lookOf(level: number, top: number): number {
  return Math.max(0, Math.min(top, Math.max(1, level)) - 1);
}
