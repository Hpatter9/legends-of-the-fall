// RUNE-FLOAT-END (docs/notes/rune-float-end.md): the owner, "Runes show through the after battle menu and stay forever". A rune a fallen foe
// dropped hangs until the next deploy calls it up to the row; with no next deploy (the run over, a fight begun first, a row that does not
// take it) it hung on, painted over every card. Now no drop outlives the run, a fight, or a row that leaves it out, and the drop layer sits
// under every full-screen card. (The page itself is checked by `tools/rune-float-end/check.mjs`.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { armyRun, finish, waveArmyOf } from '../src/sim/run';
import { dailyRun } from '../src/sim/modes';
import { dropsShown } from '../src/runeFloatRules';

const page = readFileSync('src/main.ts', 'utf8');
const float = readFileSync('src/runeFloat.ts', 'utf8');
const css = readFileSync('src/runeFloat.css', 'utf8');
/** A rule's z-index in a stylesheet (the first block whose selector starts so). */
const zOf = (sheet: string, sel: string): number => {
  const m = new RegExp(`(?:^|\\n)\\s*${sel.replace(/[#.]/g, (c) => `\\${c}`)}\\s*\\{[^}]*z-index:\\s*(\\d+)`).exec(sheet);
  assert.ok(m, `${sel} has a z-index`);
  return Number(m[1]);
};

test('a run that ends leaves no drop: none pops on its last settle, any still hanging goes, the end card and the way home clear them', () => {
  assert.match(page, /private popRunes\([^)]*\): void \{[\s\S]*?if \(this\.run\.over\) return this\.runeFloat\.dropAll\(\);/);
  assert.match(page, /private showRunRecap\(\): void \{[\s\S]{0,200}this\.runeFloat\.dropAll\(true\);/);
  assert.match(page, /private goHome\(\): void \{[\s\S]{0,80}this\.runeFloat\.dropAll\(true\);/);
  assert.match(page, /private startRun\(run: Run\): void \{[\s\S]{0,200}this\.runeFloat\?\.dropAll\(true\);/);
  // (a fight begun: a drop never called up to the row goes)
  assert.match(page, /diagMark\('a fight begun'\);\s*\/\/[^\n]*\n\s*this\.runeFloat\.dropAll\(\);/);
  // (dropAll takes every hanging drop and the rune held in the hand)
  assert.match(float, /dropAll\(now = false\): void \{\s*for \(const \[id, p\] of this\.pops\) this\.dismiss\(id, p\.el, now\);\s*if \(this\.ghost\) this\.putDown\(false\);/);
  // (the row laid without a hanging drop's rune: it goes)
  assert.match(float, /for \(const \[id, p\] of \[\.\.\.this\.pops\]\) if \(!keep\.has\(id\)\) this\.dismiss\(id, p\.el\);/);
});

test('only the drops the settle recorded pop: a rune that came into the bag another way never hangs as a drop', () => {
  assert.match(page, /dropsShown\(this\.run\.dropped \?\? \[\], before, runes\.bag\)/);
  assert.deepEqual(dropsShown([], new Set(), [{ id: 50, kind: 'ember', lv: 2 }, { id: 51, kind: 'wellspring', lv: 2 }]), [], 'a rune handed back to the bag is not a drop');
});

// (FIX-UI: the road's cards are standard ornate menus now, so the layer that must be over a drop is the menu's veil, not `#events`)
test('the drop layer is under every full-screen card and sheet, over the board', () => {
  const html = readFileSync('src/index.html', 'utf8');
  const pop = zOf(css, '.rfPop');
  assert.ok(pop >= 1, 'over the board and the wave\'s card (which has no z-index)');
  assert.ok(!/#result\s*\{[^}]*z-index/.test(html + readFileSync('src/battleReports.css', 'utf8')), 'the wave\'s card is at the page\'s own level');
  for (const [sheet, sel] of [[readFileSync('src/pixel.css', 'utf8'), '#recap'], [html, '#settings'], [html, '#home'], [html, '#gacha'], [readFileSync('src/ornateMenus.css', 'utf8'), '.omVeil'], [readFileSync('src/pixel.css', 'utf8'), '#autoSum']] as const)
    assert.ok(zOf(sheet, sel) > pop, `${sel} (${zOf(sheet, sel)}) over a drop (${pop})`);
});

test('the last fight adds no rune: the Daily\'s tenth, an army\'s last wave (NO-LAST-RUNES kept under RUNE-FLOOR)', () => {
  const daily = dailyRun(20261204);
  daily.stage = waveArmyOf(daily)!.waves.length;
  finish(daily, true, 3);
  assert.equal(daily.over, true);
  assert.deepEqual(daily.dropped ?? [], []);
  assert.deepEqual(daily.runes!.bag, []);
  const army = armyRun(5, 'orcs');
  army.stage = waveArmyOf(army)!.waves.length;
  finish(army, true, 3);
  assert.deepEqual(army.dropped ?? [], []);
  assert.deepEqual(army.runes!.bag, []);
});
