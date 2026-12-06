// KEPT-RELICS (docs/notes/kept-relics-2.md): the relics on the page, by their pure rules: the look (one function draws every relic), the
// combo mark, a rank-up's plate, the medallions kept on the screen, and where each page is wired in. (The pages themselves are checked by
// `tools/kept-relics/shots.mjs`.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { lookOf, medalSpot, MEDAL_EDGE, MEDAL_PX, rankDiff, rankPips, rankWord, RARITY_GRADE, STAND_IN, whereFound } from '../src/relicLookRules';
import { comboWith } from '../src/relicComboRules';
import { KEPT, KEPT_IDS } from '../src/sim/keptRelics';

test('every relic has a look: its rarity\'s grade frame, its painting or its letter, pips by rank, a silhouette while locked', () => {
  for (const id of KEPT_IDS) {
    const l = lookOf(id, 1);
    assert.equal(l.grade, RARITY_GRADE[KEPT[id].rarity]);
    assert.ok(l.art || /^[A-Z]$/.test(l.glyph), id);
    assert.equal(lookOf(id, 0).locked, true);
    assert.ok(whereFound(id).length > 10, id);
  }
  // (the three folded in from the Boons wear the Boons' paintings)
  assert.equal(lookOf('phoenixFeather', 1).art, 'relics/phoenix.webp');
  assert.equal(lookOf('greatEmber', 1).art, 'relics/emberRuby.webp');
  assert.equal(lookOf('firstCrown', 1).art, 'relics/sunCrown.webp');
  assert.deepEqual(rankPips('squireSignet', 3), [true, true, true, false, false]);
  assert.deepEqual(rankPips('firstCrown', 1), []);
  assert.equal(rankWord('squireSignet', 4), 'Rank IV');
  assert.equal(rankWord('lichPhylactery', 1), 'Unique');
  assert.match(whereFound('weakCodex'), /Infernal Host/);
  assert.match(whereFound('karnokHourglass'), /Karnok/);
});

test("a rank-up's plate says what went up", () => {
  assert.deepEqual(rankDiff('squireSignet', 1, 5), ['Attack +6% → +14%']);
  assert.deepEqual(rankDiff('marrowChalice', 1, 5), ['Lives +1 → +3', 'Rise after 4 s → 2.5 s']);
  assert.deepEqual(rankDiff('weakCodex', 1, 5), ['Weakness ×1.4 → ×1.5']);
});

test('the gold combo mark: a relic that plays off the party, the army ahead or the other relics set', () => {
  // (the Orcs are weak to Guardians and Marksmen)
  assert.equal(comboWith('scoutLedger', { kinds: ['archer'], army: 'orcs', set: [] }), true);
  assert.equal(comboWith('scoutLedger', { kinds: ['wizard'], army: 'orcs', set: [] }), false);
  assert.equal(comboWith('weakCodex', { kinds: ['archer'], set: [] }), false, 'no army ahead, no weakness');
  // (the lives relics with each other; the Decree's horn and crown together)
  assert.equal(comboWith('mourningBell', { kinds: [], set: ['mourningBell', 'marrowChalice'] }), true);
  assert.equal(comboWith('mourningBell', { kinds: [], set: ['mourningBell'] }), false);
  assert.equal(comboWith('heraldHorn', { kinds: [], set: ['firstCrown'] }), true);
  assert.equal(comboWith('squireSignet', { kinds: ['knight', 'cleric'], set: [] }), false, 'a plain number combos with nothing');
});

test("the fight's medallions sit under the king's disc, kept wholly inside the screen", () => {
  const mid = medalSpot({ x: 200, y: 400 }, 3, 393, 852);
  assert.equal(mid.x, 200);
  const left = medalSpot({ x: -60, y: 400 }, 3, 393, 852);
  const half = (3 * MEDAL_PX + 2 * 3) / 2;
  assert.equal(left.x, half + MEDAL_EDGE);
  const right = medalSpot({ x: 999, y: 2000 }, 3, 393, 852);
  assert.equal(right.x, 393 - half - MEDAL_EDGE);
  assert.ok(right.y + MEDAL_PX <= 852);
});

test('where the relics are wired in: the War Council, the fight, the Sanctum, the Reliquary building, the chests, the stylesheet', () => {
  const party = readFileSync('src/party.ts', 'utf8');
  assert.match(party, /drawRelicRow\(this\.relicCtx\);/);
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /if \(keptMode\(run\) && !run\.keptRelics\) \{\s*const load = loadoutOf\(this\.meta\);/);
  assert.match(main, /if \(e\.kind === 'kept'\) this\.medals\.pulse\(e\.id\)/);
  assert.match(main, /settleKept\(this\.meta\);/);
  assert.match(readFileSync('src/gacha.ts', 'utf8'), /openAltar\(this\.meta, \(\) => this\.refresh\(\)\)/);
  assert.match(readFileSync('src/home.ts', 'utf8'), /if \(id === 'armoury' && KEPT_RELICS\.on\)/);
  assert.match(readFileSync('src/chestStash.ts', 'utf8'), /if \(it\.type === 'relic' && it\.relic\) return relicIcon/);
  assert.match(readFileSync('build.mjs', 'utf8'), /readFileSync\('src\/keptRelics\.css', 'utf8'\)/);
  // (every relic menu is the standard ornate menu: none sets its own dialog)
  for (const f of ['relicCouncil', 'reliquaryView', 'relicAltar']) {
    const src = readFileSync(`src/${f}.ts`, 'utf8');
    assert.match(src, /ornateMenu\(\{/, f);
    assert.doesNotMatch(src, /role', 'dialog'/, f);
  }
  // (reduced motion and the battery saver stop every loop)
  const css = readFileSync('src/keptRelics.css', 'utf8');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /html\.lowPower \.krIcon \.krCombo/);
});

test('until its own painting lands, each relic wears the nearest painted run relic, kept in one map', () => {
  for (const id of KEPT_IDS) {
    const art = lookOf(id, 1).art;
    assert.ok(art, `${id} has a picture`);
    assert.ok(existsSync(`src/art/${art}`), `${id}: ${art} is a painting the game has`);
  }
  assert.equal(STAND_IN.karnokHourglass, 'hourglass');
  // (the three folded in wear their own, not a stand-in)
  for (const id of ['greatEmber', 'phoenixFeather', 'firstCrown'] as const) assert.equal(STAND_IN[id], undefined);
});
