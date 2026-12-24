import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addUnit, startBattle } from '../src/sim/battle';
import { castSpell, MANA_MAX } from '../src/sim/spells';
import { royalBlink } from '../src/render/illusionRules';
import { bareBoard } from './bare';

function stage() {
  const b = bareBoard(startBattle(3));
  b.units = [];
  b.phase = 'fight';
  b.spells.mana = MANA_MAX;
  return b;
}

test('only the royal teleport is matched when a fighter also blinks in this tick', () => {
  for (const rank of [1, 3]) {
    const b = stage();
    const hero = addUnit(b, 'samurai', 4, 6);
    hero.hp = 1;
    addUnit(b, 'knight', 5, 6);
    b.spells.ranks = { blink: rank };
    assert.ok(castSpell(b, 'blink', 7, 5));
    const events = b.spells.events;
    const move = events.find(e => e.kind === 'blink');
    assert.ok(move && move.by === hero.id);
    assert.deepEqual(move.from, { u: 4, v: 6 });
    assert.deepEqual(move.to, { u: 7, v: 5 });
    assert.equal(hero.hideUntil, b.t + (rank === 3 ? 3000 : 1500));
    const mixed = [move, ...events, move];
    assert.deepEqual(mixed.map((_, i) => royalBlink(mixed, i)), [false, false, true, false, false]);
    assert.equal(royalBlink([events[0], move, { kind: 'spellfx', id: 'blink', to: -1 }], 1), false);
  }
});

test('Mirage sends one arrival to every decoy on its own free tile at both widths', () => {
  for (const rank of [1, 3]) {
    const b = stage();
    addUnit(b, 'wizard', 5, 5);
    b.spells.ranks = { mirage: rank };
    assert.ok(castSpell(b, 'mirage', 5, 5));
    const decoys = b.units.filter(u => u.def === 'decoy');
    assert.equal(decoys.length, rank === 3 ? 3 : 2);
    assert.equal(new Set(b.units.map(u => u.v * b.board.w + u.u)).size, b.units.length);
    assert.deepEqual(b.spells.events.filter(e => e.kind === 'spellfx'),
      decoys.map(u => ({ kind: 'spellfx', id: 'mirage', to: u.id })));
  }
});
