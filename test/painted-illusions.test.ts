import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addUnit, startBattle } from '../src/sim/battle';
import { castSpell, MANA_MAX } from '../src/sim/spells';
import { blinkBend, blinkPose, miragePose, royalBlink } from '../src/render/illusionRules';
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

test('the arc ends on the two tiles, stays bounded on long hops and disappears', () => {
  for (const distance of [0, 16, 200, 1700]) {
    assert.equal(blinkBend(0, distance), 0);
    assert.equal(blinkBend(1, distance), 0);
    assert.ok(blinkBend(0.5, distance) <= 34);
  }
  const crossing = blinkPose(155, false);
  assert.ok(crossing.ribbon && crossing.head > crossing.tail && crossing.destination > 0);
  assert.equal(blinkPose(155, true).ribbon, 0);
  for (const still of [true, false]) {
    const end = blinkPose(820, still);
    assert.ok(end.done && !end.source && !end.destination && !end.ribbon);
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

test('mirrors split, break and clear in order, while reduced motion holds a still reflection', () => {
  const first = miragePose(200, 0, false);
  const third = miragePose(200, 2, false);
  assert.ok(first.mirror > third.mirror && first.ripple === third.ripple);
  assert.ok(first.split > 0 && third.split === 0);
  const breaking = miragePose(600, 0, false);
  assert.ok(!breaking.mirror && breaking.pieces > 0);
  const calm = miragePose(600, 2, true);
  assert.equal(calm.mirror, 1);
  assert.equal(calm.pieces + calm.split, 0);
  for (const still of [true, false]) {
    const last = miragePose(1190, 2, still);
    assert.ok(last.done && !last.mirror && !last.pieces && !last.ripple && !last.split);
  }
});
