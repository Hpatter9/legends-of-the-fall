// ASKEL-SHADOW-CALL (docs/notes/askel-shadow-call.md): an Eidolon's whole attack told as a shadow play. The horn is blown, the fight is covered by a
// short full-screen film of the attack in the Eidolon's own stained glass (`src/callFilms/<id>.mp4`, drawn by tools/eidolon-shadow), and
// the board comes back on the blow, its foes struck and burning. On by the owner's word for each Eidolon with a film here (Askel, Nivra,
// Voltara's Lightning Walks and Vaelkhar's King of Shadows); the others keep their old call. Looks only: the film never touches the fight; the call's clock lets the strike
// through at `STRIKE` as it always has. Pure: no DOM, no Pixi, so the tests read it.

import { blowMs } from './eidolonBlowRules';
import type { MomentTimes } from './eidolonRules';
import type { Cue } from './render/soundRules';

/** Which call is played: the old one, or the shadow play (on by the owner's word; an Eidolon with no film here keeps its old call). */
export type CallStyle = 'now' | 'film';
export const CALL_STYLE: CallStyle = 'film';

/** One cut of an Eidolon's film: its file, how long it runs, and its sounds by the film's own time (the film is silent, so its sounds keep to
 *  the player's sliders, and a phone never refuses to start it). */
export interface ShadowFilm {
  file: string;
  ms: number;
  cues: readonly (readonly [at: number, cue: Cue, gain?: number])[];
  /** When the fight's music is let go and when it may come back (ms): it takes about a third of a second to be gone, so it starts that much before the held
   *  quiet, and comes back slowly under the roar. */
  hush: readonly [number, number];
}
/** Each Eidolon's film: whole, and the short call's own cut. */
export const SHADOW_FILMS: Readonly<Record<string, { full: ShadowFilm; short: ShadowFilm }>> = {
  askel: {
    // (the coals and the eye; a camp seeing it get up behind their hill; the charge through two ranks; the stop, and the ground opening from under it; the
    //  breath drawn, every fire going out; a held quiet, with nothing in it; and the roar, all of it at once, and on to us)
    full: {
      file: 'askel', ms: 8600, hush: [4700, 5420],
      cues: [
        [0, 'crackle'], [200, 'fuse', 0.6], [500, 'fireWhoosh', 0.8], [950, 'earthRumble', 0.8], [1100, 'bossImpact', 0.5], [1300, 'steps', 0.7],
        [1800, 'dash'], [1820, 'fireWhoosh'], [1930, 'hitHeavy'], [2240, 'hitHeavy'], [2500, 'fireWhoosh', 0.9], [2620, 'dash'], [2920, 'hitHeavy'], [3100, 'dash', 0.9],
        [3340, 'slam', 0.85], [3345, 'bossImpact', 0.7], [3450, 'earthRumble'], [3500, 'crackle'], [3950, 'windGust'], [4500, 'cineWhoosh', 0.7],
        [5420, 'bossImpact', 0.85], [5425, 'fireBoom', 0.85], [5430, 'fireWhoosh'], [5800, 'fireWhoosh'], [6200, 'fireBoom', 0.8], [6220, 'fireWhoosh'], [6600, 'deathBurn', 0.6],
        [6900, 'fireWhoosh'], [7100, 'fireBoom', 0.7], [7300, 'fireWhoosh', 0.9], [7950, 'fireBoom', 1.2], [7960, 'fireWhoosh', 1.2], [8200, 'earthRumble'], [8350, 'fireWhoosh', 1.2],
      ],
    },
    short: { file: 'askel-short', ms: 1600, cues: [[0, 'windGust'], [420, 'bossImpact', 0.8], [425, 'fireBoom', 0.85], [430, 'fireWhoosh', 0.9], [900, 'fireWhoosh'], [1230, 'fireWhoosh']], hush: [0, 420] },
  },
  nivra: {
    // (the host on the ice, and she under it; the torches out; her head; one man looking up; the frost goes over them; nothing, over the whole field of them;
    //  one crack, and she brings her head down; and the picture is a sheet of ice, breaking)
    full: {
      file: 'nivra', ms: 8550, hush: [6110, 7060],
      cues: [
        [0, 'windGust', 0.6], [50, 'steps', 0.55], [450, 'earthRumble', 0.8], [500, 'shadowHum', 0.9], [950, 'frostCrack', 0.3], [1300, 'poisonHiss', 0.3], [1650, 'poisonHiss', 0.3],
        [2400, 'earthRumble'], [2450, 'frostShatter', 0.8], [3000, 'frostCrack', 0.4], [3550, 'bossImpact', 0.8], [4120, 'windGust', 0.4], [4200, 'shadowHum', 0.7],
        [4800, 'cineWhoosh', 0.9], [4820, 'windGust'], [5000, 'frostCrack', 0.7], [5380, 'windGust', 0.9], [5500, 'frostCrack', 0.8], [5920, 'rustle', 0.9], [6100, 'frostCrack', 0.9],
        [7060, 'frostCrack'], [7340, 'swingHeavy'], [7460, 'frostShatter'], [7480, 'earthRumble'], [7800, 'frostShatter'], [7805, 'cineHit'], [7810, 'bossImpact'], [8100, 'frostShatter', 0.8], [8120, 'earthRumble', 0.8],
      ],
    },
    // (her eye under the ice they march on; the frost over all of them; her head; and the same breaking)
    short: {
      file: 'nivra-short', ms: 1550, hush: [0, 330],
      cues: [[0, 'shadowHum'], [5, 'earthRumble', 0.8], [330, 'cineWhoosh', 0.9], [335, 'windGust'], [420, 'frostCrack', 0.8], [720, 'swingHeavy', 0.9], [800, 'frostShatter'], [820, 'earthRumble'], [1080, 'frostShatter'], [1085, 'cineHit'], [1090, 'bossImpact'], [1260, 'frostShatter', 0.8]],
    },
  },
  voltara: {
    // (the Lightning Walks: she stands in the cloud far off; three steps, each a leg of cloud with a bolt for its bone, each nearer, the third over us; the
    //  storm drawn up into her hand; the hand shut on it, and nothing; the throw; and every wire of the window burning)
    full: {
      file: 'voltara', ms: 9000, hush: [6750, 7450],
      cues: [
        [0, 'windGust', 0.7], [300, 'cineWhoosh', 0.5], [850, 'thunder', 0.55], [855, 'earthRumble', 0.6], [1650, 'cineWhoosh', 0.6], [2250, 'thunder', 0.6], [2255, 'slam', 0.45], [2260, 'frostCrack', 0.45], [2270, 'earthRumble', 0.9],
        [2300, 'crackle', 0.7], [3100, 'cineWhoosh', 0.9], [3720, 'thunder', 0.8], [3722, 'bossImpact', 0.45], [3730, 'frostCrack', 0.6], [3750, 'slam', 0.45], [3790, 'earthRumble', 0.75], [3850, 'wallBreak', 0.45], [3900, 'crackle', 0.7], [4400, 'windGust', 0.8],
        [5100, 'crackle', 0.6], [5300, 'shadowHum', 0.7], [5500, 'crackle', 0.8], [5900, 'crackle'], [6200, 'shadowHum', 0.9], [6300, 'fuse', 0.8], [6860, 'gateHit', 0.6],
        [7450, 'swingHeavy'], [7710, 'thunder', 0.8], [7712, 'bossImpact', 0.45], [7714, 'cineHit', 0.45], [7716, 'frostShatter', 0.65], [7760, 'frostCrack', 0.65], [7880, 'crackle', 0.8], [8000, 'thunder', 0.8], [8100, 'earthRumble', 0.9], [8400, 'crackle', 0.8],
      ],
    },
    // (the storm in her hand, the hand shut on it; the throw; and the same window burning)
    short: {
      file: 'voltara-short', ms: 1580, hush: [0, 500],
      cues: [[0, 'crackle'], [5, 'shadowHum', 0.9], [300, 'gateHit', 0.6], [500, 'swingHeavy'], [750, 'thunder', 0.8], [752, 'bossImpact', 0.45], [754, 'cineHit', 0.45], [756, 'frostShatter', 0.65], [800, 'frostCrack', 0.65], [880, 'crackle', 0.8], [1050, 'thunder', 0.55]],
    },
  },
  vaelkhar: {
    // (the King of Shadows: the shadows slip their men and run to one place; a claw takes hold; hundreds climb into him, and a line of fire climbs him and leaves
    //  him solid; night comes to the window; the shadows kneel, and he bows to a man with a lamp; a held quiet; the breath; and the wings shut on us)
    full: {
      file: 'vaelkhar', ms: 10000, hush: [5930, 6770],
      cues: [
        [0, 'windGust', 0.4], [20, 'steps', 0.4], [160, 'runeSlide', 0.6], [200, 'shadowHum', 0.5], [500, 'trap', 0.5], [600, 'cineWhoosh', 0.7], [650, 'steps', 0.9], [950, 'steps', 0.8], [1150, 'swingHeavy', 0.7], [1300, 'earthRumble', 0.8],
        [1500, 'slam', 0.8], [1510, 'frostCrack', 0.4], [1900, 'boneClatter', 0.6], [2000, 'earthRumble', 0.8], [2150, 'boneClatter', 0.7], [2400, 'boneClatter', 0.8], [2720, 'fireWhoosh', 0.9],
        [3100, 'thunder', 0.8], [3120, 'wolfHowl', 0.6], [3150, 'bossImpact', 0.5], [3350, 'shadowHum', 0.8], [3780, 'bossImpact', 0.8], [4000, 'rustle', 0.6], [4500, 'swingHeavy', 0.5], [4900, 'earthRumble', 0.45], [5550, 'slam', 0.4], [5700, 'windGust', 0.4], [5900, 'rustle', 0.35],
        [6770, 'shadowHum', 0.9], [7030, 'fireBoom', 0.9], [7050, 'thunder', 0.6], [7110, 'windGust'], [7350, 'fireWhoosh', 0.8], [7750, 'cineWhoosh', 0.7], [8280, 'swingHeavy'], [8500, 'cineWhoosh', 0.9], [9060, 'slam'], [9062, 'gateBreak', 0.8], [9080, 'thunder', 0.7],
      ],
    },
    // (his crown lit in the dark, his eyes, his jaws; and the same wings)
    short: {
      file: 'vaelkhar-short', ms: 1580, hush: [0, 340],
      cues: [[0, 'fireWhoosh', 0.6], [100, 'shadowHum', 0.9], [340, 'wolfHowl', 0.6], [600, 'swingHeavy'], [740, 'cineWhoosh', 0.8], [1120, 'slam'], [1122, 'gateBreak', 0.8]],
    },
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
