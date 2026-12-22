// EIDOLON-RESTAGE (docs/notes/eidolon-restage.md): the shared staging of an Eidolon's call as a scene of its own, on trial with Askel. The
// horn sounds and the light goes; the HUD slides away; the Eidolon comes out of the dark at twice its old size and more, its painting
// moved by `render/restageView.ts`; the camera leaves with the attack and arrives with it on the foes; then the light and the HUD come
// back over burning ground. Each Eidolon's numbers are a `RestageSpec`; the beats, the camera and the places worked out from them are here.
// Pure: no DOM, no Pixi, so the tests read it.

import type { MomentTimes } from './eidolonRules';

/** Which staging a call plays: `today` (EIDOLON-EPIC's), `restaged`, or `glass` (its stained-glass window first, then `restaged`).
 *  `today` until the owner has chosen between the clips. */
export type EidolonStyle = 'today' | 'restaged' | 'glass';
export const EIDOLON_STYLE: EidolonStyle = 'today';

export interface P {
  x: number;
  y: number;
}

/** The scene's beats (ms from the horn). */
export interface RestageBeats {
  /** The light is gone, the HUD away. */
  DARK: number;
  /** Its fire runs along the ground and it runs in it (`LEAP` the end of the run; the same as `RUN` for a call with no run). */
  RUN: number;
  /** It springs up out of the dark before us, and stands from `STAND`. */
  LEAP: number;
  STAND: number;
  /** Its name, in the dark under it. */
  NAME: number;
  NAME_OFF: number;
  /** It draws breath. */
  GATHER: number;
  /** The attack leaves it, and the camera with it. */
  LOOSE: number;
  /** It lands on the foes: the sim's strike. */
  HIT: number;
  /** The attack stops. */
  SPENT: number;
  /** The camera goes back; the Eidolon is on its way. */
  AWAY: number;
  /** The light and the HUD begin to come back. */
  LIGHT: number;
  /** The fight runs again. */
  END: number;
  /** The freeze on the hit (real ms). */
  STOP: number;
}

export interface RestageSpec {
  /** Its painting: whether it faces left; where its feet, mouth, throat and eyes are (shares of the picture). */
  facesLeft: boolean;
  foot: number;
  mouth: readonly [number, number];
  throat: readonly [number, number];
  eyes: readonly (readonly [number, number])[];
  /** Its size: the picture's side as shares of the screen, the smaller taken. */
  wide: number;
  high: number;
  /** Its feet below the foes' middle, and its middle out to their side (shares of its size, of the screen's width). */
  down: number;
  out: number;
  /** Its run, small: the painted strip, its frame's size and how many. */
  run: { strip: string; n: number; cell: number; foot: number };
  /** Its fire: the light it throws (0xrrggbb). */
  light: number;
  full: RestageBeats;
  short: RestageBeats;
}

export const RESTAGE: Readonly<Record<string, RestageSpec>> = {
  askel: {
    facesLeft: true,
    foot: 0.93,
    mouth: [0.235, 0.292],
    throat: [0.33, 0.43],
    eyes: [[0.297, 0.205], [0.234, 0.21]],
    wide: 0.98,
    high: 0.47,
    down: 0.52,
    out: 0.64,
    run: { strip: 'motion-askel-sprint', n: 24, cell: 192, foot: 151 / 192 },
    light: 0xff7a1e,
    full: { DARK: 380, RUN: 240, LEAP: 1060, STAND: 1330, NAME: 1300, NAME_OFF: 2380, GATHER: 1480, LOOSE: 2330, HIT: 2700, SPENT: 3650, AWAY: 3850, LIGHT: 4250, END: 5250, STOP: 130 },
    short: { DARK: 160, RUN: 60, LEAP: 60, STAND: 260, NAME: 2600, NAME_OFF: 2600, GATHER: 200, LOOSE: 560, HIT: 800, SPENT: 1350, AWAY: 1480, LIGHT: 1650, END: 2400, STOP: 90 },
  },
};
export const isRestaged = (id: string): boolean => id in RESTAGE;

/** The stained-glass entrance laid before the scene: the window lit, the shape behind it, the break (ms). It takes the run's place: the
 *  scene then goes on from its leap. */
export const GLASS = { LIT: 260, BREAK: 1500 };

export type RestageMode = 'full' | 'short' | 'glass';

/** A call's beats. The glass one's leap is at the break of the window; its run is not played. Reduced motion takes the same beats. */
export function beatsOf(id: string, mode: RestageMode): RestageBeats | undefined {
  const s = RESTAGE[id];
  if (!s) return undefined;
  if (mode === 'short') return s.short;
  if (mode === 'full') return s.full;
  const d = GLASS.BREAK - s.full.LEAP;
  const k = Object.fromEntries(Object.entries(s.full).map(([n, v]) => [n, n === 'STOP' ? v : v + d])) as unknown as RestageBeats;
  return { ...k, DARK: 200, RUN: k.LEAP };
}

/** The beats as the call's moment times (`eidolonRules.ts`), so the skip, the freeze and FREEZE-FIX's deadlines work on it as on any call. */
export function restageMoment(id: string, mode: RestageMode): MomentTimes | undefined {
  const b = beatsOf(id, mode);
  if (!b) return undefined;
  return { HORN: 0, PASS: b.RUN, EXIT: b.LEAP, SPRITE: b.LEAP, BUILD: b.LOOSE, STRIKE: b.HIT, BEAT: 240, AFTER: b.SPENT, RESUME: b.END, HIT_STOP: b.STOP, SHAKE: 1, DIM: 0, BARS: mode !== 'short' };
}

/** A fight the strike ended: how long the blow is still shown (real ms), the page's result waiting for no more than this; the Eidolon is
 *  gone well before it. */
export const BLOW_SEEN_MS = 1700;

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const seg = (t: number, a: number, b: number): number => (b <= a ? (t >= a ? 1 : 0) : clamp((t - a) / (b - a)));
export const easeOut = (k: number): number => 1 - (1 - k) ** 3;
export const easeIn = (k: number): number => k * k * k;
export const easeInOut = (k: number): number => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** The scene's places (page px, the picture unframed): which way it faces, its size, its feet, its mouth, the foes' middle, the ground
 *  its run crosses (from the far side to where it springs), and the cameras. */
export interface RestageGeo {
  /** 1: the foes are to its right. */
  dir: 1 | -1;
  size: number;
  feet: P;
  mouth: P;
  throat: P;
  mid: P;
  runFrom: P;
  runTo: P;
  runSize: number;
  /** The frame on the Eidolon, and the frame on the foes. */
  onIt: Cam;
  onFoes: Cam;
}
/** A camera: the point looked at, how close, and where on the screen that point stands (shares). */
export interface Cam {
  x: number;
  y: number;
  zoom: number;
  ax: number;
  ay: number;
}
/** A camera as a scale and a shift of the whole picture. */
export const camFrame = (c: Cam, W: number, H: number): { zoom: number; tx: number; ty: number } => ({ zoom: c.zoom, tx: W * c.ax - c.x * c.zoom, ty: H * c.ay - c.y * c.zoom });

/** A point of its painting on the page. */
export function onPicture(s: RestageSpec, feet: P, size: number, dir: 1 | -1, at: readonly [number, number]): P {
  const mirrored = (dir === 1) === s.facesLeft;
  const u = mirrored ? 1 - at[0] : at[0];
  return { x: feet.x + (u - 0.5) * size, y: feet.y + (at[1] - s.foot) * size };
}

export function restageGeo(id: string, foes: readonly P[], dir: 1 | -1, W: number, H: number): RestageGeo {
  const s = RESTAGE[id];
  const pts = foes.length ? foes : [{ x: W / 2, y: H * 0.4 }];
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const mid = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  const size = Math.round(Math.min(W * s.wide, H * s.high));
  // (out past the nearest of them, so none stands under it)
  const feet = { x: mid.x - dir * Math.max(W * s.out, (x1 - x0) / 2 + size * 0.42), y: mid.y + size * s.down };
  // (the foes held whole beside its head: a little closer for a knot of them, back for a crowd)
  const zoom = clamp(Math.min((W * 0.6) / (x1 - x0 + 70), (H * 0.42) / (y1 - y0 + 110)), 0.78, 1.28);
  const ground = mid.y + Math.min(H * 0.07, (y1 - y0) / 2 + 26);
  return {
    dir, size, feet, mid,
    mouth: onPicture(s, feet, size, dir, s.mouth),
    throat: onPicture(s, feet, size, dir, s.throat),
    runFrom: { x: mid.x + dir * W * 0.75, y: ground }, runTo: { x: mid.x - dir * W * 0.5, y: ground + H * 0.02 }, runSize: Math.round(Math.min(W * 0.62, H * 0.3)),
    onIt: { x: feet.x + dir * size * 0.06, y: feet.y - size * 0.5, zoom: 1.04, ax: 0.5, ay: 0.4 },
    onFoes: { x: mid.x, y: mid.y - 14, zoom, ax: 0.5 + dir * 0.1, ay: 0.42 },
  };
}

const NONE = (W: number, H: number): Cam => ({ x: W / 2, y: H / 2, zoom: 1, ax: 0.5, ay: 0.5 });
const mix = (a: Cam, b: Cam, k: number): Cam => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), zoom: a.zoom * (b.zoom / a.zoom) ** k, ax: lerp(a.ax, b.ax, k), ay: lerp(a.ay, b.ay, k) });

/** Where the camera looks at `t`: with the run, on to the Eidolon as it springs, creeping in while it gathers; away with the attack,
 *  landing with it on the foes; a slow drift there; and back to the fight's own frame before the light is. */
export function camAt(g: RestageGeo, b: RestageBeats, t: number, W: number, H: number): Cam {
  const none = NONE(W, H);
  if (t < b.LOOSE) {
    const run = b.LEAP > b.RUN ? 0.32 * easeInOut(seg(t, b.RUN, b.LEAP)) : 0;
    const k = run + (1 - run) * easeOut(seg(t, b.LEAP - 80, b.STAND + 120));
    const c = mix(none, g.onIt, k);
    const creep = 1 + 0.13 * easeInOut(seg(t, b.STAND, b.LOOSE));
    return { ...c, zoom: c.zoom * creep };
  }
  if (t < b.AWAY) {
    const from = { ...g.onIt, zoom: g.onIt.zoom * 1.13 };
    const c = mix(from, g.onFoes, easeInOut(seg(t, b.LOOSE + 40, b.HIT + 30)));
    // (drawn a little closer to the foes, and past the Eidolon, while the fire holds)
    const d = seg(t, b.HIT, b.AWAY);
    return { ...c, zoom: c.zoom * (1 + 0.05 * d), ax: c.ax - g.dir * 0.05 * d };
  }
  const last = { ...g.onFoes, zoom: g.onFoes.zoom * 1.05, ax: g.onFoes.ax - g.dir * 0.05 };
  return mix(last, none, easeInOut(seg(t, b.AWAY, b.LIGHT + 120)));
}

/** How dark it is (0 to 1): down as the horn sounds, a shade up as the fire lands, gone by the end. */
export const darkAt = (b: RestageBeats, t: number): number => easeInOut(seg(t, 0, b.DARK)) * (1 - easeInOut(seg(t, b.LIGHT, b.END - 150)));

/** How far the attack has reached from its mouth to past the foes (0 to 1), and how far its root has left the mouth once spent. */
export const reachAt = (b: RestageBeats, t: number): { head: number; tail: number } => ({ head: seg(t, b.LOOSE, b.HIT + 60) ** 0.8, tail: easeIn(seg(t, b.SPENT - 120, b.SPENT + 380)) });

/** The nearest first: when each foe catches (ms after the hit). */
export function catchOrder(mouth: P, foes: readonly P[]): number[] {
  const d = foes.map((f) => Math.hypot(f.x - mouth.x, f.y - mouth.y));
  const least = Math.min(...d);
  return d.map((x) => Math.min(260, Math.max(0, (x - least) * 0.9)));
}

/** A foe the fire struck, `ms` after it caught: thrown back along the fire and up, down with a second small bounce; one left standing
 *  staggers back to its tile, one felled lies where it was thrown. Looks only: `x` a share of the throw, `lift` px, `rot` radians. */
export function thrownAt(ms: number, felled: boolean): { x: number; lift: number; rot: number } {
  if (ms <= 0) return { x: 0, lift: 0, rot: 0 };
  const up = Math.sin(Math.PI * seg(ms, 0, 420)) * (felled ? 34 : 20) + Math.sin(Math.PI * seg(ms, 420, 620)) * (felled ? 7 : 3);
  const out = easeOut(seg(ms, 0, 560));
  if (felled) return { x: out, lift: up, rot: 0.55 * out * (1 - seg(ms, 420, 700)) };
  const back = easeInOut(seg(ms, 760, 1500));
  return { x: out * 0.6 * (1 - back), lift: up, rot: 0.34 * Math.sin(Math.PI * seg(ms, 0, 900)) };
}

/** The flames its run leaves along the ground: where each stands and when it catches. */
export function runFlames(g: RestageGeo, b: RestageBeats, n: number): { x: number; y: number; at: number; tall: number }[] {
  return Array.from({ length: n }, (_, i) => {
    const k = (i + 0.5) / n;
    const j = Math.sin(i * 12.9898) * 43758.5453;
    const r = j - Math.floor(j);
    return { x: lerp(g.runFrom.x, g.runTo.x, k), y: lerp(g.runFrom.y, g.runTo.y, k) + (r - 0.5) * 26, at: b.LEAP > b.RUN ? lerp(b.RUN, b.LEAP, k) + 70 : lerp(b.STAND + 420, b.LEAP + 60, k), tall: 0.6 + 0.7 * r };
  });
}

/* ------------------------------------------------------------------ the glass */

/** One pane of the window: its middle, its corners in order, and three chances of its own (its colour, its shade, its flight). */
export interface Pane {
  mid: P;
  at: P[];
  r: readonly [number, number, number];
}
/** A window's panes over a screen and a little past it: a loose grid of points, each pane the ground nearest its own (cut from a square by the
 *  line half way to each neighbour). The same window every time. */
export function panesOf(W: number, H: number, cell: number): Pane[] {
  const h = (a: number, b: number): number => {
    const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const nx = Math.ceil(W / cell) + 1, ny = Math.ceil(H / cell) + 1;
  const pt = (i: number, j: number): P => ({ x: (i + 0.5 + 0.84 * (h(i, j) - 0.5)) * cell, y: (j + 0.5 + 0.84 * (h(i + 57, j) - 0.5)) * cell });
  const out: Pane[] = [];
  for (let j = -1; j < ny; j++)
    for (let i = -1; i < nx; i++) {
      const c = pt(i, j);
      let poly: P[] = [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]].map(([x, y]) => ({ x: c.x + x * cell, y: c.y + y * cell }));
      for (let dj = -2; dj <= 2; dj++)
        for (let di = -2; di <= 2; di++) {
          if (!di && !dj) continue;
          const q = pt(i + di, j + dj);
          // (kept: the side nearer c)
          const side = (p: P) => (p.x - (c.x + q.x) / 2) * (q.x - c.x) + (p.y - (c.y + q.y) / 2) * (q.y - c.y);
          const next: P[] = [];
          poly.forEach((a, k) => {
            const b = poly[(k + 1) % poly.length];
            const sa = side(a), sb = side(b);
            if (sa <= 0) next.push(a);
            if (sa * sb < 0) next.push({ x: a.x + ((b.x - a.x) * sa) / (sa - sb), y: a.y + ((b.y - a.y) * sa) / (sa - sb) });
          });
          poly = next;
        }
      if (poly.length > 2) out.push({ mid: c, at: poly, r: [h(i + 3, j + 11), h(i + 21, j + 5), h(i + 8, j + 33)] });
    }
  return out;
}
