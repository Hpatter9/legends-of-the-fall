// A run's gear since the lasting pieces went (KEPT-RELICS 5, `runGear.ts`): a run started now finds runes, each find drawing from its
// source's stream exactly what the simple gear drew (the slot), so the rest of the run draws as ever; a run saved before the runes finds
// simple gear from the same one draw; a save's cart is still read as it loads (the pay-back counts it). The runes' own rules are in
// `test/runes.test.ts`, the trophies' relic shards there too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dropGear } from '../src/sim/gear';
import { readCart } from '../src/sim/equipment';
import { startedMeta, type Meta } from '../src/sim/meta';
import { Rng } from '../src/sim/rng';
import { armyRun, newRun, recruit, type Run } from '../src/sim/run';
import { towerRun } from '../src/sim/modes';
import { findGear, findSlotGear, SOURCE, stow } from '../src/sim/runGear';

/** An army run with a knight and an archer on the field. */
function army(seed = 7, id = 'orcs'): Run {
  const run = armyRun(seed, id);
  recruit(run, 'knight');
  recruit(run, 'archer');
  run.squad = run.roster.map((h) => h.id);
  return run;
}

test('a new run of every mode finds runes; a find draws from its stream exactly what the simple gear drew', () => {
  for (const run of [newRun(1), armyRun(1, 'orcs'), towerRun(1, startedMeta(1))]) assert.ok(run.real && run.runes);
  for (let seed = 1; seed <= 60; seed++)
    for (const stage of [1, 9, 17, 30]) {
      const run = army(seed);
      const a = new Rng(seed * 31 + stage);
      const b = new Rng(seed * 31 + stage);
      const simple = dropGear(a, 5, stage, 1);
      const found = findGear(run, b, 5, stage, 1, SOURCE.boss);
      assert.equal(a.next(), b.next(), 'the stream is left where the simple gear left it');
      assert.equal(found.slot, simple.slot, 'the slot is the one drawn as before');
      assert.ok(found.rune, 'a rune');
      // (a find of a given slot draws nothing at all from the source's stream)
      const c = new Rng(seed);
      const d = new Rng(seed);
      findSlotGear(run, 6, 'armour', 2, stage, SOURCE.cart);
      assert.equal(c.next(), d.next());
    }
});

test('a run saved before the runes finds simple gear, from the same one draw, and keeps it in its pack', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const run = army(seed);
    delete run.runes;
    const a = new Rng(seed);
    const b = new Rng(seed);
    const simple = dropGear(a, 5, 9, 0);
    const found = findGear(run, b, 5, 9, 0, SOURCE.chest);
    assert.equal(a.next(), b.next());
    assert.deepEqual(found, simple);
    assert.equal(stow(run, found), undefined);
    assert.deepEqual(run.items, [simple]);
    assert.equal(findSlotGear(run, 6, 'armour', 2, 9, SOURCE.cart).hp, 0.16, 'a given slot and tier: a simple piece');
  }
});

test('an old save\'s meta reads without a cart; Meta.cart reads back sane', () => {
  assert.deepEqual(readCart(undefined), []);
  assert.deepEqual(readCart([{ base: 'ironSword', rarity: 2, level: 3, wear: 4 }, { base: 'nope', rarity: 1, level: 1 }]), [{ base: 'ironSword', rarity: 2, level: 3, wear: 4 }]);
  const m: Meta = startedMeta(1);
  assert.equal(m.cart, undefined);
});
