// EIDOLON-RESTAGE (docs/notes/eidolon-restage.md): the blow a call's film comes back to. The film (`eidolonShadowRules.ts`) ends in its element
// from edge to edge, going from left to right; the board comes back dark behind it, the camera already close on the foes struck, the element
// still pouring over them; they are thrown along it; the numbers land once it has passed; the ground burns on and cools as the light
// returns. Each Eidolon's numbers are a `BlowSpec`; the camera, the throw, the numbers' places and the dark are worked out here. Pure: no DOM,
// no Pixi, so the tests read it. `render/blowView.ts` draws it.

import type { Cue } from './render/soundRules';

export interface P {
  x: number;
  y: number;
}

/** When it all happens, ms from the strike in full (a short call plays the same quicker: `SHORT_PACE`). */
export interface BlowBeats {
  /** The film's last picture has gone: torn away, or fallen in slabs. */
  OPEN: number;
  /** A held beat: when, and how long. */
  HOLD: number;
  HOLD_MS: number;
  /** The element spent: it begins to go, and has gone. For fire the river's root and its end; for ice the blocks burst at the first, and their pieces
   *  have fallen by the second. */
  SPENT: number;
  PASSED: number;
  /** The camera goes back to the fight's own frame. */
  BACK: number;
  /** The light and the HUD come back. */
  LIGHT: number;
  /** The fight runs again. */
  END: number;
}
export interface BlowSpec {
  /** What it is drawn as (`render/blowView.ts`: one file an element). */
  element: 'fire' | 'ice' | 'dawn' | 'volt' | 'stone' | 'heath' | 'eclipse';
  beats: BlowBeats;
  /** When each of the strike's hits lands (ms): the first on the cut; a strike of two has its second where this blow bursts. */
  hits: readonly number[];
  /** Fire: the river, how tall it is on the screen (a share of its height) and how far over the foes' feet its middle runs. */
  tall: number;
  over: number;
  /** How far a foe is thrown, and how high (px of the screen). */
  out: number;
  up: number;
  /** What lies on the ground after: which tiles are the strike's own shape (`eidolonCall.ts`); of a strike with no shape on the ground, those the struck stood on; 'broken': a ring round
   *  their middle. */
  ground: 'scorch' | 'ice' | 'broken' | 'none';
  /** The sounds of each hit, and how loud: as the film ends its own roar has died to half, so the first is what is heard (nothing passes full: measured). */
  sounds: readonly (readonly { cue: Cue; gain: number; delay?: number }[])[];
  /** The Black Sun's own times (`EclipseTimes`). */
  eclipse?: EclipseTimes;
  /** What is otherwise when the whole call is played, where it has a landing of its own length: the rest is the short call's, and then nothing of it is quickened but by `SHORT_PACE`. */
  whole?: Partial<Pick<BlowSpec, 'beats' | 'hits' | 'sounds' | 'eclipse'>>;
}
/** The Black Sun's landing in the blow's own time (ms): his chains come up under the first, the next three and all the rest; they pull tight; they drag; the last hand is gone; the tears have closed; it is all
 *  one point, and the numbers land; the day begins to come back (`render/blowEclipse.ts`). */
export interface EclipseTimes {
  CHAINS: readonly [number, number, number];
  TIGHT: number;
  DRAG: number;
  GONE: number;
  SEAL: number;
  BLOW: number;
  DAY: number;
}
export const BLOWS: Readonly<Record<string, BlowSpec>> = {
  askel: { element: 'fire', beats: { OPEN: 320, HOLD: 330, HOLD_MS: 170, SPENT: 820, PASSED: 1160, BACK: 1720, LIGHT: 1740, END: 2200 }, hits: [0], tall: 0.3, over: 0.7, out: 62, up: 66, ground: 'scorch', sounds: [[{ cue: 'fireBoom', gain: 1.1 }, { cue: 'ultImpact', gain: 1 }]] },
  // (the slabs fall; a held breath, nothing moving; the cracks run; every block bursts at once, and the second hit is that)
  nivra: { element: 'ice', beats: { OPEN: 520, HOLD: 2200, HOLD_MS: 0, SPENT: 1080, PASSED: 1500, BACK: 1780, LIGHT: 1800, END: 2240 }, hits: [0, 1080], tall: 0, over: 0.7, out: 46, up: 40, ground: 'ice', sounds: [[{ cue: 'frostShatter', gain: 0.8 }], [{ cue: 'frostShatter', gain: 1.4 }, { cue: 'ultImpact', gain: 1.2 }]] },
  // (the gold glass draws in to a shaft of light over each; they stand black in it, their shadows long, his window's colours sliding over the tiles; they are burnt away from their edges; and
  //  his light comes down on the heroes he mends)
  aurelan: { element: 'dawn', beats: { OPEN: 560, HOLD: 2200, HOLD_MS: 0, SPENT: 920, PASSED: 1480, BACK: 1760, LIGHT: 1780, END: 2220 }, hits: [0], tall: 0, over: 0.7, out: 0, up: 12, ground: 'scorch', sounds: [[{ cue: 'holyChime', gain: 0.9 }, { cue: 'riseSummon', gain: 0.6, delay: 200 }, { cue: 'deathLight', gain: 0.9, delay: 900 }, { cue: 'ultImpact', gain: 1, delay: 920 }, { cue: 'heal', gain: 0.9, delay: 1960 }]] },
  // (the panes go dark and the wires last; a bolt comes down on one and goes round them, faster and faster, till they are one shaking web; one great strike lands
  //  among them, their outlines alight for a beat; and they are thrown, the current running out along the tiles)
  voltara: { element: 'volt', beats: { OPEN: 260, HOLD: 1230, HOLD_MS: 90, SPENT: 1140, PASSED: 1540, BACK: 1800, LIGHT: 1820, END: 2280 }, hits: [0], tall: 0, over: 0.7, out: 60, up: 70, ground: 'scorch', sounds: [[{ cue: 'crackle', gain: 1, delay: 250 }, { cue: 'frostCrack', gain: 0.6, delay: 250 }, { cue: 'crackle', gain: 1.1, delay: 520 }, { cue: 'crackle', gain: 1.3, delay: 780 }, { cue: 'shadowHum', gain: 0.8, delay: 800 }, { cue: 'thunder', gain: 1.2, delay: 1110 }, { cue: 'ultImpact', gain: 1.05, delay: 1140 }, { cue: 'fireBoom', gain: 0.6, delay: 1145 }]] },
  // (the film's boulders go by us; the mountain comes down on them, its snow first; one blow, held a beat; the ground breaks out from it in a ring, and they are
  //  thrown, the highest those nearest; it falls to pieces, and its stones roll to a stop)
  gorm: { element: 'stone', beats: { OPEN: 170, HOLD: 248, HOLD_MS: 90, SPENT: 240, PASSED: 1070, BACK: 1510, LIGHT: 1530, END: 2050 }, hits: [0], tall: 0, over: 0.7, out: 58, up: 74, ground: 'broken', sounds: [[{ cue: 'windGust', gain: 0.8 }, { cue: 'bossImpact', gain: 0.5, delay: 240 }, { cue: 'slam', gain: 0.4, delay: 242 }, { cue: 'wallBreak', gain: 0.45, delay: 245 }, { cue: 'ultImpact', gain: 0.45, delay: 250 }, { cue: 'earthRumble', gain: 0.7, delay: 270 }, { cue: 'deathStone', gain: 0.7, delay: 670 }, { cue: 'deathStone', gain: 0.4, delay: 1020 }]] },
  // (DUCHESS-EIDOLON: the hearth's light is blown away down her lane, and she comes behind it: a wall of dust and torn heather, the struck knocked aside; and what she carries goes back
  //  in pale lights to the heroes she mended. Her second hit is dealt just before the wall is on the nearest of them, so that who falls is known)
  duchess: { element: 'heath', beats: { OPEN: 440, HOLD: 2200, HOLD_MS: 0, SPENT: 900, PASSED: 1000, BACK: 1300, LIGHT: 1800, END: 2260 }, hits: [0, 200], tall: 0, over: 0.7, out: 58, up: 52, ground: 'none', sounds: [[{ cue: 'windGust', gain: 0.9 }, { cue: 'earthRumble', gain: 0.8 }], [{ cue: 'slam', gain: 1, delay: 90 }, { cue: 'hitHeavy', gain: 1, delay: 140 }, { cue: 'ultImpact', gain: 0.9, delay: 260 }, { cue: 'rustle', gain: 0.8, delay: 500 }, { cue: 'holyChime', gain: 0.7, delay: 1330 }, { cue: 'heal', gain: 0.9, delay: 1420 }]] },
  // (the Black Sun: the light in his claw burns open on the board, dark under his sun; chains out of the ground, one, three, then all; they pull tight, and a held breath; the light goes
  //  into one point, and the fallen are hauled down through a tear each, their hands last; the day comes back from the middle. The second hit is dealt as they pull tight, so that who
  //  falls is known. The whole call has 0.8 s more of it: each catch a beat of its own, and the hauling seen)
  vaelkhar: { element: 'eclipse', beats: { OPEN: 300, HOLD: 690, HOLD_MS: 90, SPENT: 1160, PASSED: 1480, BACK: 1800, LIGHT: 1820, END: 2300 }, hits: [0, 640], tall: 0, over: 0.7, out: 0, up: 0, ground: 'none',
    eclipse: { CHAINS: [230, 370, 510], TIGHT: 640, DRAG: 780, GONE: 1100, SEAL: 1150, BLOW: 1160, DAY: 1270 },
    sounds: [[{ cue: 'shadowHum', gain: 0.58 }, { cue: 'gateHit', gain: 0.43, delay: 240 }, { cue: 'tugSwing', gain: 0.43, delay: 242 }, { cue: 'gateHit', gain: 0.54, delay: 380 }, { cue: 'tugSwing', gain: 0.5, delay: 382 }, { cue: 'gateHit', gain: 0.68, delay: 520 }, { cue: 'earthRumble', gain: 0.5, delay: 522 }],
      [{ cue: 'tugSwing', gain: 0.65 }, { cue: 'cineWhoosh', gain: 0.65, delay: 170 }, { cue: 'windGust', gain: 0.58, delay: 180 }, { cue: 'bossImpact', gain: 0.5, delay: 505 }, { cue: 'slam', gain: 0.32, delay: 507 }]],
    whole: {
      beats: { OPEN: 300, HOLD: 1040, HOLD_MS: 110, SPENT: 1970, PASSED: 2290, BACK: 2600, LIGHT: 2620, END: 3100 }, hits: [0, 900],
      eclipse: { CHAINS: [260, 480, 700], TIGHT: 900, DRAG: 1170, GONE: 1810, SEAL: 1930, BLOW: 1970, DAY: 2080 },
      sounds: [[{ cue: 'shadowHum', gain: 0.58 }, { cue: 'gateHit', gain: 0.43, delay: 270 }, { cue: 'tugSwing', gain: 0.43, delay: 272 }, { cue: 'gateHit', gain: 0.54, delay: 490 }, { cue: 'tugSwing', gain: 0.5, delay: 492 }, { cue: 'gateHit', gain: 0.68, delay: 710 }, { cue: 'earthRumble', gain: 0.5, delay: 712 }],
        [{ cue: 'tugSwing', gain: 0.65 }, { cue: 'cineWhoosh', gain: 0.6, delay: 280 }, { cue: 'windGust', gain: 0.5, delay: 290 }, { cue: 'tugSwing', gain: 0.45, delay: 460 }, { cue: 'earthRumble', gain: 0.5, delay: 470 }, { cue: 'tugSwing', gain: 0.45, delay: 640 }, { cue: 'bossImpact', gain: 0.5, delay: 1055 }, { cue: 'slam', gain: 0.32, delay: 1057 }]],
    },
  },
};
/** An Eidolon's blow as this call plays it: whole, or short. */
export const blowOf = (id: string, full: boolean): BlowSpec => (full && BLOWS[id].whole ? { ...BLOWS[id], ...BLOWS[id].whole } : BLOWS[id]);
/** When the chains come up under each of the struck: under the one nearest the middle; the next three; then all. */
export function chainsAt(at: readonly P[], mid: P, e: EclipseTimes): number[] {
  const far = (p: P) => Math.hypot(p.x - mid.x, (p.y - mid.y) * 1.6);
  const out = at.map(() => e.CHAINS[2] as number);
  at.map((_, i) => i).sort((a, b) => far(at[a]) - far(at[b]) || a - b).forEach((i, n) => (out[i] = e.CHAINS[n < 1 ? 0 : n < 4 ? 1 : 2]));
  return out;
}
/** How much of one that has fallen is under the ground at `t` (0 to 1): hauled down in three pulls, and all of it but its hands gone a while before the last of them. */
export function sunkAt(t: number, e: EclipseTimes): number {
  const k = seg(t, e.DRAG + 20, e.DRAG + 0.84 * (e.GONE - e.DRAG)) * 3, n = Math.min(2, Math.floor(k));
  return (n + easeInOut(k - n)) / 3;
}
/** How far its hands have slid under, once the rest of it is all but gone (0: at the tear's edge; 1: gone). */
export const handsAt = (t: number, e: EclipseTimes): number => easeIn(seg(t, e.DRAG + 0.74 * (e.GONE - e.DRAG), e.GONE));
/** The short call's blow: the same, this much of the time. */
export const SHORT_PACE = 0.7;
/** How long the board has for the blow before the fight runs again (ms). */
export const blowMs = (id: string, full: boolean): number => Math.round((id in BLOWS ? blowOf(id, full).beats.END : 1500) * (full ? 1 : SHORT_PACE));

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const seg = (t: number, a: number, b: number): number => (b <= a ? (t >= a ? 1 : 0) : clamp((t - a) / (b - a)));
export const easeOut = (k: number): number => 1 - (1 - k) ** 3;
export const easeIn = (k: number): number => k * k * k;
export const easeInOut = (k: number): number => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** The scene's own time at `ms` after the strike: it stands still through the held beat, then makes up nothing (the beats after it are laid
 *  with the hold already in them). */
export const heldAt = (b: BlowBeats, ms: number): number => (ms < b.HOLD ? ms : ms < b.HOLD + b.HOLD_MS ? b.HOLD : ms);
/** The time a foe has been in the air is the scene's less the hold it hung through. */
export const flown = (b: BlowBeats, t: number, from: number): number => t - from - (t > b.HOLD && from < b.HOLD ? Math.min(b.HOLD_MS, t - b.HOLD) : 0);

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

/** The closest the camera comes, and what it will not go under for the sake of holding everyone: past that it holds the thickest knot of them, and the
 *  rest are struck at the picture's edges (their numbers shown all the same). */
export const CLOSEST = 2.3;
export const LEAST = 1.32;
/** The camera on the foes struck (their feet, page px, and a tile's scale `k`): as close as holding all of them allows, or the thickest knot of them.
 *  `out`: how far they will be thrown to the right (screen px): it looks that way as far as the leftmost of them allows. */
export function camOn(foes: readonly P[], k: number, W: number, H: number, out = 0): Cam {
  if (!foes.length) return { x: W / 2, y: H * 0.42, zoom: 1, ax: 0.5, ay: 0.42 };
  const box = (ps: readonly P[]) => {
    const xs = ps.map((p) => p.x), ys = ps.map((p) => p.y);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  };
  const fit = (b: ReturnType<typeof box>) => Math.min((W * 0.92) / (b.x1 - b.x0 + 50 * k), (H * 0.5) / (b.y1 - b.y0 + 76 * k));
  let b = box(foes);
  if (fit(b) < LEAST) {
    // (the most of them that stand in one picture at the least closeness: those round each in turn; a tie to the tighter knot)
    let best: P[] = [foes[0]], tight = Infinity;
    for (const c of foes) {
      const near = [...foes].sort((p, q) => Math.hypot(p.x - c.x, p.y - c.y) - Math.hypot(q.x - c.x, q.y - c.y));
      const held: P[] = [];
      for (const p of near) if (fit(box([...held, p])) >= LEAST) held.push(p);
      const h = box(held);
      const size = h.x1 - h.x0 + h.y1 - h.y0;
      if (held.length > best.length || (held.length === best.length && size < tight)) {
        best = held;
        tight = size;
      }
    }
    b = box(best);
  }
  // (a little left of the middle: they are thrown to the right; a little low, for the numbers over them)
  const zoom = clamp(fit(b), LEAST, CLOSEST);
  const mid = (b.x0 + b.x1) / 2;
  const slack = Math.max(0, b.x0 - 24 * k - (mid - (W * 0.46) / zoom));
  return { x: mid + Math.min(slack, (out * 0.5) / zoom), y: (b.y0 + b.y1) / 2 - 18 * k, zoom, ax: 0.46, ay: 0.47 };
}
/** Where it looks at `t`: already there at the cut, drawn slowly closer, and back to the fight's own frame before the light is. */
export function camAt(on: Cam, b: BlowBeats, t: number, W: number, H: number): Cam {
  const close = { ...on, zoom: on.zoom * (1 + 0.05 * seg(t, 0, b.BACK)) };
  const k = easeInOut(seg(t, b.BACK, b.END - 100));
  if (k <= 0) return close;
  return { x: lerp(close.x, W / 2, k), y: lerp(close.y, H / 2, k), zoom: close.zoom * (1 / close.zoom) ** k, ax: lerp(close.ax, 0.5, k), ay: lerp(close.ay, 0.5, k) };
}
/** How dark the board is (0 to 1). */
export const darkAt = (b: BlowBeats, t: number): number => 1 - easeInOut(seg(t, b.LIGHT, b.END));

/** DUCHESS-EIDOLON: her lane on the page: its near end, one tile further along it and one tile across it. */
export interface LaneOnPage {
  start: P;
  along: P;
  across: P;
}
/** Her wall's run: along `way` (a unit of the page) from `from` to `to` px past the lane's near end, between `t0` and `t1`; `half` how many tiles it reaches to either side; when it takes each foe,
 *  and which way that one is knocked (`k` how hard: those at its edges less). */
export interface HeathLane {
  start: P;
  way: P;
  across: P;
  from: number;
  to: number;
  half: number;
  t0: number;
  t1: number;
  taken: number[];
  aside: { x: number; y: number; k: number }[];
}
export function heathLane(foes: readonly P[], lane: LaneOnPage, b: BlowBeats, k: number): HeathLane {
  const long = Math.hypot(lane.along.x, lane.along.y) || 1;
  const way = { x: lane.along.x / long, y: lane.along.y / long }, A = lane.across;
  const wide = Math.hypot(A.x, A.y) || 1;
  // (each foe's place as so far along the lane and so many tiles to its side)
  const det = way.x * A.y - way.y * A.x || 1;
  const in2 = foes.map((p) => {
    const dx = p.x - lane.start.x, dy = p.y - lane.start.y;
    return { s: (dx * A.y - dy * A.x) / det, c: (way.x * dy - way.y * dx) / det };
  });
  const ss = in2.length ? in2.map((q) => q.s) : [0];
  const from = Math.min(...ss) - 95 * k, to = Math.max(...ss) + 110 * k;
  const t0 = 180, t1 = b.SPENT;
  const half = clamp(Math.max(0, ...in2.map((q) => Math.abs(q.c))) + 1.4, 2.2, 4.6);
  return {
    start: lane.start, way, across: A, from, to, half, t0, t1,
    taken: in2.map((q) => Math.max(b.OPEN * 0.6, t0 + ((q.s - from) / (to - from)) * (t1 - t0))),
    aside: in2.map((q, i) => {
      const side = Math.abs(q.c) < 0.35 ? (i % 2 ? 1 : -1) : Math.sign(q.c);
      const x = (A.x / wide) * side * 0.86 + way.x * 0.5, y = (A.y / wide) * side * 0.86 + way.y * 0.5, h = Math.hypot(x, y) || 1;
      return { x: x / h, y: y / h, k: 1 - 0.45 * seg(Math.abs(q.c), 1.4, 4) };
    }),
  };
}
/** When each of her lights leaves her and when it settles: one for each hero mended (three with nobody to mend), all home before the fight has run far, the camera back by then to see it. */
export function heathLights(of: number, b: BlowBeats): { off: number; on: number }[] {
  const n = of || 3, gap = Math.min(90, 420 / n);
  return Array.from({ length: n }, (_, i) => ({ off: 330 + i * Math.min(100, 480 / n), on: b.BACK + 330 + i * gap }));
}

/** Aurelan: when his light comes down on each of the heroes he has mended, `i` of `of`: as the camera comes back to them, all of it seen before the fight has run far. */
export const healedAt = (i: number, of: number, b: BlowBeats): number => b.BACK + 180 + i * Math.min(90, 300 / Math.max(1, of));

/** When the river takes each foe (ms): as the tear reaches it, from the left; and when it has left it. */
export const takenAt = (b: BlowBeats, sx: number, W: number): number => b.OPEN * (0.13 + 0.57 * clamp(sx / W));
export const passedAt = (b: BlowBeats, sx: number, W: number): number => lerp(b.SPENT, b.PASSED, clamp(sx / W));

/** A foe `ms` after it was taken: `x` and `lift` shares of the spec's throw, `rot` radians. One felled lies where it was thrown; one left standing
 *  is driven back and staggers to its tile. */
export function thrownAt(ms: number, felled: boolean): { x: number; lift: number; rot: number } {
  if (ms <= 0) return { x: 0, lift: 0, rot: 0 };
  const lift = Math.sin(Math.PI * seg(ms, 0, 520)) + (felled ? 0.18 : 0.08) * Math.sin(Math.PI * seg(ms, 520, 720));
  const out = easeOut(seg(ms, 0, 640));
  if (felled) return { x: out, lift, rot: 0.7 * easeOut(seg(ms, 40, 620)) };
  return { x: 0.55 * out * (1 - easeInOut(seg(ms, 700, 1150))), lift: lift * 0.4, rot: 0.42 * Math.sin(Math.PI * seg(ms, 0, 800)) };
}

/** Stone: how long after the blow its ring reaches the ground `d` tiles off (ms). */
export const quakeAt = (d: number): number => 26 + d * 74;
/** A tile's slab `ms` after the ring has reached it, `d` tiles from the blow: how steeply it stands (0 to 1) and how high it is thrown (0 to 1); down again, a little
 *  askew, and still. The nearer the steeper. */
export function slabTilt(ms: number, d: number): { tilt: number; lift: number } {
  if (ms <= 0) return { tilt: 0, lift: 0 };
  const near = clamp(1.1 - 0.26 * d, 0.2, 1);
  const up = easeOut(seg(ms, 0, 130)), down = easeIn(seg(ms, 150, 480));
  const rock = 0.16 * Math.sin(Math.PI * seg(ms, 480, 640));
  return { tilt: near * (up * (1 - 0.82 * down) + rock), lift: near * (Math.sin(Math.PI * seg(ms, 0, 420)) + 0.14 * Math.sin(Math.PI * seg(ms, 420, 560))) };
}
/** A stone `ms` after it was thrown: how far out it is (of its whole way), and how high; it bounces twice, rolls and stops. `slow`: how long it takes (1: 800 ms). */
export function stoneAt(ms: number, slow = 1): { out: number; up: number } {
  const t = Math.max(0, ms) / slow;
  const hop = (a: number, b: number, h: number) => (t > a && t < b ? h * Math.sin(Math.PI * seg(t, a, b)) : 0);
  return { out: 0.7 * easeOut(seg(t, 0, 520)) + 0.3 * easeOut(seg(t, 200, 900)), up: hop(0, 380, 1) + hop(380, 560, 0.24) + hop(560, 670, 0.07) };
}

/** How far one standing at `x` on the screen goes when thrown `out` px (left: below 0): never nearer the screen's edges than `edge`, where it can be helped. */
export const throwTo = (x: number, out: number, edge: number, W: number): number => clamp(x + out, edge, W - edge) - x;

/** The order lightning goes through them: down on the highest, and from each to the nearest it has not touched. */
export function chainOrder(at: readonly P[]): number[] {
  const left = at.map((_, i) => i).sort((a, b) => at[a].y - at[b].y || a - b);
  const out = left.splice(0, 1);
  while (left.length) {
    const from = at[out[out.length - 1]];
    left.sort((a, b) => Math.hypot(at[a].x - from.x, at[a].y - from.y) - Math.hypot(at[b].x - from.x, at[b].y - from.y) || a - b);
    out.push(left.shift()!);
  }
  return out;
}
/** Each leap of the bolt round `of` of them (`chainOrder`'s): when it lands and on which, round after round and each leap sooner after the last than the one
 *  before, from the dark until all of it is one web (`WEB_MS` before the great strike). There is no gap in it, however few they are. */
export const WEB_MS = 40;
export function leaps(b: BlowBeats, of: number): { at: number; n: number }[] {
  const out: { at: number; n: number }[] = [];
  if (!of) return out;
  // (a crowd is gone round sooner: the first round is never more than half of the time there is)
  let step = Math.min(125, (b.SPENT - WEB_MS - b.OPEN) / 2 / Math.max(1, of - 1));
  for (let at = b.OPEN, n = 0; at <= b.SPENT - WEB_MS; n++) {
    out.push({ at, n: n % of });
    at += step;
    step = Math.max(26, step * 0.9);
  }
  return out;
}

/** Where the numbers stand on the screen (their feet, px): each over its foe, none on another, all inside the screen, `w` wide each and `h` high. */
export function layNumbers(spots: readonly { x: number; y: number; w: number }[], h: number, W: number, top: number): P[] {
  const out: (P & { w: number })[] = [];
  // (the nearest the bottom first: one in the way of another goes up over it, or beside it where there is no more room above)
  const order = spots.map((_, i) => i).sort((a, b) => spots[b].y - spots[a].y || a - b);
  const at: P[] = spots.map(() => ({ x: 0, y: 0 }));
  for (const i of order) {
    const s = spots[i];
    const x0 = clamp(s.x, s.w / 2 + 8, W - s.w / 2 - 8);
    const free = (x: number, y: number) => y - h >= top && x - s.w / 2 >= 7 && x + s.w / 2 <= W - 7 && !out.some((o) => Math.abs(o.x - x) < (o.w + s.w) / 2 + 4 && Math.abs(o.y - y) < h + 2);
    let best = { x: x0, y: s.y }, far = Infinity;
    // (up first, then aside; below its foe only when there is no room anywhere over it)
    for (let up = -8; up < 20; up++)
      for (let side = 0; side < 27; side++) {
        const x = x0 + (side % 2 ? 1 : -1) * Math.ceil(side / 2) * 26, y = s.y - up * (h * 0.5);
        const d = (up < 0 ? 400 - up * h : up * h * 0.5) + Math.abs(x - x0) * 0.8;
        if (d < far && free(x, y)) {
          far = d;
          best = { x, y };
        }
      }
    out.push({ ...best, w: s.w });
    at[i] = best;
  }
  return at;
}

/** Whether a foe dragged under has a man's hands to reach up with: not the werewolves, the great beasts or the golems (a man's hand out of a wolf's tear looked wrong). */
export function hasHands(def: string): boolean {
  return !/^(wolf|pack|alphaWolf|nineTails|boarKing|nivraWyrm|aurelanLion|vaelkharKing)|Golem$|Colossus$|Titan$/.test(def);
}
