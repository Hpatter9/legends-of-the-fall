// EIDOLON-EPIC (docs/notes/eidolon-epic.md): the rules of each Eidolon's new call, after its painting has crossed the screen: the
// creature comes on and performs its attack in staged beats, its effects (rendered in Blender) laid where the attack's shape falls (the
// sim's `eidolonShapes.ts`), the strike's hits let through on the beats that land them. Pure: no DOM, no Pixi, so the tests read it;
// `eidolonEpic.ts` draws it.
//
// The creature is a painted motion strip once the art lands (`docs/notes/eidolon-epic-art-prompts.md`); until then its painting stands
// in, moved and posed here by code (a bound, a lean, a squash to turn, a rear).

import type { MomentTimes } from './eidolonRules';
import { STAGED, type StageSheet } from './eidolonStage';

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
  flamejet: sheet('flamejet', 448, 176, 16, 760, 0.035, 0.59, { lit: true, loop: true }),
  // (EIDOLON-EPIC 3: the howl's plume of embers rising from his throat, its root near the bottom)
  plume: sheet('plume', 112, 256, 16, 1200, 0.5, 0.84, { lit: true, loop: true }),
  shimmer: sheet('shimmer', 96, 176, 16, 1100, 0.5, 0.86, { loop: true }),
  dust: sheet('dust', 176, 104, 14, 700, 0.5, 0.69),
  smoulder: sheet('smoulder', 64, 160, 16, 1500, 0.5, 0.84, { loop: true }),
  // (Aurelan's column: frames 0 to 7 its coming down, 8 to 15 its burning, a loop; its foot near the bottom middle)
  // (each anchor is the ground point under the scene: a tile's height is 0.87 of its side on the page, so a scene lit `lift` tiles up
  //  has its ground that far under its middle: `epic_parts.py` `PARTS`)
  column: sheet('column', 176, 512, 16, 1100, 0.5, 0.9, { lit: true }),
  lightwave: sheet('lightwave', 480, 272, 14, 650, 0.5, 0.5, { lit: true }),
  emblem: sheet('emblem', 96, 96, 12, 650, 0.5, 0.5, { lit: true }),
  icewave: sheet('icewave', 480, 272, 14, 560, 0.5, 0.5),
  icewall: sheet('icewall', 96, 176, 12, 520, 0.5, 0.75),
  iceshatter: sheet('iceshatter', 176, 208, 12, 640, 0.5, 0.74),
  iceburst: sheet('iceburst', 288, 320, 16, 900, 0.5, 0.725),
  steam: sheet('steam', 72, 160, 16, 1700, 0.5, 0.84, { loop: true }),
  pylon: sheet('pylon', 80, 208, 14, 760, 0.5, 0.845),
  arc: sheet('arc', 256, 64, 8, 320, 0, 0.5, { lit: true, loop: true }),
  bolt: sheet('bolt', 160, 560, 10, 600, 0.5, 0.895, { lit: true }),
  sparks: sheet('sparks', 96, 56, 10, 800, 0.5, 0.6, { lit: true, loop: true }),
  motes: sheet('motes', 160, 224, 12, 1400, 0.5, 0.82, { lit: true, loop: true }),
  discharge: sheet('discharge', 224, 224, 10, 560, 0.5, 0.65, { lit: true }),
  mound: sheet('mound', 224, 176, 14, 1300, 0.5, 0.65),
  gpillar: sheet('gpillar', 128, 288, 16, 1700, 0.5, 0.73),
  gravel: sheet('gravel', 128, 128, 10, 600, 0.5, 0.7),
  grit: sheet('grit', 128, 192, 12, 1300, 0.5, 0.84, { loop: true }),
  crumble: sheet('crumble', 224, 224, 16, 1300, 0.5, 0.69),
  spot: sheet('spot', 112, 256, 8, 900, 0.5, 0.87, { loop: true }),
  chain: sheet('chain', 112, 160, 12, 900, 0.5, 0.66),
  darkpuff: sheet('darkpuff', 128, 96, 10, 600, 0.5, 0.67),
  eyes: sheet('eyes', 256, 112, 12, 700, 0.5, 0.5, { lit: true }),
  mistring: sheet('mistring', 480, 272, 12, 800, 0.5, 0.5),
  voidglow: sheet('voidglow', 128, 128, 12, 600, 0.5, 0.5, { lit: true }),
  blackfire: sheet('blackfire', 448, 176, 16, 760, 0.035, 0.59, { loop: true }),
  blackburst: sheet('blackburst', 160, 192, 12, 800, 0.5, 0.81),
  ash: sheet('ash', 128, 192, 12, 1400, 0.5, 0.84, { loop: true }),
} as const satisfies Record<string, EpicSheet>;
export type EpicSheetName = keyof typeof EPIC_SHEETS;
export const epicUrl = (s: EpicSheet): string => `eidolons/fx/${s.sheet}.webp`;
export const epicGlowUrl = (s: EpicSheet): string => `eidolons/fx/${s.sheet}-glow.webp`;

/** The Eidolons whose call is the new one (the rest keep the old until their batch lands). */
export const EPIC_IDS: readonly string[] = ['askel', 'aurelan', 'nivra', 'voltara', 'gorm', 'vaelkhar'];
/** Which of the effect sheets each new call draws (warmed with it, and primed). */
export const EPIC_USES: Readonly<Record<string, readonly EpicSheetName[]>> = {
  askel: ['flamejet', 'plume', 'shimmer', 'dust', 'smoulder'],
  aurelan: ['dust', 'smoulder', 'column', 'lightwave', 'emblem'],
  nivra: ['dust', 'icewave', 'icewall', 'iceshatter', 'iceburst', 'steam'],
  voltara: ['dust', 'smoulder', 'pylon', 'arc', 'bolt', 'sparks', 'motes', 'discharge'],
  gorm: ['dust', 'mound', 'gpillar', 'gravel', 'grit', 'crumble'],
  vaelkhar: ['spot', 'chain', 'darkpuff', 'eyes', 'mistring', 'voidglow', 'blackfire', 'blackburst', 'ash'],
};
export const isEpic = (id: string): boolean => EPIC_IDS.includes(id);
/** A ground decal a new call lays on the tiles (laid by `render/groundSheet.ts`): its first `hot` frames cool, the rest fade. */
export type GroundDecal = StageSheet & { hot: number };
/** Voltara's lightning-fern burns (`epic_parts.py` `fern`): white-hot branches cooling to a dark scar, then fading. */
export const FERN: GroundDecal = { sheet: 'epic-fern', fw: 88, fh: 48, n: 8, cols: 8, ms: 0, foot: 24, hold: 3, hot: 3 };
/** Vaelkhar's scorched black rings, violet embers glowing in them (`epic_parts.py` `darkring`). */
export const DARK_RING: GroundDecal = { sheet: 'epic-darkring', fw: 88, fh: 48, n: 8, cols: 8, ms: 0, foot: 24, hold: 2, hot: 3 };
/** The ground decal each new call lays: Askel's burnt ground and coals for the fire and the light (the ground round the column's foot
 *  smoulders), Nivra's sheets of ice, Voltara's fern burns, Gorm's broken ground. */
export const EPIC_GROUND: Readonly<Record<string, GroundDecal>> = { askel: STAGED.askel.scorch, aurelan: STAGED.askel.scorch, nivra: STAGED.nivra.scorch, voltara: FERN, gorm: STAGED.gorm.scorch, vaelkhar: DARK_RING };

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

/** Askel, the Cinderhound: the beats (ms from the horn's end; EIDOLON-EPIC 3: no painted pass before them, and about twice the old
 *  show's length, every beat given room). */
export const ASKEL = {
  /** He sprints across the screen from the far side to where he will blast from, a trail of fire left behind him: his one crossing. */
  SPRINT: 0,
  SKID: 1700,
  /** Skids, turns to face the foes. */
  TURN: 1850,
  /** Rears up, the fire gathering in his throat. */
  REAR: 2500,
  /** Drops onto his forepaws and the torrent pours out of his jaws, reaching across the foes. */
  BLAST: 3800,
  REACH_MS: 420,
  /** The torrent stops. */
  STOP: 6100,
  /** He throws his head back and howls, embers rising from his throat. */
  HOWL: 6350,
  HOWL_END: 8350,
  /** He turns and runs off the way he came on. */
  AWAY: 8500,
  GONE: 9700,
  /** The scorched cone smoulders on until the fight runs again. */
  END: 10600,
};

/** Aurelan, the Lion of Dawn: the beats (ms after the painting has gone). */
export const AURELAN = {
  /** He walks in calmly from one side. */
  WALK: 0,
  /** Crouches and leaps over the field, landing on the far side (dust). */
  LEAP: 900,
  LIFT: 1050,
  LAND: 1600,
  /** Turns to face the foes. */
  TURN: 1750,
  /** The sun on his brow lights. */
  EMBLEM: 2050,
  /** Rears and slams his forefeet down. */
  REAR: 2700,
  SLAM: 3050,
  /** The column comes down on the foes' middle and swells; its wave races out; the hit lands as it does. */
  COLUMN: 3000,
  WAVE: 3250,
  HIT: 3400,
  /** The field goes to blinding white and comes back, the lion gone, the ground round the column's foot smouldering. */
  WHITE: 3800,
  FULL: 4300,
  BACK: 4500,
  CLEAR: 5300,
  END: 5800,
};

/** Nivra, the Rime Wyrm: the beats (ms after the painting has gone). */
export const NIVRA = {
  /** She slithers in from the side. */
  SLITHER: 0,
  /** Turns abruptly, coils, and slaps the ground in the foes' middle with her tail. */
  TURN: 1100,
  COIL: 1300,
  SLAP: 1850,
  /** The first hit, as the ice wave runs out; the ring's jagged walls rise behind it. */
  HIT1: 1900,
  WALLS: 2150,
  /** She leaps up off the top of the screen... */
  LEAP: 2700,
  GONE: 3150,
  /** ...and dives straight down through the ring and the ground: the shatter, the second hit. */
  DIVE: 3500,
  HIT2: 3750,
  END: 5400,
};

/** Voltara, the Copper Goddess: the beats (ms after the painting has gone). */
export const VOLTARA = {
  /** She strides in with a clockwork step and plants her copper staff. */
  STRIDE: 0,
  PLANT: 1000,
  PLANTED: 1200,
  /** Four pylons hammer into the ground round the foes, one at a time. */
  PYLON: 1350,
  PYLON_GAP: 260,
  /** Arcs jump pylon to pylon until the foes stand in a cage; the field darkens, static motes rise. */
  ARCS: 2450,
  ARC_GAP: 120,
  /** She lifts her staff; the bolt falls into it; she drives it down: the cage discharges, the hit. */
  LIFT: 2900,
  BOLT: 3300,
  DRIVE: 3450,
  HIT: 3550,
  /** The pylons smoke, fern burns on the ground, sparks crawl and die; she winds her key and walks off. */
  KEY: 4200,
  WALK: 4900,
  GONE: 5700,
  END: 5900,
};

/** Gorm, the Quarry Titan: the beats (ms after the painting has gone). */
export const GORM = {
  /** The ground trembles and a mound rises, building itself into the titan. */
  MOUND: 0,
  RISE: 500,
  BUILT: 1500,
  /** Two heavy steps towards the foes. */
  STEP1: 1750,
  STEP2: 2250,
  /** Raises his hammer and slams: the fault cracks out from the blow through the foes; pillars burst up along it one after another. */
  RAISE: 2450,
  SLAM: 3000,
  PILLAR_GAP: 110,
  HIT: 3080,
  /** He crumbles into rubble; the pillars sink. */
  CRUMBLE: 4300,
  END: 5900,
};

/** Vaelkhar, the Dragon King: the Shadow Hunt (ms after the painting has gone). */
export const VAELKHAR = {
  /** The light goes: the field drops to deep violet night, each foe in a cold spotlight; a low hum, a slow heartbeat. */
  DARK: 0,
  NIGHT: 900,
  /** The chains: each foe's shadow smokes and a chain rises from it, foe after foe, pinning it with a snap; a held moment. */
  CHAINS: 1000,
  CHAINS_MS: 1300,
  /** The king behind the dark: his eyes open high behind the foes, his head slides out of the black; the roar. */
  EYES: 2500,
  HEAD: 2900,
  ROAR: 3500,
  /** The hunt: he draws breath, the chains go taut; one torrent of black fire; each foe bursts, nearest first; the hit. */
  BREATH: 4000,
  TORRENT: 4600,
  HIT: 4700,
  BURST_GAP: 70,
  /** The dark lets go: the chains crumble to ash, his head sinks back, the eyes closing last; the sun returns. */
  LETGO: 5200,
  SINK: 5300,
  CLOSE: 6000,
  SUN: 5600,
  DAY: 7000,
  END: 7500,
};

const TIMES: Readonly<Record<string, EpicTimes>> = {
  askel: { build: ASKEL.REAR, hits: [ASKEL.BLAST + ASKEL.REACH_MS], after: ASKEL.HOWL_END, ms: ASKEL.END, stop: 140 },
  aurelan: { build: AURELAN.EMBLEM, hits: [AURELAN.HIT], after: AURELAN.WHITE, ms: AURELAN.END, stop: 120 },
  nivra: { build: NIVRA.COIL, hits: [NIVRA.HIT1, NIVRA.HIT2], after: NIVRA.HIT2 + 300, ms: NIVRA.END, stop: 150 },
  voltara: { build: VOLTARA.ARCS, hits: [VOLTARA.HIT], after: VOLTARA.KEY, ms: VOLTARA.END, stop: 130 },
  gorm: { build: GORM.RAISE, hits: [GORM.HIT], after: GORM.CRUMBLE, ms: GORM.END, stop: 160 },
  vaelkhar: { build: VAELKHAR.BREATH, hits: [VAELKHAR.HIT], after: VAELKHAR.LETGO, ms: VAELKHAR.END, stop: 150 },
};
export const epicTimes = (id: string): EpicTimes | undefined => TIMES[id];

/** The short call (Auto on, or the setting off after the first): the same beats, quicker, with no horn and no letterbox. */
export const EPIC_SHORT = 0.6;
/** EIDOLON-EPIC 3: no painted pass (the owner's call): the horn sounds, and the call opens straight on its creature. The pass's stretch is
 *  empty (`PASS` = `EXIT`), so its painting never shows; the short call has no horn either. */
const PASS_FULL = { PASS: 420, EXIT: 420 };
const PASS_SHORT = { PASS: 0, EXIT: 0 };
const PASS_OF: Readonly<Record<string, { PASS: number; EXIT: number }>> = {};

/** A new call's beats as the call's moment times (`eidolonRules.ts`), so the camera, the skip, the freeze and FREEZE-FIX's deadlines
 *  work on it as on any call: the sprite comes on as the painting goes, the build-up is the gathering, the strike its first hit, the
 *  aftermath and the resume its own. */
export function epicMoment(id: string, short: boolean): MomentTimes | undefined {
  const e = TIMES[id];
  if (!e) return undefined;
  const k = short ? EPIC_SHORT : 1;
  const pass = short ? PASS_SHORT : PASS_OF[id] ?? PASS_FULL;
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

/** How far (degrees) Askel's head goes back as he howls: his held pose tipped about his feet until the howl strip lands. */
export const HOWL_TIP = 13;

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
  if (t < A.HOWL) {
    // (the torrent: braced, leaning in, shuddering with it; easing back as it stops)
    const hold = 1 - seg(t, A.STOP, A.HOWL);
    return { ...base, rot: 10 * hold, heat: hold, shake: 2.2 * hold * (Math.sin(t * 0.09) + Math.sin(t * 0.23) * 0.5) };
  }
  if (t < A.AWAY) {
    // (the howl: his head thrown back, a tremble in him as it carries; settling as it ends)
    const k2 = easeOut(seg(t, A.HOWL, A.HOWL + 350)) * (1 - easeInOut(seg(t, A.HOWL_END - 250, A.AWAY)));
    return { ...base, rot: -HOWL_TIP * k2, lift: g.size * 0.03 * k2, heat: k2, shake: 1.1 * k2 * Math.sin(t * 0.11) };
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
  if (t < A.BLAST - 40 || t >= A.HOWL) return null;
  const reach = easeOut(seg(t, A.BLAST - 40, A.BLAST + A.REACH_MS));
  const alpha = 1 - seg(t, A.STOP, A.HOWL);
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

/** The places a show's creature stands on the ground (page px), which the camera keeps in its frame with the foes: Aurelan's take-off
 *  and landing, Nivra's stand (Askel's is his aim's apex, which the call adds itself). The figure stands up from each, `size` tall. */
export function standPoints(id: string, centre: P, W: number, H: number): { pts: P[]; size: number } {
  if (id === 'aurelan') {
    const g = aurelanGeo(centre, W, H);
    return { pts: [g.take, g.land], size: g.size };
  }
  if (id === 'nivra' || id === 'voltara') {
    const g = nivraGeo(centre, W, H);
    return { pts: [g.stand], size: g.size };
  }
  return { pts: [], size: figureSize(W, H) };
}

/* ------------------------------------------------------------------ Aurelan */

/** Aurelan's places: where he walks in from, where he leaps from and lands, the column's foot (the foes' middle), his ground line. */
export interface AurelanGeo {
  from: P;
  take: P;
  land: P;
  centre: P;
  size: number;
}

/** He walks in on the side of the screen away from where he will land, along a line a little in front of the foes, and leaps over to
 *  the other side, a fifth of the screen in from its edge. */
export function aurelanGeo(centre: P, W: number, H: number): AurelanGeo {
  const size = figureSize(W, H);
  const y = clamp(centre.y + H * 0.09, H * 0.25, H * 0.7);
  // (he lands on the side away from the foes' middle, so he turns to face them across the field; he comes on from the other side)
  const fromLeft = centre.x < W / 2;
  // (a quarter of the way in, and never nearer the edge than most of his width: the camera may frame the board a little closer)
  const m = Math.max(W * 0.25, size * 0.7);
  const edge = (left: boolean) => (left ? m : W - m);
  return { from: { x: fromLeft ? -size : W + size, y }, take: { x: edge(fromLeft), y }, land: { x: edge(!fromLeft), y }, centre, size };
}

/** Aurelan's pose (his painting faces right). */
export function aurelanPose(g: AurelanGeo, t0: number, k = 1): Pose | null {
  const t = t0 / k;
  const A = AURELAN;
  if (t < 0 || t >= A.FULL + 100) return null;
  const inDir: 1 | -1 = g.take.x >= g.from.x ? 1 : -1;
  const toFoes: 1 | -1 = g.centre.x >= g.land.x ? 1 : -1;
  const base: Pose = { x: g.land.x, y: g.land.y, face: toFoes, squash: 1, rot: 0, lift: 0, alpha: 1, heat: 0, shake: 0 };
  if (t < A.LEAP) {
    // (a calm walk: a slow sway, his head high)
    const w = easeInOut(seg(t, 0, A.LEAP)) * 0.15 + seg(t, 0, A.LEAP) * 0.85;
    return { ...base, x: lerp(g.from.x, g.take.x, w), y: g.from.y, face: inDir, lift: Math.abs(Math.sin(t / 150)) * g.size * 0.015, rot: Math.sin(t / 300) * 1.5 };
  }
  if (t < A.LAND + 150) {
    // (the crouch, the leap in a long arc over the field, the landing)
    const crouch = seg(t, A.LEAP, A.LIFT) * (1 - seg(t, A.LIFT, A.LIFT + 60));
    const air = seg(t, A.LIFT, A.LAND);
    const x = lerp(g.take.x, g.land.x, easeInOut(air));
    const hgt = Math.sin(air * Math.PI) * Math.max(g.size * 1.3, Math.abs(g.land.x - g.take.x) * 0.45);
    const land = seg(t, A.LAND, A.LAND + 150);
    const rot = air > 0 && air < 1 ? lerp(-16, 14, air) : 8 * crouch - 6 * (1 - land) * (t >= A.LAND ? 1 : 0);
    return { ...base, x, y: g.take.y, face: inDir, lift: hgt - g.size * 0.05 * crouch, squash: 1 + 0.08 * crouch, rot };
  }
  if (t < A.EMBLEM) {
    const tk = seg(t, A.TURN, A.EMBLEM - 40);
    return { ...base, face: tk < 0.5 ? inDir : toFoes, squash: t < A.TURN ? 1 : Math.max(0.08, Math.abs(Math.cos(tk * Math.PI))) };
  }
  if (t < A.REAR) {
    // (head lifted as the sun on his brow kindles)
    return { ...base, rot: -6 * seg(t, A.EMBLEM, A.EMBLEM + 300), heat: seg(t, A.EMBLEM, A.REAR - 100) };
  }
  // (rears, then slams his forefeet down; the light takes him in the white-out)
  const up = easeOut(seg(t, A.REAR, A.REAR + 220)) * (1 - easeIn(seg(t, A.SLAM - 130, A.SLAM)));
  const fade = 1 - seg(t, A.WHITE + 200, A.FULL);
  return { ...base, rot: -26 * up + 6 * seg(t, A.SLAM - 130, A.SLAM), lift: g.size * 0.08 * up, heat: 1, alpha: fade, shake: t >= A.SLAM && t < A.SLAM + 160 ? 2 * Math.sin(t * 0.3) : 0 };
}

/** Where the sun on his brow is (page px), from his pose: high at the front of his head. */
export const browOf = (g: AurelanGeo, p: Pose): P => ({ x: p.x + p.face * g.size * 0.2, y: p.y - p.lift - g.size * 0.74 });

/** The white-out (0 to 1 of the screen white) at `t`: up fast, held, and back slowly. Reduced motion: a soft fade, at most half. */
export function whiteOut(t0: number, k = 1, reduced = false): number {
  const t = t0 / k;
  const A = AURELAN;
  const a = t < A.WHITE ? 0 : t < A.FULL ? easeIn(seg(t, A.WHITE, A.FULL)) : t < A.BACK ? 1 : 1 - easeOut(seg(t, A.BACK, A.CLEAR));
  return reduced ? a * 0.45 : a * 0.96;
}

/* ------------------------------------------------------------------ Nivra */

/** Nivra's places: where she slithers in from, where she slaps from, the slap's point (the foes' middle), where she dives from. */
export interface NivraGeo {
  from: P;
  stand: P;
  centre: P;
  size: number;
}

export function nivraGeo(centre: P, W: number, H: number): NivraGeo {
  const size = figureSize(W, H);
  // (she comes in from the side nearer the foes' middle and passes it, so her turn faces her back on them: the painted turn's way)
  const fromLeft = centre.x < W / 2;
  const y = clamp(centre.y + H * 0.07, H * 0.25, H * 0.7);
  const sx = clamp(centre.x + (fromLeft ? 1 : -1) * W * 0.3, size * 0.7, W - size * 0.7);
  return { from: { x: fromLeft ? -size : W + size, y }, stand: { x: sx, y }, centre, size };
}

/** Nivra's pose (her painting faces right): the slither, the turn, the coil and the tail's slap, the leap off the top, the dive. `rot`
 *  turns her (degrees, + clockwise); in the dive she is head down. */
export function nivraPose(g: NivraGeo, t0: number, k = 1): Pose | null {
  const t = t0 / k;
  const N = NIVRA;
  if (t < 0 || t >= N.HIT2 + 60) return null;
  const inDir: 1 | -1 = g.stand.x >= g.from.x ? 1 : -1;
  const toFoes: 1 | -1 = g.centre.x >= g.stand.x ? 1 : -1;
  const base: Pose = { x: g.stand.x, y: g.stand.y, face: toFoes, squash: 1, rot: 0, lift: 0, alpha: 1, heat: 0, shake: 0 };
  if (t < N.TURN) {
    // (a serpent's glide: waves running through her, a rise and fall, a sway)
    const w = easeOut(seg(t, 0, N.TURN));
    return { ...base, x: lerp(g.from.x, g.stand.x, w), face: inDir, lift: Math.sin(t / 110) * g.size * 0.03, rot: Math.sin(t / 160) * 5, squash: 1 + Math.sin(t / 110 + 1) * 0.04 };
  }
  if (t < N.COIL) {
    // (an abrupt turn: snapped round in a moment)
    const tk = seg(t, N.TURN, N.TURN + 140);
    return { ...base, face: tk < 0.5 ? inDir : toFoes, squash: Math.max(0.08, Math.abs(Math.cos(tk * Math.PI))) };
  }
  if (t < N.LEAP) {
    // (she coils back, the tail raised, and whips it down on the foes' middle: a lunge towards them, then settling)
    const coil = easeOut(seg(t, N.COIL, N.SLAP - 120));
    const whip = easeIn(seg(t, N.SLAP - 120, N.SLAP));
    const settle = seg(t, N.SLAP, N.SLAP + 400);
    const lunge = whip * (1 - settle * 0.6) * g.size * 0.35;
    return { ...base, x: g.stand.x + toFoes * lunge, rot: (-18 * coil * (1 - whip) + 22 * whip * (1 - settle)) * toFoes, lift: g.size * 0.06 * coil * (1 - whip), shake: t >= N.SLAP && t < N.SLAP + 180 ? 2.5 * Math.sin(t * 0.35) : 0 };
  }
  if (t < N.DIVE) {
    // (the leap: up and off the top of the screen, stretching out head first)
    const up = easeIn(seg(t, N.LEAP + 120, N.GONE));
    const crouch = seg(t, N.LEAP, N.LEAP + 120) * (1 - up);
    return { ...base, lift: up * (g.stand.y + g.size * 1.2) - g.size * 0.05 * crouch, rot: -70 * toFoes * up, squash: 1 - 0.1 * crouch, alpha: t < N.GONE ? 1 : 0 };
  }
  // (the dive: head down out of the sky onto the ring's middle and through the ground)
  const fall = easeIn(seg(t, N.DIVE, N.HIT2));
  const top = -g.size * 1.2;
  const y = lerp(top, g.centre.y + g.size * 0.15, fall);
  return { ...base, x: g.centre.x, y, lift: 0, rot: 90 * toFoes, alpha: 1 - seg(t, N.HIT2 - 40, N.HIT2 + 40), shake: 0 };
}

/* ------------------------------------------------------------------ Voltara */

/** Voltara stands where Nivra does (`nivraGeo`: beside the foes, on the side she comes from) and walks off the way she came. Her pose:
 *  a clockwork stride (a step, a tick of a pause), the staff planted, lifted to the sky, driven down, the key wound, the walk off. */
export function voltaraPose(g: NivraGeo, t0: number, k = 1): Pose | null {
  const t = t0 / k;
  const V = VOLTARA;
  if (t < 0 || t >= V.GONE) return null;
  const inDir: 1 | -1 = g.stand.x >= g.from.x ? 1 : -1;
  const toFoes: 1 | -1 = g.centre.x >= g.stand.x ? 1 : -1;
  const base: Pose = { x: g.stand.x, y: g.stand.y, face: toFoes, squash: 1, rot: 0, lift: 0, alpha: 1, heat: 0, shake: 0 };
  // (a clockwork step: each 330 ms a quick stride, then a held tick)
  const clockwork = (ms: number, n: number) => {
    const i = Math.min(n, Math.floor(ms / 330));
    const f = Math.min(1, ((ms % 330) / 330) * 1.6);
    return Math.min(n, i + easeInOut(f)) / n;
  };
  if (t < V.PLANT) {
    const w = clockwork(t, 3);
    const ph = (t % 330) / 330;
    return { ...base, x: lerp(g.from.x, g.stand.x, w), face: inDir, lift: ph < 0.6 ? Math.sin((ph / 0.6) * Math.PI) * g.size * 0.025 : 0, rot: ph < 0.6 ? 2 : 0 };
  }
  if (t < V.LIFT) {
    // (the staff planted: a jolt through her, then standing commanding)
    const jolt = t >= V.PLANTED && t < V.PLANTED + 120 ? 1.5 : 0;
    return { ...base, shake: jolt * Math.sin(t * 0.5), heat: seg(t, V.ARCS, V.LIFT) };
  }
  if (t < V.KEY) {
    // (lifting the staff to the sky, arched back; the bolt; driving it down)
    const lift = easeOut(seg(t, V.LIFT, V.BOLT - 60));
    const drive = easeIn(seg(t, V.DRIVE - 80, V.DRIVE + 60));
    return { ...base, rot: -8 * lift * (1 - drive) + 6 * drive * (1 - seg(t, V.HIT + 200, V.KEY)), lift: g.size * 0.05 * lift * (1 - drive), heat: 1 - seg(t, V.HIT, V.KEY), shake: t >= V.BOLT && t < V.HIT + 100 ? 1.2 * Math.sin(t * 0.7) : 0 };
  }
  if (t < V.WALK) {
    // (winding the key on her back: two ratcheting twists)
    const tw = (t - V.KEY) % 350;
    return { ...base, rot: tw < 120 ? 4 * Math.sin((tw / 120) * Math.PI) : 0, squash: 1 - (tw < 120 ? 0.03 : 0) };
  }
  // (she turns and walks off the way she came, clockwork)
  const tk = seg(t, V.WALK, V.WALK + 200);
  const back: 1 | -1 = (-inDir) as 1 | -1;
  const w = t < V.WALK + 200 ? 0 : clockwork(t - V.WALK - 200, 2);
  return { ...base, x: lerp(g.stand.x, g.from.x, w), face: tk < 0.5 ? toFoes : back, squash: Math.max(0.08, Math.abs(Math.cos(tk * Math.PI))) };
}

/** Where her staff's head is (page px): held up over her as she lifts it, the bolt's mark. */
export const staffHead = (g: NivraGeo, p: Pose): P => ({ x: p.x + p.face * g.size * 0.22, y: p.y - p.lift - g.size * 1.02 });

/** How dark the field goes as the cage charges (0 to 1 of a shade), and lets go with the discharge. */
export function charge(t0: number, k = 1): number {
  const t = t0 / k;
  const V = VOLTARA;
  return seg(t, V.ARCS, V.BOLT) * (1 - seg(t, V.HIT, V.HIT + 500));
}

/* ------------------------------------------------------------------ Gorm */

/** Gorm's places: the mound he rises from, his two steps forward along the line to the foes, the slam's point. `from` and the line's
 *  direction come from the sim (`gormLine`: a tile and a half in front of the foes, the way with most foes on it). */
export interface GormGeo {
  mound: P;
  step1: P;
  stand: P;
  size: number;
}

export function gormGeo(from: P, toward: P, W: number, H: number): GormGeo {
  const size = Math.round(figureSize(W, H) * 1.15);
  const dx = toward.x - from.x;
  const dy = toward.y - from.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  // (he rises a little behind where he will stand, and closes the gap in two steps; kept inside the screen)
  const back = Math.min(W * 0.12, d * 0.4);
  const clampX = (x: number) => clamp(x, size * 0.45, W - size * 0.45);
  const mound = { x: clampX(from.x - (dx / d) * back), y: clamp(from.y - (dy / d) * back, H * 0.25, H * 0.72) };
  const stand = { x: clampX(from.x), y: clamp(from.y, H * 0.25, H * 0.72) };
  return { mound, step1: { x: (mound.x + stand.x) / 2, y: (mound.y + stand.y) / 2 }, stand, size };
}

/** Gorm's pose (his painting faces right). `face` turns him to the foes. */
export function gormPose(g: GormGeo, faceFoes: 1 | -1, t0: number, k = 1): Pose | null {
  const t = t0 / k;
  const G = GORM;
  if (t < G.RISE || t >= G.CRUMBLE + 700) return null;
  const base: Pose = { x: g.stand.x, y: g.stand.y, face: faceFoes, squash: 1, rot: 0, lift: 0, alpha: 1, heat: 0, shake: 0 };
  if (t < G.BUILT) {
    // (rising out of the mound: drawn up from under the ground as the stones grind into place)
    const r = easeOut(seg(t, G.RISE, G.BUILT));
    return { ...base, x: g.mound.x, y: g.mound.y, lift: -g.size * 0.85 * (1 - r), alpha: Math.min(1, r * 3), shake: 1.5 * (1 - r) * Math.sin(t * 0.6) };
  }
  if (t < G.RAISE) {
    // (two heavy steps: a lurch, the foot planted with a shudder)
    const s1 = easeInOut(seg(t, G.STEP1 - 250, G.STEP1));
    const s2 = easeInOut(seg(t, G.STEP2 - 250, G.STEP2));
    const x = s2 > 0 ? lerp(g.step1.x, g.stand.x, s2) : lerp(g.mound.x, g.step1.x, s1);
    const y = s2 > 0 ? lerp(g.step1.y, g.stand.y, s2) : lerp(g.mound.y, g.step1.y, s1);
    const lurch = Math.sin(Math.PI * (s2 > 0 && s2 < 1 ? s2 : s1 > 0 && s1 < 1 ? s1 : 0));
    const thud = (t >= G.STEP1 && t < G.STEP1 + 120) || (t >= G.STEP2 && t < G.STEP2 + 120);
    return { ...base, x, y, lift: lurch * g.size * 0.03, rot: lurch * 3, shake: thud ? 2 * Math.sin(t * 0.5) : 0 };
  }
  if (t < G.CRUMBLE) {
    // (the hammer raised overhead, a held moment, then the slam: he leans back, then crashes forward)
    const up = easeOut(seg(t, G.RAISE, G.SLAM - 160));
    const down = easeIn(seg(t, G.SLAM - 160, G.SLAM));
    return { ...base, rot: -10 * up * (1 - down) + 9 * down * (1 - seg(t, G.SLAM + 300, G.CRUMBLE)), lift: g.size * 0.03 * up * (1 - down), heat: up, shake: t >= G.SLAM && t < G.SLAM + 200 ? 3 * Math.sin(t * 0.5) : 0 };
  }
  // (he crumbles: sinking into his own rubble)
  const c = easeIn(seg(t, G.CRUMBLE, G.CRUMBLE + 700));
  return { ...base, lift: -g.size * 0.5 * c, squash: 1 + 0.15 * c, alpha: 1 - c };
}

/** How high a foe on a pillar is thrown (0 to 1 of its flight) `ms` after its pillar burst: up fast, a hang, down with a thud. */
export function tossOf(ms: number): number {
  if (ms < 0 || ms >= 700) return 0;
  const u = ms / 700;
  return Math.sin(Math.PI * Math.pow(u, 0.8));
}

/* ------------------------------------------------------------------ Vaelkhar */

/** How deep the night is (0 to 1) at `t`: it falls fast, holds through the hunt, and the sun returns slowly. */
export function nightOf(t0: number, k = 1): number {
  const t = t0 / k;
  const V = VAELKHAR;
  return easeOut(seg(t, V.DARK, V.NIGHT)) * (1 - easeInOut(seg(t, V.SUN, V.DAY)));
}

/** When the chain rises on the `i`th of `n` foes (nearest him first), and when its snap lands. */
export const chainAt = (i: number, n: number): number => VAELKHAR.CHAINS + Math.round((i * VAELKHAR.CHAINS_MS * 0.85) / Math.max(1, n));

/** His head: where it hangs (page px: its middle, behind and above the foes), its width, and how far it has come out of the dark (0 to
 *  1) and sunk back, with the roar's jolt. */
export interface HeadGeo {
  at: P;
  w: number;
}
export function headGeo(mid: P, W: number, H: number): HeadGeo {
  const w = Math.round(Math.min(W * 0.95, H * 0.5));
  return { at: { x: mid.x * 0.5 + W * 0.25, y: clamp(mid.y - H * 0.2, w * 0.3, H * 0.5) }, w };
}
export function headOut(t0: number, k = 1): number {
  const t = t0 / k;
  const V = VAELKHAR;
  return easeOut(seg(t, V.HEAD, V.HEAD + 1000)) * (1 - easeIn(seg(t, V.SINK, V.SINK + 900)));
}
/** His eyes' opening (0 shut to 1 open): open before his head shows, shut last as it sinks. */
export function eyesOpen(t0: number, k = 1): number {
  const t = t0 / k;
  const V = VAELKHAR;
  return easeOut(seg(t, V.EYES, V.EYES + 500)) * (1 - seg(t, V.CLOSE, V.CLOSE + 500));
}

/* ------------------------------------------------------------------ the painted motion strips */

/** A painted strip of a creature's motion (the owner's, `art-source/eidolon-epic/`, packed by `tools/eidolon-epic/pack_strips.py` to
 *  `src/art/eidolons/fx/motion-<id>-<beat>.webp`): its frame size (px) and count. */
export interface MotionStrip {
  name: string;
  fw: number;
  fh: number;
  n: number;
}
const strip = (id: string, beat: string, n: number, fw = 192, fh = fw): MotionStrip => ({ name: `motion-${id}-${beat}`, fw, fh, n });
export const motionUrl = (s: MotionStrip): string => `eidolons/fx/${s.name}.webp`;

/** How a strip is played over a stretch of the show (ms after the painting has gone): `once` from its first frame to its last over the
 *  stretch (then held), or `loop` at `fps`. `face` says how it is mirrored: `travel` (a side view, painted facing right: mirrored when the
 *  creature goes left), `foes` (painted turned to the foes up the screen on its left: mirrored when they stand to its right), `none`.
 *  `still` holds the creature where its code pose puts it, without the pose's leaps and leans (the strip carries them). */
export interface Segment {
  from: number;
  to: number;
  strip: MotionStrip;
  /** `hold`: one frame held throughout (`frame`, else the last): a stand-in pose until a strip lands. */
  mode: 'once' | 'loop' | 'hold';
  frame?: number;
  fps?: number;
  face: 'travel' | 'foes' | 'none';
  /** The pose's own lift is left off (a strip that rises or sinks in its own frame). */
  ground?: boolean;
  /** Drawn where the pose stands at the segment's start or end, still (a strip that travels in its own tall frame: Nivra's leap, dive). */
  anchor?: 'start' | 'end';
}

const A_ = { sprint: strip('askel', 'sprint', 24), turn: strip('askel', 'turn', 18), rear: strip('askel', 'rear', 24), blast: strip('askel', 'blast', 24), off: strip('askel', 'run-off', 18) };
const L_ = { walk: strip('aurelan', 'walk', 24), leap: strip('aurelan', 'leap', 24), land: strip('aurelan', 'land', 18), turn: strip('aurelan', 'turn', 18), emblem: strip('aurelan', 'emblem', 18), slam: strip('aurelan', 'slam', 24) };
const N_ = { slither: strip('nivra', 'slither', 24), turn: strip('nivra', 'turn', 18), slap: strip('nivra', 'tail-slap', 24), up: strip('nivra', 'leap-up', 18, 192, 384), dive: strip('nivra', 'dive', 18, 192, 384) };
const V_ = { stride: strip('voltara', 'stride', 24), plant: strip('voltara', 'plant', 18), lift: strip('voltara', 'lift', 24), key: strip('voltara', 'key-wind', 18), off: strip('voltara', 'walk-off', 18) };
const G_ = { build: strip('gorm', 'build', 24), step: strip('gorm', 'step', 24), slam: strip('gorm', 'slam', 24), crumble: strip('gorm', 'crumble', 24) };
const K_ = { eyes: strip('vaelkhar', 'eyes', 12, 288), emerge: strip('vaelkhar', 'emerge', 18, 288), roar: strip('vaelkhar', 'roar', 18, 288), breath: strip('vaelkhar', 'breath', 24, 288), sink: strip('vaelkhar', 'sink', 18, 288) };

/** Each creature's motions, beat by beat, timed to its show (the strips' key frames on the show's own moments: Askel's blast, Aurelan's
 *  slam on frame 14, Nivra's slap on frame 14, Voltara's bolt on frames 11 to 16 and her drive on 20, Gorm's steps on frames 9 and 21
 *  and his hammer on 16). */
export const MOTIONS: Readonly<Record<string, readonly Segment[]>> = {
  askel: [
    { from: ASKEL.SPRINT, to: ASKEL.SKID, strip: A_.sprint, mode: 'loop', fps: 40, face: 'travel' },
    { from: ASKEL.SKID, to: ASKEL.REAR, strip: A_.turn, mode: 'once', face: 'foes' },
    { from: ASKEL.REAR, to: ASKEL.BLAST, strip: A_.rear, mode: 'once', face: 'foes', ground: true },
    { from: ASKEL.BLAST, to: ASKEL.HOWL, strip: A_.blast, mode: 'loop', fps: 24, face: 'foes' },
    // (the howl: the end of his rear held until the owner's howl strip lands, `docs/notes/eidolon-epic-art-prompts.md` "askel-howl")
    { from: ASKEL.HOWL, to: ASKEL.AWAY, strip: A_.rear, mode: 'hold', face: 'foes', ground: true },
    { from: ASKEL.AWAY, to: ASKEL.AWAY + 600, strip: A_.off, mode: 'once', face: 'foes' },
    { from: ASKEL.AWAY + 600, to: ASKEL.GONE, strip: A_.sprint, mode: 'loop', fps: 40, face: 'travel' },
  ],
  aurelan: [
    { from: AURELAN.WALK, to: AURELAN.LEAP, strip: L_.walk, mode: 'loop', fps: 22, face: 'travel' },
    { from: AURELAN.LEAP, to: AURELAN.LAND, strip: L_.leap, mode: 'once', face: 'travel' },
    { from: AURELAN.LAND, to: AURELAN.LAND + 250, strip: L_.land, mode: 'once', face: 'travel', ground: true },
    { from: AURELAN.LAND + 250, to: AURELAN.EMBLEM, strip: L_.turn, mode: 'once', face: 'foes', ground: true },
    { from: AURELAN.EMBLEM, to: AURELAN.REAR, strip: L_.emblem, mode: 'once', face: 'foes', ground: true },
    { from: AURELAN.REAR, to: AURELAN.REAR + 600, strip: L_.slam, mode: 'once', face: 'foes', ground: true },
  ],
  nivra: [
    { from: NIVRA.SLITHER, to: NIVRA.TURN, strip: N_.slither, mode: 'loop', fps: 24, face: 'travel' },
    { from: NIVRA.TURN, to: NIVRA.COIL, strip: N_.turn, mode: 'once', face: 'foes', ground: true },
    { from: NIVRA.COIL, to: NIVRA.COIL + 900, strip: N_.slap, mode: 'once', face: 'foes', ground: true },
    { from: NIVRA.LEAP, to: NIVRA.GONE, strip: N_.up, mode: 'once', face: 'foes', ground: true, anchor: 'start' },
    { from: NIVRA.DIVE, to: NIVRA.HIT2 + 60, strip: N_.dive, mode: 'once', face: 'foes', ground: true, anchor: 'end' },
  ],
  voltara: [
    { from: VOLTARA.STRIDE, to: VOLTARA.PLANT, strip: V_.stride, mode: 'loop', fps: 24, face: 'travel' },
    { from: VOLTARA.PLANT, to: VOLTARA.PLANT + 450, strip: V_.plant, mode: 'once', face: 'foes', ground: true },
    { from: VOLTARA.LIFT, to: VOLTARA.LIFT + 750, strip: V_.lift, mode: 'once', face: 'foes', ground: true },
    { from: VOLTARA.KEY, to: VOLTARA.WALK, strip: V_.key, mode: 'once', face: 'foes', ground: true },
    { from: VOLTARA.WALK, to: VOLTARA.WALK + 450, strip: V_.off, mode: 'once', face: 'foes', ground: true },
    { from: VOLTARA.WALK + 450, to: VOLTARA.GONE, strip: V_.stride, mode: 'loop', fps: 24, face: 'travel' },
  ],
  gorm: [
    { from: GORM.RISE, to: 1375, strip: G_.build, mode: 'once', face: 'foes', ground: true },
    { from: 1375, to: 2375, strip: G_.step, mode: 'once', face: 'foes', ground: true },
    { from: 2467, to: 3267, strip: G_.slam, mode: 'once', face: 'foes', ground: true },
    { from: GORM.CRUMBLE, to: GORM.CRUMBLE + 700, strip: G_.crumble, mode: 'once', face: 'foes', ground: true },
  ],
  vaelkhar: [
    { from: VAELKHAR.EYES, to: VAELKHAR.EYES + 400, strip: K_.eyes, mode: 'once', face: 'none' },
    { from: VAELKHAR.HEAD, to: VAELKHAR.ROAR, strip: K_.emerge, mode: 'once', face: 'none' },
    { from: VAELKHAR.ROAR, to: VAELKHAR.BREATH, strip: K_.roar, mode: 'once', face: 'none' },
    { from: VAELKHAR.BREATH, to: VAELKHAR.TORRENT + 100, strip: K_.breath, mode: 'once', face: 'none' },
    { from: VAELKHAR.SINK, to: VAELKHAR.SINK + 1200, strip: K_.sink, mode: 'once', face: 'none' },
  ],
};

/** How a painted strip's frame is drawn for a creature drawn `size` tall: the painted creature fills about two thirds of its frame, and
 *  its feet stand on the line the prompts set (56 px up a 256 px frame; Voltara's 32, Gorm's 20; Nivra's tall leap and dive from their
 *  bottoms). */
export function stripBox(id: string, s: MotionStrip, size: number): { w: number; h: number; ox: number; oy: number } {
  const k = (size * 1.55) / s.fw;
  const oy = s.fh > s.fw ? 0.94 : id === 'voltara' ? 0.875 : id === 'gorm' ? 0.92 : 0.78;
  return { w: Math.round(s.fw * k), h: Math.round(s.fh * k), ox: 0.5, oy };
}

/** A point of a strip's frame (its own px) on the page, the strip drawn with its anchor at `at`, mirrored or not. */
export function stripPoint(id: string, s: MotionStrip, size: number, pt: readonly [number, number], at: P, flip: boolean): P {
  const b = stripBox(id, s, size);
  const k = b.w / s.fw;
  const dx = (pt[0] - s.fw * b.ox) * k;
  return { x: at.x + (flip ? -dx : dx), y: at.y + (pt[1] - s.fh * b.oy) * k };
}

/** EIDOLON-EPIC 3: where Askel's jaws are in each frame of his blast strip (its own px, painted facing left), so the torrent leaves his
 *  mouth frame by frame, mirrored with him (`tools/eidolon-epic/mouth.py` measures them off the strip). */
export const ASKEL_MOUTH: readonly (readonly [number, number])[] = [[25, 51], [25, 51], [23, 52], [22, 53], [21, 53], [20, 55], [19, 56], [18, 58], [17, 59], [18, 59], [18, 58], [18, 58], [18, 58], [19, 58], [21, 57], [22, 55], [23, 55], [23, 55], [23, 54], [23, 54], [23, 54], [24, 53], [25, 52], [25, 52]];
/** His jaws in the rear strip's last frame, the pose held for his howl until its strip lands (its own px). */
export const HOWL_MOUTH: readonly [number, number] = [44, 92];
export const ASKEL_REAR: MotionStrip = A_.rear;
/** The blast strip (for `stripPoint`). */
export const ASKEL_BLAST: MotionStrip = A_.blast;

/** Every strip a creature's show draws (warmed with it). */
export const motionStrips = (id: string): MotionStrip[] => [...new Map((MOTIONS[id] ?? []).map((s) => [s.strip.name, s.strip])).values()];

/** The strip and frame a creature shows at `t` ms into its show (`k`: the short call's pace), and its segment: the segment playing, or
 *  the last one's last frame held until the next begins (Vaelkhar's breath holds its last frames looping). Null before the first. */
export function motionAt(id: string, t0: number, k = 1): { seg: Segment; frame: number } | null {
  const segs = MOTIONS[id];
  if (!segs) return null;
  const t = t0 / k;
  let last: Segment | null = null;
  for (const seg of segs) {
    if (t < seg.from) break;
    last = seg;
    if (t < seg.to) {
      const n = seg.strip.n;
      if (seg.mode === 'hold') return { seg, frame: seg.frame ?? n - 1 };
      const frame = seg.mode === 'loop' ? Math.floor(((t - seg.from) * (seg.fps ?? 24)) / 1000) % n : Math.min(n - 1, Math.floor(((t - seg.from) / (seg.to - seg.from)) * n));
      return { seg, frame };
    }
  }
  if (!last) return null;
  // (held on its last frame; the Dragon King's breath holds its last nine looping, the head trembling with the force)
  if (last.strip === K_.breath) return { seg: last, frame: 15 + (Math.floor((t - last.to) / 60) % 9) };
  if (last.mode === 'hold') return { seg: last, frame: last.frame ?? last.strip.n - 1 };
  return { seg: last, frame: last.mode === 'loop' ? Math.floor(((t - last.from) * (last.fps ?? 24)) / 1000) % last.strip.n : last.strip.n - 1 };
}
