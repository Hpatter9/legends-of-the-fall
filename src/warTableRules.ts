// WAR-TABLE: the Armies page as a campaign map lying on a war-room table (docs/notes/war-table.md). These are its rules, pure for the
// tests (no DOM, no clock): the world's frame (the table and the map on it), where the keep and each army's camp stand, each camp's
// state (met, beaten, next to fight, or a mystery), the ink roads, the camera's limits and the taps' reach.

import { mapFps, mapRes } from './keepMapRules';
export { mapFps, mapRes };

/** The world, in world px: the table, and the map lying on it with a border of oak all round (the map's edge, its weights and the
 *  candles stand on the border). The map is tall for an upright phone. */
export const TABLE = { w: 1500, h: 2300 } as const;
export const MAP = { x: 170, y: 170, w: 1160, h: 1960 } as const;
/** The keep, at the map's heart. */
export const KEEP_AT: readonly [number, number] = [MAP.x + MAP.w / 2, MAP.y + MAP.h / 2];

/** Each army's camp, by its order on the march (the first nearest the keep, spiralling out): an angle round the keep (degrees from
 *  north, clockwise) and a reach as a share of the map's half-height. The lands are drawn round each. */
export const CAMP_SPOTS: readonly (readonly [number, number])[] = [
  [30, 0.34], [135, 0.36], [250, 0.33], [345, 0.52], [80, 0.55], [195, 0.6], [290, 0.66], [40, 0.82], [160, 0.84],
];
/** A camp's place on the map (world px), from its order. The map is narrower than it is tall: the reach across is scaled to fit. */
export function campAt(i: number): [number, number] {
  const [deg, reach] = CAMP_SPOTS[i % CAMP_SPOTS.length];
  const a = (deg * Math.PI) / 180;
  const ry = (MAP.h / 2) * reach;
  const rx = Math.min(ry, (MAP.w / 2) * 0.82 * Math.min(1, reach / 0.6));
  return [Math.round(KEEP_AT[0] + Math.sin(a) * rx), Math.round(KEEP_AT[1] - Math.cos(a) * ry)];
}

/** A camp's state: beaten (cleared), the next to fight (the first open and not yet cleared), met (open), or a mystery (not met yet:
 *  its name and details hidden). */
export type CampState = 'beaten' | 'next' | 'met' | 'unmet';
export function campStates(open: readonly boolean[], cleared: readonly boolean[], ready = -1): CampState[] {
  // (NEXT-FIGHT: `ready`, the camp of the fight the party is most ready for, glows when it is open; else the first open camp not beaten)
  const next = ready >= 0 && open[ready] ? ready : open.findIndex((o, i) => o && !cleared[i]);
  // (the ready camp glows even if its army's Normal is beaten: its next tier is the fight)
  return open.map((o, i) => (!o ? 'unmet' : i === next ? 'next' : cleared[i] ? 'beaten' : 'met'));
}

/** An ink road from the keep to a camp: a gentle curve (a quadratic's control point pushed off the straight line), the same each time. */
export function roadOf(to: readonly [number, number], i: number): { from: [number, number]; via: [number, number]; to: [number, number] } {
  const [x0, y0] = KEEP_AT;
  const [x1, y1] = to;
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const bend = (i % 2 ? 1 : -1) * len * 0.16;
  return { from: [x0, y0], via: [mx + (-(y1 - y0) / len) * bend, my + ((x1 - x0) / len) * bend], to: [x1, y1] };
}

/** The pieces' sizes on the map (world px across): a camp's plinth (raised 1.3 times after the look round, so the camps read beside the
 *  keep zoomed out), and the keep's round plinth. */
export const PIECE_W = 195;
export const KEEP_W = 200;
/** How far from a piece's foot a tap still finds it (world px), and the least it may be on the screen (px): a finger's size. */
export const PIECE_REACH = 100;
export const TAP_MIN_PX = 22;

/** The camera: the world point at the middle of the view and the zoom (screen px a world px). */
export interface Cam {
  x: number;
  y: number;
  s: number;
}
/** The zoom's limits: out to the whole table across the screen, in to about four screens of map across. */
export function zoomLimits(vw: number, vh: number): { min: number; max: number } {
  const min = Math.min(vw / TABLE.w, vh / TABLE.h);
  return { min, max: Math.max(min, (4 * vw) / MAP.w) };
}
/** The zoom a visit opens at: the map about two and a half screens across (and so about three screens tall). */
export const homeZoom = (vw: number, vh: number): number => {
  const { min, max } = zoomLimits(vw, vh);
  return Math.max(min, Math.min(max, (2.5 * vw) / MAP.w));
};
/** The camera kept inside its limits: the zoom between them, and the view never past the table's edge (a view wider than the table
 *  is centred on it). */
export function clampCam(c: Cam, vw: number, vh: number): Cam {
  const { min, max } = zoomLimits(vw, vh);
  const s = Math.max(min, Math.min(max, c.s));
  const fit = (v: number, half: number, size: number) => (half * 2 >= size ? size / 2 : Math.max(half, Math.min(size - half, v)));
  return { x: fit(c.x, vw / 2 / s, TABLE.w), y: fit(c.y, vh / 2 / s, TABLE.h), s };
}
/** Where a visit opens: at the home zoom, on the camp to fight next (or the keep when every army is beaten), pulled a little towards
 *  the keep so the road to it shows. */
export function homeCam(vw: number, vh: number, focus: readonly [number, number] | null): Cam {
  const s = homeZoom(vw, vh);
  const [fx, fy] = focus ?? KEEP_AT;
  return clampCam({ x: fx * 0.7 + KEEP_AT[0] * 0.3, y: fy * 0.7 + KEEP_AT[1] * 0.3, s }, vw, vh);
}

/** LOOSE-ENDS: the keep's picture stands on its plinth's top, well above the plinth's foot (`KEEP_AT`), so a tap on its towers was out of
 *  reach of the foot and did nothing. The box over the whole keep, plinth and towers, in world px about its foot: a tap inside it is the
 *  keep's, whatever else is near (the camps stand well clear of it). */
export const KEEP_TAP = { half: KEEP_W * 0.62, up: 265, down: 30 } as const;
export const onKeep = (p: readonly [number, number]): boolean =>
  Math.abs(p[0] - KEEP_AT[0]) <= KEEP_TAP.half && p[1] >= KEEP_AT[1] - KEEP_TAP.up && p[1] <= KEEP_AT[1] + KEEP_TAP.down;

/** LOOSE-ENDS: the screen px the page's own title (top) and Back (bottom) take over the table, kept clear when a visit is framed. */
export const FRAME_INSET = { top: 120, bottom: 90, side: 16 } as const;

/** LOOSE-ENDS: where a visit opens when it is not asked for one army: framed on the armies beaten and the next one to fight (with the keep
 *  between them), so a player sees where they have been and where they go; never closer than the home zoom, never further out than the
 *  whole table. With nothing beaten it is the home view, on the next camp. Each point is a piece's foot; the frame reaches up a piece's
 *  height above it. */
export function frameCam(vw: number, vh: number, focus: readonly [number, number] | null, beaten: readonly (readonly [number, number])[]): Cam {
  if (!beaten.length) return homeCam(vw, vh, focus);
  const pts = [...beaten, ...(focus ? [focus] : []), KEEP_AT];
  const x0 = Math.min(...pts.map((p) => p[0])) - PIECE_W * 0.6;
  const x1 = Math.max(...pts.map((p) => p[0])) + PIECE_W * 0.6;
  const y0 = Math.min(...pts.map((p) => p[1])) - PIECE_W * 1.3;
  const y1 = Math.max(...pts.map((p) => p[1])) + PIECE_W * 0.35;
  const w = vw - FRAME_INSET.side * 2;
  const h = vh - FRAME_INSET.top - FRAME_INSET.bottom;
  const s = Math.min(homeZoom(vw, vh), w / (x1 - x0), h / (y1 - y0));
  // (the box's middle sits in the middle of the clear band, which is a little below the screen's middle)
  const cy = (y0 + y1) / 2 - (FRAME_INSET.top - FRAME_INSET.bottom) / 2 / s;
  return clampCam({ x: (x0 + x1) / 2, y: cy, s }, vw, vh);
}

/** What a tap at a world point finds: the nearest piece (a camp by its order, or the keep) within reach, a finger's size at least
 *  however far out the map is zoomed. A piece's reach is measured from its middle, a little above its foot. */
export function tapAt(p: readonly [number, number], s: number, camps: readonly (readonly [number, number])[]): { kind: 'camp'; i: number } | { kind: 'keep' } | null {
  const reach = Math.max(PIECE_REACH, TAP_MIN_PX / s);
  let best: { kind: 'camp'; i: number } | { kind: 'keep' } | null = null;
  let bd = reach;
  const near = (x: number, y: number) => Math.hypot(p[0] - x, p[1] - (y - 30));
  camps.forEach(([x, y], i) => {
    const d = near(x, y);
    if (d < bd) [best, bd] = [{ kind: 'camp', i }, d];
  });
  const dk = near(KEEP_AT[0], KEEP_AT[1]);
  if ((dk < Math.max(reach, KEEP_W * 0.42) && dk < bd) || onKeep(p)) best = { kind: 'keep' };
  return best;
}

/** The candles' flicker: a light's strength about 1, at a time (ms); steady with motion reduced. */
export function flicker(ms: number, phase: number, reduced: boolean): number {
  if (reduced) return 1;
  return 1 + 0.06 * Math.sin(ms / 97 + phase) + 0.04 * Math.sin(ms / 41 + phase * 2.3) + 0.03 * Math.sin(ms / 263 + phase * 0.7);
}
/** The glow round the next army to fight: a slow pulse about 1; steady with motion reduced. */
export const nextGlow = (ms: number, reduced: boolean): number => (reduced ? 1 : 1 + 0.18 * Math.sin(ms / 520));

// ---- WAR-TABLE-RANKS: each army's piece stands on a base of the metal its stars have earned (docs/notes/war-table-ranks.md) ----

/** A base, lowest first: copper, silver, gold; the legend (gold wreathed in ghostly flame: the fight for the last star); and the fallen
 *  piece, every star won, the army defeated (toppled and cracked on its gold base, the flame out, a dagger planted by it). */
export type BaseRank = 'copper' | 'silver' | 'gold' | 'legend' | 'fallen';
export const BASE_RANKS: readonly BaseRank[] = ['copper', 'silver', 'gold', 'legend', 'fallen'];
/** The metals' marks, as shares of an army's most stars (the owner's, with 11 stars: 0-2 copper, 3-5 silver, from 6 gold). Read against
 *  the army's own most, so a twelfth star moves the marks with it. */
export const SILVER_AT = 3 / 11;
export const GOLD_AT = 6 / 11;
/** The ghostly flame burns while this many stars or fewer are left to win (the owner's: with 11 stars, on 9 and 10, the fight for the
 *  last stretch); every star won puts it out, the army defeated. */
export const FLAME_LEFT = 2;

/** The base an army's piece stands on, by its stars out of its most. */
export function baseRank(stars: number, most: number): BaseRank {
  if (most <= 0) return 'copper';
  if (stars >= most) return 'fallen';
  if (most - stars <= FLAME_LEFT) return 'legend';
  // (each mark in whole stars, rounded up: 3 and 6 of 11; a hair's rounding error never moves one)
  if (stars >= Math.ceil(GOLD_AT * most - 1e-9)) return 'gold';
  if (stars >= Math.ceil(SILVER_AT * most - 1e-9)) return 'silver';
  return 'copper';
}

/** The armies whose base has risen since the table last showed them, to play each one's rank-up moment once. A table that has
 *  never shown the bases (an old save's first look) plays none: it notes them as they stand. An army not shown before (just met)
 *  plays none either: its piece arrives as it is. */
export function rankUps(shown: Readonly<Record<string, BaseRank>> | undefined, now: Readonly<Record<string, BaseRank>>): string[] {
  if (!shown) return [];
  return Object.keys(now).filter((id) => shown[id] !== undefined && BASE_RANKS.indexOf(now[id]) > BASE_RANKS.indexOf(shown[id]));
}

/** How long a rank-up moment lasts (ms). */
export const RANK_MOMENT_MS = 2200;
/** A rank-up moment at a time into it (ms), each part 0..1. A new metal: a flash and the metal washing up the base (`flash`, `wash`).
 *  The flame reached: it catches (`ignite`). The last star won: the flame gutters out (`gutter`, its strength left), the piece cracks
 *  and falls (`fall`, how far over, with a little bounce as it lands) and dust puffs up where it lands (`dust`). `done` once over.
 *  With motion reduced, none of the movement: each part at its end at once. */
export function rankMoment(ms: number, reduced: boolean): { flash: number; wash: number; ignite: number; gutter: number; fall: number; dust: number; done: boolean } {
  const done = ms >= RANK_MOMENT_MS;
  if (reduced) return { flash: 0, wash: 1, ignite: 1, gutter: 0, fall: 1, dust: 0, done };
  const t = Math.max(0, ms);
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  // (a flash rising to its height at 0.25 s and gone by 0.9 s; the wash from 0.2 s to 1.4 s, eased; the flame from 1.2 s)
  const flash = t < 250 ? t / 250 : Math.max(0, 1 - (t - 250) / 650);
  const w = clamp((t - 200) / 1200);
  const wash = w * w * (3 - 2 * w);
  const ignite = clamp((t - 1200) / 800);
  // (the topple: the flame gutters out over 0.6 s, the piece tips from 0.7 s and falls faster and faster, lands at 1.3 s with a small
  //  bounce, and the dust rises from 1.3 s to 2.1 s)
  const gutter = 1 - clamp(t / 600);
  const f = clamp((t - 700) / 600);
  const bounce = t > 1300 ? Math.sin(clamp((t - 1300) / 300) * Math.PI) * 0.06 : 0;
  const fall = f * f - bounce;
  const dust = clamp((t - 1300) / 800);
  return { flash, wash, ignite, gutter, fall, dust, done };
}

/** A silver or gold base's sheen: where a slow band of light is across it (0..1, left to right), or null between sweeps. One sweep
 *  every `SHEEN_EVERY` ms, each base at its own time (`phase`); none with motion reduced. */
export const SHEEN_EVERY = 7000;
export const SHEEN_MS = 1100;
export function sheenAt(ms: number, phase: number, reduced: boolean): number | null {
  if (reduced) return null;
  const t = (((ms + phase * SHEEN_EVERY) % SHEEN_EVERY) + SHEEN_EVERY) % SHEEN_EVERY;
  return t < SHEEN_MS ? t / SHEEN_MS : null;
}

/** A gold glint's strength (0..1) at a time: a quick twinkle now and then, each glint at its own time; none with motion reduced. */
export function glintAt(ms: number, i: number, reduced: boolean): number {
  if (reduced) return 0;
  const every = 2300 + ((i * 977) % 1700);
  const t = (ms + i * 811) % every;
  return t < 420 ? Math.sin((t / 420) * Math.PI) : 0;
}
