// The tavern's "upgrade ready" marks and its quick Upgrades list (TAVERN-RANKUP): what each hero can rise by now, the hop to the
// next one, and "Upgrade all", all through the rank and awakening rules' own functions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_RANK, RANK_SHARDS, startedMeta, type Meta } from '../src/sim/meta';
import { readyToRise } from '../src/sim/rankUp';
import { AWAKEN_COSTS, AWAKEN_SHARDS, awakenedOf } from '../src/sim/awaken';
import { AWAKEN_ORES, oreOf, oresOf } from '../src/sim/awakenMats';
import { ALL_HEROES } from '../src/sim/units';
import { nextUpgradeKind, upgradeOf, upgradeReady } from '../src/sim/upgradesReady';
import { awaken } from '../src/sim/awaken';
import { rankUp } from '../src/sim/rankUp';
import { existsSync, readFileSync } from 'node:fs';

const fresh = (): Meta => {
  const m = startedMeta(7);
  m.ranked = {};
  m.shards = {};
  return m;
};
/** Two owned heroes of one class (so they share its rift ore). */
const sameClass = (): [string, string] => {
  for (const a of ALL_HEROES)
    for (const b of ALL_HEROES) if (a !== b && oreOf(a) && oreOf(a) === oreOf(b)) return [a, b];
  throw new Error('no two heroes share a class');
};
/** A hero at the top rank with the shards for its first awakening. */
const atTop = (m: Meta, kind: string): void => {
  if (!m.unlocked.includes(kind)) m.unlocked.push(kind);
  m.shards[kind] = Math.max(RANK_SHARDS[MAX_RANK - 1], AWAKEN_SHARDS[0]) + AWAKEN_COSTS[0];
  m.ranked![kind] = MAX_RANK;
};

test('a hero with an earned rank is ready, with nothing used up; one with nothing earned is not', () => {
  const m = fresh();
  const [a, b] = m.unlocked;
  m.shards[a] = RANK_SHARDS[1];
  const u = upgradeOf(m, a)!;
  assert.equal(u.what, 'rank');
  assert.equal(u.to, 1);
  assert.ok(u.can && upgradeReady(m, a));
  assert.equal(upgradeOf(m, b), null);
  assert.equal(upgradeReady(m, b), false);
  // (the same answer as the Heroes tab's badge, for every hero)
  for (const k of ALL_HEROES) assert.equal(upgradeReady(m, k), readyToRise(m, k), k);
});

test('a hero not owned is never ready, however many shards it has', () => {
  const m = fresh();
  const out = ALL_HEROES.find((k) => !m.unlocked.includes(k))!;
  m.shards[out] = 99;
  assert.equal(upgradeOf(m, out), null);
});

test('an awakening short of its ores is listed but not ready; with the ores it is', () => {
  const m = fresh();
  const [a] = sameClass();
  atTop(m, a);
  const short = upgradeOf(m, a)!;
  assert.equal(short.what, 'awaken');
  assert.equal(short.can, false);
  assert.equal(upgradeReady(m, a), false);
  m.ores = { [short.ore]: AWAKEN_ORES[0] };
  const u = upgradeOf(m, a)!;
  assert.ok(u.can);
  assert.equal(u.oreCost, AWAKEN_ORES[0]);
  assert.equal(awaken(m, a), 1);
  assert.equal(awakenedOf(m, a), 1);
  assert.equal(oresOf(m, u.ore), 0);
});

test('the hop goes to the next hero with an upgrade ready, round the end, never to itself', () => {
  const m = fresh();
  const kinds = m.unlocked.slice(0, 4);
  m.shards[kinds[1]] = RANK_SHARDS[0];
  m.shards[kinds[3]] = RANK_SHARDS[0];
  assert.equal(nextUpgradeKind(m, kinds, kinds[0]), kinds[1]);
  assert.equal(nextUpgradeKind(m, kinds, kinds[1]), kinds[3]);
  assert.equal(nextUpgradeKind(m, kinds, kinds[3]), kinds[1], 'round from the end');
  rankUp(m, kinds[1]);
  assert.equal(nextUpgradeKind(m, kinds, kinds[3]), null, 'no other hero is ready');
});

test('HERO-FIELD 2: the quick Upgrades list is gone, with "Upgrade all" and "Auto all talents"; one hero at a time stays', () => {
  const list = readFileSync('src/rankUpList.ts', 'utf8');
  assert.doesNotMatch(list, /openUpgrades|upgradeAll|autoSpendAll|ulAll/);
  assert.doesNotMatch(readFileSync('src/sim/upgradesReady.ts', 'utf8'), /export function upgradeAll|planUpgradeAll|talentList|upgradeList/);
  assert.doesNotMatch(readFileSync('src/sim/talentAuto.ts', 'utf8'), /autoPlanAll|autoSpendAll/);
  assert.doesNotMatch(readFileSync('src/home.ts', 'utf8'), /openUpgrades/);
  // (a hero's own Rank up and its talents' Auto stay)
  assert.match(readFileSync('src/home.ts', 'utf8'), /openRankUp\(this\.meta, kind/);
  assert.match(readFileSync('src/talentView.ts', 'utf8'), /autoPlan\(/);
  assert.ok(existsSync('src/rankUpView.ts'));
});
