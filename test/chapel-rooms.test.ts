// DEPTH-BUILD (docs/notes/depth-build.md): the Chapel's rooms, the Vigil and Last Rites.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fight, hurt, stepBattle, type Battle, type BattleEvent } from '../src/sim/battle';
import { applyVigil, RITES } from '../src/sim/chapelRooms';
import { armyRun, noteFight, startStage } from '../src/sim/run';
import { newCastle } from '../src/sim/castle';
import { readOrders } from '../src/sim/march';
import { readyBattle } from './helpers';

test('a life raises the party with each Vigil choice: shielded, swift or cleansed (TEN-LIVES: a heart, before)', () => {
  for (const vigil of ['shielded', 'swift', 'cleansed'] as const) {
    const b = readyBattle(4, 'skeletons', { lives: 10, vigil });
    fight(b);
    const heroes = b.units.filter((u) => u.side === 'hero');
    for (const h of heroes) {
      h.alive = false;
      h.hp = 0;
      h.diedAt = b.t;
      h.ail = [{ kind: 'burn', until: 1e9, by: 0 } as never];
    }
    // (every hero down: they all rise at once, a life each, with the Vigil's gift)
    stepBattle(b);
    assert.ok(heroes.every((h) => h.alive));
    for (const h of heroes) {
      if (vigil === 'shielded') assert.equal(h.shield!.hp, Math.round(h.maxHp * RITES.SHIELD));
      if (vigil === 'swift') assert.equal(h.hasteUntil, b.t + RITES.HASTE_MS);
      void applyVigil;
      if (vigil === 'cleansed') assert.ok(!(h.ail ?? []).some((a) => a.kind === 'burn'));
    }
  }
  assert.deepEqual(readOrders({ vigil: 'swift' }), { vigil: 'swift' });
  assert.equal(readOrders({ vigil: 'sideways' }), undefined);
});

test('Last Rites: the first hero a life would raise costs no life, the next does', () => {
  const b = readyBattle(4, 'skeletons', { rites: true, lives: 10 });
  fight(b);
  const [a, c] = b.units.filter((u) => u.side === 'hero');
  const foe = b.units.find((u) => u.side === 'foe')!;
  const fellAndRose = (u: typeof a): Extract<BattleEvent, { kind: 'life' }> => {
    hurt(b, foe, u, u.hp + 999, true, false, []);
    assert.equal(u.alive, false);
    for (let n = 0; n < 60; n++) for (const e of stepBattle(b)) if (e.kind === 'life' && e.to.includes(u.id)) return e;
    throw new Error('never rose');
  };
  const first = fellAndRose(a);
  assert.equal(first.rite, a.id, 'the fight names the hero who cost none');
  assert.deepEqual([first.left, b.lives!.left, b.lives!.spent, b.lives!.rite], [10, 10, 0, false]);
  assert.equal(a.lifeRises, 1);
  const second = fellAndRose(c);
  assert.equal(second.rite, undefined);
  assert.equal(b.lives!.left, 9);
});

test('Last Rites over a whole party down: one of them costs none; with no life left it raises nobody', () => {
  const down = (b: Battle): void => b.units.filter((u) => u.side === 'hero').forEach((u) => ((u.alive = false), (u.hp = 0), (u.diedAt = b.t)));
  const b = readyBattle(4, 'skeletons', { rites: true, lives: 10 });
  fight(b);
  down(b);
  const e = stepBattle(b).find((x): x is Extract<BattleEvent, { kind: 'life' }> => x.kind === 'life')!;
  assert.equal(e.rite, e.to[0]);
  assert.equal(b.lives!.spent, e.to.length - 1);
  const none = readyBattle(4, 'skeletons', { rites: true, lives: 0 });
  fight(none);
  down(none);
  stepBattle(none);
  assert.equal(none.phase, 'lost');
});

test('Last Rites comes once a run, only with the Chapel at level 3, and plays the same every time', () => {
  const castle = { ...newCastle(), chapel: 3 };
  const r = armyRun(9, 'orcs', undefined, castle);
  const b = startStage(r);
  assert.equal(b.lives!.rite, true);
  assert.equal(startStage(armyRun(9, 'orcs', undefined, { ...newCastle(), chapel: 2 })).lives!.rite, undefined);
  b.lives!.rite = false;
  noteFight(r, b);
  assert.equal(r.ritesUsed, true);
  assert.equal(startStage(r).lives!.rite, undefined, 'spent for the run');
});
