// HERO-FIELD (docs/notes/hero-field.md, hero-field-2.md): the Heroes tab as a spirit plain, every hero in the game on it (the owned
// idling in two or three rows along its front, the rest stone statues in a distant crowd behind them: HERO-ROW, docs/notes/hero-row.md),
// panned with a finger and pinched to zoom. These are its rules, pure
// for the tests (no DOM, no clock): where each hero stands and how wide the field is, the camera's limits, what a tap finds, which heroes
// are on the screen, and the frame rate.

import { mapFps, mapRes } from './keepMapRules';
export { mapFps as fieldFps, mapRes as fieldRes };

/** HERO-FIELD 2, the owner's "the screen is meant to span, so keep it to 2 or 3 rows only": the owned stand in this many rows, three where
 *  they fit the height with a figure at most `ROWS3_SHRINK` smaller than the largest, else two; the field grows as wide as the rows need. */
export const ROWS_MIN = 2;
export const ROWS_MAX = 3;
export const ROWS3_SHRINK = 6;
/** The zoom's limits: 1 is the field's whole height on the screen (and so no edge ever shows); in to a little over twice that. */
export const ZOOM_MIN = 1;
export const ZOOM_MAX = 2.4;
/** The share of the field's height the sky and the far plain take over the heroes. */
export const SKY_SHARE = 0.2;
/** How far a tap may be from a hero's figure and still find it (px on the screen): a finger's size at any zoom. */
export const TAP_MIN_PX = 22;
/** The room a hero keeps under its feet for its name and level (px at zoom 1): the row in front stands below it, so no plate ever lies
 *  over a hero. */
export const PLATE_ROOM = 22;
/** An owned hero's figure, as tall as the room allows up to this (world px), and never under `FIG_MIN`. */
export const FIG_MAX = 62;
export const FIG_MIN = 40;
/** The room a row keeps over the row in front's names for its nudge up or down (world px). */
export const ROW_SLACK = 5;
/** The least a hero's slot may be across (world px): its name's width. */
export const SLOT_MIN = 58;
/** The back row of the owned stands this much smaller than the front (the plain falling away). */
export const BACK_SCALE = 0.9;
/** The room kept clear under the front row (world px) and round the clump at each side (a share of a screen). */
export const FOOT = 22;
export const SIDE_PAD = 0.1;
/** HERO-FIELD 2, the owner's "the shadows need to always be behind them, like in the background" (HERO-ROW: the crowd is now of stone
 *  statues): the room kept over the back row for the distant crowd (a share of a figure), the gap between the crowd's feet and the back
 *  row's heads (world px), and the crowd's sizes (a share of a figure, a statue on its plinth: the nearest `CROWD_NEAR`, the farthest
 *  `CROWD_FAR` of that). */
export const CROWD_ROOM = 0.9;
export const CROWD_GAP = 4;
export const CROWD_NEAR = 0.72;
export const CROWD_FAR = 0.6;
/** How far up the plain the crowd's farthest row stands behind its nearest (a share of a figure). */
export const CROWD_DEPTH = 3.2;
/** HERO-ROW: a locked hero's statue stands on a plinth this tall (a share of the statue) and this wide; statues a row stand this far
 *  apart (a share of a near statue's plinth), so none hides another of its row. */
export const PLINTH_H = 0.27;
export const PLINTH_W = 0.92;
export const STATUE_GAP = 1.12;

/** A hero's place on the field: its feet (world px), the height its figure is drawn at (world px), its row (0 the front) and how wide
 *  its slot is. */
export interface Spot {
  x: number;
  y: number;
  fig: number;
  row: number;
  slot: number;
}

/** HERO-ROW: a locked hero's statue in the crowd: its plinth's foot (world px), the statue's height without its plinth (`fig`), how far
 *  apart its row stands (`slot`), its crowd row (`row`, 0 the nearest) and how far back that is (`far`, 0 the nearest row, 1 the
 *  farthest: smaller and hazier). */
export interface StatueSpot extends Spot {
  far: number;
}

/** A small seeded random (mulberry32): the clump's looseness, the same every visit for a save. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The field laid out (HERO-FIELD 2): its size, and where every hero stands. */
export interface FieldLayout {
  w: number;
  h: number;
  /** The owned heroes' places, the `i`-th for the `i`-th owned hero in the order given: the first in the front row's middle. */
  owned: Spot[];
  /** HERO-ROW: one statue for each locked hero, the `i`-th for the `i`-th in the order given (`statueOrder`, nearest to joining first),
   *  in the distant crowd behind the owned: the first in the nearest row's middle. */
  statues: StatueSpot[];
}

/**
 * HERO-FIELD 2: the owned heroes in two or three rows along the front of the plain (`ROWS_MIN` to `ROWS_MAX`, by how many fit the height),
 * the field as wide as those rows need (a screen at least, no most: 70 owned take several screens, panned sideways), and one stone statue
 * for each hero still locked in a distant crowd behind them all, across the field's whole width. `vw` x `vh` is the screen (world px at
 * zoom 1), `top` the room over the heroes (the sky and the page's title), `seed` the save's own.
 *
 * The owned fill the rows front first, as evenly as they go, each row from its middle outwards (the strongest in the front row's middle),
 * every other row half a slot over, a little out of line (a seeded nudge). A row stands a figure and a name's height behind the one in
 * front, so no name lies over a hero, and a slot is never narrower than a name.
 *
 * The crowd stands wholly behind the back row: every statue's plinth (and its box) above the back row's heads, its nearest row the largest
 * (smaller than a hero) and each row behind higher up the plain, smaller and hazier (`StatueSpot.far`), so no statue ever overlaps or
 * stands in front of a hero. HERO-ROW: the crowd is of stone statues (it was shaded blobs), as many to a row as stand shoulder to shoulder,
 * spread across the width, the next row a little over so each peeks between the two in front; they fill the nearest row first, each row
 * from its middle outwards (the middle being where the strongest owned stand), so the heroes nearest to joining stand nearest, in the middle.
 */
export function clumpField(nOwned: number, nLocked: number, vw: number, vh: number, top: number, seed: number): FieldLayout {
  const h = Math.round(vh);
  const rnd = seeded(seed ^ 0x5eed);
  const span = h - FOOT - top;
  const gapOf = (fig: number) => fig + PLATE_ROOM + ROW_SLACK;
  // (the height the rows and the crowd's room over them take)
  const need = (rows: number, fig: number) => PLATE_ROOM + fig + (rows - 1) * gapOf(fig) + (nLocked ? fig * CROWD_ROOM + CROWD_GAP : 0);
  let rows = ROWS_MAX;
  let fig = FIG_MAX;
  while (fig > FIG_MAX - ROWS3_SHRINK && need(ROWS_MAX, fig) > span) fig -= 2;
  if (need(ROWS_MAX, fig) > span) {
    rows = ROWS_MIN;
    fig = FIG_MAX;
    while (fig > FIG_MIN && need(ROWS_MIN, fig) > span) fig -= 2;
  }
  rows = Math.max(1, Math.min(rows, nOwned));
  const gap = gapOf(fig);
  const slot = Math.max(SLOT_MIN, fig * 0.95);
  const cols = Math.max(1, Math.ceil(nOwned / rows));
  const pad = SIDE_PAD * vw;
  const clumpW = nOwned ? (cols + (rows > 1 ? 0.5 : 0)) * slot : 0;
  const w = Math.round(Math.max(vw, clumpW + 2 * pad));
  // (the owned, the front row first, the rows as even as they go)
  const owned: Spot[] = [];
  let left = nOwned;
  for (let r = 0; r < rows && left > 0; r++) {
    const count = Math.ceil(left / (rows - r));
    left -= count;
    const scale = rows > 1 ? 1 - (1 - BACK_SCALE) * (r / (rows - 1)) : 1;
    const f = Math.round(fig * scale);
    const y = h - FOOT - PLATE_ROOM - r * gap;
    const shift = r % 2 ? slot / 2 : 0;
    const x0 = w / 2 - ((count - 1) * slot) / 2 + shift - (rows > 1 ? slot / 4 : 0);
    const xs = Array.from({ length: count }, (_, c) => x0 + c * slot).sort((a, b) => Math.abs(a - w / 2) - Math.abs(b - w / 2) || a - b);
    for (const x of xs) {
      // (a little out of line: a nudge across of up to a twentieth of a slot, and up or down by two px; the names keep clear of each
      //  other, `plateWidth` taking a tenth of the slot off)
      const jx = (rnd() - 0.5) * slot * 0.1;
      const jy = (rnd() - 0.5) * 4;
      owned.push({ x: Math.round(x + jx), y: Math.round(y + jy), fig: f, row: r, slot: Math.round(slot) });
    }
  }
  // (the crowd: behind the back row's heads, across the whole width, its rows climbing the plain, smaller and hazier as they go)
  const backTop = owned.length ? Math.min(...owned.map((o) => o.y - o.fig)) : h - FOOT - PLATE_ROOM;
  const near = backTop - CROWD_GAP;
  // (a near statue, plinth and all, `CROWD_NEAR` of a hero; a row's statues shoulder to shoulder)
  const sfig = (fig * CROWD_NEAR) / (1 + PLINTH_H);
  const step = sfig * PLINTH_W * STATUE_GAP;
  const perRow = Math.max(1, Math.floor((w - pad) / step));
  const crowdRows = nLocked ? Math.ceil(nLocked / perRow) : 0;
  // (the crowd's rows climb up to three figures back, but never into the sky; a crowd of one row stands at the near line)
  const farFoot = Math.min(near, Math.max(top + fig * 0.5, near - fig * CROWD_DEPTH));
  const rowGap = crowdRows > 1 ? (near - farFoot) / (crowdRows - 1) : 0;
  const slots: StatueSpot[] = [];
  for (let k = 0; k < crowdRows; k++) {
    const far = crowdRows > 1 ? k / (crowdRows - 1) : 0;
    const inRow = Math.min(perRow, nLocked - k * perRow);
    const f = sfig * (1 - (1 - CROWD_FAR) * far);
    // (its plinth's foot: never so low that the statue reaches the back row's heads, and its head on the field)
    const y = Math.max(top + f * (1 + PLINTH_H), Math.min(near - rowGap * k, near));
    // (across the whole width, as the crowd was: a row's statues spread evenly, every other row a quarter over each way)
    const room = (w - pad) / inRow;
    const xs = Array.from({ length: inRow }, (_, c) => pad / 2 + (c + 0.5 + (k % 2 ? 0.25 : -0.25)) * room)
      .map((x) => Math.min(w - pad / 2, Math.max(pad / 2, x)))
      .sort((a, b) => Math.abs(a - w / 2) - Math.abs(b - w / 2) || a - b);
    for (const x of xs) slots.push({ x: Math.round(x), y: Math.floor(y), fig: Math.max(6, Math.round(f)), row: k, slot: Math.round(step), far: Math.round(far * 100) / 100 });
  }
  return { w, h, owned, statues: slots };
}

/** HERO-ROW: a statue's plinth (world px), from its foot up. */
export function plinthBox(sp: Spot): { x0: number; y0: number; x1: number; y1: number } {
  const pw = sp.fig * PLINTH_W;
  return { x0: sp.x - pw / 2, y0: sp.y - sp.fig * PLINTH_H, x1: sp.x + pw / 2, y1: sp.y };
}
/** A statue's whole box (world px): its figure on its plinth. */
export function statueBox(sp: Spot): { x0: number; y0: number; x1: number; y1: number } {
  const p = plinthBox(sp);
  return { x0: Math.min(p.x0, sp.x - sp.fig * 0.36), y0: p.y0 - sp.fig, x1: Math.max(p.x1, sp.x + sp.fig * 0.36), y1: p.y1 };
}
/** The statue a tap at a world point finds (within a finger's size at the zoom `s`): the nearest, and of two it is in, the one in front
 *  (standing lower on the plain); -1 for none. */
export function tapStatue(p: readonly [number, number], s: number, statues: readonly Spot[]): number {
  const reach = TAP_MIN_PX / s;
  let best = -1;
  let bk: [number, number] = [Infinity, 0];
  statues.forEach((sp, i) => {
    const x = statueBox(sp);
    const d = Math.hypot(Math.max(x.x0 - p[0], 0, p[0] - x.x1), Math.max(x.y0 - p[1], 0, p[1] - x.y1));
    if (d > reach) return;
    const k: [number, number] = [d, -sp.y];
    if (k[0] < bk[0] || (k[0] === bk[0] && k[1] < bk[1])) [best, bk] = [i, k];
  });
  return best;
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

/** Where the page opens: on the strongest heroes (`x`, the front row's middle; the field's middle if not given), at its widest. */
export const homeCam = (vw: number, vh: number, w: number, h: number, x = w / 2): Cam => clampCam({ x, y: h / 2, s: ZOOM_MIN }, vw, vh, w, h);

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

// (a hero's idle frame and its breath: CALM-IDLES' `render/calmIdleRules.ts`, one tempo for the cast wherever the idle plays)

/** An owned hero's plate's width on the screen (px) at the zoom `s`: its slot less a small gap, so plates never touch, in steps of 4 px
 *  (each width is a picture made once). */
export function plateWidth(slot: number, s: number): number {
  return Math.max(44, Math.min(84, Math.floor((slot * 0.9 * s - 4) / 4) * 4));
}

/** Whether a box (world px) is on the screen (or within `margin` px of it). */
export function boxOnScreen(b: { x0: number; y0: number; x1: number; y1: number }, cam: Cam, vw: number, vh: number, margin = 24): boolean {
  const sx0 = (b.x0 - cam.x) * cam.s + vw / 2;
  const sx1 = (b.x1 - cam.x) * cam.s + vw / 2;
  const sy0 = (b.y0 - cam.y) * cam.s + vh / 2;
  const sy1 = (b.y1 - cam.y) * cam.s + vh / 2 + 20;
  return sx1 > -margin && sx0 < vw + margin && sy1 > -margin && sy0 < vh + margin;
}

/** Where the painted plain lies on the field (world px): as wide as the field, as tall as its shape asks (it is taller than the field),
 *  and lifted so its horizon (`horizon`, a share of its height) sits at the field's (`SKY_SHARE`), but never so far that its top or foot
 *  leaves the field uncovered. */
export function paintingFit(w: number, h: number, pw: number, ph: number, horizon: number): { x: number; y: number; w: number; h: number } {
  // (big enough to cover the field, and to be lifted till its horizon is the field's with its foot still below the field's: on a narrow
  //  field the painting is cut at its sides)
  const k = Math.max(w / pw, h / ph, (h * (1 - SKY_SHARE)) / ((1 - horizon) * ph));
  const dw = pw * k;
  const dh = ph * k;
  const y = Math.max(h - dh, Math.min(0, h * SKY_SHARE - horizon * dh));
  return { x: (w - dw) / 2, y, w: dw, h: dh };
}

/** HERO-FIELD 2: the painting laid along a field wider than it is (the rows span sideways): fitted as for a field `most` wide (two screens),
 *  then repeated from the middle outwards, every other copy mirrored so the copies meet without a seam. Each copy's place (world px). */
export function paintingTiles(w: number, h: number, pw: number, ph: number, horizon: number, most: number): { x: number; y: number; w: number; h: number; flip: boolean }[] {
  const f = paintingFit(Math.min(w, most), h, pw, ph, horizon);
  const x0 = w / 2 - f.w / 2;
  const n = Math.max(0, Math.ceil((x0 + 0.5) / f.w));
  const out: { x: number; y: number; w: number; h: number; flip: boolean }[] = [];
  for (let i = -n; i <= n; i++) out.push({ x: x0 + i * f.w, y: f.y, w: f.w, h: f.h, flip: i % 2 !== 0 });
  return out;
}
/** RAVENS: where the painted hills lie along the field's far edge (world px): their skyline (a share of their height) on the field's
 *  (`SKY_SHARE`), a copy as wide as the field is tall, laid from the field's middle outwards, every other one mirrored. */
export const HILLS_SKYLINE = 0.33;
export function hillTiles(w: number, h: number, pw: number, ph: number): { x: number; y: number; w: number; h: number; flip: boolean }[] {
  const tw = h * 1.05;
  const th = (tw * ph) / pw;
  const n = Math.max(0, Math.ceil((w / 2 - tw / 2) / tw));
  return Array.from({ length: 2 * n + 1 }, (_, i) => ({ x: w / 2 - tw / 2 + (i - n) * tw, y: h * SKY_SHARE - HILLS_SKYLINE * th, w: tw, h: th, flip: (i - n) % 2 !== 0 }));
}
/** How much of the hills shows down their height (share, alpha): the sky's top edge is painted thin; the near ground thins into the plain. */
export const HILLS_FADE: readonly (readonly [at: number, alpha: number])[] = [[0, 0], [0.18, 1], [0.6, 1], [0.92, 0], [1, 0]];
/** The most the plain's canvas may hold (px), so a field of many screens does not cost the phone more memory than two did. */
export const PLAIN_PX = 2.6e6;
