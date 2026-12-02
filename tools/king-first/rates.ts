// KING-FIRST 6 (docs/notes/king-first-6.md): an army's clear rate at each hero level, as `test/armies.test.ts`'s `clearRate` plays it (the
// recruits' party, a save at that level, fight seeds 900 + i), with the balance tools' default player (the good hand-casting bot; set
// BOT_REACT=0 BOT_CASTS=0 for the instant one). Used to redraw the pinned windows the same way.
//
//   node tools/king-first/rates.mjs <army> <level,level,...> [tries 96]
import { HEROES } from '../../src/sim/units';
import { playArmy, savedAt } from '../autoplay';

const [army, levels, tries] = [process.argv[2], process.argv[3].split(',').map(Number), Number(process.argv[4] ?? 96)];
for (const level of levels) {
  const wins: number[] = [];
  for (let i = 0; i < tries; i++) if (playArmy(savedAt(level, HEROES, i + 1), army, 900 + i, HEROES).cleared) wins.push(i);
  // (each window of 8 and of 16 from the start, as the test draws them)
  const w = (n: number) => Array.from({ length: Math.floor(tries / n) }, (_, k) => wins.filter((x) => x >= k * n && x < (k + 1) * n).length);
  console.log(`${army} L${level}: ${wins.length}/${tries} (${Math.round((100 * wins.length) / tries)}%) · by 16 [${w(16).join(' ')}] · by 8 [${w(8).join(' ')}]`);
}
