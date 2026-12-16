// The summoning stones moved from the old endless mode and the Calamity (FIRST-HOUR 3, the owner's call). The old endless mode's chests and
// the Calamity's clears and chests paid a daily player about a quarter of a year's stones. Those modes are gone (STAND-GONE, CALAMITY-GONE),
// and their stones are paid elsewhere, so the pace of collecting heroes stays where it was (`npm run unlock-pace`): in the daily chest, in an
// army's Legendary first-clear chest (its tenth star; the Assault's Conquest chest held it until the Assault was withdrawn, RELEASE-TRIM,
// `docs/notes/release-trim.md`) and in a Warband's chest. The old endless mode's share (`GONE_SHARE`) is moved unless the Long Road is on,
// whose waystones pay it; the Calamity's (`CALAMITY_SHARE`) is always moved. Crowns are not moved. Pure rules: no Pixi, no DOM.

import { LONG_ROAD } from './roadSave';

/** The stones added where: to each daily chest, to an army's Legendary first-clear chest (a hold's first Conquest chest's 8 before
 *  RELEASE-TRIM), and to a Warband's chest (the regrouped Warband's, `warbandChests`). */
export const MOVED_STONES = { daily: 1, legend: 8, warband: 1 } as const;
export type MovedTo = keyof typeof MOVED_STONES;

/** The two shares of the stones moved (a year of `unlock-pace` before the modes were hidden: the endless mode's chests 158, the Calamity's
 *  clears and chests 267): the old endless mode's (the Long Road's now), and the Calamity's. */
export const GONE_SHARE = 0.4;
export const CALAMITY_SHARE = 0.6;

/** A tool's or a test's switch: false pays no moved stones at all (to measure the pace without them). */
let moving = true;
export const setStonesMoved = (on: boolean): void => void (moving = on);

/** The share of the moved stones paid just now: the Calamity's share, and the old endless mode's share unless the Long Road is on
 *  (LONG-ROAD: the road is the endless mode now, and its waystones pay that share themselves, so it is no longer moved; the year's total is
 *  the same: `npm run unlock-pace -- --road`). */
export const hiddenStoneShare = (): number => (moving ? (LONG_ROAD.on ? 0 : GONE_SHARE) + CALAMITY_SHARE : 0);

/**
 * The stones added to a daily chest, a Legendary first-clear chest or a Warband's chest just now. While the share is a whole number of stones
 * (the whole share, or none) every chest holds it, as it always did. LONG-ROAD: a part share (the Calamity's alone, the Long Road paying
 * the old endless mode's) is paid a whole stone at a time, each chest in turn holding its part of it by `key` (a daily chest's date, an army's
 * place, a chest's seed), so the year holds the share itself and not a rounding of it (a daily chest's 0.6 of a stone rounded was a whole
 * one, and the endless mode's share never left).
 */
export function movedStones(to: MovedTo, key = 0): number {
  const n = MOVED_STONES[to] * hiddenStoneShare();
  if (Math.abs(n - Math.round(n)) < 1e-9) return Math.round(n);
  const k = Math.abs(Math.floor(key)) % 1000003;
  return Math.floor(n * (k + 1) + 1e-9) - Math.floor(n * k + 1e-9);
}

/** A daily chest's date (yyyymmdd) as a running day count, for its turn of a part share (`movedStones`); gaps at a month's end do not matter. */
export const dayTurn = (date: number): number => Math.floor(date / 10000) * 372 + (Math.floor(date / 100) % 100 - 1) * 31 + (date % 100 - 1);
