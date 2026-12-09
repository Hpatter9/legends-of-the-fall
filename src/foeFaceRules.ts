// FOE-HIRES (docs/notes/foe-hires.md): which foes have a painted face. The faces are cut from the cine paintings of the foes the films
// show (`src/art/cine/foe-<id>.webp`) by `tools/foe-hires/faces.py` into `src/art/foe-faces/<id>.webp`, served as `foe-faces/<id>.webp`.
// A foe drawn from the same sprite sheet as a painted one (the Calamity's heralds, the plain Ogre, the Imp, the packs' White) is the same
// figure, so it shows the same face. Pure: no DOM.

import { UNITS } from './sim/units';

/** The foes with a painting of their own, by their unit id: the cine painting the films and the boss's intro card show
 *  (`src/art/cine/foe-<id>.webp`, `paintedArt.ts`), its face cut from it. */
export const PAINTED_FOES = [
  'alphaWolf', 'boarKing', 'boneCaptain', 'clanOgre', 'demonLord', 'devilLeader', 'eliteGorrak', 'forestBoss1', 'forestBoss3', 'forgeTitan',
  'gorgonQueen', 'groveSatyr1', 'hellImp', 'hornedOgre', 'lichKing', 'mazeMino1', 'minotaurChampion', 'nineTails', 'oniKing', 'orcChieftain',
  'orcGrunt', 'orcWarlord', 'sapphireColossus', 'shamanKing', 'skeleton', 'stoneGolem', 'wolfWhite', 'yokaiFox',
] as const;

/** The foes with a painted face but no cine painting (the art consistency pass, `docs/notes/art-consistency-pass-1.md`): the face
 *  only (`src/art/foe-faces/<id>.webp`), never asked of the films or the intro card's figure. */
export const FACE_ONLY_FOES = [
  'boneVolley', 'crystalGolem', 'demon', 'forestBoss2', 'gorgon1', 'gorgon2', 'gorgon3', 'ironGolem', 'magmaGolem', 'minotaur2', 'minotaur3',
  'orcArcher', 'orcBrute', 'satyr2', 'satyr3', 'wolfBlack', 'wolfRed', 'yokaiCrow', 'yokaiMonk', 'yokaiSeer', 'yokaiWitch',
] as const;

/** Each painted sheet's face, and each sheet with a cine painting, by sheet (a painted foe's own wins over a face-only one's). */
const BY_SHEET: ReadonlyMap<string, string> = new Map([...FACE_ONLY_FOES, ...PAINTED_FOES].map((id) => [UNITS[id].sheet, id]));
const PAINTED_BY_SHEET: ReadonlyMap<string, string> = new Map(PAINTED_FOES.map((id) => [UNITS[id].sheet, id]));

/** The face a foe `def` shows (its own, or the painted foe drawn from its sheet), or null: none painted, or not a foe. */
export function foeFaceOf(def: string): string | null {
  const u = UNITS[def];
  if (!u || u.side !== 'foe') return null;
  return BY_SHEET.get(u.sheet) ?? null;
}

/** The painted foe whose cine painting a foe `def` shows as its whole figure (its own, or the one drawn from its sheet), or null: a
 *  face-only foe, an unpainted one, or not a foe. */
export function foePaintingOf(def: string): string | null {
  const u = UNITS[def];
  if (!u || u.side !== 'foe') return null;
  return PAINTED_BY_SHEET.get(u.sheet) ?? null;
}

/** The face's file, as the page loads it. */
export const foeFaceUrl = (id: string): string => `foe-faces/${id}.webp`;
