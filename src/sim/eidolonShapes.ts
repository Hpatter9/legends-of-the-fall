// EIDOLON-EPIC (docs/notes/eidolon-epic.md): each Eidolon's strike given its own shape. The owner redid the six calls so each performs
// its attack on the field, and the shape it draws now says who is struck and how hard:
//
// - Askel breathes a cone of fire from the side of the field: the foes in it take the strike in full, those outside it a share.
// - Aurelan's column of light falls on the foes' middle and spreads: the nearer its centre, the harder the blow.
// - Nivra slaps the ground among the foes: an ice wave runs out (a first, lighter hit), then she dives through the ring of ice it
//   raised and shatters it (a second hit, on those inside the ring only).
// - Voltara's four pylons cage the foes' middle and the whole cage discharges at once: those inside in full, a stray arc outside.
// - Gorm's hammer cracks a fault line through the foes and stone pillars burst up along it: those on the line are struck harder and
//   launched (out of the fight a moment); the quake shakes the rest.
// - Vaelkhar's chains pin every foe to its tile before the black fire: the strike as before, and those left standing held a moment.
//
// - Duchess (the seventh, DUCHESS-EIDOLON) runs one long lane through the whole field with all the heroes have lost on her horns: the more it
//   was, the harder the blow, up to a cap; her flanks catch those outside the lane.
//
// Each shape is a multiplier on the strike's old share of full health (`SHARE` in `eidolons.ts`), worked out from where the foes stand
// as the horn is blown (their middle, the side of the field, a line), so the page draws the same shape the sim struck. A strike may have
// more than one hit (Nivra's two): the first lands at once, the next on the tick after (the page lets one tick through for each).
// Nothing here draws from the fight's streams: the shape is fixed by the board. Behind `EIDOLON_SHAPES`: off, every foe takes the old
// share in one hit, as before.
//
// The multipliers were set by `tools/eidolon-epic/power.ts` so each Eidolon's strike over many fights is about as strong as it was.
//
// Pure rules: no Pixi, no DOM, no randomness.

import type { Battle, Unit } from './battle';
import { tileAt } from './board';

/** The switch: on in the game. Off, the strike is the old one (every foe, one share, one hit), for the tools to measure against. */
export const EIDOLON_SHAPES = { on: true };

/** The shapes' numbers. */
export const SHAPE = {
  /** Askel: the cone's half-angle (degrees) and what a foe outside it takes. */
  CONE_HALF: 35,
  CONE_OUT: 0.6,
  /** Aurelan: the column's heart (tiles) and what it strikes there, how fast it falls off a tile further out, never below `COLUMN_MIN`. */
  COLUMN_HEART: 2,
  COLUMN_CORE: 1.1,
  COLUMN_FALL: 0.08,
  COLUMN_MIN: 0.7,
  /** Nivra: the ring's reach (tiles out in each direction), the wave's share inside and outside it, the shatter's inside. */
  RING: 5,
  WAVE_IN: 0.45,
  WAVE_OUT: 0.3,
  SHATTER: 0.6,
  /** Voltara: the cage's widest (tiles), what those inside and outside take. */
  CAGE_MAX: 6,
  CAGE_IN: 1,
  CAGE_OUT: 0.55,
  /** Gorm: how near the fault line a foe must stand (tiles) to be on it, what it takes, how long it is launched; the quake's share. */
  LINE_REACH: 1,
  LINE_IN: 1.1,
  LAUNCH_MS: 1200,
  QUAKE: 0.75,
  /** Vaelkhar: how long the chains hold a foe left standing. */
  HOLD_MS: 1500,
  /** EIDOLON-EPIC 3: Vaelkhar's chains drag every foe down into the dark (`DRAG` of the strike); those that live through it are spat back
   *  out and take `SPIT` more as they crash to the ground: a second hit, on survivors only. */
  DRAG: 0.78,
  SPIT: 0.25,
  /** Duchess (DUCHESS-EIDOLON): she runs a lane this many tiles to each side of its middle, up the whole field. In it a foe takes `CARRY_LEAST`
   *  when the heroes are whole, rising with the share of their health they have lost, to `CARRY_MOST` once `CARRY_FULL` of it is gone: the cap, so being
   *  hurt further, or on purpose, wins nothing more. A foe her flanks catch, outside the lane, takes `LANE_OUT` of that. */
  LANE_HALF: 1,
  LANE_OUT: 0.7,
  CARRY_LEAST: 1,
  CARRY_MOST: 1.2,
  CARRY_FULL: 0.6,
};

/** Where the page aims a shaped strike from (EIDOLON-EPIC): Askel's cone's apex (board tiles, kept to two places) and its direction
 *  (radians in the board's u, v); Aurelan's column and Nivra's slap: the tile they fall on (`dir` 0). The page works it out from the side of the screen he stands on, which the sim cannot know (a board
 *  may be turned and is seen from a corner); it rides in the order and the log, so a fight replays it. Without one, `askelApex`. */
export interface EidolonAim {
  u: number;
  v: number;
  dir: number;
}
/** An aim as it is kept: two places for the apex, four for the direction. */
export const keptAim = (a: EidolonAim): EidolonAim => ({ u: Math.round(a.u * 100) / 100, v: Math.round(a.v * 100) / 100, dir: Math.round(a.dir * 10000) / 10000 });

/** A point on the board (tiles; may lie off it, as a side or a pylon does). */
export interface Pt {
  u: number;
  v: number;
}

/** One hit of a strike: each foe struck (its id) and its multiplier on the strike's share. */
export interface ShapeHit {
  foes: { id: number; mult: number }[];
}

/** A strike's shape: its hits, what it holds afterwards (a foe's id, ms), and where it lies, for the page to draw. */
export interface StrikeShape {
  id: string;
  hits: ShapeHit[];
  /** Foes held after the last hit (launched by a pillar, pinned by chains), and for how long. */
  holds: { id: number; ms: number }[];
  /** The foes' middle as the horn was blown. */
  mid: Pt;
  /** Askel: the cone's apex (on the side of the field he blasts from) and its direction (radians, in the board's u, v). */
  apex?: Pt;
  dir?: number;
  half?: number;
  /** Aurelan's column, Nivra's slap: the centre. Nivra's ring reach. */
  centre?: Pt;
  ring?: number;
  /** Voltara's cage (tiles, its corners are the pylons). */
  cage?: { u0: number; v0: number; u1: number; v1: number };
  /** Gorm: where he stands and the fault line's direction (a unit step in u, v), the foes on it in the order the pillars reach them. */
  from?: Pt;
  step?: Pt;
  line?: number[];
  /** Duchess: the lane's middle column, and how hard what she carries strikes in it (`carryMult`). */
  lane?: { u: number; mult: number };
  /** Every foe struck, nearest the source first (the order the page shows the blow travelling in). */
  order: number[];
}

const living = (b: Battle): Unit[] => b.units.filter((x) => x.alive && x.side === 'foe').sort((x, y) => x.id - y.id);

/** The foes' middle (their tiles' mean). */
export function foeMiddle(foes: readonly Unit[], b: Battle): Pt {
  if (!foes.length) return { u: (b.board.w - 1) / 2, v: (b.board.d - 1) / 4 };
  return { u: foes.reduce((a, f) => a + f.u, 0) / foes.length, v: foes.reduce((a, f) => a + f.v, 0) / foes.length };
}

/** The foe standing nearest a point (ties to the lower id), or the point itself when there is none. */
function nearestTo(foes: readonly Unit[], p: Pt): Pt {
  let best: Unit | undefined;
  let bd = Infinity;
  for (const f of foes) {
    const d = (f.u - p.u) ** 2 + (f.v - p.v) ** 2;
    if (d < bd - 1e-9) {
      bd = d;
      best = f;
    }
  }
  return best ? { u: best.u, v: best.v } : p;
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.u - b.u, a.v - b.v);
const round3 = (x: number) => Math.round(x * 1000) / 1000;

/** Aurelan's column: full strength and more at its heart (`COLUMN_CORE` within `COLUMN_HEART` tiles), falling off past it a tile at
 *  a time, never below `COLUMN_MIN`. */
export const columnMult = (r: number): number => Math.max(SHAPE.COLUMN_MIN, SHAPE.COLUMN_CORE - SHAPE.COLUMN_FALL * Math.max(0, r - SHAPE.COLUMN_HEART));

/** Askel's cone from a side of the field: whether a foe stands in it. */
export function inCone(apex: Pt, dir: number, halfDeg: number, p: Pt): boolean {
  const a = Math.atan2(p.v - apex.v, p.u - apex.u);
  let d = Math.abs(a - dir) % (Math.PI * 2);
  if (d > Math.PI) d = Math.PI * 2 - d;
  return d <= (halfDeg * Math.PI) / 180 + 1e-9;
}

/** The ground Askel's torrent scorches: the board's tiles in his cone within two tiles of a foe struck (never the cone's far reach over
 *  the heroes' ground), nearest him first. The page lays the scorch there and the sim his burn. */
export function coneGround(b: Battle, apex: Pt, dir: number, half: number, foes: readonly Pt[]): { u: number; v: number }[] {
  const out: { u: number; v: number }[] = [];
  for (let v = 0; v < b.board.d; v++)
    for (let u = 0; u < b.board.w; u++) {
      if (!tileAt(b.board, u, v)) continue;
      if (!foes.some((f) => Math.max(Math.abs(f.u - u), Math.abs(f.v - v)) <= 2)) continue;
      if (inCone(apex, dir, half, { u, v })) out.push({ u, v });
    }
  return out.sort((p, q) => dist(p, apex) - dist(q, apex) || p.v - q.v || p.u - q.u);
}

/** Where the burn's 3x3 patches are centred on the scorched ground: nearest him first, each where it overlaps none laid before (as the
 *  old burn's patches lay edge to edge: a foe stands in one at a time). */
export function burnCentres(tiles: readonly { u: number; v: number }[]): { u: number; v: number }[] {
  const out: { u: number; v: number }[] = [];
  for (const t of tiles) if (!out.some((c) => Math.abs(c.u - t.u) <= 2 && Math.abs(c.v - t.v) <= 2)) out.push(t);
  return out;
}

/** Where Askel blasts from: just off the left or the right side of the field (u), on the foes' middle row; the side whose cone holds
 *  more foes, the left on a tie. */
export function askelApex(b: Battle, foes: readonly Unit[], mid: Pt): { apex: Pt; dir: number } {
  const sides = [
    { apex: { u: -1.5, v: mid.v }, dir: 0 },
    { apex: { u: b.board.w + 0.5, v: mid.v }, dir: Math.PI },
  ];
  const count = (s: (typeof sides)[number]) => foes.filter((f) => inCone(s.apex, s.dir, SHAPE.CONE_HALF, f)).length;
  return count(sides[1]) > count(sides[0]) ? sides[1] : sides[0];
}

/** The eight ways a fault line may run (a unit step). */
const WAYS: readonly Pt[] = [
  { u: 0, v: -1 },
  { u: 1, v: -1 },
  { u: 1, v: 0 },
  { u: 1, v: 1 },
  { u: 0, v: 1 },
  { u: -1, v: 1 },
  { u: -1, v: 0 },
  { u: -1, v: -1 },
].map((p) => {
  const k = Math.hypot(p.u, p.v);
  return { u: p.u / k, v: p.v / k };
});

/** How far a point lies from a line through `from` along the unit step `s`, and how far along it (negative: behind). */
function alongLine(from: Pt, s: Pt, p: Pt): { off: number; along: number } {
  const du = p.u - from.u;
  const dv = p.v - from.v;
  return { along: du * s.u + dv * s.v, off: Math.abs(du * s.v - dv * s.u) };
}

/** Gorm's fault line: he stands a tile in front of the foes' middle, towards the heroes (more v), and the line runs from him the way
 *  (of eight) that puts the most foes on it, straight up the field on a tie. */
export function gormLine(b: Battle, foes: readonly Unit[], mid: Pt): { from: Pt; step: Pt; on: Unit[] } {
  const maxV = foes.length ? Math.max(...foes.map((f) => f.v)) : mid.v;
  const from = { u: Math.round(mid.u), v: Math.min(b.board.d - 1, maxV + 1.5) };
  let best = { step: WAYS[0], on: [] as Unit[] };
  for (const s of WAYS) {
    const on = foes.filter((f) => {
      const l = alongLine(from, s, f);
      return l.along > 0 && l.off <= SHAPE.LINE_REACH + 1e-9;
    });
    if (on.length > best.on.length) best = { step: s, on };
  }
  best.on.sort((x, y) => alongLine(from, best.step, x).along - alongLine(from, best.step, y).along || x.id - y.id);
  return { from, ...best };
}

/** Voltara's cage: a box round the foes' middle, as wide as they spread and never wider than `CAGE_MAX`. */
export function voltaraCage(foes: readonly Unit[], mid: Pt): { u0: number; v0: number; u1: number; v1: number } {
  const half = SHAPE.CAGE_MAX / 2;
  const us = foes.map((f) => f.u);
  const vs = foes.map((f) => f.v);
  const lo = (xs: number[], m: number) => Math.max(m - half, Math.min(...xs, m) - 0.5);
  const hi = (xs: number[], m: number) => Math.min(m + half, Math.max(...xs, m) + 0.5);
  return { u0: lo(us, mid.u), v0: lo(vs, mid.v), u1: hi(us, mid.u), v1: hi(vs, mid.v) };
}
const inBox = (c: { u0: number; v0: number; u1: number; v1: number }, p: Pt) => p.u >= c.u0 - 1e-9 && p.u <= c.u1 + 1e-9 && p.v >= c.v0 - 1e-9 && p.v <= c.v1 + 1e-9;

/** Duchess: how hard a foe in her lane is struck, by the share of their health the heroes have lost. */
export const carryMult = (lost: number): number =>
  SHAPE.CARRY_LEAST + (SHAPE.CARRY_MOST - SHAPE.CARRY_LEAST) * Math.min(1, Math.max(0, lost) / SHAPE.CARRY_FULL);

/** Duchess's lane: the column, wide as she is, with the most foes in it (ties to the one nearest their middle, then the lower). */
export function duchessLane(b: Battle, foes: readonly Unit[], mid: Pt): number {
  let best = Math.round(mid.u);
  let key = [-1, 0];
  for (let u = SHAPE.LANE_HALF; u < b.board.w - SHAPE.LANE_HALF; u++) {
    const k = [foes.filter((f) => Math.abs(f.u - u) <= SHAPE.LANE_HALF).length, -Math.abs(u - mid.u)];
    if (k[0] > key[0] || (k[0] === key[0] && k[1] > key[1] + 1e-9)) [best, key] = [u, k];
  }
  return best;
}

/** The shape of an Eidolon's strike on the foes standing now. `lost`: the share of their health the heroes have lost (Duchess's alone reads it). */
export function strikeShape(b: Battle, id: string, aim?: EidolonAim, lost = 0): StrikeShape {
  const foes = living(b);
  const mid = foeMiddle(foes, b);
  const all = (mult: (f: Unit) => number): ShapeHit => ({ foes: foes.map((f) => ({ id: f.id, mult: round3(mult(f)) })) });
  const byDist = (p: Pt) => [...foes].sort((x, y) => dist(x, p) - dist(y, p) || x.id - y.id).map((f) => f.id);
  switch (id) {
    case 'askel': {
      const { apex, dir } = aim ? { apex: { u: aim.u, v: aim.v }, dir: aim.dir } : askelApex(b, foes, mid);
      return {
        id, mid, apex, dir, half: SHAPE.CONE_HALF, holds: [], order: byDist(apex),
        hits: [all((f) => (inCone(apex, dir, SHAPE.CONE_HALF, f) ? 1 : SHAPE.CONE_OUT))],
      };
    }
    case 'aurelan': {
      // (EIDOLON-EPIC: the page aims the column at the foe nearest the middle of the screen, so it is seen whole; else the foes' middle)
      const centre = aim ? { u: aim.u, v: aim.v } : nearestTo(foes, mid);
      return {
        id, mid, centre, holds: [], order: byDist(centre),
        hits: [all((f) => columnMult(dist(f, centre)))],
      };
    }
    case 'nivra': {
      const centre = aim ? { u: aim.u, v: aim.v } : nearestTo(foes, mid);
      const inside = (f: Pt) => Math.max(Math.abs(f.u - centre.u), Math.abs(f.v - centre.v)) <= SHAPE.RING;
      return {
        id, mid, centre, ring: SHAPE.RING, holds: [], order: byDist(centre),
        hits: [all((f) => (inside(f) ? SHAPE.WAVE_IN : SHAPE.WAVE_OUT)), { foes: foes.filter(inside).map((f) => ({ id: f.id, mult: SHAPE.SHATTER })) }],
      };
    }
    case 'voltara': {
      const cage = voltaraCage(foes, mid);
      return { id, mid, cage, holds: [], order: byDist(mid), hits: [all((f) => (inBox(cage, f) ? SHAPE.CAGE_IN : SHAPE.CAGE_OUT))] };
    }
    case 'gorm': {
      const { from, step, on } = gormLine(b, foes, mid);
      const onIds = new Set(on.map((f) => f.id));
      return {
        id, mid, from, step, line: on.map((f) => f.id), order: [...on.map((f) => f.id), ...byDist(from).filter((x) => !onIds.has(x))],
        hits: [all((f) => (onIds.has(f.id) ? SHAPE.LINE_IN : SHAPE.QUAKE))],
        holds: on.map((f) => ({ id: f.id, ms: SHAPE.LAUNCH_MS })),
      };
    }
    case 'vaelkhar': {
      // (he looms behind the foes, so his fire reaches the farthest rows first: nearest him)
      const behind = { u: mid.u, v: -3 };
      return { id, mid, holds: foes.map((f) => ({ id: f.id, ms: SHAPE.HOLD_MS })), order: byDist(behind), hits: [all(() => SHAPE.DRAG), all(() => SHAPE.SPIT)] };
    }
    case 'duchess': {
      // (she runs from the heroes' side to the foes': the nearest rows first. Nothing on the first hit: that tick she takes the heroes' burdens)
      const lane = { u: duchessLane(b, foes, mid), mult: round3(carryMult(lost)) };
      const hit = all((f) => (Math.abs(f.u - lane.u) <= SHAPE.LANE_HALF ? lane.mult : lane.mult * SHAPE.LANE_OUT));
      return { id, mid, lane, holds: [], order: byDist({ u: lane.u, v: b.board.d }), hits: [{ foes: [] }, hit] };
    }
    default:
      return { id, mid, holds: [], order: foes.map((f) => f.id), hits: [all(() => 1)] };
  }
}
