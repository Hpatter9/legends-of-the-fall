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
  // (EIDOLON-EPIC 3: the in-breath: embers spiralling in to his mouth at the middle)
  indraw: sheet('indraw', 192, 192, 16, 900, 0.5, 0.5, { lit: true, loop: true }),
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
  // (EIDOLON-EPIC 3: the dive's splash, its middle on the ground a little under the frame's middle)
  icesplash: sheet('icesplash', 384, 352, 16, 1300, 0.5, 0.66),
  steam: sheet('steam', 72, 160, 16, 1700, 0.5, 0.84, { loop: true }),
  pylon: sheet('pylon', 80, 208, 14, 760, 0.5, 0.845),
  arc: sheet('arc', 256, 64, 8, 320, 0, 0.5, { lit: true, loop: true }),
  bolt: sheet('bolt', 160, 560, 10, 600, 0.5, 0.895, { lit: true }),
  sparks: sheet('sparks', 96, 56, 10, 800, 0.5, 0.6, { lit: true, loop: true }),
  motes: sheet('motes', 160, 224, 12, 1400, 0.5, 0.82, { lit: true, loop: true }),
  discharge: sheet('discharge', 224, 224, 10, 560, 0.5, 0.65, { lit: true }),
  mound: sheet('mound', 224, 176, 14, 1300, 0.5, 0.65),
  // (EIDOLON-EPIC 3: Gorm's gathering: the stones' ring and the heap at its middle, on the ground a little under the frame's middle)
  rockring: sheet('rockring', 352, 272, 16, 1650, 0.5, 0.62),
  gpillar: sheet('gpillar', 128, 288, 16, 1700, 0.5, 0.73),
  gravel: sheet('gravel', 128, 128, 10, 600, 0.5, 0.7),
  grit: sheet('grit', 128, 192, 12, 1300, 0.5, 0.84, { loop: true }),
  crumble: sheet('crumble', 224, 224, 16, 1300, 0.5, 0.69),
  spot: sheet('spot', 112, 256, 8, 900, 0.5, 0.87, { loop: true }),
  chain: sheet('chain', 112, 160, 12, 900, 0.5, 0.66),
  // (EIDOLON-EPIC 3: his hooked chain, laid from its left end; the tear in the world under a foe is a ground decal, `TEAR`)
  hookchain: sheet('hookchain', 320, 48, 8, 600, 0.02, 0.6),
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
export const EPIC_IDS: readonly string[] = ['askel', 'aurelan', 'nivra', 'voltara', 'gorm', 'vaelkhar', 'duchess'];
/** Which of the effect sheets each new call draws (warmed with it, and primed). */
export const EPIC_USES: Readonly<Record<string, readonly EpicSheetName[]>> = {
  askel: ['flamejet', 'plume', 'indraw', 'shimmer', 'dust', 'smoulder', 'lightwave'],
  aurelan: ['dust', 'smoulder', 'column', 'lightwave', 'flamejet'],
  nivra: ['dust', 'icewave', 'icewall', 'iceshatter', 'iceburst', 'icesplash', 'steam'],
  voltara: ['dust', 'smoulder', 'pylon', 'arc', 'bolt', 'sparks', 'motes', 'discharge'],
  gorm: ['dust', 'rockring', 'gpillar', 'gravel', 'grit', 'crumble'],
  vaelkhar: ['hookchain', 'darkpuff', 'eyes', 'mistring', 'voidglow', 'blackfire', 'blackburst', 'ash'],
  duchess: ['dust', 'steam'],
};
export const isEpic = (id: string): boolean => EPIC_IDS.includes(id);
/** A ground decal a new call lays on the tiles (laid by `render/groundSheet.ts`): its first `hot` frames cool, the rest fade. */
export type GroundDecal = StageSheet & { hot: number };
/** Voltara's lightning-fern burns (`epic_parts.py` `fern`): white-hot branches cooling to a dark scar, then fading. */
export const FERN: GroundDecal = { sheet: 'epic-fern', fw: 88, fh: 48, n: 8, cols: 8, ms: 0, foot: 24, hold: 3, hot: 3 };
/** Vaelkhar's scorched black rings, violet embers glowing in them (`epic_parts.py` `darkring`). */
export const DARK_RING: GroundDecal = { sheet: 'epic-darkring', fw: 88, fh: 48, n: 8, cols: 8, ms: 0, foot: 24, hold: 2, hot: 3 };
/** EIDOLON-EPIC 3: the starlit tear in the world under each of Vaelkhar's foes (`epic_parts.py` `tear`; its frames by `tearFrame`). */
/** EIDOLON-EPIC 4: the glassy ice over Nivra's ring (`epic_parts.py` `icefloor`; its frames by `iceFrame`). */
export const ICEFLOOR: GroundDecal = { sheet: 'epic-icefloor', fw: 88, fh: 48, n: 16, cols: 16, ms: 0, foot: 24, hold: 6, hot: 4 };
/** OWNER-LIST D ("The ice shimmers too fast on the ice dragon attack"): how long the ice holds each frame of its glint (ms). It was
 *  110 (`ICE_GLINT_WAS`: about nine frames a second, the band of light crossing a tile every 0.88 s on every tile of the ring at once,
 *  which read as a strobe); now 280, about three and a half frames a second, a crossing every 2.24 s: two fifths of the old rate, a
 *  calm glitter. */
export const ICE_GLINT_MS = 280;
export const ICE_GLINT_WAS = 110;
/** The ice's frame at `t`: freezing on from `at` (0 to 3), the glint sweeping and the sparkles twinkling (4 to 11, a loop started `phase` ms
 *  late, so the glint travels over the field tile by tile), melting off from `melt` (12 to 15); -1 before and after. The glint's loop
 *  holds each frame `ICE_GLINT_MS`; a tile's `phase` is stretched by as much, so the band still lies over the field in the same shape
 *  (the same part of a frame from one tile to the next) and only crosses it slower. */
export function iceFrame(t: number, at: number, melt: number, phase: number, k = 1): number {
  if (t < at) return -1;
  const o = (t - at) / k;
  if (o < 280) return Math.min(3, Math.floor(o / 70));
  if (t < melt) return 4 + (Math.floor((o - 280) / ICE_GLINT_MS + phase / ICE_GLINT_WAS) % 8);
  const s = (t - melt) / k;
  return s < 1000 ? 12 + Math.min(3, Math.floor(s / 250)) : -1;
}
export const TEAR: GroundDecal = { sheet: 'epic-tear', fw: 112, fh: 64, n: 16, cols: 16, ms: 0, foot: 32, hold: 6, hot: 4 };
/** The ground decal each new call lays: Askel's burnt ground and coals for the fire and the light (the ground round the column's foot
 *  smoulders), Nivra's sheets of ice, Voltara's fern burns, Gorm's broken ground. */
export const EPIC_GROUND: Readonly<Record<string, GroundDecal>> = { askel: STAGED.askel.scorch, aurelan: STAGED.askel.scorch, nivra: ICEFLOOR, voltara: FERN, gorm: STAGED.gorm.scorch, vaelkhar: TEAR };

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

/** Aurelan, the Lion of Dawn: the beats (ms from the horn's end; EIDOLON-EPIC 3: twice the old show, the owner's "2 times the length":
 *  the walk, the leap, the landing, the emblem's charge and the slam each given more time, the column falling and spreading slowly). */
export const AURELAN = {
  /** He walks in calmly from one side. */
  WALK: 0,
  /** Crouches and leaps over the field, landing on the far side (dust). */
  LEAP: 1900,
  LIFT: 2250,
  LAND: 3300,
  /** Turns to face the foes. */
  TURN: 3800,
  /** The sun on his brow lights, and burns brighter. */
  EMBLEM: 4400,
  /** Rears and slams his forefeet down (the slam strip's blow, frame 14 of 24, on `SLAM`). */
  REAR: 5800,
  SLAM: 6440,
  /** The column comes down on the foes' middle, slowly, and swells; its wave races out; the hit lands as it does. */
  COLUMN: 6400,
  WAVE: 7300,
  HIT: 7450,
  /** The column burns on; the field goes to blinding white and comes back, the lion gone, the ground round the column's foot smouldering. */
  WHITE: 8600,
  FULL: 9300,
  BACK: 9700,
  CLEAR: 11100,
  END: 11800,
};

/** Nivra, the Rime Wyrm: the beats (ms from the horn's end; EIDOLON-EPIC 3: about twice the old show, the ring's walls standing and
 *  glinting a while before she leaps, a held breath with her gone before the dive). */
export const NIVRA = {
  /** She slithers in from the side. */
  SLITHER: 0,
  /** Turns abruptly, coils, and slaps the ground in the foes' middle with her tail (the slap strip's blow, frame 14 of 24, on `SLAP`). */
  TURN: 2000,
  COIL: 2400,
  SLAP: 3450,
  /** The first hit, as the ice wave runs out and the ground inside the ring freezes over; the ring's jagged walls rise behind it. */
  HIT1: 3500,
  WALLS: 3900,
  /** She coils down tight (`LEAP` to `SPRING`) and springs straight up off the top of the screen, fast... */
  LEAP: 5600,
  SPRING: 6250,
  GONE: 6470,
  /** ...and dives straight down through the ring and the ground: the splash and the shatter, the second hit. */
  DIVE: 7200,
  HIT2: 7650,
  END: 10400,
};

/** Voltara, the Copper Goddess: the beats (ms from the horn's end; EIDOLON-EPIC 3: about twice the old show: the pylons fall from the sky
 *  one by one, the cage crackles a long while, the lift strip's bolt (frames 11 to 16) and drive (20) on `BOLT` and `DRIVE`). */
export const VOLTARA = {
  /** She strides in with a clockwork step and plants her copper staff. */
  STRIDE: 0,
  PLANT: 2000,
  PLANTED: 2300,
  /** Four pylons drop out of the sky round the foes, one at a time, and hammer into their tiles (`PYLON_DROP` each). */
  PYLON: 2700,
  PYLON_GAP: 520,
  /** Arcs jump pylon to pylon until the foes stand in a cage; the field darkens, static motes rise, arcs crawl over the foes. */
  ARCS: 5000,
  ARC_GAP: 150,
  /** She lifts her staff; the bolt falls into it, branching; she drives it down: the cage discharges, the hit. */
  LIFT: 6000,
  BOLT: 6750,
  DRIVE: 7030,
  HIT: 7210,
  /** The pylons smoke, fern burns on the ground, sparks crawl and die; she winds her key and walks off. */
  KEY: 8800,
  WALK: 10000,
  GONE: 11400,
  END: 11800,
};
/** How long a pylon takes to fall from the sky to its tile (ms). */
export const PYLON_DROP = 420;

/** Gorm, the Quarry Titan: the beats (ms from the horn's end; EIDOLON-EPIC 3: about twice the old show: stones burst up in a ring and
 *  fly together into the heap his build strip rises from; the step strip's footfalls (frames 9 and 21) on `STEP1` and `STEP2`, the slam
 *  strip's blow (frame 16) on `SLAM`). */
export const GORM = {
  /** The ground trembles; a ring of stones bursts up out of it, hangs, and flies together into a heap (`rockring`). */
  MOUND: 0,
  ROCKS: 250,
  /** The heap builds itself into the titan (the build strip from its heap). */
  RISE: 1900,
  BUILT: 3575,
  /** Two heavy steps towards the foes. */
  STEP1: 4100,
  STEP2: 4800,
  /** Raises his hammer and holds it; slams: the fault cracks out from the blow through the foes; pillars burst up along it one after another. */
  RAISE: 5300,
  SLAM: 6300,
  PILLAR_GAP: 150,
  HIT: 6400,
  /** The dust hangs; he crumbles into rubble; the pillars sink. */
  CRUMBLE: 8900,
  END: 11300,
};
/** How long his crumbling takes (ms). */
export const CRUMBLE_MS = 1200;

/** Vaelkhar, the Dragon King: the Shadow Hunt (ms from the horn's end; EIDOLON-EPIC 3, the owner's new staging). */
export const VAELKHAR = {
  /** The camera pulls out over the whole field and the screen goes black, but for his targets, lit and brightened. */
  DARK: 0,
  NIGHT: 900,
  /** His eyes open in the shadow beyond the far edge, behind everyone; his head rises out of it; the roar. */
  EYES: 1300,
  HEAD: 1800,
  ROAR: 3000,
  /** Hooked chains, about three a foe, shot out of the dark in three batches; each latches on to an arm, the body or the legs, then goes
   *  taut and locks the foe where it stands. */
  CHAINS: 3700,
  CHAIN_BATCH: 450,
  CHAIN_SHOT: 260,
  /** He draws breath and the chains glow; he breathes, and the chains erupt in black flame (each foe bursting, nearest first). */
  BREATH: 5500,
  TORRENT: 6200,
  BURST_GAP: 70,
  /** Fire and darkness explode; the chains drag the foes down into the dark: a starlit tear opens under each (the first hit). */
  EXPLODE: 6900,
  HIT: 6950,
  DRAG_MS: 700,
  /** The dragon fades, colour comes back, and the tears seal over the fallen... */
  SINK: 7700,
  CLOSE: 8300,
  SUN: 7900,
  DAY: 9100,
  SEAL: 8300,
  /** ...and the foes that lived are spat back out of theirs, crashing down for more (the second hit, on them alone). */
  SPIT: 8900,
  HIT2: 9400,
  END: 10600,
};

/** Duchess, the Burden-Bearer: the Long Carry (ms from the horn's end; DUCHESS-EIDOLON, docs/notes/duchess-eidolon.md). */
export const DUCHESS = {
  /** The bells of the keep stop, the field goes dim, and she walks on, the small goat everyone knows. */
  HUSH: 0,
  WALK: 200,
  STAND: 2200,
  /** The heroes' wounds leave them (the sim lifts them on `CARRY`: the first tick let through) and drift to her as pale light; each that reaches
   *  her makes her greater, until she is the great beast. */
  CARRY: 2700,
  LIGHT_GAP: 260,
  LIGHT_MS: 1100,
  GROWN: 5400,
  /** One long low bleat. */
  BLEAT: 5500,
  /** She lowers her head, and runs the lane; the strike lands as she passes the foes' middle. */
  LOWER: 6300,
  RUN: 7000,
  HIT: 7450,
  OFF: 7950,
  /** The mist settles. She is standing where she first stood, small, without any of it. */
  BACK: 8500,
  END: 9900,
};

const TIMES: Readonly<Record<string, EpicTimes>> = {
  askel: { build: ASKEL.REAR, hits: [ASKEL.BLAST + ASKEL.REACH_MS], after: ASKEL.HOWL_END, ms: ASKEL.END, stop: 140 },
  aurelan: { build: AURELAN.EMBLEM, hits: [AURELAN.HIT], after: AURELAN.WHITE, ms: AURELAN.END, stop: 120 },
  nivra: { build: NIVRA.COIL, hits: [NIVRA.HIT1, NIVRA.HIT2], after: NIVRA.HIT2 + 300, ms: NIVRA.END, stop: 150 },
  voltara: { build: VOLTARA.ARCS, hits: [VOLTARA.HIT], after: VOLTARA.KEY, ms: VOLTARA.END, stop: 130 },
  gorm: { build: GORM.RAISE, hits: [GORM.HIT], after: GORM.CRUMBLE, ms: GORM.END, stop: 160 },
  duchess: { build: DUCHESS.CARRY, hits: [DUCHESS.CARRY, DUCHESS.HIT], after: DUCHESS.BACK, ms: DUCHESS.END, stop: 60 },
  vaelkhar: { build: VAELKHAR.BREATH, hits: [VAELKHAR.HIT, VAELKHAR.HIT2], after: VAELKHAR.SINK, ms: VAELKHAR.END, stop: 150 },
};
export const epicTimes = (id: string): EpicTimes | undefined => TIMES[id];

/** EIDOLON-RESTAGE: how long a creature whose strike ended the fight is still seen whole, and its fade (ms). */
export const LEAVE_AFTER_MS = 450;
export const LEAVE_FADE_MS = 400;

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
  /** EIDOLON-EPIC 3: how much bigger it is drawn (a share), a chest swelling with a breath. */
  swell?: number;
  /** EIDOLON-EPIC 4: drawn wider and taller by these (a coil pressed down, a body stretched by its launch). */
  stretch?: readonly [number, number];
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
    return { ...base, rot: -24 * r + 10 * down, lift: g.size * 0.12 * r, heat: seg(t, A.REAR + 100, A.BLAST), swell: swellOf(t) };
  }
  if (t < A.HOWL) {
    // (the torrent: braced, leaning in, shuddering with it; easing back as it stops)
    const hold = 1 - seg(t, A.STOP, A.HOWL);
    return { ...base, rot: 10 * hold, heat: hold, shake: 2.2 * hold * (Math.sin(t * 0.09) + Math.sin(t * 0.23) * 0.5) };
  }
  if (t < A.AWAY) {
    // (the howl: his head thrown back, a tremble in him as it carries; settling as it ends)
    const k2 = easeOut(seg(t, A.HOWL, A.HOWL + 350)) * (1 - easeInOut(seg(t, A.HOWL_END - 250, A.AWAY)));
    return { ...base, rot: -HOWL_TIP * k2, heat: k2, shake: 0.8 * k2 * Math.sin(t * 0.11) };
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

/** EIDOLON-EPIC 3: the tiles inside Nivra's ring (every tile of the board within `R` of its middle, square, as the sim's ring), each with
 *  how far out it lies (so the frost spreads outward with the wave). */
export function ringTiles(board: { w: number; d: number; tiles: readonly unknown[] }, cu: number, cv: number, R: number): { u: number; v: number; d: number }[] {
  const out: { u: number; v: number; d: number }[] = [];
  for (let v = Math.max(0, cv - R); v <= Math.min(board.d - 1, cv + R); v++)
    for (let u = Math.max(0, cu - R); u <= Math.min(board.w - 1, cu + R); u++) out.push({ u, v, d: Math.max(Math.abs(u - cu), Math.abs(v - cv)) });
  return out.sort((a, b) => a.d - b.d);
}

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
    // (EIDOLON-EPIC 4, the owner's notes: no drifting up. She coils down tight, pressed lower and wider like a spring, a tremble at the
    //  last; then bursts straight up, fast, stretched out tall and head up, off the top of the screen)
    //  The owner's coil-spring strip carries the coil and the climb; the pose keeps her place, a tremble before the burst, and how high she
    //  has gone (for the streaks under her))
    if (t < N.SPRING) return { ...base, shake: t > N.SPRING - 160 ? 1.6 * Math.sin(t * 0.9) : 0 };
    const u = easeIn(seg(t, N.SPRING, N.GONE));
    return { ...base, lift: u * (g.stand.y + g.size * 1.8), alpha: t < N.GONE ? 1 : 0 };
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
    const w = clockwork(t, 6);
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
  const w = t < V.WALK + 200 ? 0 : clockwork(t - V.WALK - 200, 4);
  return { ...base, x: lerp(g.stand.x, g.from.x, w), face: tk < 0.5 ? toFoes : back, squash: Math.max(0.08, Math.abs(Math.cos(tk * Math.PI))) };
}

/** Where her staff's head is (page px): held up over her as she lifts it, the bolt's mark. */
export const staffHead = (g: NivraGeo, p: Pose): P => ({ x: p.x + p.face * g.size * 0.22, y: p.y - p.lift - g.size * 1.02 });

/** EIDOLON-EPIC 3: every pair of the cage's four pylons (its sides and both diagonals), each with when it can first crackle: once both of
 *  its pylons are down (`landed[i]`, ms). */
export function pylonPairs(landed: readonly number[]): { a: number; b: number; from: number }[] {
  const out: { a: number; b: number; from: number }[] = [];
  for (let a = 0; a < landed.length; a++) for (let b = a + 1; b < landed.length; b++) out.push({ a, b, from: Math.max(landed[a], landed[b]) + 120 });
  return out.sort((x, y) => x.from - y.from);
}
/** Small arcs crawl over the caged foes: each foe to its nearest neighbour, each pair once, at most `max`. */
export function foeArcs(pts: readonly P[], max: number): [number, number][] {
  const out: [number, number][] = [];
  const key = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  const seen = new Set<string>();
  for (let i = 0; i < pts.length && out.length < max; i++) {
    let best = -1;
    let bd = Infinity;
    for (let j = 0; j < pts.length; j++) {
      if (j === i) continue;
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
      if (d < bd) [bd, best] = [d, j];
    }
    if (best < 0 || seen.has(key(i, best))) continue;
    seen.add(key(i, best));
    out.push([i, best]);
  }
  return out;
}
/** A crackling arc's light at `t` (ms): it flickers, out a beat in every few, never in step with the others (`seed`). */
export const crackle = (t: number, seed: number): number => {
  const beat = Math.floor((t + seed * 37) / 70);
  const h = ((beat * 2654435761 + seed * 97) >>> 0) % 7;
  return h === 0 ? 0 : h < 3 ? 0.55 : 1;
};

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

export function gormGeo(from: P, toward: P, W: number, H: number, formAt?: P | null): GormGeo {
  const size = Math.round(figureSize(W, H) * 1.15);
  const dx = toward.x - from.x;
  const dy = toward.y - from.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  // (he rises a little behind where he will stand, and closes the gap in two steps; kept inside the screen)
  const back = Math.min(W * 0.12, d * 0.4);
  const clampX = (x: number) => clamp(x, size * 0.45, W - size * 0.45);
  // (EIDOLON-EPIC 3: where he forms, when an empty patch was found for him: `gormSpot`)
  const mound = formAt ? { x: clampX(formAt.x), y: clamp(formAt.y, H * 0.25, H * 0.72) } : { x: clampX(from.x - (dx / d) * back), y: clamp(from.y - (dy / d) * back, H * 0.25, H * 0.72) };
  const stand = { x: clampX(from.x), y: clamp(from.y, H * 0.25, H * 0.72) };
  return { mound, step1: { x: (mound.x + stand.x) / 2, y: (mound.y + stand.y) / 2 }, stand, size };
}

/** EIDOLON-EPIC 3: the patch of tiles Gorm forms on: his footprint (`GORM_FOOT`: the tile and those round it) free of every living hero
 *  and foe and on the board, within `GORM_REACH` of the tile he will stand on to strike, nearest the foes (then nearest that tile); null when
 *  there is none (he forms where he did before). */
export const GORM_FOOT = 1;
export const GORM_REACH = 4;
export function gormSpot(board: { w: number; d: number }, units: readonly { u: number; v: number; alive: boolean; side: string }[], from: { u: number; v: number }): { u: number; v: number } | null {
  const live = units.filter((x) => x.alive);
  const foes = live.filter((x) => x.side === 'foe');
  const cheb = (a: { u: number; v: number }, b: { u: number; v: number }) => Math.max(Math.abs(a.u - b.u), Math.abs(a.v - b.v));
  const fu = Math.round(from.u);
  const fv = Math.round(from.v);
  let best: { u: number; v: number; foe: number; near: number } | null = null;
  for (let v = GORM_FOOT; v < board.d - GORM_FOOT; v++)
    for (let u = GORM_FOOT; u < board.w - GORM_FOOT; u++) {
      const here = { u, v };
      if (cheb(here, { u: fu, v: fv }) > GORM_REACH) continue;
      if (live.some((x) => cheb(x, here) <= GORM_FOOT)) continue;
      const foe = foes.length ? Math.min(...foes.map((f) => Math.hypot(f.u - u, f.v - v))) : 0;
      const near = Math.hypot(u - fu, v - fv);
      if (!best || foe < best.foe - 1e-9 || (Math.abs(foe - best.foe) < 1e-9 && near < best.near)) best = { u, v, foe, near };
    }
  return best && { u: best.u, v: best.v };
}

/** Gorm's pose (his painting faces right). `face` turns him to the foes. */
export function gormPose(g: GormGeo, faceFoes: 1 | -1, t0: number, k = 1): Pose | null {
  const t = t0 / k;
  const G = GORM;
  if (t < G.RISE || t >= G.CRUMBLE + CRUMBLE_MS) return null;
  const base: Pose = { x: g.stand.x, y: g.stand.y, face: faceFoes, squash: 1, rot: 0, lift: 0, alpha: 1, heat: 0, shake: 0 };
  if (t < G.BUILT) {
    // (the heap the stones flew into building itself up into him where he stands: no longer drawn up from under the ground)
    const r = easeOut(seg(t, G.RISE, G.BUILT));
    return { ...base, x: g.mound.x, y: g.mound.y, alpha: Math.min(1, seg(t, G.RISE, G.RISE + 200)), shake: 1.2 * (1 - r) * Math.sin(t * 0.6) };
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
  const c = easeIn(seg(t, G.CRUMBLE, G.CRUMBLE + CRUMBLE_MS));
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
export const chainAt = (i: number, n: number): number => VAELKHAR.CHAINS + Math.min(2, Math.floor((i * 3) / Math.max(1, n))) * VAELKHAR.CHAIN_BATCH;
/** EIDOLON-EPIC 3: the hooked chains on a foe `h` px tall standing at `foot`: where each comes out of the dark (on the ground round it,
 *  `reach` px off) and the part of the foe it latches on to (an arm, the body, the legs), and when it is shot (`at`, after its batch's
 *  start). Three a foe, two on the saver. */
export interface HookChain {
  from: P;
  to: P;
  at: number;
}
export function hookChains(foot: P, h: number, reach: number, batchAt: number, n = 3): HookChain[] {
  const out: HookChain[] = [];
  const parts: P[] = [{ x: foot.x - h * 0.16, y: foot.y - h * 0.55 }, { x: foot.x + h * 0.04, y: foot.y - h * 0.38 }, { x: foot.x + h * 0.12, y: foot.y - h * 0.1 }];
  const from: P[] = [{ x: foot.x - reach, y: foot.y + reach * 0.18 }, { x: foot.x + reach * 0.95, y: foot.y + reach * 0.32 }, { x: foot.x + reach * 0.35, y: foot.y + reach * 0.55 }];
  for (let i = 0; i < n; i++) out.push({ from: from[i], to: parts[i], at: batchAt + i * 70 });
  return out;
}
/** How far a chain has reached (a share of its length), how slack it hangs (1 slack to 0 taut), its whip as it flies (radians), and the
 *  bite and the snap (each 1 at its moment, fading), `ms` after it was shot. EIDOLON-EPIC 4, the owner's notes: it springs out of the dark
 *  fast with a whip, overshoots and springs back as its hook bites (a flash), hangs a moment, then snaps taut, jolting the foe. */
export const CHAIN_SNAP = 480;
export function chainReach(ms: number, k = 1): { reach: number; taut: number; slack: number; whip: number; bite: number; snap: number } {
  const t = ms / k;
  const S = VAELKHAR.CHAIN_SHOT;
  const fly = seg(t, 0, S);
  // (out fast, past its mark, and springing back to it)
  const reach = t < S ? easeOut(fly) * 1.12 : 1 + 0.12 * Math.exp(-(t - S) / 60) * Math.cos(((t - S) / 140) * Math.PI);
  const whip = t < S ? 0.16 * Math.sin(fly * Math.PI * 2.5) * (1 - fly) : 0;
  const slack = t < S ? 1 : 1 - easeIn(seg(t, CHAIN_SNAP - 40, CHAIN_SNAP));
  const bite = t >= S ? Math.max(0, 1 - (t - S) / 160) : 0;
  const snap = t >= CHAIN_SNAP ? Math.max(0, 1 - (t - CHAIN_SNAP) / 140) : 0;
  return { reach: Math.max(0, reach), taut: 1 - slack, slack, whip, bite, snap };
}
/** A tear's frame (`epic-tear`: 0 to 3 tearing open, 4 to 11 twinkling, 12 to 15 sealing) at `t`: opening at `open`, sealing at `seal`;
 *  -1 before and after. */
export function tearFrame(t: number, open: number, seal: number, k = 1): number {
  if (t < open) return -1;
  const o = (t - open) / k;
  if (o < 280) return Math.min(3, Math.floor(o / 70));
  if (t < seal) return 4 + (Math.floor((o - 280) / 110) % 8);
  const s = (t - seal) / k;
  return s < 480 ? 12 + Math.min(3, Math.floor(s / 120)) : -1;
}
/** How far a foe is dragged down into its tear (px, below 0) and thrown back out (above 0) at `t`: sinking from `HIT`, held under, and,
 *  for one left standing, spat up at `SPIT` to crash down at `HIT2`. */
export function dragOf(t0: number, k: number, h: number, survives: boolean): number {
  const t = t0 / k;
  const V = VAELKHAR;
  const down = -h * 0.35 * easeIn(seg(t, V.HIT, V.HIT + V.DRAG_MS));
  if (!survives || t < V.SPIT) return t < V.SPIT || !survives ? down : 0;
  if (t >= V.HIT2) return 0;
  // (out of the tear in an arc: up high and down hard)
  const u = seg(t, V.SPIT, V.HIT2);
  return lerp(down, 0, u) + Math.sin(Math.PI * u) * h * 1.1;
}

/** His head: where it hangs (page px: its middle, behind and above the foes), its width, and how far it has come out of the dark (0 to
 *  1) and sunk back, with the roar's jolt. */
export interface HeadGeo {
  at: P;
  w: number;
}
export function headGeo(mid: P, W: number, H: number, top?: number, view: Frame = { zoom: 1, tx: 0, ty: 0 }): HeadGeo {
  const w = Math.round(Math.min(W * 0.95, H * 0.5) / view.zoom);
  if (top === undefined) return { at: { x: mid.x * 0.5 + W * 0.25, y: clamp(mid.y - H * 0.2, w * 0.3, H * 0.5) }, w };
  // (EIDOLON-EPIC 3: behind the field, beyond its far edge: his head wholly above `top`, the highest of his targets (page px, unframed),
  //  so he never covers one, and below the screen's top as `view` frames it; smaller if the room above them is short)
  // (and below the black bar the call draws across the top, which cut his crown off: `.ecBars`)
  const y0 = (H * 0.095 - view.ty) / view.zoom;
  const cx = (W / 2 - view.tx) / view.zoom;
  const room = Math.max((H * 0.12) / view.zoom, top - y0);
  const fit = Math.round(Math.min(w, room / (HEAD_SHARE * 1.08)));
  const hh = fit * HEAD_SHARE;
  return { at: { x: cx + (mid.x - cx) * 0.3, y: top - hh / 2 }, w: fit };
}
/** A camera's frame of the board's picture: a page point p is seen at p * zoom + (tx, ty). */
export interface Frame {
  zoom: number;
  tx: number;
  ty: number;
}
/** EIDOLON-EPIC 3: Vaelkhar's frame: pulled out over the whole battlefield (`pts`: every fighter's feet, page px), at most the whole picture,
 *  its far edge brought down past half way down the screen so his head has the room behind it. The picture's own edge may
 *  come into view: it is under his dark. */
export function vaelkharFrame(pts: readonly P[], W: number, H: number): Frame {
  if (!pts.length) return { zoom: 1, tx: 0, ty: 0 };
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const top = H * 0.54, bottom = H * 0.84;
  const zoom = clamp(Math.min(1, (W * 0.9) / Math.max(1, x1 - x0 + W * 0.15), (bottom - top) / Math.max(1, y1 - y0)), 0.6, 1);
  return { zoom, tx: W / 2 - ((x0 + x1) / 2) * zoom, ty: top - y0 * zoom };
}
/** How tall his head is drawn, a share of its width: his painted strips' square frames (the painting's crop, `HEAD_CROP`, is shorter). */
export const HEAD_SHARE = 1.05;
export function headOut(t0: number, k = 1): number {
  const t = t0 / k;
  const V = VAELKHAR;
  return easeOut(seg(t, V.HEAD, V.HEAD + 1000)) * (1 - easeIn(seg(t, V.SINK, V.SINK + 1100)));
}
/** His eyes' opening (0 shut to 1 open): open before his head shows, shut last as it sinks. */
export function eyesOpen(t0: number, k = 1): number {
  const t = t0 / k;
  const V = VAELKHAR;
  return easeOut(seg(t, V.EYES, V.EYES + 500)) * (1 - seg(t, V.CLOSE, V.CLOSE + 500));
}

/* ------------------------------------------------------------------ Duchess */

/** Where Duchess stands (the heroes' end of her lane, kept on the screen), where she walks on from, where her run ends (off the screen,
 *  along the lane), and her sizes (px, hooves to horn tips): the goat, and the great beast that fills the board. */
export interface DuchessGeo {
  from: P;
  stand: P;
  off: P;
  /** The way her lane runs on the screen: 1 to the right. */
  dir: 1 | -1;
  small: number;
  great: number;
}

/** `near` and `far`: the lane's two ends on the page; `foes`: the middle of the foes in it, which she runs through (she stands inside the screen,
 *  so a board seen turned may put her lane's own end off it). */
export function duchessGeo(near: P, far: P, W: number, H: number, foes?: P): DuchessGeo {
  const small = Math.round(figureSize(W, H) * 0.42);
  const great = Math.round(Math.min(W * 0.78, H * 0.38));
  // (room for the beast at her side of the screen, her horns and all that hangs in them clear of the bars over it, and her hooves of the hero rows under the board)
  const stand = { x: clamp(near.x, W * 0.4, W * 0.6), y: clamp(near.y, Math.max(H * 0.42, great * 1.1 + H * 0.1), H * 0.58) };
  // (through the foes from where she stands, unless they are on top of her: then the lane's own way)
  const aim = foes && Math.hypot(foes.x - stand.x, foes.y - stand.y) > W * 0.15 ? foes : null;
  const dx = aim ? aim.x - stand.x : far.x - near.x;
  const dy = aim ? aim.y - stand.y : far.y - near.y;
  const dir: 1 | -1 = dx >= 0 ? 1 : -1;
  const d = Math.max(1, Math.hypot(dx, dy));
  // (on along the lane until she is wholly off the screen, by its side or over its top)
  const side = (dir > 0 ? W - stand.x : stand.x) + great * 0.6;
  const go = Math.min(side / Math.max(0.01, Math.abs(dx / d)), dy < 0 ? (stand.y + 10) / Math.max(0.01, -dy / d) : (H - stand.y + great) / Math.max(0.01, dy / d));
  return { from: { x: dir > 0 ? -small : W + small, y: stand.y }, stand, off: { x: stand.x + (dx / d) * go, y: stand.y + (dy / d) * go }, dir, small, great };
}

/** How far she has grown at `t`, 0 (the goat) to 1 (the great beast): a step for each light that reaches her, `lights` of them. */
export function duchessGrown(t0: number, lights: number, k = 1): number {
  const t = t0 / k;
  const D = DUCHESS;
  const n = Math.max(1, lights);
  const first = D.CARRY + D.LIGHT_MS;
  const gap = (D.GROWN - 300 - first) / n;
  let g = 0;
  for (let i = 0; i < n; i++) g += easeInOut(seg(t, first + i * gap, first + i * gap + 420)) / n;
  return g;
}

/** Duchess at `t`: her place, the size she is drawn at, and how much of her is the goat and how much the beast (each 0 to 1). Null once the
 *  goat who came back has been standing until the end. */
export function duchessPose(g: DuchessGeo, lights: number, t0: number, k = 1): { x: number; y: number; size: number; goat: number; beast: number; walking: boolean; rot: number } | null {
  const t = t0 / k;
  const D = DUCHESS;
  if (t >= D.END) return null;
  const at = { ...g.stand, size: g.small, goat: 1, beast: 0, walking: false, rot: 0 };
  if (t < D.STAND) {
    const w = seg(t, D.WALK, D.STAND);
    return { ...at, x: lerp(g.from.x, g.stand.x, w), goat: t < D.WALK ? 0 : 1, walking: true };
  }
  if (t >= D.OFF) return { ...at, goat: easeOut(seg(t, D.BACK, D.BACK + 500)) * (1 - seg(t, D.END - 300, D.END)) };
  const grown = duchessGrown(t0, lights, k);
  // (the goat gives way to the beast in the mist, early in the growing)
  const beast = seg(grown, 0.15, 0.4);
  const run = easeIn(seg(t, D.RUN, D.OFF));
  const low = easeInOut(seg(t, D.LOWER, D.RUN));
  return {
    x: lerp(g.stand.x, g.off.x, run) - g.dir * low * (1 - seg(t, D.RUN, D.RUN + 200)) * g.great * 0.06,
    y: lerp(g.stand.y, g.off.y, run) - Math.abs(Math.sin((t - D.RUN) / 95)) * (t > D.RUN ? g.great * 0.05 : 0),
    size: lerp(g.small, g.great, grown) * (1 - run * 0.25),
    goat: 1 - beast, beast, walking: false,
    rot: 14 * low,
  };
}

/** The hush over the field: down as the bells stop, held while she gathers, let go as she runs. */
export const duchessHush = (t0: number, k = 1): number => {
  const t = t0 / k;
  return easeInOut(seg(t, DUCHESS.HUSH, DUCHESS.STAND)) * (1 - seg(t, DUCHESS.HIT, DUCHESS.BACK));
};

/** When she passes a foe standing `along` (0 to 1) of the way down her run (ms, paced). */
export const duchessPasses = (along: number, k = 1): number => (DUCHESS.RUN + (DUCHESS.OFF - DUCHESS.RUN) * Math.cbrt(clamp(along))) * k;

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
  /** `hold`: one frame held throughout (`frame`, else the last): a stand-in pose until a strip lands. `keys`: the strip's frames at
   *  times through the segment (`keys`: ms after its start, frame; between them the frame steps evenly): a strip retimed, or played
   *  backwards, to stand in for another beat. */
  mode: 'once' | 'loop' | 'hold' | 'keys';
  frame?: number;
  keys?: readonly (readonly [number, number])[];
  fps?: number;
  face: 'travel' | 'foes' | 'none';
  /** The pose's own lift is left off (a strip that rises or sinks in its own frame). */
  ground?: boolean;
  /** Drawn where the pose stands at the segment's start or end, still (a strip that travels in its own tall frame: Nivra's leap, dive). */
  anchor?: 'start' | 'end';
}

/** EIDOLON-EPIC 4: Askel's in-breath, the owner's askel-inhale strip timed through `ASKEL.REAR` to `BLAST`: planting and pulling back
 *  and up to the full breath (frames 0 to 10, `INHALE_TOP` ms), held at the top (10 to 13), then the snap forward into the blast's pose
 *  (14 to 17) as the torrent fires. */
export const INHALE_TOP = 850;
export const INHALE_HOLD = 300;
export const INHALE_KEYS: readonly (readonly [number, number])[] = [[0, 0], [INHALE_TOP, 10], [INHALE_TOP + INHALE_HOLD, 13], [ASKEL.BLAST - ASKEL.REAR, 17]];
/** His howl, the owner's askel-howl strip: the rise (frames 0 to 5, `HOWL_RISE`), the held howl, his throat pulsing (5 to 15), and the fall
 *  back to the blast's pose (15 to 19, `HOWL_FALL`). */
export const HOWL_RISE = 500;
export const HOWL_FALL = 500;
export const HOWL_KEYS: readonly (readonly [number, number])[] = [[0, 0], [HOWL_RISE, 5], [ASKEL.AWAY - ASKEL.HOWL - HOWL_FALL, 15], [ASKEL.AWAY - ASKEL.HOWL, 19]];
/** Aurelan's slam strip's length, and its blow's frame (the owner's redraw: his forepaws strike on frame 11 of 24), which falls on
 *  `AURELAN.SLAM`. */
export const SLAM_MS = 1100;
export const SLAM_FRAME = 11;
const A_ = { sprint: strip('askel', 'sprint', 24), turn: strip('askel', 'turn', 18), rear: strip('askel', 'rear', 24), blast: strip('askel', 'blast', 24), off: strip('askel', 'run-off', 18), inhale: strip('askel', 'inhale', 18), howl: strip('askel', 'howl', 20) };
const L_ = { walk: strip('aurelan', 'walk', 24), leap: strip('aurelan', 'leap', 24), land: strip('aurelan', 'land', 18), turn: strip('aurelan', 'turn', 18), emblem: strip('aurelan', 'emblem', 18), slam: strip('aurelan', 'slam', 24) };
const N_ = { slither: strip('nivra', 'slither', 24), turn: strip('nivra', 'turn', 18), slap: strip('nivra', 'tail-slap', 24), spring: strip('nivra', 'coil-spring', 18, 192, 384), dive: strip('nivra', 'dive', 18, 192, 384) };
/** Her coil and spring's frames through `LEAP` to `GONE`: the coil, the burst on `SPRING`, the launch. */
const COIL_KEYS: readonly (readonly [number, number])[] = [[0, 0], [NIVRA.SPRING - NIVRA.LEAP - 120, 7], [NIVRA.SPRING - NIVRA.LEAP, 9], [NIVRA.GONE - NIVRA.LEAP, 17]];
const V_ = { stride: strip('voltara', 'stride', 24), plant: strip('voltara', 'plant', 18), lift: strip('voltara', 'lift', 24), key: strip('voltara', 'key-wind', 18), off: strip('voltara', 'walk-off', 18) };
const G_ = { build: strip('gorm', 'build', 24), step: strip('gorm', 'step', 24), slam: strip('gorm', 'slam', 24), crumble: strip('gorm', 'crumble', 24) };
/** Duchess's three strips, the owner's (`motion-gather`, `-lower`, `-charge`, packed by tools/duchess-eidolon/pack.py), and the goat she comes as and goes home as: her fourth
 *  look's stride (six frames) and standing (the seventh). */
export const DUCHESS_GOAT: MotionStrip = strip('duchess', 'goat', 7, 144);
const D_ = { gather: strip('duchess', 'gather', 24, 288), lower: strip('duchess', 'lower', 18, 288), charge: strip('duchess', 'charge', 24, 288) };
const K_ = { eyes: strip('vaelkhar', 'eyes', 12, 288), emerge: strip('vaelkhar', 'emerge', 18, 288), roar: strip('vaelkhar', 'roar', 18, 288), breath: strip('vaelkhar', 'breath', 24, 288), sink: strip('vaelkhar', 'sink', 18, 288) };

/** Each creature's motions, beat by beat, timed to its show (the strips' key frames on the show's own moments: Askel's blast, Aurelan's
 *  slam on frame 14, Nivra's slap on frame 14, Voltara's bolt on frames 11 to 16 and her drive on 20, Gorm's steps on frames 9 and 21
 *  and his hammer on 16). */
export const MOTIONS: Readonly<Record<string, readonly Segment[]>> = {
  askel: [
    { from: ASKEL.SPRINT, to: ASKEL.SKID, strip: A_.sprint, mode: 'loop', fps: 40, face: 'travel' },
    { from: ASKEL.SKID, to: ASKEL.REAR, strip: A_.turn, mode: 'once', face: 'foes' },
    { from: ASKEL.REAR, to: ASKEL.BLAST, strip: A_.inhale, mode: 'keys', keys: INHALE_KEYS, face: 'foes', ground: true },
    { from: ASKEL.BLAST, to: ASKEL.HOWL, strip: A_.blast, mode: 'loop', fps: 24, face: 'foes' },
    // (the howl: the end of his rear held until the owner's howl strip lands, `docs/notes/eidolon-epic-art-prompts.md` "askel-howl")
    { from: ASKEL.HOWL, to: ASKEL.AWAY, strip: A_.howl, mode: 'keys', keys: HOWL_KEYS, face: 'foes', ground: true },
    { from: ASKEL.AWAY, to: ASKEL.AWAY + 600, strip: A_.off, mode: 'once', face: 'foes' },
    { from: ASKEL.AWAY + 600, to: ASKEL.GONE, strip: A_.sprint, mode: 'loop', fps: 40, face: 'travel' },
  ],
  aurelan: [
    { from: AURELAN.WALK, to: AURELAN.LEAP, strip: L_.walk, mode: 'loop', fps: 22, face: 'travel' },
    { from: AURELAN.LEAP, to: AURELAN.LAND, strip: L_.leap, mode: 'once', face: 'travel' },
    { from: AURELAN.LAND, to: AURELAN.TURN, strip: L_.land, mode: 'once', face: 'travel', ground: true },
    { from: AURELAN.TURN, to: AURELAN.EMBLEM, strip: L_.turn, mode: 'once', face: 'foes', ground: true },
    { from: AURELAN.EMBLEM, to: AURELAN.REAR, strip: L_.emblem, mode: 'once', face: 'foes', ground: true },
    { from: AURELAN.SLAM - Math.round((SLAM_MS * SLAM_FRAME) / 24), to: AURELAN.SLAM - Math.round((SLAM_MS * SLAM_FRAME) / 24) + SLAM_MS, strip: L_.slam, mode: 'once', face: 'foes', ground: true },
  ],
  nivra: [
    { from: NIVRA.SLITHER, to: NIVRA.TURN, strip: N_.slither, mode: 'loop', fps: 24, face: 'travel' },
    { from: NIVRA.TURN, to: NIVRA.COIL, strip: N_.turn, mode: 'once', face: 'foes', ground: true },
    { from: NIVRA.COIL, to: NIVRA.COIL + 1800, strip: N_.slap, mode: 'once', face: 'foes', ground: true },
    // (EIDOLON-EPIC 4: her coil and spring, the owner's nivra-coil-spring strip (PR #792): coiling down tight (frames 0 to 7) until just
    //  before `SPRING`, the burst (8, 9) on it, and the launch straight up out of the top of its frame (10 to 17) by `GONE`; drawn where she
    //  stands, the strip carrying the climb)
    { from: NIVRA.LEAP, to: NIVRA.GONE, strip: N_.spring, mode: 'keys', keys: COIL_KEYS, face: 'foes', ground: true, anchor: 'start' },
    { from: NIVRA.DIVE, to: NIVRA.HIT2 + 60, strip: N_.dive, mode: 'once', face: 'foes', ground: true, anchor: 'end' },
  ],
  voltara: [
    { from: VOLTARA.STRIDE, to: VOLTARA.PLANT, strip: V_.stride, mode: 'loop', fps: 24, face: 'travel' },
    { from: VOLTARA.PLANT, to: VOLTARA.PLANT + 700, strip: V_.plant, mode: 'once', face: 'foes', ground: true },
    { from: VOLTARA.LIFT, to: VOLTARA.LIFT + 1400, strip: V_.lift, mode: 'once', face: 'foes', ground: true },
    { from: VOLTARA.KEY, to: VOLTARA.WALK, strip: V_.key, mode: 'once', face: 'foes', ground: true },
    { from: VOLTARA.WALK, to: VOLTARA.WALK + 600, strip: V_.off, mode: 'once', face: 'foes', ground: true },
    { from: VOLTARA.WALK + 600, to: VOLTARA.GONE, strip: V_.stride, mode: 'loop', fps: 24, face: 'travel' },
  ],
  gorm: [
    { from: GORM.RISE, to: GORM.BUILT, strip: G_.build, mode: 'once', face: 'foes', ground: true },
    // (the step strip over 1400 ms: its footfalls, frames 9 and 21, 525 and 1225 ms in)
    { from: GORM.STEP1 - 525, to: GORM.STEP1 + 875, strip: G_.step, mode: 'once', face: 'foes', ground: true },
    // (the slam strip over 1300 ms: its blow, frame 16, 867 ms in)
    { from: GORM.SLAM - 867, to: GORM.SLAM + 433, strip: G_.slam, mode: 'once', face: 'foes', ground: true },
    { from: GORM.CRUMBLE, to: GORM.CRUMBLE + CRUMBLE_MS, strip: G_.crumble, mode: 'once', face: 'foes', ground: true },
  ],
  vaelkhar: [
    { from: VAELKHAR.EYES, to: VAELKHAR.EYES + 500, strip: K_.eyes, mode: 'once', face: 'none' },
    { from: VAELKHAR.HEAD, to: VAELKHAR.ROAR, strip: K_.emerge, mode: 'once', face: 'none' },
    { from: VAELKHAR.ROAR, to: VAELKHAR.ROAR + 900, strip: K_.roar, mode: 'once', face: 'none' },
    { from: VAELKHAR.BREATH, to: VAELKHAR.TORRENT + 100, strip: K_.breath, mode: 'once', face: 'none' },
    { from: VAELKHAR.SINK, to: VAELKHAR.SINK + 1300, strip: K_.sink, mode: 'once', face: 'none' },
  ],
};

/** Duchess's beats by strip: she gathers, her bleat on the strip's (frames 14 to 23), lowers her head, and runs. */
export const DUCHESS_MOTIONS: readonly Segment[] = [
  { from: DUCHESS.CARRY, to: DUCHESS.LOWER, strip: D_.gather, mode: 'keys', keys: [[0, 0], [DUCHESS.BLEAT - DUCHESS.CARRY, 13], [DUCHESS.LOWER - DUCHESS.CARRY, 23]], face: 'travel' },
  { from: DUCHESS.LOWER, to: DUCHESS.RUN, strip: D_.lower, mode: 'once', face: 'travel' },
  { from: DUCHESS.RUN, to: DUCHESS.OFF, strip: D_.charge, mode: 'loop', fps: 30, face: 'travel' },
];

/** How a painted strip's frame is drawn for a creature drawn `size` tall: the painted creature fills about two thirds of its frame, and
 *  its feet stand on the line the prompts set (56 px up a 256 px frame; Voltara's 32, Gorm's 20; Nivra's tall leap and dive from their
 *  bottoms). */
export function stripBox(id: string, s: MotionStrip, size: number): { w: number; h: number; ox: number; oy: number } {
  // (Duchess's stand on row 339 of the painting's 384, three hundred px from hooves to horns: `size` is that)
  if (id === 'duchess') return { w: Math.round(size * 1.28), h: Math.round(size * 1.28), ox: 0.5, oy: 0.885 };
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
/** His muzzle and throat in the held frames of his howl (up to the sky) and of his in-breath (the painted strips' own px). */
export const HOWL_MOUTH: readonly [number, number] = [68, 20];
export const HOWL_THROAT: readonly [number, number] = [67, 46];
export const INHALE_MOUTH: readonly [number, number] = [64, 22];
export const INHALE_THROAT: readonly [number, number] = [70, 50];
export const ASKEL_HOWL: MotionStrip = A_.howl;
export const ASKEL_INHALE: MotionStrip = A_.inhale;
/** The blast strip (for `stripPoint`). */
export const ASKEL_BLAST: MotionStrip = A_.blast;

/** A keyed segment's frame `ms` into it. */
export function keyFrame(keys: readonly (readonly [number, number])[], ms: number): number {
  if (ms <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, f1] = keys[i];
    if (ms < t1) {
      const [t0, f0] = keys[i - 1];
      return Math.round(f0 + ((f1 - f0) * (ms - t0)) / (t1 - t0));
    }
  }
  return keys[keys.length - 1][1];
}

/** How much his chest swells with the breath (a share more of his size) at `t` ms into his show: up as he draws it in, held, gone as he
 *  snaps forward. */
export function swellOf(t0: number, k = 1): number {
  const t = t0 / k - ASKEL.REAR;
  if (t < 0 || t > ASKEL.BLAST - ASKEL.REAR) return 0;
  // (the painted strip swells his chest itself: the code adds a touch)
  return 0.025 * easeOut(seg(t, 0, INHALE_TOP)) * (1 - seg(t, INHALE_TOP + INHALE_HOLD, ASKEL.BLAST - ASKEL.REAR));
}
/** How far into his howl he is: 0 outside it, rising to 1 for the held howl, falling again. */
export function howlOf(t0: number, k = 1): number {
  const t = t0 / k - ASKEL.HOWL;
  const len = ASKEL.AWAY - ASKEL.HOWL;
  if (t < 0 || t > len) return 0;
  return easeOut(seg(t, 0, HOWL_RISE)) * (1 - easeIn(seg(t, len - HOWL_FALL, len)));
}

/** EIDOLON-EPIC 4, the owner's notes: Aurelan's charge is his eyes burning, not a light over his face. Where his two eyes are in his emblem
 *  and slam strips (the strips' own px, painted facing left), read by hand on key frames (his face is too small for a tool to find them
 *  reliably: `tools/eidolon-epic/eyes.py` tried his nose, and found his mane), stepping evenly between them. */
const EYE_KEYS: Readonly<Record<string, readonly (readonly [number, readonly (readonly [number, number])[]])[]>> = {
  'motion-aurelan-emblem': [[0, [[52, 46], [60, 44]]], [12, [[51, 42], [59, 40]]], [17, [[52, 46], [60, 44]]]],
  'motion-aurelan-slam': [
    [0, [[56, 66], [68, 66]]], [5, [[58, 47], [70, 45]]], [7, [[66, 40], [76, 38]]], [9, [[72, 46], [82, 44]]], [11, [[66, 72], [80, 70]]],
    [13, [[62, 74], [78, 70]]], [16, [[56, 73], [76, 69]]], [20, [[58, 57], [70, 55]]], [23, [[64, 49], [74, 48]]],
  ],
};
/** His two eyes in a frame of the strip `name` (null for a strip without them). */
export function aurelanEyes(name: string, frame: number): [readonly [number, number], readonly [number, number]] | null {
  const keys = EYE_KEYS[name];
  if (!keys) return null;
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1][0] <= frame) i++;
  const [f0, e0] = keys[i];
  const [f1, e1] = keys[Math.min(keys.length - 1, i + 1)];
  const u = f1 > f0 ? Math.max(0, Math.min(1, (frame - f0) / (f1 - f0))) : 0;
  const at = (j: number): readonly [number, number] => [e0[j][0] + (e1[j][0] - e0[j][0]) * u, e0[j][1] + (e1[j][1] - e0[j][1]) * u];
  return [at(0), at(1)];
}
/** How hot his eyes burn at `t` ms into his show: kindling as the charge begins, building through it, blazing at the slam (above 1), and
 *  gone with him in the white-out. */
export function eyeBurn(t0: number, k = 1): number {
  const t = t0 / k;
  const A = AURELAN;
  if (t < A.EMBLEM) return 0;
  const build = Math.min(1, seg(t, A.EMBLEM, A.EMBLEM + 300) * 0.55) + 0.45 * easeIn(seg(t, A.EMBLEM, A.SLAM));
  const blaze = 0.6 * Math.max(0, 1 - Math.abs(t - A.SLAM) / 400);
  return (build + blaze) * (1 - seg(t, A.WHITE, A.FULL));
}

/** Every strip a creature's show draws (warmed with it). */
/** A creature's motions: the table's, and Duchess's once her strips are in. */
export const motionsOf = (id: string): readonly Segment[] | undefined => (id === 'duchess' ? DUCHESS_MOTIONS : MOTIONS[id]);
export const motionStrips = (id: string): MotionStrip[] => [...new Map((motionsOf(id) ?? []).map((s) => [s.strip.name, s.strip])).values()];

/** The strip and frame a creature shows at `t` ms into its show (`k`: the short call's pace), and its segment: the segment playing, or
 *  the last one's last frame held until the next begins (Vaelkhar's breath holds its last frames looping). Null before the first. */
export function motionAt(id: string, t0: number, k = 1): { seg: Segment; frame: number } | null {
  const segs = motionsOf(id);
  if (!segs) return null;
  const t = t0 / k;
  let last: Segment | null = null;
  for (const seg of segs) {
    if (t < seg.from) break;
    last = seg;
    if (t < seg.to) {
      const n = seg.strip.n;
      if (seg.mode === 'hold') return { seg, frame: seg.frame ?? n - 1 };
      if (seg.mode === 'keys' && seg.keys) return { seg, frame: keyFrame(seg.keys, t - seg.from) };
      const frame = seg.mode === 'loop' ? Math.floor(((t - seg.from) * (seg.fps ?? 24)) / 1000) % n : Math.min(n - 1, Math.floor(((t - seg.from) / (seg.to - seg.from)) * n));
      return { seg, frame };
    }
  }
  if (!last) return null;
  // (held on its last frame; the Dragon King's breath holds its last nine looping, the head trembling with the force)
  if (last.strip === K_.breath) return { seg: last, frame: 15 + (Math.floor((t - last.to) / 60) % 9) };
  if (last.mode === 'hold') return { seg: last, frame: last.frame ?? last.strip.n - 1 };
  if (last.mode === 'keys' && last.keys) return { seg: last, frame: last.keys[last.keys.length - 1][1] };
  return { seg: last, frame: last.mode === 'loop' ? Math.floor(((t - last.from) * (last.fps ?? 24)) / 1000) % last.strip.n : last.strip.n - 1 };
}
