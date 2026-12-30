// HERO-WINDOWS (docs/notes/hero-windows.md): the Heroes tab as the keep's chapel, every hero a stained-glass window. These are its rules, pure for the
// tests (no DOM, no clock): which part of a painting a window shows, the panes round the hero, what a rank does to a window, how the
// windows are laid on their pages, and how one is lit when its hero answers.

import type { FaceBox } from './heroFaceRules';
import { WINDOW_DATA } from './heroWindowsData';

/* ------------------------------------------------------------ the window */

/** The arch's picture (`hero-windows/arch.webp`, cut by tools/hero-windows/stone.py), in its own units: its size, the foot of the glass, and
 *  the opening's sides, its springing line and the radius and middles of its two arcs. */
export const ARCH = { w: 414, h: 592, foot: 556, left: 31, right: 383, spring: 285, r: 235.7, cl: 147.3, cr: 266.7, top: 57 } as const;
/** The opening's box in the arch's units, and its shape (height over width). */
export const HOLE = { x: ARCH.left, y: ARCH.top, w: ARCH.right - ARCH.left, h: ARCH.foot - ARCH.top } as const;
export const HOLE_ASPECT = HOLE.h / HOLE.w;

export type Crop = [x: number, y: number, w: number, h: number];

/** Where a window needs another crop than the rule's, found by eye on the contact sheets: a share to widen the view by (`z`), and how far to
 *  move it (`x`, `y`, in shares of the painting's width). Keyed as `WINDOW_DATA`, with `:tall` for the full-height window. */
export const CROP_FIX: Readonly<Record<string, { z?: number; x?: number; y?: number }>> = {};

/** How near a window's side a face's middle may come (a share of the window's width). */
const FACE_SIDE = 0.27;

/** The part of a painting a window shows, in shares of its width and height. A small window is the head and shoulders; a tall one most of
 *  the figure. The face sits in the middle across, above the middle down, clear of the point of the arch. */
export function cropOf(key: string, face: FaceBox, tall: boolean): Crop {
  const d = WINDOW_DATA[key];
  const [W, H] = d.size;
  const fix = CROP_FIX[tall ? `${key}:tall` : key] ?? {};
  // (a face's square runs from 0.16 to 0.55 of the width, by how it was framed: held to a sensible head)
  const head = Math.min(0.42, Math.max(0.21, face[2]));
  let w = (tall ? Math.min(1.12, Math.max(head * 2.7, 0.86)) : head * 2.0) * (fix.z ?? 1);
  const cx = face[0] + (fix.x ?? 0);
  const cy = (face[1] * H) / W + (fix.y ?? 0);
  let x = cx - w / 2;
  // (a side where the painting itself cuts the figure off is kept behind the stone: the view moved in from it, and drawn closer where that
  //  would leave the face too near the window's side)
  const [l, r] = [d.box[0] + 0.015, d.box[2] - 0.015];
  if (d.cut.includes('r') && x + w > r) {
    w = Math.min(w, (r - cx) / FACE_SIDE);
    x = Math.min(cx - w / 2, r - w);
  } else if (d.cut.includes('l') && x < l) {
    w = Math.min(w, (cx - l) / FACE_SIDE);
    x = Math.max(cx - w / 2, l);
  }
  const h = w * HOLE_ASPECT;
  // (a figure whole in its painting stands at the window's foot, never in the air: a tall one's foot is a little over its hero's card)
  const y = Math.min(cy - h * (tall ? 0.3 : 0.42), (d.box[3] * H) / W - h * (tall ? 0.88 : 0.98));
  const c: Crop = [x, (y * W) / H, w, (h * W) / H];
  if (!d.whole) return c;
  // (a painting that fills its frame fills the window: the view kept inside it)
  const k = Math.min(1, 1 / c[2], 1 / c[3]);
  [c[0], c[1], c[2], c[3]] = [c[0] + (c[2] * (1 - k)) / 2, c[1] + c[3] * (1 - k) * (tall ? 0.3 : 0.42), c[2] * k, c[3] * k];
  c[0] = Math.max(0, Math.min(1 - c[2], c[0]));
  c[1] = Math.max(0, Math.min(1 - c[3], c[1]));
  return c;
}

/** A small fixed number from a word, 0 to 1 (the same every time). */
export function hash(word: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < word.length; i++) h = Math.imul(h ^ word.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** The panes round a hero: rings opening out from the head, each a little out of true, in shares of the window's width. */
export function panesOf(key: string, tall: boolean, most = 56): [number, number][] {
  const c: [number, number] = [0.5, HOLE_ASPECT * (tall ? 0.29 : 0.4)];
  const pts: [number, number][] = [c];
  let R = tall ? 0.2 : 0.24;
  let n = 7;
  let i = 0;
  while (R < HOLE_ASPECT * 0.95) {
    const off = hash(key, 900 + n) * 6.283;
    for (let j = 0; j < n; j++, i++) {
      const t = off + (6.283 * (j + (hash(key, i) - 0.5) * 0.46)) / n;
      const r = R * (0.9 + 0.2 * hash(key, i + 400));
      const p: [number, number] = [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r];
      if (p[0] > -0.18 && p[0] < 1.18 && p[1] > -0.18 && p[1] < HOLE_ASPECT + 0.18 && pts.length < most) pts.push(p);
    }
    R *= tall ? 1.42 : 1.5;
    n = Math.floor(n * 1.2) + 1;
  }
  return pts;
}

export const rgbOf = (hex: string): [number, number, number] => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/* ------------------------------------------------------------ the rank, in the window itself */

export interface RankLook {
  /** What it is called to a screen reader and in the note. */
  name: string;
  /** The leading's metal, and the rim's: its dark, its middle and its light (none: the bare stone). */
  lead: [number, number, number];
  rim: readonly [string, string, string] | null;
  /** How much light comes through the glass. */
  light: number;
  /** Bosses on the rim (gold's last rank and beyond), and the rays round an awakened hero's window. */
  bosses: boolean;
  rays: boolean;
}

/** A rank's window: rank 0 bare stone and black lead; 1 copper; 2 silver; 3 gold; 4 gold with jewels; awakened, white gold with rays. */
export function rankLook(rank: number, awakened: number): RankLook {
  if (awakened > 0) return { name: 'white gold', lead: [1, 0.93, 0.72], rim: ['#7a5a20', '#ffe9b0', '#ffffff'], light: 1.2, bosses: true, rays: true };
  const L: RankLook[] = [
    { name: 'stone', lead: [0.2, 0.2, 0.23], rim: null, light: 0.92, bosses: false, rays: false },
    { name: 'copper', lead: [0.62, 0.32, 0.17], rim: ['#4a2110', '#c0703c', '#ffc79a'], light: 0.99, bosses: false, rays: false },
    { name: 'silver', lead: [0.62, 0.68, 0.76], rim: ['#3c434e', '#b4bfcc', '#ffffff'], light: 1.06, bosses: false, rays: false },
    { name: 'gold', lead: [0.86, 0.62, 0.2], rim: ['#5e3c08', '#e2a932', '#fff0b4'], light: 1.12, bosses: false, rays: false },
    { name: 'gold and jewels', lead: [0.95, 0.72, 0.28], rim: ['#5e3c08', '#f0ba3c', '#fff6cc'], light: 1.17, bosses: true, rays: false },
  ];
  return L[Math.max(0, Math.min(4, rank))];
}

/* ------------------------------------------------------------ the pages */

export type WindowSort = 'strength' | 'class' | 'name';
export const SORTS: readonly WindowSort[] = ['strength', 'class', 'name'];
export const SORT_WORDS: Readonly<Record<WindowSort, string>> = { strength: 'strongest first', class: 'by class', name: 'by name' };
/** What the chips over the windows show: every hero, those with a step to take now, or those still to answer. */
export type WindowShow = 'all' | 'rise' | 'wait';

/** The windows in their order: the owned first, sorted as asked, then the heroes still to answer in the order given (nearest to answering
 *  first, the secrets last). */
export function windowOrder(owned: readonly string[], waiting: readonly string[], show: WindowShow, sort: WindowSort, by: { power(k: string): number; cls(k: string): string; name(k: string): string; ready(k: string): boolean }): string[] {
  const strong = (a: string, b: string) => by.power(b) - by.power(a) || by.name(a).localeCompare(by.name(b), 'en-GB');
  const mine = [...owned].sort((a, b) => (sort === 'name' ? by.name(a).localeCompare(by.name(b), 'en-GB') : sort === 'class' ? by.cls(a).localeCompare(by.cls(b), 'en-GB') || strong(a, b) : strong(a, b)));
  if (show === 'rise') return mine.filter(by.ready);
  return show === 'wait' ? [...waiting] : [...mine, ...waiting];
}

/** Three across (the owner's pictures had four, and the faces were too small). */
export const COLS = 3;
/** The page's bar over the windows (its title and its chips), the pips under them, and a window's two lines of words (CSS px). */
export const HEAD_PX = 78;
export const PIPS_PX = 20;
export const WORDS_PX = 31;
/** How much of the arch's picture is left off its top (its own units), so the windows stand closer. */
export const ARCH_OFF = 22;

export interface PageLay {
  rows: number;
  per: number;
  /** A window's cell across, a row's height, and the scale of the arch's picture down and across (within a few parts in a hundred of each other). */
  cell: number;
  row: number;
  s: number;
  kx: number;
  /** The arch's own width drawn, and the room left at each side of it in its cell. */
  w: number;
  side: number;
}

/** How the windows are laid on a page `vw` wide with `h` px for its rows: three rows, or as many as keep a window a fair size. */
export function pageLay(vw: number, h: number): PageLay {
  const cell = vw / COLS;
  const fit = (n: number) => Math.min(cell / ARCH.w, (h / n - WORDS_PX) / (ARCH.foot - ARCH_OFF));
  let rows = 3;
  if (fit(4) >= (cell / ARCH.w) * 0.94) rows = 4;
  else if (fit(3) < (cell / ARCH.w) * 0.72) rows = 2;
  const s = Math.max(0.05, fit(rows));
  // (the stone widened a little to meet its neighbour, never so much that a face is stretched)
  const kx = Math.min(1.06, cell / (ARCH.w * s));
  const w = ARCH.w * s * kx;
  return { rows, per: rows * COLS, cell, row: h / rows, s, kx, w, side: (cell - w) / 2 };
}

/** The tall window's scale on a page: as wide as the page, and its arch's top a little off the top. */
export const tallScale = (vw: number): number => Math.min(vw / ARCH.w, 1.05);

/* ------------------------------------------------------------ a window lit, and a window brightened */

/** A window lit as its hero answers (ms): the dark window a moment with the raven at its sill, the raven away, the panes filling with colour from
 *  the middle out, and the light settling. With motion reduced, one fade. */
export const LIGHT = { hold: 650, wing: 650, fill: 1700, rest: 700, fade: 700 } as const;
export type LightPhase = 'hold' | 'wing' | 'fill' | 'rest' | 'fade' | 'done';
export function lightAt(ms: number, reduced: boolean): { phase: LightPhase; k: number } {
  let t = Math.max(0, ms);
  for (const p of reduced ? (['fade'] as const) : (['hold', 'wing', 'fill', 'rest'] as const)) {
    if (t < LIGHT[p]) return { phase: p, k: t / LIGHT[p] };
    t -= LIGHT[p];
  }
  return { phase: 'done', k: 1 };
}

/** A rank-up seen in the window (ms): the new metal and light coming up over the old. */
export const BRIGHTEN_MS = 1500;

/** When each point of a window fills as it is lit, 0 the middle to 1 the last, `w` by `h` points: pane by pane, the nearer the middle the sooner. */
export function fillOrder(panes: readonly (readonly [number, number])[], key: string, w: number, h: number): Float32Array {
  const c = panes[0];
  const far = panes.map((p, i) => (i ? Math.hypot(p[0] - c[0], (p[1] - c[1]) * 0.8) + hash(key, i + 70) * 0.16 : 0));
  const most = Math.max(...far, 0.01);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = (x + 0.5) / w;
      const py = ((y + 0.5) / h) * HOLE_ASPECT;
      let at = 0;
      let d = 1e9;
      for (let i = 0; i < panes.length; i++) {
        const e = (panes[i][0] - px) ** 2 + (panes[i][1] - py) ** 2;
        if (e < d) [d, at] = [e, i];
      }
      out[y * w + x] = far[at] / most;
    }
  }
  return out;
}
