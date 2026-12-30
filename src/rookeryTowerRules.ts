// ROOKERY-TOWER (docs/notes/rookery-tower.md): the Rookery as a raven tower's loft, as data. Where the room's things stand in its
// painting (the window, the perches, the sill, the desk and its letter, the horizon in the window where each land lies), how the room
// is laid in a box (whole, or its upper part over the reports), and where each raven of a draw is at a moment: on its perch, swooping
// over the desk for its letter, out through the window to a glint over its hero's land, and home through the window to its perch. The
// times are the flight's own (`flightPlan` in `rookeryRules.ts`): this only says where. Pure: no Pixi, no DOM, no clock of its own.

import { type Area, landOf as boardLand } from './sim/board';
import { BACK_MS, OUT_MS, SEAL_MS, type FlightPlan, type Raven } from './rookeryRules';
import { REGION_ON_MAP } from './ravenShared';
import { HERO_LETTERS } from './ravenLetters';

/** A place in the room: shares of the painting's width and of its height. */
export type Spot = readonly [x: number, y: number];

/** The painting's shape (1024 x 1536: its height over its width). */
export const ROOM_TALL = 1.5;
/** The window's opening in the wall (an arch within this box). */
export const WINDOW = { x0: 0.273, y0: 0.14, x1: 0.724, y1: 0.47 } as const;
/** The sky's picture behind the wall: the window and a margin round it. */
export const SKY_BOX = { x0: 0.205, y0: 0.113, x1: 0.825, y1: 0.526 } as const;
/** The horizon in the window: the far lands lie at its top, the near ones at its foot. */
export const HORIZON = { y0: 0.388, y1: 0.44 } as const;
/** The middle of the window, where a raven passes through the wall. */
export const WINDOW_MID: Spot = [0.5, 0.33];
/** The ten perches (a raven's feet, measured on the painted wood): three up each side of the window, four along the beam under it. */
export const PERCHES: readonly Spot[] = [
  [0.182, 0.2725], [0.182, 0.384], [0.182, 0.4925], [0.8145, 0.2725], [0.8145, 0.384], [0.8145, 0.4925], [0.264, 0.566], [0.416, 0.566], [0.584, 0.566], [0.736, 0.566],
];
/** The eleventh place, the window's sill: the outrider's (the raven a draw may lose). */
export const SILL: Spot = [0.5, 0.4765];
/** The letter on the desk, where the seal is pressed and each raven swoops. */
export const DESK_LETTER: Spot = [0.5, 0.79];
/** The desk's two candles: the tips of their painted wicks, where their flames are drawn. */
export const FLAMES: readonly Spot[] = [[0.1436, 0.6885], [0.8595, 0.729]];
/** The wall's two candles, whose flames are painted: only their light gutters. */
export const SCONCES: readonly Spot[] = [[0.129, 0.597], [0.875, 0.597]];
/** The desk's painting: the foot of the room, from here down. */
export const DESK_TOP = 1036 / 1536;
/** ROOKERY-SUMMONER: where the Summoner stands on the tab: right of the window's middle, clear of the moon and the raven on the sill, the
 *  robe's foot behind the desk. (The picture is 470 x 800.) */
export const SUMMONER_BOX = { x: 0.447, y: 0.257, w: 0.395, h: (0.395 * 800) / 470 / 1.5 } as const;
/** The hung cage's painting: its height over its width, and how low it may hang (over the topmost raven at the right). */
export const CAGE_TALL = 312 / 224;
export const CAGE_FOOT = 0.205;
/** The room's upper part, shown over the reports once the first reply is in: the window and every perch. */
export const UPPER = { y0: 0.1, y1: 0.63 } as const;
/** How many ravens are at home: the ten perches and the sill. */
export const AT_HOME = PERCHES.length + 1;

/** The order a draw's ravens take the perches in: a single draw's raven sits on the beam under the window, a ten's fill the room. */
const PERCH_ORDER = [7, 8, 6, 9, 1, 4, 0, 3, 2, 5] as const;

/** The place at home (`0` to `9` a perch, `10` the sill) of a draw's raven: its pull's place in the draw; the outrider (`idx` -1) has
 *  the sill. */
export const homeOf = (idx: number): number => (idx < 0 ? PERCHES.length : PERCH_ORDER[idx % PERCH_ORDER.length]);

/** Where a place at home is in the room. */
export const homeSpot = (home: number): Spot => PERCHES[home] ?? SILL;

/** Whether a raven at home faces left: those right of the window look in towards it, the beam's alternate. */
export const facesLeft = (home: number): boolean => {
  const [x] = homeSpot(home);
  return home >= 6 ? home % 2 === 1 : x > 0.5;
};

/** Where a land lies on the horizon in the window: across it as the land lies across the war table's map (west to east), the lands at
 *  the map's head higher (farther) than those at its foot. A raven with no land of its own flies to the horizon's middle. */
export function horizonOf(land: Area | null | undefined): Spot {
  if (!land) return [0.5, (HORIZON.y0 + HORIZON.y1) / 2];
  const [mx, my] = REGION_ON_MAP[boardLand(land)];
  const pad = 0.045;
  const x = WINDOW.x0 + pad + (mx / 1160) * (WINDOW.x1 - WINDOW.x0 - 2 * pad);
  return [x, HORIZON.y0 + (my / 1960) * (HORIZON.y1 - HORIZON.y0)];
}

/** The land a raven of a plan flies to (the outrider: the land it is lost over). */
export const landOf = (r: Raven, plan: FlightPlan): Area | null => (r.idx < 0 ? plan.lost?.land ?? null : HERO_LETTERS[r.kind]?.land ?? null);

/** The lands a draw flies to, in the order first flown to. A draw to this many or fewer names each beside its glint. */
export const NAMED_LANDS = 3;
export function landsOf(plan: FlightPlan): Area[] {
  const out: Area[] = [];
  for (const r of plan.ravens) {
    const land = landOf(r, plan);
    if (land && !out.includes(land)) out.push(land);
  }
  return out;
}

/** What a raven is doing: at home before it is sent (`perch`), lifting off, flying, carrying its letter, landing, home with its reply
 *  (`home`), or away over its land (`away`: not drawn). */
export type Pose = 'perch' | 'lift' | 'fly' | 'carry' | 'land' | 'home' | 'away';

export interface TowerBird {
  x: number;
  y: number;
  /** Its size against a raven on a perch (smaller as it flies off into the sky). */
  s: number;
  rot: number;
  flip: boolean;
  alpha: number;
  /** In the room (drawn over the wall) or out in the sky (drawn behind it, through the window). */
  where: 'room' | 'sky';
  pose: Pose;
}

/** The way out, as shares of its time: down from the perch to the desk, up to the window, then out over the lands. */
export const OUT_PARTS = { desk: 0.36, window: 0.68 } as const;
/** The way home: in from the lands to the window, then down to the perch. */
export const BACK_PARTS = { window: 0.38 } as const;
/** The outrider is gone this far along its way out (in the sky, short of its land). */
export const TOWER_LOST_AT = 0.9;
/** A raven's size at the window and at its land. */
const S_WINDOW = 0.55;
const S_FAR = 0.1;
/** The lift-off and the landing, as shares of the flight out and the flight home. */
const LIFT = 0.16;

const ease = (k: number): number => {
  const c = Math.max(0, Math.min(1, k));
  return c < 0.5 ? 2 * c * c : 1 - (2 - 2 * c) ** 2 / 2;
};
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

/** A point `k` of the way along a curve from `a` to `b`, bowed by `bow` (a share of the room's height; up when negative). */
function curve(a: Spot, b: Spot, k: number, bow: number): [number, number] {
  const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + bow];
  const u = 1 - k;
  return [u * u * a[0] + 2 * u * k * c[0] + k * k * b[0], u * u * a[1] + 2 * u * k * c[1] + k * k * b[1]];
}

/** Where a raven is on its way out at `k` (0 to 1) and how large: from `home` over the desk, through the window, to `far`. */
function wayOut(home: Spot, far: Spot, k: number): { p: [number, number]; s: number; where: 'room' | 'sky' } {
  // (it swoops to just over the letter, not through the desk)
  const desk: Spot = [DESK_LETTER[0], DESK_LETTER[1] - 0.035];
  if (k < OUT_PARTS.desk) {
    const j = k / OUT_PARTS.desk;
    return { p: curve(home, desk, j, 0.05), s: lerp(1, 1.12, j), where: 'room' };
  }
  if (k < OUT_PARTS.window) {
    const j = (k - OUT_PARTS.desk) / (OUT_PARTS.window - OUT_PARTS.desk);
    return { p: curve(desk, WINDOW_MID, j, 0.04), s: lerp(1.12, S_WINDOW, j), where: 'room' };
  }
  const j = (k - OUT_PARTS.window) / (1 - OUT_PARTS.window);
  return { p: curve(WINDOW_MID, far, j, -0.03), s: lerp(S_WINDOW, S_FAR, j), where: 'sky' };
}

/** Where a raven is on its way home at `k`: from `far` in through the window and down to `home`, landing from above. */
function wayBack(home: Spot, far: Spot, k: number): { p: [number, number]; s: number; where: 'room' | 'sky' } {
  if (k < BACK_PARTS.window) {
    const j = k / BACK_PARTS.window;
    return { p: curve(far, WINDOW_MID, j, -0.03), s: lerp(S_FAR, S_WINDOW, j), where: 'sky' };
  }
  const j = (k - BACK_PARTS.window) / (1 - BACK_PARTS.window);
  // (its feet come down on the perch: the last of the way is from just above it)
  return { p: curve(WINDOW_MID, home, j, -0.045), s: lerp(S_WINDOW, 1, j), where: 'room' };
}

/** A raven's heading from two points close together on its way: tilted by it, mirrored when it flies left, never upside down. */
function heading(a: readonly [number, number], b: readonly [number, number]): { rot: number; flip: boolean } {
  const tx = b[0] - a[0];
  // (the room is taller than it is wide: a share of its height is `ROOM_TALL` shares of its width)
  const ty = (b[1] - a[1]) * ROOM_TALL;
  const flip = tx < 0;
  const deg = (Math.atan2(ty, tx) * 180) / Math.PI;
  const rot = flip ? (deg > 0 ? deg - 180 : deg + 180) : deg;
  return { rot: Math.max(-40, Math.min(40, rot)), flip };
}

/** Where a raven of a draw is at `t` (ms since the seal), by the flight's own times: at home until it is sent, out over the desk and
 *  through the window, away over its land, home through the window, and on its perch with its reply. `far` is its land on the horizon
 *  (`horizonOf`). With reduced motion no raven leaves its perch: its reply is simply there at its time. */
export function towerRavenAt(r: Raven, t: number, far: Spot, reduced = false): TowerBird {
  const home = homeOf(r.idx);
  const spot = homeSpot(home);
  const sat = (pose: Pose): TowerBird => ({ x: spot[0], y: spot[1], s: 1, rot: 0, flip: facesLeft(home), alpha: 1, where: 'room', pose });
  if (reduced) return sat(t >= r.homeAt && r.idx >= 0 ? 'home' : 'perch');
  if (t < r.outAt) return sat('perch');
  if (t >= r.homeAt) return sat('home');
  const gone: TowerBird = { x: far[0], y: far[1], s: S_FAR, rot: 0, flip: false, alpha: 0, where: 'sky', pose: 'away' };
  if (t < r.outAt + OUT_MS) {
    const k = ease((t - r.outAt) / OUT_MS);
    if (r.idx < 0 && k >= TOWER_LOST_AT) return gone;
    const at = wayOut(spot, far, k);
    const next = wayOut(spot, far, Math.min(1, k + 0.02));
    // (it thins into the dark as it nears its land; the outrider sooner, and is gone before it)
    const fadeFrom = r.idx < 0 ? TOWER_LOST_AT - 0.14 : 0.9;
    const fadeTo = r.idx < 0 ? TOWER_LOST_AT : 1;
    const alpha = k <= fadeFrom ? 1 : Math.max(0, 1 - (k - fadeFrom) / (fadeTo - fadeFrom));
    const pose: Pose = k < LIFT ? 'lift' : k < OUT_PARTS.desk ? 'fly' : 'carry';
    return { x: at.p[0], y: at.p[1], s: at.s, ...heading(at.p, next.p), alpha, where: at.where, pose };
  }
  const backAt = r.homeAt - BACK_MS;
  if (t < backAt) return gone;
  const k = ease((t - backAt) / BACK_MS);
  const at = wayBack(spot, far, k);
  const next = wayBack(spot, far, Math.min(1, k + 0.02));
  return { x: at.p[0], y: at.p[1], s: at.s, ...heading(at.p, next.p), alpha: Math.min(1, k / 0.1), where: at.where, pose: k > 1 - LIFT ? 'land' : 'carry' };
}

/** When the letter on the desk is gone (ms since the seal): the last raven sent has swooped over it. */
export const letterGoneAt = (plan: FlightPlan): number => Math.max(0, ...plan.ravens.map((r) => r.outAt)) + OUT_MS * 0.5;

/** The room laid in a box (css px): the layer is `lw` x `lh` (the whole room's size) and is moved and scaled about its top left
 *  corner (`x`, `y`, `k`); `h` is how much of the box's height the room fills. */
export interface RoomFit {
  lw: number;
  lh: number;
  x: number;
  y: number;
  k: number;
  h: number;
}

/** At most this share of the painting is lost off each side of the box: every perch is inside it (the paintings keep what matters in
 *  the middle three quarters). */
export const SIDE_CROP = 0.12;

/** The whole room in a box `w` x `h`: the painting covers the box, its top and its middle kept, but never so large that more than
 *  `SIDE_CROP` is lost off a side (a very tall box is then not filled to its foot: `h` says how far) or that the desk's letter falls
 *  below the box. */
export function roomFit(w: number, h: number): RoomFit {
  const lh = Math.max(1, Math.min(Math.max(h, w * ROOM_TALL), (w / (1 - 2 * SIDE_CROP)) * ROOM_TALL, Math.max(w * ROOM_TALL, h / (DESK_LETTER[1] + 0.07))));
  const lw = lh / ROOM_TALL;
  return { lw, lh, x: (w - lw) / 2, y: 0, k: 1, h: Math.min(h, lh) };
}

/** The same layer (`whole`, laid for the stage with the room to itself) shown as the room's upper part in a box `w` x `h`. */
export function upperFit(whole: RoomFit, w: number, h: number): RoomFit {
  const part = (UPPER.y1 - UPPER.y0) * whole.lh;
  const k = Math.min(w / whole.lw, h / part);
  // (the part in the box's middle, never showing above the painting's top)
  const y = Math.min(0, (h - part * k) / 2 - UPPER.y0 * whole.lh * k);
  return { lw: whole.lw, lh: whole.lh, x: (w - whole.lw * k) / 2, y, k, h };
}

/** A place in the room on the screen, in a box the room is laid in by `fit` (css px from the box's top left). */
export const onScreen = (fit: RoomFit, p: Spot): [number, number] => [fit.x + p[0] * fit.lw * fit.k, fit.y + p[1] * fit.lh * fit.k];

/** The room at rest: when each raven at home (`0` to `10`) shifts and preens, so no two keep time: how long its round is (s) and how
 *  far into it it starts. Steady: a hash of its place, never `Math.random`. */
export function restOf(home: number): { round: number; from: number } {
  const h = Math.imul(home + 1, 0x9e3779b1) >>> 0;
  const round = 5.5 + (h % 1000) / 1000 * 4.5;
  return { round, from: ((h >>> 10) % 1000) / 1000 * round };
}

/** Where the cage hangs (shares of the room: its left, top and width), in a box `w` wide with `under` css px at the top covered by the
 *  page's own plates: its foot just over the topmost raven at the right, its whole self inside the box and clear of the plates, as large
 *  as that lets it be. It hangs from the rafters by its painted chain, whose top links may pass behind a plate. */
export function cageAt(fit: RoomFit, w: number, under = 0): { x: number; y: number; w: number } {
  const right = Math.min(0.985, (w - fit.x) / fit.lw - 0.012);
  const top = under > 0 ? under / fit.lh - 0.012 : 0;
  // (a share of the room's height is `ROOM_TALL` shares of its width)
  const cw = Math.min(0.2, ((CAGE_FOOT - top) * ROOM_TALL) / CAGE_TALL);
  return { x: right - cw, y: top, w: cw };
}

/** The letters waiting on the desk (`notes.webp`): where they were painted (their top left, a share of the room), their width, their height
 *  over their width. */
export const NOTES = { x: 100 / 1024, y: (1036 + 292) / 1536, w: 262 / 1024, tall: 120 / 262 } as const;

/** Where the letters lie, in a box whose own buttons cover it from `foot` (css px from its top) down: where they were painted if they are
 *  whole there; else moved up on to the bare wood in the desk's middle, just over the buttons; or put away (null) where the buttons leave
 *  no room for them under the desk's things. */
export function notesAt(fit: RoomFit, foot: number): { x: number; y: number; w: number } | null {
  const h = (NOTES.w * NOTES.tall) / ROOM_TALL;
  const low = foot / fit.lh - 0.012;
  if (NOTES.y + h <= low) return { x: NOTES.x, y: NOTES.y, w: NOTES.w };
  const y = low - h;
  return y < DESK_LETTER[1] - 0.045 ? null : { x: 0.5 - NOTES.w / 2, y, w: NOTES.w };
}

/** The seal pressed (`seal-press.webp`, six frames): the wax poured, the king's ring over it, pressed, lifted, the crest glistening, and
 *  set. The frame at `t` (ms since the draw), in the seal's own time: the ring is down as the seal is pressed (`SEAL_MS`'s 0.45). */
export const SEAL_FRAMES = 6;
export function sealFrame(t: number): number {
  const at = [0, 0.2, 0.45, 0.68, 0.85, 1.5];
  let i = 0;
  while (i + 1 < at.length && t >= at[i + 1] * SEAL_MS) i++;
  return i;
}

/** The frame a raven shows (of its pose's sheet, `RAVEN_SHEETS`), `since` ms into its pose, at `now`: lifting off once through, landing
 *  the same backwards, its wings beating in the air, and at rest sitting still, looking about, ruffling its wings and now and then cawing,
 *  each on its own time (`restOf`). Still (its first frame) with motion reduced. */
export const LIFT_FRAME_MS = 50;
export const BEAT_FRAME_MS = 75;
/** A round at rest: from this share of it on, this frame of the perched sheet (0 still, 1 looking about, 2 ruffling, 3 cawing). */
const RESIDENT: readonly (readonly [from: number, frame: number])[] = [[0, 0], [0.12, 1], [0.24, 0], [0.4, 1], [0.48, 2], [0.53, 0], [0.71, 3], [0.78, 0], [0.86, 1]];
export function frameOf(pose: Pose, home: number, since: number, now: number, reduced = false): number {
  if (pose === 'lift') return Math.min(5, Math.max(0, Math.floor(since / LIFT_FRAME_MS)));
  if (pose === 'land') return 5 - Math.min(5, Math.max(0, Math.floor(since / LIFT_FRAME_MS)));
  if (pose === 'fly' || pose === 'carry') return (Math.floor(now / BEAT_FRAME_MS) + home * 3) % 8;
  if (reduced) return 0;
  const { round, from } = restOf(home);
  const k = ((now / 1000 + from) / (round * 1.4)) % 1;
  let frame = 0;
  for (const [at, f] of RESIDENT) if (k >= at) frame = f;
  return frame;
}

/** The part of the room the ravens in it are drawn on, and the part of the sky (the window and a little round it): shares of the room. */
export const FLOCK_BOX = { x0: 0, y0: 0.16, x1: 1, y1: 0.86 } as const;
export const SKY_FLOCK_BOX = { x0: 0.24, y0: 0.13, x1: 0.76, y1: 0.49 } as const;
