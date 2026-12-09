// FOE-HIRES (docs/notes/foe-hires.md): which foes have a painted face. The faces are cut from the cine paintings of the foes the films
// show (`src/art/cine/foe-<id>.webp`) by `tools/foe-hires/faces.py` into `src/art/foe-faces/<id>.webp`, served as `foe-faces/<id>.webp`.
// A foe drawn from the same sprite sheet as a painted one (the Calamity's heralds, the plain Ogre, the Imp, the packs' White) is the same
// figure, so it shows the same face. Pure: no DOM.

import { UNITS } from './sim/units';

/** The foes with a painting of their own, by their unit id. */
export const PAINTED_FOES = [
  'alphaWolf', 'boarKing', 'boneCaptain', 'boneVolley', 'clanOgre', 'crystalGolem', 'demon', 'demonLord', 'devilLeader', 'eliteGorrak',
  'forestBoss1', 'forestBoss2', 'forestBoss3', 'forgeTitan', 'gorgon1', 'gorgon2', 'gorgon3', 'gorgonQueen', 'groveSatyr1', 'hellImp',
  'hornedOgre', 'ironGolem', 'lichKing', 'magmaGolem', 'mazeMino1', 'minotaur2', 'minotaur3', 'minotaurChampion', 'nineTails', 'oniKing',
  'orcArcher', 'orcBrute', 'orcChieftain', 'orcGrunt', 'orcWarlord', 'sapphireColossus', 'satyr2', 'satyr3', 'shamanKing', 'skeleton',
  'stoneGolem', 'wolfBlack', 'wolfRed', 'wolfWhite', 'yokaiCrow', 'yokaiFox', 'yokaiMonk', 'yokaiSeer', 'yokaiWitch',
] as const;

/** Each painted sheet's face, by sheet. */
const BY_SHEET: ReadonlyMap<string, string> = new Map(PAINTED_FOES.map((id) => [UNITS[id].sheet, id]));

/** The face a foe `def` shows (its own, or the painted foe drawn from its sheet), or null: none painted, or not a foe. */
export function foeFaceOf(def: string): string | null {
  const u = UNITS[def];
  if (!u || u.side !== 'foe') return null;
  return BY_SHEET.get(u.sheet) ?? null;
}

/** The face's file, as the page loads it. */
export const foeFaceUrl = (id: string): string => `foe-faces/${id}.webp`;
