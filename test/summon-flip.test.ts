// SUMMON-FLIP (docs/notes/summon-flip.md; the owner: "I want the cards when summoning to not show or flip automatically. They need to be
// clicked on or have a button for flip all. Make them the center point of that screen with no other info until they're all flipped and
// summons get their reveal."): every pull a card, face down; nothing turns by itself; a tap or "Flip all" turns them; the rest of the
// screen is hidden until every card is turned and the new heroes' reveals have played, which come only after the last turn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deckOf, drawOrder, flipAllTimes, spreadFit, stageHeld } from '../src/render/summonRules';
import type { Pull } from '../src/sim/meta';

const shard = (kind: string, lucky = false): Pull => ({ kind, isNew: false, shards: 1, ...(lucky ? { lucky } : {}) });
const hero = (kind: string): Pull => ({ kind, isNew: true, shards: 0 });
const gacha = readFileSync('src/gacha.ts', 'utf8');
const reveal = gacha.slice(gacha.indexOf('  private reveal(got: Pull[]): void {'), gacha.indexOf('  /** How many cards hold the stage now'));

test('every pull is a card, in the order drawn, its back hinting at what lies under it', () => {
  const got = [shard('a'), hero('h1'), shard('b', true), shard('c'), hero('h2')];
  const deck = deckOf(got);
  assert.deepEqual(deck.map((c) => c.idx), [0, 1, 2, 3, 4]);
  assert.deepEqual(deck.map((c) => c.hint), ['plain', 'hero', 'lucky', 'plain', 'hero']);
  assert.deepEqual(deck.filter((c) => c.hero).map((c) => c.idx), drawOrder(got).heroes);
  // (a new hero's card turns to a sealed face: who it is waits for its reveal)
  assert.match(reveal, /if \(c\.hero\) front\.append\(sealedFace\(\)\);/);
});

test('nothing turns by itself: no card is turned but by its own tap or by "Flip all"', () => {
  // (the cards' own timing is gone, and the draw sets no timer that turns a card)
  assert.doesNotMatch(gacha, /cardTimes|revealTimers\.push\(window\.setTimeout\(\(\) => card\.click\(\)/);
  assert.equal((reveal.match(/\.click\(\)/g) ?? []).length, 0, 'the draw itself clicks no card');
  assert.match(reveal, /turn\.addEventListener\('click', up\);/);
  // (the one place that turns cards for the player: "Flip all", the cards still face down, staggered)
  assert.match(gacha, /\$\('revealAll'\)\.addEventListener\('click', \(\) => \{\n\s*const down = this\.revealCards\.filter\(card => !card\.parentElement\?\.classList\.contains\('up'\)\);/);
  assert.match(gacha, /flipAllTimes\(down\.length\)\.forEach\(\(ms, i\) => \(ms \? this\.revealTimers\.push\(window\.setTimeout\(\(\) => down\[i\]\.click\(\), ms\)\) : down\[i\]\.click\(\)\)\);/);
  assert.match(readFileSync('src/index.html', 'utf8'), /<div id="flipFoot" hidden><button id="revealAll">Flip all<\/button><\/div>/);
});

test('"Flip all" turns every card still face down, one after another', () => {
  for (const n of [1, 3, 10]) {
    const t = flipAllTimes(n);
    assert.equal(t.length, n, 'a time for every card');
    assert.equal(t[0], 0);
    assert.ok(t.every((x, i) => i === 0 || x > t[i - 1]));
  }
});

test('the cards hold the stage alone until every one is turned and the reveals have played', () => {
  assert.equal(stageHeld(0, 10), true);
  assert.equal(stageHeld(9, 10), true);
  assert.equal(stageHeld(10, 10), false);
  assert.equal(stageHeld(0, 1), true);
  // (the draw puts the sanctum on the stage; only the end of the reveals lets it go)
  assert.match(reveal, /\$\('gacha'\)\.classList\.add\('hasResults', 'flipStage'\);/);
  assert.match(gacha, /\$\('gacha'\)\.classList\.remove\('flipStage'\);\n\s*\$\('resultIntro'\)\.hidden = false;\n\s*if \(totals\) totals\.hidden = false;/);
  // (the stage hides the heading and stones, the draw buttons, the result line, the pity line, the rules, the row, the collection and
  // the totals)
  const css = readFileSync('src/summonFlip.css', 'utf8');
  for (const part of ['#gacha.flipStage > header', '#gacha.flipStage .gachaActions', '#gacha.flipStage #resultIntro', '#gacha.flipStage #pity', '#gacha.flipStage #summonRules', '#gacha.flipStage #nearRow', '#gacha.flipStage #collectionPanel', '#gacha.flipStage #reveal .tarotTotals']) assert.ok(css.includes(part), part);
  assert.match(css, /\{ display: none !important; \}/);
  assert.match(readFileSync('build.mjs', 'utf8'), /src\/summonFlip\.css/);
});

test('the reveals come only after the last turn', () => {
  // (the last turn, and only the last, calls `allTurned`, which alone sets the reveals going)
  assert.match(reveal, /turned\+\+;\n\s*if \(stageHeld\(turned, deck\.length\)\) return;\n\s*allTurned\(\);/);
  assert.equal((gacha.match(/this\.playJoins\(/g) ?? []).length, 1, 'one way to the reveals');
  assert.match(reveal, /const allTurned = \(\): void => \{[\s\S]*?void this\.playJoins\(got, batch, totals\)/);
});

test('the cards are as large as fits: one big, ten in a neat grid', () => {
  // (an upright phone's sanctum less the Flip all button's room)
  const ten = spreadFit(10, 353, 680, 44, 8, 240);
  assert.equal(ten.cols * ten.rows >= 10, true);
  // (larger than the old spread's five across, about 67 px on this phone)
  assert.ok(ten.cardW > 67, `ten cards ${ten.cardW} px wide`);
  // (nothing wider fits: one column more or fewer gives a smaller card)
  for (const cols of [ten.cols - 1, ten.cols + 1]) {
    if (cols < 1) continue;
    const rows = Math.ceil(10 / cols);
    const w = Math.min((353 - 8 * (cols - 1)) / cols, ((680 - 8 * (rows - 1)) / rows - 44) / 1.5);
    assert.ok(Math.floor(w) <= ten.cardW);
  }
  const one = spreadFit(1, 353, 760, 70, 0, 300);
  assert.equal(one.cols, 1);
  assert.equal(one.cardW, 300, 'a single card as large as it is allowed');
});

test('reduced motion: a turn is an instant swap, with no flip and no lift', () => {
  const css = readFileSync('src/summonFlip.css', 'utf8');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*\.tarotTurn > \.tarotSide \{ transition: none !important; \}[\s\S]*\.tarotTurn \{ animation: none !important; \}/);
  assert.match(reveal, /if \(!reduced\) cardFlourish\(turn\);/);
});
