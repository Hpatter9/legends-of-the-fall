// MAP-SENSE: what an army's road put in order (`ROAD_SENSE`, `landSense.ts`) does to its fights and to each hero, on the road's own sections:
//   node tools/map-sense/roads.mjs [--games 4800] [--armies ogres,golems] [--ways 0,1,2] [--offset 0] [--heroes]
// Ways: 0 as planned, 1 ice and growth gathered, 2 the lava too. Every wave without a boss, its own band on its own section, random teams of
// five level-1 heroes, the foes' strength found for each wave so that about half the fights are won as planned (so the table can tell).
// `--heroes` adds every hero's points from the roster's average over all the roads named. First it counts the tiles that lie alone.
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import '../joint/off';
import '../tactics/off';
import { ARMIES, landOf, waveFoes, type Army } from '../../src/sim/armies';
import type { Section } from '../../src/sim/chain';
import { DIRS, type Board } from '../../src/sim/board';
import { hazardLevel } from '../../src/sim/fieldTraps';
import type { RoadSense } from '../../src/sim/landSense';
import { mixSeed, Rng } from '../../src/sim/rng';
import { ARMY_SCENARIOS, planScenario, type ScenarioId } from '../../src/sim/scenario';
import { liftsOf, pickTeam, play, SWEEP, SWEEP_POOL } from '../heroSweep';

const val = (name: string): string | undefined => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const ROADS = 40; // (how many seeds' roads are fought on)
const armyOf = (id: string): Army => ARMIES.find((a) => a.id === id)!;
const roadOf = (id: string, seed: number, how: RoadSense): Section[] => {
  const a = armyOf(id);
  return planScenario(seed, id as ScenarioId, a.waves.length, (n) => !!a.waves[n - 1].boss, landOf(a, seed), how).sections;
};
/** Tiles of a kind with none of their kind beside them, on the road and off its rivers. */
const alone = (b: Board, kind: string): number =>
  b.tiles.filter((t, i) => t.ground === kind && !t.scene && !t.stream && !DIRS.some(([du, dv]) => {
    const [u, v] = [(i % b.w) + du, Math.floor(i / b.w) + dv];
    const n = u >= 0 && v >= 0 && u < b.w && v < b.d ? b.tiles[v * b.w + u] : undefined;
    return n?.ground === kind || n?.scene === kind;
  })).length;

interface Part { won: Record<string, number>; n: number; inN: [string, number][]; inW: [string, number][] }
if (!isMainThread) {
  const { id, ways, games, offset, part, parts } = workerData as { id: string; ways: RoadSense[]; games: number; offset: number; part: number; parts: number };
  const army = armyOf(id);
  const roads = new Map<string, Section[]>();
  const road = (seed: number, how: RoadSense) => {
    const key = `${seed}:${how}`;
    if (!roads.has(key)) roads.set(key, roadOf(id, seed, how));
    return roads.get(key)!;
  };
  const waves = army.waves.flatMap((w, i) => (w.boss ? [] : [i + 1]));
  const fought = (g: number, wave: number, k: number, how: RoadSense, salt: number) => {
    const seed = mixSeed(g + offset, salt, wave) >>> 1;
    const s = road(1 + (g % ROADS), how)[wave - 1];
    SWEEP.hazards = hazardLevel(wave, 0);
    const team = pickTeam(new Rng(mixSeed(seed, 0x7ea4)));
    return { team, won: play(seed, waveFoes(army, wave) as never, { foes: { hp: k, atk: k }, area: s.board.area, board: s.board, foeArmy: id } as never, team).won };
  };
  // (each wave's strength, by halving, on the road as planned and on fights of its own)
  const strength = new Map<number, number>(workerData.strength ?? waves.filter((_, i) => i % parts === part).map((wave) => {
    let [lo, hi] = [0.1, 6];
    for (let i = 0; i < 8; i++) {
      const k = Math.sqrt(lo * hi);
      let won = 0;
      for (let g = 0; g < 60; g++) if (fought(g, wave, k, 0, 0xca1).won) won++;
      if (won > 33) lo = k;
      else hi = k;
    }
    return [wave, Math.sqrt(lo * hi)];
  }));
  const out: Record<number, Part> = {};
  if (!workerData.strength) parentPort!.postMessage([...strength]);
  else {
  for (const how of ways) {
    const p = { won: { all: 0 } as Record<string, number>, n: 0, inN: new Map<string, number>(), inW: new Map<string, number>() };
    for (let g = part; g < games; g += parts) {
      const wave = waves[Math.floor(g / ROADS) % waves.length];
      const { team, won } = fought(g, wave, strength.get(wave)!, how, 0xf19);
      p.n++;
      if (won) p.won.all++;
      for (const h of team) {
        p.inN.set(h, (p.inN.get(h) ?? 0) + 1);
        if (won) p.inW.set(h, (p.inW.get(h) ?? 0) + 1);
      }
    }
    out[how] = { ...p, inN: [...p.inN], inW: [...p.inW] };
  }
  parentPort!.postMessage(out);
  }
} else void (async () => {
  const games = Number(val('--games') ?? 4800);
  const ways = (val('--ways') ?? '0,1,2').split(',').map(Number) as RoadSense[];
  const ids = (val('--armies')?.split(',') ?? [...ARMY_SCENARIOS]) as string[];
  console.log(`tiles that lie alone on a road of fifteen waves (mean of ${ROADS} roads), by way ${ways.join(', ')}`);
  for (const id of ids) {
    const laid = ways.map((how) => Array.from({ length: ROADS }, (_, s) => roadOf(id, s + 1, how)));
    const count = (kind: string) => laid.map((roads) => roads.map((r) => r.reduce((n, x) => n + alone(x.board, kind), 0)).reduce((a, b) => a + b, 0) / ROADS);
    console.log(id.padEnd(11) + (['ice', 'tall', 'lava', 'water'] as const).map((k) => `${k} ${count(k).map((x) => x.toFixed(1)).join(' > ')}`).join('   '));
  }
  if (!games) return;
  console.log(`\n${games} fights an army and way; one standard error of a rate: ${(50 / Math.sqrt(games)).toFixed(1)}`);
  console.log('army'.padEnd(11) + ways.map((w) => `way ${w} %`.padStart(9)).join('') + '   change');
  const tally = ways.map(() => ({ inN: new Map(SWEEP_POOL.map((h) => [h, 0])), inW: new Map(SWEEP_POOL.map((h) => [h, 0])) }));
  const PARTS = 4;
  for (const id of ids) {
    // (a road with no lava of its own is the same road with the lava's part on: not fought twice)
    const has = roadOf(id, 1, 0).some((x) => x.board.tiles.some((t) => t.ground === 'lava' && !t.stream));
    const run = <T>(strength?: [number, number][]) => Promise.all(Array.from({ length: PARTS }, (_, part) => new Promise<T>((ok, no) => { const w = new Worker(__filename, { workerData: { strength, id, ways: ways.filter((w) => w < 2 || has || !ways.includes(1)), games, offset: Number(val('--offset') ?? 0), part, parts: PARTS } }); w.once('message', ok); w.once('error', no); })));
    const parts = await run<Record<number, Part>>((await run<[number, number][]>()).flat());
    for (const p of parts) p[2] ??= p[1];
    const rate = ways.map((how, k) => {
      for (const p of parts) for (const m of ['inN', 'inW'] as const) for (const [h, n] of p[how][m]) tally[k][m].set(h, tally[k][m].get(h)! + n);
      return (100 * parts.reduce((n, p) => n + p[how].won.all, 0)) / parts.reduce((n, p) => n + p[how].n, 0);
    });
    console.log(id.padEnd(11) + rate.map((r) => r.toFixed(1).padStart(9)).join('') + '   ' + rate.slice(1).map((r) => (r - rate[0]).toFixed(1).padStart(5)).join(''));
  }
  if (!process.argv.includes('--heroes')) return;
  const lifts = tally.map((t) => new Map(liftsOf(t).map((x) => [x.kind, x.lift])));
  console.log('\nhero, points from the roster');
  for (const h of [...SWEEP_POOL].sort((a, b) => lifts[0].get(b)! - lifts[0].get(a)!)) console.log(h.padEnd(18) + lifts.map((l) => l.get(h)!.toFixed(1).padStart(8)).join(''));
})();
