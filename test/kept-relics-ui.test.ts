// KEPT-RELICS (docs/notes/kept-relics-2.md): the relics on the page, by their pure rules: the look (one function draws every relic), the
// combo mark, a rank-up's plate, the medallions kept on the screen, and where each page is wired in. (The pages themselves are checked by
// `tools/kept-relics/shots.mjs`.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LONG_ROAD } from '../src/sim/roadSave';
import { lookOf, rankDiff, rankPips, rankWord, RARITY_GRADE, PAINTED, STAND_IN, whereFound, FEAT_GONE } from '../src/relicLookRules';
import { comboWith } from '../src/relicComboRules';
import { KEPT, KEPT_IDS } from '../src/sim/keptRelics';
import { AT_START, procsIn, procTotal, sealLabel, sealLine, tallyKept, type SealTally } from '../src/relicSealRules';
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
  // (CALAMITY-GONE: the Hourglass's feat went with the Calamity, and the Dealer, who came only with it, is never named; LONG-ROAD 4: the
  //  Long Road's tenth waystone gives it while the road is on)
  assert.equal(whereFound('karnokHourglass'), "Reach the Long Road's tenth waystone (stage 100).");
  LONG_ROAD.on = false;
  assert.equal(whereFound('karnokHourglass'), FEAT_GONE);
  LONG_ROAD.on = true;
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

test("RELIC-PULSE: a relic's trigger pulses the seal once a tick and counts; a start relic neither pulses nor counts", () => {
  const kept = (id: string) => ({ kind: 'kept', id }) as never;
  // (the fight's first tick: the Signet and the Quilt set their numbers, no trigger)
  const t: SealTally = {};
  const start = [kept('squireSignet'), kept('barracksQuilt')];
  tallyKept(t, start);
  assert.deepEqual(procsIn(start), { n: 0, first: null }, 'the start relics are no trigger: no pulse');
  assert.equal(procTotal(t), 0, 'and they do not count');
  for (const id of AT_START) assert.deepEqual(procsIn([kept(id)]).n, 0, id);
  // (two Whetstone kills and a Phoenix's rise in one tick: one pulse, the count up by three, in the colour of the first)
  const tick = [kept('bloodWhetstone'), kept('phoenixFeather'), kept('bloodWhetstone')];
  tallyKept(t, tick);
  assert.deepEqual(procsIn(tick), { n: 3, first: 'bloodWhetstone' });
  assert.equal(procTotal(t), 3);
  // (the card's per-relic counts stay right, the start relics' "Since the start" too)
  assert.equal(sealLine('bloodWhetstone', t.bloodWhetstone!, true), '×2');
  assert.equal(sealLine('phoenixFeather', t.phoenixFeather!, true), 'Once');
  assert.equal(sealLine('squireSignet', t.squireSignet!, true), 'Since the start');
  // (the badge is the triggers; the three carried are named in its label and on the card)
  assert.equal(sealLabel(['squireSignet', 'barracksQuilt', 'bloodWhetstone'], 3), "The king's relics: Squire's Signet, Barracks Quilt, Blooded Whetstone · 3 acted this fight");
  assert.match(sealLabel([], 1), /· 1 acted this fight$/);
  // (nothing on the board: the flourish is gone, the fight only tells the seal)
  const main = readFileSync('src/main.ts', 'utf8');
  assert.doesNotMatch(main, /RelicFlourish|flourish\.pulse/);
  assert.match(main, /this\.seal\.events\(events\);/);
  assert.ok(!existsSync('src/relicFlourish.ts'));
  const seal = readFileSync('src/relicSeal.ts', 'utf8');
  assert.match(seal, /const \{ n, first \} = procsIn\(events\);/);
  assert.match(seal, /classList\.add\('krSealPulse'\)/);
  // (the pulse is the stylesheet's, in the relic's colour, and none with reduced motion)
  const css = readFileSync('src/keptRelics.css', 'utf8');
  assert.match(css, /#relicSeal\.krSealPulse \{ animation: krSealPulse/);
  assert.match(css, /@keyframes krSealPulse \{[^}]*var\(--krCol/);
  const still = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(still, /^@media[^@]*#relicSeal\.krSealPulse, #relicSeal\.krSealPulse \.krSealPip,[^}]*animation: none !important/, 'still for reduced motion');
  assert.doesNotMatch(css, /krFlourish|#relicFlourish/);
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
  assert.match(css, /@keyframes krSealPulse/);
});

test('where the relics are wired in: the War Council, the fight, the Sanctum, the Reliquary building, the chests, the stylesheet', () => {
  const party = readFileSync('src/party.ts', 'utf8');
  assert.match(party, /drawRelicRow\(this\.relicCtx\);/);
  assert.match(party, /save: \(\) => saveMeta\(this\.meta\)/, 'a socket set in the War Council is saved at once');
  const main = readFileSync('src/main.ts', 'utf8');
  assert.match(main, /if \(keptMode\(run\) && !run\.keptRelics\) \{\s*const load = loadoutOf\(this\.meta\);/);
  assert.match(main, /this\.seal\.events\(events\);/);
  assert.match(main, /settleKept\(this\.meta\);/);
  // (CASTLE-GATES: the Sanctum's Altar door is retired: a line says the Altar is in the Reliquary)
  assert.doesNotMatch(readFileSync('src/gacha.ts', 'utf8'), /openAltar/);
  assert.match(readFileSync('src/gacha.ts', 'utf8'), /the Relic Altar stands in the Reliquary/);
  // (the Reliquary building's card opens the Reliquary: every gate building's card opens its page, HORN-QUIET)
  assert.match(readFileSync('src/home.ts', 'utf8'), /relics: 'Open the Reliquary'/);
  assert.match(readFileSync('src/home.ts', 'utf8'), /\(g\.feature === 'relics' && !KEPT_RELICS\.on\)/);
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
