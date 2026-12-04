// HERO-FIELD (docs/notes/hero-field.md): the Heroes tab as a spirit plain about two screens wide, every hero in the game standing on
// it in rows (the owned ones idling, the rest dark silhouettes), panned with a finger and pinched to zoom. These are its rules, pure for
// the tests (no DOM, no clock): the field's size, where each hero stands, the camera's limits, what a tap finds, which heroes are on the
// screen, and the frame rate.

import { mapFps, mapRes } from './keepMapRules';
export { mapFps as fieldFps, mapRes as fieldRes };

/** How many screens wide the field is (the owner's "2 screens wide"). */
export const FIELD_SCREENS = 2;
/** The zoom's limits: 1 is the field's whole height on the screen (and so no edge ever shows); in to a little over twice that. */
export const ZOOM_MIN = 1;
export const ZOOM_MAX = 2.4;
/** The share of the field's height the sky and the far plain take over the back row. */
export const SKY_SHARE = 0.2;
/** How far a tap may be from a hero's figure and still find it (px on the screen): a finger's size at any zoom. */
export const TAP_MIN_PX = 22;
/** The room a row keeps under its heroes' feet for their plates (world px at zoom 1). */
export const PLATE_ROOM = 20;
/** The back row stands this much smaller than the front (the plain falling away). */
export const BACK_SCALE = 0.82;

/** The field, in world px (a world px is a CSS px at zoom 1): two screens wide and one tall. */
export function fieldSize(vw: number, vh: number): { w: number; h: number } {
  return { w: Math.round(vw * FIELD_SCREENS), h: Math.round(vh) };
}

/** A hero's place on the field: its feet (world px), the height its figure is drawn at (world px), its row (0 the back) and how wide
 *  its slot is. */
export interface Spot {
  x: number;
  y: number;
  fig: number;
  row: number;
  slot: number;
}

/** Where `n` heroes stand on a field `w` x `h`, with `top` px of sky over the back row and `foot` px kept clear under the front row
 *  (the page's buttons). The rows wrap so every hero fits within the field's width: the row count is the one that lets the figures stand
 *  tallest. Each other row is set half a slot over, so no hero stands right behind another. Spot `i` is the `i`-th hero in the order
 *  given: the first stand in the front row's middle and the rest fill outwards, then row by row towards the back. */
export function layField(n: number, w: number, h: number, top: number, foot: number): Spot[] {
  if (n <= 0) return [];
  const room = Math.max(40, h - top - foot);
  let best = { rows: 1, cols: n, fig: 0 };
  for (let rows = 1; rows <= n; rows++) {
    const cols = Math.ceil(n / rows);
    // (a staggered row needs half a slot more)
    const slot = w / (cols + (rows > 1 ? 0.5 : 0));
    const rowH = room / rows;
    // (a figure about as tall as its slot is wide, and short enough to leave its row's plate and the row behind it in sight)
    const fig = Math.min(slot * 1.05, rowH * 0.8, rowH - PLATE_ROOM);
    if (fig > best.fig) best = { rows, cols, fig };
  }
  const { rows, cols, fig } = best;
  const slot = w / (cols + (rows > 1 ? 0.5 : 0));
  const rowH = room / rows;
  // (the slots, front row first, each row's from the field's middle outwards)
  const out: Spot[] = [];
  let left = n;
  for (let row = rows - 1; row >= 0 && left > 0; row--) {
    const count = Math.min(cols, left);
    left -= count;
    const depth = rows > 1 ? row / (rows - 1) : 1;
    const scale = BACK_SCALE + (1 - BACK_SCALE) * depth;
    const shift = rows > 1 && row % 2 === (rows - 1) % 2 ? 0 : slot / 2;
    const y = top + (row + 1) * rowH - rowH * 0.16;
    // (a short row is centred in the field)
    const x0 = (w - (count - 1) * slot - (rows > 1 ? slot / 2 : 0)) / 2 + shift;
    const xs = Array.from({ length: count }, (_, c) => x0 + c * slot).sort((a, b) => Math.abs(a - w / 2) - Math.abs(b - w / 2) || a - b);
    for (const x of xs) out.push({ x: Math.round(x), y: Math.round(y), fig: Math.round(fig * scale), row, slot: Math.round(slot) });
  }
  return out;
}

/** The camera: the world point at the middle of the view and the zoom (screen px a world px). */
export interface Cam {
  x: number;
  y: number;
  s: number;
}

/** The camera kept inside its limits: the zoom between them, and the view never past the field's edge. */
export function clampCam(c: Cam, vw: number, vh: number, w: number, h: number): Cam {
  const s = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Number.isFinite(c.s) ? c.s : ZOOM_MIN));
  const fit = (v: number, half: number, size: number) => (half * 2 >= size ? size / 2 : Math.max(half, Math.min(size - half, Number.isFinite(v) ? v : size / 2)));
  return { x: fit(c.x, vw / 2 / s, w), y: fit(c.y, vh / 2 / s, h), s };
}

/** Where the page opens: the field's middle, at its widest. */
export const homeCam = (vw: number, vh: number, w: number, h: number): Cam => clampCam({ x: w / 2, y: h / 2, s: ZOOM_MIN }, vw, vh, w, h);

/** A hero's box on the field (world px): its figure from its feet up, as wide as about two thirds of its height. */
export function figureBox(sp: Spot): { x0: number; y0: number; x1: number; y1: number } {
  const half = Math.max(sp.fig * 0.36, sp.slot * 0.4);
  return { x0: sp.x - half, y0: sp.y - sp.fig, x1: sp.x + half, y1: sp.y + sp.fig * 0.12 };
}

/** The hero a tap at a world point finds: the one whose box holds it, or is nearest to it within a finger's size, at the zoom `s`. A
 *  hero in front (a lower row) wins over one behind. -1 for none. */
export function tapHero(p: readonly [number, number], s: number, spots: readonly Spot[]): number {
  const reach = TAP_MIN_PX / s;
  let best = -1;
  let bk: [number, number, number] = [Infinity, 0, 0];
  spots.forEach((sp, i) => {
    const b = figureBox(sp);
    const dx = Math.max(b.x0 - p[0], 0, p[0] - b.x1);
    const dy = Math.max(b.y0 - p[1], 0, p[1] - b.y1);
    const d = Math.hypot(dx, dy);
    if (d > reach) return;
    // (the nearest box; inside two at once, the hero in front (the higher row), then the one whose middle is nearer)
    const k: [number, number, number] = [d, -sp.row, Math.hypot(p[0] - sp.x, p[1] - (sp.y - sp.fig / 2))];
    if (k[0] < bk[0] || (k[0] === bk[0] && (k[1] < bk[1] || (k[1] === bk[1] && k[2] < bk[2])))) [best, bk] = [i, k];
  });
  return best;
}

/** The upgrade chevron over an owned hero with a step ready: where it floats (world px), and the reach of a tap on it. */
export const chevronAt = (sp: Spot): [number, number] => [sp.x + sp.fig * 0.4, sp.y - sp.fig * 0.78];
export function tapChevron(p: readonly [number, number], s: number, sp: Spot): boolean {
  const [x, y] = chevronAt(sp);
  return Math.hypot(p[0] - x, p[1] - y) <= Math.max(sp.fig * 0.16, TAP_MIN_PX / s);
}

/** Whether a hero is on the screen (or within `margin` px of it): only those animate and are drawn. */
export function onScreen(sp: Spot, cam: Cam, vw: number, vh: number, margin = 24): boolean {
  const b = figureBox(sp);
  const sx0 = (b.x0 - cam.x) * cam.s + vw / 2;
  const sx1 = (b.x1 - cam.x) * cam.s + vw / 2;
  const sy0 = (b.y0 - cam.y) * cam.s + vh / 2;
  const sy1 = (b.y1 - cam.y) * cam.s + vh / 2 + 20;
  return sx1 > -margin && sx0 < vw + margin && sy1 > -margin && sy0 < vh + margin;
}

/** The order heroes stand in: the owned first, strongest first (so the strongest stand in the front row's middle, in the opening
 *  view), then the rest in the game's own order. */
export function fieldOrder(all: readonly string[], owned: ReadonlySet<string>, power: (kind: string) => number): string[] {
  const mine = all.filter((k) => owned.has(k)).sort((a, b) => power(b) - power(a) || all.indexOf(a) - all.indexOf(b));
  return [...mine, ...all.filter((k) => !owned.has(k))];
}

/** A hero's idle frame at a time (ms), each hero a little out of step with the others; frame 0 with motion reduced. */
export function idleFrame(ms: number, count: number, i: number, reduced: boolean, msPerFrame = 140): number {
  if (reduced || count <= 1) return 0;
  return Math.floor(ms / msPerFrame + i * 2.7) % count;
}

/** An owned hero's plate's width on the screen (px) at the zoom `s`: its slot less a small gap, so plates never touch, in steps of 4 px
 *  (each width is a picture made once). */
export function plateWidth(slot: number, s: number): number {
  return Math.max(44, Math.min(84, Math.floor((slot * s - 4) / 4) * 4));
}

/** Where the painted plain lies on the field (world px): as wide as the field, as tall as its shape asks (it is taller than the field),
 *  and lifted so its horizon (`horizon`, a share of its height) sits at the field's (`SKY_SHARE`), but never so far that its top or foot
 *  leaves the field uncovered. */
export function paintingFit(w: number, h: number, pw: number, ph: number, horizon: number): { x: number; y: number; w: number; h: number } {
  const k = Math.max(w / pw, h / ph);
  const dw = pw * k;
  const dh = ph * k;
  const y = Math.max(h - dh, Math.min(0, h * SKY_SHARE - horizon * dh));
  return { x: (w - dw) / 2, y, w: dw, h: dh };
}
