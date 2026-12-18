// KEEP-MAP: the Castle tab's map as geometry (docs/design/keep-map.md): the world frame every picture is laid on (1024 x 1536, the keep
// at its centre), the three wall rings, the ten plots, the wall's shape for a castle, the streets the heroes walk, the camera's limits and
// the frame rate. Pure: no DOM, no Pixi (the tests import it).

import { PLOT_IDS, SIDES, innerOf, outerOf, ringOf, sideOf, wallRings, type KeepMap, type PlotId, type Side, type WallRings } from './sim/keepMap';

export type Pt = [number, number];
export interface Box { x: number; y: number; w: number; h: number }

/** The world frame (world px); every layer of the map is drawn on it. */
export const WORLD = { w: 1024, h: 1536 } as const;
/** The keep's centre. */
export const C: Pt = [512, 800];
/** The three wall rings, each a hexagon through six corners on an ellipse of these radii (world px, already drawn at the camera's slant). */
export const RINGS: readonly Pt[] = [[150, 165], [320, 345], [485, 570]];
/** The six corners' angles (degrees, 0 east, counter-clockwise). Side i of the polygon runs from CORNERS[i] to CORNERS[i] + 60. */
export const CORNERS = [0, 60, 120, 180, 240, 300] as const;
/** The sides in the order the polygon walks them (from the east corner, counter-clockwise); S is the gate's. */
export const WALK: readonly (Side | 'S')[] = ['NE', 'N', 'NW', 'SW', 'S', 'SE'];
/** Each side's middle angle. */
export const SIDE_ANGLE: Readonly<Record<Side | 'S', number>> = { NE: 30, N: 90, NW: 150, SW: 210, S: 270, SE: 330 };
/** The plot footprints (world px): inner and outer. */
export const PLOT_IN: Pt = [104, 84];
export const PLOT_OUT: Pt = [120, 96];
/** The keep's footprint. */
export const KEEP_BOX: Box = { x: C[0] - 80, y: C[1] - 70, w: 160, h: 130 };
/** HERO-FIELD 2: the Hall of Heroes, the one building every castle has standing (never built, never upgraded, its bonuses never lost), a
 *  fixed piece on its own ground east of the keep, between the first east plots (NE1 above, SE1 below) and clear of the first ring's
 *  corner tower, so it takes no plot from the player. `HALL_AT` is where its render is anchored (the middle of its ground), `HALL_FOOT`
 *  the front of its forecourt (what it is sorted by), `HALL_BOX` what it covers as it stands (a tap in it opens the Hall). */
export const HALL_AT: Pt = [745, 804];
export const HALL_FOOT = HALL_AT[1] + 20;
export const HALL_BOX: Box = { x: 702, y: 744, w: 88, h: 82 };
/** CASTLE-GATES: the Summoning Sanctum, the Hall's twin west of the keep (its spot the Hall's mirrored across the keep's middle), so it too
 *  takes no plot. Unbuilt, each of the two shows a "+" on its ground (`fixedLook`). */
export const SANCTUM_AT: Pt = [2 * C[0] - HALL_AT[0], HALL_AT[1]];
export const SANCTUM_FOOT = SANCTUM_AT[1] + 20;
export const SANCTUM_BOX: Box = { x: 2 * C[0] - HALL_BOX.x - HALL_BOX.w, y: HALL_BOX.y, w: HALL_BOX.w, h: HALL_BOX.h };
/** Where each fixed site stands, and the box a tap on it lands in. */
export const FIXED_AT = { heroHall: { at: HALL_AT, box: HALL_BOX, foot: HALL_FOOT }, sanctum: { at: SANCTUM_AT, box: SANCTUM_BOX, foot: SANCTUM_FOOT } } as const;

const rad = (a: number) => (a * Math.PI) / 180;
/** A corner of ring `r` at angle `a`. */
export const corner = (a: number, r: number): Pt => [C[0] + RINGS[r][0] * Math.cos(rad(a)), C[1] - RINGS[r][1] * Math.sin(rad(a))];

/** A plot's centre: half way across its band, on its side's middle line (the hexagon's runs sit at cos 30 of the corners' radius). */
export function plotCentre(p: PlotId): Pt {
  const a = rad(SIDE_ANGLE[sideOf(p)]);
  const [lo, hi] = ringOf(p) === 1 ? [RINGS[0], RINGS[1]] : [RINGS[1], RINGS[2]];
  const k = Math.cos(rad(30)) / 2;
  return [C[0] + (lo[0] + hi[0]) * k * Math.cos(a), C[1] - (lo[1] + hi[1]) * k * Math.sin(a)];
}
export function plotBox(p: PlotId): Box {
  const [x, y] = plotCentre(p);
  const [w, h] = ringOf(p) === 1 ? PLOT_IN : PLOT_OUT;
  return { x: x - w / 2, y: y - h / 2, w, h };
}
/** A unit vector from the keep's centre towards a plot. */
function outward(p: PlotId): Pt {
  const [x, y] = plotCentre(p);
  const d = Math.hypot(x - C[0], y - C[1]);
  return [(x - C[0]) / d, (y - C[1]) / d];
}
/** Where a plot's building is walked to: just outside its footprint on the keep's side. */
export function doorOf(p: PlotId): Pt {
  const [x, y] = plotCentre(p);
  const [ux, uy] = outward(p);
  const b = plotBox(p);
  const t = Math.min(b.w / 2 / Math.max(1e-6, Math.abs(ux)), b.h / 2 / Math.max(1e-6, Math.abs(uy))) + 10;
  return [x - ux * t, y - uy * t];
}

/** The wall's outline for a castle: each side's run at its ring, joined by a spur where two neighbours stand at different rings. */
export function wallPolygon(r: WallRings): Pt[] {
  const pts: Pt[] = [];
  WALK.forEach((s, i) => {
    for (const p of [corner(CORNERS[i], r[s]), corner(CORNERS[i] + 60, r[s])]) {
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(last[0] - p[0], last[1] - p[1]) > 0.5) pts.push(p);
    }
  });
  const [f, l] = [pts[0], pts[pts.length - 1]];
  if (Math.hypot(f[0] - l[0], f[1] - l[1]) <= 0.5) pts.pop();
  return pts;
}
/** A stretch of wall for drawing: a side's run, or a spur between two rings. */
export interface WallPiece { kind: 'run' | 'spur'; side: Side | 'S'; a: Pt; b: Pt; ring: number; /** A spur's corner angle, and the rings it joins. */ at?: number; lo?: number; hi?: number }
export function wallPieces(r: WallRings): WallPiece[] {
  const out: WallPiece[] = [];
  WALK.forEach((s, i) => {
    out.push({ kind: 'run', side: s, a: corner(CORNERS[i], r[s]), b: corner(CORNERS[i] + 60, r[s]), ring: r[s] });
    const next = WALK[(i + 1) % WALK.length];
    if (r[next] !== r[s]) out.push({ kind: 'spur', side: s, a: corner(CORNERS[i] + 60, r[s]), b: corner(CORNERS[i] + 60, r[next]), ring: Math.max(r[s], r[next]), at: (CORNERS[i] + 60) % 360, lo: Math.min(r[s], r[next]), hi: Math.max(r[s], r[next]) });
  });
  return out;
}
/** The towers: one at every corner of the wall's outline. */
export const towersOf = (r: WallRings): Pt[] => wallPolygon(r);
/** The gatehouse: the middle of the south run. */
export const gateOf = (r: WallRings): Pt => {
  const [a, b] = [corner(240, r.S), corner(300, r.S)];
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
};

export function inPoly(p: Pt, poly: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** How far a point is from a polygon's edge. */
export function edgeDist(p: Pt, poly: readonly Pt[]): number {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j];
    const [bx, by] = poly[i];
    const dx = bx - ax;
    const dy = by - ay;
    const l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l)) : 0;
    best = Math.min(best, Math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy));
  }
  return best;
}

/** KEEP-MAP 3: the outskirts on show for a wall: the cottages and crofts in a belt just outside it (OUTSKIRT_BELT), so the town spills
 *  past its wall wherever it has grown, and those the wall has since taken in give way to the town inside. */
export const OUTSKIRT_BELT = { near: 22, far: 95 } as const;
export function outskirtsShown<T extends readonly [number, number, number]>(spots: readonly T[], poly: readonly Pt[]): T[] {
  return spots.filter((s) => {
    if (inPoly([s[0], s[1]], poly)) return false;
    // (none on the Hall of Heroes' ground)
    if (inBox([s[0], s[1]], HALL_BOX, 14) || inBox([s[0], s[1]], SANCTUM_BOX, 14)) return false;
    const d = edgeDist([s[0], s[1]], poly);
    return d >= OUTSKIRT_BELT.near && d <= OUTSKIRT_BELT.far;
  });
}

export const inBox = (p: Pt, b: Box, pad = 0): boolean => p[0] >= b.x - pad && p[0] <= b.x + b.w + pad && p[1] >= b.y - pad && p[1] <= b.y + b.h + pad;

/* -------------------------------------------------------------- the streets */

/** The streets as a graph: points, the streets between them, and the points a walker idles at (doors, gardens, the well). */
export interface Paths { pts: Pt[]; edges: [number, number][]; spots: number[]; names: string[] }

/** The streets of a castle: round the keep, out to each building's door, along the ring roads, and to the gate (through the market once
 *  the gate side has moved out). They grow with the wall. */
export function keepPaths(k: KeepMap): Paths {
  const r = wallRings(k);
  const g: Paths = { pts: [], edges: [], spots: [], names: [] };
  const at = new Map<string, number>();
  const node = (name: string, p: Pt, spot = false): number => {
    let i = at.get(name);
    if (i === undefined) {
      i = g.pts.length;
      at.set(name, i);
      g.pts.push([Math.round(p[0]), Math.round(p[1])]);
      g.names.push(name);
      if (spot) g.spots.push(i);
    }
    return i;
  };
  const edge = (a: number, b: number) => g.edges.push([a, b]);
  // (round the keep: its four corners, a point on each face a side's street leaves from, and its door on the south face)
  const [x0, y0, x1, y1] = [KEEP_BOX.x - 12, KEEP_BOX.y - 10, KEEP_BOX.x + KEEP_BOX.w + 12, KEEP_BOX.y + KEEP_BOX.h + 20];
  const ring: [string, Pt, boolean][] = [
    ['k-nw', [x0, y0], false], ['k-N', [C[0], y0], false], ['k-ne', [x1, y0], false], ['k-NE', [x1, C[1] - 40], false], ['k-SE', [x1, C[1] + 40], false],
    ['k-se', [x1, y1], false], ['door', [C[0], y1], true], ['k-sw', [x0, y1], false], ['k-SW', [x0, C[1] + 40], false], ['k-NW', [x0, C[1] - 40], false],
  ];
  const ids = ring.map(([n, p, s]) => node(n, p, s));
  ids.forEach((id, i) => edge(id, ids[(i + 1) % ids.length]));
  // (the well and a bench in the keep's courtyard)
  edge(node('well', [C[0] + 62, y1 + 20], true), at.get('door')!);
  edge(node('bench', [C[0] - 62, y1 + 20], true), at.get('door')!);
  // (the gate: inside the gatehouse; once the gate side is out, a market square between it and the keep)
  const gate = gateOf(r);
  const g0 = node('gate', [gate[0], gate[1] - 26], true);
  if (r.S >= 1) {
    const market = node('market', [C[0], (y1 + gate[1]) / 2 + 10], true);
    edge(at.get('door')!, market);
    edge(market, g0);
    for (const s of ['SE', 'SW'] as const) if (k.plots[innerOf(s)]) edge(market, node(`d-${innerOf(s)}`, doorOf(innerOf(s)), true));
  } else edge(at.get('door')!, g0);
  // (each built side: a street from the keep's face to its inner building, a garden beside it, a lane round it to the outer building)
  for (const s of SIDES) {
    if (!k.plots[innerOf(s)]) continue;
    const din = node(`d-${innerOf(s)}`, doorOf(innerOf(s)), true);
    edge(at.get(`k-${s}`)!, din);
    const a = SIDE_ANGLE[s];
    for (const turn of [-24, 24]) {
      const rr = (RINGS[0][0] + RINGS[1][0]) * 0.36;
      const ry = (RINGS[0][1] + RINGS[1][1]) * 0.36;
      const p: Pt = [C[0] + rr * Math.cos(rad(a + turn)), C[1] - ry * Math.sin(rad(a + turn))];
      edge(din, node(`garden-${s}${turn > 0 ? '+' : '-'}`, p, true));
    }
    if (!k.plots[outerOf(s)]) continue;
    const [cx, cy] = plotCentre(innerOf(s));
    const [ux, uy] = outward(innerOf(s));
    const [vx, vy] = [-uy, ux];
    const side = (PLOT_IN[0] / 2 + 30) * (s === 'NE' || s === 'SE' ? -1 : 1);
    const [dx, dy] = g.pts[din];
    const la = node(`lane-${s}-a`, [dx + vx * side, dy + vy * side]);
    const lb = node(`lane-${s}-b`, [cx + ux * 70 + vx * side, cy + uy * 70 + vy * side]);
    const dout = node(`d-${outerOf(s)}`, doorOf(outerOf(s)), true);
    edge(din, la);
    edge(la, lb);
    edge(lb, dout);
  }
  // (the ring roads: between neighbouring inner buildings, and neighbouring outer ones)
  for (let i = 0; i < SIDES.length - 1; i++) {
    const [s, t] = [SIDES[i], SIDES[i + 1]];
    if (s === 'SE' && t === 'SW') continue; // (they meet through the market, not across the gate's road)
    for (const ring of [innerOf, outerOf]) if (k.plots[ring(s)] && k.plots[ring(t)]) edge(at.get(`d-${ring(s)}`)!, at.get(`d-${ring(t)}`)!);
  }
  if (k.plots.N1 && k.plots.NW1) edge(at.get('d-N1')!, at.get('d-NW1')!);
  return g;
}

/** The shortest walk between two points of the streets (their indices, both ends included); empty when there is none. */
export function route(g: Paths, from: number, to: number): number[] {
  const n = g.pts.length;
  const dist = new Array<number>(n).fill(Infinity);
  const prev = new Array<number>(n).fill(-1);
  const done = new Array<boolean>(n).fill(false);
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of g.edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  dist[from] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0) break;
    done[u] = true;
    if (u === to) break;
    for (const v of adj[u]) {
      const d = dist[u] + Math.hypot(g.pts[u][0] - g.pts[v][0], g.pts[u][1] - g.pts[v][1]);
      if (d < dist[v]) {
        dist[v] = d;
        prev[v] = u;
      }
    }
  }
  if (dist[to] === Infinity) return [];
  const out: number[] = [];
  for (let v = to; v >= 0; v = prev[v]) out.unshift(v);
  return out;
}

/* -------------------------------------------------------------- taps */

export type MapHit = { kind: 'plot'; plot: PlotId } | { kind: 'keep' } | { kind: 'hall' } | { kind: 'sanctum' } | null;
/** What a tap at a world point lands on: a plot (built or not; a little slack round it), the keep or the Hall of Heroes. */
export function hitAt(p: Pt, pad = 8): MapHit {
  if (inBox(p, { ...KEEP_BOX, y: KEEP_BOX.y - 40, h: KEEP_BOX.h + 40 }, pad)) return { kind: 'keep' };
  // (the Hall before the plots: their slack reaches a little into its ground, never the other way)
  if (inBox(p, HALL_BOX, pad / 2)) return { kind: 'hall' };
  if (inBox(p, SANCTUM_BOX, pad / 2)) return { kind: 'sanctum' };
  // (a building stands up off its plot, so the plot's box reaches up a little)
  for (const plot of PLOT_IDS) {
    const b = plotBox(plot);
    if (inBox(p, { ...b, y: b.y - 26, h: b.h + 26 }, pad)) return { kind: 'plot', plot };
  }
  return null;
}

/** LOOSE-ENDS: what a tap on the map opens, when a strolling hero and a map piece are both under the finger. A standing building, the
 *  Hall and the keep win (a hero walking past its door must not take the tap meant for it); a hero wins over an open or empty plot.
 *  CASTLE-TAP 2 (docs/notes/castle-tap-2.md): a tap ON the hero's figure (`onBody`, `onHeroBody`) is the hero's, whatever stands behind
 *  it. A hero walking in front of the keep or a building could not be tapped at all before: the keep's card opened instead. */
export function tapWinner(hit: MapHit, built: boolean, hero: boolean, onBody = false): 'piece' | 'hero' | null {
  if (hero && onBody) return 'hero';
  if (hit && (hit.kind !== 'plot' || built)) return 'piece';
  if (hero) return 'hero';
  return hit ? 'piece' : null;
}

/** CASTLE-TAP 2: the half-width and half-height of a hero's figure on the map, about its body's middle (world px: a walker is 40 tall), and
 *  the least they are on the screen, so a finger can still land on a hero zoomed out. */
export const HERO_BODY = { w: 10, h: 18, minW: 10, minH: 14 } as const;

/** Whether a tap `dx`, `dy` screen px from a hero's body's middle, at zoom `s`, lands on the figure itself (not merely near it). */
export const onHeroBody = (dx: number, dy: number, s: number): boolean =>
  Math.abs(dx) <= Math.max(HERO_BODY.minW, HERO_BODY.w * s) && Math.abs(dy) <= Math.max(HERO_BODY.minH, HERO_BODY.h * s);

/* -------------------------------------------------------------- the camera */

/** The camera: the world point at the middle of the view, and how many CSS px a world px is. */
export interface Cam { x: number; y: number; s: number }
/** The zoom's limits for a view: zoomed out the world's width (or its height) fills the view; zoomed in a world px is 1.1 CSS px. */
export function zoomLimits(vw: number, vh: number): { min: number; max: number } {
  const min = Math.max(vw / WORLD.w, vh / WORLD.h);
  return { min, max: Math.max(min, 1.1) };
}
/** The camera kept inside its limits: the zoom between them, and no edge of the world pulled inside the view. */
export function clampCam(c: Cam, vw: number, vh: number): Cam {
  const { min, max } = zoomLimits(vw, vh);
  const s = Math.max(min, Math.min(max, c.s));
  const hw = vw / 2 / s;
  const hh = vh / 2 / s;
  const fit = (v: number, half: number, size: number) => (half * 2 >= size ? size / 2 : Math.max(half, Math.min(size - half, v)));
  return { x: fit(c.x, hw, WORLD.w), y: fit(c.y, hh, WORLD.h), s };
}
/** Where the map opens: zoomed out, the keep a little below the middle so the north plots show. */
export const homeCam = (vw: number, vh: number): Cam => clampCam({ x: C[0], y: C[1] - 40, s: zoomLimits(vw, vh).min }, vw, vh);

/** CASTLE-DETAIL 2: the ground's picture (the countryside and the town, put together once) cut into tiles of `size` px, each reaching `pad`
 *  px into its neighbours so no seam shows where they meet: [x, y, w, h] in the picture's px. One canvas the size of the world at 2.25 px a
 *  world px is too big for the browser to keep on the graphics card, and was sent to it again every frame; tiles are kept there, and only
 *  those on the screen are drawn, so close in a frame uses little more of the ground than it shows. */
export const GROUND_TILE = 512;
/** ...and a piece's (`cutTiles` in the view), smaller, so less of a long wall off the screen is drawn. */
export const PIECE_TILE = 256;
export function groundTiles(w: number, h: number, size = GROUND_TILE, pad = 2): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (let y = 0; y < h; y += size)
    for (let x = 0; x < w; x += size) {
      const x0 = Math.max(0, x - pad);
      const y0 = Math.max(0, y - pad);
      out.push([x0, y0, Math.min(w, x + size + pad) - x0, Math.min(h, y + size + pad) - y0]);
    }
  return out;
}

/** CASTLE-DETAIL 2: the sizes the map holds each picture at, as shares of its rendered size (the full, and two thirds: 1.5 px a world px,
 *  as the first pass rendered them). */
export const ART_LEVELS = [1, 2 / 3] as const;
/** From how many device px a world px the map draws the full size (below it, two thirds). */
export const FULL_FROM = 1.9;
/** Which of them a frame draws from (an index into `ART_LEVELS`): the full size from `FULL_FROM` device px a world px (zoom 0.95 or closer
 *  on a phone of two device px a CSS px, so the closest zoom, 2.2, is never drawn larger than rendered), two thirds below it (1.5 px a
 *  world px: the home zoom's 0.8 px with room to spare; between 1.5 and 1.9, a little larger than rendered). Zoomed out every piece is on
 *  the screen at once, and the full set (about 70 MB with the ground) is more than the browser keeps on the graphics card, so it was sent
 *  there again every frame; with the tiles on the screen alone, what a frame draws from stays at about 30 MB at any zoom, as the first
 *  pass's did. */
export function artLevel(devicePx: number, res: number): number {
  return devicePx >= FULL_FROM || res * ART_LEVELS[1] < devicePx / 1.3 ? 0 : 1;
}

/** The map's frames a second (COOL-RUN): 30 while the heroes stroll, 60 while a finger pans or pinches (30 on the saver). */
export const mapFps = (gesture: boolean, saver: boolean): number => (gesture && !saver ? 60 : 30);
/** The map's canvas resolution: two device pixels a CSS pixel at most, 1.5 on the saver. */
export const mapRes = (dpr: number, saver: boolean): number => Math.max(1, Math.min(Number.isFinite(dpr) && dpr > 0 ? dpr : 1, saver ? 1.5 : 2));
/** How many heroes walk the streets at once. */
export const walkersFor = (saver: boolean): number => (saver ? 8 : 16);

/** RAVENS 4: the Rookery's ravens circling over its tower (the map's life, `ravens` in `KEEP_FX`): `RAVEN_FLOCK` birds on a wide, flat
 *  loop round the point, each at its own place and height on it, wings beating. Where each is at a time (ms), and how far its wings are
 *  raised (−1 down to 1 up); with motion reduced they hold still where they are at time 0. */
export const RAVEN_FLOCK = 4;
export function ravenFlock(t: number, u: number, v: number, reduced = false): { x: number; y: number; flap: number; dir: number }[] {
  const at = reduced ? 0 : t;
  const out: { x: number; y: number; flap: number; dir: number }[] = [];
  for (let k = 0; k < RAVEN_FLOCK; k++) {
    const a = at / (5200 + k * 700) + (k * Math.PI * 2) / RAVEN_FLOCK;
    const r = 16 + (k % 2) * 7;
    out.push({ x: u + Math.cos(a) * r, y: v + Math.sin(a) * r * 0.38 - (k % 3) * 4, flap: Math.sin(at / (150 + k * 20) + k), dir: -Math.sin(a) >= 0 ? 1 : -1 });
  }
  return out;
}

/** FILM-WIRE-2 (KEEP-GROWS-FILMS): where the keep's films end: the map's camera on the keep, 30 world px above its foot (`C`), 360 world px
 *  across the screen, so the map takes up where the film's last frame leaves it (the screen's height shows a little more above and below). */
export const filmEndCam = (vw: number): Cam => ({ x: C[0], y: C[1] - 30, s: vw / 360 });
