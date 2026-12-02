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
/** Frames in each sheet, and ms a frame: the idles loop (a breath, the cloak or banner stirring); the moments play once and hold their
 *  last frame (a cast released, a king on its knees, a hand held up until the hero stands). */
export const SHEET_FRAMES: Readonly<Record<KingSheet, number>> = { 'idle-ne': 8, 'idle-nw': 8, 'idle-se': 8, 'idle-sw': 8, cast: 6, kneel: 6, revive: 6, rise: 6 };
export const SHEET_MS: Readonly<Record<KingSheet, number>> = { 'idle-ne': 160, 'idle-nw': 160, 'idle-se': 160, 'idle-sw': 160, cast: 110, kneel: 120, revive: 130, rise: 130 };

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

/** Which sheet a pose plays, and its frame at `ms` into it (an idle loops; a moment plays once and holds its last frame). Reduced motion
 *  holds one frame: the idle's first, a moment's last. */
export function sheetFrame(pose: KingPose, facing: KingFacing, ms: number, still: boolean): { sheet: KingSheet; frame: number } {
  const sheet: KingSheet = pose === 'idle' ? (`idle-${facing}` as KingSheet) : pose;
  const n = SHEET_FRAMES[sheet];
  if (still) return { sheet, frame: pose === 'idle' ? 0 : n - 1 };
  const i = Math.floor(Math.max(0, ms) / SHEET_MS[sheet]);
  return { sheet, frame: pose === 'idle' ? i % n : Math.min(n - 1, i) };
}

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
