// The Last Stand and the Calamity are hidden for now (the owner's call: they are to be reworked as part of Assault mode). One flag
// turns them off for the player: no camp place, no quest, achievement, tip or scene that sends anyone there. The code, the saves and the
// modes' own sim tests all stay, so a run begun in either mode sits untouched in its slot until the flag is lifted.
// Pure rules: no Pixi, no DOM.

import type { Goal, Need, QuestDef } from './questData';
import { LONG_ROAD } from './roadSave';

/** The one switch (true: both modes hidden). Flip the default to false to show both modes again; a test of the modes' own rules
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

export type HideableMode = 'tower' | 'calamity';

/** Whether a mode is shown to the player (the Last Stand is `tower` in the unlock rules). */
export const modeShown = (k: HideableMode): boolean => !hidden || (k !== 'tower' && k !== 'calamity');

/** Goal kinds that are only done inside a hidden mode. */
const MODE_GOALS: ReadonlySet<string> = new Set(['standWave', 'standRoom', 'holdLine', 'calGuardian', 'calClear']);

const goalHidden = (g: Goal): boolean => {
  if (MODE_GOALS.has(g.kind)) return true;
  const mode = (g as { mode?: string }).mode;
  return mode === 'tower' || mode === 'stand' || mode === 'calamity';
};

const needHidden = (n: Need): boolean => (n.kind === 'mode' ? true : n.kind === 'ascension' ? true : n.kind === 'all' ? n.of.some(needHidden) : false);

/** Whether a quest asks for either hidden mode (in its needs or any objective): while hidden it is never offered. */
export function questNeedsHiddenMode(q: QuestDef): boolean {
  if (needHidden(q.needs)) return true;
  return [q.goal, ...(q.goals ?? [])].some(goalHidden);
}

/** Whether a quest may be shown or offered right now. */
export const questShown = (q: QuestDef): boolean => !hidden || !questNeedsHiddenMode(q);

/** The achievements only a hidden mode can earn. One already earned stays on the list (and claimable); the rest are not shown or checked. */
// (FIRST-HOUR 2: 'Twenty Waves' and 'Thirty Waves' ask for wave 20 and 30 of one run. Every army is 15 waves and the daily ten, so only the
// endless mode ever reached them: they wait with it.)
export const HIDDEN_MODE_ACHIEVEMENTS: readonly string[] = ['tower1', 'tower20', 'stage20', 'stage30'];

/** Whether a line of the page's words names a hidden mode, so a list of tips or sources can leave it out while the modes are hidden. */
export const namesHiddenMode = (text: string): boolean => hidden && /Last Stand|Calamity/.test(text);

/** Whether an achievement shows (and can be earned) for a save that holds `earned`. */
export const achievementShown = (id: string, earned: readonly string[]): boolean => !hidden || !HIDDEN_MODE_ACHIEVEMENTS.includes(id) || earned.includes(id);

/** Whether a boss's trophy hangs on the Trophy wall (FIRST-HOUR 2): the Calamity's heralds can only be beaten in the Calamity, so their
 *  empty plaques wait with it; one already won stays. The other twelve are the armies' bosses, whatever the wall's old chip called them. */
export const trophyShown = (origin: string, earned: boolean): boolean => !hidden || origin !== 'calamity' || earned;

/** The named Legendary pieces whose only source is in a hidden mode (FIRST-HOUR 2): the spire's act guardians, the Calamity, a wave of the
 *  Last Stand, Vaelkhar's heart (his chain opens with the Calamity cleared) and a quest that needs a mode (`lostWordsLibrary`). */
export const HIDDEN_MODE_LEGENDS: readonly string[] = ['helmSevenWinters', 'ferrymansCoat', 'wyrmhideVaelkhar', 'gravesong', 'unwrittenBook', 'sevenLeagueBoots', 'ashwalkerSabatons'];

/** Whether a legend is listed in the codex: one that waits in a hidden mode is not, until the mode is back; one already found stays. */
export const legendShown = (id: string, found: boolean): boolean => !hidden || found || !HIDDEN_MODE_LEGENDS.includes(id);

// ---- the hidden modes' summoning stones, moved (FIRST-HOUR 3, the owner's call) ----
// The Last Stand's chests and the Calamity's clears and chests paid a daily player about a quarter of a year's stones. While a mode is
// hidden its share is paid elsewhere, so the pace of collecting heroes stays where it was (`npm run unlock-pace`): in the daily chest, and
// in an army's Legendary first-clear chest (its tenth star; the Assault's Conquest chest held it until the Assault was withdrawn,
// RELEASE-TRIM, `docs/notes/release-trim.md`). Each amount is scaled
// by the share of the hidden modes' stones that is hidden just now, so showing a mode again takes its part of the added stones away as its
// own stones come back, and the year's total does not double. Crowns are not moved.

/** The stones added where, while both modes are hidden: to each daily chest, to an army's Legendary first-clear chest (a hold's first
 *  Conquest chest's 8 before RELEASE-TRIM), and to a Warband's chest (the regrouped Warband's, `warbandChests`). */
export const MOVED_STONES = { daily: 1, legend: 8, warband: 1 } as const;
export type MovedTo = keyof typeof MOVED_STONES;

/** Each hidden mode's share of the stones the two paid (a year of `unlock-pace` before they were hidden: the spire's chests 158, the
 *  Calamity's clears and chests 267). */
export const MOVED_SHARE: Readonly<Record<HideableMode, number>> = { tower: 0.4, calamity: 0.6 };

/** A tool's or a test's switch: false pays no moved stones whatever is hidden (to measure the pace without them). */
let moving = true;
export const setStonesMoved = (on: boolean): void => void (moving = on);

/** The share of the hidden modes' stones that is hidden just now: 1 with both hidden, 0 with both shown. LONG-ROAD: the Long Road took the
 *  Last Stand's place as the endless mode, and its waystones pay the stones the Last Stand's chests did, so while it is on that share is
 *  no longer moved (the year's total is the same: `npm run unlock-pace -- --road`). */
export const hiddenStoneShare = (): number => (moving ? (modeShown('tower') || LONG_ROAD.on ? 0 : MOVED_SHARE.tower) + (modeShown('calamity') ? 0 : MOVED_SHARE.calamity) : 0);

/**
 * The stones added to a daily chest, a Legendary first-clear chest or a Warband's chest just now. While the share is a whole number of stones
 * (both modes hidden, or none) every chest holds it, as it always did. LONG-ROAD: a part share (the Calamity's alone, the Long Road paying
 * the Last Stand's) is paid a whole stone at a time, each chest in turn holding its part of it by `key` (a daily chest's date, an army's
 * place, a chest's seed), so the year holds the share itself and not a rounding of it (a daily chest's 0.6 of a stone rounded was a whole
 * one, and the Last Stand's share never left).
 */
export function movedStones(to: MovedTo, key = 0): number {
  const n = MOVED_STONES[to] * hiddenStoneShare();
  if (Math.abs(n - Math.round(n)) < 1e-9) return Math.round(n);
  const k = Math.abs(Math.floor(key)) % 1000003;
  return Math.floor(n * (k + 1) + 1e-9) - Math.floor(n * k + 1e-9);
}

/** A daily chest's date (yyyymmdd) as a running day count, for its turn of a part share (`movedStones`); gaps at a month's end do not matter. */
export const dayTurn = (date: number): number => Math.floor(date / 10000) * 372 + (Math.floor(date / 100) % 100 - 1) * 31 + (date % 100 - 1);
