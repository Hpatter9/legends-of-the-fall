// FIX-RULES, the king's spells: the rules corrected after the words pass (FIX-WORDS found each doing other than its line said).
// - Nine passives of spells cast over the whole field spoke of a tapped tile; such a spell has none (the page casts it at 0, 0, the foes'
//   far corner), so they did little or nothing. Each now chooses its own place from the board, by position with a fixed tie-break, and is
//   cast here at (0, 0), as the page casts it, to show where it lands.
// - Gravity Well's Enhancement, Smite's, Constrict's squeeze and Shed Skin's mana.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, atkOf, startBattle, type Battle, type Unit } from '../src/sim/battle';
import { CHARGE_MAX } from '../src/sim/abilities';
import { hasAil } from '../src/sim/ailments';
import { BASIC_MANA, castSpell, MANA_MAX, noMods, RIDERS, settleFalls, SPELLS, WELL_REACH, WELL_TOP, type SpellId } from '../src/sim/spells';
import { SPELL_PASSIVES, type PassiveN } from '../src/sim/spellPassives';
import { PV } from '../src/sim/spellPassiveFx';
import { aimHits } from '../src/spellAimRules';
import { spellTiles } from '../src/render/fxPlace';

/** A bare board mid-fight with nobody on it, the spell's passive chosen (0: none) and, if asked, its Enhancement taken. */
function arena(spell: SpellId, n: number, enh = false): Battle {
  const b = startBattle(5);
  bareBoard(b);
  b.units = [];
  b.phase = 'fight';
  b.kits = {};
  b.spells.mana = MANA_MAX;
  b.spells.kingFx = { ranks: {}, enh: enh ? { [spell]: true } : {}, mods: noMods(), ...(n ? { pass: { [spell]: n as PassiveN } } : {}) };
  return b;
}
const hero = (b: Battle, u: number, v: number, share = 1, kind = 'knight'): Unit => {
  const h = addUnit(b, kind, u, v);
  h.hp = Math.max(1, Math.round(h.maxHp * share));
  return h;
};
const foe = (b: Battle, u: number, v: number, hp = 5000): Unit => {
  const f = addUnit(b, 'orcGrunt', u, v);
  f.hp = f.maxHp = hp;
  return f;
};
/** Time run on, nobody acting: the passives' work to come. */
const wait = (b: Battle, ms: number) => {
  for (let k = 0; k < ms / 100; k++) {
    b.t += 100;
    settleFalls(b, []);
  }
};
const held = (b: Battle, x: Unit) => x.stunUntil !== undefined && x.stunUntil > b.t;
const words = (id: SpellId, n: 1 | 2 | 3) => SPELL_PASSIVES[id]![n - 1][1];

test('no passive of a spell cast over the whole field speaks of a tapped tile, column or row', () => {
  for (const [id, three] of Object.entries(SPELL_PASSIVES) as [SpellId, readonly (readonly [string, string])[]][]) {
    if (SPELLS[id].target !== 'all') continue;
    for (const [name, line] of three) assert.ok(!/tapped|nearest the tile|of the tile\b/.test(line), `${id}, ${name}: "${line}"`);
  }
});

test('Rally to Me: the hero with the most heroes round it and those within two tiles, 45% harder; a hero apart has none', () => {
  const b = arena('rally', 1);
  const knot = [hero(b, 1, 9), hero(b, 2, 9), hero(b, 1, 10)];
  const lone = hero(b, 7, 9);
  assert.ok(castSpell(b, 'rally', 0, 0));
  for (const h of knot) assert.equal(h.rallyMult, PV.rallyToMe);
  assert.equal(lone.rallyUntil, undefined);
  assert.match(words('rally', 1), /most heroes round it.*within two tiles.*45% harder/);
});

test('Rolling Rally: it starts on the hero who strikes hardest', () => {
  const b = arena('rally', 3);
  const hs = [hero(b, 1, 9, 1, 'cleric'), hero(b, 5, 9, 1, 'knight'), hero(b, 6, 10, 1, 'archer')];
  hs[2].power = 3;
  const hardest = [...hs].sort((p, q) => atkOf(q) - atkOf(p) || p.id - q.id)[0];
  assert.equal(hardest, hs[2]);
  assert.ok(castSpell(b, 'rally', 0, 0));
  for (const h of hs) assert.equal(h.rallyMult, h === hardest ? PV.rolling : undefined);
  assert.equal(b.spells.pv!.rolling!.to, hardest.id);
  assert.match(words('rally', 3), /hardest-hitting hero/);
});

test('Focused Cry: the hero whose meter is emptiest is filled, and no other', () => {
  const b = arena('warcry', 1);
  const hs = [hero(b, 1, 9), hero(b, 5, 9), hero(b, 6, 10)];
  hs[0].charge = 50;
  hs[1].charge = 10;
  hs[2].charge = 30;
  assert.ok(castSpell(b, 'warcry', 0, 0));
  assert.deepEqual(hs.map((h) => h.charge), [50, CHARGE_MAX, 30]);
  assert.match(words('warcry', 1), /meter is emptiest/);
});

test('Fissure: the column with the most foes in it is struck and cracked; the lowest column of equals', () => {
  const b = arena('quake', 1);
  hero(b, 3, 9);
  const few = foe(b, 2, 3);
  const many = [foe(b, 5, 2), foe(b, 5, 4)];
  assert.ok(castSpell(b, 'quake', 0, 0));
  for (const f of many) assert.ok(f.hp < f.maxHp, 'struck');
  assert.equal(few.hp, few.maxHp);
  const crack = b.spells.pv!.zones.find((z) => z.kind === 'crack')!;
  assert.ok(crack.tiles.length > 0 && crack.tiles.every((i) => i % b.board.w === 5), 'the crack runs down column 5');
  // (two columns with as many: the lower one)
  const c = arena('quake', 1);
  hero(c, 3, 9);
  const left = foe(c, 1, 3);
  const right = foe(c, 6, 3);
  assert.ok(castSpell(c, 'quake', 0, 0));
  assert.ok(left.hp < left.maxHp && right.hp === right.maxHp);
  assert.match(words('quake', 1), /column with the most foes/);
});

test('Sun Aura: on the hero with the most heroes round it; those within two tiles are healed each second, one apart is not', () => {
  const b = arena('radiance', 2);
  const knot = [hero(b, 1, 9, 0.3), hero(b, 2, 9, 0.3), hero(b, 1, 10, 0.3)];
  const lone = hero(b, 7, 9, 0.3);
  const was = lone.hp;
  assert.ok(castSpell(b, 'radiance', 0, 0));
  wait(b, 1100);
  for (const h of knot) assert.equal(h.hp, Math.round(h.maxHp * 0.3) + Math.round(h.maxHp * PV.aura));
  assert.equal(lone.hp, was);
  assert.match(words('radiance', 2), /most heroes round it/);
});

test('Zero Point and Eye Centred: the foe with the most foes round it and those within two tiles; a foe apart is spared', () => {
  const b = arena('absoluteZero', 1);
  hero(b, 3, 9);
  const knot = [foe(b, 3, 3), foe(b, 4, 3), foe(b, 3, 4)];
  const lone = foe(b, 7, 1);
  assert.ok(castSpell(b, 'absoluteZero', 0, 0));
  for (const f of knot) assert.ok(held(b, f) && f.stunUntil! >= b.t + PV.zeroMs / 2, 'frozen');
  assert.ok(!held(b, lone));
  const c = arena('eyeOfStorm', 1);
  hero(c, 3, 9);
  const knot2 = [foe(c, 3, 3), foe(c, 4, 3), foe(c, 3, 4)];
  const lone2 = foe(c, 0, 0);
  assert.ok(castSpell(c, 'eyeOfStorm', 0, 0));
  for (const f of knot2) assert.ok(f.hp < f.maxHp, 'struck');
  assert.equal(lone2.hp, lone2.maxHp, 'the foe in the corner the cast is given is not the eye');
  for (const id of ['absoluteZero', 'eyeOfStorm'] as const) assert.match(words(id, 1), /most foes round it.*within two tiles/);
});

test('Thunder Step: the foes beside the hero with the most foes beside it, and no others', () => {
  const b = arena('thunderclap', 1);
  const pressed = hero(b, 5, 8);
  const other = hero(b, 1, 8);
  const round = [foe(b, 5, 7), foe(b, 6, 8)];
  const far = foe(b, 1, 7);
  assert.ok(pressed && other);
  assert.ok(castSpell(b, 'thunderclap', 0, 0));
  for (const f of round) assert.ok(f.hp < f.maxHp && held(b, f), 'struck and stunned');
  assert.ok(far.hp === far.maxHp && !held(b, far));
  assert.match(words('thunderclap', 1), /hero with the most foes beside it/);
});

test('Spray Line: the heroes on the row that holds the most of them, the row nearest the foes of equals', () => {
  const b = arena('seaSpray', 3);
  const line = [hero(b, 1, 9), hero(b, 3, 9), hero(b, 6, 9)];
  const back = hero(b, 3, 10);
  assert.ok(castSpell(b, 'seaSpray', 0, 0));
  for (const h of line) assert.ok(h.shield && h.shield.hp === Math.round(h.maxHp * 0.4) && h.hasteUntil === b.t + 5000);
  assert.ok(!back.shield && back.hasteUntil === undefined);
  const c = arena('seaSpray', 3);
  const front = hero(c, 2, 8);
  const rear = hero(c, 2, 10);
  assert.ok(castSpell(c, 'seaSpray', 0, 0));
  assert.ok(front.shield && !rear.shield);
  assert.match(words('seaSpray', 3), /row that holds the most of them/);
});

test('Gravity Well: its Enhancement reaches a tile further, in the cast, in the aim and in the tiles lit', () => {
  assert.equal(WELL_TOP, WELL_REACH + 1);
  for (const enh of [false, true]) {
    const b = arena('gravityWell', 0, enh);
    hero(b, 3, 9);
    const near = foe(b, 3, 4);
    const far = foe(b, 3, 3);
    const marked = aimHits(b, 'gravityWell', 3, 6).map((x) => x.id);
    assert.ok(castSpell(b, 'gravityWell', 3, 6));
    const touched = b.spells.events.flatMap((e) => (e.kind === 'spellfx' ? [e.to] : []));
    assert.deepEqual(touched, enh ? [near.id, far.id] : [near.id], enh ? 'three tiles off is caught' : 'two tiles at most');
    assert.deepEqual(marked, touched, 'the aim marks the same');
    const lit = spellTiles(b.board, 'gravityWell', 3, 6, enh ? 3 : 1);
    assert.equal(lit.some((t) => t.u === 3 && t.v === 3), enh);
    assert.ok(!lit.some((t) => t.u === 5 && t.v === 8), 'a diamond: never the corner of a square');
  }
  assert.match(RIDERS.gravityWell, /a tile further/);
});

test('Smite\'s Enhancement stuns for 1s: no freeze, no ice', () => {
  const b = arena('smite', 0, true);
  hero(b, 3, 9);
  const f = foe(b, 3, 5);
  assert.ok(castSpell(b, 'smite', 3, 5));
  assert.ok(held(b, f) && f.stunUntil === b.t + 1000);
  assert.ok(hasAil(f, 'stun', b.t) && !hasAil(f, 'freeze', b.t));
  assert.ok(!(f.brittleUntil !== undefined && f.brittleUntil > b.t));
  assert.match(RIDERS.smite, /stuns for 1s/);
});

test('Constrict squeezes the foes held on its lance of four tiles, not the 3x3 round its foot', () => {
  const b = arena('snare', 3);
  hero(b, 3, 10);
  const tip = foe(b, 3, 5);
  const foot = foe(b, 3, 8);
  assert.ok(castSpell(b, 'snare', 3, 8));
  assert.ok(held(b, tip) && held(b, foot));
  wait(b, 1000);
  assert.ok(foot.hp < foot.maxHp, 'squeezed at the foot');
  assert.ok(tip.hp < tip.maxHp, 'and at the lance\'s far tile, three up the board');
});

test('Shed Skin: two mana back in all when its foe falls, by its own number', () => {
  assert.equal(PV.shedBack, 2);
  assert.match(words('viperStrike', 3), /two mana back instead of one/);
  for (const dies of [true, false]) {
    const b = arena('viperStrike', 3);
    hero(b, 3, 9);
    const f = foe(b, 3, 6, dies ? 1 : 5000);
    f.hp = dies ? 1 : 5000;
    b.spells.mana = 5;
    assert.ok(castSpell(b, 'viperStrike', 3, 6));
    assert.equal(f.alive, !dies);
    assert.equal(b.spells.mana, 5 + (dies ? PV.shedBack : BASIC_MANA));
  }
});
