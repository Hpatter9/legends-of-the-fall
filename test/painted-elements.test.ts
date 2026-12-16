import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addUnit, startBattle, type BattleEvent } from '../src/sim/battle';
import { tileAt } from '../src/sim/board';
import { castSpell, MANA_MAX } from '../src/sim/spells';
import { MOVE } from '../src/sim/toolkit/move';
import { galeLinks, galePose, quakePose } from '../src/render/elementRules';
import { bareBoard } from './bare';

function stage() {
  const b = bareBoard(startBattle(3));
  b.units = [];
  b.phase = 'fight';
  b.spells.mana = MANA_MAX;
  addUnit(b, 'samurai', 3, 8);
  return b;
}

test('only low-ground victims receive a fracture, including the extra level at rank three', () => {
  for (const rank of [1, 3]) {
    const b = stage();
    b.spells.ranks = { quake: rank };
    const ids = [0, 1, 2, 3].map(h => {
      tileAt(b.board, 2 + h, 4)!.h = h;
      return addUnit(b, 'skeleton', 2 + h, 4).id;
    });
    assert.ok(castSpell(b, 'quake', 3, 4));
    const hits = b.spells.events.flatMap(e => e.kind === 'spellfx' && e.id === 'quake' ? [e.to] : []);
    assert.deepEqual(hits, ids.slice(0, rank === 3 ? 3 : 2));
  }
});

test('Gale pairs contacts with actual slide lengths and times, even in reverse order', () => {
  const b = stage();
  const a = addUnit(b, 'skeleton', 3, 5), f = addUnit(b, 'skeleton', 4, 4);
  b.spells.ranks = { gale: 3 };
  assert.ok(castSpell(b, 'gale', 3, 5));
  const events = b.spells.events, links = galeLinks(events)!;
  assert.equal(links.claimed.size, 2);
  for (const target of [a, f]) {
    const contact = events.find(e => e.kind === 'spellfx' && e.to === target.id)!;
    const move = links.slides.get(contact)!;
    assert.ok(links.claimed.has(move));
    assert.equal(move.to, target.id);
    assert.equal(move.ms, MOVE.SLIDE_TILE_MS * move.path.length);
    assert.equal(move.ms, target.step!.ms);
    assert.deepEqual(move.path.at(-1), { u: target.u, v: target.v });
  }
});

test('no extra gust on a blocked target, a drag or a later skill shove', () => {
  const contact: BattleEvent = { kind: 'spellfx', id: 'gale', to: 3 };
  const move: BattleEvent = { kind: 'shove', to: 3, how: 'shove', path: [{ u: 2, v: 3 }], ms: 120 };
  assert.equal(galeLinks([move]), undefined);
  const start: BattleEvent[] = [{ kind: 'spell', id: 'gale', u: 2, v: 4 }, contact];
  for (const e of [
    { kind: 'slam', to: 3, at: { u: 2, v: 4 }, what: 'wall' },
    { kind: 'skill', by: 4, name: 'Knockback', ms: 400 },
    { kind: 'spell', id: 'heal', u: 2, v: 4 },
    { ...move, how: 'drag' },
  ] satisfies BattleEvent[]) {
    assert.equal(galeLinks([...start, e, move])!.claimed.size, 0);
  }
  const saved: BattleEvent = { kind: 'saved', what: 'shove', to: 3 };
  const links = galeLinks([...start, saved, move, { ...move }])!;
  assert.equal(links.claimed.size, 1);
  assert.equal(links.slides.get(contact), move);
});

test('the trail catches the crest, stationary versions stay still, and both finish fully faded', () => {
  for (const still of [false, true]) {
    const end = quakePose(1370, still);
    assert.ok(end.done && !end.crack && !end.burst);
    assert.equal(quakePose(65, still).spread === 1, still);
    for (const ms of [0, 120, 240, 360]) {
      const mid = galePose(ms / 2, ms, still);
      assert.equal(mid.head, still || !ms ? 1 : 0.5);
      assert.ok(mid.tail <= mid.head);
      const final = galePose(ms + 790, ms, still);
      assert.ok(final.done && final.tail === 1 && !final.curl && !final.ring);
    }
  }
});
