// KING-FIRST 9, the spell passives (docs/notes/king-first-9.md; the design, docs/design/spell-passives.md, the owner's ask): every spell of
// the three starting schools has three passives of its own, opened by the king's level and the spell's casts, one chosen per spell; each plays
// the spell its own way in the fight, deterministically.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, hurt, startBattle, stepBattle, type Battle, type Unit } from '../src/sim/battle';
import { castSpell, MANA_MAX, noMods, SPELLS, WARD_SPELLS, type SpellId } from '../src/sim/spells';
import { SCHOOLS, STARTING_SCHOOLS } from '../src/sim/schools';
import { burnFor } from '../src/sim/ailments';
import { newMeta, startedMeta } from '../src/sim/meta';
import { KING_AT, readKing } from '../src/sim/king';
import { chooseKing } from '../src/sim/kingsOwned';
import { learn, treeOf } from '../src/sim/kingTree';
import {
  castsOf, choosePassive, countCasts, passiveBlock, passiveNeed, passivesOf, PASSIVE_SCHOOLS, settleCasts, SPELL_PASSIVES, type PassiveN,
} from '../src/sim/spellPassives';

const STARTING = STARTING_SCHOOLS.flatMap((k) => SCHOOLS[k].spells);

/* -------------------------------------------------------------- the rules */

test('every spell of the three starting schools has three passives, each named once in the game and told in one line', () => {
  // (the starting three first; KING-FIRST 10 added Ice, Storm and Thorns: test/king-first-10.test.ts)
  for (const k of STARTING_SCHOOLS) assert.ok(PASSIVE_SCHOOLS.includes(k), k);
  const names = new Set<string>();
  for (const id of STARTING) {
    const p = SPELL_PASSIVES[id];
    assert.ok(p && p.length === 3, id);
    for (const [name, text] of p!) {
      assert.ok(!names.has(name), `${name} twice`);
      names.add(name);
      assert.ok(text.length > 10 && text.length <= 120 && !text.includes('\n'), `${id}: ${name}`);
    }
  }
  assert.equal(names.size, 90);
});

test('a passive asks for the king\'s level over the spell\'s learn level and its casts, by its kind; the cap holds', () => {
  // (Shield Bash: a basic learnt at level 1; Shield: a core spell at 1; Meteor Shower: the grand spell, learnt at 26)
  assert.deepEqual(passiveNeed('shieldBash', 1), { level: 4, casts: 40 });
  assert.deepEqual(passiveNeed('shieldBash', 3), { level: 11, casts: 240 });
  assert.deepEqual(passiveNeed('shield', 2), { level: 7, casts: 75 });
  assert.deepEqual(passiveNeed('starfall', 1), { level: 29, casts: 8 });
  assert.deepEqual(passiveNeed('starfall', 3), { level: 30, casts: 48 });
});

test('the casts are counted from the wave\'s log, a passive opens and is chosen, shown with its progress until then', () => {
  const m = newMeta(4);
  chooseKing(m, 'iron_stag');
  settleCasts(m);
  m.king!.xp = KING_AT[5];
  assert.equal(passiveBlock(m, 'shieldBash', 1), 'King level 4 · 0/40 casts');
  countCasts(m, [...Array(39)].map(() => ({ kind: 'spell', id: 'shieldBash' })).concat([{ kind: 'decree' } as never, { kind: 'ult' } as never]));
  assert.equal(castsOf(m, 'shieldBash'), 39);
  assert.equal(passiveBlock(m, 'shieldBash', 1), 'King level 4 · 39/40 casts');
  assert.equal(choosePassive(m, 'iron_stag', 'shieldBash', 1), false);
  countCasts(m, [{ kind: 'spell', id: 'shieldBash' }]);
  assert.equal(passiveBlock(m, 'shieldBash', 1), null);
  assert.equal(choosePassive(m, 'iron_stag', 'shieldBash', 2), false, 'the second still shut');
  assert.equal(choosePassive(m, 'iron_stag', 'shieldBash', 1), true);
  assert.deepEqual(passivesOf(m, 'iron_stag'), { shieldBash: 1 });
  // (none chosen: the spell as ever)
  assert.equal(choosePassive(m, 'iron_stag', 'shieldBash', 0), true);
  assert.deepEqual(passivesOf(m, 'iron_stag'), {});
  // (a spell not learnt has none)
  assert.equal(choosePassive(m, 'iron_stag', 'rally', 1), false);
});

test('a save from before is credited the first passive\'s casts for each spell it knows, once; a new save is not; all kept through a save', () => {
  const old = startedMeta(6);
  old.king!.xp = KING_AT[12];
  delete old.king!.pcasts;
  const t = treeOf(old, 'iron_stag');
  const known = Object.keys(t.nodes) as SpellId[];
  assert.ok(known.length >= 2);
  settleCasts(old);
  for (const id of known) assert.equal(castsOf(old, id), passiveNeed(id, 1).casts, id);
  countCasts(old, [{ kind: 'spell', id: known[0] }]);
  settleCasts(old);
  assert.equal(castsOf(old, known[0]), passiveNeed(known[0], 1).casts + 1, 'once');
  assert.equal(choosePassive(old, 'iron_stag', known[0], 1), true);
  const back = readKing(JSON.parse(JSON.stringify(old.king)))!;
  assert.equal(back.casts![known[0]], castsOf(old, known[0]));
  assert.equal(back.pcasts, true);
  assert.equal(back.trees!.iron_stag!.nodes[known[0]]!.p, 1);
  // (a bad record is dropped)
  assert.equal(readKing({ xp: 1, casts: { shieldBash: -3, nope: 9 } })!.casts, undefined);
  const fresh = newMeta(7);
  chooseKing(fresh, 'ash_empress');
  settleCasts(fresh);
  assert.equal(castsOf(fresh, 'ember'), 0);
  void learn;
});

/* -------------------------------------------------------------- the fight */

function arena(spell: SpellId, n: number): Battle {
  const b = startBattle(3);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  b.spells.mana = MANA_MAX;
  b.spells.kingFx = { ranks: {}, enh: {}, mods: noMods(), ...(n ? { pass: { [spell]: n as PassiveN } } : {}) };
  const hero = (u: number, v: number, share = 1): Unit => {
    const h = addUnit(b, 'knight', u, v);
    h.hp = Math.max(1, Math.round(h.maxHp * share));
    return h;
  };
  const foe = (u: number, v: number, hp = 900): Unit => {
    const f = addUnit(b, 'skeleton', u, v);
    f.hp = f.maxHp = hp;
    return f;
  };
  hero(3, 9);
  const sore = hero(4, 9, 0.4);
  hero(2, 10, 0.7);
  const down = hero(5, 10);
  down.hp = 0;
  down.alive = false;
  foe(3, 8);
  foe(3, 6);
  foe(4, 6, 1400);
  const f = foe(2, 5);
  burnFor(b, b.units[0], f);
  foe(3, 4);
  // (a hero carrying an ailment, for the cleansing spells)
  burnFor(b, f, sore);
  return b;
}
/** Where each spell is cast in the arena. */
const TILE = (id: SpellId): [number, number] =>
  id === 'phoenix' ? [5, 10] : id === 'lance' ? [4, 6] : id === 'flameLeap' ? [3, 7] : WARD_SPELLS.has(id) || ['heal', 'hearthfire', 'heatHaze', 'cleanse', 'radiance'].includes(id) ? [3, 9] : [3, 6];
const sign = (b: Battle) => JSON.stringify({ u: b.units.map((x) => [x.id, x.alive, x.hp, x.u, x.v, x.charge, x.power, x.shield, x.taunt, x.rootUntil, x.pv]), mana: b.spells.mana });
function play(spell: SpellId, n: number): { cast: boolean; after: string } {
  const b = arena(spell, n);
  const [u, v] = TILE(spell);
  const cast = castSpell(b, spell, u, v);
  for (let i = 0; i < 80 && b.phase === 'fight'; i++) stepBattle(b);
  return { cast, after: sign(b) };
}

test('each of the ninety passives is cast, plays out without fault, the same every time, and differently from the spell without it', () => {
  for (const id of STARTING) {
    const plain = play(id, 0);
    for (const n of [1, 2, 3]) {
      const a = play(id, n);
      const again = play(id, n);
      const name = SPELL_PASSIVES[id]![n - 1][0];
      assert.ok(a.cast, `${SPELLS[id].name}, ${name}: cast`);
      assert.equal(a.after, again.after, `${name}: the same every time`);
      assert.notEqual(a.after, plain.after, `${name}: changes the spell`);
    }
  }
});

test('the passives of one spell differ from each other', () => {
  for (const id of STARTING) {
    const outs = [1, 2, 3].map((n) => play(id, n).after);
    assert.equal(new Set(outs).size, 3, SPELLS[id].name);
  }
});

/* -------------------------------------------------------------- a few by hand */

const heroOf = (b: Battle, i: number) => b.units.filter((x) => x.side === 'hero')[i];
const foeAt = (b: Battle, u: number, v: number) => b.units.find((x) => x.side === 'foe' && x.u === u && x.v === v)!;

test('Shatter Guard: a broken shield bursts on the foes beside the hero', () => {
  const b = arena('shield', 1);
  castSpell(b, 'shield', 3, 9);
  const h = heroOf(b, 0);
  const f = foeAt(b, 3, 8);
  const hp = f.hp;
  assert.ok(h.shield?.burst);
  h.shield!.hp = 1;
  // (the foe's own blow breaks it)
  hurt(b, f, h, 50, false, false, []);
  assert.equal(h.shield, undefined);
  assert.ok(f.hp < hp, 'the burst struck it');
});

test('Rolling Rally passes to the hero who lands a killing blow', () => {
  const b = arena('rally', 3);
  castSpell(b, 'rally', 3, 9);
  const first = heroOf(b, 0);
  assert.ok(first.rallyUntil);
  const other = heroOf(b, 1);
  const f = foeAt(b, 3, 8);
  f.hp = 1;
  hurt(b, other, f, 10, false, false, []);
  assert.equal(first.rallyUntil, undefined, 'taken from the first');
  assert.ok(other.rallyUntil && other.rallyMult === 1.4, 'given to the killer');
});

test('Phoenix Bond holds a hero up once; Smoke makes every other blow of a foe miss; Second Wind heals half the harm at its end', () => {
  let b = arena('phoenix', 1);
  castSpell(b, 'phoenix', 3, 9);
  // (bound to the most wounded hero in the 3x3)
  const h = b.units.find((x) => x.pv?.bond)!;
  assert.equal(h, heroOf(b, 1));
  hurt(b, foeAt(b, 3, 8), h, 99999, false, false, []);
  assert.ok(h.alive && h.hp === Math.round(h.maxHp / 2));
  hurt(b, foeAt(b, 3, 8), h, 99999, false, false, []);
  assert.equal(h.alive, false, 'once');

  b = arena('cinders', 2);
  castSpell(b, 'cinders', 3, 8);
  const f = foeAt(b, 3, 8);
  const t = heroOf(b, 0);
  const lands = [0, 1, 2, 3].map(() => hurt(b, f, t, 10, false, false, [], 'blow'));
  assert.deepEqual(lands, [true, false, true, false]);

  b = arena('unbroken', 2);
  castSpell(b, 'unbroken', 3, 9);
  const w = heroOf(b, 0);
  hurt(b, foeAt(b, 3, 8), w, 99999, false, false, []);
  assert.equal(w.hp, 1, 'held at one');
  for (let i = 0; i < 32; i++) stepBattle(b);
  assert.ok(w.hp > 100, 'half the harm back');
});
