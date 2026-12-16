// KING-FIRST 11, the spell passives' last phase (docs/notes/king-first-11.md; the table, docs/design/spell-passives.md): every spell of Stars
// and Death has its three passives, each its own way to play the spell, deterministically. The rules they share with the first two phases
// (the unlocks, the counting, the choice) are held by test/king-first-9.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, hurt, startBattle, stepBattle, type Battle, type Unit } from '../src/sim/battle';
import { castSpell, MANA_MAX, noMods, SPELLS, WARD_SPELLS, type SpellId } from '../src/sim/spells';
import { SCHOOLS, SCHOOL_IDS } from '../src/sim/schools';
import { chillFor, freezeFor, poisonFor } from '../src/sim/ailments';
import { PASSIVE_SCHOOLS, SPELL_PASSIVES, type PassiveN } from '../src/sim/spellPassives';
import { critOf } from '../src/sim/abilities';

const PHASE3 = (['moon_oracle', 'gilded_necromancer'] as const).flatMap((k) => SCHOOLS[k].spells);

test('Stars and Death: every spell has three passives, one line each; every school now has its passives', () => {
  for (const k of SCHOOL_IDS) assert.ok(PASSIVE_SCHOOLS.includes(k), k);
  for (const id of PHASE3) {
    const p = SPELL_PASSIVES[id];
    assert.ok(p && p.length === 3, id);
    for (const [name, text] of p!) assert.ok(text.length > 10 && text.length <= 120, `${id}: ${name}`);
  }
});

function arena(spell: SpellId, n: number): Battle {
  const b = startBattle(5);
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
  const foe = (u: number, v: number, hp = 900, kind = 'skeleton'): Unit => {
    const f = addUnit(b, kind, u, v);
    f.hp = f.maxHp = hp;
    return f;
  };
  const a = hero(3, 9);
  hero(4, 9, 0.4);
  hero(2, 10, 0.7);
  // (a fallen hero, and three fallen foes, two in the middle and one beside it: what Resurrect, Corpse Burst and Raise Dead read)
  const down = hero(4, 10);
  down.alive = false;
  down.hp = 0;
  foe(3, 8);
  const chilled = foe(3, 6);
  foe(4, 6, 1400);
  const sick = foe(2, 6, 900, 'orcGrunt');
  foe(3, 4);
  for (const [u, v] of [[2, 7], [4, 7], [5, 6]]) {
    const d = foe(u, v, 600, 'orcGrunt');
    d.alive = false;
    d.hp = 0;
  }
  chillFor(b, chilled, 4000, true, true);
  freezeFor(b, chilled, 3000, true);
  poisonFor(b, a, sick);
  return b;
}
/** Where each spell is cast in the arena. */
const TILE = (id: SpellId): [number, number] =>
  ['blink', 'mirage', 'wolves', 'armyOfDead', 'bonewall'].includes(id) ? [3, 7] : WARD_SPELLS.has(id) ? [3, 9] : [3, 6];
const sign = (b: Battle) => JSON.stringify({ u: b.units.map((x) => [x.id, x.def, x.alive, x.hp, x.u, x.v, x.charge, x.power, x.shield, x.taunt, x.rootUntil, x.stunUntil, x.hideUntil, x.charmUntil, x.pv, x.ail?.map((a) => a.kind)]), mana: [b.spells.mana, b.spells.spill], ready: b.spells.ready, walls: b.walls?.map((w) => [w.i, w.kind]) });
function play(spell: SpellId, n: number): { cast: boolean; after: string } {
  const b = arena(spell, n);
  const [u, v] = TILE(spell);
  const cast = castSpell(b, spell, u, v);
  const now = sign(b) + JSON.stringify(b.spells.events.map((e) => `${e.kind}:${'to' in e ? e.to : ''}:${'what' in e ? e.what : ''}`));
  // (long enough for the slowest to finish: a bone wall's eight seconds and what rises after)
  for (let i = 0; i < 100 && b.phase === 'fight'; i++) stepBattle(b);
  return { cast, after: now + sign(b) };
}

test('each of the sixty is cast, plays out without fault, the same every time, unlike the spell without it and unlike its siblings', () => {
  for (const id of PHASE3) {
    const plain = play(id, 0);
    assert.ok(plain.cast, `${SPELLS[id].name}: the plain spell casts in the arena`);
    const outs: string[] = [];
    for (const n of [1, 2, 3]) {
      const a = play(id, n);
      const name = SPELL_PASSIVES[id]![n - 1][0];
      assert.ok(a.cast, `${SPELLS[id].name}, ${name}: cast`);
      assert.equal(a.after, play(id, n).after, `${name}: the same every time`);
      assert.notEqual(a.after, plain.after, `${name}: changes the spell`);
      outs.push(a.after);
    }
    assert.equal(new Set(outs).size, 3, `${SPELLS[id].name}: its three differ`);
  }
});

const heroOf = (b: Battle, i: number) => b.units.filter((x) => x.side === 'hero' && x.alive)[i];
const foeAt = (b: Battle, u: number, v: number) => b.units.find((x) => x.side === 'foe' && x.alive && x.u === u && x.v === v)!;

test('Premonition: the next blow misses, once; Clear Sight: every blow a critical one; Pale Light: the foe\'s blows miss', () => {
  let b = arena('foresight', 1);
  castSpell(b, 'foresight', 3, 9);
  const h = heroOf(b, 0);
  const f = foeAt(b, 3, 8);
  const hp = h.hp;
  assert.equal(hurt(b, f, h, 40, false, false, [], 'blow'), false);
  assert.equal(h.hp, hp, 'missed');
  hurt(b, f, h, 40, false, false, [], 'blow');
  assert.ok(h.hp < hp, 'only the next');

  b = arena('foresight', 2);
  castSpell(b, 'foresight', 3, 9);
  assert.ok(critOf(b, heroOf(b, 0)).chance >= 1);
  for (let i = 0; i < 40; i++) stepBattle(b);
  assert.ok(critOf(b, heroOf(b, 0)).chance < 1, 'for 3s');

  b = arena('moonbeam', 2);
  castSpell(b, 'moonbeam', 3, 6);
  const x = foeAt(b, 4, 6);
  assert.equal(x.hp, 1400, 'no harm');
  assert.equal(hurt(b, x, heroOf(b, 0), 40, false, false, [], 'blow'), false);
});

test('Fast Forward ends every other cooldown; Borrowed Time fills the meters and holds the others back', () => {
  let b = arena('timeSlip', 2);
  b.spells.ready.heal = b.t + 9000;
  castSpell(b, 'timeSlip', 3, 9);
  assert.equal(b.spells.ready.heal, b.t);
  assert.ok(b.spells.ready.timeSlip > b.t, 'not its own');
  b = arena('timeSlip', 3);
  const was = heroOf(b, 0).charge;
  castSpell(b, 'timeSlip', 3, 9);
  assert.equal(heroOf(b, 0).charge, Math.min(100, was + 60));
  assert.equal(b.spells.ready.heal, b.t + 3000);
});

test('Marked for Death: twice the harm from every hero; Doom: the blow lands 6s later; Passing Mark passes on', () => {
  let b = arena('deathMark', 1);
  castSpell(b, 'deathMark', 3, 6);
  const x = foeAt(b, 4, 6);
  assert.equal(x.hp, 1400, 'no blow');
  hurt(b, heroOf(b, 0), x, 50, false, false, [], 'skill');
  const marked = 1400 - x.hp;
  const y = foeAt(b, 3, 4);
  const yhp = y.hp;
  hurt(b, heroOf(b, 0), y, 50, false, false, [], 'skill');
  assert.equal(marked, 2 * (yhp - y.hp));

  b = arena('deathMark', 3);
  castSpell(b, 'deathMark', 3, 6);
  const z = foeAt(b, 4, 6);
  const zhp = z.hp;
  for (let i = 0; i < 55; i++) stepBattle(b);
  const before = z.hp;
  for (let i = 0; i < 10; i++) stepBattle(b);
  assert.ok(z.hp < before - 150, 'the doom fell');
  assert.ok(zhp >= before, 'not before');

  b = arena('deathMark', 2);
  castSpell(b, 'deathMark', 3, 6);
  const m = foeAt(b, 4, 6);
  assert.ok(m.pv?.passMark);
  hurt(b, heroOf(b, 0), m, 5000, false, false, [], 'skill');
  assert.ok(b.units.some((u) => u.alive && u.side === 'foe' && u.pv?.passMark), 'passed on');
});

test('Last Rites: the hero rises whole and falls again 8s on; Soul Trade: the giver pays half its health', () => {
  let b = arena('resurrect', 2);
  castSpell(b, 'resurrect', 3, 9);
  const r = b.units.find((x) => x.side === 'hero' && x.u === 4 && x.v === 10)!;
  assert.ok(r.alive && r.hp === r.maxHp);
  b.lives = undefined;
  for (let i = 0; i < 82; i++) stepBattle(b);
  assert.equal(r.alive, false, 'fell again');

  b = arena('resurrect', 3);
  const g = b.units.filter((x) => x.side === 'hero' && x.alive).sort((p, q) => q.hp - p.hp || p.id - q.id)[0];
  const ghp = g.hp;
  castSpell(b, 'resurrect', 3, 9);
  const s = b.units.find((x) => x.side === 'hero' && x.u === 4 && x.v === 10)!;
  assert.equal(g.hp, ghp - Math.floor(ghp / 2));
  assert.equal(s.hp, Math.floor(ghp / 2));
});

test('Champion: the strongest fallen foe stands up as the king\'s own for 6s; Grasping Bones holds each crossing', () => {
  const b = arena('raisedead', 1);
  castSpell(b, 'raisedead', 3, 6);
  const c = b.units.find((x) => x.side === 'hero' && x.u === 2 && x.v === 7 && x.alive)!;
  assert.equal(c.look, 'hk_orc_grunt', 'in the fallen foe\'s shape');
  assert.equal(c.maxHp, 450, 'with three-quarters of its health');
  assert.equal(c.expires, b.t + 6000);
  for (let i = 0; i < 121; i++) stepBattle(b);
  assert.equal(c.alive, false, 'gone at its time');

  const g = arena('bonewall', 3);
  castSpell(g, 'bonewall', 3, 7);
  assert.equal(g.walls?.length ?? 0, 0, 'bars no one');
  const f = foeAt(g, 3, 8);
  f.v = 7;
  stepBattle(g);
  assert.ok(f.stunUntil && f.stunUntil > g.t, 'held');
});
