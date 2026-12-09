import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readyBattle } from './helpers';
import { addUnit, defenceOf } from '../src/sim/battle';
import { heroRank, startedMeta } from '../src/sim/meta';
import { levelOfKind } from '../src/sim/levels';
import { boostOf } from '../src/sim/run';
import { heroFigures } from '../src/sim/power';
import { fightFigures } from '../src/sim/rankStep';
import { heroStats } from '../src/sim/talents';
import { autoSpend } from '../src/sim/talentAuto';
import { UNITS } from '../src/sim/units';

// The hero sheet's Overview shows Health, Attack and Armour (TACTICS-OVERVIEW): they must be the fight's own, what the hero brings beyond
// its stats included (its talents here; its gear too, until KEPT-RELICS took the gear away).
const learned = () => {
  const m = startedMeta(3);
  m.unlocked = [...new Set([...m.unlocked, 'knight'])];
  m.xp.knight = 40000;
  autoSpend(m, 'knight');
  return m;
};

test('the Overview\'s health, attack and armour are what a placed hero fights with, its talents included', () => {
  const m = learned();
  const eq = heroStats(m, 'knight');
  assert.ok(eq, 'the talents add something');
  const fig = heroFigures(m, 'knight');
  // (placed as the page places a roster hero: `boostOf` at grade 1, its rank, level and kit)
  const b = readyBattle(5);
  const u = addUnit(b, 'knight', 0, b.board.d - 1, boostOf({ id: 1, kind: 'knight', grade: 1 } as never, heroRank(m, 'knight'), levelOfKind(m, 'knight'), eq));
  assert.equal(fig.hp, u.maxHp);
  assert.equal(fig.atk, Math.round(UNITS.knight.atk * (u.power ?? 1)));
  assert.equal(fig.def, defenceOf(u));
});

test('with nothing beyond its stats the Overview\'s figures are the bare hero\'s', () => {
  const plain = startedMeta(3);
  plain.xp.knight = 40000;
  assert.deepEqual(heroFigures(plain, 'knight'), { ...fightFigures('knight', levelOfKind(plain, 'knight'), heroRank(plain, 'knight'), heroStats(plain, 'knight')?.scores), def: UNITS.knight.def });
});
