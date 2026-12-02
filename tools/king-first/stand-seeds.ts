// KING-FIRST 6 (docs/notes/king-first-6.md): which seeds take `test/stand-retreat.test.ts`'s strong party (eight heroes at level 100, the
// starting three spells cast by the good hand-casting player, 1.5 s and four a wave) through every room to the fourth, as that test plays
// it, so its stage can be redrawn the same way.
//
//   node tools/king-first/stand-seeds.mjs [first 1] [last 14]
import { gradeBoost } from '../../src/sim/run';
import { newCastle } from '../../src/sim/castle';
import { ARMIES } from '../../src/sim/armies';
import { STARTER_SPELLS } from '../../src/sim/spells';
import { fallBack, newStandRun, startFirstWave, startStand, stepStand } from '../../src/sim/stand';
import { GOOD_CASTS, GOOD_REACT } from '../autoplay';

const EIGHT = ['knight', 'paladin', 'samurai', 'kunoichi', 'archer', 'ranger', 'wizard', 'cleric'];
const armies = ARMIES.map((a) => a.id);
const [first, last] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 14)];
for (let seed = first; seed <= last; seed++) {
  const s = startStand(newStandRun(seed, EIGHT, armies), { boost: () => gradeBoost(1, 0, 100), castle: newCastle() });
  startFirstWave(s);
  const rooms: string[] = [];
  for (let i = 0; i < 60000 && s.run.wave <= 16 && s.phase !== 'over'; i++) {
    if (s.phase === 'choice') fallBack(s);
    if (!s.b.autoSpells) {
      s.b.autoSpells = [...STARTER_SPELLS];
      s.b.autoReact = GOOD_REACT;
      s.b.autoCasts = GOOD_CASTS;
    }
    stepStand(s);
    for (const n of s.notes.splice(0)) if (n.kind === 'room') rooms.push(`${n.hall}@${s.run.wave}`);
  }
  console.log(`seed ${seed}: ${rooms.join(', ') || 'none'}${s.phase === 'over' ? ` (fell in wave ${s.run.wave})` : ''}`);
}
