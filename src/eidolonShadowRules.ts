// ASKEL-SHADOW-CALL (docs/notes/askel-shadow-call.md): an Eidolon's whole attack told as a shadow play. The horn is blown, the fight is covered by a
// short full-screen film of the attack in the Eidolon's own stained glass (`src/callFilms/<id>.mp4`, drawn by tools/eidolon-shadow), and
// the board comes back on the blow, its foes struck and burning. One of the calls the owner is choosing between, so it stands behind
// `CallStyle` and today's call is the default. Looks only: the film never touches the fight; the call's clock lets the strike through at
// `STRIKE` as it always has. Pure: no DOM, no Pixi, so the tests read it.

import { blowMs } from './eidolonBlowRules';
import type { MomentTimes } from './eidolonRules';
import type { Cue } from './render/soundRules';

/** Which call is played: today's, or the shadow play. */
export type CallStyle = 'now' | 'film';
export const CALL_STYLE: CallStyle = 'now';

/** One cut of an Eidolon's film: its file, how long it runs, and its sounds by the film's own time (the film is silent, so its sounds keep to
 *  the player's sliders, and a phone never refuses to start it). */
export interface ShadowFilm {
  file: string;
  ms: number;
  cues: readonly (readonly [number, Cue])[];
  /** When the fight's music is let go and when it may come back (ms): it takes about a third of a second to be gone, so it starts that much before the held
   *  quiet, and comes back slowly under the roar. */
  hush: readonly [number, number];
}
/** Each Eidolon's film: whole, and the short call's own cut. */
export const SHADOW_FILMS: Readonly<Record<string, { full: ShadowFilm; short: ShadowFilm }>> = {
  askel: {
    // (the coals and the eye; the slope and the first rank thrown; the breath drawn in; a held quiet, with nothing in it; and the roar, all of it at once)
    full: { file: 'askel', ms: 4450, cues: [[0, 'crackle'], [400, 'fireWhoosh'], [820, 'dash'], [1140, 'dash'], [1240, 'hitHeavy'], [1400, 'hitHeavy'], [1640, 'windGust'], [2550, 'bossImpact'], [2555, 'fireBoom'], [2560, 'fireWhoosh'], [2950, 'fireWhoosh'], [3400, 'fireWhoosh'], [3860, 'fireWhoosh']], hush: [1820, 2550] },
    short: { file: 'askel-short', ms: 1600, cues: [[0, 'windGust'], [420, 'bossImpact'], [425, 'fireBoom'], [430, 'fireWhoosh'], [900, 'fireWhoosh'], [1230, 'fireWhoosh']], hush: [0, 420] },
  },
  nivra: {
    // (the host on the ice, and she under it; the torches out; her head; one man looking up; the frost goes over them; nothing, over the whole field of them;
    //  one crack, and she brings her head down; and the picture is a sheet of ice, breaking)
    full: { file: 'nivra', ms: 8550, cues: [[0, 'windGust'], [450, 'earthRumble'], [950, 'frostCrack'], [2400, 'earthRumble'], [2450, 'frostShatter'], [3550, 'bossImpact'], [4120, 'windGust'], [4200, 'shadowHum'], [4820, 'windGust'], [5000, 'frostCrack'], [5500, 'frostCrack'], [7060, 'frostCrack'], [7340, 'swingHeavy'], [7460, 'frostShatter'], [7480, 'earthRumble'], [7800, 'frostShatter'], [8400, 'frostCrack']], hush: [6400, 7060] },
    short: { file: 'nivra-short', ms: 1800, cues: [[310, 'frostCrack'], [590, 'swingHeavy'], [710, 'frostShatter'], [730, 'earthRumble'], [1050, 'frostShatter'], [1650, 'frostCrack']], hush: [0, 310] },
  },
};
export const filmOf = (id: string, full: boolean): ShadowFilm => SHADOW_FILMS[id][full ? 'full' : 'short'];
export const shadowUrl = (f: ShadowFilm): string => `films/call/${f.file}.mp4`;

/** Whether this call is the shadow play: the style asks for it, the Eidolon has a film, the film is already in the page's hands (a call
 *  never waits on a fetch), and the player has not asked for less motion (they keep the still version). */
export const isShadow = (style: CallStyle, id: string, ready: boolean, reduced: boolean): boolean => style === 'film' && !reduced && ready && id in SHADOW_FILMS;

/** How long the horn sounds before the film cuts in (ms; the short call has no horn). */
export const SHADOW_HORN = 420;

/** The call's beats with the film in the place of everything before the strike, so its camera, skip, freeze and FREEZE-FIX's deadlines work on
 *  it as on any call. No painted pass (`PASS` is `EXIT`), as the new calls have none. */
export function shadowMoment(id: string, full: boolean): MomentTimes {
  const f = filmOf(id, full);
  const from = full ? SHADOW_HORN : 0;
  const strike = from + f.ms;
  // (however long the film is, the board has its own time after it: `eidolonBlowRules.ts`)
  const after = blowMs(id, full);
  return { HORN: 0, PASS: from, EXIT: from, SPRITE: from, BUILD: strike - 400, STRIKE: strike, BEAT: 240, AFTER: strike + Math.round(after * 0.6), RESUME: strike + after, HIT_STOP: 0, SHAKE: 1, DIM: full ? 0.8 : 0.65, BARS: full };
}
/** Where the film is at `t` on the call's clock (seconds of it), or null when it is not up: before its cut, from the strike on, and once skipped. */
export function filmAt(id: string, m: MomentTimes, t: number, skipped = false): number | null {
  if (skipped || t < m.EXIT || t >= m.STRIKE) return null;
  return (filmOf(id, m.BARS).ms - (m.STRIKE - t)) / 1000;
}
/** How far the picture may drift from the call's clock before it is set right (s): less is a stutter to no purpose. */
export const FILM_DRIFT = 0.12;
