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
export function campStates(open: readonly boolean[], cleared: readonly boolean[]): CampState[] {
  const next = open.findIndex((o, i) => o && !cleared[i]);
  return open.map((o, i) => (!o ? 'unmet' : cleared[i] ? 'beaten' : i === next ? 'next' : 'met'));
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
  if (dk < Math.max(reach, KEEP_W * 0.42) && dk < bd) best = { kind: 'keep' };
  return best;
}

/** The candles' flicker: a light's strength about 1, at a time (ms); steady with motion reduced. */
export function flicker(ms: number, phase: number, reduced: boolean): number {
  if (reduced) return 1;
  return 1 + 0.06 * Math.sin(ms / 97 + phase) + 0.04 * Math.sin(ms / 41 + phase * 2.3) + 0.03 * Math.sin(ms / 263 + phase * 0.7);
}
/** The glow round the next army to fight: a slow pulse about 1; steady with motion reduced. */
export const nextGlow = (ms: number, reduced: boolean): number => (reduced ? 1 : 1 + 0.18 * Math.sin(ms / 520));
