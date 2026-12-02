// KING-FIRST 1 (docs/notes/king-first-1.md, the owner-approved King First design: docs/design/king-first.md): every spell belongs to one school,
// the three starting schools (Steel, Fire, Sun) hold ten each in the order they unlock, their sixteen new spells and the free Basics that give
// mana back, and the Mage Tower's seven levels.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bareBoard } from './bare';
import { addUnit, hurt, startBattle, stepBattle, type Battle, type Unit } from '../src/sim/battle';
import { BASIC_MANA, castSpell, MANA_MAX, MANA_START, RIDERS, soundOf, SPELL_IDS, SPELLS, type SpellId } from '../src/sim/spells';
import { SCHOOL_IDS, SCHOOLS, STARTING_SCHOOLS, schoolsOfSpell } from '../src/sim/schools';
import { lookOf, SPELL_LOOK } from '../src/sim/spellSounds';
import { BUILDINGS, buildMs, BUILD_MS, manaRate, newCastle, towerMana } from '../src/sim/castle';
import { hasAil } from '../src/sim/ailments';
import { chooseSpell } from '../src/sim/autoCast';
import { wallAt } from '../src/sim/toolkit/walls';
import { armyRun, startStage } from '../src/sim/run';

// (the sixteen of this phase: the starting schools' new spells; KING-FIRST 5's are tested in test/king-first-5.test.ts)
const NEW = (Object.keys(SPELL_LOOK) as SpellId[]).filter((id) => STARTING_SCHOOLS.some((k) => SCHOOLS[k].spells.includes(id)));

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
const foe = (b: Battle, u: number, v: number, hp = 5000): Unit => {
  const f = addUnit(b, 'skeleton', u, v);
  f.hp = f.maxHp = hp;
  return f;
};
const hero = (b: Battle, u: number, v: number, share = 1): Unit => {
  const h = addUnit(b, 'knight', u, v);
  h.hp = Math.round(h.maxHp * share);
  return h;
};

test('every spell is in one school; every school holds ten (the starting three since phase 1, the others since phase 5)', () => {
  for (const id of SPELL_IDS) assert.equal(schoolsOfSpell(id).length, 1, id);
  assert.deepEqual([...STARTING_SCHOOLS], ['iron_stag', 'ash_empress', 'sun_viper']);
  for (const k of SCHOOL_IDS) assert.equal(SCHOOLS[k].spells.length, 10, k);
  // (each school: a free Basic first, a Ward second, a second Basic fourth, the Grand spell last and dearest)
  for (const k of SCHOOL_IDS) {
    const s = SCHOOLS[k].spells;
    assert.ok(SPELLS[s[0]].basic && SPELLS[s[3]].basic, k);
    assert.equal(s.filter((id) => SPELLS[id].basic).length, 2, k);
    assert.ok(SPELLS[s[9]].cost >= 7 && SPELLS[s[9]].cost === Math.max(...s.map((id) => SPELLS[id].cost)), k);
  }
});

test('the sixteen new spells: their words, rider, borrowed look and sound, and the Basics are free with a short cooldown', () => {
  assert.equal(NEW.length, 16);
  for (const id of NEW) {
    const sp = SPELLS[id];
    assert.ok(SPELL_IDS.includes(id), id);
    assert.ok(sp.text.length > 20 && RIDERS[id].length > 8, id);
    assert.ok(lookOf(id) !== id && lookOf(lookOf(id)) === lookOf(id), `${id} borrows a look`);
    assert.ok(soundOf(id) !== id, `${id} borrows a sound`);
    assert.ok(STARTING_SCHOOLS.some((k) => SCHOOLS[k].spells.includes(id)), `${id} is in a starting school`);
    if (sp.basic) assert.ok(sp.cost === 0 && sp.cooldownMs === 5000, id);
    else assert.ok(sp.cost >= 3 && sp.cost <= 8 && sp.cooldownMs >= 8000, id);
  }
});

test('a Basic costs nothing, gives a mana back, and waits out its cooldown; over the top the mana spills', () => {
  const b = arena();
  hero(b, 3, 9);
  foe(b, 3, 4);
  still(b);
  b.spells.mana = 2;
  assert.ok(castSpell(b, 'shieldBash', 3, 4));
  assert.equal(b.spells.mana, 2 + BASIC_MANA);
  assert.equal(castSpell(b, 'shieldBash', 3, 4), false, 'cooling down');
  b.spells.mana = MANA_MAX;
  assert.ok(castSpell(b, 'ember', 3, 4));
  assert.equal(b.spells.mana, MANA_MAX);
  assert.equal(b.spells.spill, BASIC_MANA);
});

test('Shield Bash stuns the foe nearest the tile; Spear Throw strikes the foe in the column nearest the heroes, and at the top a second', () => {
  const b = arena();
  hero(b, 3, 9);
  const near = foe(b, 3, 6);
  const far = foe(b, 3, 2);
  still(b);
  assert.ok(castSpell(b, 'shieldBash', 3, 6));
  assert.ok(near.hp < 5000 && hasAil(near, 'stun', b.t));
  near.hp = 5000;
  assert.ok(castSpell(b, 'spearThrow', 3, 0));
  assert.ok(near.hp < 5000 && far.hp === 5000, 'the nearest the heroes');
  const c = arena();
  hero(c, 3, 9);
  const a = foe(c, 3, 6);
  const z = foe(c, 3, 2);
  still(c);
  c.spells.ranks = { spearThrow: 3 };
  assert.ok(castSpell(c, 'spearThrow', 3, 0));
  assert.ok(a.hp < 5000 && z.hp < 5000 && 5000 - z.hp < 5000 - a.hp, 'the second at half');
});

test('Pike Wall stands across the row and strikes the foes beside it; with nowhere to stand it is refused', () => {
  const b = arena();
  hero(b, 3, 9);
  const f = foe(b, 3, 3);
  still(b);
  assert.ok(castSpell(b, 'pikeWall', 3, 4));
  for (const u of [2, 3, 4]) assert.equal(wallAt(b, u, 4)?.kind, 'stone', `(${u}, 4)`);
  assert.ok(f.hp < 5000);
  b.spells.mana = MANA_MAX;
  b.spells.ready.pikeWall = 0;
  assert.equal(castSpell(b, 'pikeWall', 3, 4), false, 'no tile free');
});

test('Iron Skin guards the most wounded hero; Heat Haze the heroes in the 3x3: half damage while it lasts', () => {
  const b = arena();
  const hurtOne = hero(b, 3, 9, 0.3);
  const whole = hero(b, 5, 9);
  still(b);
  assert.ok(castSpell(b, 'ironSkin', 0, 0));
  assert.ok(hurtOne.guardUntil! > b.t && whole.guardUntil === undefined);
  const c = arena();
  const h = hero(c, 3, 9);
  const out = hero(c, 6, 9);
  still(c);
  assert.ok(castSpell(c, 'heatHaze', 3, 9));
  assert.ok(h.guardUntil! > c.t && out.guardUntil === undefined);
});

test('Unbroken holds every hero at 1 health for its time, and only then', () => {
  const b = arena();
  const h = hero(b, 3, 9);
  const f = foe(b, 3, 2);
  still(b);
  assert.ok(castSpell(b, 'unbroken', 0, 0));
  hurt(b, f, h, h.maxHp * 5, true, false, [], 'dot');
  assert.ok(h.alive && h.hp === 1, 'held at 1');
  b.t += 5000;
  hurt(b, f, h, 10, true, false, [], 'dot');
  assert.equal(h.alive, false, 'the hold has worn off');
});

test('Ember and Cinders set foes burning; Inferno erupts a moment later, three times as hard on a burning foe', () => {
  const b = arena();
  hero(b, 3, 9);
  const f = foe(b, 3, 4);
  const g = foe(b, 1, 4);
  still(b);
  assert.ok(castSpell(b, 'cinders', 3, 4));
  assert.ok(hasAil(f, 'burn', b.t) && !hasAil(g, 'burn', b.t));
  const hp = { f: f.hp, g: g.hp };
  assert.ok(castSpell(b, 'inferno', 2, 4));
  assert.equal(f.hp, hp.f, 'nothing yet');
  for (let i = 0; i < 12; i++) stepBattle(b);
  assert.ok(hp.f - f.hp > 2 * (hp.g - g.hp), `burning ${hp.f - f.hp}, not ${hp.g - g.hp}`);
  const c = arena();
  hero(c, 3, 9);
  const x = foe(c, 3, 4);
  still(c);
  assert.ok(castSpell(c, 'ember', 3, 4));
  assert.ok(x.hp < 5000 && hasAil(x, 'burn', c.t));
});

test('Hearthfire and Radiance heal; Flame Leap moves the nearest hero onto a free tile and burns the foes beside it', () => {
  const b = arena();
  const h = hero(b, 3, 9, 0.4);
  still(b);
  assert.ok(castSpell(b, 'hearthfire', 3, 9));
  assert.ok(h.hp > h.maxHp * 0.6);
  assert.ok(castSpell(b, 'radiance', 0, 0));
  assert.ok(h.hot && h.hot.until > b.t);
  const c = arena();
  const k = hero(c, 3, 9);
  const f = foe(c, 3, 5);
  still(c);
  assert.ok(castSpell(c, 'flameLeap', 3, 6));
  assert.deepEqual([k.u, k.v], [3, 6]);
  assert.ok(f.hp < 5000 && hasAil(f, 'burn', c.t));
  c.spells.ready.flameLeap = 0;
  assert.equal(castSpell(c, 'flameLeap', 3, 5), false, 'not onto a foe');
});

test('Phoenix Ash raises a fallen hero in the 3x3 with a shield; Dawn raises every fallen hero and heals the rest', () => {
  const b = arena();
  const a = hero(b, 3, 9);
  const c = hero(b, 6, 9, 0.5);
  still(b);
  assert.equal(castSpell(b, 'phoenix', 3, 9), false, 'nobody to raise');
  a.alive = false;
  a.hp = 0;
  assert.ok(castSpell(b, 'phoenix', 3, 9));
  assert.ok(a.alive, 'risen');
  assert.ok(Math.abs(a.hp - Math.round(a.maxHp * 0.4)) <= 1, `${a.hp} of ${a.maxHp}`);
  assert.ok(a.shield, 'shielded');
  a.alive = false;
  a.hp = 0;
  const before = c.hp;
  b.spells.mana = MANA_MAX;
  assert.ok(castSpell(b, 'dawn', 0, 0));
  assert.ok(a.alive && c.hp > before);
});

test('Sunspark heals the most wounded by half its harm; Viper Strike poisons a living foe', () => {
  const b = arena();
  const h = hero(b, 3, 9, 0.5);
  const f = foe(b, 3, 4);
  still(b);
  const was = h.hp;
  assert.ok(castSpell(b, 'sunspark', 3, 4));
  const dealt = 5000 - f.hp;
  assert.ok(dealt > 0 && Math.abs(h.hp - was - dealt / 2) <= 1);
  // (a skeleton shrugs off poison: a living foe takes it)
  const o = addUnit(b, 'knight', 5, 4);
  o.side = 'foe';
  o.hp = o.maxHp = 5000;
  o.busyUntil = 1e9;
  f.alive = false;
  assert.ok(castSpell(b, 'viperStrike', 5, 4));
  assert.ok(hasAil(o, 'poison', b.t));
});

test('the balance tools\' chooser knows the new spells', () => {
  const b = arena();
  hero(b, 3, 9, 0.3);
  foe(b, 3, 8);
  assert.equal(chooseSpell(b, ['ironSkin'])?.id, 'ironSkin');
});

test('the Mage Tower has seven levels: 1 to 4 speed the mana, 5 to 7 start each fight with one more', () => {
  const c = newCastle();
  assert.deepEqual([...BUILDINGS.mageTower.costs], [80, 160, 280, 450, 1000, 2500, 6000]);
  assert.equal(buildMs('mageTower', 7), BUILD_MS[6]);
  c.mageTower = 4;
  const four = manaRate(c);
  assert.equal(towerMana(c), 0);
  c.mageTower = 7;
  assert.equal(manaRate(c), four, 'no faster past four');
  assert.equal(towerMana(c), 3);
  const run = armyRun(1, 'orcs', ['knight'], c, 0);
  // (KING-FIRST 6: the start is MANA_START, four since hand casting)
  assert.equal(startStage(run).spells.mana, MANA_START + 3);
  c.mageTower = 4;
  assert.equal(startStage(armyRun(1, 'orcs', ['knight'], c, 0)).spells.mana, MANA_START, 'as before below five');
});
