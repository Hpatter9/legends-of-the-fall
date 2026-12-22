// SHADOW-SCENES (docs/notes/shadow-scenes.md): the scripted scenes as a live shadow play, as the game's films are (docs/notes/intro-shadow.md):
// black paper figures before stained glass lit from behind. The owner: "too much slideshow" of the painted panels, and every cinematic to be
// made this way. The same scripts, director and clock (`sceneClock.ts`) as the painted player; what changes is that the figures act: from a
// distance they are cut from their own battle sheets, so they walk on, strike, cast, kneel and fall as the script's acts say; close to, from
// their own paintings. Nothing new is shipped for it. Pure rules: no Pixi, no DOM (`shadowStage.ts` plays them, `shadowGl.ts` draws).

import type { Angle, Pose, Scene, Shot } from '../sim/sceneKit';
import type { ActorNow } from './sceneClock';

/* ------------------------------------------------------------ each land's window */

type RGB = readonly [number, number, number];
/** What stands on the horizon and near the eye, cut from paper (`shadowLands.ts`). */
export type Shape = 'pines' | 'bare' | 'palms' | 'dunes' | 'graves' | 'tents' | 'columns' | 'torii' | 'crystals' | 'peaks' | 'volcano' | 'stacks' | 'reeds' | 'mill' | 'arches' | 'keep';
export interface LandLook {
  /** The leading: 0 free shards, 1 diamonds, 2 courses of blocks, 3 scales, 4 hexagons, 5 a web of rings and spokes, 6 a maze. */
  pat: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** A pane's size and its stretch across and down (scene px, 720 wide). */
  cell: number;
  k: readonly [number, number];
  lead: number;
  /** How far the panes bend, as leaves and flames do. */
  warp?: number;
  /** The colours: from the land's own painting, drawn towards `pal` by `mix`. */
  pal: readonly [RGB, RGB, RGB];
  mix: number;
  /** The light behind: where (shares of the picture), its colour, how strong, how wide; and the sun, moon or fire in the glass, if one stands there. */
  light: readonly [number, number];
  col: RGB;
  power: number;
  reach: number;
  disc?: number;
  far: Shape;
  near?: Shape;
}

const L = (l: LandLook): LandLook => l;
/** One window a land, no two alike (the films' own rule). */
export const LAND_LOOK: Readonly<Record<string, LandLook>> = {
  highlands: L({ pat: 0, cell: 96, k: [1, 0.8], lead: 4, pal: [[0.95, 0.62, 0.3], [0.75, 0.3, 0.42], [0.4, 0.28, 0.62]], mix: 0.45, light: [0.68, 0.36], col: [1, 0.78, 0.5], power: 1.5, reach: 420, disc: 70, far: 'peaks' }),
  plains: L({ pat: 3, cell: 62, k: [1, 1], lead: 3.4, pal: [[0.98, 0.76, 0.28], [0.85, 0.5, 0.2], [0.5, 0.62, 0.3]], mix: 0.4, light: [0.34, 0.4], col: [1, 0.86, 0.52], power: 1.5, reach: 460, disc: 78, far: 'mill' }),
  forest: L({ pat: 0, cell: 74, k: [1.35, 0.62], lead: 3.6, warp: 60, pal: [[0.35, 0.72, 0.3], [0.16, 0.5, 0.4], [0.8, 0.82, 0.35]], mix: 0.42, light: [0.5, 0.3], col: [0.92, 1, 0.66], power: 1.45, reach: 400, far: 'pines', near: 'pines' }),
  autumn: L({ pat: 0, cell: 66, k: [1.2, 0.8], lead: 3.4, warp: 50, pal: [[0.95, 0.5, 0.16], [0.8, 0.24, 0.14], [0.95, 0.76, 0.3]], mix: 0.42, light: [0.36, 0.34], col: [1, 0.8, 0.46], power: 1.5, reach: 420, disc: 62, far: 'bare', near: 'bare' }),
  snow: L({ pat: 0, cell: 84, k: [1.7, 0.6], lead: 3.2, pal: [[0.62, 0.8, 1], [0.4, 0.5, 0.95], [0.9, 0.95, 1]], mix: 0.5, light: [0.6, 0.3], col: [0.86, 0.94, 1], power: 1.4, reach: 430, far: 'pines', near: 'bare' }),
  desert: L({ pat: 2, cell: 74, k: [0.8, 1.35], lead: 3.6, pal: [[1, 0.72, 0.3], [0.9, 0.42, 0.2], [0.98, 0.88, 0.55]], mix: 0.4, light: [0.62, 0.3], col: [1, 0.88, 0.6], power: 1.55, reach: 460, disc: 86, far: 'dunes', near: 'palms' }),
  oasis: L({ pat: 3, cell: 56, k: [1, 1], lead: 3.2, pal: [[0.2, 0.72, 0.72], [0.98, 0.76, 0.4], [0.26, 0.5, 0.75]], mix: 0.4, light: [0.4, 0.34], col: [1, 0.94, 0.7], power: 1.45, reach: 430, disc: 64, far: 'dunes', near: 'palms' }),
  volcano: L({ pat: 0, cell: 78, k: [1.5, 0.55], lead: 4, warp: 90, pal: [[1, 0.36, 0.1], [0.7, 0.1, 0.12], [1, 0.72, 0.2]], mix: 0.5, light: [0.5, 0.34], col: [1, 0.6, 0.28], power: 1.9, reach: 520, far: 'volcano' }),
  forge: L({ pat: 4, cell: 82, k: [1, 1], lead: 4.4, pal: [[0.95, 0.6, 0.2], [0.6, 0.3, 0.16], [1, 0.82, 0.45]], mix: 0.45, light: [0.42, 0.5], col: [1, 0.66, 0.3], power: 1.6, reach: 380, far: 'stacks' }),
  graveyard: L({ pat: 1, cell: 78, k: [1.2, 0.72], lead: 3.6, pal: [[0.36, 0.7, 0.56], [0.24, 0.36, 0.6], [0.72, 0.9, 0.82]], mix: 0.45, light: [0.66, 0.27], col: [0.76, 1, 0.92], power: 1.5, reach: 500, disc: 66, far: 'graves', near: 'bare' }),
  dungeon: L({ pat: 2, cell: 92, k: [1, 1.1], lead: 5, pal: [[0.36, 0.4, 0.66], [0.6, 0.4, 0.3], [0.85, 0.62, 0.35]], mix: 0.45, light: [0.5, 0.36], col: [1, 0.76, 0.5], power: 1.35, reach: 330, far: 'arches' }),
  crystal: L({ pat: 0, cell: 70, k: [1.5, 0.7], lead: 3, pal: [[0.7, 0.42, 0.98], [0.34, 0.66, 0.98], [0.98, 0.64, 0.92]], mix: 0.45, light: [0.5, 0.42], col: [0.92, 0.86, 1], power: 1.5, reach: 380, far: 'crystals', near: 'crystals' }),
  temple: L({ pat: 6, cell: 86, k: [1, 1], lead: 6, pal: [[0.92, 0.7, 0.36], [0.5, 0.56, 0.42], [1, 0.86, 0.55]], mix: 0.4, light: [0.5, 0.32], col: [1, 0.86, 0.58], power: 1.45, reach: 390, far: 'columns', near: 'columns' }),
  ruins: L({ pat: 2, cell: 84, k: [0.9, 1.2], lead: 4.2, pal: [[0.8, 0.66, 0.42], [0.42, 0.52, 0.5], [0.95, 0.82, 0.56]], mix: 0.38, light: [0.34, 0.32], col: [1, 0.88, 0.64], power: 1.4, reach: 430, disc: 60, far: 'columns' }),
  shrine: L({ pat: 3, cell: 70, k: [1, 1], lead: 3.4, pal: [[0.86, 0.24, 0.24], [0.26, 0.24, 0.6], [0.98, 0.66, 0.5]], mix: 0.45, light: [0.62, 0.3], col: [1, 0.8, 0.66], power: 1.45, reach: 400, disc: 92, far: 'torii', near: 'bare' }),
  swamp: L({ pat: 0, cell: 88, k: [0.9, 1.1], lead: 4, warp: 70, pal: [[0.46, 0.6, 0.26], [0.28, 0.4, 0.36], [0.76, 0.78, 0.4]], mix: 0.42, light: [0.4, 0.32], col: [0.9, 0.98, 0.64], power: 1.25, reach: 380, far: 'reeds', near: 'reeds' }),
  warcamp: L({ pat: 5, cell: 78, k: [1, 1], lead: 4.6, pal: [[0.95, 0.34, 0.14], [0.55, 0.12, 0.12], [1, 0.66, 0.26]], mix: 0.5, light: [0.5, 0.36], col: [1, 0.64, 0.32], power: 1.6, reach: 400, disc: 78, far: 'tents' }),
  'place:sanctum': L({ pat: 5, cell: 84, k: [1, 1], lead: 4.2, pal: [[0.5, 0.4, 0.95], [0.24, 0.5, 0.85], [0.95, 0.8, 0.5]], mix: 0.5, light: [0.5, 0.34], col: [0.95, 0.88, 1], power: 1.5, reach: 390, disc: 56, far: 'arches' }),
  'place:throneHall': L({ pat: 1, cell: 88, k: [1.1, 0.7], lead: 4, pal: [[0.95, 0.7, 0.3], [0.65, 0.2, 0.24], [0.3, 0.36, 0.7]], mix: 0.5, light: [0.5, 0.3], col: [1, 0.86, 0.58], power: 1.5, reach: 420, far: 'arches' }),
  'place:lastKeep': L({ pat: 0, cell: 90, k: [1.1, 0.8], lead: 4, pal: [[0.98, 0.66, 0.3], [0.56, 0.3, 0.6], [0.3, 0.4, 0.75]], mix: 0.45, light: [0.5, 0.34], col: [1, 0.82, 0.55], power: 1.55, reach: 420, disc: 84, far: 'keep' }),
};
export const lookOfLand = (land: string): LandLook => LAND_LOOK[land] ?? LAND_LOOK.highlands;

/* ------------------------------------------------------------ the framing */

/** Where the ground is, as a share of the picture's height: the words stand in the dark under it. */
export const GROUND = 0.7;
/** The framings in which a figure is close enough for its painting; every other shows whole figures, acting. */
const CLOSE: ReadonlySet<Angle> = new Set<Angle>(['close', 'extreme', 'ots', 'low', 'dutch']);

/** How much of a painting is seen: the whole figure standing on the ground, from the waist up, or the face. */
export type Cut = 'whole' | 'waist' | 'face';
export interface Framing {
  /** The stage's middle and width in the picture (stage px), and a hero's height in it (a share of the picture's height). */
  x: number;
  span: number;
  h: number;
  /** Those the picture is on, the others gone out of it to the sides (none: everybody). */
  only?: readonly string[];
  /** Who stands close, cut from their painting: one, or a pair face to face; none on the stage. */
  close: { who: string; side: 'mid' | 'left' | 'right'; cut?: Cut }[];
}

/** How long a figure fills the window before the picture goes back to the stage, in a line at least `CLOSE_MORE` longer (s): nothing is held
 *  still for long, and a long line is acted. A boss coming on stays a little longer; one who is heard but not on the stage stays throughout. */
export const CLOSE_S = 2.5;
export const LOOM_S = 3.3;
export const CLOSE_MORE = 1.4;
export function keepsClose(angle: Angle | undefined, onStage: boolean, t: number, len: number): boolean {
  const most = angle === 'low' || angle === 'dutch' || angle === 'extreme' ? LOOM_S : CLOSE_S;
  return !onStage || len < most + CLOSE_MORE || t < most;
}

/** Where a talk is seen from, `t` s into the `beat`th line of its shot: the stage first; then whoever speaks, alone, from their painting (whole,
 *  from the waist, the face); the pair again. No line is one picture from end to end, and no two lines running begin alike. */
export type Seat = 'stage' | 'pair' | Cut;
const LINES: readonly (readonly [Seat, Seat, Seat])[] = [['stage', 'waist', 'face'], ['whole', 'face', 'pair'], ['waist', 'pair', 'face'], ['face', 'whole', 'pair']];
export function seatOf(beat: number, t: number, len: number): Seat {
  const row = beat === 0 ? LINES[0] : LINES[1 + ((beat - 1) % 3)];
  const turn = row[0] === 'stage' ? 2.2 : CLOSE_S;
  if (len < turn + CLOSE_MORE || t < turn) return row[0];
  return len < turn + 3 + CLOSE_MORE || t < turn + 3 ? row[1] : row[2];
}
/** One who fills the picture alone, line after line or in a shot of their own: seen nearer as the time goes. */
export function cutOf(first: Cut, t: number, len: number): Cut {
  if (len < CLOSE_S + CLOSE_MORE || t < CLOSE_S) return first;
  const next: Cut = first === 'face' ? 'waist' : 'face';
  return len < CLOSE_S + 3 + CLOSE_MORE || t < CLOSE_S + 3 ? next : 'whole';
}

/** How a shot is framed at a line of it. `shown`: the actors on the stage now, by id; `paints`: whether an actor has a painting. */
export function framingOf(scene: Scene, s: Shot, beat: number, shown: readonly string[], home: (id: string) => number, paints: (id: string) => boolean): Framing {
  const angle: Angle = s.angle ?? 'wide';
  const line = s.lines?.[beat];
  const speaker = line && line.who !== 'narrator' && scene.cast[line.who] ? line.who : undefined;
  const on = s.cam.on;
  const subject = s.subject && scene.cast[s.subject] ? s.subject : speaker ?? (typeof on === 'string' && scene.cast[on] ? on : undefined);
  // (someone heard who is not on the stage: a quest's giver, whose picture is a painting alone)
  const offstage = speaker && !shown.includes(speaker) && paints(speaker) ? speaker : undefined;
  if (offstage) return { ...wide(shown.map(home)), close: [{ who: offstage, side: 'mid' }] };
  if (subject && CLOSE.has(angle) && paints(subject)) {
    // (over a shoulder: the one listening stands near at the picture's edge:
    //  one of those the camera is on, else whoever stands nearest)
    const near = shown.filter((id) => id !== subject && paints(id)).sort((a, b) => Math.abs(home(a) - home(subject)) - Math.abs(home(b) - home(subject)));
    const other = angle === 'ots' ? near.find((id) => Array.isArray(on) && on.includes(id)) ?? near[0] : undefined;
    const close = other ? [{ who: other, side: 'left' as const }, { who: subject, side: 'right' as const }] : [{ who: subject, side: 'mid' as const }];
    return { ...wide(shown.map(home)), close };
  }
  const group = (Array.isArray(on) ? on.filter((id) => shown.includes(id)) : []).concat(subject && !Array.isArray(on) ? [subject] : []);
  if (group.length && (angle === 'medium' || angle === 'two' || CLOSE.has(angle))) {
    const xs = group.map(home);
    const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    return { x: mid, span: Math.max(110, (Math.max(...xs) - Math.min(...xs)) * 1.9), h: group.length > 1 ? 0.33 : 0.4, close: [], only: [...new Set(group)] };
  }
  return wide(shown.map(home), s.cam.x);
}

function wide(xs: readonly number[], at?: number): Framing {
  if (!xs.length) return { x: at ?? 288, span: 320, h: 0.24, close: [] };
  const lo = Math.min(...xs);
  const hi = Math.max(...xs);
  // (the more on the stage, the smaller they stand, so that glass shows between them)
  const h = Math.max(0.17, Math.min(0.3, 0.78 / (xs.length * 1.25 + 0.6)));
  return { x: (lo + hi) / 2, span: Math.max(130, (hi - lo) * 1.45), h, close: [] };
}

/** How far each figure is moved along so that no two overlap (px): those on the picture are pushed apart until each has its own width (`l` to
 *  its left, `r` to its right) and `gap` of light beside it, and the group is then slid back inside the picture. Those outside it are left alone. */
export function spread(figs: readonly { x: number; l: number; r: number }[], w: number, gap = 0): number[] {
  const on = figs.map((f, i) => ({ ...f, i, at: f.x })).filter((f) => f.x > -f.r && f.x < w + f.l).sort((a, b) => a.x - b.x);
  for (let pass = 0; pass < 90; pass++)
    for (let k = 1; k < on.length; k++) {
      const over = on[k - 1].r + on[k].l + gap - (on[k].at - on[k - 1].at);
      if (over <= 0) continue;
      on[k - 1].at -= over / 2;
      on[k].at += over / 2;
    }
  const out = figs.map(() => 0);
  if (!on.length) return out;
  const lo = Math.min(...on.map((f) => f.at - f.l));
  const hi = Math.max(...on.map((f) => f.at + f.r));
  const slide = hi - lo > w ? w / 2 - (lo + hi) / 2 : lo < 0 ? -lo : hi > w ? w - hi : 0;
  for (const f of on) out[f.i] = f.at - f.x + slide;
  return out;
}

/* ------------------------------------------------------------ the acting */

export type Row = 'idle' | 'walk' | 'attack' | 'attack2' | 'hurt' | 'dead';
/** Where a figure is in a row of its sheet: between frame `a` and frame `b`, `u` of the way (the paper morphs from one to the next). */
export interface Acting {
  row: Row;
  a: number;
  b: number;
  u: number;
}
/** How long a frame of each row holds (s). */
export const FRAME_S: Readonly<Record<Row, number>> = { idle: 0.46, walk: 0.115, attack: 0.15, attack2: 0.17, hurt: 0.16, dead: 0.17 };
/** The share of a frame's time in which it turns into the next (the rest it holds, as a puppet's pose does). */
const MORPH = 0.7;

/** The row a pose is played from, among those the sheet has. */
export function rowOf(a: Pick<ActorNow, 'pose' | 'walking'>, has: (r: Row) => boolean): Row {
  const first = (...rs: Row[]): Row => rs.find(has) ?? 'idle';
  if (a.walking) return first('walk');
  switch (a.pose) {
    case 'strike':
      return first('attack', 'attack2');
    case 'cast':
      return first('attack2', 'attack');
    case 'hurt':
      return first('hurt');
    case 'down':
      return first('dead', 'hurt');
    default:
      return 'idle';
  }
}

/** The frame of a row `t` seconds after its pose began, of `n`. Walks and idles go round; a fall stays down; a blow is drawn back slowly,
 *  lands quickly, is held and settles; a figure hurt recoils and holds. */
export function actingAt(row: Row, t: number, n: number, still = false): Acting {
  if (n <= 1) return { row, a: 0, b: 0, u: 0 };
  const at = (f: number, loop: boolean): Acting => {
    const i = Math.floor(f);
    const u = Math.max(0, (f - i - (1 - MORPH)) / MORPH);
    const wrap = (k: number): number => (loop ? ((k % n) + n) % n : Math.min(n - 1, Math.max(0, k)));
    return { row, a: wrap(i), b: wrap(i + 1), u: u * u * (3 - 2 * u) };
  };
  if (still) return at(row === 'dead' ? n - 1 : row === 'attack' || row === 'attack2' ? Math.floor(n / 2) : 0, false);
  const s = FRAME_S[row];
  if (row === 'idle' || row === 'walk') return at(t / s, true);
  if (row === 'attack' || row === 'attack2') {
    // (the first frame is the drawing back: it takes three times as long)
    const back = s * 3;
    return at(t < back ? (t / back) * 1 : 1 + (t - back) / s, false);
  }
  return at(t / s, false);
}

/** What an actor does of its own while the script has it only stand: the one speaking steps up to the one it speaks to, raises what it carries
 *  and lowers it, and steps back; a shout is a blow at the air. `step`: how far along (0 to 1 of a pace), walking or not; `raise`: how far into its
 *  first blow it is (0 to 1 of the drawing back, and past it for a shout: seconds from the blow's start). */
export interface Gesture {
  step: number;
  walking: boolean;
  raise: number;
  blow: number;
}
/** One pace forward, in stage px, and how long it takes (s). */
export const PACE = 20;
export const PACE_S = 0.9;
export function gestureAt(t: number, len: number, tone: 'shout' | 'whisper' | undefined): Gesture {
  const out: Gesture = { step: 0, walking: false, raise: 0, blow: -1 };
  if (tone === 'shout') {
    out.step = Math.min(1, t / 0.5);
    out.walking = t < 0.5;
    if (t >= 0.5) out.blow = (t - 0.5) % 2.6;
    return out;
  }
  const back = len - PACE_S - 0.2;
  out.step = t < PACE_S ? t / PACE_S : len > 4.5 && t > back ? Math.max(0, 1 - (t - back) / PACE_S) : 1;
  out.walking = t < PACE_S || (len > 4.5 && t > back && t < back + PACE_S);
  // (the arm goes up as they come to what they are saying, and again in a long line)
  const u = ((t - PACE_S - 0.1) % 2.9) / 2.9;
  if (t > PACE_S + 0.1 && !out.walking) out.raise = (tone === 'whisper' ? 0.4 : 1) * Math.max(0, Math.min(1, u / 0.2, (0.72 - u) / 0.22));
  return out;
}

/** Those already on the stage as a film opens walk on to their places as its window is lit: how far off they still are (stage px), 0 once there. */
export const OPEN_S = 2.4;
export const OPEN_PX = 170;
export function opening(shot: number, t: number, len = 9): number {
  // (a short first shot is walked on to quicker, so they are seen in it)
  const s = Math.min(OPEN_S, len * 0.55);
  return shot > 0 || t >= s ? 0 : OPEN_PX * (1 - t / s);
}

/** How long a pose from `row` of `n` frames takes to play once (s), and what follows it: a blow or a cast goes back to standing. */
export const playsFor = (row: Row, n: number): number => (row === 'attack' || row === 'attack2' ? FRAME_S[row] * (n + 2) + 0.7 : Infinity);

/** A puppet's turn: it goes edge on and comes round (its width's share, 1 to -1, `t` s after it began to turn). */
export const TURN_S = 0.28;
export function turnAt(t: number): number {
  const u = Math.min(1, Math.max(0, t / TURN_S));
  return -Math.cos(Math.PI * u);
}

const over = (u: number): number => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
/** A close figure's coming up into the window, and going: 0 out of sight, 1 in place (past the mark and back, as a puppet pushed up is). */
export const RISE_S = 0.5;
export const SINK_S = 0.26;
export const riseAt = (t: number): number => (t <= 0 ? 0 : t >= RISE_S ? 1 : over(t / RISE_S));
export const sinkAt = (t: number): number => (t <= 0 ? 1 : t >= SINK_S ? 0 : 1 - (t / SINK_S) ** 2);

/** A close figure's body, `t` s into its line: it breathes, leans into what it says, throws itself into a shout, shrinks to a whisper; and what
 *  the script has it do (a blow, a cast, a hurt), done with the whole body. `bend` leans the top over (a share of its height), `lift` raises it. */
export interface Body {
  bend: number;
  lift: number;
  grow: number;
  rot: number;
}
export function bodyAt(t: number, clock: number, speaking: boolean, tone: 'shout' | 'whisper' | undefined, pose: Pose, poseT: number, seed: number, still = false): Body {
  if (still) return { bend: 0, lift: 0, grow: tone === 'shout' ? 1.05 : 1, rot: 0 };
  const breath = Math.sin(clock * 1.5 + seed);
  let bend = 0.03 * Math.sin(clock * 0.9 + seed * 2);
  let lift = 0.009 * breath;
  let grow = 1 + 0.008 * breath;
  let rot = 0;
  const pulse = (at: number, len: number, x: number): number => (x < at || x > at + len ? 0 : Math.sin(((x - at) / len) * Math.PI));
  if (speaking) {
    // (a nod as they begin, and little ones as they go on)
    bend += 0.08 * pulse(0, 0.7, t) + 0.035 * Math.max(0, Math.sin(clock * 4.2 + seed)) * (t < 2.4 ? 1 : 0.4);
    if (tone === 'shout') {
      const k = Math.min(1, t / 0.16);
      grow += 0.07 * k;
      bend += 0.05 * k;
      rot += 0.012 * Math.sin(clock * 26) * Math.max(0, 1 - t / 0.9);
    }
    if (tone === 'whisper') {
      const k = Math.min(1, t / 0.5);
      grow -= 0.03 * k;
      lift -= 0.02 * k;
      bend += 0.05 * k;
    }
  }
  if (pose === 'strike') {
    // (drawn back, then thrown forward past the mark, and settling)
    const u = poseT;
    const w = u < 0.32 ? -(u / 0.32) : u < 0.46 ? -1 + ((u - 0.32) / 0.14) * 2.5 : 1.5 * Math.exp(-(u - 0.46) * 3);
    bend += 0.09 * w;
    rot += 0.06 * w;
  } else if (pose === 'cast') {
    const k = Math.min(1, poseT / 0.6);
    lift += 0.045 * (1 - (1 - k) ** 3);
    grow += 0.03 * k + 0.006 * Math.sin(clock * 9) * k;
  } else if (pose === 'hurt') {
    const k = Math.exp(-poseT * 2.2);
    bend -= 0.12 * k;
    rot -= 0.05 * k;
    lift -= 0.02;
  } else if (pose === 'down') {
    const k = Math.min(1, poseT / 0.9);
    bend += 0.2 * k * k;
    lift -= 0.3 * k * k;
  }
  return { bend, lift, grow, rot };
}

/** An Eidolon spoken of, or a letter: its shadow stands in the window behind those who speak, for as long as the line does. */
const TOLD = ['askel', 'nivra', 'gorm', 'voltara', 'aurelan', 'vaelkhar'] as const;
export const toldOf = (text: string | undefined): string | null => {
  const said = text?.toLowerCase() ?? '';
  // (a letter spoken of is seen too, its lines being written)
  if (/\b(wrote|letter)\b/.test(said)) return 'letter';
  const id = TOLD.find((n) => new RegExp(`\\b${n}\\b`).test(said));
  return id ? `eidolon:${id}` : null;
};

/** How some are cut otherwise than the rest. `from`: another picture of them in the game, where the painting has its own ground (the Mythics': their
 *  figures for the Crown Terrace). `whole`: read by its whole outline and no nearer. `side`: a head on a long neck, which comes in
 *  from the picture's side. `fill`: how broad it stands at most (the picture's widths). `hand`: painted all in small detail, and opened only where a hand has
 *  drawn it (`shadowHand.ts`). `over` and `bias` as in `Cut`. */
export interface OwnCut {
  from?: string;
  whole?: boolean;
  side?: boolean;
  fill?: number;
  hand?: boolean;
  over?: number;
  bias?: number;
}
const HAND: OwnCut = { hand: true, over: 0, bias: 0.45 };
/** The Eidolons, cut for their call films (`tools/shadow-scenes/eidolons.py`): what is white in them is open, and nothing else. */
const FILM = (id: string): OwnCut => ({ from: `ui/shadow/eid-${id}.webp`, over: 0, bias: 0.45 });
const TERRACE = (id: string): OwnCut => ({ from: `ui/crown-terrace/hero-${id}.webp` });
export const CUTS: Readonly<Record<string, OwnCut>> = {
  vael: TERRACE('vael'), astrax: TERRACE('astrax'), ilyra: TERRACE('ilyra'), orrun: TERRACE('orrun'), nyxara: TERRACE('nyxara'),
  'eidolon:nivra': { ...FILM('nivra'), side: true, fill: 0.92 }, 'eidolon:vaelkhar': { ...FILM('vaelkhar'), fill: 1 }, 'eidolon:voltara': FILM('voltara'), 'eidolon:gorm': { ...FILM('gorm'), whole: true }, 'eidolon:aurelan': { ...FILM('aurelan'), whole: true },
  'hero:barbarian': HAND, 'hero:siegeBot': { ...HAND, whole: true }, 'hero:juggernaut': HAND,
};
export const ownCut = (key: string): OwnCut | undefined => CUTS[key] ?? CUTS[key.replace(/^(hero|awake):/, '')];

/* ------------------------------------------------------------ the light */

/** The light behind the glass over a shot: `reveal` (how far it has reached, in the picture's heights: the first panes to light are the ones
 *  nearest it), `gain` (its strength), `dead` (the share of panes gone dark), `ring` (a ring of light running out over the panes, in heights;
 *  below 0 none) and `white` (the burst itself). */
export interface Light {
  reveal: number;
  gain: number;
  dead: number;
  ring: number;
  white: number;
}
/** How long the light takes to reach every pane when a window is lit (s). */
export const KINDLE_S = 1.5;
export function lightAt(o: { sinceLand: number; shotT: number; left: number; fx: readonly string[]; shout: number; burst: number; clock: number; last: boolean; still: boolean }): Light {
  const kindle = o.still ? 1 : Math.min(1, o.sinceLand / KINDLE_S);
  let gain = 1 + (o.still ? 0 : 0.05 * Math.sin(o.clock * 2.1) + 0.03 * Math.sin(o.clock * 5.3));
  if (o.fx.includes('darken')) gain *= 0.72;
  if (o.fx.includes('glow')) gain *= 1.22;
  if (!o.still && o.shout >= 0 && o.shout < 1.2) gain *= 1 + 0.35 * Math.exp(-o.shout * 4);
  if (o.last && o.left < 0.9) gain *= Math.max(0, o.left / 0.9);
  const lit = o.burst >= 0 && o.burst < 1.3 && !o.still;
  return { reveal: kindle * kindle * 1.9, gain, dead: o.fx.includes('darken') ? 0.3 : 0, ring: lit ? o.burst * 1.5 : -1, white: lit ? Math.max(0, 1 - o.burst / 0.35) * 0.55 : 0 };
}

/** How long an actor has held the pose it is in (s): from the act that put it there, in this shot or (the fallen) an earlier one. */
export function poseSince(scene: Scene, c: { shot: number; shotT: number }, who: string, startOf: (s: Shot, line: number) => number): number {
  for (const a of [...(scene.shots[c.shot]?.acts ?? [])].reverse()) {
    if (a.who !== who || !('pose' in a)) continue;
    const at = a.line ? startOf(scene.shots[c.shot], a.line) : 0;
    if (c.shotT >= at) return c.shotT - at;
  }
  return 60;
}

/** How long since the light burst in this shot (a flash, a smash cut, or a figure awakening), or below 0 where it has not. */
export function burstOf(s: Shot, shotT: number, startOf: (line: number) => number): number {
  const looks = (s.acts ?? []).filter((a) => 'look' in a && s.fx?.includes('flash')).map((a) => shotT - (a.line ? startOf(a.line) : 0)).filter((t) => t >= 0);
  if (looks.length) return Math.min(...looks);
  return s.fx?.includes('flash') || s.cut === 'smash' || s.cut === 'flash' ? shotT : -1;
}

/** Where a hero's head is in its painting, where a weapon, a wing or a pennon stands higher: its middle across and its top (shares), set by eye. */
export const HEADS: Readonly<Record<string, readonly [number, number]>> = {
  karasu: [0.8, 0.24], dreadPirate: [0.5, 0.2], barbarian: [0.61, 0.09], warlock: [0.59, 0.17], siegeBot: [0.44, 0.23], lancer: [0.48, 0.15], rifleBot: [0.37, 0.17],
  yamabushi: [0.76, 0.12], reaper: [0.56, 0.19], juggernaut: [0.51, 0.2],
};
/** The same for the awakened pictures, which hold their weapons higher still. */
export const AWAKE_HEADS: Readonly<Record<string, readonly [number, number]>> = {
  peasant: [0.43, 0.12], lightningMage: [0.55, 0.14], druid: [0.5, 0.1], tyrant: [0.55, 0.22], bloodGargoyle: [0.52, 0.17], warlock: [0.56, 0.11], sage: [0.49, 0.08],
  bellWarden: [0.47, 0.11], reaper: [0.62, 0.28], wolfBard: [0.56, 0], plagueDoctor: [0.45, 0.08], falconer: [0.55, 0.1], kraken: [0.45, 0],
  samuraiCommander: [0.52, 0.2], yamabushi: [0.62, 0.01], wizard: [0.47, 0.06], kunoichi: [0.55, 0.01], archer: [0.51, 0.1],
};
/** The head set by eye for a painting (`hero:knight`, `awake:knight`), if it has one. */
export function headOf(key: string): readonly [number, number] | undefined {
  const [kind, id] = key.split(':');
  return kind === 'hero' ? HEADS[id] : kind === 'awake' ? AWAKE_HEADS[id] : undefined;
}

/** Where a foe's eyes are in its painting (shares across and down it, and how large), set by eye; and their colour where it is not fire's. */
export const EYE_COL: RGB = [1, 0.42, 0.1];
export const EYES: Readonly<Record<string, { at: readonly (readonly [number, number, number?])[]; col?: RGB }>> = {
  alphaWolf: { at: [[0.375, 0.045]] },
  boarKing: { at: [[0.48, 0.109]] },
  boneCaptain: { at: [[0.514, 0.185], [0.558, 0.185]] },
  clanOgre: { at: [[0.552, 0.144], [0.601, 0.146]] },
  demonLord: { at: [[0.571, 0.118], [0.605, 0.122]] },
  devilLeader: { at: [[0.554, 0.098], [0.587, 0.102]] },
  eliteGorrak: { at: [[0.427, 0.071], [0.473, 0.066]] },
  forestBoss1: { at: [[0.62, 0.173]], col: [0.4, 1, 0.25] },
  forestBoss3: { at: [[0.495, 0.114], [0.528, 0.115]], col: [0.5, 1, 0.3] },
  forgeTitan: { at: [[0.566, 0.152], [0.633, 0.159]] },
  gorgonQueen: { at: [[0.504, 0.104], [0.547, 0.098]], col: [0.6, 1, 0.3] },
  groveSatyr1: { at: [[0.508, 0.093], [0.552, 0.113]], col: [0.6, 1, 0.35] },
  hellImp: { at: [[0.548, 0.13], [0.616, 0.144]], col: [1, 0.7, 0.15] },
  hornedOgre: { at: [[0.601, 0.108], [0.636, 0.108]] },
  lichKing: { at: [[0.547, 0.106], [0.576, 0.108]], col: [0.3, 0.75, 1] },
  mazeMino1: { at: [[0.505, 0.112], [0.569, 0.124]] },
  minotaurChampion: { at: [[0.474, 0.111]] },
  nineTails: { at: [[0.565, 0.183], [0.602, 0.181]] },
  oniKing: { at: [[0.619, 0.127], [0.656, 0.131]] },
  orcChieftain: { at: [[0.527, 0.216], [0.555, 0.217]] },
  orcGrunt: { at: [[0.523, 0.067], [0.583, 0.054]] },
  orcWarlord: { at: [[0.496, 0.097], [0.539, 0.095]] },
  sapphireColossus: { at: [[0.4, 0.136]], col: [0.25, 0.55, 1] },
  shamanKing: { at: [[0.528, 0.145], [0.567, 0.145]], col: [0.5, 1, 0.3] },
  skeleton: { at: [[0.545, 0.057], [0.593, 0.065]], col: [0.2, 0.55, 1] },
  stoneGolem: { at: [[0.576, 0.099], [0.643, 0.108]] },
  wolfWhite: { at: [[0.239, 0.151]], col: [1, 0.75, 0.2] },
  yokaiFox: { at: [[0.402, 0.109], [0.447, 0.1]] },
};
