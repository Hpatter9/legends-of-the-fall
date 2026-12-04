// BATTLE-VISTA: the lands whose painting of the view below the battlefield has landed (`src/art/vista/<land>.webp`), and each one's
// colour along its top and its foot; written by `tools/battle-vista/pack.py`. A land not listed shows the stand-in (`backdrop.ts`).
export const VISTA_PAINTED: readonly string[] = ['highlands', 'forest', 'snow', 'desert', 'volcano', 'dungeon', 'plains', 'autumn', 'swamp', 'graveyard', 'ruins', 'temple', 'crystal', 'forge', 'shrine', 'warcamp', 'oasis'];
export const VISTA_EDGES: Record<string, readonly [string, string]> = {
  highlands: ['#453950', '#181c1f'],
  forest: ['#584959', '#13171a'],
  snow: ['#383e5a', '#151e2a'],
  desert: ['#68374e', '#201b21'],
  volcano: ['#422122', '#191314'],
  dungeon: ['#26241f', '#0c1113'],
  plains: ['#5b485e', '#151920'],
  autumn: ['#925b4f', '#1f1c1d'],
  swamp: ['#523e47', '#161817'],
  graveyard: ['#1d2f33', '#161e22'],
  ruins: ['#794e5a', '#1e1e22'],
  temple: ['#6f4862', '#1a1d25'],
  crystal: ['#2a2330', '#131721'],
  forge: ['#382d2b', '#1f222a'],
  shrine: ['#614d72', '#1c1b2a'],
  warcamp: ['#673940', '#222022'],
  oasis: ['#86a1d6', '#201c20'],
};
