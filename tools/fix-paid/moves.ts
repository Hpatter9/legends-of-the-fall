// FIX-PAID 2, the count (docs/notes/fix-paid-moves.md): a fighter acts on the 100 ms tick, so a step made a few ms shorter can end on the
// same tick and the quickening is lost. For every hero, on flat ground of an army run's own first fight, over a long walk: what each thing
// that quickens a step promises against the steps really gained. Each source is set on the fight the way the fight itself holds it (a
// stat on the hero's kit, a haste, a trait's speed, a twist's pace...), and the hero walks by `stepTo`, acting on the tick.
//
//   node tools/fix-paid/moves.mjs [--steps 300] [--even]     (--even: with MOVE_EVEN on, the evening-out; default: the game as it ships)
import { MOVE_EVEN, TICK_MS } from '../../src/sim/battle';
import { ALL_HEROES } from '../../src/sim/units';
import { SOURCES, walkMs } from './walk';

const flag = (k: string): string | undefined => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : undefined);
const STEPS = Number(flag('--steps') ?? 300);
MOVE_EVEN.on = process.argv.includes('--even');

const pad = (s: string | number, n: number): string => String(s).padStart(n);
console.log(`Steps gained from each thing that quickens a hero's walk (${ALL_HEROES.length} heroes, ${STEPS} steps each on flat ground, the tick ${TICK_MS} ms; MOVE_EVEN ${MOVE_EVEN.on ? 'on' : 'off'})`);
console.log(`${'source'.padEnd(46)}${pad('promised', 10)}${pad('nothing', 9)}${pad('under half', 12)}${pad('mean real', 11)}${pad('least', 8)}${pad('most', 8)}`);
const base = new Map(ALL_HEROES.map((k) => [k, walkMs(k, null, undefined, STEPS)]));
for (const s of SOURCES) {
  const gains = ALL_HEROES.map((k) => base.get(k)! / walkMs(k, s.lay, undefined, STEPS) - 1);
  const none = gains.filter((g) => g <= 1e-9).length;
  const half = gains.filter((g) => g < (s.k - 1) / 2).length;
  const mean = gains.reduce((n, g) => n + g, 0) / gains.length;
  const pc = (x: number): string => `${(x * 100).toFixed(1)}%`;
  console.log(`${s.name.padEnd(46)}${pad(pc(s.k - 1), 10)}${pad(none, 9)}${pad(half, 12)}${pad(pc(mean), 11)}${pad(pc(Math.min(...gains)), 8)}${pad(pc(Math.max(...gains)), 8)}`);
}
