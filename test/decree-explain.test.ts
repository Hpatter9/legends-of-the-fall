// DECREE-EXPLAIN (docs/notes/decree-explain.md; the owner: "What is the decree? There's nothing that says what it is and why you'd use
// it."): the Decree's words, said the same everywhere; its card raised once a save the first time it fills in a fight the player plays, and
// opened by a hold on its crown or box; told on the ruler's page, the King page and the king's choice; a step in the guided run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DECREE_STEP_LINE, DECREE_TUTORIAL, DECREE_WHY, decreeLine, decreeLines, decreeOfRuler } from '../src/decreeWords';
import { DECREES, type DecreeId } from '../src/sim/decrees';
import { dueAt, dueOnPage, markTutorialSeen, tutorialOf, tutorialSeen } from '../src/tutorialRules';
import { RUN_ORDER, stepOf } from '../src/firstStepsRules';
import { newMeta } from '../src/sim/meta';

test('every Decree\'s card names it, says what it does, that it is once a fight, how it fills, how to cast it and why', () => {
  for (const id of Object.keys(DECREES) as DecreeId[]) {
    const d = DECREES[id];
    const fan = decreeLines(id, 'fan');
    assert.equal(fan.length, 5, id);
    assert.ok(fan[0].startsWith(`${d.name}: `) && fan[0].endsWith('.'), fan[0]);
    assert.equal(fan[0], decreeLine(id));
    assert.match(fan[1], /once a fight/);
    assert.match(fan[1], d.aim === 'foes' ? /every foe/ : /every hero/);
    assert.match(fan[2], /fills from the mana/);
    assert.match(fan[3], /crown in the spell fan glows gold/);
    assert.equal(fan[4], DECREE_WHY);
    // (in the Last Stand it is the mana box)
    assert.match(decreeLines(id, 'box')[3], /mana box glows gold/);
  }
  assert.match(DECREE_WHY, /boss/);
  assert.match(DECREE_WHY, /about to break you/);
  // (each ruler's own: the Iron Stag's Stand Fast)
  assert.equal(decreeOfRuler('iron_stag'), 'standFast');
});

test('the first-time card is kept once a save, never due at a wave\'s deploy or its fight\'s start, and listed on the Tutorials page', () => {
  const t = tutorialOf(DECREE_TUTORIAL)!;
  assert.equal(t.at, 'decreeFull');
  assert.equal(t.newer, true, 'a veteran meets it too');
  const m = newMeta(1);
  m.tutorials = [];
  assert.ok(!dueAt(m, 'deploy').includes(DECREE_TUTORIAL) && !dueAt(m, 'fight').includes(DECREE_TUTORIAL));
  assert.ok(!dueOnPage(m, 'armies').includes(DECREE_TUTORIAL));
  markTutorialSeen(m, DECREE_TUTORIAL);
  assert.ok(tutorialSeen(m, DECREE_TUTORIAL));
  assert.match(readFileSync('src/tutorialView.ts', 'utf8'), /t\.id === DECREE_TUTORIAL \? openDecreeCard\(decreeOfRuler\(settings\(\)\.ruler\)\)/);
});

test('the fight raises it the first time the Decree is full, held, never in an auto-replay or over a show; a hold opens it and casts nothing', () => {
  const main = readFileSync('src/main.ts', 'utf8');
  // (FIRST-HOUR-2: and only over a fight with room for a card: in a save's first runs, one card a fight, `mayStopFight`)
  assert.match(main, /b\.phase === 'fight' && !this\.auto && !this\.decreeCardUp && decreeReady\(b\) && !tutorialSeen\(this\.meta, DECREE_TUTORIAL\) && mayStopFight\(this\.meta, this\.fightCards, 'decree'\) && !document\.getElementById\('coachCard'\) && !held && !this\.intro && !this\.ultm\.queue\.current && !this\.eid\.long && !this\.taunts\.busy && \$\('bossCard'\)\.hidden\) return this\.showDecreeCard\(true\)/);
  assert.match(main, /if \(hold\) this\.pauseFight\('tips', false\);/);
  assert.match(main, /explainDecree: \(\) => this\.showDecreeCard\(false\)/);
  const fan = readFileSync('src/spellFan.ts', 'utf8');
  assert.match(fan, /const held = holdForDecree\(n, \(\) => this\.host\.explainDecree\(\)\);\n\s*n\.addEventListener\('click', \(\) => \{\n\s*if \(held\(\)\) return;/);
  // (the Last Stand's mana box too, the wave held while its card is up)
  const stand = readFileSync('src/standView.ts', 'utf8');
  assert.match(stand, /openDecreeCard\(id, \{ where: 'box'/);
  assert.match(stand, /!this\.decreeOpen/);
  assert.match(readFileSync('src/decreeHud.ts', 'utf8'), /if \(held\(\)\) return;/);
  // (the card is the standard ornate menu: "Got it" when raised, "Close" when asked)
  const card = readFileSync('src/decreeCard.ts', 'utf8');
  assert.match(card, /ornateMenu\(\{\n\s*id: 'decreeCard'/);
  assert.match(card, /label: 'Got it'/);
  assert.match(card, /back: \{ word: 'close' \}/);
});

test('out of the fight: the ruler\'s page, the King page and the king\'s choice tell the Decree', () => {
  assert.match(readFileSync('src/settings.ts', 'utf8'), /return \[rulerRow\(s\.ruler\), decreeRow\(s\.ruler\),/);
  const king = readFileSync('src/kingView.ts', 'utf8');
  assert.match(king, /el\('button', 'kgDecree'\)/);
  assert.match(king, /decreeLine\(decreeOfRuler\(host\.ruler\(\)\)\)\} \$\{DECREE_WHY\}/);
  assert.match(readFileSync('src/kingPick.ts', 'utf8'), /`Decree: \$\{DECREES\[s\.decree\]\.name\}, once a fight`/);
  assert.match(readFileSync('build.mjs', 'utf8'), /src\/decree\.css/);
});

test('the guided run leaves the Decree to its own card: no coach mark says it twice (FIRST-HOUR-2)', () => {
  // (DECREE-EXPLAIN had a coach mark after "Spells by your hand"; the new-player review met the Decree twice in its first fights, so the
  //  mark is gone and the card raised the first time a Decree fills tells it, in a fight with room for it)
  assert.equal(stepOf('decree'), undefined);
  assert.ok(!RUN_ORDER.includes('decree') && !RUN_ORDER.includes('spellAuto'));
  assert.ok(DECREE_STEP_LINE.length > 0, 'the line stays for the Tutorials page');
});
