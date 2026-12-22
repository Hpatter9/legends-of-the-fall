// KING-FIRST 8, the king's presence (docs/notes/king-first-8.md; the design, docs/design/king-first.md section 7): the king stands on a dais
// behind the heroes' rows through the deploy and the fight, looks only. Pure rules, so the tests can hold them: where the dais stands, when
// the king is shown, and which of the ruler's frames is drawn (the standing frames, `cast` as a spell goes off, `command` for the Decree).
// `render/kingField.ts` draws it and never touches the battle.

import { rulerFrame, type RulerAction } from './rulerRules';

/** How far behind the last of the heroes' rows the dais stands, in tiles (off the board's near edge, so it covers no tile). */
export const KING_BACK = 0.95;
/** How long a cast or a command is played before the king stands at ease again (four frames of the ruler's sheet, and a beat). */
export const POSE_MS = 900;
/** The king's height on the field, in world pixels (a little taller than a hero, so the eye finds the king). */
export const KING_FIELD_H = 92;

/** FIX-FIRST-HOUR: what the king's figure covers on the board's stage, from the feet at (`x`, `y`): half its height to each side (the cape
 *  and the disc), a quarter more than its height up (the crown, the hover), a little under the feet. The king stands off the board, but
 *  nearer the eye than the heroes' rows, so a hero set on a tile inside this box is hidden behind the king: the tutorial points at none. */
export function kingCover(x: number, y: number): { x: number; y: number; w: number; h: number } {
  return { x: x - KING_FIELD_H * 0.5, y: y - KING_FIELD_H * 1.25, w: KING_FIELD_H, h: KING_FIELD_H * 1.35 };
}

/** FIX-RUNS: how much of the king is left while he stands before a hero, or before the tile one is being set on: he is seen through, and
 *  comes back once nothing is behind him. (He cannot be stood elsewhere: every place off the near edge is before some tile of the row.) */
export const KING_FADE = 0.34;

/** Whether the king at (`x`, `y`) hides any of `spots` (heroes' feet, the tile under a held one), all on the board's stage. `before` is
 *  whether the king is drawn over that spot (on a section turned away he stands behind the rows, and hides nobody). A figure counts once
 *  its middle, not only its feet or its head, is behind him. */
export function kingHides(x: number, y: number, spots: readonly { x: number; y: number; before: boolean }[]): boolean {
  const c = kingCover(x, y);
  return spots.some((s) => s.before && [0, 24].some((up) => s.x > c.x && s.x < c.x + c.w && s.y - up > c.y && s.y - up < c.y + c.h));
}

/** Where the dais stands: the middle of the near edge, `KING_BACK` tiles behind the last row (board tiles, through the board's own frame). */
export function kingSpot(w: number, d: number): { u: number; v: number } {
  return { u: (w - 1) / 2, v: d - 1 + KING_BACK };
}

export interface FieldState {
  /** The battle's phase. */
  phase: string;
  /** A duel's ring (phase 4): two champions alone, no king behind them. */
  duel: boolean;
  /** The camp is over the board. */
  home: boolean;
  /** The march between two waves is walking (KING-DISC: the king's disc glides after the party through it). */
  marching: boolean;
  /** Settings' switch (on unless turned off). */
  on: boolean;
}

/** Whether the king stands behind the rows: through the deploy and the fight of an ordinary battle (and its end: a win, or a loss, where
 *  the king kneels under the card, COMBAT-KING), and through the march between waves, its disc following the party (KING-DISC, the
 *  owner's ask); not in a duel or the camp. */
export function kingShown(s: FieldState): boolean {
  return s.on && !s.duel && !s.home && (s.marching || s.phase === 'deploy' || s.phase === 'fight' || s.phase === 'won' || s.phase === 'lost');
}

/** The pose a tick's events ask for: the Decree's command, else a spell's cast, else none. */
export function poseOf(events: readonly { kind: string }[]): 'cast' | 'command' | null {
  if (events.some((e) => e.kind === 'decree')) return 'command';
  return events.some((e) => e.kind === 'spell') ? 'cast' : null;
}

/** The frame to draw: a cast or a command played from its start for `POSE_MS`, the idle frames otherwise. Still (reduced motion): one frame. */
export function kingFrame(now: number, pose: { kind: 'cast' | 'command'; at: number } | null, still: boolean): { action: RulerAction; col: number } {
  if (pose && now - pose.at < POSE_MS) {
    // (a ruler's command frames are the seated ones on the throne; on its feet behind the rows the king casts for the Decree too, but longer held)
    const action: RulerAction = 'cast';
    return { action, col: rulerFrame(action, now - pose.at, still) };
  }
  return { action: 'idle', col: rulerFrame('idle', now, still) };
}
