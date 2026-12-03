// EIDOLON-EPIC: how strong each Eidolon's strike is with its new shape, against the old strike (every foe, one share, one hit), over
// many fights. Each fight is set up twice from the same seed (the same board, the same foes where they stand) and the Eidolon called
// in each: once with the old strike (`EIDOLON_SHAPES` off), once with the new. For each it counts the health the strike took (as a
// share of the foes' health on the board), the foes it felled, then plays the fight out: won or lost, how long, the heroes' health
// left. Called as the fight begins and again four seconds in (the foes moved up and spread).
//
// Run: node tools/eidolon-epic/power.mjs [--seeds 6] [--only askel,nivra] [--level 30]

import { ARMIES } from '../../src/sim/armies';
import { fight, playOut, stepBattle, type Battle, type BattleEvent } from '../../src/sim/battle';
import { armEidolon, EIDOLON_IDS } from '../../src/sim/eidolons';
import { EIDOLON_SHAPES, SHAPE } from '../../src/sim/eidolonShapes';
import { orderEidolon } from '../../src/sim/orders';
import { armyRun, startStage } from '../../src/sim/run';
import { autoDeploy, autoRound } from '../../src/sim/autoplay';
import { mixSeed } from '../../src/sim/rng';
import { savedAt } from '../autoplay';

const flag = (name: string, def: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : def);
const SEEDS = Number(flag('--seeds', '6'));
const LEVEL = Number(flag('--level', '30'));
const ONLY = flag('--only', '').split(',').filter(Boolean);
const PARTY = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];
const IDS = ONLY.length ? ONLY : [...EIDOLON_IDS];
// (`--set CONE_HALF=25,CONE_OUT=0.6`: try other numbers for the shapes)
for (const kv of flag('--set', '').split(',').filter(Boolean)) {
  const [k, v] = kv.split('=');
  if (!(k in SHAPE)) throw new Error(`no shape number ${k}`);
  (SHAPE as Record<string, number>)[k] = Number(v);
}

interface Tally {
  fights: number;
  took: number; // health taken by the strike, as a share of the foes' health on the board
  felled: number; // share of the foes on the board felled by the strike
  won: number;
  ms: number;
  heroHp: number;
  bossTook: number;
  bosses: number;
}
const zero = (): Tally => ({ fights: 0, took: 0, felled: 0, won: 0, ms: 0, heroHp: 0, bossTook: 0, bosses: 0 });

/** The fight at a wave of an army, deployed and begun (the same every time for one seed). */
function setUp(armyIdx: number, wave: number, seed: number): { b: Battle; mid: boolean } {
  const army = ARMIES[armyIdx];
  const meta = savedAt(LEVEL, PARTY, seed);
  const run = armyRun(mixSeed(seed, 0xe1d0, armyIdx), army.id, PARTY);
  run.stage = wave;
  autoRound(run, meta, false);
  const b = startStage(run);
  autoDeploy(b, run, meta);
  fight(b);
  return { b, mid: army.waves[wave - 1]?.boss === 'mid' };
}

function measure(id: string, armyIdx: number, wave: number, seed: number, lead: number, shapes: boolean, t: Tally): void {
  EIDOLON_SHAPES.on = shapes;
  const { b, mid } = setUp(armyIdx, wave, seed);
  for (let i = 0; i < lead && b.phase === 'fight'; i++) stepBattle(b);
  if (b.phase !== 'fight') return;
  armEidolon(b, id, { mid });
  const foes = b.units.filter((u) => u.side === 'foe' && u.alive);
  const hpBefore = new Map(foes.map((f) => [f.id, f.hp]));
  const pool = foes.reduce((a, f) => a + f.hp, 0);
  if (!orderEidolon(b, id)) return;
  // (the strike and any later hit: a few ticks)
  const evs: BattleEvent[] = [];
  for (let i = 0; i < 3 && b.phase === 'fight'; i++) evs.push(...stepBattle(b));
  let took = 0;
  let felled = 0;
  for (const f of foes) {
    took += (hpBefore.get(f.id) ?? 0) - Math.max(0, f.hp);
    if (!f.alive && evs.some((e) => e.kind === 'hit' && e.eidolon && e.to === f.id && e.killed)) felled++;
    if (/boss|Chieftain|Warlord|Lich|King|Queen/i.test(f.def) || f.maxHp > 3 * (pool / foes.length)) {
      t.bosses++;
      t.bossTook += ((hpBefore.get(f.id) ?? 0) - Math.max(0, f.hp)) / f.maxHp;
    }
  }
  playOut(b);
  t.fights++;
  t.took += took / Math.max(1, pool);
  t.felled += felled / Math.max(1, foes.length);
  t.won += (b.phase as string) === 'won' ? 1 : 0;
  t.ms += b.t;
  const heroes = b.units.filter((u) => u.side === 'hero' && u.owner === undefined);
  t.heroHp += heroes.reduce((a, h) => a + Math.max(0, h.alive ? h.hp / h.maxHp : 0), 0) / Math.max(1, heroes.length);
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`.padStart(7);
const ratio = (a: number, b: number) => (b > 0 ? (a / b).toFixed(2) : '  - ').padStart(6);

console.log(`EIDOLON-EPIC strike power: old (every foe, one share) against the new shapes; ${ARMIES.length} armies x 4 waves x ${SEEDS} seeds x 2 call times, party ${PARTY.join(', ')} at level ${LEVEL}\n`);
console.log(['Eidolon'.padEnd(10), 'took old', '    new', ' ratio', 'felled old', '   new', 'boss old', '    new', ' won old', '    new', 'hero hp old', '    new', 'fight s old', '  new'].join(' '));
for (const id of IDS) {
  const old = zero();
  const now = zero();
  ARMIES.forEach((army, ai) => {
    const n = army.waves.length;
    const waves = [3, Math.ceil(n / 2), army.waves.findIndex((w) => w.boss === 'mid') + 1 || n - 1, n].filter((w, i, a) => w >= 1 && a.indexOf(w) === i);
    for (const w of waves)
      for (let s = 1; s <= SEEDS; s++)
        for (const lead of [0, 40]) {
          measure(id, ai, w, s, lead, false, old);
          measure(id, ai, w, s, lead, true, now);
        }
  });
  const m = (t: Tally, k: keyof Tally) => (t[k] as number) / Math.max(1, t.fights);
  console.log([
    id.padEnd(10), pct(m(old, 'took')), pct(m(now, 'took')), ratio(m(now, 'took'), m(old, 'took')),
    pct(m(old, 'felled')).padStart(10), pct(m(now, 'felled')).padStart(6),
    pct(old.bossTook / Math.max(1, old.bosses)), pct(now.bossTook / Math.max(1, now.bosses)),
    pct(m(old, 'won')), pct(m(now, 'won')), pct(m(old, 'heroHp')).padStart(11), pct(m(now, 'heroHp')),
    (m(old, 'ms') / 1000).toFixed(1).padStart(11), (m(now, 'ms') / 1000).toFixed(1).padStart(5),
  ].join(' '));
}
EIDOLON_SHAPES.on = true;
