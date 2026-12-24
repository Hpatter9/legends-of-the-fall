// FIRST-HOUR (docs/notes/first-hour.md): the rules fixed after playing a new save's first hour.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roman } from '../src/sim/roman';
import { LOADING_TIPS } from '../src/quipData';
import { modeOpen } from '../src/sim/modeUnlock';
import { newMeta } from '../src/sim/meta';
import { sceneList } from '../src/sim/sceneRules';
import { FOE_ENTRIES, whereMet } from '../src/sim/codex';
import { ALL_HEROES } from '../src/sim/units';
import { ARMIES } from '../src/sim/armies';
import { hireHintWords } from '../src/hireHint';
import { tutorialOf } from '../src/tutorialRules';

test('a hero\'s card number is a true Roman numeral for every hero', () => {
  assert.equal(roman(67), 'LXVII');
  assert.equal(roman(69), 'LXIX');
  assert.equal(roman(75), 'LXXV');
  assert.equal(roman(18), 'XVIII');
  assert.equal(roman(40), 'XL');
  assert.equal(roman(49), 'XLIX');
  assert.equal(roman(90), 'XC');
  for (let n = 1; n <= Math.max(100, ALL_HEROES.length); n++) assert.match(roman(n), /^(C|XC|L?X{0,3}|XL)(IX|IV|V?I{0,3})$/, `${n}`);
});

test('no loading tip names a mode that is gone, and plenty of tips are left', () => {
  assert.ok(LOADING_TIPS.length >= 20);
  // (STAND-GONE: no tip names the Last Stand; CALAMITY-GONE: nor the Calamity)
  for (const t of LOADING_TIPS) assert.doesNotMatch(t, /Last Stand|Calamity/);
});

test('the Scenes list of a new save shows no scene of a mode that is gone', () => {
  const rows = sceneList(newMeta(9));
  assert.ok(rows.length > 5);
  for (const r of rows) assert.doesNotMatch(r.text, /Calamity|Last Stand|Ascension|first elite/, r.id);
});

test('where a foe is met names no hidden mode for a foe of the armies', () => {
  const orcs = ARMIES[0];
  const defs = new Set(orcs.waves.flatMap((w) => w.foes));
  const met = FOE_ENTRIES.filter((e) => e.defs.some((d) => defs.has(d)));
  assert.ok(met.length >= 3);
  for (const e of met) for (const line of whereMet(e)) assert.doesNotMatch(line, /Last Stand|Calamity/, `${e.id}: ${line}`);
});

test('the hire hint counts the party picked, and the explanations name what is on the screen', () => {
  assert.match(hireHintWords(3), /your three are the pool/);
  assert.match(hireHintWords(5), /your five are the pool/);
  assert.match(hireHintWords(0), /your heroes are the pool/);
  const words = (id: string) => tutorialOf(id)!.lines.join(' ');
  // (FIRST-HOUR-2: the SPELL switch went with KING-FIRST 6; the words name the spell button the player taps)
  assert.match(words('spellSlots'), /spell button/);
  assert.doesNotMatch(words('spellSlots'), /SPELL switch/);
  assert.match(words('spareCopy'), /Recycle spot appears/);
  // (RUNE-FLOAT: the rune floats over the bar now; the bench it was in is gone)
  assert.match(words('runeFirst'), /floats over the bar/);
});

// ---- FIRST-HOUR 2: the director's calls after the first pass ----

// (KING-FIRST 6, hand casting, the owner's rule "no auto cast": FIRST-HOUR 2's Auto spells on for a new save went with the switch)
test('a new save has no Auto spells setting, and an old save\'s is kept but never read', async () => {
  const { loadMeta, startedMeta } = await import('../src/sim/meta');
  assert.equal(newMeta(1).spellAuto, undefined);
  assert.equal(newMeta(1).ultAuto, undefined, 'the ultimates\' switch is left alone');
  const old = { ...startedMeta(3), spellAuto: true } as Record<string, unknown>;
  assert.equal(loadMeta(1, { getItem: () => JSON.stringify(old) }).spellAuto, true, 'kept as it was');
  assert.doesNotMatch(readFileSync('src/main.ts', 'utf8'), /\.spellAuto\b/, 'src/main.ts reads it');
});

test('the Auto ultimates button waits for a hero with an ultimate', async () => {
  const { anyUltimate } = await import('../src/sim/heroKits');
  const { ULT_LEVEL } = await import('../src/sim/abilities');
  const unit = (level: number, side = 'hero') => ({ def: 'knight', side, level }) as never;
  assert.equal(anyUltimate({ units: [] }), false);
  assert.equal(anyUltimate({ units: [unit(1), unit(ULT_LEVEL - 1)] }), false, 'a new save\'s heroes have none');
  assert.equal(anyUltimate({ units: [unit(1), unit(ULT_LEVEL)] }), true);
});

test('after a clear the armies screen opens on the army it opened', async () => {
  const { armiesFocusAfterClear } = await import('../src/screenRules');
  assert.equal(armiesFocusAfterClear('orcs', 'undead', true), 'undead', 'the new army, not the cleared one on Hard');
  assert.equal(armiesFocusAfterClear('orcs', undefined, true), 'orcs', 'no new army: the cleared one, its chest ticked');
  assert.equal(armiesFocusAfterClear('orcs', undefined, false), undefined);
});

test('what only the Calamity or the old spire gave is no longer offered: achievements, the bestiary, Vaelkhar\'s chain, the legends', async () => {
  const { ACHIEVEMENTS } = await import('../src/sim/achievements');
  const { allMilestones, canBeMet, gotOf, shownEntries, totalOf } = await import('../src/sim/codex');
  const { CHAINS } = await import('../src/sim/eidolonChainData');
  const { LEGEND_LIST } = await import('../src/sim/legendBases');
  const { legendShown, SOURCELESS_LEGENDS } = await import('../src/sim/legends');
  const { canOffer } = await import('../src/sim/quests');
  const { questById } = await import('../src/sim/questData');
  const { DAILY_WAVES } = await import('../src/sim/daily');
  const m = newMeta(4);
  // the achievements: no run a player can start reaches wave 20, so the wave-20 and wave-30 ones went with the old endless mode (STAND-GONE)
  assert.ok(Math.max(DAILY_WAVES, ...ARMIES.map((a) => a.waves.length)) < 20);
  for (const id of ['stage20', 'stage30']) assert.ok(!ACHIEVEMENTS.some((a) => a.id === id), id);
  // the bestiary: every entry counted can be met, so the last reward can be reached (CALAMITY-GONE: no herald is listed)
  assert.ok(shownEntries().every((e) => e.class === 'common' || e.class === 'boss'));
  // (the named elites keep their entries for their card, met now only as the Council's lieutenants, but are not listed or counted)
  assert.deepEqual(FOE_ENTRIES.filter((e) => !shownEntries().includes(e)).map((e) => e.class), FOE_ENTRIES.filter((e) => e.class === 'elite').map(() => 'elite'));
  // (FIX-RULES: and a foe no battle fields, the Skeleton Archer, keeps its entry uncounted)
  assert.equal(totalOf('bestiary'), shownEntries().filter(canBeMet).length);
  const all = { ...m, codex: { met: [...FOE_ENTRIES.flatMap((e) => e.defs), 'calBoss1'], kills: {} } };
  assert.equal(gotOf(all, 'bestiary'), totalOf('bestiary'), 'a herald met before is not counted over the total');
  assert.equal(allMilestones().find((x) => x.id === 'bestiary100')!.need, shownEntries().filter(canBeMet).length);
  // Vaelkhar's chain opened with the Calamity cleared and went with it; VAELKHAR-CHAIN brought it back, opened by the other five bound
  // (nothing of the Calamity opens it)
  assert.deepEqual(CHAINS.find((c) => c.id === 'vaelkhar')?.opens, { kind: 'bound', eidolons: ['askel', 'nivra', 'aurelan', 'voltara', 'gorm'] });
  // the legends of the old spire and the Calamity, and Gravesong of the old endless mode, had no source left (STAND-GONE, CALAMITY-GONE);
  // LONG-ROAD 4 gave each a waystone of the Long Road, so they are listed while the road is on, and with it off only for a save that found one
  const { LONG_ROAD } = await import('../src/sim/roadSave');
  for (const id of SOURCELESS_LEGENDS) {
    assert.ok(LEGEND_LIST.some((l) => l.id === id), `${id} is a legend`);
    assert.equal(legendShown(id, false), true, id);
    assert.match(LEGEND_LIST.find((l) => l.id === id)!.legend!.source, /^The Long Road’s .* waystone \(stage \d+\)$/, id);
    LONG_ROAD.on = false;
    assert.equal(legendShown(id, false), false, id);
    assert.equal(legendShown(id, true), true, id);
    LONG_ROAD.on = true;
  }
  for (const l of LEGEND_LIST) assert.doesNotMatch(l.legend!.source, /spire|Calamity|Vaelkhar/, l.id);
  // (LONG-ROAD 2: Gravesong has a source again, the Long Road's sixth waystone, so it is listed)
  assert.equal(legendShown('gravesong', false), true, 'Gravesong is the Long Road\'s');
  // the two quests whose first step is in a mode are never offered to a save that could not have done it
  for (const id of ['musterStandard', 'keepOneRun']) assert.equal(canOffer(m, questById(id)!), false, id);
});

test('one word for a hero\'s merge level, and the chest and the shop say what they mean', async () => {
  const { ACHIEVEMENTS } = await import('../src/sim/achievements');
  assert.match(tutorialOf('autoMerge')!.lines.join(' '), /same kind and grade/);
  assert.match(ACHIEVEMENTS.find((a) => a.id === 'threeStar')!.text, /grade three/);
});

test('a tool\'s new save has the three heroes of a starter pack', async () => {
  const { newSaveMeta } = await import('../tools/autoplay');
  const { FIXED_PACKS } = await import('../src/sim/starter');
  const a = newSaveMeta(10, 0);
  assert.deepEqual(a.unlocked, FIXED_PACKS[0].heroes);
  assert.deepEqual(a.party, FIXED_PACKS[0].heroes);
  assert.deepEqual(newSaveMeta(11).unlocked, FIXED_PACKS[11 % FIXED_PACKS.length].heroes);
});

// ---- FIRST-HOUR 3: the owner's answers ----

test('EARNED-HEROES: no army first clear gives a hero; a new save keeps its three until it earns more', async () => {
  const { CLEAR_HEROES, clearHeroWaits, grantClearHero } = await import('../src/sim/clearHero');
  const { newSaveMeta } = await import('../tools/autoplay');
  const { settleArmyRun } = await import('../src/sim/armyStars');
  const { armyRun } = await import('../src/sim/run');
  const [orcs, undead] = ARMIES;
  assert.deepEqual(CLEAR_HEROES, {});
  const m = newSaveMeta(21, 0);
  assert.equal(m.unlocked.length, 3);
  assert.equal(clearHeroWaits(m, orcs), false, 'the card promises no hero');
  const run = armyRun(5, orcs.id, m.party);
  run.cleared = true;
  run.over = true;
  const res = settleArmyRun(m, run)!;
  assert.equal(res.hero, undefined);
  assert.equal(m.unlocked.length, 3);
  assert.equal(grantClearHero(m, undead, true), undefined);
  assert.equal(m.unlocked.length, 3);
});

test('the Castle opens at 6 stars; the Chapel, and the spellbook with it, still at 10', async () => {
  const { chapelOpen, chapelWaits, MODE_NEED, SPELLS_NEED, opensAt, progressLine } = await import('../src/sim/modeUnlock');
  const { totalStars } = await import('../src/sim/armies');
  const m = newMeta(6);
  assert.equal(MODE_NEED.castle, 6);
  assert.equal(SPELLS_NEED, 10);
  assert.equal(`${opensAt(MODE_NEED.castle)} · ${progressLine(m, MODE_NEED.castle)}`, 'Opens at 6 stars · 0/6 stars');
  assert.equal(modeOpen(m, 'castle'), false);
  assert.equal(chapelOpen(m), false);
  assert.equal(chapelWaits(m), 'The Chapel can be raised at 10 stars · 0/10 stars');
  // two armies' Normal stars: the gate opens, the Chapel waits
  m.armies.orcs = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } };
  m.armies.undead = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } };
  assert.equal(totalStars(m), 6);
  assert.equal(modeOpen(m, 'castle'), true);
  assert.equal(chapelOpen(m), false);
  assert.equal(chapelWaits(m), 'The Chapel can be raised at 10 stars · 6/10 stars');
  m.armies.beasts = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7, 1: 1 } };
  assert.equal(totalStars(m), 10);
  assert.equal(chapelOpen(m), true);
  // a save that had the castle open from before the stars, or a Chapel standing or being built, is not held back
  assert.equal(chapelOpen({ ...newMeta(7), opened: ['castle'] }), true);
  assert.equal(chapelOpen({ ...newMeta(7), chapel: true }), true);
  assert.equal(chapelOpen({ ...newMeta(7), works: { id: 'chapel', level: 1, doneAt: 1 } }), true);
});

test('the old endless mode\'s and the Calamity\'s stones are moved to the daily and the Legendary first clear: the total never doubles', async () => {
  const { CALAMITY_SHARE, GONE_SHARE, MOVED_STONES, hiddenStoneShare, movedStones, setStonesMoved } = await import('../src/sim/movedStones');
  // (LONG-ROAD: with the Long Road on, the old endless mode's part is no longer moved (the road's waystones pay it); these checks are the
  //  modes' own, with the road off, and the road's part is checked at the end)
  const { LONG_ROAD } = await import('../src/sim/roadSave');
  LONG_ROAD.on = false;
  const { chestStones, CONQUEST_SHARE, FIRST_CLEAR_CHEST, openChest } = await import('../src/sim/armyStars');
  const { CHEST_STONES, DAILY_CHEST_STONES } = await import('../src/sim/unlockRules');
  // (RELEASE-TRIM: the Conquest chest's share moved to an army's Legendary first-clear chest; the regrouped Warband's is in the daily
  //  chest's weekly Warband share, `release-trim.test.ts`)
  assert.deepEqual(MOVED_STONES, { daily: 1, legend: 8, warband: 1 });
  assert.ok(MOVED_STONES.warband < MOVED_STONES.legend, 'a Warband beaten again pays at a lower rate');
  assert.equal(GONE_SHARE + CALAMITY_SHARE, 1);
  // the road off: the whole share
  assert.equal(hiddenStoneShare(), 1);
  assert.equal(chestStones({ at: 3, daily: 20261110, bonus: 1 }), DAILY_CHEST_STONES + 1 + MOVED_STONES.daily);
  const open = (c: Record<string, unknown>): number => {
    const m = newMeta(3);
    m.stash.push({ army: 'orcs', seed: 77, ...c } as never);
    openChest(m, 0);
    return m.stones ?? 0;
  };
  const gold = CHEST_STONES[FIRST_CLEAR_CHEST[3]];
  const first = Math.ceil(gold * CONQUEST_SHARE);
  assert.equal(open({ at: FIRST_CLEAR_CHEST[3], tier: 3, first: true }), first + MOVED_STONES.legend, 'an army\'s Legendary first clear pays what a hold\'s first fall did');
  assert.equal(open({ at: FIRST_CLEAR_CHEST[3], tier: 3, conquest: true }), first + MOVED_STONES.legend, 'a Conquest chest won before still opens as it did');
  const again = Math.ceil(Math.ceil(CHEST_STONES[FIRST_CLEAR_CHEST[4]] / 2) * CONQUEST_SHARE);
  assert.equal(open({ at: FIRST_CLEAR_CHEST[4], tier: 4, conquest: true, half: true }), again + MOVED_STONES.warband, 'a Warband\'s chest');
  assert.equal(open({ at: 10, tier: 3 }), gold, 'an army\'s own star chest is untouched');
  assert.equal(open({ at: FIRST_CLEAR_CHEST[2], tier: 2, first: true }), CHEST_STONES[FIRST_CLEAR_CHEST[2]], 'and so is another tier\'s first clear');
  // each part is its own: the parts of the two add up to the whole
  for (const k of ['daily', 'legend', 'warband'] as const) assert.equal(Math.round(MOVED_STONES[k] * GONE_SHARE) + Math.round(MOVED_STONES[k] * CALAMITY_SHARE), MOVED_STONES[k], k);
  // the tools' switch
  setStonesMoved(false);
  assert.equal(movedStones('daily'), 0);
  setStonesMoved(true);
  assert.equal(movedStones('daily'), MOVED_STONES.daily);
  // (LONG-ROAD: the road on: only the Calamity's part is moved, a whole stone at a time, each chest in turn, so a run
  //  of chests holds the share itself)
  LONG_ROAD.on = true;
  assert.equal(hiddenStoneShare(), CALAMITY_SHARE);
  let days = 0;
  for (let k = 0; k < 1000; k++) days += movedStones('daily', k);
  assert.equal(days, Math.round(1000 * MOVED_STONES.daily * CALAMITY_SHARE));
  let legends = 0;
  for (let k = 0; k < 10; k++) legends += movedStones('legend', k);
  assert.equal(legends, Math.round(10 * MOVED_STONES.legend * CALAMITY_SHARE));
  for (let k = 0; k < 50; k++) assert.ok([0, 1].includes(movedStones('daily', k)), 'a stone or none');
});
