// ASKEL-SHADOW-CALL (docs/notes/askel-shadow-call.md): an Eidolon's whole attack told as a shadow play. The horn is blown, the fight is covered by a
// short full-screen film of the attack in the Eidolon's own stained glass (`src/callFilms/<id>.mp4`, drawn by tools/eidolon-shadow), and
// the board comes back on the blow, its foes struck and burning. One of the calls the owner is choosing between, so it stands behind
// `CallStyle` and today's call is the default. Looks only: the film never touches the fight; the call's clock lets the strike through at
// `STRIKE` as it always has. Pure: no DOM, no Pixi, so the tests read it.

import type { MomentTimes } from './eidolonRules';
import type { Cue } from './render/soundRules';

/** Which call is played: today's, or the shadow play. */
export type CallStyle = 'now' | 'shadow';
export const CALL_STYLE: CallStyle = 'now';

/** One Eidolon's film: how long it runs, what the short call plays of it (its last stretch), and its sounds by the film's own time (the film
 *  is silent, so its sounds keep to the player's sliders, and a phone never refuses to start it). */
export interface ShadowFilm {
  ms: number;
  short: number;
  cues: readonly (readonly [number, Cue])[];
}
export const SHADOW_FILMS: Readonly<Record<string, ShadowFilm>> = {
  askel: {
    ms: 4000,
    short: 1700,
    // (the gallop, the run through them, the leap's held breath, the fall)
    cues: [[0, 'fireWhoosh'], [350, 'dash'], [700, 'dash'], [1080, 'hitHeavy'], [1100, 'fireWhoosh'], [1420, 'hitHeavy'], [1780, 'hitHeavy'], [2060, 'hitHeavy'], [2300, 'windGust'], [3200, 'riseSummon'], [3560, 'fireWhoosh']],
  },
};
export const shadowUrl = (id: string): string => `films/call/${id}.mp4`;

/** Whether this call is the shadow play: the style asks for it, the Eidolon has a film, the film is already in the page's hands (a call
 *  never waits on a fetch), and the player has not asked for less motion (they keep the still version). */
export const isShadow = (style: CallStyle, id: string, ready: boolean, reduced: boolean): boolean => style === 'shadow' && !reduced && ready && id in SHADOW_FILMS;

/** How long the horn sounds before the film cuts in (ms; the short call has no horn). */
export const SHADOW_HORN = 420;
/** The board, back, before the strike is let through: none. The film's last picture is the blow, and the strike lands on the cut. */
export const SHADOW_AFTER = { full: 1500, short: 1000 };

/** The call's beats with the film in the place of everything before the strike, so its camera, skip, freeze and FREEZE-FIX's deadlines work on
 *  it as on any call. No painted pass (`PASS` is `EXIT`), as the new calls have none. */
export function shadowMoment(id: string, full: boolean): MomentTimes {
  const f = SHADOW_FILMS[id];
  const from = full ? SHADOW_HORN : 0;
  const strike = from + (full ? f.ms : f.short);
  const after = full ? SHADOW_AFTER.full : SHADOW_AFTER.short;
  return { HORN: 0, PASS: from, EXIT: from, SPRITE: from, BUILD: strike - 400, STRIKE: strike, BEAT: 240, AFTER: strike + Math.round(after * 0.6), RESUME: strike + after, HIT_STOP: full ? 110 : 80, SHAKE: 1, DIM: full ? 0.8 : 0.65, BARS: full };
}
/** Where the film is at `t` on the call's clock (seconds of it), or null when it is not up: before its cut, from the strike on, and once skipped. */
export function filmAt(id: string, m: MomentTimes, t: number, skipped = false): number | null {
  if (skipped || t < m.EXIT || t >= m.STRIKE) return null;
  const f = SHADOW_FILMS[id];
  return (f.ms - (m.STRIKE - t)) / 1000;
}
/** How far the picture may drift from the call's clock before it is set right (s): less is a stutter to no purpose. */
export const FILM_DRIFT = 0.12;
