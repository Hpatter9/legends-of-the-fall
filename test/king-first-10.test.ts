// KING-FIRST 10, the spell passives' second phase (docs/notes/king-first-10.md; the table, docs/design/spell-passives.md): every spell of Ice,
// Storm and Thorns has its three passives, each its own way to play the spell, deterministically. The rules they share with the first phase
// (the unlocks, the counting, the choice) are held by test/king-first-9.test.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, defOf, hurt, startBattle, stepBattle, type Battle, type Unit } from '../src/sim/battle';
import { castSpell, MANA_MAX, noMods, SPELL_IDS, SPELLS, TREE_RANK_MAX, WARD_SPELLS, type SpellId } from '../src/sim/spells';
import { spellCard, statDefs } from '../src/sim/spellStats';
import { SCHOOLS } from '../src/sim/schools';
import { burnFor, chillFor, freezeFor, hasAil, poisonFor, shockFor } from '../src/sim/ailments';
import { PASSIVE_SCHOOLS, SPELL_PASSIVES, type PassiveN } from '../src/sim/spellPassives';

const PHASE2 = (['frost_witch', 'storm_corsair', 'rose_duchess'] as const).flatMap((k) => SCHOOLS[k].spells);

test('Ice, Storm and Thorns: every spell has three passives, named once in the game, one line each', () => {
  for (const k of ['frost_witch', 'storm_corsair', 'rose_duchess'] as const) assert.ok(PASSIVE_SCHOOLS.includes(k), k);
  const all = new Set<string>();
  let n = 0;
  for (const p of Object.values(SPELL_PASSIVES)) for (const [name] of p!) (all.add(name), n++);
  assert.equal(all.size, n, 'no name twice in the game');
  for (const id of PHASE2) {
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
  const sore = hero(4, 9, 0.4);
  hero(2, 10, 0.7);
  foe(3, 8);
  const chilled = foe(3, 6);
  const sturdy = foe(4, 6, 1400);
  // (a living foe, who can be poisoned and bleed: the skeletons cannot)
  const sick = foe(2, 6, 900, 'orcGrunt');
  foe(3, 4);
  // (what these schools read: a chilled foe, a shocked one, a poisoned one, a shielded one, a burning hero)
  chillFor(b, chilled, 4000, true, true);
  freezeFor(b, chilled, 3000, true);
  shockFor(b, a, sturdy);
  poisonFor(b, a, sick);
  sturdy.shield = { hp: 300, until: 1e9 };
  burnFor(b, chilled, sore);
  return b;
}
/** Where each spell is cast in the arena. */
const TILE = (id: SpellId): [number, number] =>
  id === 'icewall' ? [3, 7] : WARD_SPELLS.has(id) || ['mendingFrost', 'rosewater', 'squall', 'frostArmour', 'thornMantle', 'seaSpray'].includes(id) ? [3, 9] : [3, 6];
const sign = (b: Battle) => JSON.stringify({ u: b.units.map((x) => [x.id, x.alive, x.hp, x.u, x.v, x.charge, x.power, x.shield, x.taunt, x.rootUntil, x.stunUntil, x.healMult, x.pv, x.ail?.map((a) => a.kind)]), mana: b.spells.mana, walls: b.walls?.map((w) => [w.i, w.kind]) });
function play(spell: SpellId, n: number): { cast: boolean; after: string } {
  const b = arena(spell, n);
  const [u, v] = TILE(spell);
  const cast = castSpell(b, spell, u, v);
  // (the moment after the cast and the fight played on: a silence or a hold shows at once and is gone later)
  const now = sign(b) + JSON.stringify(b.spells.events.map((e) => `${e.kind}:${'to' in e ? e.to : ''}:${'what' in e ? e.what : ''}`));
  for (let i = 0; i < 80 && b.phase === 'fight'; i++) stepBattle(b);
  return { cast, after: now + sign(b) };
}

test('each of the ninety is cast, plays out without fault, the same every time, unlike the spell without it and unlike its siblings', () => {
  for (const id of PHASE2) {
    const plain = play(id, 0);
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

const heroOf = (b: Battle, i: number) => b.units.filter((x) => x.side === 'hero')[i];
const foeAt = (b: Battle, u: number, v: number) => b.units.find((x) => x.side === 'foe' && x.u === u && x.v === v)!;

test('Cold Snap: the foe\'s next blow never lands; Brittle: the next blow taken is three times as heavy', () => {
  let b = arena('iceShard', 3);
  castSpell(b, 'iceShard', 4, 6);
  const f = foeAt(b, 4, 6);
  assert.equal(hurt(b, f, heroOf(b, 0), 50, false, false, [], 'blow'), false);
  assert.equal(hurt(b, f, heroOf(b, 0), 50, false, false, [], 'blow'), true, 'only the next');

  b = arena('shatter', 2);
  castSpell(b, 'shatter', 3, 6);
  // (not the frozen one: a freeze adds its own)
  const x = foeAt(b, 2, 6);
  const hp = x.hp;
  hurt(b, heroOf(b, 0), x, 20, false, false, [], 'skill');
  const first = hp - x.hp;
  const hp2 = x.hp;
  hurt(b, heroOf(b, 0), x, 20, false, false, [], 'skill');
  // (three times the next blow's harm, whatever its armour takes off; once)
  assert.equal(first, 3 * (hp2 - x.hp));
});

test('Static Charge: the hero\'s next three blows shock; Folly: every third blow of a hexed foe strikes its fellow', () => {
  let b = arena('spark', 3);
  castSpell(b, 'spark', 3, 9);
  const h = heroOf(b, 0);
  const f = foeAt(b, 3, 8);
  for (let i = 0; i < 4; i++) hurt(b, h, f, 1, false, false, [], 'blow');
  assert.equal(h.pv?.charged, 0);
  assert.ok(hasAil(f, 'shock', b.t));

  b = arena('hex', 1);
  castSpell(b, 'hex', 3, 6);
  const hexed = foeAt(b, 3, 6);
  const fellow = foeAt(b, 4, 6);
  // (its nearest fellow carries a shield: the blow is soaked there)
  const before = fellow.hp + (fellow.shield?.hp ?? 0);
  const lands = [0, 1, 2].map(() => hurt(b, hexed, heroOf(b, 0), 30, false, false, [], 'blow'));
  assert.deepEqual(lands, [true, true, false]);
  assert.ok(fellow.hp + (fellow.shield?.hp ?? 0) < before, 'the third struck its fellow');
});

test('Hidden Trap springs on the first foe to step in, holding every foe on it, and only once; Overdrive is twice as fast, then slowed', () => {
  const b = arena('snare', 2);
  // (a foe already standing on it when it is laid does not spring it, but is held when another does; OWNER-LIST C: it lies on the
  // snare's lance, the tapped tile and the three up the column from it)
  const g = foeAt(b, 2, 6);
  [g.u, g.v] = [3, 1];
  castSpell(b, 'snare', 3, 2);
  const f = foeAt(b, 3, 4);
  // (both kept from walking off on their own, so only the step in counts: the lance is one column, and they would go round)
  g.rootUntil = f.rootUntil = 1e9;
  assert.equal(f.stunUntil, undefined);
  stepBattle(b);
  assert.equal(g.stunUntil, undefined, 'not by standing');
  [f.u, f.v] = [3, 2];
  stepBattle(b);
  assert.ok(f.stunUntil && f.stunUntil > b.t, 'held');
  assert.ok(g.stunUntil && g.stunUntil > b.t, 'every foe on it held');
  assert.equal(b.spells.pv!.zones.length, 0, 'spent');

  const c = arena('haste', 1);
  castSpell(c, 'haste', 3, 9);
  const h = heroOf(c, 0);
  assert.ok(h.pv?.over);
  for (let i = 0; i < 42; i++) stepBattle(c);
  assert.ok(h.slowUntil && h.slowUntil > c.t, 'slowed after');
});

// ---------------------------------------------------------------- the spell card's numbers (src/sim/spellStats.ts)

/** A quiet arena for one cast at a rank: one hero at (3, 9) at a third of its health, one sturdy foe at (3, 6), and the tree's rank. */
function quiet(id: SpellId, rank: number, mods = noMods()): { b: Battle; h: Unit; f: Unit } {
  const b = startBattle(5);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  b.spells.mana = MANA_MAX;
  b.spells.kingFx = { ranks: { [id]: rank }, enh: {}, mods };
  const h = addUnit(b, 'knight', 3, 9);
  h.hp = Math.round(h.maxHp / 3);
  const f = addUnit(b, 'skeleton', 3, 6);
  f.hp = f.maxHp = 5000;
  return { b, h, f };
}
const lineOf = (id: SpellId, rank: number, label: string, mods = noMods()) => spellCard({ ranks: { [id]: rank }, enh: {}, mods }, id).lines.find((l) => l.label === label);

test('the card: every spell shows its numbers, its cost and cooldown, and what a Rank up makes of them, or Max rank at the top', () => {
  for (const id of SPELL_IDS) {
    const one = spellCard({ ranks: { [id]: 1 }, enh: {}, mods: noMods() }, id);
    assert.ok(one.lines.find((l) => l.label === 'Mana') && one.lines.find((l) => l.label === 'Cooldown'), id);
    assert.ok(one.lines.length >= 2 + (id === 'cinders' || id === 'staticShock' ? 0 : 1), `${id}: a number of its own`);
    assert.equal(one.max, false);
    // (a Rank up always cools it sooner; a blow, heal or shield grows, marked)
    // (marked by better or worse, not by up or down: a shorter cooldown is better, the green ▲)
    const cool = one.lines.find((l) => l.label === 'Cooldown')!;
    assert.ok(Number.parseFloat(cool.next!) < Number.parseFloat(cool.now), `${id}: the cooldown falls`);
    assert.equal(cool.better, true);
    assert.equal(cool.mark, '▲', `${id}: a shorter cooldown marked better`);
    for (const l of one.lines) if (l.next) assert.ok(l.mark, `${id} ${l.label}: marked`);
    const grows = statDefs(id).filter((d) => d.kind === 'blow' || d.kind === 'share' || d.kind === 'perSec');
    for (const d of grows) assert.equal(one.lines.find((l) => l.label === d.label)!.mark, '▲', `${id} ${d.label}: rises, better`);
    const top = spellCard({ ranks: { [id]: TREE_RANK_MAX }, enh: {}, mods: noMods() }, id);
    assert.ok(top.max && top.lines.every((l) => !l.next), `${id}: max rank, nothing next`);
  }
  assert.deepEqual(['Blow', 'Stun'].map((k) => { const l = lineOf('shieldBash', 1, k)!; return `${k} ${l.now}${l.next ? ` → ${l.next} ${l.mark}` : ''}`; }), ['Blow 50 → 56 ▲', 'Stun 0.5s']);
});

/** The spells whose blow lands as they are cast, on the one foe in a quiet arena. */
const BLOWS: SpellId[] = ['smite', 'chain', 'lance', 'sunbeam', 'venom', 'drain', 'shieldBash', 'spearThrow', 'ember', 'sunspark', 'viperStrike', 'shatter', 'eyeOfStorm',
  'iceShard', 'spark', 'ballLightning', 'thornDart', 'briarLash', 'wilt', 'moonbeam', 'comet', 'graveBolt', 'boneSpear', 'deathMark', 'hail'];

test('the card\'s numbers are the fight\'s: each blow, heal, shield, time and cooldown, cast at a rank, with the passives\' shares', () => {
  const mods = { ...noMods(), harm: 0.1, ward: 0.05, cool: 0.06 };
  for (const rank of [1, 3, 5])
    for (const id of BLOWS) {
      const { b, f } = quiet(id, rank, mods);
      // (a spell along a column or row is aimed down the foe's own)
      assert.ok(castSpell(b, id, 3, 6), `${id}: cast`);
      const blow = lineOf(id, rank, 'Blow', mods)!;
      assert.equal(5000 - f.hp, Math.max(1, blow.value - defOf(f).def), `${SPELLS[id].name} at rank ${rank}: the blow`);
      assert.equal(b.spells.ready[id] - b.t, lineOf(id, rank, 'Cooldown', mods)!.value, `${SPELLS[id].name} at rank ${rank}: the cooldown`);
    }
  for (const rank of [1, 4]) {
    for (const id of ['heal', 'hearthfire', 'mendingFrost', 'rosewater', 'cleanse'] as SpellId[]) {
      const { b, h } = quiet(id, rank, mods);
      const hp = h.hp;
      castSpell(b, id, 3, 9);
      assert.equal(h.hp - hp, Math.round(h.maxHp * lineOf(id, rank, 'Heal', mods)!.value), `${SPELLS[id].name} at rank ${rank}: the heal`);
    }
    for (const id of ['shield', 'frostArmour', 'thornMantle', 'bulwark', 'seaSpray'] as SpellId[]) {
      const { b, h } = quiet(id, rank, mods);
      castSpell(b, id, 3, 9);
      assert.equal(h.shield!.hp, Math.round(h.maxHp * lineOf(id, rank, 'Shield', mods)!.value), `${SPELLS[id].name} at rank ${rank}: the shield`);
      const lasts = lineOf(id, rank, 'Lasts', mods);
      if (lasts) assert.equal(h.shield!.until - b.t, lasts.value, `${SPELLS[id].name}: how long`);
    }
  }
  // (the times: a haste, a stun, a hold, a freeze, as long as the card says)
  const { b: hb, h } = quiet('haste', 2);
  castSpell(hb, 'haste', 3, 9);
  assert.equal(h.hasteUntil! - hb.t, lineOf('haste', 2, 'Lasts')!.value);
  for (const [id, label] of [['shieldBash', 'Stun'], ['snare', 'Hold'], ['absoluteZero', 'Freeze'], ['frost', 'Freeze'], ['deepfreeze', 'Freeze']] as [SpellId, string][]) {
    const { b, f } = quiet(id, 2);
    // (OWNER-LIST C: Frost Nova's ring is round the tile it is cast on, not on it: cast beside the foe)
    castSpell(b, id, 3, id === 'frost' ? 7 : 6);
    assert.equal(f.stunUntil! - b.t, lineOf(id, 2, label)!.value, `${SPELLS[id].name}: the ${label.toLowerCase()}`);
  }
});
