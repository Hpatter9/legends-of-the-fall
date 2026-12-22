// NEXT-FIGHT (docs/notes/next-fight.md): the camp points at the open, unbeaten fight the party is most ready for, none Overmatched.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ARMIES } from '../src/sim/armies';
import { xpFor } from '../src/sim/levels';
import { newMeta, type Meta } from '../src/sim/meta';
import { readFileSync } from 'node:fs';
import { focusAfterClear, nextFight, openFights, pointedArmy, tierCleared } from '../src/nextFightRules';
import { newcomer } from '../src/sim/firstWin';
import { campWarning } from '../src/campAdviceRules';
import { campStates } from '../src/warTableRules';
import { HEROES } from '../src/sim/units';

/** A save that has beaten the Orc Warband on Normal and Hard (all their stars), its party at a level. */
function afterHard(level: number): Meta {
  const m = newMeta(7);
  m.unlocked = HEROES.slice(0, 6);
  m.party = m.unlocked.slice(0, 5);
  for (const k of m.unlocked) m.xp[k] = xpFor(level);
  m.armies.orcs = { waves: 15, best: 15, won: 30, clears: 1, stars: {}, met: { 0: 7, 1: 7 }, hard: { 1: { won: 15, clears: 1 } } } as Meta['armies'][string];
  return m;
}

describe('NEXT-FIGHT', () => {
  it('after the Orcs\' Hard win, the next army\'s Normal before the same army\'s Overmatched Elite', () => {
    const m = afterHard(8);
    const fights = openFights(m);
    assert.deepEqual(fights.map((f) => [f.army.id, f.tier]), [['orcs', 2], ['undead', 0]], 'each open army\'s first tier not cleared');
    assert.equal(fights[0].label, 'Overmatched');
    assert.notEqual(fights[1].label, 'Overmatched');
    const f = nextFight(m)!;
    assert.deepEqual([f.army.id, f.tier], ['undead', 0]);
  });

  it('of the fights not Overmatched, the one the party is strongest against', () => {
    const m = afterHard(14);
    const fights = openFights(m);
    assert.ok(fights.every((x) => x.label !== 'Overmatched'), 'both in reach at level 14');
    const best = fights.reduce((a, b) => (b.ratio > a.ratio ? b : a));
    assert.equal(nextFight(m)!.army.id, best.army.id);
  });

  it('every open fight Overmatched: none, so the camp keeps its old pointer and FIRST-HOUR-2\'s warning (the Daily, levelling up)', () => {
    const m = afterHard(1);
    assert.ok(openFights(m).every((x) => x.label === 'Overmatched'));
    assert.equal(nextFight(m), null);
    assert.match(campWarning(m, ARMIES.find((a) => a.id === 'undead')!)!, /Overmatched/);
    assert.equal(nextFight({ ...afterHard(14), party: [] }), null, 'no party, no pick');
  });

  it('a cleared tier is beaten: the fight is the army\'s first open tier not cleared', () => {
    const m = afterHard(8);
    assert.equal(tierCleared(m, 'orcs', 0), true);
    assert.equal(tierCleared(m, 'orcs', 1), true);
    assert.equal(tierCleared(m, 'orcs', 2), false);
    assert.equal(tierCleared(m, 'undead', 0), false);
  });

  it('the war table glows on the ready camp; with none, the first open camp not beaten', () => {
    assert.deepEqual(campStates([true, true, false], [true, false, false], 0), ['next', 'met', 'unmet']);
    assert.deepEqual(campStates([true, true, false], [true, false, false], -1), ['beaten', 'next', 'unmet']);
    assert.deepEqual(campStates([true, true, false], [true, false, false], 2), ['beaten', 'next', 'unmet'], 'a shut camp never glows');
  });

  it('the camp, the war table, the win\'s focus and the army page all read it', () => {
    // (FIRST-WIN: through `pointedArmy`, the next fight's army, or a newcomer's first army again)
    assert.match(readFileSync('src/nextFightRules.ts', 'utf8'), /pointedArmy = [^\n]*=> nextFight\(m\)\?\.army \?\? \(newcomer/);
    assert.match(readFileSync('src/home.ts', 'utf8'), /const front = pointedArmy\(m\) \?\? open\.find/);
    assert.match(readFileSync('src/warTableView.ts', 'utf8'), /const ready = pointedArmy\(m\);/);
    assert.match(readFileSync('src/main.ts', 'utf8'), /const focus = focusAfterClear\(this\.meta, army\.id, next\?\.id/);
    assert.match(readFileSync('src/armiesView.ts', 'utf8'), /ready\?\.army\.id === a\.id \? ready\.tier :/);
  });

  // (the director: the war table opens at the camp the clear has just unlocked; FIRST-WIN's rule for a newcomer comes first)
  it('after a clear the army just opened comes first, but a newcomer is pointed where the camp points', () => {
    const m = afterHard(14);
    assert.equal(newcomer(m), false);
    assert.equal(focusAfterClear(m, 'beasts', 'wildwood', true), 'wildwood');
    assert.equal(focusAfterClear(m, 'beasts', undefined, true), nextFight(m)?.army.id ?? 'beasts', 'none opened: as before');
    const met = { waves: 15, best: 15, won: 15, clears: 1, stars: {} };
    const young = { ...afterHard(14), armies: { orcs: met } as unknown as ReturnType<typeof afterHard>['armies'] };
    young.xp = {};
    assert.equal(newcomer(young), true);
    assert.equal(focusAfterClear(young, 'orcs', 'undead', true), pointedArmy(young)!.id);
    assert.notEqual(focusAfterClear(young, 'orcs', 'undead', true), 'undead');
  });
});
