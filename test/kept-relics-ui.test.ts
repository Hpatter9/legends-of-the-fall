// KEPT-RELICS (docs/notes/kept-relics-2.md): the relics on the page, by their pure rules: the look (one function draws every relic), the
// combo mark, a rank-up's plate, the medallions kept on the screen, and where each page is wired in. (The pages themselves are checked by
// `tools/kept-relics/shots.mjs`.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { lookOf, rankDiff, rankPips, rankWord, RARITY_GRADE, PAINTED, STAND_IN, whereFound } from '../src/relicLookRules';
import { comboWith } from '../src/relicComboRules';
import { KEPT, KEPT_IDS } from '../src/sim/keptRelics';
import { flourishSpot, FLOURISH_RISE, FLOURISH_SAFE, FLOURISH_STEP } from '../src/relicSealRules';
import { relicLines } from '../src/unitInfoRules';
import type { Battle } from '../src/sim/battle';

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
  // (CASTLE-GATES: while the Calamity is hidden its feat is "not yet", and the Dealer, who comes only with it, is never named)
  assert.match(whereFound('karnokHourglass'), /^Not yet: .*Calamity/);
  for (const id of KEPT_IDS) assert.doesNotMatch(whereFound(id), /Gloaming Dealer/, id);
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

test("a relic acting pops up over the king's disc, a second beside the first; never pinned to an edge as the camera swings (CASTLE-GATES)", () => {
  const one = flourishSpot({ x: 200, y: 400 }, 0, 393, 852, 90);
  assert.deepEqual(one, { x: 200, y: 400 - FLOURISH_RISE });
  assert.equal(flourishSpot({ x: 200, y: 400 }, 1, 393, 852, 90).x, 200 + FLOURISH_STEP);
  assert.equal(flourishSpot({ x: 200, y: 400 }, 2, 393, 852, 90).x, 200 - FLOURISH_STEP);
  // (the disc off the screen, or too near an edge: over the board's middle, a third of the way down under the top bar)
  const middle = { x: 393 / 2, y: 90 + (852 - 90) * 0.3 };
  assert.deepEqual(flourishSpot({ x: -60, y: 400 }, 0, 393, 852, 90), middle);
  assert.deepEqual(flourishSpot({ x: 999, y: 10 }, 0, 393, 852, 90), middle);
  assert.deepEqual(flourishSpot({ x: 20, y: 400 }, 0, 393, 852, 90), middle, 'a disc hard by the left edge');
  assert.deepEqual(flourishSpot(null, 0, 393, 852, 90), middle, 'no disc shown');
  for (const nth of [0, 1, 2, 3]) {
    const at = flourishSpot({ x: 380, y: 400 }, nth, 393, 852, 90);
    assert.ok(at.x >= FLOURISH_SAFE.side && at.x <= 393 - FLOURISH_SAFE.side, `the ${nth}th stays clear of the sides`);
  }
});

test("the relics are not shown on the field; a hero's info card lists the three the fight carries", () => {
  const b = { keptRelics: [{ id: 'scoutLedger', rank: 2 }, { id: 'firstCrown', rank: 1 }] } as unknown as Battle;
  const lines = relicLines(b);
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^King's relic: .+ \(Common, Rank II\)$/);
  assert.match(lines[1], /^King's relic: .+ \(Unique\)$/);
  assert.deepEqual(relicLines({} as Battle), []);
  const css = readFileSync('src/keptRelics.css', 'utf8');
  assert.doesNotMatch(css, /krMedal/, 'no medallions left on the fight screen');
  assert.match(css, /@keyframes krFlourish/);
});

test('where the relics are wired in: the War Council, the fight, the Sanctum, the Reliquary building, the chests, the stylesheet', () => {
  const party = readFileSync('src/party.ts', 'utf8');
  assert.match(party, /drawRelicRow\(this\.relicCtx\);/);
  assert.match(party, /save: \(\) => saveMeta\(this\.meta\)/, 'a socket set in the War Council is saved at once');
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /if \(keptMode\(run\) && !run\.keptRelics\) \{\s*const load = loadoutOf\(this\.meta\);/);
  assert.match(main, /if \(e\.kind === 'kept'\) this\.flourish\.pulse\(e\.id\)/);
  assert.match(main, /settleKept\(this\.meta\);/);
  // (CASTLE-GATES: the Sanctum's Altar door is retired: a line says the Altar is in the Reliquary)
  assert.doesNotMatch(readFileSync('src/gacha.ts', 'utf8'), /openAltar/);
  assert.match(readFileSync('src/gacha.ts', 'utf8'), /the Relic Altar stands in the Reliquary/);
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

test('each relic wears its own painting and glow (ART-WIRE-6b), the three folded in their run relic\'s, no stand-in left', () => {
  for (const id of KEPT_IDS) {
    const l = lookOf(id, 1);
    assert.ok(l.art, `${id} has a picture`);
    assert.ok(existsSync(`src/art/${l.art}`), `${id}: ${l.art} is a painting the game has`);
    if (PAINTED.has(id)) {
      assert.equal(l.art, `relics/${id}.webp`);
      assert.equal(l.glow, `relics/${id}-glow.webp`);
      assert.ok(existsSync(`src/art/${l.glow}`), `${id}: its glow is packed`);
    } else assert.equal(l.glow, null);
  }
  assert.equal(PAINTED.size + 3, KEPT_IDS.length);
  assert.deepEqual(Object.keys(STAND_IN), []);
  for (const id of ['greatEmber', 'phoenixFeather', 'firstCrown'] as const) assert.ok(!PAINTED.has(id) && KEPT[id].art);
  // (the glow breathes, and stands still for reduced motion and the saver)
  const css = readFileSync('src/keptRelics.css', 'utf8');
  assert.match(css, /\.krIcon \.krGlow \{[^}]*animation: krGlow/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{\s*\.krIcon \.krGlow \{ animation: none/);
  assert.match(css, /html\.lowPower \.krIcon \.krGlow \{ animation: none/);
});
