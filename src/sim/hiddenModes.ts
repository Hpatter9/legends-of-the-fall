// The Calamity is hidden for now (the owner's call). One flag turns it off for the player: no camp place, no quest, achievement, tip or
// scene that sends anyone there. The code, the saves and the mode's own sim tests all stay, so a run begun in it sits untouched in its
// slot until the flag is lifted. (The Last Stand was hidden by it too, until STAND-GONE took it out of the game: `standGone.ts`.)
// Pure rules: no Pixi, no DOM.

import type { Goal, Need, QuestDef } from './questData';
import { LONG_ROAD } from './roadSave';

/** The one switch (true: the Calamity hidden). Flip the default to false to show it again; a test of the modes' own rules
 *  turns it off for its own file with `setModesHidden(false)` (each test file runs in its own process). */
let hidden = true;
export const modesHidden = (): boolean => hidden;
const listeners: (() => void)[] = [];
/** Something derived from the flag (the quest list) asks to be told when it changes. */
export const onModesHiddenChange = (fn: () => void): void => void listeners.push(fn);
export const setModesHidden = (on: boolean): void => {
  if (hidden === on) return;
  hidden = on;
  for (const fn of listeners) fn();
};

export type HideableMode = 'calamity';

/** Whether a mode is shown to the player. */
export const modeShown = (k: HideableMode): boolean => !hidden || k !== 'calamity';

/** Goal kinds that are only done inside a hidden mode. */
const MODE_GOALS: ReadonlySet<string> = new Set(['calGuardian', 'calClear']);

const goalHidden = (g: Goal): boolean => {
  if (MODE_GOALS.has(g.kind)) return true;
  const mode = (g as { mode?: string }).mode;
  return mode === 'tower' || mode === 'calamity';
};

const needHidden = (n: Need): boolean => (n.kind === 'mode' ? true : n.kind === 'ascension' ? true : n.kind === 'all' ? n.of.some(needHidden) : false);

/** Whether a quest asks for the hidden mode (in its needs or any objective): while hidden it is never offered. */
export function questNeedsHiddenMode(q: QuestDef): boolean {
  if (needHidden(q.needs)) return true;
  return [q.goal, ...(q.goals ?? [])].some(goalHidden);
}

/** Whether a quest may be shown or offered right now. */
export const questShown = (q: QuestDef): boolean => !hidden || !questNeedsHiddenMode(q);

/** The achievements only a hidden mode can earn. One already earned stays on the list (and claimable); the rest are not shown or checked.
 *  (None now: the four the Last Stand alone could earn went with it, STAND-GONE.) */
export const HIDDEN_MODE_ACHIEVEMENTS: readonly string[] = [];

/** Whether a line of the page's words names a hidden mode, so a list of tips or sources can leave it out while the modes are hidden. */
export const namesHiddenMode = (text: string): boolean => hidden && /Calamity/.test(text);

/** Whether an achievement shows (and can be earned) for a save that holds `earned`. */
export const achievementShown = (id: string, earned: readonly string[]): boolean => !hidden || !HIDDEN_MODE_ACHIEVEMENTS.includes(id) || earned.includes(id);

/** Whether a boss's trophy hangs on the Trophy wall (FIRST-HOUR 2): the Calamity's heralds can only be beaten in the Calamity, so their
 *  empty plaques wait with it; one already won stays. The other twelve are the armies' bosses, whatever the wall's old chip called them. */
export const trophyShown = (origin: string, earned: boolean): boolean => !hidden || origin !== 'calamity' || earned;

/** The named Legendary pieces whose only source is in a hidden mode (FIRST-HOUR 2): the spire's act guardians, the Calamity, Vaelkhar's
 *  heart (his chain opens with the Calamity cleared) and a quest that needs a mode (`lostWordsLibrary`). */
export const HIDDEN_MODE_LEGENDS: readonly string[] = ['helmSevenWinters', 'ferrymansCoat', 'wyrmhideVaelkhar', 'unwrittenBook', 'sevenLeagueBoots', 'ashwalkerSabatons'];
/** The named pieces with no source left at all, listed only for a save that found one. STAND-GONE: Gravesong was found only at a wave of
 *  the old endless mode; LONG-ROAD 2 gave it a source again, the Long Road's sixth waystone (`roadPrizes.ts`), so it has none only with the
 *  road off. */
export const sourcelessLegends = (): readonly string[] => (LONG_ROAD.on ? [] : ['gravesong']);

/** Whether a legend is listed in the codex: one that waits in a hidden mode is not, until the mode is back; one with no source left
 *  never is; one already found stays. */
export const legendShown = (id: string, found: boolean): boolean => found || (!sourcelessLegends().includes(id) && (!hidden || !HIDDEN_MODE_LEGENDS.includes(id)));

// ---- the summoning stones moved from the endless mode and the Calamity (FIRST-HOUR 3, the owner's call) ----
// The old endless mode's chests and the Calamity's clears and chests paid a daily player about a quarter of a year's stones. Those are
// paid elsewhere, so the pace of collecting heroes stays where it was (`npm run unlock-pace`): in the daily chest, and in an army's
// Legendary first-clear chest (its tenth star; the Assault's Conquest chest held it until the Assault was withdrawn, RELEASE-TRIM,
// `docs/notes/release-trim.md`). The old endless mode's share (`GONE_SHARE`) is moved unless the Long Road is on, whose waystones pay it
// (STAND-GONE took that mode out of the game); the Calamity's is paid while it is hidden, so showing it again takes its part of the added stones away as its own stones come back, and the
// year's total does not double. Crowns are not moved.

/** The stones added where, with the Calamity hidden: to each daily chest, to an army's Legendary first-clear chest (a hold's first
 *  Conquest chest's 8 before RELEASE-TRIM), and to a Warband's chest (the regrouped Warband's, `warbandChests`). */
export const MOVED_STONES = { daily: 1, legend: 8, warband: 1 } as const;
export type MovedTo = keyof typeof MOVED_STONES;

/** The two shares of the stones moved (a year of `unlock-pace` before the modes were hidden: the endless mode's chests 158, the Calamity's
 *  clears and chests 267): the old endless mode's (the Long Road's now), and the Calamity's. */
export const GONE_SHARE = 0.4;
export const CALAMITY_SHARE = 0.6;

/** A tool's or a test's switch: false pays no moved stones at all (to measure the pace without them). */
let moving = true;
export const setStonesMoved = (on: boolean): void => void (moving = on);

/** The share of the moved stones paid just now: with the Calamity hidden its share, and the old endless mode's share unless the Long Road
 *  is on (LONG-ROAD: the road is the endless mode now, and its waystones pay that share themselves, so it is no longer moved; the year's
 *  total is the same: `npm run unlock-pace -- --road`). */
export const hiddenStoneShare = (): number => (moving ? (LONG_ROAD.on ? 0 : GONE_SHARE) + (modeShown('calamity') ? 0 : CALAMITY_SHARE) : 0);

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
