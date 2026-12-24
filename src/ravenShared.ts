// RAVENS (docs/design/ravens.md, "Building in parallel"): the names the Rookery (stage 2), the Heroes screen (stage 3) and the art
// (stage 4) share, so the three can be built at once and meet. Where each land's region lies on the war table's map (the ravens fly
// to it), the file each hero's token is painted in, which of a hero's letters are open, and the hand-off from the Rookery's answer to
// the Heroes screen's walk-in. Pure: no Pixi, no DOM, nothing from the sim's fight.

import { type Area, landOf, type Land } from './sim/board';
import { classOf } from './sim/armyWeakness';
import { MAP, KEEP_AT } from './warTableRules';
import { HERO_LETTERS, LETTER_STAGES, letterStage, type LetterStage } from './ravenLetters';

/** Each land's region on the war table's map: where the owner's painting (`src/art/war-table/map.webp`, the map's own px, 1160 x 1960)
 *  shows it (the pines top left, the shrine's gate top right, the war camp's tents above the keep, the volcano and the autumn wood to its
 *  left, the temple and the ruined arches to its right, the caves and the graveyard below them, the snows, the forge and the crystals at
 *  the foot); a land the painting has no place for is laid where its ground is likest (the dunes by the bones, the oasis on the green). */
export const REGION_ON_MAP: Readonly<Record<Land, readonly [x: number, y: number]>> = {
  forest: [261, 261], shrine: [943, 276], highlands: [580, 435], warcamp: [740, 580], volcano: [140, 760], temple: [1020, 740],
  plains: [348, 880], ruins: [960, 905], autumn: [165, 1000], dungeon: [900, 1100], desert: [215, 1185], swamp: [665, 1215],
  graveyard: [905, 1285], oasis: [440, 1310], snow: [345, 1455], crystal: [985, 1610], forge: [700, 1670],
};

/** A land's region on the war table's map (world px, the map `warTableRules.ts` lays), where its heroes' ravens fly. */
export function regionAt(land: Area): [number, number] {
  const [x, y] = REGION_ON_MAP[landOf(land)];
  return [MAP.x + x, MAP.y + y];
}

/** Where a hero's raven flies: its home land's region, or the keep itself for a kind with no letters. */
export const heroRegion = (kind: string): [number, number] => {
  const land = HERO_LETTERS[kind]?.land;
  return land ? regionAt(land) : [KEEP_AT[0], KEEP_AT[1]];
};

/** The classes in the order the painted tokens and silhouettes stand in their strips (`tools/ravens/cut.py`, thirteen a strip). */
export const RAVEN_CLASSES: readonly string[] = ['guardian', 'blade', 'trickster', 'marksman', 'caster', 'beast', 'warden', 'gunner', 'assassin', 'support', 'bulwark', 'vanguard', 'arcanist'];
/** Where a hero stands in them: its class's place. */
export const ravenClassAt = (kind: string): number => Math.max(0, RAVEN_CLASSES.indexOf(classOf(kind) ?? ''));
/** The heroes' tokens, the things their ravens carry home when they answer, one a class (thirteen squares), and the far heroes'
 *  silhouettes on the horizon, one a class (thirteen of 128 x 192, each standing on its own patch of grass). */
export const TOKENS_URL = 'ravens/tokens.webp';
export const SILHOUETTES_URL = 'ravens/silhouettes.webp';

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
