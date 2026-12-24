// ORACLE-STILL (docs/notes/decrees-gone.md): the first Renewal of a fight also freezes every foe for 3 s, whichever way its passive plays it; a boss
// is held by the freeze's own shorter rule; the next Renewal freezes none.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, startBattle } from '../src/sim/battle';
import { freezeFor, hasAil } from '../src/sim/ailments';
import { castSpell, MANA_MAX, noMods, RENEWAL_FREEZE_MS, SPELLS } from '../src/sim/spells';
import { spellCard } from '../src/sim/spellStats';
import { aimPlan } from '../src/spellAimRules';

function arena(pass?: 1 | 2 | 3) {
  const b = startBattle(3);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  if (pass) b.spells.kingFx = { ranks: {}, enh: {}, mods: noMods(), pass: { renewal: pass } };
  const hero = addUnit(b, 'knight', 3, 9);
  hero.hp = 10;
  const foes = [addUnit(b, 'orcGrunt', 3, 6), addUnit(b, 'orcGrunt', 7, 1)];
  const boss = addUnit(b, 'orcGrunt', 4, 2);
  boss.size = 2;
  return { b, hero, foes, boss };
}
const renew = (b: ReturnType<typeof arena>['b']) => {
  b.spells.mana = MANA_MAX;
  b.spells.ready.renewal = 0;
  return castSpell(b, 'renewal', 3, 9);
};

test('the first Renewal of a fight freezes every foe for 3 s, near or far, and the second none', () => {
  for (const pass of [undefined, 1, 2, 3] as const) {
    const { b, foes, hero } = arena(pass);
    assert.ok(renew(b));
    for (const f of foes) {
      assert.ok(hasAil(f, 'freeze', b.t), `passive ${pass}`);
      assert.equal(f.stunUntil! - b.t, RENEWAL_FREEZE_MS);
    }
    assert.ok(!hasAil(hero, 'freeze', b.t));
    const late = addUnit(b, 'orcGrunt', 1, 1);
    assert.ok(renew(b));
    assert.ok(!hasAil(late, 'freeze', b.t), 'once a fight');
  }
});

test('a boss is held only as long as any freeze of that length holds it', () => {
  const { b, boss } = arena();
  const other = arena();
  freezeFor(other.b, other.boss, RENEWAL_FREEZE_MS, true);
  assert.ok(renew(b));
  assert.equal(boss.stunUntil, other.boss.stunUntil);
  assert.ok((boss.stunUntil ?? b.t) - b.t < RENEWAL_FREEZE_MS, 'shorter than the others');
});

test('its words, its card and the aim tell it', () => {
  assert.match(SPELLS.renewal.text, new RegExp(`The first each fight also freezes every foe for ${RENEWAL_FREEZE_MS / 1000}s$`));
  assert.ok(spellCard({ ranks: {}, enh: {}, mods: noMods() }, 'renewal').lines.some((l) => l.label === 'First freezes' && l.value === RENEWAL_FREEZE_MS));
  const { b, foes } = arena();
  const marked = () => aimPlan(b, 'renewal', 3, 9).hits.filter((h) => foes.some((f) => f.id === h.id)).length;
  assert.equal(marked(), 2);
  renew(b);
  assert.equal(marked(), 0);
});
