// ART-WIRE-7 (docs/notes/art-wire-7b.md): each achievement's medal, one of the eight painted from the LOOSE-ENDS prompt
// (art-source/ui/achievement-medals.png, cut by tools/art-wire-7/cut.py into ui/release/achievement-medal-<theme>.webp). Pure: no DOM.

export const MEDAL_THEMES = ['battle', 'star', 'wave', 'hero', 'unhurt', 'boss', 'daily', 'goat'] as const;
export type MedalTheme = (typeof MEDAL_THEMES)[number];

/** Each achievement's theme: crossed swords for battles won, the star for stars, the wave for waves reached, the crowned helm for heroes
 *  (their levels, ranks, the roster and recruiting), the shield and heart for none lost, the horned skull for bosses, the sun for the daily,
 *  the goat for Duchess. */
export const MEDAL_OF: Readonly<Record<string, MedalTheme>> = {
  firstWin: 'battle', yokaiOnly: 'battle', relics5: 'battle', tower1: 'battle',
  flawless: 'unhurt',
  perfect: 'star', stars50: 'star',
  stage10: 'wave', stage20: 'wave', stage30: 'wave', tower20: 'wave',
  threeStar: 'hero', level10: 'hero', level30: 'hero', level50: 'hero', level100: 'hero', allHeroes: 'hero', recruiter: 'hero',
  bosses: 'boss',
  daily: 'daily', daily1000: 'daily',
  duchessFavour: 'goat', duchessCrown: 'goat', duchessTactician: 'goat', duchessHaystack: 'goat',
};

/** An achievement's medal picture (an unknown one wears the swords). */
export const medalUrl = (id: string): string => `ui/release/achievement-medal-${MEDAL_OF[id] ?? 'battle'}.webp`;
