// MAP-SENSE: what the ground put in order does to each hero's worth (the hero balance test's own table, `test/hero-balance.test.ts`):
//   node tools/map-sense/heroes.mjs [level] [stage] [ways] [games] [seed offset] [lands]      every hero's lift, in a column with the rule off, one with it on, and one for each of its parts alone
// The balance test's fights are all on the highlands; with lands named (`all`, or `snow,plains`) each band is fought on each of them in turn.
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { LAND_SENSE } from '../../src/sim/landSense';
import { UNITS } from '../../src/sim/units';
import { AREAS, type Area } from '../../src/sim/board';
import { addTallies, heroTally, liftsOf, SWEEP, type Tally } from '../heroSweep';

const PARTS = 4;
const WAYS = ['off', 'on', 'levels', 'water', 'lava', 'tall', 'rocks'];
/** A way is `off`, `on` (every part), or parts joined with a plus: `water+tall`; a hero's number tried with it goes after an @: `water+tall@knight.hp=291`. */
const set = (whole: string) => {
  const [way, ...tries] = whole.split('@');
  for (const t of tries) {
    const [, kind, stat, n] = /^(\w+)\.(\w+)=([\d.]+)$/.exec(t) ?? [];
    if (!kind || !(stat in UNITS[kind as keyof typeof UNITS])) throw new Error(`no such number: ${t}`);
    Object.assign(UNITS[kind as keyof typeof UNITS], { [stat]: Number(n) });
  }
  const has = (part: string) => way === 'on' || way.split('+').includes(part);
  Object.assign(LAND_SENSE, { on: way !== 'off', levels: has('levels'), water: has('water'), lava: has('lava'), tall: has('tall'), rocks: has('rocks') });
};
if (!isMainThread) {
  set(workerData.way);
  if (workerData.lands) SWEEP.lands = workerData.lands === 'all' ? AREAS : (workerData.lands.split(',') as Area[]);
  parentPort!.postMessage(heroTally(workerData.games, workerData.stage, workerData.offset, workerData.level, workerData.part, PARTS));
} else {
  void (async () => {
    const [level, stage] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 5)];
    const ways = process.argv[4]?.split(',') ?? WAYS;
    const rows = new Map<string, number[]>();
    const means: number[] = [];
    for (const way of ways) {
      const tallies = await Promise.all(Array.from({ length: PARTS }, (_, part) => new Promise<Tally>((ok, no) => { const w = new Worker(__filename, { workerData: { lands: process.argv[7], way, part, level, stage, games: Number(process.argv[5] ?? 12000), offset: Number(process.argv[6] ?? 0) } }); w.once('message', ok); w.once('error', no); })));
      const lifts = liftsOf(addTallies(tallies));
      means.push(lifts.reduce((n, h) => n + h.win, 0) / lifts.length);
      for (const h of lifts) rows.set(h.kind, [...(rows.get(h.kind) ?? []), h.lift]);
    }
    console.log(`level ${level}, stage ${stage}`.padEnd(18) + ways.map((w) => w.slice(-11).padStart(12)).join(''));
    console.log('average win'.padEnd(18) + means.map((x) => x.toFixed(1).padStart(12)).join(''));
    for (const [kind, xs] of [...rows].sort((a, b) => b[1][0] - a[1][0])) console.log(kind.padEnd(18) + xs.map((x) => x.toFixed(1).padStart(12)).join(''));
  })();
}
