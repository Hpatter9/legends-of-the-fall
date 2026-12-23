// EIDOLON-EPIC: how strong each Eidolon's strike is with its new shape, against the old strike (every foe, one share, one hit), over
// many fights. Each fight is set up twice from the same seed (the same board, the same foes where they stand) and the Eidolon called
// in each: once with the old strike (`EIDOLON_SHAPES` off), once with the new. For each it counts the health the strike took (as a
// share of the foes' health on the board), the foes it felled, then plays the fight out: won or lost, how long, the heroes' health
// left. Called as the fight begins and again four seconds in (the foes moved up and spread).
//
// Run: node tools/eidolon-epic/power.mjs [--seeds 6] [--only askel,nivra] [--level 30]
//
// EIDOLON-RIDERS (`--riders`): each call's whole worth, the strike and what it leaves, against the same fight with no call at all, for the
// new effects and the old riders in turn: the foes' health taken and the foes felled in the ten seconds from the call, the heroes' health
// lost in them, then the fight played out (won, the heroes' health left, the lives it spent, how long).
// DUCHESS-EIDOLON: `--when 0.35,0.6` calls it instead at the moment the heroes have lost that share of their health (each a table of its own; 0 is
// the fight's start), and `--waves last` keeps to the armies' last waves. `--set-effect MIGHT=1.4,HEAL=0.4` tries other numbers.

import { ARMIES } from '../../src/sim/armies';
import { fight, playOut, stepBattle, type Battle, type BattleEvent } from '../../src/sim/battle';
import { armEidolon, EFFECT, eidolonIds, lostShare, SEVENTH } from '../../src/sim/eidolons';
import { EIDOLON_SHAPES, foeMiddle, keptAim, SHAPE, type EidolonAim } from '../../src/sim/eidolonShapes';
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
// (DUCHESS-EIDOLON: the seventh is measured with the six, her switch on)
SEVENTH.on = true;
const IDS = ONLY.length ? ONLY : [...eidolonIds()];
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

/** Askel's aim as the page makes it (`EidolonCall.aimFor`): he stands on the screen's side with more room beside the foes' middle, on
 *  their row. On a board seen from its corner (not turned) a step across the screen is a step along u and back along v; three such
 *  steps put him about a third of a phone's width from their middle. */
function pageAim(b: Battle): EidolonAim | undefined {
  const foes = b.units.filter((u) => u.side === 'foe' && u.alive);
  if (!foes.length) return undefined;
  const mid = foeMiddle(foes, b);
  const right = mid.u - mid.v > (b.board.w - 1) / 2 - (b.board.d - 1) / 2;
  const s = right ? -1 : 1;
  const apex = { u: mid.u + 3 * s, v: mid.v - 3 * s };
  return keptAim({ ...apex, dir: Math.atan2(mid.v - apex.v, mid.u - apex.u) });
}
const AIMED = process.argv.includes('--aimed') || process.argv.includes('--riders');

/** Aurelan's column and Nivra's slap as the page aims them: on the foe nearest the middle of the screen. A board seen from its corner
 *  (not turned) puts a tile at the screen's middle where u - v is the board's own middle, and up the screen as u + v falls. */
function centreAim(b: Battle): EidolonAim | undefined {
  const foes = b.units.filter((u) => u.side === 'foe' && u.alive).sort((x, y) => x.id - y.id);
  if (!foes.length) return undefined;
  const cx = (b.board.w - 1) / 2 - (b.board.d - 1) / 2;
  const cy = (b.board.w + b.board.d) * 0.35;
  let best = foes[0];
  let bd = Infinity;
  for (const f of foes) {
    const d = Math.hypot(f.u - f.v - cx, (f.u + f.v - cy) * 0.6);
    if (d < bd - 1e-9) {
      bd = d;
      best = f;
    }
  }
  return keptAim({ u: best.u, v: best.v, dir: 0 });
}

/** Askel's burn: what the rider's burning ground deals in the fight after the call (each burn's tick, on each foe standing in it). */
function burn(armyIdx: number, wave: number, seed: number, lead: number, shapes: boolean): number | null {
  EIDOLON_SHAPES.on = shapes;
  const { b, mid } = setUp(armyIdx, wave, seed);
  for (let i = 0; i < lead && b.phase === 'fight'; i++) stepBattle(b);
  if (b.phase !== 'fight') return null;
  armEidolon(b, 'askel', { mid });
  if (!orderEidolon(b, 'askel', shapes && AIMED ? pageAim(b) : undefined)) return null;
  stepBattle(b);
  let dealt = 0;
  for (let i = 0; i < 80 && b.phase === 'fight'; i++) {
    // (a burn's tick due in this step strikes every foe on its 3x3)
    for (const z of b.zones) {
      if (!z.eid || z.next > b.t + 100 || z.next > z.until) continue;
      dealt += z.dmg * b.units.filter((f) => f.alive && f.side === 'foe' && Math.abs(f.u - z.u) <= 1 && Math.abs(f.v - z.v) <= 1).length;
    }
    stepBattle(b);
  }
  return dealt;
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
  if (!orderEidolon(b, id, shapes && AIMED ? (id === 'askel' ? pageAim(b) : id === 'aurelan' || id === 'nivra' ? centreAim(b) : undefined) : undefined)) return;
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

if (!process.argv.includes('--riders')) console.log(`EIDOLON-EPIC strike power: old (every foe, one share) against the new shapes; ${ARMIES.length} armies x 4 waves x ${SEEDS} seeds x 2 call times, party ${PARTY.join(', ')} at level ${LEVEL}\n`);
if (!process.argv.includes('--riders')) console.log(['Eidolon'.padEnd(10), 'took old', '    new', ' ratio', 'felled old', '   new', 'boss old', '    new', ' won old', '    new', 'hero hp old', '    new', 'fight s old', '  new'].join(' '));
for (const id of process.argv.includes('--riders') ? [] : IDS) {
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
// (`--burn`: Askel's rider, the old foes' half against the new scorched cone)
if (process.argv.includes('--burn')) {
  let old = 0, now = 0, n = 0;
  ARMIES.forEach((army, ai) => {
    const waves = [3, Math.ceil(army.waves.length / 2), army.waves.length];
    for (const w of waves)
      for (let s = 1; s <= SEEDS; s++)
        for (const lead of [0, 40]) {
          const a = burn(ai, w, s, lead, false);
          const c = burn(ai, w, s, lead, true);
          if (a === null || c === null) continue;
          old += a;
          now += c;
          n++;
        }
  });
  console.log(`\nAskel's burn (the rider's 6 s of burning ground), foes' health it took a fight, mean of ${n}: old ${(old / n).toFixed(0)} -> new ${(now / n).toFixed(0)} (ratio ${(now / Math.max(1, old)).toFixed(2)})${AIMED ? ', page-like aims' : ''}`);
}

// (`--riders`: each call's worth, the new effects and the old riders, against no call)
if (process.argv.includes('--riders')) {
  for (const kv of flag('--set-effect', '').split(',').filter(Boolean)) {
    const [k, v] = kv.split('=');
    if (!(k in EFFECT)) throw new Error(`no effect number ${k}`);
    (EFFECT as Record<string, number>)[k] = Number(v);
  }
  EIDOLON_SHAPES.on = true;
  const WINDOW = 100;
  interface Worth { lives: number; n: number; took: number; felled: number; lost: number; won: number; hp: number; ms: number }
  const none = (): Worth => ({ lives: 0, n: 0, took: 0, felled: 0, lost: 0, won: 0, hp: 0, ms: 0 });
  const heroesOf = (b: Battle) => b.units.filter((u) => u.side === 'hero' && u.owner === undefined && u.def !== 'decoy');
  const life = (b: Battle) => heroesOf(b).reduce((a, h) => a + (h.alive ? h.hp : 0), 0);
  /** One fight from the moment of the call: `id` called then (or none), the window, then played out. */
  const play = (armyIdx: number, wave: number, seed: number, lead: number, id: string | null, w: Worth, when?: number): boolean => {
    const { b, mid } = setUp(armyIdx, wave, seed);
    if (when !== undefined) while (b.phase === 'fight' && lostShare(b) < when) stepBattle(b);
    else for (let i = 0; i < lead && b.phase === 'fight'; i++) stepBattle(b);
    if (b.phase !== 'fight') return false;
    const foes = b.units.filter((u) => u.side === 'foe' && u.alive);
    const pool = foes.reduce((a, f) => a + f.hp, 0);
    const heroMax = heroesOf(b).reduce((a, h) => a + h.maxHp, 0);
    const before = life(b);
    const startHp = new Map(foes.map((f) => [f.id, f.hp]));
    if (id) {
      armEidolon(b, id, { mid });
      if (!orderEidolon(b, id, id === 'askel' ? pageAim(b) : id === 'aurelan' || id === 'nivra' ? centreAim(b) : undefined)) return false;
    }
    for (let i = 0; i < WINDOW && b.phase === 'fight'; i++) stepBattle(b);
    // (foes the window's end finds gone or hurt; one that came on in the window is not counted)
    let hurt = 0;
    let fell = 0;
    for (const f of foes) {
      const left = f.alive ? f.hp : 0;
      hurt += Math.max(0, (startHp.get(f.id) ?? 0) - left);
      if (!f.alive) fell++;
    }
    w.took += hurt / Math.max(1, pool);
    w.felled += fell / Math.max(1, foes.length);
    w.lost += (before - life(b)) / Math.max(1, heroMax);
    playOut(b);
    w.n++;
    w.won += (b.phase as string) === 'won' ? 1 : 0;
    w.hp += life(b) / Math.max(1, heroMax);
    w.ms += b.t;
    w.lives += b.lives?.spent ?? 0;
    return true;
  };
  console.log(`\nEIDOLON-RIDERS: each call's worth against no call; the ten seconds from the call, then the fight played out (party at level ${LEVEL})\n`);
  const WHEN = flag('--when', '').split(',').filter(Boolean).map(Number);
  const LAST = flag('--waves', '') === 'last';
  const rows: [string, string | null][] = [['no call', null], ...IDS.map((id): [string, string] => [id, id])];
  for (const when of WHEN.length ? WHEN : [undefined]) {
  if (when !== undefined) console.log(`\ncalled once the heroes have lost ${Math.round(when * 100)}% of their health`);
  console.log(['call'.padEnd(13), ' foes hp taken', ' felled', ' heroes hp lost', '   won', ' heroes hp at end', ' fight s', ' lives', ' fights'].join(' '));
  for (const [name, id] of rows) {
    const w = none();
    ARMIES.forEach((army, ai) => {
      const n = army.waves.length;
      const waves = [3, Math.ceil(n / 2), army.waves.findIndex((x) => x.boss === 'mid') + 1 || n - 1, n].filter((x, i, a) => x >= 1 && a.indexOf(x) === i);
      for (const wave of LAST ? [n] : waves)
        for (let s = 1; s <= SEEDS; s++)
          for (const lead of when === undefined ? [0, 40] : [0]) play(ai, wave, s, lead, id, w, when);
    });
    const m = (k: keyof Worth) => w[k] / Math.max(1, w.n);
    console.log([name.padEnd(13), pct(m('took')).padStart(14), pct(m('felled')), pct(m('lost')).padStart(15), pct(m('won')).padStart(6), pct(m('hp')).padStart(17), (m('ms') / 1000).toFixed(1).padStart(8), m('lives').toFixed(2).padStart(6), String(w.n).padStart(7)].join(' '));
  }
  }
}
EIDOLON_SHAPES.on = true;
