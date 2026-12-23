// DUCHESS-EIDOLON (docs/design/duchess-eidolon.md, docs/notes/duchess-eidolon.md): Duchess, the seventh Eidolon, behind `SEVENTH`. Off, the game has six and
// everything reads as it did. On: her call lifts every ailment, raises the hero longest down for no life, gives back a share of the health
// lost, and strikes harder the more the heroes had lost, up to a cap.
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, startBattle, stepBattle, type Battle, type BattleEvent, type Unit } from '../src/sim/battle';
import { burnFor, hasAil } from '../src/sim/ailments';
import { armEidolon, EFFECT, eidolonById, eidolonIds, EIDOLON_IDS, eidolons, lostShare, SEVENTH, STRIKE } from '../src/sim/eidolons';
import { carryMult, SHAPE, strikeShape } from '../src/sim/eidolonShapes';
import { orderEidolon, replayLog } from '../src/sim/orders';
import { fightLives, REVIVE_SAFE_MS } from '../src/sim/lives';
import { bindEidolon, boundOf, readEidolons, type HornMeta } from '../src/sim/warHorn';
import { chainById, chains, hiddenChain, CHAINS } from '../src/sim/eidolonChainData';
import { offeredChain } from '../src/sim/eidolonChains';
import { newMeta } from '../src/sim/meta';
import { fanNodes, FAN_NODE, FAN_HORN, glideTo, nodeLine, ringLayout } from '../src/hornFanRules';
import { DUCHESS, duchessGeo, duchessGrown, duchessPose, epicMoment, epicTimes, EPIC_USES } from '../src/eidolonEpicRules';
import { EYES, LOOKS, REACTIONS } from '../src/eidolonRules';
import { pageSheets } from '../src/eidolonWarmRules';

const seventh = (t: TestContext) => {
  SEVENTH.on = true;
  t.after(() => void (SEVENTH.on = true));
};
function arena(): Battle {
  const b = startBattle(3);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  return b;
}
const spawn = (b: Battle, def: string, u: number, v: number): Unit => addUnit(b, def, u, v, {});
function call(b: Battle, ticks = 3): BattleEvent[] {
  assert.ok(armEidolon(b, 'duchess'));
  assert.ok(orderEidolon(b, 'duchess'));
  const out: BattleEvent[] = [];
  for (let i = 0; i < ticks; i++) out.push(...stepBattle(b));
  return out;
}
const taken = (out: BattleEvent[], u: Unit): number => out.reduce((a, e) => a + (e.kind === 'hit' && e.eidolon && e.to === u.id ? e.dmg : 0), 0);
const fall = (b: Battle, u: Unit, at = b.t): void => {
  u.hp = 0;
  u.alive = false;
  u.diedAt = at;
};

test('off, there are six: she is no Eidolon, cannot be bound, armed or offered, and a save that names her drops her', (t) => {
  assert.equal(SEVENTH.on, true, 'on since 0.810.0');
  SEVENTH.on = false;
  t.after(() => void (SEVENTH.on = true));
  assert.deepEqual([...eidolonIds()], [...EIDOLON_IDS]);
  assert.equal(eidolonById('duchess'), undefined);
  const m: HornMeta = {};
  assert.equal(bindEidolon(m, 'duchess'), false);
  assert.equal(armEidolon(arena(), 'duchess'), false);
  assert.deepEqual(readEidolons({ horn: 5, bound: ['askel', 'duchess'] })?.bound, ['askel']);
  assert.equal(chains(), CHAINS);
  assert.equal(chainById('duchess'), undefined);
  assert.equal(offeredChain(newMeta(1)), undefined);
});

test('on, she is the seventh, bound and kept as the others are, and her chain is hidden until the six are bound', (t) => {
  seventh(t);
  assert.equal(eidolons().length, 7);
  const m: HornMeta = {};
  assert.ok(bindEidolon(m, 'duchess'));
  assert.deepEqual([...boundOf(m)], ['duchess']);
  assert.deepEqual(readEidolons({ horn: 5, bound: ['askel', 'duchess'] })?.bound, ['askel', 'duchess']);
  const c = chainById('duchess')!;
  assert.equal(chains().at(-1), c);
  assert.ok(hiddenChain(c, false) && !hiddenChain(c, true) && !hiddenChain(CHAINS[0], false));
});

test('her call takes the ailments off the heroes and gives back a share of what they lost, never past full', (t) => {
  seventh(t);
  const b = arena();
  const hurt = spawn(b, 'knight', 3, 9);
  const whole = spawn(b, 'archer', 4, 9);
  const boss = spawn(b, 'orcWarlord', 3, 1);
  boss.busyUntil = 1e9;
  hurt.hp = Math.round(hurt.maxHp * 0.2);
  const lost = hurt.maxHp - hurt.hp;
  burnFor(b, boss, hurt, 5000, 0.1);
  assert.ok(hasAil(hurt, 'burn', b.t));
  const out = call(b, 1);
  assert.ok(!hasAil(hurt, 'burn', b.t));
  assert.ok(out.some((e) => e.kind === 'heal' && e.to === hurt.id && e.amount === Math.round(lost * EFFECT.CARRY_HEAL)));
  assert.ok(whole.hp <= whole.maxHp);
  assert.equal(taken(out, boss), 0, 'the first tick is the carrying: no foe is struck yet');
  assert.ok(taken(stepBattle(b), boss) > 0, 'and on the next she runs');
});

test('the hero longest down stands up, one only, for no life and no rite, safe a moment', (t) => {
  seventh(t);
  const b = arena();
  b.lives = { ...fightLives(4), rite: true };
  spawn(b, 'knight', 3, 9);
  const first = spawn(b, 'cleric', 4, 9);
  const second = spawn(b, 'archer', 5, 9);
  spawn(b, 'orcWarlord', 3, 1);
  b.t = 3000;
  fall(b, second, 2500);
  fall(b, first, 1500);
  const out = call(b, 1);
  assert.ok(first.alive && !second.alive);
  assert.equal(first.hp, Math.round(first.maxHp * EFFECT.CARRY_RISE));
  assert.ok((first.safeUntil ?? 0) >= b.t - 100 + REVIVE_SAFE_MS - 100);
  assert.deepEqual([b.lives.left, b.lives.spent, b.lives.rite], [4, 0, true]);
  assert.ok(out.some((e) => e.kind === 'revive' && e.to === first.id));
  assert.ok(!out.some((e) => e.kind === 'life'), 'no life is told of');
});

test('the more the heroes had lost, the harder she strikes, up to a cap; the least is a plain strike', (t) => {
  seventh(t);
  assert.equal(carryMult(0), SHAPE.CARRY_LEAST);
  assert.equal(carryMult(SHAPE.CARRY_FULL), SHAPE.CARRY_MOST);
  assert.equal(carryMult(1), SHAPE.CARRY_MOST, 'hurt further wins nothing more');
  assert.ok(carryMult(0.3) > carryMult(0.1));
  assert.ok(STRIKE.BOSS * SHAPE.CARRY_MOST <= STRIKE.BOSS * EFFECT.MIGHT, 'at her hardest no harder on a last boss than Vaelkhar');
  const strike = (left: number): number => {
    const b = arena();
    const h = spawn(b, 'knight', 3, 9);
    const boss = spawn(b, 'orcWarlord', 3, 1);
    h.hp = Math.round(h.maxHp * left);
    return taken(call(b, 2), boss) / boss.maxHp;
  };
  assert.ok(Math.abs(strike(1) - STRIKE.BOSS * SHAPE.CARRY_LEAST) < 0.01);
  assert.ok(Math.abs(strike(0.2) - STRIKE.BOSS * SHAPE.CARRY_MOST) < 0.01);
});

test('a fallen hero counts as all its health lost; a summon counts for nothing', (t) => {
  seventh(t);
  const b = arena();
  const a = spawn(b, 'knight', 3, 9);
  assert.equal(lostShare(b), 0);
  const c = spawn(b, 'knight', 4, 9);
  c.maxHp = c.hp = a.maxHp;
  fall(b, c);
  assert.ok(Math.abs(lostShare(b) - 0.5) < 1e-9);
  const dog = spawn(b, 'duchess', 5, 9);
  dog.hp = 1;
  assert.ok(Math.abs(lostShare(b) - 0.5) < 1e-9);
});

test('her lane: the three columns with the most foes; a foe outside it is caught by her flanks', (t) => {
  seventh(t);
  const b = arena();
  spawn(b, 'knight', 3, 9);
  const inLane = [spawn(b, 'orcGrunt', 5, 1), spawn(b, 'orcGrunt', 6, 3), spawn(b, 'orcGrunt', 4, 2)];
  const out = spawn(b, 'orcGrunt', 0, 2);
  const s = strikeShape(b, 'duchess', undefined, 0);
  assert.equal(s.lane?.u, 5);
  assert.equal(s.hits[0].foes.length, 0);
  const mult = new Map(s.hits[1].foes.map((f) => [f.id, f.mult]));
  for (const f of inLane) assert.equal(mult.get(f.id), SHAPE.CARRY_LEAST);
  assert.equal(mult.get(out.id), SHAPE.CARRY_LEAST * SHAPE.LANE_OUT);
});

test('a called fight replays from its log; one armed and never called plays as one never armed', (t) => {
  seventh(t);
  const make = () => {
    const b = arena();
    spawn(b, 'knight', 3, 9);
    spawn(b, 'cleric', 4, 9);
    spawn(b, 'orcWarlord', 3, 2);
    return b;
  };
  const state = (b: Battle) => b.units.map((u) => [u.id, u.hp, u.u, u.v, u.alive]);
  const a = make();
  for (let i = 0; i < 30; i++) stepBattle(a);
  call(a, 40);
  const r = make();
  armEidolon(r, 'duchess');
  while (r.t < a.t) {
    replayLog(r, a.log ?? []);
    stepBattle(r);
  }
  assert.deepEqual(state(r), state(a));
  const armed = make();
  armEidolon(armed, 'duchess');
  const plain = make();
  for (let i = 0; i < 60; i++) (stepBattle(armed), stepBattle(plain));
  assert.deepEqual(state(armed), state(plain));
});

test('the horn’s fan holds seven, none over another or the horn, at the three phones', (t) => {
  seventh(t);
  const nodes = fanNodes(eidolonIds(), 'duchess');
  assert.equal(nodes.length, 7);
  assert.ok(nodeLine('duchess').length > 0 && nodeLine('duchess').length <= 34);
  for (const [w, h] of [[360, 780], [393, 852], [412, 915]]) {
    const c = glideTo(w, h);
    const at = ringLayout(7, c.x, c.y, w, h);
    at.forEach((p, i) => {
      assert.ok(p.x >= FAN_NODE.w / 2 && p.x <= w - FAN_NODE.w / 2 && p.y >= FAN_NODE.h / 2 && p.y <= h - FAN_NODE.h / 2);
      assert.ok(Math.abs(p.x - c.x) >= (FAN_NODE.w + FAN_HORN) / 2 || Math.abs(p.y - c.y) >= (FAN_NODE.h + FAN_HORN) / 2, `node ${i} clear of the horn`);
      for (const q of at.slice(i + 1)) assert.ok(Math.abs(p.x - q.x) >= FAN_NODE.w || Math.abs(p.y - q.y) >= FAN_NODE.h, `${w}: nodes clear`);
    });
  }
});

test('her call on the page: about ten seconds, two beats, small to great to small, and only sheets the game has', () => {
  const m = epicMoment('duchess', false)!;
  assert.ok(m.RESUME < 11000);
  assert.deepEqual([...epicTimes('duchess')!.hits], [DUCHESS.CARRY, DUCHESS.HIT]);
  assert.ok(DUCHESS.RUN < DUCHESS.HIT && DUCHESS.HIT < DUCHESS.OFF, 'the blow lands as she runs');
  for (const [W, H] of [[360, 780], [393, 852], [412, 915]]) {
    const g = duchessGeo({ x: 60, y: H * 0.6 }, { x: W - 60, y: H * 0.2 }, W, H);
    assert.ok(g.great > g.small * 4);
    assert.equal(duchessGrown(DUCHESS.CARRY, 5), 0);
    assert.ok(Math.abs(duchessGrown(DUCHESS.GROWN + 200, 5) - 1) < 1e-9);
    assert.ok(duchessPose(g, 5, DUCHESS.STAND + 50)!.goat === 1);
    const big = duchessPose(g, 5, DUCHESS.BLEAT)!;
    assert.ok(big.beast === 1 && Math.abs(big.size - g.great) < 1);
    const off = duchessPose(g, 5, DUCHESS.OFF - 1)!;
    assert.ok(off.x - off.size * 0.5 > W || off.y < 5, 'she is off the screen when she goes');
    const back = duchessPose(g, 5, DUCHESS.END - 400)!;
    assert.deepEqual([back.x, back.goat, back.beast], [g.stand.x, 1, 0]);
  }
  for (const n of EPIC_USES.duchess) assert.ok(pageSheets('duchess').some((u) => u.includes(`epic-${n}.webp`)));
  assert.ok(EYES.duchess && LOOKS.spirit && REACTIONS.spirit.length >= 3);
});
