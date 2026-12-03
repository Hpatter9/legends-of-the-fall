// EIDOLON-EPIC (docs/notes/eidolon-epic.md): the rules of each Eidolon's new call, after its painting has crossed the screen: the
// creature comes on and performs its attack in staged beats, its effects (rendered in Blender) laid where the attack's shape falls (the
// sim's `eidolonShapes.ts`), the strike's hits let through on the beats that land them. Pure: no DOM, no Pixi, so the tests read it;
// `eidolonEpic.ts` draws it.
//
// The creature is a painted motion strip once the art lands (`docs/notes/eidolon-epic-art-prompts.md`); until then its painting stands
// in, moved and posed here by code (a bound, a lean, a squash to turn, a rear).

import type { MomentTimes } from './eidolonRules';

/** A point on the page (px). */
export interface P {
  x: number;
  y: number;
}

/** A sheet of the show's effects (`src/art/eidolons/fx/epic-<name>.webp`, a single row): its frame, count, how long one pass of it is,
 *  where its anchor is in a frame (shares), and whether it has a glow sheet. */
export interface EpicSheet {
  sheet: string;
  fw: number;
  fh: number;
  n: number;
  ms: number;
  ox: number;
  oy: number;
  lit?: boolean;
  loop?: boolean;
}
const sheet = (name: string, fw: number, fh: number, n: number, ms: number, ox: number, oy: number, o: { lit?: boolean; loop?: boolean } = {}): EpicSheet => ({ sheet: `epic-${name}`, fw, fh, n, ms, ox, oy, ...o });

/** Every effect sheet the new calls draw (`tools/blender-fx/eidolons/epic_parts.py`). */
export const EPIC_SHEETS = {
  // (Askel's flamethrower: its root, the mouth, at the left end, a little above its bottom)
  flamejet: sheet('flamejet', 448, 176, 16, 760, 0.035, 0.62, { lit: true, loop: true }),
  shimmer: sheet('shimmer', 96, 176, 16, 1100, 0.5, 0.92, { loop: true }),
  dust: sheet('dust', 176, 104, 14, 700, 0.5, 0.72),
  smoulder: sheet('smoulder', 64, 160, 16, 1500, 0.5, 0.94, { loop: true }),
} as const satisfies Record<string, EpicSheet>;
export type EpicSheetName = keyof typeof EPIC_SHEETS;
export const epicUrl = (s: EpicSheet): string => `eidolons/fx/${s.sheet}.webp`;
export const epicGlowUrl = (s: EpicSheet): string => `eidolons/fx/${s.sheet}-glow.webp`;

/** The Eidolons whose call is the new one (the rest keep the old until their batch lands). */
export const EPIC_IDS: readonly string[] = ['askel'];
export const isEpic = (id: string): boolean => EPIC_IDS.includes(id);

/** One Eidolon's show, ms from the moment its painting has gone (`EXIT`). `hits` are when the sim's hits land (one tick let through
 *  for each); `build` when the attack gathers (the wind-up's last stage), `after` when the aftermath begins, `ms` its whole length. */
export interface EpicTimes {
  build: number;
  hits: readonly number[];
  after: number;
  ms: number;
  /** The freeze on the first hit (real ms). */
  stop: number;
}

/** Askel, the Cinderhound: the beats (ms after the painting has gone). */
export const ASKEL = {
  /** He sprints across the screen from the far side to where he will blast from, a trail of fire left behind him. */
  SPRINT: 0,
  SKID: 950,
  /** Skids, turns to face the foes. */
  TURN: 1050,
  /** Rears up, the fire gathering in his throat. */
  REAR: 1400,
  /** Drops onto his forepaws and the torrent pours out, reaching across the foes. */
  BLAST: 2150,
  REACH_MS: 260,
  /** The torrent stops; he turns and runs off the way he came on. */
  STOP: 3250,
  AWAY: 3450,
  GONE: 4150,
  /** The scorched cone smoulders on until the fight runs again. */
  END: 4900,
};

const TIMES: Readonly<Record<string, EpicTimes>> = {
  askel: { build: ASKEL.REAR, hits: [ASKEL.BLAST + ASKEL.REACH_MS], after: ASKEL.AWAY, ms: ASKEL.END, stop: 140 },
};
export const epicTimes = (id: string): EpicTimes | undefined => TIMES[id];

/** The short call (Auto on, or the setting off after the first): the same beats, quicker, with no horn and no letterbox. */
export const EPIC_SHORT = 0.6;
/** The full call's pass: as the first cut's (`FULL`: the horn, then the painting across the screen). The short one's as `SHORT`'s. */
const PASS_FULL = { PASS: 380, EXIT: 1720 };
const PASS_SHORT = { PASS: 0, EXIT: 850 };

/** A new call's beats as the call's moment times (`eidolonRules.ts`), so the camera, the skip, the freeze and FREEZE-FIX's deadlines
 *  work on it as on any call: the sprite comes on as the painting goes, the build-up is the gathering, the strike its first hit, the
 *  aftermath and the resume its own. */
export function epicMoment(id: string, short: boolean): MomentTimes | undefined {
  const e = TIMES[id];
  if (!e) return undefined;
  const k = short ? EPIC_SHORT : 1;
  const pass = short ? PASS_SHORT : PASS_FULL;
  const at = (ms: number) => pass.EXIT + Math.round(ms * k);
  const beat = e.hits.length > 1 ? Math.round((e.hits[1] - e.hits[0]) * k) : 240;
  return {
    HORN: 0, ...pass, SPRITE: pass.EXIT, BUILD: at(e.build), STRIKE: at(e.hits[0]), BEAT: beat, AFTER: at(e.after), RESUME: at(e.ms),
    HIT_STOP: short ? Math.round(e.stop * 0.7) : e.stop, SHAKE: short ? 0.75 : 1, DIM: short ? 0.35 : 0.45, BARS: !short,
  };
}
/** The hits' times in the call (ms from the horn). */
export const epicHits = (id: string, m: MomentTimes, short: boolean): number[] => (TIMES[id]?.hits ?? []).map((h) => m.EXIT + Math.round(h * (short ? EPIC_SHORT : 1)));

/* ------------------------------------------------------------------ the stand-in creature */

/** Where the creature is drawn and how (page px; its feet at x, y). `face` is 1 facing right, -1 left; `turn` 0 to 1 squashes it
 *  through a turn; `rot` leans it (degrees, + nose down); `lift` raises it off the ground (px, its shadow stays). */
export interface Pose {
  x: number;
  y: number;
  face: 1 | -1;
  squash: number;
  rot: number;
  lift: number;
  alpha: number;
  /** How bright the fire in it burns (the gathering), 0 to 1. */
  heat: number;
  /** A shudder (px) while the torrent pours. */
  shake: number;
}

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeIn = (k: number) => k * k * k;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

/** Askel's places: where he comes on (off the screen's far side), where he stands to blast (`stand`), the foes' middle he blasts at
 *  (`aim`), and where he runs off to. */
export interface AskelGeo {
  from: P;
  stand: P;
  aim: P;
  away: P;
  /** The size he is drawn (px, his height). */
  size: number;
}

/** Where Askel stands, from the sim's apex on the page: inside the screen (a margin of his size), on the ground line of the apex; he
 *  comes on from the far side of the screen and runs off the near one. */
/** The size a creature is drawn at on a screen (px, its painting's height). */
export const figureSize = (W: number, H: number): number => Math.round(Math.min(W * 0.36, H * 0.2));

export function askelGeo(apex: P, aim: P, W: number, H: number): AskelGeo {
  const size = figureSize(W, H);
  const left = apex.x < aim.x;
  const margin = size * 0.62;
  const stand = { x: clamp(apex.x, margin, W - margin), y: clamp(apex.y, H * 0.2, H * 0.72) };
  // (a stand right on top of the foes' middle would blast nothing: kept at least a quarter of the screen to the side of it)
  if (Math.abs(stand.x - aim.x) < W * 0.25) stand.x = clamp(aim.x + (left ? -1 : 1) * W * 0.25, margin, W - margin);
  const off = size * 1.2;
  return { from: { x: left ? W + off : -off, y: stand.y }, stand, aim, away: { x: left ? -off : W + off, y: stand.y }, size };
}

/** Askel's pose at `t` ms into his show (`k`: the short call's pace). His painting faces left, so `face` 1 is drawn mirrored. */
export function askelPose(g: AskelGeo, t0: number, k = 1): Pose | null {
  const t = t0 / k;
  const A = ASKEL;
  if (t < 0 || t >= A.GONE) return null;
  const toAim: 1 | -1 = g.aim.x >= g.stand.x ? 1 : -1;
  const out: 1 | -1 = g.away.x >= g.stand.x ? 1 : -1;
  const inDir: 1 | -1 = g.stand.x >= g.from.x ? 1 : -1;
  const base: Pose = { x: g.stand.x, y: g.stand.y, face: toAim, squash: 1, rot: 0, lift: 0, alpha: 1, heat: 0, shake: 0 };
  // (a gallop: a bound every 240 ms, the body rising and dipping, the nose dipping on landing)
  const gallop = (ms: number) => {
    const ph = (ms % 240) / 240;
    return { lift: Math.sin(ph * Math.PI) * g.size * 0.09, rot: Math.cos(ph * Math.PI * 2) * 5 };
  };
  if (t < A.SKID) {
    const k2 = easeOut(seg(t, 0, A.SKID));
    const gl = gallop(t);
    return { ...base, x: lerp(g.from.x, g.stand.x + inDir * g.size * 0.25, k2), y: g.from.y, face: inDir, lift: gl.lift, rot: gl.rot + 6 };
  }
  if (t < A.REAR) {
    // (the skid, the last of his speed, then the turn round to face the foes: squashed flat at the middle of it)
    const sk = easeOut(seg(t, A.SKID, A.TURN + 80));
    const x = lerp(g.stand.x + inDir * g.size * 0.25, g.stand.x, sk);
    const tk = seg(t, A.TURN, A.REAR - 60);
    const face = tk < 0.5 ? inDir : toAim;
    return { ...base, x, face, squash: Math.max(0.08, Math.abs(Math.cos(tk * Math.PI))), rot: t < A.TURN ? -8 : 0 };
  }
  if (t < A.BLAST) {
    // (rearing up on his hind legs, the fire swelling in his throat; then dropping onto his forepaws, head thrust out)
    const up = easeOut(seg(t, A.REAR, A.REAR + 480));
    const down = easeIn(seg(t, A.BLAST - 220, A.BLAST));
    const r = up * (1 - down);
    return { ...base, rot: -24 * r + 10 * down, lift: g.size * 0.12 * r, heat: seg(t, A.REAR + 100, A.BLAST) };
  }
  if (t < A.AWAY) {
    // (the torrent: braced, leaning in, shuddering with it; easing back as it stops)
    const hold = 1 - seg(t, A.STOP, A.AWAY);
    return { ...base, rot: 10 * hold, heat: hold, shake: 2.2 * hold * (Math.sin(t * 0.09) + Math.sin(t * 0.23) * 0.5) };
  }
  // (he turns and runs off the way he came on)
  const tk = seg(t, A.AWAY, A.AWAY + 220);
  if (tk < 1) return { ...base, face: tk < 0.5 ? toAim : out, squash: Math.max(0.08, Math.abs(Math.cos(tk * Math.PI))) };
  const rk = easeIn(seg(t, A.AWAY + 220, A.GONE));
  const gl = gallop(t);
  return { ...base, x: lerp(g.stand.x, g.away.x, rk), face: out, lift: gl.lift, rot: gl.rot + 6 };
}

/** How far the torrent reaches (0 to 1 of its length) at `t` ms into the show, and how strong it burns (its alpha). */
export function askelJet(t0: number, k = 1): { reach: number; alpha: number } | null {
  const t = t0 / k;
  const A = ASKEL;
  if (t < A.BLAST - 40 || t >= A.AWAY + 120) return null;
  const reach = easeOut(seg(t, A.BLAST - 40, A.BLAST + A.REACH_MS));
  const alpha = 1 - seg(t, A.STOP, A.AWAY + 120);
  return { reach, alpha };
}

/** The trail of fire behind his run: a flame every so many px along the ground he crosses, each lit as he passes (ms into the show). */
export function askelTrail(g: AskelGeo, W: number, k = 1): { x: number; y: number; at: number }[] {
  const A = ASKEL;
  const end = g.stand.x + (g.stand.x >= g.from.x ? 1 : -1) * g.size * 0.25;
  const step = Math.max(26, g.size * 0.32);
  const out: { x: number; y: number; at: number }[] = [];
  const lo = Math.min(g.from.x, end);
  const hi = Math.max(g.from.x, end);
  for (let x = lo; x <= hi; x += step) {
    if (x < -20 || x > W + 20) continue;
    // (when he passed it: the run's ease solved for the place)
    const share = Math.abs(x - g.from.x) / Math.max(1, Math.abs(end - g.from.x));
    const at = A.SKID * (1 - Math.cbrt(1 - clamp(share)));
    out.push({ x, y: g.stand.y + ((Math.round(x) * 7) % 5) - 2, at: Math.round(at * k) });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** The cone on the page: from his mouth towards the foes' middle, as wide as the sim's (its half-angle), out to past the foes; the
 *  points along it where the ground catches (the scorch is laid by the board's own tiles; these are for the smoke and the haze). */
export function conePoints(mouth: P, aim: P, half: number, reach: number, n: number): { x: number; y: number; d: number }[] {
  const a = Math.atan2(aim.y - mouth.y, aim.x - mouth.x);
  const pts: { x: number; y: number; d: number }[] = [];
  const spread = (half * Math.PI) / 180;
  // (a golden-angle scatter over the cone, so they fill it evenly whatever the count)
  for (let i = 0; i < n; i++) {
    const d = 0.25 + 0.75 * Math.sqrt((i + 0.5) / n);
    const s = (((i * 0.618034) % 1) * 2 - 1) * spread * 0.85;
    // (the iso ground: a cone on the board is flattened on the page)
    pts.push({ x: mouth.x + Math.cos(a + s) * reach * d, y: mouth.y + Math.sin(a + s) * reach * d * 0.62, d });
  }
  return pts.sort((p, q) => p.d - q.d);
}

/** Reduced motion: no shake, no flash; the creature fades in where it stands and out again, the same beats. */
export const REDUCED_ALPHA = (t: number, end: number): number => clamp(Math.min(t / 300, (end - t) / 300));
export { easeInOut };
