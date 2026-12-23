// ASKEL-SHADOW-CALL (docs/notes/askel-shadow-call.md): an Eidolon's whole attack told as a shadow play. The horn is blown, the fight is covered by a
// short full-screen film of the attack in the Eidolon's own stained glass (`src/callFilms/<id>.mp4`, drawn by tools/eidolon-shadow), and
// the board comes back on the blow, its foes struck and burning. On by the owner's word for each Eidolon with a film here (Askel, Nivra,
// Voltara, Gorm, Duchess, Aurelan and Vaelkhar); the others keep their old call. Looks only: the film never touches the fight; the call's clock lets the strike
// through at `STRIKE` as it always has. Pure: no DOM, no Pixi, so the tests read it.

import { blowMs } from './eidolonBlowRules';
import type { MomentTimes } from './eidolonRules';
import type { Cue } from './render/soundRules';

/** Which call is played: the old one, or the shadow play (on by the owner's word; an Eidolon with no film here keeps its old call). */
export type CallStyle = 'now' | 'film';
export const CALL_STYLE: CallStyle = 'film';

/** One cut of an Eidolon's film: its file, how long it runs, and its sounds by the film's own time (the film is silent, so its sounds keep to
 *  the player's sliders, and a phone never refuses to start it). A sound's `rate` is how fast it is played, its pitch with it (below nought: backwards). */
export interface ShadowFilm {
  file: string;
  ms: number;
  cues: readonly (readonly [at: number, cue: Cue, gain?: number, rate?: number])[];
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
        [5420, 'bossImpact', 0.75], [5425, 'fireBoom', 0.75], [5430, 'fireWhoosh'], [5800, 'fireWhoosh'], [6200, 'fireBoom', 0.8], [6220, 'fireWhoosh'], [6600, 'deathBurn', 0.6],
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
  gorm: {
    // (the Hammer Falls: a mountain with snow on it, and he behind it, his eyes opening over its peak; he takes it up by the root and swings it round over the
    //  clouds; it hangs over the army from his shoulder, and he turns and finds them; nothing; it comes down; and the ground comes on at us in a wave)
    full: {
      file: 'gorm', ms: 7580, hush: [5680, 6430],
      cues: [
        [0, 'windGust', 0.7], [350, 'earthRumble', 0.7], [1380, 'deathStone', 0.6], [1400, 'shadowHum', 0.7], [1900, 'slam', 0.6], [1950, 'wallBreak', 0.8], [1960, 'earthRumble'], [2350, 'deathStone', 0.6], [2600, 'wallBreak', 0.8],
        [2900, 'windGust', 0.6], [2950, 'cineWhoosh', 0.7], [3650, 'cineWhoosh', 0.8], [3700, 'windGust', 0.7], [4150, 'cineWhoosh', 0.9], [4500, 'cineWhoosh'], [5000, 'windGust', 0.5], [5150, 'deathStone', 0.4], [5400, 'deathStone', 0.35], [5620, 'deathStone', 0.35],
        [6430, 'cineWhoosh'], [6450, 'windGust'], [6700, 'swingHeavy'], [7050, 'bossImpact', 0.6], [7052, 'slam', 0.45], [7055, 'wallBreak', 0.5], [7070, 'earthRumble', 0.8], [7250, 'wallBreak', 0.4], [7300, 'earthRumble', 0.6],
      ],
    },
    // (his eyes under it; it comes down; and the same wave)
    short: {
      file: 'gorm-short', ms: 1580, hush: [0, 420],
      cues: [[0, 'windGust', 0.6], [50, 'deathStone', 0.5], [420, 'cineWhoosh'], [440, 'windGust'], [700, 'swingHeavy'], [1000, 'bossImpact', 0.55], [1002, 'slam', 0.4], [1005, 'wallBreak', 0.45], [1010, 'earthRumble', 0.7], [1300, 'wallBreak', 0.6]],
    },
  },
  aurelan: {
    // (the Rose Window: the host files up a hill by night; the hill opens an eye, and shuts it, and opens both; he gets up, the men thrown off him, the panes lit out from
    //  the sun behind his head, and their shadows swing round behind them; the breath drawn; nothing; the roar, the window blazing ring after ring, and they burn
    //  from their edges in, one after another; and he comes on to us, till the light in his throat is all there is)
    full: {
      file: 'aurelan', ms: 8580, hush: [5450, 6150],
      cues: [
        [0, 'windGust', 0.5], [60, 'steps', 0.45], [700, 'steps', 0.45], [1350, 'steps', 0.45], [2050, 'shadowHum', 0.8], [2060, 'earthRumble', 0.5], [2850, 'holyChime', 0.5], [2950, 'earthRumble', 0.9], [3050, 'windGust', 0.7],
        [3250, 'dash', 0.6], [3700, 'slam', 0.4], [3850, 'hitHeavy', 0.45], [4000, 'holyChime', 0.6], [4500, 'holyChime', 0.5], [5150, 'windGust', 0.8],
        [6150, 'bossImpact', 0.7], [6152, 'greatHorn', 0.8], [6155, 'thunder', 0.55], [6160, 'earthRumble'], [6180, 'fireBoom', 0.5], [6350, 'fireWhoosh', 0.8], [6500, 'crackle', 0.8], [6900, 'deathBurn', 0.5], [7050, 'cineWhoosh', 0.8], [7100, 'earthRumble', 0.8],
        [7980, 'fireBoom', 0.8], [7985, 'holyChime'], [7990, 'windGust'], [8200, 'fireWhoosh'],
      ],
    },
    // (the breath held; the roar; and through)
    short: {
      file: 'aurelan-short', ms: 1580, hush: [0, 460],
      cues: [[0, 'windGust', 0.6], [460, 'bossImpact', 0.7], [462, 'greatHorn', 0.75], [465, 'thunder', 0.5], [480, 'earthRumble', 0.9], [700, 'crackle', 0.7], [1020, 'cineWhoosh', 0.8], [1230, 'fireBoom', 0.7], [1235, 'holyChime', 0.9], [1300, 'fireWhoosh', 0.8]],
    },
  },
  vaelkhar: {
    // (the Black Sun, `tools/eidolon-shadow/blacksun.js`: full day; a black disc over the sun, the panes going out; it is his eye; the mountains stand up, and are his shoulders; chains
    //  haul the host into the ring, and all of it is drawn in to a point; nothing; his claw shuts on it, and comes down at us, and opens)
    full: {
      file: 'vaelkhar', ms: 9800, hush: [7340, 8180],
      cues: [
        [0, 'holyChime', 0.25, 0.55], [200, 'windGust', 0.28, 0.6], [300, 'rustle', 0.28, 0.6], [450, 'shadowHum', 0.5, 0.42], [750, 'frostCrack', 0.16, 0.5], [860, 'frostCrack', 0.17, 0.53],
        [950, 'shadowHum', 0.45, 0.4], [980, 'frostCrack', 0.18, 0.56], [1090, 'frostCrack', 0.19, 0.59], [1210, 'frostCrack', 0.2, 0.5], [1330, 'frostCrack', 0.21, 0.53],
        [1440, 'frostCrack', 0.22, 0.56], [1560, 'frostCrack', 0.24, 0.59], [1570, 'bossImpact', 0.5, 0.42], [1600, 'fireWhoosh', 0.45, 0.45], [1670, 'frostCrack', 0.25, 0.5],
        [1790, 'frostCrack', 0.26, 0.53], [1900, 'frostCrack', 0.27, 0.56], [1900, 'cineWhoosh', 0.39, 0.7], [2280, 'runeSlide', 0.5, 0.45], [2340, 'swingHeavy', 0.34, 0.35],
        [2520, 'shadowHum', 0.39, 0.5], [2820, 'drumHit', 0.56, 0.45], [2830, 'tugSwing', 0.22, 0.6], [3220, 'earthRumble', 0.67, 0.42], [3240, 'wallBreak', 0.5, 0.45], [3750, 'gateBreak', 0.56, 0.42],
        [3780, 'earthRumble', 0.56, 0.45], [4000, 'deathStone', 0.45, 0.55], [4020, 'wallBreak', 0.39, 0.55], [4100, 'frostShatter', 0.22, 0.45], [4150, 'windGust', 0.62, 0.32],
        [4260, 'deathStone', 0.45, 0.5], [4400, 'wallBreak', 0.45, 0.5], [4550, 'deathStone', 0.39, 0.45], [4590, 'bossImpact', 0.56, 0.53], [4850, 'earthRumble', 0.39, 0.5], [5000, 'windGust', 0.34, 0.38],
        [5720, 'gateHit', 0.45, 0.65], [5740, 'tugSwing', 0.36, 0.7], [5790, 'hitSword', 0.22, 0.6], [5850, 'hitSword', 0.2, 0.55], [5980, 'gateHit', 0.56, 0.65], [6000, 'tugSwing', 0.45, 0.7],
        [6050, 'bossSkill', 0.5, 0.58], [6050, 'hitSword', 0.28, 0.6], [6110, 'hitSword', 0.25, 0.55], [6240, 'gateHit', 0.73, 0.65], [6240, 'wallBreak', 0.56, 1.08], [6260, 'tugSwing', 0.58, 0.7],
        [6310, 'hitSword', 0.36, 0.6], [6340, 'earthRumble', 0.62, 0.7], [6370, 'hitSword', 0.33, 0.55], [6420, 'bossImpact', 0.62, -1.3], [6500, 'boneClatter', 0.34, 0.6],
        [6600, 'gateBreak', 0.39, 1.36], [6620, 'wallBreak', 0.5, -1.45], [7200, 'cineWhoosh', 0.5, -1.16], [8180, 'shadowHum', 0.39, 0.5], [8400, 'gateHit', 0.56, 0.5], [8420, 'crackle', 0.39, 0.8],
        [8500, 'fireWhoosh', 0.34, 0.45], [8950, 'swingHeavy', 0.56, 0.4], [9120, 'cineWhoosh', 0.45, 0.8], [9400, 'slam', 0.66, 0.45], [9400, 'bossImpact', 0.55, 0.5], [9410, 'gateBreak', 0.5, 0.55],
        [9460, 'fireBoom', 0.46, 0.5], [9550, 'holyChime', 0.22, 0.4],
      ],
    },
    // (the sun goes black; the eye; the claw)
    short: {
      file: 'vaelkhar-short', ms: 1580, hush: [0, 400],
      cues: [[0, 'shadowHum', 0.45, 0.6], [180, 'bossImpact', 0.39, 0.6], [400, 'cineWhoosh', 0.34, 0.8], [520, 'runeSlide', 0.45, 0.6], [760, 'drumHit', 0.45, 0.5], [930, 'gateHit', 0.39, 0.6], [940, 'swingHeavy', 0.5, 0.5], [1100, 'cineWhoosh', 0.45, 0.9], [1270, 'slam', 0.39, 0.5], [1272, 'bossImpact', 0.34, 0.6], [1300, 'fireBoom', 0.39, 0.6]],
    },
  },
  duchess: {
    // (DUCHESS-EIDOLON, `tools/shadow-play/films/call-duchess`: a goat close in the heather, what was lost waking round her; the dark behind her gets up, out of the top of the
    //  picture; a ring hung on her horn, and lit; whole, with the host before her; her great face, and silence; the bleat, once; and she runs, beside us and then at us, into the hearth's light)
    full: {
      file: 'duchess', ms: 8850, hush: [5450, 5800],
      cues: [
        [0, 'windGust', 0.5], [100, 'steps', 0.4], [500, 'holyChime', 0.3], [950, 'rustle', 0.5], [1350, 'earthRumble', 0.8], [2400, 'bossImpact', 0.4], [3240, 'holyChime', 0.7], [3750, 'slam', 0.5], [5050, 'windGust', 0.3],
        [5800, 'greatHorn', 0.9], [5820, 'windGust'], [5850, 'slam', 0.6], [6700, 'earthRumble'], [6710, 'dash', 0.8], [6850, 'hitHeavy', 0.8], [7050, 'hitHeavy', 0.8], [7250, 'hitHeavy', 0.9],
        [7450, 'slam', 0.6], [7750, 'hitHeavy', 0.8], [7980, 'slam', 0.8], [8050, 'cineWhoosh'], [8200, 'fireWhoosh', 0.8], [8600, 'earthRumble', 0.7],
      ],
    },
    short: { file: 'duchess-short', ms: 1600, cues: [[0, 'earthRumble'], [20, 'dash', 0.8], [180, 'hitHeavy', 0.8], [420, 'slam', 0.6], [680, 'hitHeavy', 0.9], [750, 'cineWhoosh', 0.9], [900, 'fireWhoosh', 0.8]], hush: [0, 420] },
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
