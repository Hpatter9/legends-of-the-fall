// HERO-FIELD (docs/notes/hero-field.md, hero-field-2.md, hero-row.md): the Heroes tab as a spirit plain, every hero in the game on it (the
// owned idling in one row along its front, the rest stone statues on plinths standing on past its end), panned with a finger and pinched
// to zoom. These are its rules, pure
// for the tests (no DOM, no clock): where each hero stands and how wide the field is, the camera's limits, what a tap finds, which heroes
// are on the screen, and the frame rate.

import { mapFps, mapRes } from './keepMapRules';
export { mapFps as fieldFps, mapRes as fieldRes };

/** The zoom's limits: 1 is the field's whole height on the screen (and so no edge ever shows); in to a little over twice that. */
export const ZOOM_MIN = 1;
export const ZOOM_MAX = 2;
/** The share of the field's height the sky and the far plain take over the heroes. */
export const SKY_SHARE = 0.2;
/** How far a tap may be from a hero's figure and still find it (px on the screen): a finger's size at any zoom. */
export const TAP_MIN_PX = 22;
/** The room a hero keeps under its feet for its name and level (px at zoom 1), so its plate is on the field. */
export const PLATE_ROOM = 28;
/** HERO-ROW, the owner's "the unlocked heroes in one row as long as possible": an owned hero's figure, as tall as the height the one row
 *  frees allows up to `FIG_MAX`, and never under `FIG_MIN`. Two or three rows drew them at 62 at most. */
export const FIG_MAX = 112;
export const FIG_MIN = 62;
/** A hero's slot across, a share of its figure (they stand shoulder to shoulder, a weapon may reach over), and never under `SLOT_MIN`: its
 *  name's width. */
export const SLOT_SHARE = 0.8;
export const SLOT_MIN = 76;
/** The room kept clear under the front row (world px) and round the clump at each side (a share of a screen). */
export const FOOT = 22;
export const SIDE_PAD = 0.1;
/** HERO-ROW part 2: a locked hero's statue stands on a plinth this tall (a share of a figure), the plinth this wide, and the statue a
 *  little smaller than a hero (the plinth lifting it to about a hero's height). */
export const PLINTH_H = 0.27;
export const PLINTH_W = 0.92;
export const STATUE_SCALE = 0.78;

/** A hero's place on the field: its feet (world px), the height its figure is drawn at (world px) and how wide its slot is. */
export interface Spot {
  x: number;
  y: number;
  fig: number;
  slot: number;
}

/** A small seeded random (mulberry32): the row's looseness, the same every visit for a save. */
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

/** The field laid out: its size, and where every hero stands. */
export interface FieldLayout {
  w: number;
  h: number;
  /** The owned heroes' places, the `i`-th for the `i`-th owned hero in the order given: the first at the row's left end. */
  owned: Spot[];
  /** HERO-ROW part 2: one statue for each locked hero, on past the row's end in the same line, the `i`-th for the `i`-th in the order given
   *  (`statueOrder`): its plinth's foot on the row's line, the figure (`fig`) standing on the plinth. */
  statues: Spot[];
}

/**
 * HERO-ROW: the owned heroes in one row along the front of the plain, the strongest at its left end and the rest in their order to the
 * right; HERO-ROW part 2: then one stone statue for each hero still locked, on past the row's end in the same line, a slot each. The field
 * is as long as the line needs (a screen at least, no most); a line shorter than the screen stands in its middle. The figures are as tall
 * as the height allows, `FIG_MIN` to `FIG_MAX`; a statue a little smaller (`STATUE_SCALE`), lifted on its plinth. Each hero is a little out
 * of line (a seeded nudge), never so far that its name meets another's; the statues stand square. `vw` x `vh` is the screen (world px at
 * zoom 1), `top` the room over the heroes (the sky and the page's title), `seed` the save's own.
 */
export function clumpField(nOwned: number, nLocked: number, vw: number, vh: number, top: number, seed: number): FieldLayout {
  const h = Math.round(vh);
  const rnd = seeded(seed ^ 0x5eed);
  const span = h - FOOT - top;
  // (the tallest figure the height takes: a statue on its plinth stands about as tall as a hero)
  const fig = Math.round(Math.max(FIG_MIN, Math.min(FIG_MAX, span - PLATE_ROOM)));
  const slot = Math.round(Math.max(SLOT_MIN, fig * SLOT_SHARE));
  const pad = SIDE_PAD * vw;
  const n = nOwned + nLocked;
  const w = Math.round(Math.max(vw, n * slot + 2 * pad));
  const y = h - FOOT - PLATE_ROOM;
  const x0 = (w - n * slot) / 2 + slot / 2;
  const owned: Spot[] = [];
  for (let i = 0; i < nOwned; i++) {
    // (a little out of line: a nudge across of up to a twentieth of a slot, and up or down by two px; the names keep clear of each other,
    //  `plateWidth` taking a tenth of the slot off)
    const jx = (rnd() - 0.5) * slot * 0.1;
    const jy = (rnd() - 0.5) * 4;
    owned.push({ x: Math.round(x0 + i * slot + jx), y: Math.round(y + jy), fig, slot });
  }
  const sf = Math.round(fig * STATUE_SCALE);
  const statues: Spot[] = Array.from({ length: nLocked }, (_, i) => ({ x: Math.round(x0 + (nOwned + i) * slot), y, fig: sf, slot }));
  return { w, h, owned, statues };
}

/** HERO-ROW part 2: a statue's plinth (world px), from the row's line up. */
export function plinthBox(sp: Spot): { x0: number; y0: number; x1: number; y1: number } {
  const pw = sp.fig * PLINTH_W;
  return { x0: sp.x - pw / 2, y0: sp.y - sp.fig * PLINTH_H, x1: sp.x + pw / 2, y1: sp.y };
}
/** A statue's whole box (world px): its figure on its plinth. */
export function statueBox(sp: Spot): { x0: number; y0: number; x1: number; y1: number } {
  const p = plinthBox(sp);
  return { x0: Math.min(p.x0, sp.x - sp.fig * 0.36), y0: p.y0 - sp.fig, x1: Math.max(p.x1, sp.x + sp.fig * 0.36), y1: p.y1 };
}
/** The statue a tap at a world point finds (within a finger's size at the zoom `s`), the nearest; -1 for none. */
export function tapStatue(p: readonly [number, number], s: number, statues: readonly Spot[]): number {
  const reach = TAP_MIN_PX / s;
  let best = -1;
  let bd = Infinity;
  statues.forEach((sp, i) => {
    const x = statueBox(sp);
    const d = Math.hypot(Math.max(x.x0 - p[0], 0, p[0] - x.x1), Math.max(x.y0 - p[1], 0, p[1] - x.y1));
    if (d <= reach && (d < bd || (d === bd && Math.abs(p[0] - sp.x) < Math.abs(p[0] - statues[best].x)))) [best, bd] = [i, d];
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
    // (the nearest box; inside two at once, the hero standing lower (in front), then the one whose middle is nearer)
    const k: [number, number, number] = [d, -sp.y, Math.hypot(p[0] - sp.x, p[1] - (sp.y - sp.fig / 2))];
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

/** The order heroes stand in: the owned first, strongest first (HERO-ROW: the strongest at the row's left end, where the field opens),
 *  then the rest in the game's own order. */
export function fieldOrder(all: readonly string[], owned: ReadonlySet<string>, power: (kind: string) => number): string[] {
  const mine = all.filter((k) => owned.has(k)).sort((a, b) => power(b) - power(a) || all.indexOf(a) - all.indexOf(b));
  return [...mine, ...all.filter((k) => !owned.has(k))];
}

// (a hero's idle frame and its breath: CALM-IDLES' `render/calmIdleRules.ts`, one tempo for the cast wherever the idle plays)

/** An owned hero's plate's width on the screen (px) at the zoom `s`: its slot less a small gap, so plates never touch, in steps of 4 px
 *  (each width is a picture made once). */
export function plateWidth(slot: number, s: number): number {
  return Math.max(56, Math.min(96, Math.floor((slot * 0.9 * s - 4) / 4) * 4));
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
/** The most the plain's canvas may hold (px), so a field of many screens does not cost the phone more memory than two did. */
export const PLAIN_PX = 2.6e6;
