// FIRST-WIN (docs/notes/first-win.md), the owner's call: after a new player's first win the game points them to a fight they can win. The
// camp pointed at the Undead Legion, called "Matched" or "Stretch" by an estimate that holds a full company against it; measured over the
// save a new player really has (its band of three, level 7, no spell yet), it is won 2 times in 105, and the Orc Warband's Hard 5.
// - A newcomer: the first army beaten on Normal and nothing else, its party still under the level the Legion becomes a fight at (`grownAt`).
//   SECOND-ARMY (docs/notes/second-army.md): or, sooner, the first army beaten twice and the Legion Matched or better for the party,
//   or beaten three times and the Legion a Stretch.
// - Its next fight: the Daily, on a day whose theme is a kind one (`FAIR_THEMES`), until it has been played that day; else the first army again.
// - Every other fight is called Overmatched for it (`armyChallenge`), so the camp, the war table and the army's page all say the same.
// No fight is made easier or harder. Any other save is as before. Pure: no DOM.

import { armyEstimate } from './armyChallenge';
import { ARMIES, armyCleared, recordOf, type Army } from './armies';
import { featureOpen } from './castleGates';
import { dailyTheme } from './dailyThemes';
import { levelOfKind } from './levels';
import type { Meta } from './meta';

/** The party's average level at which the second army becomes a fair fight: with no Mage Tower, so no king's spell, won 58% of the time at
 *  level 10 to 11 and 77% at 12 to 13; with the tower the camp asks for standing, 88% from level 8 on (`tools/first-win/secondHour.mjs`). */
export const GROWN = 12;
export const GROWN_TOWER = 8;
export const grownAt = (m: Meta): number => (featureOpen(m, 'spells') ? GROWN_TOWER : GROWN);
/** The Dailies a newcomer is sent to, by the day's theme, which brings its own boss: those won 84 times in 100 or more by the day's five at
 *  level 1 (376 of 408 over a year of days, `tools/first-win/daily.mjs 336`). The other eleven are won from 33 to 75 times in 100, and a
 *  walk by hand lost one of them that the bot wins: a newcomer sets no rune yet, and wants the room. */
export const FAIR_THEMES: readonly string[] = ['wild', 'high', 'glass', 'samurai', 'arcane', 'swarm', 'frontier'];

const averageLevel = (m: Meta, party: readonly string[]): number => (party.length ? party.reduce((n, k) => n + levelOfKind(m, k), 0) / party.length : 1);

/** The first army beaten on Normal, nothing else beaten yet. */
export const onlyFirstBeaten = (m: Meta): boolean =>
  armyCleared(m, ARMIES[0].id) && !ARMIES.some((a, i) => (i > 0 && armyCleared(m, a.id)) || Object.values(recordOf(m, a.id).hard ?? {}).some((h) => h.clears > 0));

/** SECOND-ARMY (the director's call): the wins on the first army that open the second one, when the War Room's own estimate calls it
 *  Matched or better for the party. After one win a first try at the Legion is lost 48 times in 48, at about wave 4; after two it is won
 *  about half the time and lost near its last wave (`node tools/first-win/secondHour.mjs`, `PROBE=1`). A quick player beat the first army
 *  four times, 35 minutes, before it was sent on (`docs/notes/first-hour-4.md`). */
export const READY_WINS = 2;
/** The wins after which a Stretch will do, so nobody is held long. (At two, a first try called Matched was won 58 times in 111 and one called
 *  Stretch 7 in 32: too hard for a second army.) */
export const STRETCH_WINS = 3;
export function readyForSecond(m: Meta, party: readonly string[] = m.party): boolean {
  const wins = recordOf(m, ARMIES[0].id).clears;
  if (wins < READY_WINS) return false;
  const { label } = armyEstimate(m, ARMIES[1], 0, party);
  return label !== 'Overmatched' && (label !== 'Stretch' || wins >= STRETCH_WINS);
}

/** Such a save, its party not grown yet. */
export const newcomer = (m: Meta, party: readonly string[] = m.party): boolean => onlyFirstBeaten(m) && averageLevel(m, party) < grownAt(m) && !readyForSecond(m, party);

/** A fight a newcomer is not ready for: any but the first army on Normal. */
export const tooSoon = (m: Meta, a: Army, tier: number, party: readonly string[] = m.party): boolean => !(tier === 0 && a.id === ARMIES[0].id) && newcomer(m, party);

/** What a newcomer is pointed to on `date` (null: not a newcomer, the camp points as ever). */
export function firstWinStep(m: Meta, date: number): 'daily' | 'army' | null {
  if (!newcomer(m)) return null;
  return FAIR_THEMES.includes(dailyTheme(date)?.id ?? '') && !(m.daily[String(date)]?.plays) ? 'daily' : 'army';
}
