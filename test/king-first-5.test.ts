// KING-FIRST 5 (docs/notes/king-first-5.md; the owner-approved design, docs/design/king-first.md section 3): the other five schools (Ice,
// Storm, Thorns, Stars, Death) hold their ten, with 29 new spells, and every school has its passives and Key Passives.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, startBattle, type Battle, type Unit } from '../src/sim/battle';
import { castSpell, MANA_MAX, RIDERS, soundOf, SPELLS, STRIKES, type SpellId } from '../src/sim/spells';
import { SCHOOL_IDS, SCHOOLS, STARTING_SCHOOLS } from '../src/sim/schools';
import { lookOf, SPELL_LOOK } from '../src/sim/spellSounds';
import { KEYS, PASSIVES } from '../src/sim/kingTree';
import { hasAil, isFrozen } from '../src/sim/ailments';
import { chooseSpell } from '../src/sim/autoCast';

const OTHERS = SCHOOL_IDS.filter((k) => !STARTING_SCHOOLS.includes(k));
const NEW = (Object.keys(SPELL_LOOK) as SpellId[]).filter((id) => OTHERS.some((k) => SCHOOLS[k].spells.includes(id)));

function arena(): Battle {
  const b = startBattle(3);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  b.spells.mana = MANA_MAX;
  return b;
}
const still = (b: Battle) => {
  for (const x of b.units) x.busyUntil = 1e9;
};
const foe = (b: Battle, u: number, v: number, kind = 'skeleton', hp = 5000): Unit => {
  const f = addUnit(b, kind, u, v);
  f.side = 'foe';
  f.hp = f.maxHp = hp;
  return f;
};

test('the other five schools hold ten each, with 29 new spells: words, rider, borrowed look and sound; a Basic first and fourth, the Grand last', () => {
  assert.equal(NEW.length, 29);
  for (const k of OTHERS) {
    const s = SCHOOLS[k].spells;
    assert.equal(s.length, 10, k);
    assert.ok(SPELLS[s[0]].basic && SPELLS[s[3]].basic, `${k}: Basics at one and four`);
    assert.ok(SPELLS[s[9]].cost >= 7, `${k}: its Grand spell`);
  }
  for (const id of NEW) {
    assert.ok(SPELLS[id].text.length > 20 && RIDERS[id].length > 8, id);
    assert.ok(lookOf(id) !== id && soundOf(id) !== id, id);
  }
});

test('every school has six passives and two Key Passives', () => {
  for (const k of SCHOOL_IDS) {
    assert.equal(PASSIVES[k]?.length, 6, k);
    assert.equal(KEYS[k]?.length, 2, k);
  }
});

test('the strikes: a row, a column, the sturdiest in a 3x3, with their ailments', () => {
  assert.equal(STRIKES.comet?.shape, 'row');
  assert.equal(STRIKES.boneSpear?.shape, 'col');
  const b = arena();
  addUnit(b, 'knight', 3, 9);
  const a = foe(b, 1, 4);
  const c = foe(b, 6, 4);
  const off = foe(b, 3, 2);
  still(b);
  assert.ok(castSpell(b, 'comet', 3, 4));
  assert.ok(a.hp < 5000 && c.hp < 5000 && off.hp === 5000, 'the whole row, nothing else');
  assert.ok(castSpell(b, 'boneSpear', 3, 0));
  assert.ok(off.hp < 5000);
  const d = arena();
  addUnit(d, 'knight', 3, 9);
  const big = foe(d, 3, 4, 'knight', 6000);
  const small = foe(d, 4, 4, 'knight', 1000);
  still(d);
  assert.ok(castSpell(d, 'thornDart', 3, 4));
  assert.ok(big.hp < 6000 && small.hp === 1000 && hasAil(big, 'poison', d.t));
});

test('Absolute Zero freezes every foe; the Garden\'s Due strikes only the poisoned and the hexed; Wilt strips shields', () => {
  const b = arena();
  addUnit(b, 'knight', 3, 9);
  const f = foe(b, 1, 2, 'knight');
  const g = foe(b, 6, 3, 'knight');
  still(b);
  assert.ok(castSpell(b, 'absoluteZero', 0, 0));
  assert.ok(isFrozen(b, f) && isFrozen(b, g));
  const c = arena();
  addUnit(c, 'knight', 3, 9);
  const p = foe(c, 2, 4, 'knight');
  const q = foe(c, 5, 4, 'knight');
  still(c);
  assert.ok(castSpell(c, 'thornDart', 2, 4));
  const before = q.hp;
  const pBefore = p.hp;
  assert.ok(castSpell(c, 'gardensDue', 0, 0));
  assert.ok(p.hp < pBefore && q.hp === before);
  q.shield = { hp: 500, until: c.t + 5000 };
  c.spells.mana = MANA_MAX;
  assert.ok(castSpell(c, 'wilt', 5, 4));
  assert.equal(q.shield, undefined);
});

test('Gravity Well drags foes towards the tile; Time Slip moves cooldowns on and fills meters; Sea Spray shields and hastes', () => {
  const b = arena();
  addUnit(b, 'knight', 3, 9);
  const f = foe(b, 1, 4);
  still(b);
  b.units.find((x) => x.side === 'foe')!.busyUntil = 0;
  assert.ok(castSpell(b, 'gravityWell', 3, 4));
  // (dragged towards the middle, or it held its ground with a save: the toolkit's own rule for a drag)
  const kinds = b.spells.events.map((e) => e.kind);
  // (two tiles, so a save still leaves it dragged one)
  assert.ok(f.u > 1 || !!f.step || kinds.includes('shove' as never), `pulled (${kinds.join(', ')}; at ${f.u},${f.v})`);
  const c = arena();
  const h = addUnit(c, 'knight', 3, 9);
  foe(c, 3, 2);
  still(c);
  c.spells.ready.meteor = c.t + 9000;
  h.charge = 0;
  assert.ok(castSpell(c, 'timeSlip', 0, 0));
  assert.equal(c.spells.ready.meteor - c.t, 6000);
  assert.equal(h.charge, 30);
  c.spells.mana = MANA_MAX;
  assert.ok(castSpell(c, 'seaSpray', 0, 0));
  assert.ok(h.shield && h.hasteUntil! > c.t);
});

test('Corpse Burst bursts the fallen; the Army of the Dead raises three; the chooser knows the grand ones', () => {
  const b = arena();
  addUnit(b, 'knight', 3, 9);
  const dead = foe(b, 3, 4);
  dead.alive = false;
  const near = foe(b, 4, 4);
  still(b);
  assert.ok(castSpell(b, 'corpseBurst', 3, 4));
  assert.ok(near.hp < 5000);
  const n = b.units.length;
  b.spells.mana = MANA_MAX;
  assert.ok(castSpell(b, 'armyOfDead', 3, 7));
  assert.equal(b.units.length - n, 3);
  const c = arena();
  addUnit(c, 'knight', 3, 9);
  for (let i = 0; i < 5; i++) foe(c, i + 1, 7);
  still(c);
  assert.equal(chooseSpell(c, ['absoluteZero'])?.id, 'absoluteZero');
});
