import type { BattleEvent } from './sim/battle';

/**
 * EIDOLON-CALLS: what waits while an Eidolon has the screen, from its horn to the end of its landing. Pure: the page asks, the tests ask.
 *
 * Every card, banner, cut-in and speech bubble that is not a warning is kept off the call. A card or cut-in comes once the call is over; a
 * bubble, which is only true of its moment, is not said at all. What warns stays: a life spent (`onLives`) and the foes tiring.
 */

/** What a fight told that has a card, a banner or a cut-in of its own, to be shown once the call is over. */
export const waitsForCall = (e: BattleEvent): boolean => (e.kind === 'bossSig' && e.phase === 'warn') || e.kind === 'phase' || e.kind === 'duchess' || e.kind === 'comboCast' || e.kind === 'climb';
