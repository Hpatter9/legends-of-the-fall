// AUTO-PLAY-CASTS (docs/notes/auto-play-casts.md; the owner: "in auto play, ultimates and spells are automatic"): under an auto-replay the
// game casts the king's spells and his Decree by the chooser, at the good hand-casting player's pace (a 1.5 s reaction, four casts a wave),
// and every hero's ultimate fires on its own; a fight the player plays still casts nothing by itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bareBoard } from './bare';
import { addUnit, startBattle, stepBattle, type Battle } from '../src/sim/battle';
import { GOOD_CASTS, GOOD_REACT } from '../src/sim/autoCast';
import { armDecree } from '../src/sim/decrees';
import { DECREE_FULL, MANA_MAX } from '../src/sim/spells';
import { GOOD_CASTS as BOT_CASTS, GOOD_REACT as BOT_REACT } from '../tools/autoplay';

/** Two heroes held in the face of three foes that will not fall: a Meteor and a Heal worth casting, the mana full. */
function arena(): Battle {
  const b = startBattle(11);
  bareBoard(b);
  b.units = [];
  addUnit(b, 'knight', 3, 9);
  addUnit(b, 'cleric', 4, 9);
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
const spellsCast = (b: Battle) => (b.log ?? []).filter((e) => e.kind === 'spell').length;

test('the auto-replay\'s pace is the good hand-casting player\'s, the same the tools\' bot plays at', () => {
  assert.equal(GOOD_REACT, 1500);
  assert.equal(GOOD_CASTS, 4);
  assert.equal(BOT_REACT, GOOD_REACT);
  assert.equal(BOT_CASTS, GOOD_CASTS);
});

test('an auto-replay\'s fight casts the king\'s spells on its own, after its reaction time and no more than four a wave, and its Decree', () => {
  const b = arena();
  // (as the page sets a fight under an auto-replay)
  b.autoSpells = ['meteor', 'heal'];
  b.autoReact = GOOD_REACT;
  b.autoCasts = GOOD_CASTS;
  armDecree(b, 'redSky');
  for (let i = 0; i < 14; i++) {
    b.spells.mana = MANA_MAX;
    stepBattle(b);
  }
  assert.equal(spellsCast(b), 0, 'nothing before a 1.5 s reaction');
  for (let i = 0; i < 600 && b.phase === 'fight'; i++) {
    b.spells.mana = MANA_MAX;
    if (b.spells.decree && !b.spells.decree.used) b.spells.decree.fill = DECREE_FULL;
    stepBattle(b);
  }
  assert.equal(spellsCast(b), GOOD_CASTS, 'four casts, and no more');
  assert.ok(b.spells.decree?.used, 'the Decree cast on its own');
});

test('a fight the player plays casts no spell and no Decree on its own, and the page sets the auto-replay\'s fights, and only them, to cast', () => {
  const b = arena();
  armDecree(b, 'redSky');
  for (let i = 0; i < 200 && b.phase === 'fight'; i++) {
    b.spells.mana = MANA_MAX;
    if (b.spells.decree) b.spells.decree.fill = DECREE_FULL;
    stepBattle(b);
  }
  assert.equal(spellsCast(b), 0);
  assert.ok(!b.spells.decree?.used);
  const main = readFileSync('src/main.ts', 'utf8');
  const set = main.slice(main.indexOf('private setAutoOn(b: Battle): void {'), main.indexOf('/** The Auto button as the save and the replay have it. */'));
  // (out of an auto-replay: none; under one: the king's cast list, at the good player's pace)
  assert.match(set, /if \(!this\.auto\) \{\n\s*b\.autoSpells = undefined;\n\s*b\.autoReact = undefined;\n\s*b\.autoCasts = undefined;\n\s*return;/);
  assert.match(set, /b\.autoSpells \?\?= kingCastList\(this\.meta, settings\(\)\.ruler\);\n\s*b\.autoReact = GOOD_REACT;\n\s*b\.autoCasts = GOOD_CASTS;/);
  // (every ultimate fires on its own under an auto-replay, whatever the player's Auto switch; in a hand fight, as the switch says)
  assert.match(main, /private ultAutoOn\(\): boolean \{\n\s*return !!this\.auto \|\| \(!!this\.meta\.ultAuto && !this\.autoHeld\.ults\);/);
  // (and the Decree is armed in every fight but a duel, the auto-replay's among them)
  assert.match(main, /if \(!this\.b\.duel\) armDecree\(this\.b, schoolOf\(settings\(\)\.ruler\)\.decree\);/);
});
