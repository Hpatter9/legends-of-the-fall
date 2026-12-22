// FIX-PAID 2: the hero-balance table (`test/hero-balance-ultimates.test.ts`: level 30, stage 92) with the evening-out switches off and on over
// the same fights. (The sweep's heroes wear no rune and carry no Boon, so `BLOW_EVEN` has nothing to count there: it is `MOVE_EVEN` that moves it.)
//   node tools/fix-paid/heroes-even.mjs [--games 12000] [--offset 0] [--early] [--hp '{"wizard":155}'] [--all]
// (--early: `test/hero-balance.test.ts`'s own table, level 1 at stage 5; --hp, --atk: base health or attack to try; --arms on: the game as it is, alone)
import { BLOW_EVEN, MOVE_EVEN } from '../../src/sim/battle';
import { ULT_LEVEL } from '../../src/sim/abilities';
import { UNITS } from '../../src/sim/units';
import { heroTally } from '../heroSweep';

const arg = (n: string, d: string): string => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const [PART, PARTS] = arg('--part', '0/1').split('/').map(Number);
for (const [k, hp] of Object.entries(JSON.parse(arg('--hp', '{}')) as Record<string, number>)) (UNITS[k] as { hp: number }).hp = hp;
for (const [k, atk] of Object.entries(JSON.parse(arg('--atk', '{}')) as Record<string, number>)) (UNITS[k] as { atk: number }).atk = atk;
const EARLY = process.argv.includes('--early');
const out: Record<string, unknown> = { picks: {} };
for (const [name, move, blow] of [['off', false, false], ['on', true, false], ['blow', false, true]] as const) {
  if (!arg('--arms', 'off,on').split(',').includes(name)) continue;
  MOVE_EVEN.on = move;
  BLOW_EVEN.on = blow;
  const t = heroTally(Number(arg('--games', '12000')), EARLY ? 5 : 92, Number(arg('--offset', '0')), EARLY ? 1 : ULT_LEVEL, PART, PARTS);
  out[name] = { n: Object.fromEntries(t.inN), w: Object.fromEntries(t.inW) };
}
console.log(JSON.stringify(out));
