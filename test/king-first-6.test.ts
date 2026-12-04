// KING-FIRST 6 (docs/notes/king-first-6.md; the owner-approved design, docs/design/king-first.md section 5, "hand casting"): the king's
// spells are cast by hand alone in a fight the player plays (no Auto spells; AUTO-PLAY-CASTS: an auto-replay casts them), aiming slows the fight to a quarter (or stops it, "Pause
// while aiming"), a fight starts with four mana, and the tools' bot stands in for a hand-casting player (its reaction and casts a wave).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bareBoard } from './bare';
import { addUnit, startBattle, stepBattle, type Battle } from '../src/sim/battle';
import { autoCast } from '../src/sim/autoCast';
import { freshSpells, MANA_MAX, MANA_START } from '../src/sim/spells';
import { newCastle, towerMana } from '../src/sim/castle';
import { AIM_RATE, aimRate, dragPick, fanRelease } from '../src/spellFanRules';
import { armyById } from '../src/sim/armies';

function arena(): Battle {
  const b = startBattle(11);
  bareBoard(b);
  b.units = [];
  addUnit(b, 'knight', 3, 9);
  addUnit(b, 'cleric', 4, 9);
  // (three foes in the heroes' faces: engaged, so a Meteor is worth casting on them)
  for (const u of [2, 3, 4]) {
    const f = addUnit(b, 'skeleton', u, 8);
    f.side = 'foe';
    f.hp = f.maxHp = 1e6;
  }
  for (const x of b.units) x.busyUntil = 1e9;
  b.phase = 'fight';
  b.spells.mana = MANA_MAX;
  return b;
}
const casts = (b: Battle) => (b.log ?? []).filter((e) => e.kind === 'spell').length;

test('a fight starts with four mana, and the Mage Tower\'s levels above four add one each', () => {
  assert.equal(MANA_START, 4);
  assert.equal(freshSpells().mana, 4);
  assert.equal(freshSpells(1, towerMana({ ...newCastle(), mageTower: 6 })).mana, 6);
  assert.equal(towerMana({ ...newCastle(), mageTower: 4 }), 0);
});

test('aiming eases the fight to a quarter of its pace; "Pause while aiming" holds it still; letting go brings it back', () => {
  assert.equal(AIM_RATE, 0.25);
  let r = 1;
  for (let i = 0; i < 80; i++) r = aimRate(r, true, 16);
  assert.equal(r, 0.25);
  let p = 1;
  for (let i = 0; i < 80; i++) p = aimRate(p, true, 16, true);
  assert.equal(p, 0, 'paused');
  for (let i = 0; i < 80; i++) p = aimRate(p, false, 16, true);
  assert.equal(p, 1, 'not aiming: full pace, whatever the setting');
});

// (AUTO-PLAY-CASTS, the owner's rule changed: "in auto play, ultimates and spells are automatic". A fight the player plays still never hands
// the spells to Auto; an auto-replay casts them on its own: test/auto-play-casts.test.ts)
test('a hand fight never hands the spells to Auto: no SPELL switch, no Auto spells but under an auto-replay, none in the Last Stand, none beside the fan', () => {
  const stand = readFileSync('src/standView.ts', 'utf8');
  assert.match(stand, /b\.autoSpells = undefined;/);
  assert.doesNotMatch(stand, /autoSpells (\?\?)?= (?!undefined)/);
  const main = readFileSync('src/main.ts', 'utf8');
  // (the page's one place: out of an auto-replay the spells are taken away, and only under one are they handed over)
  assert.match(main, /if \(!this\.auto\) \{\n\s*b\.autoSpells = undefined;/);
  assert.equal(main.match(/autoSpells (\?\?)?= (?!undefined)/g)?.length, 1, 'one hand-over, under an auto-replay');
  assert.doesNotMatch(readFileSync('src/fightHud.ts', 'utf8'), /fhAutoSpell|spellAutoEl/);
  assert.doesNotMatch(readFileSync('src/spellFan.ts', 'utf8'), /autoHost|sfAuto/);
  // (the Auto ultimates button says it never casts a spell)
  assert.match(readFileSync('src/fightHud.ts', 'utf8'), /It never casts your king\\'s spells/);
});

test('the hand-casting bot: it waits its reaction time on the spell it wants, and casts no more than its casts a wave', () => {
  // (at once, as before)
  const a = arena();
  a.autoSpells = ['meteor'];
  autoCast(a);
  assert.equal(casts(a), 1);
  // (a reaction of 1.5 s: nothing until the chooser has wanted the spell that long)
  const b = arena();
  b.autoSpells = ['meteor'];
  b.autoReact = 1500;
  for (let i = 0; i < 14; i++) {
    stepBattle(b);
    b.spells.mana = MANA_MAX;
  }
  assert.equal(casts(b), 0, `cast at ${b.t} ms`);
  for (let i = 0; i < 4; i++) stepBattle(b);
  assert.equal(casts(b), 1);
  // (a cap of two casts a wave)
  const c = arena();
  c.autoSpells = ['meteor', 'smite'];
  c.autoCasts = 2;
  for (let i = 0; i < 200 && c.phase === 'fight'; i++) {
    stepBattle(c);
    c.spells.mana = MANA_MAX;
    for (const k of Object.keys(c.spells.ready) as (keyof typeof c.spells.ready)[]) c.spells.ready[k] = 0;
  }
  assert.equal(casts(c), 2);
});

test('a drag through the fan: passing over a node only lights it; a spell over the whole field casts only when let go on its own node', () => {
  // (from the button over Rally (the whole field) and on to the board: nothing is carried, so letting go there casts nothing)
  let picked = dragPick(null, 'rally', true);
  assert.equal(picked, null);
  assert.equal(fanRelease({ moved: true, overNode: false, nodeNeedsTarget: false, picked: !!picked, overBoard: true }), 'keep');
  // (over Shield (a tile), then over Rally on the way out: Shield is still the one carried, and it casts where the finger lets go)
  picked = dragPick(dragPick(null, 'shield', false), 'rally', true);
  assert.equal(picked, 'shield');
  assert.equal(fanRelease({ moved: true, overNode: false, nodeNeedsTarget: false, picked: true, overBoard: true }), 'cast');
  // (let go on Rally's own node: it casts; back on the button: put back)
  assert.equal(fanRelease({ moved: true, overNode: true, nodeNeedsTarget: false, picked: true, overBoard: false }), 'cast');
  assert.equal(fanRelease({ moved: true, overNode: false, nodeNeedsTarget: false, picked: true, overBoard: false }), 'cancel');
  // (a node it cannot pay for counts as none)
  assert.equal(dragPick('shield', null, false), 'shield');
});

test('the Labyrinth opens on two minotaurs, its gorgons from wave 2; every other army opens on its ramp\'s three', () => {
  const lab = armyById('labyrinth')!;
  assert.deepEqual(lab.waves[0].foes, ['mazeMino1', 'mazeMino2']);
  assert.ok(lab.waves[1].foes.some((f) => f.startsWith('mazeGorgon')), 'the gorgons come in wave 2');
  assert.equal(lab.waves.length, 15);
  // (no other army's opening moved: three foes, from the ramp)
  for (const id of ['orcs', 'undead', 'beasts', 'wildwood', 'ogres', 'infernal', 'yokai', 'golems']) assert.equal(armyById(id)!.waves[0].foes.length, 3, id);
});
