// NEXT-FIGHT (docs/notes/next-fight.md): the camp points at the open, unbeaten fight the party is most ready for, none Overmatched.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ARMIES } from '../src/sim/armies';
import { xpFor } from '../src/sim/levels';
import { newMeta, type Meta } from '../src/sim/meta';
import { readFileSync } from 'node:fs';
import { focusAfterClear, nextFight, openFights, pointedArmy, pointedFight, tierCleared } from '../src/nextFightRules';
import { challengeLabel } from '../src/sim/armyChallenge';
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
    assert.match(readFileSync('src/nextFightRules.ts', 'utf8'), /return nextFight\(m\) \?\? \(newcomer\(m\) \? \{ army: ARMIES\[0\], tier: 0 \} : null\);/);
    assert.match(readFileSync('src/home.ts', 'utf8'), /const front = pointedArmy\(m\) \?\? open\.find/);
    assert.match(readFileSync('src/warTableView.ts', 'utf8'), /const ready = pointedArmy\(m\);/);
    assert.match(readFileSync('src/main.ts', 'utf8'), /const focus = focusAfterClear\(this\.meta, army\.id, next\?\.id/);
    assert.match(readFileSync('src/armiesView.ts', 'utf8'), /ready\?\.army\.id === a\.id \? ready\.tier :/);
  });

  // (the director: the war table opens at the camp the clear has just unlocked; FIRST-WIN's rule for a newcomer comes first)
  it('after a clear the war table opens where the camp points: the army just opened, once it is a fair fight', () => {
    const m = afterHard(14);
    assert.equal(newcomer(m), false);
    assert.equal(focusAfterClear(m, 'orcs', 'undead', true), 'undead');
    for (const opened of ['wildwood', undefined]) assert.equal(focusAfterClear(m, 'beasts', opened, true), pointedArmy(m)!.id, 'the one rule, whatever was opened');
    const none = { ...m, party: [] };
    assert.equal(focusAfterClear(none, 'beasts', 'wildwood', true), 'wildwood', 'none pointed to: the army opened');
    const met = { waves: 15, best: 15, won: 15, clears: 1, stars: {} };
    const young = { ...afterHard(14), armies: { orcs: met } as unknown as ReturnType<typeof afterHard>['armies'] };
    young.xp = {};
    assert.equal(newcomer(young), true);
    assert.equal(focusAfterClear(young, 'orcs', 'undead', true), pointedArmy(young)!.id);
    assert.notEqual(focusAfterClear(young, 'orcs', 'undead', true), 'undead');
  });
  it('NEW-ARMY-FIRST: an army never beaten that is a fair fight comes before a beaten one\'s harder tier; only a Stretch, after it', () => {
    let first = 0;
    let after = 0;
    for (let level = 4; level <= 30; level++) {
      const m = afterHard(level);
      delete m.armies.orcs.hard;
      m.castle.mageTower = 1;
      const [orcsHard, undead] = openFights(m);
      assert.deepEqual([orcsHard.army.id, orcsHard.tier, undead.army.id, undead.tier], ['orcs', 1, 'undead', 0]);
      const fair = (l: string) => l === 'Matched' || l === 'Comfortable';
      const next = nextFight(m);
      if (fair(undead.label)) { assert.equal(next?.army.id, 'undead', `level ${level}`); first++; }
      else if (fair(orcsHard.label)) { assert.equal(next?.army.id, 'orcs', `level ${level}`); after++; }
    }
    assert.ok(first > 0, 'the new army first, at some level');
    // (with these two the new army is always the easier: the other way round is made with a third army further on)
    const m = afterHard(12);
    m.castle.mageTower = 1;
    m.armies.orcs.hard = {};
    m.armies.undead = JSON.parse(JSON.stringify(m.armies.orcs)) as Meta['armies'][string];
    for (let level = 8; level <= 25; level++) {
      for (const k of m.unlocked) m.xp[k] = xpFor(level);
      const beasts = openFights(m).find((f) => f.army.id === 'beasts')!;
      const hard = openFights(m).filter((f) => f.tier === 1);
      const next = nextFight(m)!;
      if (['Matched', 'Comfortable'].includes(beasts.label)) assert.equal(next.army.id, 'beasts', `level ${level}`);
      else if (beasts.label === 'Stretch' && hard.some((h) => ['Matched', 'Comfortable'].includes(h.label))) { assert.equal(next.tier, 1, `level ${level}`); after++; }
    }
    assert.ok(after > 0, 'the Hard first, while the new army is a Stretch');
  });
  it('SECOND-HOUR: every party is pointed at the best there is: a fight not yet won, or told why there is none', () => {
    let stretch = 0;
    let none = 0;
    for (const beaten of [1, 2, 3, 5]) for (const hard of [false, true]) for (let level = 1; level <= 60; level += 1) {
      const m = afterHard(level);
      Object.assign(m.castle, { mageTower: 1 });
      const won = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 }, ...(hard ? { hard: { 1: { won: 15, clears: 1 } } } : {}) } as Meta['armies'][string];
      ARMIES.slice(0, beaten).forEach((a) => (m.armies[a.id] = JSON.parse(JSON.stringify(won)) as Meta['armies'][string]));
      const at = `${beaten} beaten${hard ? ', Hards too' : ''}, level ${level}`;
      const open = openFights(m);
      const to = pointedFight(m);
      if (!to) {
        none++;
        assert.ok(open.every((f) => f.label === 'Overmatched'), at);
        // (the camp's fallback: the first open army not beaten, else the last: it says Overmatched, and what to do first)
        const front = ARMIES.find((a) => open.some((f) => f.army.id === a.id) && !(m.armies[a.id]?.clears > 0)) ?? open[open.length - 1].army;
        assert.match(campWarning(m, front, open.find((f) => f.army.id === front.id)!.tier)!, /Overmatched, you are likely to lose\. First /, at);
        continue;
      }
      if (newcomer(m)) continue;
      assert.equal(tierCleared(m, to.army.id, to.tier), false, `${at}: a tier already won`);
      const fair = open.filter((f) => f.label === 'Matched' || f.label === 'Comfortable');
      if (!fair.length) {
        stretch++;
        const best = Math.max(...open.filter((f) => f.label === 'Stretch').map((f) => f.ratio));
        assert.equal(open.find((f) => f.army.id === to.army.id && f.tier === to.tier)!.ratio, best, `${at}: the best of the Stretches`);
      }
    }
    assert.ok(stretch > 5 && none > 5, `both met: ${stretch}, ${none}`);
  });
  it('a harder tier is Matched only from 1.1 of its target; Normal from 0.9', () => {
    assert.deepEqual([0.89, 0.9, 1.29, 1.3].map((r) => challengeLabel(r * 1000, 1000, 0)), ['Stretch', 'Matched', 'Matched', 'Comfortable']);
    for (const tier of [1, 2, 3, 4]) assert.deepEqual([0.69, 0.7, 1.09, 1.1, 1.3].map((r) => challengeLabel(r * 1000, 1000, tier)), ['Overmatched', 'Stretch', 'Stretch', 'Matched', 'Comfortable']);
  });
});
