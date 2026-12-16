// ART-WIRE-7 (docs/notes/art-wire-7b.md): each achievement's medal, one of the eight painted from the LOOSE-ENDS prompt
// (art-source/ui/achievement-medals.png, cut by tools/art-wire-7/cut.py into ui/release/achievement-medal-<theme>.webp). Pure: no DOM.

export const MEDAL_THEMES = ['battle', 'star', 'wave', 'hero', 'unhurt', 'boss', 'daily', 'goat'] as const;
export type MedalTheme = (typeof MEDAL_THEMES)[number];

/** Each achievement's theme: crossed swords for battles won, the star for stars, the wave for waves reached, the crowned helm for heroes
 *  (their levels, ranks, the roster and recruiting), the shield and heart for none lost, the horned skull for bosses, the sun for the daily,
 *  the goat for Duchess. */
export const MEDAL_OF: Readonly<Record<string, MedalTheme>> = {
  firstWin: 'battle', yokaiOnly: 'battle', relics5: 'battle',
  flawless: 'unhurt',
  perfect: 'star', stars50: 'star',
  stage10: 'wave',
  threeStar: 'hero', level10: 'hero', level30: 'hero', level50: 'hero', level100: 'hero', allHeroes: 'hero', recruiter: 'hero',
  bosses: 'boss',
  daily: 'daily', daily1000: 'daily',
  duchessFavour: 'goat', duchessCrown: 'goat', duchessTactician: 'goat', duchessHaystack: 'goat',
  // (LONG-ROAD 3: the road's own medal once painted, `roadMedalUrl`; the wave's theme until then)
  road20: 'wave', road30: 'wave', road50: 'wave', road100: 'wave', road200: 'wave',
};

/** LONG-ROAD 3: the Long Road's five achievements wear the road's own medal, a milestone on the road in ART-WIRE-7c's frame
 *  (`docs/notes/long-road-art-prompts.md`), dropped in by file name as it lands (`tools/long-road/pack.py`, `__ROAD_ART__`); the wave's medal
 *  stands in until then. */
export const ROAD_ACHIEVEMENTS: readonly string[] = ['road20', 'road30', 'road50', 'road100', 'road200'];
const roadMedalLanded = (): boolean => typeof __ROAD_ART__ !== 'undefined' && __ROAD_ART__.includes('achievement-medal');
export const roadMedalUrl = (landed = roadMedalLanded()): string => (landed ? 'ui/long-road/achievement-medal.webp' : 'ui/release/achievement-medal-wave.webp');

/** An achievement's medal picture (an unknown one wears the swords). */
export const medalUrl = (id: string): string => (ROAD_ACHIEVEMENTS.includes(id) ? roadMedalUrl() : `ui/release/achievement-medal-${MEDAL_OF[id] ?? 'battle'}.webp`);
