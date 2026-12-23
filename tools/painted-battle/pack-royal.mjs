// KF-SPELLS (docs/notes/kf-spells.md): the owner's paintings of the 45 newer royal spells (`art-source/battle-effects/kf-<king>.png`, four 384 px
// cells to a row, a row a spell) made into one sheet a school, 192 px to a cell, in the order of `ROYAL_ROWS` (`src/render/royalPaintRules.ts`).
//   node tools/painted-battle/pack-royal.mjs
import { mkdirSync, statSync } from 'node:fs';
import sharp from 'sharp';
const CELL = 192;
const KINGS = { steel: 'iron-stag', fire: 'ash-empress', sun: 'sun-viper', ice: 'frost-witch', storm: 'storm-corsair', thorns: 'rose-duchess', stars: 'moon-oracle', death: 'gilded-necromancer' };
mkdirSync('src/art/fx/royal', { recursive: true });
let all = 0;
for (const [school, king] of Object.entries(KINGS)) {
  const src = sharp(`art-source/battle-effects/kf-${king}.png`);
  const { width, height } = await src.metadata();
  if (width !== 4 * 384 || height % 384) throw new Error(`${king}: ${width}x${height} is not four 384 px cells to a row`);
  const file = `src/art/fx/royal/${school}.webp`;
  await src.resize(4 * CELL, (height / 384) * CELL, { kernel: 'lanczos3' }).webp({ quality: 86, alphaQuality: 90, effort: 6 }).toFile(file);
  all += statSync(file).size;
  console.log(school, `${4 * CELL}x${(height / 384) * CELL}`, statSync(file).size);
}
console.log('all', all);
