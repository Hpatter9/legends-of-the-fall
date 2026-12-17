// FIRST-HOUR-3 (docs/notes/first-hour-3.md): on a new save the Summoning Sanctum comes first. The director: right after the guided run,
// the first thing on the camp is the call to raise the Sanctum; the camp's other cards, the next army's card and the War Council's nudge
// wait until it stands and the first summon is made, so a new player holds four heroes or more before run 2.
// - `sanctumFirst`: a save that had the guided run (the coach on), its run over, with the Sanctum unbuilt or no stone yet used.
// - The first summon is always made and always a hero: the Sanctum, as it stands on such a save, tops the stones up to one
//   (`sanctumStones`), and that save's pulls are the lucky one, a whole hero not yet owned, until it owns six (`firstPullHero`, read by
//   `pullOnce`; the luck stream takes its draw as ever, so the pulls after are unchanged); the summon page says so (`wholeLine`).
// - `gateHold` / `holdForGate` (the director: a building should never stand buildable and unbuilt for two runs): after a win, while a
//   gate building's call stands open and its price is in hand, the next army's card waits, once per gate, as the Sanctum's does; the
//   battle button stays usable but quiet and the call glows (`gateHeld`), until it is built or no longer called.
// Behind its switch (`FIRST_SUMMON`); a save without the guided run (an old one, a skipped tutorial, the tools' started save) is as before.
// Pure: no DOM.

import { campGate, featureOpen, gateOf, type GateFeature } from './castleGates';
import { siteCosts, siteLevel } from './castle';
import type { Meta } from './meta';

/** The switch. */
export const FIRST_SUMMON = true;

/** A save that had the guided run and still has its coach (not skipped, not an old save). */
const guided = (m: Pick<Meta, 'firstSteps'>): boolean => !!m.firstSteps && !m.firstSteps.off;

/** The camp waits for the Sanctum: the guided run over (`runOver`: the caller knows it is, a run just ended, before the coach has noted
 *  it), and the Sanctum unbuilt or no stone used yet. */
export const sanctumFirst = (m: Meta, runOver = false): boolean =>
  FIRST_SUMMON && guided(m) && (runOver || !!m.firstSteps?.ran) && (!featureOpen(m, 'summoning') || m.pulls === 0);

/** The director: until a guided save owns this many heroes, every pull brings a whole new one (then shards, as for everyone). */
export const WHOLE_UNTIL = 6;

/** A pull of such a save brings a whole hero: the first, and every one until it owns `WHOLE_UNTIL`. */
export const firstPullHero = (m: Pick<Meta, 'firstSteps' | 'pulls' | 'unlocked'>): boolean => FIRST_SUMMON && guided(m) && m.unlocked.length < WHOLE_UNTIL;

/** The Sanctum stands on such a save: the stones topped up to one, so the first summon is in hand. Returns the stones given. */
export function sanctumStones(m: Meta): number {
  if (!FIRST_SUMMON || !guided(m) || m.pulls > 0) return 0;
  const give = Math.max(0, 1 - (m.stones ?? 0));
  m.stones = (m.stones ?? 0) + give;
  return give;
}

/** The call a win would hold for: a guided save's camp calls a gate building, its first price in hand, and that gate has not held a
 *  card before. */
export function gateHold(m: Meta): GateFeature | null {
  if (!FIRST_SUMMON || !guided(m) || !m.firstSteps?.ran) return null;
  const call = campGate(m);
  if (!call || call.feature === 'summoning') return null;
  const g = gateOf(call.feature);
  if (siteLevel(m.castle, g.site) > 0 || (m.crowns ?? 0) < siteCosts(g.site)[0]) return null;
  return m.firstSteps.held?.includes(call.feature) ? null : call.feature;
}

/** A win, on such a save: if a call holds the next army's card, note it (once per gate) and say so; the page then leaves the camp up. */
export function holdForGate(m: Meta): boolean {
  const f = gateHold(m);
  if (!f || !m.firstSteps) return false;
  (m.firstSteps.held ??= []).push(f);
  m.firstSteps.hold = f;
  return true;
}

/** The camp holds for a gate's call now: the battle button quiet, the call glowing; over once that gate is built or no longer called. */
export function gateHeld(m: Meta): boolean {
  const f = m.firstSteps?.hold;
  if (!f) return false;
  const call = campGate(m);
  if (call?.feature === f) return true;
  delete m.firstSteps!.hold;
  return false;
}

/** The summon page's line while pulls come whole (null after). */
export const wholeLine = (m: Pick<Meta, 'firstSteps' | 'pulls' | 'unlocked'>): string | null =>
  firstPullHero(m) ? `Your first heroes come at once: each raven brings a new hero until you have ${WHOLE_UNTIL}. After that, ravens bring back pleas.` : null;
