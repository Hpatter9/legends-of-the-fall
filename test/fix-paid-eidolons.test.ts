// FIX-PAID, the Eidolons (docs/notes/fix-paid-eidolons.md): everything a bound Eidolon is said to give, held to what a real fight does.
// Each check loops over the catalogue (`EIDOLONS`, `SET_RELICS`, `SETS`, `CHAINS`, `QUEST_BATTLES`), so a new Eidolon, hoard Boon or
// chain is checked too; an Eidolon added without its own checks below fails the first test. The fights are real ones (an army's waves,
// the daily, the Long Road, an Eidolon's trial as the quest battle), set up through the sim's own functions; the numbers the words give
// are read out of the words, not out of the constants the code runs on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { ARMIES, recordOf } from '../src/sim/armies';
import { addUnit, atkOf, fight, hurt, playOut, startBattle, stepBattle, type Battle, type BattleEvent, type Unit } from '../src/sim/battle';
import { AIL, ailBoss, ailmentsOf, hasAil, resistOf, weakFor } from '../src/sim/ailments';
import { armEidolon, canCallEidolon, EIDOLON_IDS, EIDOLONS, struckAs, type Struck } from '../src/sim/eidolons';
import { foeMiddle, keptAim, SHAPE, strikeShape, type EidolonAim, type StrikeShape } from '../src/sim/eidolonShapes';
import { orderEidolon } from '../src/sim/orders';
import { armyRun, startStage, type Run } from '../src/sim/run';
import { autoDeploy, autoRound } from '../src/sim/autoplay';
import { mixSeed } from '../src/sim/rng';
import { dailyRun } from '../src/sim/modes';
import { startRoad } from '../src/sim/road';
import { newCastle } from '../src/sim/castle';
import { hornFightOf, midBossWave } from '../src/sim/hornFill';
import { addHorn, foesSlain, bindEidolon, blowHorn, boundOf, chooseEidolon, chosenOf, hornFull, hornGain, hornHeld, hornOf, hornReady, HORN, HORN_FULL } from '../src/sim/warHorn';
import { heartGift } from '../src/sim/vaelkharHeart';
import { REST } from '../src/sim/statRest';
import { auraOfProtection } from '../src/sim/kits/tanks';
import { startedMeta, type Meta } from '../src/sim/meta';
import { FORMER_PACKS } from '../src/sim/starter';
import { CHAINS } from '../src/sim/eidolonChainData';
import { beginChain, bindChain, trialOf } from '../src/sim/eidolonChains';
import { TRIALS } from '../src/sim/eidolonTrials';
import { QUEST_BATTLES, questArmy } from '../src/sim/questBattles';
import { startQuestBattle } from '../src/sim/questRun';
import { RELICS } from '../src/sim/relics';
import { hornEcho, SET_RELICS, SETS, setOf } from '../src/sim/relicSets';
import { boonsFoundOf, drawBoons, offerBoons, ROAD_BOON_IDS, takeBoon } from '../src/sim/roadBoons';
import { givePrizes, ROAD_PRIZES } from '../src/sim/roadPrizes';
import { hornLine, hornStateLine, SUMMONER_HINT } from '../src/eidolonRules';
import { isBoss } from '../src/sim/foes';
import { savedAt } from '../tools/autoplay';

const PARTY = ['knight', 'paladin', 'archer', 'warlock', 'cleric'];
const LEVEL = 30;

/* ------------------------------------------------------------------ real fights */

type Mode = 'army' | 'daily' | 'road';
/** A real fight of a mode, deployed and begun: an army's wave, a daily's, a stretch of the Long Road's. */
function realFight(mode: Mode, idx: number, wave: number, seed: number, relics?: readonly string[]): { b: Battle; run: Run } {
  const meta = savedAt(LEVEL, PARTY, seed);
  const run = mode === 'army' ? armyRun(mixSeed(seed, 0xe1d0, idx), ARMIES[idx].id, PARTY) : mode === 'daily' ? dailyRun(20000 + seed + idx) : startRoad(PARTY, newCastle(), mixSeed(seed, 77), idx);
  run.stage = wave;
  if (mode !== 'army') run.gold += 400;
  if (relics) run.relics = [...relics];
  autoRound(run, meta, false);
  const b = startStage(run);
  autoDeploy(b, run, meta);
  assert.ok(fight(b), `${mode} ${idx} wave ${wave} begins`);
  return { b, run };
}

/** An Eidolon's trial as the page starts it (a quest battle of a chain), at its last wave, deployed and begun. */
function trialFight(seed: number): { b: Battle; run: Run; trial: (typeof TRIALS)[number] } {
  const m = startedMeta(seed);
  m.unlocked = [...FORMER_PACKS[0].heroes];
  m.party = [...m.unlocked];
  // (the chains before the first with a trial bound, then that chain at its trial)
  let trial: (typeof TRIALS)[number] | undefined;
  for (const c of CHAINS) {
    if (c.opens.kind === 'army') m.armies[c.opens.army] = { ...recordOf(m, c.opens.army), clears: 1 };
    assert.ok(beginChain(m, c.id), `${c.id} begins`);
    m.quests!.chains![c.id] = { part: c.parts.length, progress: 0 };
    trial = trialOf(c);
    if (trial) break;
    assert.ok(bindChain(m, c.id));
  }
  assert.ok(trial, 'a chain has a trial');
  const run = startQuestBattle(m, trial.id, m.party)!;
  assert.ok(run, 'the trial starts');
  run.stage = questArmy(trial.id)!.waves.length;
  run.gold += 600;
  autoRound(run, m, false);
  const b = startStage(run);
  autoDeploy(b, run, m);
  assert.ok(fight(b));
  return { b, run, trial };
}

const foesOf = (b: Battle): Unit[] => b.units.filter((u) => u.side === 'foe' && u.alive);
const heroesOf = (b: Battle): Unit[] => b.units.filter((u) => u.side === 'hero' && u.alive && u.def !== 'decoy');

interface Called {
  shape: StrikeShape;
  foes: Unit[];
  as: Map<number, Struck>;
  /** What each foe had and took: its health before, the strike's damage as the events tell it. */
  before: Map<number, number>;
  took: Map<number, number>;
  events: BattleEvent[];
}
/** Arm, order and step until the strike's last hit and its effect have landed (a boss changing form holds the clock between two hits). */
function call(b: Battle, id: string, opts: Parameters<typeof armEidolon>[2] = {}, aim?: EidolonAim): Called {
  assert.ok(armEidolon(b, id, opts), `${id} arms`);
  const foes = foesOf(b);
  const shape = strikeShape(b, id, aim);
  const as = new Map(foes.map((f) => [f.id, struckAs(b, f)]));
  const before = new Map(foes.map((f) => [f.id, f.hp]));
  assert.ok(orderEidolon(b, id, aim), `${id} is ordered`);
  const events: BattleEvent[] = [];
  for (let i = 0; i < 200 && !events.some((e) => e.kind === 'eidolon' && e.phase === 'done'); i++) events.push(...stepBattle(b));
  assert.ok(events.some((e) => e.kind === 'eidolon' && e.phase === 'done'), `${id}'s strike ends`);
  const took = new Map<number, number>();
  for (const e of events) if (e.kind === 'hit' && e.eidolon) took.set(e.to, (took.get(e.to) ?? 0) + e.dmg);
  return { shape, foes, as, before, took, events };
}

/** The herald (the heroes' best CHA lengthens every rider) held off, so the times are the words' own. */
function plain(t: { after: (fn: () => void) => void }): void {
  REST.herald = false;
  t.after(() => void (REST.herald = true));
}

const near = (a: number, b: number, eps: number): boolean => Math.abs(a - b) <= eps;
const until = (u: Unit, kind: string): number => ailmentsOf(u).find((a) => a.kind === kind)?.until ?? 0;
const num = (s: string, re: RegExp, what: string): number => {
  const m = re.exec(s);
  assert.ok(m, `the words give ${what}: "${s}"`);
  return Number(m[1]);
};

/* ------------------------------------------------------------------ the strike: its shares and its shape */

/** The shares of full health the strike takes, by what a foe is (the owner's numbers; the notes give them, no card does). */
const SHARE_OF: Record<Struck, number> = { field: 1, elite: 0.65, boss: 0.45, being: 0.25 };

/**
 * Each Eidolon's shape, worked out here from where the shape says it lies (the same apex, centre, cage and line the page draws), with
 * this file's own sums: the multiple of its share a foe at `p` takes over the whole strike. `might` is what its rider says of its strike.
 */
const SHAPE_OF: Record<string, { might: number; mult: (s: StrikeShape, p: { u: number; v: number }, id: number) => number; lo: number; hi: number }> = {
  // a cone of 35 degrees each side from where he stands: in it the whole share, outside it three fifths
  askel: {
    might: 1, lo: 0.6, hi: 1,
    mult: (s, p) => {
      let d = Math.abs(Math.atan2(p.v - s.apex!.v, p.u - s.apex!.u) - s.dir!) % (Math.PI * 2);
      if (d > Math.PI) d = Math.PI * 2 - d;
      return d <= (35 * Math.PI) / 180 + 1e-9 ? 1 : 0.6;
    },
  },
  // a slap among the foes: a wave (0.45 within five tiles each way, 0.3 past them), then the ring shatters (0.6 more, inside it only)
  nivra: { might: 1, lo: 0.3, hi: 1.05, mult: (s, p) => (Math.max(Math.abs(p.u - s.centre!.u), Math.abs(p.v - s.centre!.v)) <= 5 ? 0.45 + 0.6 : 0.3) },
  // a column of light: a tenth more within two tiles of its heart, 0.08 less a tile further out, never under seven tenths
  aurelan: { might: 1, lo: 0.7, hi: 1.1, mult: (s, p) => Math.max(0.7, 1.1 - 0.08 * Math.max(0, Math.hypot(p.u - s.centre!.u, p.v - s.centre!.v) - 2)) },
  // a cage round the foes' middle: inside it the whole share, a stray arc outside it
  voltara: { might: 1, lo: 0.55, hi: 1, mult: (s, p) => (p.u >= s.cage!.u0 - 1e-9 && p.u <= s.cage!.u1 + 1e-9 && p.v >= s.cage!.v0 - 1e-9 && p.v <= s.cage!.v1 + 1e-9 ? 1 : 0.55) },
  // a fault line from where he stands: a tenth more on it (within a tile, ahead of him), the quake's three quarters off it
  gorm: {
    might: 1, lo: 0.75, hi: 1.1,
    mult: (s, p) => {
      const du = p.u - s.from!.u;
      const dv = p.v - s.from!.v;
      return du * s.step!.u + dv * s.step!.v > 0 && Math.abs(du * s.step!.v - dv * s.step!.u) <= 1 + 1e-9 ? 1.1 : 0.75;
    },
  },
  // every foe alike: dragged down (0.78), and those that live through it spat back out (0.25 more); a fifth harder, his rider says
  vaelkhar: { might: 1.2, lo: 1.03, hi: 1.03, mult: () => 0.78 + 0.25 },
};

/** What each Eidolon's rider says, held to a fight (below). */
const RIDER_OF: Record<string, true> = { askel: true, nivra: true, aurelan: true, voltara: true, gorm: true, vaelkhar: true };

test('every Eidolon in the catalogue has its checks here (a new one must be given its shape and its rider)', () => {
  for (const e of EIDOLONS) {
    assert.ok(SHAPE_OF[e.id], `${e.id}: its strike's shape is checked`);
    assert.ok(RIDER_OF[e.id], `${e.id}: its rider is checked`);
    assert.ok(e.rider.length > 10, `${e.id} says what it does`);
  }
  assert.deepEqual(Object.keys(SHAPE_OF).sort(), [...EIDOLON_IDS].sort());
});

/** The fights the strike is measured in: [mode, which, wave, seed, ticks fought before the horn]. */
const bossWaves = (a: number): number[] => ARMIES[a].waves.map((w, i) => (w.boss ? i + 1 : 0)).filter(Boolean);
const FIGHTS: [Mode, number, number, number, number][] = [
  ['army', 0, 3, 1, 0],
  ['army', 0, bossWaves(0)[0], 1, 30],
  ['army', 0, ARMIES[0].waves.length, 2, 0],
  ['army', ARMIES.length - 1, bossWaves(ARMIES.length - 1)[0], 1, 0],
  ['army', ARMIES.length - 1, ARMIES[ARMIES.length - 1].waves.length, 1, 40],
  ['daily', 0, 5, 1, 0],
  ['daily', 1, 10, 2, 40],
  ['road', 0, 5, 1, 0],
  ['road', 2, 10, 1, 30],
  ['road', 2, 7, 2, 40],
];

for (const e of EIDOLONS)
  test(`${e.name}'s strike in real fights: the whole field is struck, each foe by its share and the shape the page draws`, () => {
    const spec = SHAPE_OF[e.id];
    let seen = 0;
    const kinds = new Set<Struck>();
    for (const [mode, idx, wave, seed, lead] of FIGHTS) {
      const { b, run } = realFight(mode, idx, wave, seed);
      for (let i = 0; i < lead && b.phase === 'fight'; i++) stepBattle(b);
      if (b.phase !== 'fight' || !foesOf(b).length) continue;
      const where = new Map(foesOf(b).map((f) => [f.id, { u: f.u, v: f.v }]));
      const c = call(b, e.id, { mid: midBossWave(run, wave) });
      for (const f of c.foes) {
        const tag = `${e.id} ${mode} ${idx} wave ${wave} seed ${seed}: ${f.def}`;
        const took = c.took.get(f.id);
        // ("the Eidolon strikes the whole field": no foe on the board is passed over)
        assert.ok(took && took > 0, `${tag} is struck`);
        const as = c.as.get(f.id)!;
        kinds.add(as);
        // (a nemesis has its own say on the strike, `nemStrike`: not held here)
        if (f.nem) continue;
        const share = Math.min(1, SHARE_OF[as] * spec.might);
        const mult = spec.mult(c.shape, where.get(f.id)!, f.id);
        assert.ok(mult >= spec.lo - 1e-9 && mult <= spec.hi + 1e-9, `${tag}: the shape's multiple ${mult} is one it may give`);
        // (a foe the first hit fells takes no second; each hit rounds on its own)
        const whole = f.maxHp * share * mult;
        const firstOnly = f.maxHp * share * (e.id === 'nivra' ? (mult > 0.5 ? 0.45 : 0.3) : e.id === 'vaelkhar' ? 0.78 : mult);
        const fell = !f.alive && c.before.get(f.id)! <= firstOnly + 1;
        // (the shape's multiple is kept to three places, and each hit rounds)
        assert.ok(near(took, fell ? firstOnly : whole, 2 + f.maxHp * share * 0.0006), `${tag} (${as}) took ${took} of ${f.maxHp}: the words' share gives ${Math.round(fell ? firstOnly : whole)}`);
        // (a boss or an elite is never felled outright from full health)
        if (as !== 'field' && c.before.get(f.id)! >= f.maxHp) assert.ok(f.alive, `${tag} outlives the strike`);
        seen++;
      }
      // (a mid-boss is struck as an elite, a last boss as a boss: in every mode)
      for (const f of c.foes) if (isBoss(f.def)) assert.equal(c.as.get(f.id), midBossWave(run, wave) ? 'elite' : 'boss', `${mode} wave ${wave}: ${f.def}`);
    }
    assert.ok(seen > 40, `${e.id}: enough foes measured (${seen})`);
    assert.ok(kinds.has('field') && kinds.has('elite') && kinds.has('boss'), 'ordinary foes, mid-bosses and last bosses were all struck');
  });

test('an aimed strike (the page aims Askel\'s cone from a side of the screen, Aurelan\'s column and Nivra\'s slap at a foe): struck where it is aimed', () => {
  for (const id of ['askel', 'aurelan', 'nivra']) {
    const spec = SHAPE_OF[id];
    let inside = 0;
    let outside = 0;
    for (const [mode, idx, wave, seed] of [['army', 0, 3, 1], ['army', 0, ARMIES[0].waves.length, 2], ['road', 2, 7, 2]] as const) {
      const { b, run } = realFight(mode, idx, wave, seed);
      for (let i = 0; i < 30; i++) stepBattle(b);
      const foes = foesOf(b);
      const mid = foeMiddle(foes, b);
      // (Askel from three tiles to one side of the foes' middle, looking at it; the others on the foe furthest from the middle)
      const far = [...foes].sort((x, y) => Math.hypot(y.u - mid.u, y.v - mid.v) - Math.hypot(x.u - mid.u, x.v - mid.v))[0];
      const aim = id === 'askel' ? keptAim({ u: mid.u + 3, v: mid.v - 3, dir: Math.atan2(3, -3) }) : keptAim({ u: far.u, v: far.v, dir: 0 });
      const where = new Map(foes.map((f) => [f.id, { u: f.u, v: f.v }]));
      const c = call(b, id, { mid: midBossWave(run, wave) }, aim);
      if (id === 'askel') assert.deepEqual([c.shape.apex, c.shape.dir], [{ u: aim.u, v: aim.v }, aim.dir], 'the cone the page draws is the one aimed');
      else assert.deepEqual(c.shape.centre, { u: aim.u, v: aim.v }, 'it falls where it is aimed');
      for (const f of c.foes) {
        if (f.nem) continue;
        const mult = spec.mult(c.shape, where.get(f.id)!, f.id);
        if (mult >= spec.hi - 1e-9) inside++;
        else outside++;
        const share = SHARE_OF[c.as.get(f.id)!];
        const whole = f.maxHp * share * mult;
        const firstOnly = f.maxHp * share * (id === 'nivra' ? (mult > 0.5 ? 0.45 : 0.3) : mult);
        const took = c.took.get(f.id)!;
        assert.ok(near(took, whole, 2 + whole * 0.0006) || (!f.alive && near(took, firstOnly, 2 + whole * 0.0006)), `${id} aimed, ${mode} wave ${wave}: ${f.def} took ${took}, the shape gives ${Math.round(whole)}`);
      }
    }
    assert.ok(inside > 0, `${id}: foes stood in the shape's heart (${inside}) and outside it (${outside})`);
  }
});

test("the strike in an Eidolon's own trial (a quest battle): the great being loses a quarter's share, an Eidolon bound answers", () => {
  const { b, trial } = trialFight(7);
  const boss = foesOf(b).find((f) => f.def === trial.boss.id);
  assert.ok(boss, 'the being is on the field');
  const other = EIDOLONS.find((e) => e.id !== trial.chain)!;
  const where = { u: boss.u, v: boss.v };
  const c = call(b, other.id, { trial: true });
  assert.equal(c.as.get(boss.id), 'being');
  const spec = SHAPE_OF[other.id];
  assert.ok(near(c.took.get(boss.id)!, boss.maxHp * 0.25 * spec.might * spec.mult(c.shape, where, boss.id), 2), `a quarter of ${boss.maxHp}, by the shape: took ${c.took.get(boss.id)}`);
});

test('"His strike falls the hardest of the six: a fifth harder on elites and bosses" (Vaelkhar), measured on the same boss', () => {
  for (const [idx, wave] of [[0, bossWaves(0)[0]], [0, ARMIES[0].waves.length], [3, ARMIES[3].waves.length]] as const) {
    const share = new Map<string, number>();
    for (const e of EIDOLONS) {
      const { b, run } = realFight('army', idx, wave, 1);
      const c = call(b, e.id, { mid: midBossWave(run, wave) });
      const boss = c.foes.find((f) => isBoss(f.def))!;
      share.set(e.id, c.took.get(boss.id)! / boss.maxHp);
    }
    const plainShare = midBossWave({ mode: { kind: 'army', army: ARMIES[idx].id } } as Run, wave) ? 0.65 : 0.45;
    const his = share.get('vaelkhar')!;
    for (const [id, s] of share) if (id !== 'vaelkhar') assert.ok(his > s, `wave ${wave}: his ${his.toFixed(3)} is more than ${id}'s ${s.toFixed(3)}`);
    // (a fifth harder than the plain share, and the 3% his two hits add: 23.6% in all)
    assert.ok(his / plainShare >= 1.2 && his / plainShare < 1.25, `a fifth harder than ${plainShare}: ${(his / plainShare).toFixed(3)}`);
  }
});

test("Vaelkhar's Heart, returned: his strike a tenth harder again (an old save's gift), and no other Eidolon's", () => {
  const m = { eidolons: { horn: 0, bound: ['vaelkhar'], heart: 'returned' as const } };
  assert.equal(heartGift(m), 0.1);
  assert.equal(heartGift({ eidolons: { horn: 0, bound: ['vaelkhar'], heart: 'held' } }), 0);
  const took = (id: string, gift: number): number => {
    const { b, run } = realFight('army', 0, ARMIES[0].waves.length, 1);
    const c = call(b, id, { mid: midBossWave(run, ARMIES[0].waves.length), gift });
    const boss = c.foes.find((f) => isBoss(f.def))!;
    return c.took.get(boss.id)! / boss.maxHp;
  };
  assert.ok(near(took('vaelkhar', heartGift(m)) / took('vaelkhar', 0), 1.1, 0.005), 'a tenth harder');
  assert.equal(took('askel', heartGift(m)), took('askel', 0));
});

/* ------------------------------------------------------------------ the riders, as the words give them */

function arena(): Battle {
  const b = startBattle(3);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  return b;
}
const secs = (s: string, re: RegExp, what: string): number => num(s, re, what) * 1000;
/** A time an ailment may be laid for: the words', or half of it when the foe made its save. */
const laid = (got: number, want: number): boolean => near(got, want, 1) || near(got, want / 2, 1);
const rider = (id: string): string => EIDOLONS.find((e) => e.id === id)!.rider;
const bossHalf = (id: string): void => assert.match(rider(id), /\(a boss for (half|less)/, `${id}: the words say a boss is held the shorter`);

/** An arena with an elite (not a boss) and a boss, far apart, and one hero. */
function duelArena(): { b: Battle; hero: Unit; elite: Unit; boss: Unit } {
  const b = arena();
  const hero = addUnit(b, 'knight', 3, 9);
  const elite = addUnit(b, 'eliteGorrak', 2, 1);
  const boss = addUnit(b, 'orcWarlord', 5, 1);
  assert.ok(!ailBoss(elite) && ailBoss(boss));
  return { b, hero, elite, boss };
}

test('Askel: "burns for 6s and is weakened, 45% less attack, for 10s (a boss for half)"', (t) => {
  plain(t);
  const burn = secs(rider('askel'), /burns for ([\d.]+)s/, 'the burn');
  const weak = secs(rider('askel'), /less attack, for ([\d.]+)s/, 'the weakening');
  const cut = num(rider('askel'), /(\d+)% less attack/, 'the cut') / 100;
  bossHalf('askel');
  const { b, elite, boss } = duelArena();
  const was = new Map([elite, boss].map((f) => [f.id, f.power ?? 1]));
  call(b, 'askel');
  const t0 = b.t;
  for (const [f, k] of [[elite, 1], [boss, 0.5]] as const) {
    assert.ok(hasAil(f, 'burn', b.t) && hasAil(f, 'weak', b.t), `${f.def} burns and is weakened`);
    assert.ok(laid(until(f, 'burn') - t0, burn * k), `${f.def} burns ${until(f, 'burn') - t0} ms`);
    assert.ok(laid(until(f, 'weak') - t0, weak * k), `${f.def} is weakened ${until(f, 'weak') - t0} ms`);
    assert.ok(near((f.power ?? 1) / was.get(f.id)!, 1 - cut, 1e-9), `${f.def} strikes at ${1 - cut} of its attack`);
  }
  // (the weakening lifts whole when its time is up: no part of the cut is left on the foe, FIX-RULES)
  const end = until(elite, 'weak');
  while (b.t <= end + 200 && b.phase === 'fight') stepBattle(b);
  assert.ok(!hasAil(elite, 'weak', b.t));
  assert.ok(near((elite.power ?? 1) / was.get(elite.id)!, 1, 1e-9) || (elite.power ?? 1) > was.get(elite.id)!, 'its attack is whole again');
});

test("Askel's 45% on a foe a hero has already weakened by 30%: the deeper cut takes its place, and lifts whole", (t) => {
  plain(t);
  const cut = num(rider('askel'), /(\d+)% less attack/, 'the cut') / 100;
  const { b, hero, elite } = duelArena();
  const was = elite.power ?? 1;
  weakFor(b, elite, 2000, hero);
  assert.ok(near((elite.power ?? 1) / was, 0.7, 1e-9), "a hero's weakening: 30% less");
  call(b, 'askel');
  assert.ok(near((elite.power ?? 1) / was, 1 - cut, 1e-9), `Askel's deeper cut holds: ${(elite.power ?? 1) / was}`);
  // (a shallower weakening laid on it after does not ease it)
  weakFor(b, elite, 500, hero);
  assert.ok(near((elite.power ?? 1) / was, 1 - cut, 1e-9));
  const end = until(elite, 'weak');
  while (b.t <= end + 200) stepBattle(b);
  assert.ok(near((elite.power ?? 1) / was, 1, 1e-9) || (elite.power ?? 1) > was, 'whole again at its end');
});

test('Nivra: "frozen for 5s (a boss for less, as every hold)"', (t) => {
  plain(t);
  const ms = secs(rider('nivra'), /frozen for ([\d.]+)s/, 'the freeze');
  bossHalf('nivra');
  const { b, elite, boss } = duelArena();
  call(b, 'nivra');
  assert.ok(near(until(elite, 'freeze') - b.t, ms, 1), `an elite is frozen ${until(elite, 'freeze') - b.t} ms`);
  assert.ok(near(until(boss, 'freeze') - b.t, ms / 2, 1), `a boss half of it: ${until(boss, 'freeze') - b.t} ms`);
  assert.ok(elite.busyUntil >= until(elite, 'freeze'), 'frozen: it does not act');
});

test('Aurelan: "blinded for 7s (a boss for half), its attacks missing; every hero is healed half its health, up to full"', (t) => {
  plain(t);
  const ms = secs(rider('aurelan'), /blinded for ([\d.]+)s/, 'the blind');
  assert.match(rider('aurelan'), /healed half its health, up to full/);
  bossHalf('aurelan');
  const { b, elite, boss } = duelArena();
  call(b, 'aurelan');
  assert.ok(near(until(elite, 'blind') - b.t, ms, 1) && near(until(boss, 'blind') - b.t, ms / 2, 1), `${until(elite, 'blind') - b.t}, ${until(boss, 'blind') - b.t}`);
  // (real fights: the heal is half of each hero's health and never past full; no blow or skill of a blinded foe lands on a hero)
  let healed = 0;
  let blindTicks = 0;
  for (const [idx, wave, seed] of [[0, bossWaves(0)[0], 1], [0, ARMIES[0].waves.length, 1], [3, ARMIES[3].waves.length, 2]] as const) {
    const f = realFight('army', idx, wave, seed);
    for (let i = 0; i < 25; i++) stepBattle(f.b);
    const hp = new Map(heroesOf(f.b).map((h) => [h.id, h.hp]));
    const c = call(f.b, 'aurelan', { mid: midBossWave(f.run, wave) });
    for (const h of heroesOf(f.b)) {
      if (!hp.has(h.id)) continue;
      const got = c.events.filter((e) => e.kind === 'heal' && e.by === 0 && e.to === h.id).reduce((n, e) => n + (e.kind === 'heal' ? e.amount : 0), 0);
      assert.equal(got, Math.min(h.maxHp - hp.get(h.id)!, Math.round(h.maxHp * 0.5)), `${h.def} is healed half its health, up to full`);
      if (got) healed++;
    }
    for (let i = 0; i < 80 && f.b.phase === 'fight'; i++) {
      const blind = new Set(c.foes.filter((x) => x.alive && hasAil(x, 'blind', f.b.t + 100)).map((x) => x.id));
      blindTicks += blind.size;
      for (const e of stepBattle(f.b)) {
        if (e.kind !== 'hit' || e.src === 'dot' || !blind.has(e.by)) continue;
        assert.notEqual(f.b.units.find((u) => u.id === e.to)?.side, 'hero', 'a blinded foe lands nothing on a hero');
      }
    }
  }
  assert.ok(healed > 0 && blindTicks > 50, `heroes were healed (${healed}) and foes were blind (${blindTicks} foe-ticks)`);
});

test('Voltara: "stunned for 2.5s, then slowed for 6s (a boss for half)"', (t) => {
  plain(t);
  const stun = secs(rider('voltara'), /stunned for ([\d.]+)s/, 'the stun');
  const slow = secs(rider('voltara'), /then slowed for ([\d.]+)s/, 'the slow');
  bossHalf('voltara');
  const { b, elite, boss } = duelArena();
  call(b, 'voltara');
  for (const [f, k] of [[elite, 1], [boss, 0.5]] as const) {
    assert.ok(near(until(f, 'stun') - b.t, stun * k, 1), `${f.def} is stunned ${until(f, 'stun') - b.t} ms`);
    assert.ok(near(until(f, 'chill') - until(f, 'stun'), slow * k, 1), `${f.def} is slowed ${until(f, 'chill') - until(f, 'stun')} ms after it`);
    assert.ok((f.slowUntil ?? 0) >= until(f, 'chill'), 'the slow is the game\'s own');
  }
});

test('Gorm: "Your heroes take 30% less damage for 10s, behind a shield of 30% of their health", measured on a blow', (t) => {
  plain(t);
  const less = num(rider('gorm'), /take (\d+)% less damage/, 'the guard') / 100;
  const guardMs = secs(rider('gorm'), /less damage for ([\d.]+)s/, 'its time');
  const shield = num(rider('gorm'), /shield of (\d+)% of their health/, 'the shield') / 100;
  const { b, hero, elite, boss } = duelArena();
  // (the foes stand idle, so the only blows are the ones measured)
  elite.busyUntil = boss.busyUntil = 1e9;
  // (a blow before the call, on a hero with nothing over it)
  const blow = (): number => {
    const hp = hero.hp;
    hurt(b, elite, hero, 60, false, false, [], 'skill');
    assert.ok(hero.alive);
    const lost = hp - hero.hp;
    hero.hp = hp;
    return lost;
  };
  const bare = blow();
  assert.ok(bare > 0);
  call(b, 'gorm');
  assert.equal(hero.shield?.hp, Math.round(hero.maxHp * shield), 'the shield is that share of its health');
  assert.ok(near(hero.shield!.until - b.t, guardMs, 1) && near(hero.auraGuard!.until - b.t, guardMs, 1), 'both for the time the words give');
  // (the shield takes a blow whole)
  const held = hero.shield!.hp;
  assert.equal(blow(), 0);
  assert.ok(hero.shield!.hp < held, 'the shield took it');
  // (with the shield gone, the guard takes its share off)
  delete hero.shield;
  const guarded = blow();
  assert.ok(near(guarded / bare, 1 - less, 0.01), `a blow of ${bare} lands for ${guarded}`);
  // (and when its time is up, a blow lands whole again)
  while (b.t < hero.auraGuard!.until) stepBattle(b);
  delete hero.shield;
  hero.hp = hero.maxHp;
  assert.equal(blow(), bare);
});

test("Gorm's guard lasts its 10s beside the Paladin's Aura of Protection (a guard as strong): the aura no longer cuts it short", (t) => {
  plain(t);
  const guardMs = secs(rider('gorm'), /less damage for ([\d.]+)s/, 'its time');
  const b = arena();
  const pal = addUnit(b, 'paladin', 3, 9);
  const kn = addUnit(b, 'knight', 4, 9);
  addUnit(b, 'eliteGorrak', 3, 6);
  call(b, 'gorm');
  const end = kn.auraGuard!.until;
  assert.ok(near(end - b.t, guardMs, 1));
  assert.ok(auraOfProtection(b, pal, []), 'the Paladin raises his aura');
  // (the knight walks out of the aura after its first second: before the fix his guard ended a second later)
  for (let i = 0; i < 15; i++) stepBattle(b);
  kn.u = 0;
  kn.v = 0;
  let guarded = 0;
  while (b.t < end - 100) {
    stepBattle(b);
    if (kn.alive && kn.auraGuard && kn.auraGuard.until > b.t && kn.auraGuard.share >= 0.3) guarded += 100;
    else if (kn.alive) assert.fail(`the knight's guard is gone at ${b.t}, ${end - b.t} ms early`);
  }
  assert.ok(guarded > 7000, `guarded to the end (${guarded} ms more)`);
});

test('the riders in real fights (the herald off): no foe is held longer than the words give, a boss for half of it', (t) => {
  plain(t);
  const WANT: Record<string, [string, number][]> = {
    askel: [['burn', secs(rider('askel'), /burns for ([\d.]+)s/, 'the burn')], ['weak', secs(rider('askel'), /less attack, for ([\d.]+)s/, 'the weakening')]],
    nivra: [['freeze', secs(rider('nivra'), /frozen for ([\d.]+)s/, 'the freeze')]],
    aurelan: [['blind', secs(rider('aurelan'), /blinded for ([\d.]+)s/, 'the blind')]],
    voltara: [['stun', secs(rider('voltara'), /stunned for ([\d.]+)s/, 'the stun')]],
  };
  for (const e of EIDOLONS) {
    let n = 0;
    for (const [idx, wave, seed] of [[0, bossWaves(0)[0], 1], [0, ARMIES[0].waves.length, 2], [ARMIES.length - 1, ARMIES[0].waves.length, 1]] as const) {
      const f = realFight('army', idx, wave, seed);
      for (let i = 0; i < 20; i++) stepBattle(f.b);
      const had = new Map(foesOf(f.b).map((x) => [x.id, new Set(ailmentsOf(x).filter((a) => a.until > f.b.t).map((a) => a.kind as string))]));
      const c = call(f.b, e.id, { mid: midBossWave(f.run, wave) });
      const left = c.foes.filter((x) => x.alive);
      for (const [kind, ms] of WANT[e.id] ?? [])
        for (const x of left) {
          // (one it carried already, from a hero's skill, is not the Eidolon's to answer for)
          if (had.get(x.id)?.has(kind)) continue;
          const r = resistOf(x.def);
          if (r.immune.has(kind as never) || x.nem) continue;
          const got = until(x, kind) - f.b.t;
          const most = ms * (ailBoss(x) ? 0.5 : 1) * (r.longer.has(kind as never) ? 1.5 : 1);
          // (one that did not take, shrugged off by a ward or a ladder's immunity, is not counted)
          if (got <= 0) continue;
          assert.ok(got <= most + 1, `${e.id}: ${x.def} ${kind} for ${got} ms, the words give at most ${most}`);
          assert.ok(got >= most / 8, `${e.id}: ${x.def} ${kind} for ${got} ms is not a sliver of ${most}`);
          n++;
        }
      if (e.id === 'gorm') for (const h of heroesOf(f.b)) assert.ok(h.auraGuard && h.auraGuard.share >= 0.3 && h.shield && h.shield.hp > 0, `${h.def} is guarded and shielded`);
    }
    if (WANT[e.id]) assert.ok(n > 0, `${e.id}: its rider was laid on a foe left standing`);
  }
});

/* ------------------------------------------------------------------ bound or not; the horn */

test('bound against not bound: with no Eidolon armed a fight takes no call; armed, any bound one may answer, once', () => {
  for (const [mode, idx, wave] of [['army', 0, 3], ['daily', 0, 5], ['road', 0, 5]] as const) {
    const { b } = realFight(mode, idx, wave, 1);
    assert.equal(canCallEidolon(b), false, `${mode}: nothing bound, nothing to call`);
    for (const e of EIDOLONS) assert.equal(orderEidolon(b, e.id), false);
    const hp = foesOf(b).map((f) => f.hp);
    const out = stepBattle(b);
    assert.ok(!out.some((x) => x.kind === 'eidolon'));
    assert.ok(foesOf(b).every((f, i) => f.hp >= hp[i] - f.maxHp * 0.5), 'no strike');
  }
  for (const e of EIDOLONS) {
    const { b } = realFight('army', 0, 3, 1);
    const other = EIDOLONS.find((x) => x.id !== e.id)!;
    assert.ok(armEidolon(b, other.id, { may: [e.id] }));
    assert.ok(orderEidolon(b, e.id), `${e.id} (bound, not the chosen one) may answer`);
    const out = stepBattle(b);
    assert.ok(out.some((x) => x.kind === 'eidolon' && x.id === e.id && x.phase === 'call'));
    assert.equal(orderEidolon(b, other.id), false, 'once a fight');
    assert.equal(armEidolon(b, other.id), false);
  }
});

test('binding: the first gives the War Horn, full; each bound may be chosen; a later one leaves the fill alone', () => {
  for (const first of EIDOLONS) {
    const m: { eidolons?: Meta['eidolons'] } = {};
    assert.equal(hornHeld(m), false);
    assert.equal(addHorn(m, 500).added, 0, 'no horn before a binding');
    assert.ok(bindEidolon(m, first.id));
    assert.ok(hornHeld(m) && hornFull(m) && hornReady(m), `${first.id}: the horn is given full`);
    assert.equal(chosenOf(m), first.id);
    assert.ok(blowHorn(m));
    assert.equal(hornOf(m), 0, 'blown, it empties');
    addHorn(m, 340);
    for (const e of EIDOLONS) {
      assert.ok(bindEidolon(m, e.id));
      assert.equal(hornOf(m), 340, 'a later binding does not fill it');
      assert.ok(chooseEidolon(m, e.id));
      assert.equal(chosenOf(m), e.id);
      assert.equal(hornOf(m), 340, 'choosing keeps the fill');
    }
    assert.deepEqual([...boundOf(m)].sort(), [...EIDOLON_IDS].sort());
  }
});

test("every chain's binding binds its Eidolon, chooses it and pays a gold chest; the road's waystone binds its own", () => {
  const m = startedMeta(5);
  m.unlocked = [...FORMER_PACKS[0].heroes];
  m.party = [...m.unlocked];
  for (const c of CHAINS) {
    if (c.opens.kind === 'army') m.armies[c.opens.army] = { ...recordOf(m, c.opens.army), clears: 1 };
    assert.ok(beginChain(m, c.id), `${c.id} opens with ${c.opensWords}`);
    m.quests!.chains![c.id] = { part: c.parts.length, progress: 0, ...(trialOf(c) ? { trialWon: true } : {}) };
    const chests = m.stash.length;
    const hadHorn = hornHeld(m);
    assert.ok(bindChain(m, c.id));
    assert.ok(boundOf(m).includes(c.eidolon) && chosenOf(m) === c.eidolon, `${c.eidolon} is bound and answers the horn`);
    assert.equal(m.stash.length, chests + 1, 'a chest is paid');
    if (!hadHorn) assert.ok(hornFull(m), 'the first binding hands the horn over full');
  }
  assert.deepEqual([...boundOf(m)].sort(), [...EIDOLON_IDS].sort(), 'every Eidolon has a chain that binds it');
  // (the Long Road: every Eidolon among the waystones' prizes is bound there, the horn given if it is the first)
  for (const [at, prizes] of Object.entries(ROAD_PRIZES))
    for (const p of prizes) {
      if (p.kind !== 'eidolon') continue;
      const fresh = startedMeta(6);
      assert.equal(hornHeld(fresh), false);
      const given = givePrizes(fresh, Number(at));
      assert.ok(given.some((g) => g.kind === 'eidolon' && g.id === p.id), `waystone ${at} gives ${p.id}`);
      assert.ok(boundOf(fresh).includes(p.id) && chosenOf(fresh) === p.id && hornFull(fresh), `${p.id} bound, chosen, the horn full`);
      assert.deepEqual(givePrizes(fresh, Number(at)).filter((g) => g.kind === 'eidolon'), [], 'once');
    }
});

test('the War Horn fills as its words say, in every mode: 100 a boss wave won, 1 a foe slain, half on an auto-replay', () => {
  const line = hornStateLine(0, HORN.BOSS, HORN.FOE);
  const boss = num(line, /boss wave won adds (\d+)/, 'the boss wave');
  const foe = num(line, /each foe slain (\d+)/, 'the foe');
  assert.match(line, /an auto-replay adds half/);
  assert.equal(HORN.AUTO, 0.5);
  assert.equal(HORN_FULL, 1000);
  const cases: [Mode, number, number, boolean][] = [
    ['army', 0, 1, false],
    ['army', 0, bossWaves(0)[0], true],
    ['army', 0, ARMIES[0].waves.length, true],
    ['daily', 0, 1, false],
    ['daily', 0, 5, true],
    ['daily', 0, 10, true],
    ['road', 0, 1, false],
    ['road', 0, 5, true],
    ['road', 1, 10, true],
  ];
  for (const [mode, idx, wave, isBossWave] of cases) {
    const { b, run } = realFight(mode, idx, wave, 1);
    // (the heroes made sure to win: the horn's count is what is measured)
    for (const u of b.units) {
      if (u.side !== 'hero') continue;
      u.maxHp *= 60;
      u.hp = u.maxHp;
      u.power = (u.power ?? 1) * 25;
    }
    playOut(b);
    assert.equal(b.phase, 'won', `${mode} wave ${wave} is won`);
    const dead = b.units.filter((u) => u.side === 'foe' && !u.alive);
    const ordinary = dead.filter((u) => !isBoss(u.def)).length;
    assert.equal(dead.some((u) => isBoss(u.def)), isBossWave, `${mode} wave ${wave}: a boss wave or not`);
    const f = hornFightOf(run, wave, b, true);
    const want = (isBossWave ? boss : 0) + ordinary * foe;
    assert.equal(hornGain(f), want, `${mode} wave ${wave}: ${want}`);
    assert.equal(hornGain(hornFightOf(run, wave, b, true, true)), want / 2, 'an auto-replay: half');
    assert.equal(hornGain(hornFightOf(run, wave, b, false)), 0, 'a fight lost: nothing');
    // (the purse: it goes into a held horn, and the wave card says what went in)
    const m: { eidolons?: Meta['eidolons'] } = {};
    bindEidolon(m, EIDOLON_IDS[0]);
    blowHorn(m);
    const add = addHorn(m, hornGain(f));
    assert.equal(hornOf(m), want);
    assert.equal(hornLine(add), `War Horn +${want} · ${want}/${HORN_FULL}`);
    // (a fight the horn was blown in adds nothing)
    b.eidolon = { id: EIDOLON_IDS[0], called: 100 };
    assert.equal(hornGain(hornFightOf(run, wave, b, true)), 0);
  }
  // ("each foe slain": a named elite is a foe, and counts as one)
  {
    const b = arena();
    for (const def of ['eliteGorrak', 'orcGrunt', 'orcGrunt']) addUnit(b, def, 1 + b.units.length, 1).alive = false;
    addUnit(b, 'orcWarlord', 6, 1).alive = false;
    assert.equal(foesSlain(b), 3 * foe, 'an elite and two grunts; the boss is the boss wave\'s 100');
  }
  // (a practice daily counts nothing)
  const practice = dailyRun(20001, true);
  const b = arena();
  assert.equal(hornGain(hornFightOf(practice, 10, b, true)), 0);
});

test('every quest battle: its boss waves fill the horn as a boss wave, a replay (practice) nothing; a mid-boss is struck as an elite', () => {
  for (const qb of QUEST_BATTLES) {
    const waves = questArmy(qb.id)!.waves;
    waves.forEach((w, i) => {
      const run = { mode: { kind: 'quest', quest: qb.id, cast: [] } } as unknown as Run;
      const b = arena();
      assert.equal(hornGain(hornFightOf(run, i + 1, b, true)), w.boss ? HORN.BOSS : 0, `${qb.id} wave ${i + 1}`);
      assert.equal(hornGain(hornFightOf({ mode: { kind: 'quest', quest: qb.id, cast: [], practice: true } } as unknown as Run, i + 1, b, true)), 0);
      assert.equal(midBossWave(run, i + 1), w.boss === 'mid');
    });
  }
});

test('the horn waits when full, and its words do not promise a duel', () => {
  const m: { eidolons?: Meta['eidolons'] } = {};
  bindEidolon(m, EIDOLON_IDS[0]);
  const add = addHorn(m, 250);
  assert.deepEqual([add.added, add.wasFull, hornOf(m)], [0, true, HORN_FULL], 'full: the gain is lost');
  // (a duel has no War Horn: the page arms none, `main.ts`)
  assert.match(SUMMONER_HINT, /in any fight but a duel/);
  assert.match(hornLine({ added: 10, fill: HORN_FULL, filled: true })!, /blow it in any fight but a duel/);
});

/* ------------------------------------------------------------------ the hoards on the Long Road */

/** Two runs of the road alike but for the Boons one holds, their first fights begun: the heroes of each, by kind. */
function twins(relics: readonly string[]): { plain: Battle; held: Battle } {
  return { plain: realFight('road', 0, 3, 4).b, held: realFight('road', 0, 3, 4, relics).b };
}
const ratioOf = (a: Battle, b: Battle, of: (u: Unit) => number): number[] =>
  heroesOf(b).map((h) => of(h) / of(heroesOf(a).find((x) => x.def === h.def && x.tag === h.tag)!));
/** What a line of words says of attack and health at a fight's start: "+14% attack ...", "+10% hp", "... 2% less hp". */
function wordsOf(...lines: (string | undefined)[]): { atk: number; hp: number } {
  let atk = 1;
  let hp = 1;
  for (const s of lines) {
    if (!s) continue;
    const a = /^\+(\d+)% attack/.exec(s);
    if (a) atk *= 1 + Number(a[1]) / 100;
    const h = /^\+(\d+)% hp/.exec(s);
    if (h) hp *= 1 + Number(h[1]) / 100;
    const less = /(\d+)% less hp/.exec(s);
    if (less) hp *= 1 - Number(less[1]) / 100;
  }
  return { atk, hp };
}

test("every hoard Boon, taken on the road, reaches the road's fight: its attack and health as its words give them, the rest carried", () => {
  assert.equal(Object.keys(SET_RELICS).length, EIDOLONS.length * 3, 'three to each Eidolon');
  for (const id of Object.keys(SET_RELICS)) {
    const r = RELICS[id];
    assert.ok(r && ROAD_BOON_IDS.includes(id), `${id} is one of the road's Boons`);
    assert.ok(EIDOLON_IDS.includes(setOf(id)!.eidolon!), `${id} is in an Eidolon's hoard`);
    // (taken from an offer on a road run, as the page takes it)
    const run = startRoad(PARTY, newCastle(), 9, 0);
    const meta = startedMeta(9);
    run.stage = 6;
    run.boons = [id];
    assert.equal(takeBoon(run, meta, id), id);
    assert.ok(run.relics!.includes(id) && boonsFoundOf(meta).includes(id), `${id}: held by the run, found in the codex`);
    const { plain: a, held: b } = twins([id]);
    const want = wordsOf(r.text, r.price);
    for (const x of ratioOf(a, b, (u) => u.maxHp)) assert.ok(near(x, want.hp, 0.004), `${id}: "${r.text}"${r.price ? ` / "${r.price}"` : ''}: health x${x.toFixed(4)}, the words give x${want.hp}`);
    for (const x of ratioOf(a, b, atkOf)) assert.ok(near(x, want.atk, 0.004), `${id}: "${r.text}": attack x${x.toFixed(4)}, the words give x${want.atk}`);
    // (what is not attack or health rides on the fight for its hooks to read)
    const fx = r.effects ?? {};
    for (const k of ['speed', 'charge', 'crit', 'dodge', 'guard', 'reach'] as const) if (fx[k] !== undefined) assert.equal(b.relics?.team?.[k], fx[k], `${id}: its ${k} is on the fight`);
    if (fx.first !== undefined) assert.equal(b.relics?.first, fx.first, `${id}: the foes' wait is on the fight`);
    if (fx.hooks) assert.deepEqual(b.relics?.hooks, fx.hooks, `${id}: its rule is on the fight`);
    assert.equal(a.relics, undefined, 'the twin without it carries nothing');
  }
});

test("every hoard's two and three on the road: the two's bonus as its words give it; the three's bound echo fills the horn 25% faster", () => {
  for (const e of EIDOLONS) {
    const set = Object.values(SETS).find((s) => s.eidolon === e.id);
    assert.ok(set && set.relics.length === 3, `${e.id} has a hoard of three`);
    const two = set.relics.slice(0, 2);
    const { plain: a, held: b } = twins(two);
    const want = wordsOf(set.two.text, ...two.flatMap((id) => [RELICS[id].text, RELICS[id].price]));
    for (const x of ratioOf(a, b, (u) => u.maxHp)) assert.ok(near(x, want.hp, 0.004), `${set.name}, two: health x${x.toFixed(4)}, the words give x${want.hp.toFixed(4)}`);
    for (const x of ratioOf(a, b, atkOf)) assert.ok(near(x, want.atk, 0.004), `${set.name}, two: attack x${x.toFixed(4)}, the words give x${want.atk.toFixed(4)}`);
    assert.equal(b.relics?.set?.echo, undefined, 'no echo at two');
    // (the three)
    const faster = num(set.three.text, /fills (\d+)% faster/, 'the fill') / 100;
    assert.equal(hornEcho(set.relics, e.id), 1 + faster, `${set.name}: the horn fills that much faster while ${e.name} answers it`);
    for (const o of EIDOLONS) if (o.id !== e.id) assert.equal(hornEcho(set.relics, o.id), 1, `not while ${o.name} answers`);
    assert.equal(hornEcho(two, e.id), 1);
    const m: { eidolons?: Meta['eidolons'] } = {};
    bindEidolon(m, e.id);
    blowHorn(m);
    assert.equal(addHorn(m, 100 * hornEcho(set.relics, chosenOf(m))).added, 100 * (1 + faster));
  }
});

test('the bound echo on the road: a rider with a time lasts half as long again in a real road fight', (t) => {
  plain(t);
  /** How long each Eidolon's rider holds on what it is laid on, right after the call. */
  const span = (id: string, b: Battle, c: Called): number[] => {
    const kind = { askel: 'weak', nivra: 'freeze', aurelan: 'blind', voltara: 'stun' }[id];
    if (kind) return c.foes.filter((f) => f.alive && !f.nem).map((f) => until(f, kind) - b.t);
    if (id === 'gorm') return heroesOf(b).map((h) => h.auraGuard!.until - b.t);
    return [];
  };
  for (const e of EIDOLONS) {
    const set = Object.values(SETS).find((s) => s.eidolon === e.id)!;
    assert.match(set.three.text, /half as long again/);
    // (the same stretch's mid-boss, with the hoard and without; the hoard's own Boons change the fight after, not what is laid at the call)
    const a = realFight('road', 0, 5, 3);
    const b = realFight('road', 0, 5, 3, set.relics);
    assert.deepEqual(b.b.relics?.set?.echo, [e.id], `${set.name}: the echo is on the road's fight`);
    const ca = call(a.b, e.id, { mid: true });
    const cb = call(b.b, e.id, { mid: true });
    const sa = span(e.id, a.b, ca);
    const sb = span(e.id, b.b, cb);
    // (an Eidolon whose rider's words give no time: its own test below holds what its hoard lengthens)
    if (!/\d+(\.\d+)?s\b/.test(e.rider)) {
      assert.ok(TIMELESS[e.id], `${e.id}'s rider gives no time: say in TIMELESS what its hoard's three lengthen, and test it`);
      continue;
    }
    assert.ok(sa.length > 0 && sa.length === sb.length, `${e.id}: the same foes or heroes carry it`);
    // (a save halves a time: the longest laid is the unsaved one)
    assert.ok(near(Math.max(...sb) / Math.max(...sa), 1.5, 0.01), `${e.id}: ${Math.max(...sa)} ms without, ${Math.max(...sb)} ms with the hoard`);
    // (another Eidolon's hoard lengthens nothing)
    const other = Object.values(SETS).find((s) => s.eidolon && s.eidolon !== e.id)!;
    const o = realFight('road', 0, 5, 3, other.relics);
    const so = span(e.id, o.b, call(o.b, e.id, { mid: true }));
    assert.ok(near(Math.max(...so) / Math.max(...sa), 1, 0.01), `${e.id}: ${other.name} does not lengthen it`);
  }
});

/** The Eidolons whose rider's words give no time, and what "its rider lasts half as long again" lengthens for each. */
const TIMELESS: Record<string, string> = { vaelkhar: 'the chains that pin each foe his strike leaves standing' };

test("Vaelkhar's hoard, all three: his chains hold each foe left standing half as long again in a real road fight (and no other hoard's do)", (t) => {
  plain(t);
  const set = Object.values(SETS).find((s) => s.eidolon === 'vaelkhar')!;
  assert.match(set.three.text, /Vaelkhar's rider lasts half as long again/);
  /** The hold laid on each foe left standing as his strike ends, in ms from the tick it is laid on. */
  const holds = (relics?: readonly string[]): { boss: number[]; other: number[] } => {
    const f = realFight('road', 0, 5, 3, relics);
    const c = call(f.b, 'vaelkhar', { mid: true });
    // (the strike's last tick laid them, and the clock still reads that tick)
    const laid = f.b.t;
    const left = c.foes.filter((x) => x.alive && !x.nem);
    const span = (x: Unit) => until(x, 'stun') - laid;
    return { boss: left.filter((x) => ailBoss(x)).map(span), other: left.filter((x) => !ailBoss(x)).map(span) };

  };
  const without = holds();
  const withIt = holds(set.relics);
  assert.ok(without.boss.length > 0 && without.boss.length === withIt.boss.length, 'the mid-boss is left standing in both');
  // (the times themselves: 1.5 s, half on a boss as every hold; times 1.5 with the hoard)
  const boss = SHAPE.HOLD_MS * AIL.BOSS_SHARE;
  for (const ms of without.boss) assert.ok(ms === boss || ms === boss / 2, `a boss held ${ms} ms without the hoard (${boss}, or half for a save)`);
  for (const ms of withIt.boss) assert.ok(ms === boss * 1.5 || ms === (boss * 1.5) / 2, `a boss held ${ms} ms with it (${boss * 1.5}, or half for a save)`);
  assert.equal(Math.max(...withIt.boss), Math.max(...without.boss) * 1.5, `${Math.max(...without.boss)} ms without, ${Math.max(...withIt.boss)} ms with the hoard`);
  for (const ms of without.other) assert.ok(ms === SHAPE.HOLD_MS || ms === SHAPE.HOLD_MS / 2, `an elite held ${ms} ms`);
  for (const ms of withIt.other) assert.ok(ms === SHAPE.HOLD_MS * 1.5 || ms === (SHAPE.HOLD_MS * 1.5) / 2, `an elite held ${ms} ms with the hoard`);
  // (another Eidolon's hoard lengthens nothing of his; and his hoard does not lengthen Gorm's launch, which is no rider)
  const other = Object.values(SETS).find((s) => s.eidolon && s.eidolon !== 'vaelkhar')!;
  assert.deepEqual(holds(other.relics).boss, without.boss, `${other.name} does not lengthen his chains`);
  // (with no hoard held nothing is changed: the recorded fights carry none)
  assert.equal(realFight('road', 0, 5, 3).b.relics, undefined);
});

test("the road's offer: three Boons the run does not hold, only on the road after a mid-boss; a bound Eidolon's hoard comes more often (measured)", () => {
  const run = startRoad(PARTY, newCastle(), 3, 0);
  run.stage = 5;
  assert.equal(offerBoons(run, []), undefined, 'not before the mid-boss is won');
  run.stage = 6;
  const offer = offerBoons(run, [])!;
  assert.equal(offer.length, 3);
  assert.equal(new Set(offer).size, 3);
  assert.ok(offer.every((id) => ROAD_BOON_IDS.includes(id)));
  const armyRunAt6 = armyRun(3, ARMIES[0].id, PARTY);
  armyRunAt6.stage = 6;
  assert.equal(offerBoons(armyRunAt6, [...EIDOLON_IDS]), undefined, 'no other mode has the offer');
  const held = offer.slice(0, 2);
  for (let leg = 1; leg <= 200; leg++) assert.ok(drawBoons(leg, held, []).every((id) => !held.includes(id)), 'never one the run holds');
  // (the rate, over 3000 stretches of the road: each hoard's share of the cards offered, its Eidolon bound against not)
  const N = 3000;
  const share = (of: string, bound: readonly string[]): { first: number; any: number } => {
    let first = 0;
    let any = 0;
    for (let leg = 1; leg <= N; leg++) {
      const d = drawBoons(leg, [], bound);
      if (setOf(d[0])?.eidolon === of) first++;
      if (d.some((x) => setOf(x)?.eidolon === of)) any++;
    }
    return { first: first / N, any: any / N };
  };
  for (const e of EIDOLONS) {
    const not = share(e.id, []);
    const yes = share(e.id, [e.id]);
    // (its weight is doubled, which is not twice as often: about 1.7 times as the first card, 1.5 times among the three)
    assert.ok(yes.first / not.first > 1.45 && yes.first / not.first < 2.05, `${e.id}: first card ${not.first.toFixed(3)} -> ${yes.first.toFixed(3)}`);
    assert.ok(yes.any / not.any > 1.3 && yes.any / not.any < 1.75, `${e.id}: among the three ${not.any.toFixed(3)} -> ${yes.any.toFixed(3)}`);
    assert.ok(not.any > 0.3 && not.any < 0.55, `${e.id}: unbound, one of its hoard is among the three about two times in five (${not.any.toFixed(3)})`);
  }
});
