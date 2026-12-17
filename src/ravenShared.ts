// RAVENS (docs/design/ravens.md, "Building in parallel"): the names the Rookery (stage 2), the Heroes screen (stage 3) and the art
// (stage 4) share, so the three can be built at once and meet. Where each land's region lies on the war table's map (the ravens fly
// to it), the file each hero's token is painted in, which of a hero's letters are open, and the hand-off from the Rookery's answer to
// the Heroes screen's walk-in. Pure: no Pixi, no DOM, nothing from the sim's fight.

import type { Area } from './sim/board';
import { MAP, KEEP_AT } from './warTableRules';
import { HERO_LETTERS, LETTER_STAGES, letterStage, type LetterStage } from './ravenLetters';

/** Each land's region round the keep on the war table's map: its bearing (degrees, 0 to the right, clockwise on the screen) and its
 *  reach (a share of the map's half height), seventeen lands spread round the keep, near lands near and far ones far. */
export const REGION_SPOTS: Readonly<Record<Area, readonly [deg: number, reach: number]>> = {
  highlands: [20, 0.36], forest: [95, 0.38], snow: [270, 0.4], desert: [160, 0.42], volcano: [225, 0.5], dungeon: [320, 0.44],
  plains: [55, 0.6], autumn: [130, 0.62], swamp: [185, 0.7], graveyard: [250, 0.72], ruins: [300, 0.66], temple: [345, 0.78],
  crystal: [15, 0.84], forge: [75, 0.86], shrine: [115, 0.88], warcamp: [205, 0.9], oasis: [285, 0.9],
};

/** A land's region on the war table's map (world px, the map `warTableRules.ts` lays), where its heroes' ravens fly. */
export function regionAt(land: Area): [number, number] {
  const [deg, reach] = REGION_SPOTS[land];
  const a = (deg * Math.PI) / 180;
  const ry = (MAP.h / 2) * reach;
  const rx = Math.min(ry, (MAP.w / 2) * 0.86);
  return [KEEP_AT[0] + Math.cos(a) * rx, KEEP_AT[1] + Math.sin(a) * ry];
}

/** Where a hero's raven flies: its home land's region, or the keep itself for a kind with no letters. */
export const heroRegion = (kind: string): [number, number] => {
  const land = HERO_LETTERS[kind]?.land;
  return land ? regionAt(land) : [KEEP_AT[0], KEEP_AT[1]];
};

/** A hero's token, the thing its raven carries home when it answers: painted at `src/art/ravens/tokens/<kind>.webp` (stage 4), served as
 *  `ravens/tokens/<kind>.webp`. Until a hero's is painted, the stand-in is its class's emblem (the reveal card's). */
export const tokenFile = (kind: string): string => `ravens/tokens/${kind}.webp`;

/** The letters a hero's card shows (stage 3), in order: every stage reached so far, by its pleas against those needed; a hero owned has
 *  all four. Reading only: a letter is open while its stage is reached, so nothing is saved. */
export function lettersOpen(have: number, need: number, owned: boolean): LetterStage[] {
  const at = owned ? 'coming' : letterStage(have, need);
  return LETTER_STAGES.slice(0, LETTER_STAGES.indexOf(at) + 1);
}

/** The hand-off (stage 2 to stage 3): the Rookery shows a hero answering at once (the raven home with its token, then the arrival); the
 *  Heroes screen walks that hero in along the road, once, the next time it opens. The list of heroes already walked in is kept under this
 *  key (the statues' own, so an old save's reveals are not played again); the Rookery never writes it. */
export const ARRIVALS_KEY = 'legends.heroStatues';
