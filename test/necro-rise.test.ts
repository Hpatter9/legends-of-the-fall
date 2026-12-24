// NECRO-RISE (docs/notes/decrees-gone.md): the Gilded Necromancer's Drain Life raises one fallen hero a fight, for no life, in place of what his
// Decree did: whichever way its passive plays it, never twice, and not spent while every hero stands.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, startBattle, type Battle, type Unit } from '../src/sim/battle';
import { castSpell, DRAIN_RISE, MANA_MAX, noMods, SPELLS } from '../src/sim/spells';
import { chooseSpell } from '../src/sim/autoCast';
import { spellCard } from '../src/sim/spellStats';

function arena(pass?: 1 | 2 | 3): { b: Battle; hero: Unit; foe: Unit; down: Unit[] } {
  const b = startBattle(3);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  if (pass) b.spells.kingFx = { ranks: {}, enh: {}, mods: noMods(), pass: { drain: pass } };
  const hero = addUnit(b, 'knight', 3, 7);
  const foe = addUnit(b, 'orcGrunt', 3, 6);
  foe.hp = foe.maxHp = 1e6;
  const down = [addUnit(b, 'knight', 1, 8), addUnit(b, 'knight', 5, 8)];
  return { b, hero, foe, down };
}
const fell = (u: Unit, at: number) => Object.assign(u, { alive: false, hp: 0, diedAt: at });
const drain = (b: Battle) => {
  b.spells.mana = MANA_MAX;
  b.spells.ready.drain = 0;
  return castSpell(b, 'drain', 3, 6);
};

test('Drain Life raises the hero longest down once a fight, at its share of health, whatever its passive', () => {
  for (const pass of [undefined, 1, 2, 3] as const) {
    const { b, down } = arena(pass);
    assert.ok(drain(b));
    assert.ok(!b.spells.drainRose, 'every hero standing: not spent');
    fell(down[0], 200);
    fell(down[1], 100);
    assert.ok(drain(b));
    assert.deepEqual(down.map((u) => u.alive), [false, true], `passive ${pass}`);
    assert.equal(down[1].hp, Math.round(down[1].maxHp * DRAIN_RISE));
    assert.ok(drain(b));
    assert.equal(down[0].alive, false, 'and no second');
  }
});

test('it spends no life, its words and card tell it, and the chooser wants it for a fallen hero', () => {
  const { b, down } = arena();
  b.lives = { left: 4, spent: 0 } as Battle['lives'];
  assert.equal(chooseSpell(Object.assign(b, { spells: { ...b.spells, mana: MANA_MAX } }), ['drain']), undefined, 'nobody hurt, nobody down');
  fell(down[0], 0);
  assert.equal(chooseSpell(b, ['drain'])?.id, 'drain');
  assert.ok(drain(b));
  assert.ok(down[0].alive);
  assert.equal(b.lives!.left, 4);
  assert.match(SPELLS.drain.text, /Once a fight it also raises a fallen hero$/);
  assert.equal(spellCard({ ranks: {}, enh: {}, mods: noMods() }, 'drain').lines.find((l) => l.label === 'Raises with')!.value, DRAIN_RISE);
});
