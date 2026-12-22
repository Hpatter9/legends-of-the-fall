// FIX-PAID 2: the hero-balance table (`test/hero-balance-ultimates.test.ts`: level 30, stage 92) with the evening-out switches off and on over
// the same fights. (The sweep's heroes wear no rune and carry no Boon, so `BLOW_EVEN` has nothing to count there: it is `MOVE_EVEN` that moves it.)
//   node tools/fix-paid/heroes-even.mjs [--games 12000] [--offset 0]
import { BLOW_EVEN, MOVE_EVEN } from '../../src/sim/battle';
import { ULT_LEVEL } from '../../src/sim/abilities';
import { heroTally } from '../heroSweep';

const arg = (n: string, d: string): string => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const [PART, PARTS] = arg('--part', '0/1').split('/').map(Number);
const out: Record<string, unknown> = { picks: {} };
for (const [name, move, blow] of [['off', false, false], ['on', true, false], ['blow', false, true]] as const) {
  if (!arg('--arms', 'off,on').split(',').includes(name)) continue;
  MOVE_EVEN.on = move;
  BLOW_EVEN.on = blow;
  const t = heroTally(Number(arg('--games', '12000')), 92, Number(arg('--offset', '0')), ULT_LEVEL, PART, PARTS);
  out[name] = { n: Object.fromEntries(t.inN), w: Object.fromEntries(t.inW) };
}
console.log(JSON.stringify(out));
