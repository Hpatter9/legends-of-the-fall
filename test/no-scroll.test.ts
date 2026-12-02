// NO-SCROLL (docs/notes/no-scroll.md, `src/pagerRules.ts`): a long list is shown as pages that fit the room, never a scroll. How many fit,
// which page a thing is on, how a swipe turns the page; and the two pilot pages (the Spells tab, Your company) are drawn with them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clampPage, gridFit, pageCount, pageItems, pageOf, rowsFit, SWIPE_FAR, swipeTurn, turnPage } from '../src/pagerRules';

test('a page holds as many whole tiles as its room fits, and at least one', () => {
  // (the Spells grid at 360x780: about 340 px across and 320 down, tiles of 76 x 96 with 6 between: four across, three down)
  assert.deepEqual(gridFit(340, 320, 76, 96, 6), { cols: 4, rows: 3, per: 12 });
  assert.deepEqual(gridFit(340, 300, 76, 96, 6), { cols: 4, rows: 3, per: 12 }, 'three rows need 300 px with their gaps');
  assert.deepEqual(gridFit(340, 299, 76, 96, 6), { cols: 4, rows: 2, per: 8 }, 'a pixel short and the third row goes to the next page');
  assert.deepEqual(gridFit(10, 10, 76, 96, 6), { cols: 1, rows: 1, per: 1 }, 'never no room at all');
  assert.equal(rowsFit(460, 62, 6), 6);
  assert.equal(rowsFit(0, 62, 6), 1);
});

test('pages: how many, which page a thing is on, and what is on a page', () => {
  const list = Array.from({ length: 25 }, (_, i) => i);
  assert.equal(pageCount(25, 12), 3);
  assert.equal(pageCount(24, 12), 2);
  assert.equal(pageCount(0, 12), 1, 'an empty list still has its one page');
  assert.equal(pageOf(0, 12), 0);
  assert.equal(pageOf(11, 12), 0);
  assert.equal(pageOf(12, 12), 1);
  assert.equal(pageOf(-1, 12), 0, 'a thing not on the list: the first page');
  assert.deepEqual(pageItems(list, 1, 12), list.slice(12, 24));
  assert.deepEqual(pageItems(list, 2, 12), [24]);
  assert.deepEqual(pageItems(list, 9, 12), [24], 'a page past the end shows the last');
});

test('a list that shrinks (a search, a filter) keeps its page only while the page is there', () => {
  assert.equal(clampPage(2, 30, 12), 2);
  assert.equal(clampPage(2, 13, 12), 1);
  assert.equal(clampPage(2, 0, 12), 0);
  assert.equal(clampPage(-3, 30, 12), 0);
});

test('a swipe across turns the page one way or the other; a tap or a drag down does not', () => {
  assert.equal(swipeTurn(-SWIPE_FAR, 0), 1, 'a finger going left brings the next page');
  assert.equal(swipeTurn(SWIPE_FAR + 20, 5), -1, 'going right, the page before');
  assert.equal(swipeTurn(-(SWIPE_FAR - 1), 0), 0, 'too short');
  assert.equal(swipeTurn(-60, 60), 0, 'as much down as across is not a swipe');
  assert.equal(swipeTurn(2, 1), 0, 'a tap');
  assert.equal(turnPage(0, -1, 30, 12), 0, 'nothing before the first');
  assert.equal(turnPage(2, 1, 30, 12), 2, 'nothing after the last');
  assert.equal(turnPage(0, 1, 30, 12), 1);
});

test('the rules are pure', () => {
  assert.doesNotMatch(readFileSync('src/pagerRules.ts', 'utf8'), /document\.|window\.|pixi|Math\.random|Date\.now/);
});

test('the Spells tab: tiles a page at a time, each opening a standard card with Rank up and Equip; the school and marks as cards', () => {
  const src = readFileSync('src/spellbook.ts', 'utf8');
  assert.match(src, /makePager\(grid/);
  assert.match(src, /gridFit\(/);
  assert.match(src, /ornateMenu\(\{ id: 'spellCard'/);
  assert.match(src, /rankUp\(m, id\)/);
  assert.match(src, /equipSpell\(l, id, sc\.id, openN\)/);
  assert.match(src, /unequipSpell\(l, id\)/);
  assert.match(src, /ornateMenu\(\{ id: 'spellSchool'/);
  assert.match(src, /ornateMenu\(\{ id: 'spellMarks'/);
  assert.doesNotMatch(src, /<details|'details'/, 'no folds that make the page grow');
  const css = readFileSync('src/paintedSpells.css', 'utf8');
  assert.match(css, /\.lbWrap \{ overflow: hidden;/, 'the tab itself does not scroll');
});

test('Your company: paged cards, a search that starts again at page one, and the heroes still to find in their own paged sheet', () => {
  const src = readFileSync('src/menuHeroes.ts', 'utf8');
  assert.match(src, /makePager\(grid, 'Your company'/);
  assert.match(src, /search\.addEventListener\('input', \(\) => \{ pager\.go\(0\); render\(\); \}\)/);
  assert.match(src, /changed: \(\) => \{ pager\.go\(0\); render\(\); \}/, 'a sort or filter too');
  assert.match(src, /ornateMenu\(\{ id: 'rosterSecrets'/);
  assert.match(src, /makePager\(list, 'Still to find'/);
  assert.match(src, /'hallDoor'/, 'the Hall line keeps the class its tutorial lights');
  assert.match(readFileSync('src/keepKingdom.css', 'utf8'), /\.heroRoster\.rosPaged \{[^}]*overflow: hidden;/);
});
