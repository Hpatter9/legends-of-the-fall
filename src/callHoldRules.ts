import type { BattleEvent } from './sim/battle';

/**
 * EIDOLON-CALLS: what waits while an Eidolon has the screen, from its horn to the end of its landing. Pure: the page asks, the tests ask.
 *
 * Every card, banner, cut-in and speech bubble that is not a warning is kept off the call. A card or cut-in comes once the call is over; a
 * bubble, which is only true of its moment, is not said at all. What warns stays: a life spent (`onLives`) and the foes tiring.
 */

/** What a fight told that has a card, a banner or a cut-in of its own, to be shown once the call is over. */
export const waitsForCall = (e: BattleEvent): boolean => (e.kind === 'bossSig' && e.phase === 'warn') || e.kind === 'phase' || e.kind === 'duchess' || e.kind === 'comboCast' || e.kind === 'climb';

/** What may have the screen in a fight. */
export interface FightScreen {
  /** The fight is held already: a scene, a skill's sheet, a duel's walk-in. */
  held: boolean;
  /** A boss's entrance is playing, or its card is up. */
  boss: boolean;
  /** An ultimate's moment is playing. */
  ult: boolean;
  /** An Eidolon's call, long or short, or its landing. */
  call: boolean;
  /** A nemesis's taunt is playing. */
  taunt: boolean;
}

/** Whether a card that stops the fight to teach something (a wave's tips, the Decree's) may open now: only with nothing else on the screen. */
export const mayTeach = (s: FightScreen): boolean => !s.held && !s.boss && !s.ult && !s.call && !s.taunt;
