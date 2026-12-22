// FIX-WORDS (docs/notes/fix-words.md): the tutorials' and the tips' words held to the sim's own constants, and to the game as it is
// now, so a number changed in the sim (or a feature taken away) cannot leave a line behind that says otherwise.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clockWords } from '../src/duelRules';
import { STEPS } from '../src/firstStepsRules';
import { ULT_LEVEL } from '../src/sim/abilities';
import { gateOf } from '../src/sim/castleGates';
import { duelMs } from '../src/sim/duel';
import { AUTO_RUNES_STARS, FEATURES } from '../src/sim/featureUnlocks';
import { RESTED_RUNS, RESTED_XP } from '../src/sim/hall';
import { SKILL2_LEVEL, SKILL3_LEVEL } from '../src/sim/heroKits';
import { HUNT } from '../src/sim/hunt';
import { LIVES, REVIVE_MS } from '../src/sim/lives';
import { SPELLS_NEED } from '../src/sim/modeUnlock';
import { MAX_GRADE } from '../src/sim/run';
import { KING_SLOTS } from '../src/sim/kingTree';
import { SPARE } from '../src/sim/spare';
import { SLOT_STARS } from '../src/sim/spellSlots';
import { LEVEL_POINT_EVERY } from '../src/sim/talents';
import { TIPS } from '../src/tips';
import { TUTORIALS, tutorialOf } from '../src/tutorialRules';

const NUMBER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'fifth'];
const words = (id: string): string => {
  const t = tutorialOf(id);
  assert.ok(t, `the tutorial ${id}`);
  return `${t.title} ${t.lines.join(' ')}`;
};
const when = (id: string): string => tutorialOf(id)!.when;

test('the tutorials name the levels, stars and counts the sim uses', () => {
  assert.ok(words('secondSkill').includes(`level ${SKILL2_LEVEL} opens a second skill`), 'the second skill’s level');
  assert.ok(words('secondSkill').includes(`level ${SKILL3_LEVEL} a third`), 'the third skill’s level');
  assert.equal(when('secondSkill'), `A hero at level ${SKILL2_LEVEL}`);
  assert.ok(words('ultimates').includes(`level ${ULT_LEVEL}`), 'the ultimate’s level');
  assert.equal(when('ultimates'), `A hero at level ${ULT_LEVEL}`);
  assert.equal(when('talents'), `A hero at level ${LEVEL_POINT_EVERY}`);
  assert.ok(words('autoMerge').includes(`up to grade ${NUMBER[MAX_GRADE]}`), 'the top grade of a merge');
  assert.equal(when('autoMerge'), `The ${ORDINAL[FEATURES.autoMerge.army! + 1]} army beaten`);
  assert.equal(when('autoPlace'), `The ${ORDINAL[FEATURES.autoPlace.army! + 1]} army beaten`);
  assert.equal(when('autoRunes'), `${AUTO_RUNES_STARS} army stars`);
  assert.ok(when('spellSlots').startsWith(`${SLOT_STARS[1]} army stars`), 'the second slot’s stars');
  assert.ok(when('spellSlots').includes(gateOf('spells').name), 'the second slot waits for the building that opens the spells');
  assert.ok(words('spellSlots').includes(`${NUMBER[KING_SLOTS]} spells into every fight`), 'the king’s battle slots');
  assert.doesNotMatch(words('spellSlots'), /stars open/, 'no star opens a slot: the three are open from the start');
  assert.equal(when('chapel'), `${SPELLS_NEED} army stars`);
  assert.ok(when('eidolons').includes(gateOf('eidolons').name), 'the Eidolons wait for their building');
  assert.ok(when('hall').includes(gateOf('heroes').name), 'the Hall’s tutorial waits for the Hall');
  assert.ok(words('hall').includes(`${NUMBER[RESTED_RUNS]} army runs`), 'the runs a rested hero sat out');
  assert.equal(RESTED_XP, 0.5, 'the tutorial says "half again the XP"');
  assert.ok(words('hunts').toLowerCase().includes(`${NUMBER[HUNT.price]} war trophies`), 'a hunt’s price');
  assert.ok(words('spare').includes(`${NUMBER[SPARE.runs]} runs`), 'the Informant’s runs');
  assert.ok(words('duels').includes(clockWords(duelMs())), 'the duel’s clock');
});

test('the tips and the coach name the lives, grades and slots the sim uses', () => {
  assert.ok(TIPS.retry.text.includes(`shares ${NUMBER[LIVES]}`) && TIPS.retry.text.includes(`after ${REVIVE_MS / 1000} seconds`), 'the lives tip');
  assert.ok(TIPS.summon.text.includes(`up to grade ${NUMBER[MAX_GRADE]}`), 'the merge tip');
  assert.ok(TIPS.summon.text.includes(`Beating the ${ORDINAL[FEATURES.autoMerge.army! + 1]} army unlocks Auto merge`), 'the Auto merge tip');
  assert.ok(TIPS.spellbook.text.toLowerCase().includes(`${NUMBER[KING_SLOTS]} spells ride into every fight`), 'the spellbook tip');
  assert.doesNotMatch(TIPS.mana.text, /begin with Heal|slots open/, 'a king begins with its own school’s first two, and no star opens a slot');
  const lives = STEPS.find((s) => s.id === 'lives' || s.title === 'Ten lives');
  assert.ok(lives, 'the coach’s lives step');
  assert.ok(lives.line.includes(`${NUMBER[LIVES]} lives`) && lives.line.includes(`${NUMBER[REVIVE_MS / 1000]} seconds`), 'the coach’s lives line');
});

test('no tutorial, tip or coach line names a thing that is gone', () => {
  const gone = /weekly trial|calamity|last stand|\bassault\b|drill yard|smithy|\btavern\b|rarity|\bhearts?\b|auto spells?|legends of the fall|developer page|sideways|landscape|\bgear\b|\bdais\b/i;
  const lines = [...TUTORIALS.flatMap((t) => [t.title, t.when, ...t.lines]), ...Object.values(TIPS).map((t) => t.text), ...STEPS.flatMap((s) => [s.title, s.line])];
  for (const line of lines) assert.ok(!gone.test(line), `"${line}" names a thing that is gone`);
});

// FIX-RULES: the screens builder's words faults.
test('FIX-RULES: one way of writing numbers, no leader named twice, a plural ore', async () => {
  const { commas } = await import('../src/sim/numWords');
  assert.equal(commas(12850), '12,850');
  assert.equal(commas(950), '950');
  const { rewardWords } = await import('../src/sim/rewardWords');
  assert.match(rewardWords({ crowns: 12850 }), /12,850 crowns/);
  const { readFileSync } = await import('node:fs');
  // every pay-back notice and page that names a sum of crowns writes it through `commas`
  for (const f of ['src/sim/trialGone.ts', 'src/sim/standGone.ts', 'src/sim/calamityGone.ts', 'src/sim/assaultGone.ts', 'src/sim/lectern.ts', 'src/sim/armyStars.ts', 'src/achievementsView.ts', 'src/codexView.ts', 'src/shopView.ts']) {
    assert.doesNotMatch(readFileSync(f, 'utf8'), /\$\{(?![^}]*(?:commas\(|toLocaleString))[^{}`]+\} crowns\b/, `${f} writes crowns without the comma`);
  }
  // an army's blurb that names its leader is not followed by "Led by" again
  assert.match(readFileSync('src/sim/sceneReveal.ts', 'utf8'), /\\bled by\\b\/i\.test\(next\.blurb\)/);
  // a plural ore's line agrees with it, and the cards about a hero are titled with the hero's own name
  assert.match(readFileSync('src/awakenView.ts', 'utf8'), /\? 'drop' : 'drops'/);
  for (const f of ['src/talentView.ts', 'src/tomeView.ts']) assert.doesNotMatch(readFileSync(f, 'utf8'), /(title|eyebrow): UNITS\[kind\]\.name/, f);
});

// FIX-RULES: the owner's "ravens are called stones", and "the The Labyrinth": every source file's words walked.
test('FIX-RULES: no line pays "stones" for ravens, and no army is "the The"', async () => {
  const { readdirSync, readFileSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { ARMIES, midArmy } = await import('../src/sim/armies');
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
  const files = walk('src').filter((f) => f.endsWith('.ts') && !/updates\.ts$|ArtData\.ts$|artData\.ts$/.test(f));
  // the lines of code, not of comment
  const code = (f: string): string[] => readFileSync(f, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).map((l) => l.replace(/\/\/ .*$/, ''));
  // (1) the summoning currency is ravens in every word a player reads: a count of "stones", or "summoning stones", in a string is the old word
  const stones = /(\$\{[^}`]*\}|\d) ?(summoning )?stones?\b(?! of (lion|gristle))|summoning stones?/i;
  for (const f of files) for (const l of code(f)) {
    const strings = l.match(/'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g) ?? [];
    for (const s of strings) assert.ok(!stones.test(s), `${f}: ${s.slice(0, 120)} pays stones, not ravens`);
  }
  // (2) an army's name after "the" goes through `midArmy` (or `theArmy`), so "The Labyrinth" is never "the The Labyrinth"
  for (const a of ARMIES) {
    assert.doesNotMatch(midArmy(a.name), /the The /i, a.name);
    assert.match(midArmy(a.name), /^the [A-Z]/, a.name);
  }
  const bare = /\b[Tt]he \$\{[^}`]*\b(army|a|other\.army|ARMIES[^}]*)\??\.name\b[^}`]*\}|\b[Tt]he \$\{informantArmy\(/;
  for (const f of files) for (const l of code(f)) {
    if (/\.replace\(\/\^The \//.test(l)) continue;
    assert.ok(!bare.test(l), `${f}: an army's name after a bare "the": ${l.trim().slice(0, 140)}`);
  }
  const { campWarning } = await import('../src/campAdviceRules');
  assert.equal(typeof campWarning, 'function');
});

// FIX-RULES: "cleared in 1 fights". A count that can be one agrees with its noun, through `count`.
test('FIX-RULES: a count of one is not plural', async () => {
  const { count } = await import('../src/sim/numWords');
  assert.equal(count(1, 'fight'), '1 fight');
  assert.equal(count(2, 'fight'), '2 fights');
  assert.equal(count(0, 'wave'), '0 waves');
  assert.equal(count(1, 'hero', 'heroes'), '1 hero');
  assert.equal(count(12850, 'crown'), '12,850 crowns');
  const { rewardWords } = await import('../src/sim/rewardWords');
  assert.match(rewardWords({ crowns: 1 }), /^1 crown$/);
  const { readFileSync } = await import('node:fs');
  // the lines that end a run, open chests and name a sum of crowns write their counts through it
  const main = readFileSync('src/main.ts', 'utf8');
  assert.doesNotMatch(main, /\$\{[^{}`]*\} (fights|waves cleared|heroes owned|hires)\b/);
  for (const f of ['src/chestStash.ts', 'src/sim/questBattles.ts', 'src/sim/rewardWords.ts', 'src/keepBuildRules.ts']) assert.match(readFileSync(f, 'utf8'), /\bcount\(/, f);
});

// FIX-RULES: four small faults from the screens builder's walk.
test('FIX-RULES: no doubled quote marks, no "5 of 4", no "longer; longer again"', async () => {
  const { saidLine } = await import('../src/questBoardRules');
  assert.equal(saidLine('Safe roads.'), '“Safe roads.”');
  assert.equal(saidLine('"The hideout shuts its door at the last bell."'), '“The hideout shuts its door at the last bell.”');
  assert.equal(saidLine('"Get me there," they said. "Quickly."'), '“Get me there,” they said. “Quickly.”');
  const { QUESTS } = await import('../src/sim/questData');
  for (const q of QUESTS) for (const w of [...(q.offer ?? []), ...(Array.isArray(q.done) ? q.done : [])]) assert.doesNotMatch(saidLine(w), /^“["“]|["”]”$/, `${q.id}: ${w.slice(0, 60)}`);
  const { levelSteps } = await import('../src/sim/skillLevels');
  const { LV5 } = await import('../src/sim/kits/lv5');
  for (const key of ['Whirlwind', ...Object.keys(LV5)]) assert.doesNotMatch(levelSteps(key)[4], /longer.*longer/, key);
  const { sumWords } = await import('../src/sim/asideKeep');
  assert.equal(sumWords({ heroes: 1, crowns: 12850, waves: 1 } as never), '1 hero, 12,850 crowns and 1 army wave won');
});
