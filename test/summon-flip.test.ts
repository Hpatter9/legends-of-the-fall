// SUMMON-FLIP (docs/notes/summon-flip.md), told again by RAVENS stage 2 (docs/notes/ravens-2.md): the owner's tarot cards gave way to the
// Rookery's flight (the director's brief: "ravens flying out to each hero's region, reports coming back with the hero's line, and a hero
// answering"). What SUMMON-FLIP asked of the screen stands: the draw holds the stage alone, with no other info, until it is told and the
// new heroes' arrivals have played, which come only after it; "Skip" (once "Flip all") ends it at once. The rules of the old cards
// (`deckOf`, `flipAllTimes`, `spreadFit`, `stageHeld`) keep their own tests below.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deckOf, drawOrder, flipAllTimes, spreadFit, stageHeld } from '../src/render/summonRules';
import { CALM_AT, flightPlan } from '../src/rookeryRules';
import type { Pull } from '../src/sim/meta';

const shard = (kind: string, lucky = false): Pull => ({ kind, isNew: false, shards: 1, ...(lucky ? { lucky } : {}) });
const hero = (kind: string): Pull => ({ kind, isNew: true, shards: 0 });
const gacha = readFileSync('src/gacha.ts', 'utf8');
const reveal = gacha.slice(gacha.indexOf('  private reveal(got: Pull[]): void {'), gacha.indexOf('  /** The summary line once a draw has been shown in full. */'));

test('every pull is a raven, its reply landing in the order drawn, the heroes who answer last with their tokens', () => {
  const got = [shard('knight'), hero('samurai'), shard('archer', true), shard('wizard'), hero('cleric')];
  const plan = flightPlan(got, null);
  assert.equal(plan.ravens.length, got.length);
  assert.deepEqual(plan.order, [...drawOrder(got).cards, ...drawOrder(got).heroes]);
  assert.deepEqual(plan.ravens.filter((r) => r.token).map((r) => r.idx), drawOrder(got).heroes);
  // (the old cards' rule stands for what each pull is)
  assert.deepEqual(deckOf(got).map((c) => c.hint), ['plain', 'hero', 'lucky', 'plain', 'hero']);
});

test('the flight plays by itself; "Skip" brings every raven home at once', () => {
  assert.match(gacha, /\$\('revealAll'\)\.addEventListener\('click', \(\) => \{\n\s*\$\('flipFoot'\)\.hidden = true;\n\s*this\.flight\?\.skip\(\);/);
  assert.match(readFileSync('src/index.html', 'utf8'), /<div id="flipFoot" hidden><button id="revealAll">Skip<\/button><\/div>/);
  assert.equal((reveal.match(/\.click\(\)/g) ?? []).length, 0, 'the draw itself presses nothing');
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
  // (the draw puts the Rookery on the stage; only the end of the arrivals lets it go)
  assert.match(reveal, /\$\('gacha'\)\.classList\.add\('hasResults', 'flipStage'\);/);
  assert.match(gacha, /\$\('gacha'\)\.classList\.remove\('flipStage'\);\n\s*\$\('resultIntro'\)\.hidden = false;/);
  // (the stage hides the heading and stones, the draw buttons, the result line, the pity line, the rules, the row, the collection and
  // the totals)
  const css = readFileSync('src/summonFlip.css', 'utf8');
  for (const part of ['#gacha.flipStage > header', '#gacha.flipStage .gachaActions', '#gacha.flipStage #resultIntro', '#gacha.flipStage #pity', '#gacha.flipStage #summonRules', '#gacha.flipStage #nearRow', '#gacha.flipStage #collectionPanel', '#gacha.flipStage #relicAltarNote']) assert.ok(css.includes(part), part);
  assert.match(css, /\{ display: none !important; \}/);
  assert.match(readFileSync('build.mjs', 'utf8'), /src\/summonFlip\.css/);
});

test('the arrivals come only after the flight', () => {
  // (the flight's end, and only it, sets the arrivals going)
  assert.equal((gacha.match(/this\.playJoins\(/g) ?? []).length, 1, 'one way to the arrivals');
  assert.match(reveal, /onDone: \(\) => \{[\s\S]*?void this\.playJoins\(got, batch\)/);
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

test('reduced motion: no flight, every reply in at once, nothing beating or pressing', () => {
  const got = [shard('knight'), hero('samurai'), shard('archer')];
  const plan = flightPlan(got, 'swamp', true);
  assert.ok(plan.ravens.every((r) => r.outAt === 0 && r.homeAt === CALM_AT));
  assert.equal(plan.lost?.at, CALM_AT);
  const css = readFileSync('src/summonFlip.css', 'utf8');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n\s*\.rkRaven \.rkWing \{ animation: none !important; \}\n\s*\.rkSeal \.rkSealWax, \.rkSeal \.rkSealRing, \.rkReport\.fresh \{ animation: none !important; \}/);
  assert.match(reveal, /\$\('flipFoot'\)\.hidden = reduced;/);
});
