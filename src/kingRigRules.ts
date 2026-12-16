// COMBAT-KING (docs/notes/combat-king.md): the king on the field as a rig, looks only. Pure rules, so the tests can hold them: which way the
// king faces (towards the foes, leading from behind), which pose it holds (at ease, casting, reviving a fallen hero, raising the whole
// party, on its knees in defeat), the revive's beats timed to the sim's own clock (TEN-LIVES' `REVIVE_MS`, read, never changed), the
// sheets a painted king drops in by file name, and what the stand-in does until they land. `render/kingField.ts` draws it.

import { REVIVE_MS } from './sim/lives';
import type { Area } from './sim/board';
import { FLOORS, slotOf, type Hold } from './render/floorRules';

/** The four diagonal facings of the board's view: north-east is up and to the right on the screen. */
export type KingFacing = 'ne' | 'nw' | 'se' | 'sw';
export const FACINGS: readonly KingFacing[] = ['ne', 'nw', 'se', 'sw'];

/** The king's poses. `rise` is a party-wide rise (both arms raised, several threads at once). */
export type KingPose = 'idle' | 'cast' | 'revive' | 'rise' | 'kneel';

/** The painted sheets a king drops in, by file name `src/art/king-field/<ruler>-<sheet>.webp` (or .png): a strip of square frames,
 *  `KING_CELL` px each, the king's feet at the middle of a frame's foot. An idle for each facing, then the moments. */
export type KingSheet = 'idle-ne' | 'idle-nw' | 'idle-se' | 'idle-sw' | 'cast' | 'kneel' | 'revive' | 'rise';
export const KING_SHEETS: readonly KingSheet[] = ['idle-ne', 'idle-nw', 'idle-se', 'idle-sw', 'cast', 'kneel', 'revive', 'rise'];
/** A frame's side, as the ruler sheets' cells (`src/art/rulers/<ruler>.png`: 4 across, 224 px). */
export const KING_CELL = 224;
/** Frames in each of the first sheets (a fuller sheet's own count is read from its width): the idles loop (a breath, the cloak or banner
 *  stirring); the moments play once and hold their last frame (a cast released, a king on its knees, a hand held up until the hero stands).
 *  Their timing is `frameAt`'s (LIVELY). */
export const SHEET_FRAMES: Readonly<Record<KingSheet, number>> = { 'idle-ne': 8, 'idle-nw': 8, 'idle-se': 8, 'idle-sw': 8, cast: 6, kneel: 6, revive: 6, rise: 6 };

/** The file a sheet is looked for under. */
export const sheetFile = (ruler: string, sheet: KingSheet): string => `${ruler}-${sheet}`;

/** The facing from the king towards a point (screen space, y down), keeping `prev` unless the point is clearly on another side (`MARGIN`
 *  px across or up), so the king does not flicker as a foe walks past its middle. */
export const MARGIN = 10;
export function facingTo(dx: number, dy: number, prev: KingFacing = 'ne'): KingFacing {
  const east = Math.abs(dx) < MARGIN ? prev[1] === 'e' : dx > 0;
  const north = Math.abs(dy) < MARGIN ? prev[0] === 'n' : dy < 0;
  return `${north ? 'n' : 's'}${east ? 'e' : 'w'}` as KingFacing;
}

/** The facing towards the foes: the middle of those standing (screen points), or up the board (north-east, the way the rows face) with none. */
export function kingFacing(king: { x: number; y: number }, foes: readonly { x: number; y: number }[], prev: KingFacing = 'ne'): KingFacing {
  if (!foes.length) return prev;
  const x = foes.reduce((s, f) => s + f.x, 0) / foes.length;
  const y = foes.reduce((s, f) => s + f.y, 0) / foes.length;
  return facingTo(x - king.x, y - king.y, prev);
}

/** A cast's length (the raise and the release), and when in it the release comes (a share): the spell's light leaves the king's hand then,
 *  as the spell's own effect plays on the board. */
export const CAST_MS = 900;
export const RELEASE_AT = 0.35;
/** How long before a fallen hero rises the king starts raising it: the thread of light runs out over this, and reaches the hero as it stands. */
export const REVIVE_LEAD = 1400;
/** How long the king's hand stays raised after the hero stands, and how long a party-wide rise holds both arms up. */
export const REVIVE_HOLD = 450;
export const RISE_MS = 1300;

/** A fallen hero a life will raise: its id, and the fight's time it fell at. */
export interface Fallen {
  id: number;
  diedAt: number;
}

/** The fallen heroes being raised now, each with how far its thread has run (0 to 1, reaching the hero at 1, as it rises): those whose
 *  `REVIVE_MS` ends within `REVIVE_LEAD`, the one longest down first, as many as there are lives left (the sim raises them in that order,
 *  and no further). `t` is the fight's time; `reviveMs` the fight's own (`Battle.reviveMs`), else the rule's. */
export function reviveBeats(t: number, fallen: readonly Fallen[], livesLeft: number, reviveMs = REVIVE_MS): { id: number; p: number }[] {
  if (livesLeft <= 0) return [];
  return [...fallen]
    .sort((a, b) => a.diedAt - b.diedAt || a.id - b.id)
    .slice(0, livesLeft)
    .map((f) => ({ id: f.id, p: 1 - (f.diedAt + reviveMs - t) / REVIVE_LEAD }))
    .filter((r) => r.p >= 0 && r.p <= 1)
    .map((r) => ({ id: r.id, p: Math.min(1, r.p) }));
}

/** What the king is doing, the most important first: on its knees once the party has lost (held under the loss card); both arms up as the
 *  whole party rises; a hand raised while a fallen hero is being raised (and a beat after it stands); casting as a spell goes off; at ease. */
export interface PoseState {
  phase: string;
  /** The fight's time now, and when the last party-wide rise came (or null). */
  t: number;
  riseAt: number | null;
  /** Whether a hero is being raised now (`reviveBeats` not empty), or stood up within `REVIVE_HOLD`. */
  reviving: boolean;
  /** The page's clock now and when the last spell or the Decree went off (or null). */
  now: number;
  castAt: number | null;
}

export function kingPose(s: PoseState): { pose: KingPose; p: number } {
  if (s.phase === 'lost') return { pose: 'kneel', p: 1 };
  if (s.riseAt !== null && s.t - s.riseAt >= 0 && s.t - s.riseAt < RISE_MS) return { pose: 'rise', p: (s.t - s.riseAt) / RISE_MS };
  if (s.reviving) return { pose: 'revive', p: 1 };
  if (s.castAt !== null && s.now - s.castAt >= 0 && s.now - s.castAt < CAST_MS) return { pose: 'cast', p: (s.now - s.castAt) / CAST_MS };
  return { pose: 'idle', p: 0 };
}

/** LIVELY (COMBAT-KING-ART, the owner: "more alive and not so stiff, with clear animations and idle"): the frames are not played at one even
 *  pace. An idle is one breath of `IDLE_MS` whatever its frames, lingering at the top and the foot of the breath; a cast winds up quickening,
 *  holds its release (the frame painted on it, at `RELEASE_AT` of the cast) a beat, then eases back; a kneel and a revive or rise ease out
 *  into their last pose and hold it (a fuller revive's last four frames loop while the hero is being raised). The idle's breath, the disc's
 *  bob and the body's sway run on periods that never meet (`IDLE_MS`, the disc's `BOB_MS`, `SWAY_MS`), so the king never ticks in step. */
export const IDLE_MS = 2300;
/** ART-WIRE-5: a fuller idle (sixteen frames, the owner's PR #782) breathes slower, so its frames come about as often as eight did on a short
 *  breath (about 210 ms each, never a flicker): one breath of `IDLE_FULL_MS`. */
export const IDLE_FULL_MS = 3400;
/** The breath of an idle of `n` frames. */
export const idleMs = (n: number): number => (n >= FULLER ? IDLE_FULL_MS : IDLE_MS);
export const KNEEL_MS = 1100;
export const RAISE_MS = 850;
/** How long the cast holds its release frame (a share of the cast). */
export const RELEASE_HOLD = 0.12;
/** A fuller sheet (more frames than the first sheets) is drawn for one view and mirrored for its twin: the back idle for both back views,
 *  the front for both front views (the prompts' "Fuller sheets"). */
export const FULLER = 9;

const easeIn = (x: number): number => x * x;
const easeOut = (x: number): number => 1 - (1 - x) * (1 - x);
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));

/** The frame of a sheet of `n` frames `ms` into its pose (an idle: the page's clock). */
export function frameAt(sheet: KingSheet, n: number, ms: number): number {
  const last = n - 1;
  if (sheet.startsWith('idle')) {
    const breath = idleMs(n);
    const p = (((ms % breath) + breath) % breath) / breath;
    // (slow at the breath's top and foot: the time warped so the frames there last longer)
    const e = p - (0.55 * Math.sin(4 * Math.PI * p)) / (4 * Math.PI);
    return Math.min(last, Math.floor(clamp01(e) * n)) % n;
  }
  if (sheet === 'cast') {
    const p = clamp01(ms / CAST_MS);
    const r = Math.max(1, Math.ceil(n * 0.42) - 1);
    if (p < RELEASE_AT) return Math.min(r - 1, Math.floor(easeIn(p / RELEASE_AT) * r));
    if (p < RELEASE_AT + RELEASE_HOLD) return r;
    const q = clamp01((p - RELEASE_AT - RELEASE_HOLD) / (1 - RELEASE_AT - RELEASE_HOLD));
    return Math.min(last, r + 1 + Math.floor(easeOut(q) * (last - r)));
  }
  if (sheet === 'kneel') return Math.min(last, Math.floor(easeOut(clamp01(ms / KNEEL_MS)) * n));
  // (revive and rise: ease up into the raised pose and hold it; a fuller revive loops its last four while held)
  const span = sheet === 'rise' ? RISE_MS * 0.6 : RAISE_MS;
  if (ms < span) return Math.min(last, Math.floor(easeOut(clamp01(ms / span)) * n));
  if (sheet === 'revive' && n >= FULLER + 1) return last - 3 + (Math.floor((ms - span) / 170) % 4);
  return last;
}

/** Which sheet a pose plays and its frame `ms` into the pose (an idle: the page's clock), and whether it is mirrored. `frames` is how many
 *  frames the painted sheets have (`SHEET_FRAMES` until they are known): with fuller idles the back view is drawn once (north-east) and
 *  mirrored for north-west, the front once (south-east) for south-west. The moments are painted facing north-east and mirrored to face west.
 *  Reduced motion holds one frame: the idle's first, a moment's last. */
export function sheetFrame(pose: KingPose, facing: KingFacing, ms: number, still: boolean, frames?: (sheet: KingSheet) => number | undefined): { sheet: KingSheet; frame: number; flip: boolean } {
  const west = facing[1] === 'w';
  let sheet: KingSheet = pose === 'idle' ? (`idle-${facing}` as KingSheet) : pose;
  let flip = pose !== 'idle' && west;
  if (pose === 'idle' && west) {
    const twin = `idle-${facing[0]}e` as KingSheet;
    // (ART-WIRE-5: or the view has no sheet of its own, 0: since the fuller idles landed the west idles are no longer cut, `cut-art.py`)
    if ((frames?.(twin) ?? 0) >= FULLER || frames?.(sheet) === 0) {
      sheet = twin;
      flip = true;
    }
  }
  const n = frames?.(sheet) ?? SHEET_FRAMES[sheet];
  if (still) return { sheet, frame: pose === 'idle' ? 0 : n - 1, flip };
  return { sheet, frame: frameAt(sheet, n, ms), flip };
}

/** The body's sway on its disc (looks only): a slow lean (a skew, the feet still) and a drift across, on a period of its own; none for reduced
 *  motion. */
export const SWAY_MS = 3100;
export const swayAt = (ms: number, still: boolean): { skew: number; dx: number } =>
  still ? { skew: 0, dx: 0 } : { skew: 0.016 * Math.sin((ms / SWAY_MS) * Math.PI * 2), dx: 0.7 * Math.sin((ms / (SWAY_MS * 1.37)) * Math.PI * 2) };

/** The stand-in until a king's sheets land: the ruler's own one-way sheet, turned to face west by mirroring (it is painted facing east), a
 *  breath on the idle (a slow rise and fall of its height), a lean into a cast, the hand raised with light in it for a revive, and the hurt
 *  row's crouch for a king on its knees in defeat. The ruler sheet's row and column to draw, and how the sprite is moved: its x mirrored or not, its
 *  height scaled (1 is its own), lowered by `drop` (a share of its height), and tilted (radians, towards its facing). */
export interface StandIn {
  action: 'idle' | 'cast' | 'hurt' | 'command';
  col: number;
  flip: boolean;
  scaleY: number;
  drop: number;
  tilt: number;
}

export function standIn(pose: KingPose, facing: KingFacing, p: number, now: number, still: boolean): StandIn {
  const flip = facing[1] === 'w';
  const breath = still ? 1 : 1 + 0.012 * Math.sin(now / 520);
  const idleCol = still ? 0 : Math.floor(now / 350) % 4;
  switch (pose) {
    case 'idle':
      return { action: 'idle', col: idleCol, flip, scaleY: breath, drop: 0, tilt: 0 };
    case 'cast': {
      // (raised over the first part, released at `RELEASE_AT`, then eased back)
      const col = still ? 2 : p < RELEASE_AT ? Math.min(1, Math.floor((p / RELEASE_AT) * 2)) : Math.min(3, 2 + Math.floor(((p - RELEASE_AT) / (1 - RELEASE_AT)) * 2));
      const lean = still ? 0 : Math.sin(Math.PI * Math.min(1, p / (RELEASE_AT * 2))) * 0.08;
      return { action: 'cast', col, flip, scaleY: 1, drop: 0, tilt: lean };
    }
    // (the cast row's first frame is the hand raised, light in it: held up while the thread runs out)
    case 'revive':
      return { action: 'cast', col: 0, flip, scaleY: breath, drop: 0, tilt: -0.03 };
    case 'rise':
      return { action: 'cast', col: 0, flip, scaleY: 1.04, drop: 0, tilt: -0.06 };
    // (the hurt row's third frame is the king crouched low: on its knees, a little lower and bowed)
    case 'kneel':
      return { action: 'hurt', col: 2, flip, scaleY: 0.96, drop: 0.02, tilt: 0.05 };
  }
}

/** The ground the king stands on: the battlefield's own (its land's floor sheet, the plain ground's slot and colour: `floorRules.ts`), so
 *  the dais is laid in the land's own earth, grass, sand or snow rather than one fixed stone. */
export function kingGround(area: Area): { hold: Hold; slot: number; tint?: number } {
  const set = FLOORS[area];
  return { hold: set.hold, slot: slotOf(set, 'ground'), tint: set.tint?.ground };
}
