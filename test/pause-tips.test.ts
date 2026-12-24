import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ULT_LEVEL } from '../src/sim/abilities';
import { xpFor } from '../src/sim/levels';
import { ARMIES } from '../src/sim/armies';
import { newMeta, type Meta } from '../src/sim/meta';
import { dueAtDeploy, dueOnPage, markTutorialSeen, resetTutorials, settleTutorials, tutorialSeen, TUTORIALS, unreadTutorials, WAVE_CAP } from '../src/tutorialRules';
import { LOOP, loopCure } from '../src/loopRules';

const beat = (m: Meta, n: number): void => {
  for (const a of ARMIES.slice(0, n)) m.armies[a.id] = { best: 15, won: 15, clears: 1, stars: {} };
};
/** A fresh save that has met the tutorials (as a new player's does on its first load). */
const fresh = (): Meta => {
  const m = newMeta(1);
  assert.equal(settleTutorials(m), true);
  return m;
};

describe('PAUSE-TIPS: the unlock tutorials', () => {
  it('every tutorial has an id of its own, two to four short lines and the words of what opens it', () => {
    assert.equal(new Set(TUTORIALS.map((t) => t.id)).size, TUTORIALS.length);
    for (const t of TUTORIALS) {
      assert.ok(t.lines.length >= 2 && t.lines.length <= 4, t.id);
      assert.ok(t.when.length > 0, t.id);
      for (const l of t.lines) assert.ok(l.length <= 160, `${t.id}: ${l}`);
    }
  });

  // (FIRST-HOUR-4, the owner: "our popups feel like distractions more than useful": a card is quiet unless it is marked `raised`)
  it('only four cards ever come up by themselves; the rest wait on the Tutorials page', () => {
    assert.deepEqual(TUTORIALS.filter((t) => t.raised).map((t) => t.id).sort(), ['runeFirst', 'shop', 'ultimates', 'warHorn']);
  });

  it('a new save has nothing due at its first wave, and three explanations to read', () => {
    assert.deepEqual(dueAtDeploy(fresh()), []);
    assert.deepEqual(unreadTutorials(fresh()).slice(0, 3), ['lives', 'skills', 'spareCopy']);
  });

  it('no page of a grown save raises a card but the Shop', () => {
    const m = fresh();
    beat(m, 4);
    m.gatesOpen = true;
    for (const page of ['tavern', 'recruit', 'council', 'armies', 'castle', 'quests', 'warCouncil', 'camp'] as const) assert.deepEqual(dueOnPage(m, page), [], page);
    assert.deepEqual(dueOnPage(m, 'shop'), ['shop']);
    markTutorialSeen(m, 'shop');
    assert.deepEqual(dueOnPage(m, 'shop'), [], 'once a save');
  });

  it('one card a deploy at the most: the first rune, then the ultimates, told before the fight and never over it', () => {
    const m = fresh();
    m.runeMet = true;
    m.unlocked = ['paladin'];
    m.xp.paladin = xpFor(ULT_LEVEL);
    assert.equal(WAVE_CAP, 1);
    assert.deepEqual(dueAtDeploy(m), ['runeFirst']);
    markTutorialSeen(m, 'runeFirst');
    markTutorialSeen(m, 'runeFirst');
    assert.deepEqual(m.tutorials, ['runeFirst']);
    assert.deepEqual(dueAtDeploy(m), ['ultimates']);
    const main = readFileSync('src/main.ts', 'utf8');
    assert.doesNotMatch(main, /waveTips|dueAtFight/, 'no card is raised as a fight begins');
    assert.match(main, /if \(this\.deployShown\(\)\.length\) return;\n\s*const ids = dueAtDeploy/);
  });

  it('Auto merge is there to read once the second army falls, marked till it is read', () => {
    const m = fresh();
    beat(m, 1);
    assert.ok(!unreadTutorials(m).includes('autoMerge'));
    beat(m, 2);
    assert.ok(unreadTutorials(m).includes('autoMerge'));
    markTutorialSeen(m, 'autoMerge');
    assert.ok(!unreadTutorials(m).includes('autoMerge'));
    resetTutorials(m);
    assert.ok(unreadTutorials(m).includes('autoMerge'), 'Show tips again marks it afresh');
    assert.ok(!unreadTutorials(m).includes('shop') && unreadTutorials(m, true).includes('shop'), 'the Shop\'s only in a build with one');
  });

  it("a veteran's first load marks what it already has open as seen, but for the newer ones", () => {
    const m = newMeta(1);
    beat(m, 4);
    delete m.tutorials;
    assert.equal(settleTutorials(m), true);
    for (const id of ['autoMerge', 'autoPlace', 'tavern', 'lives']) assert.ok(tutorialSeen(m, id), id);
    for (const id of ['pause', 'traitPerks']) assert.ok(unreadTutorials(m).includes(id), id);
    // (what opens later is still explained in its turn)
    assert.ok(!tutorialSeen(m, 'ultimates'));
    // (settled once: a second load changes nothing)
    assert.equal(settleTutorials(m), false);
  });
});

describe('PAUSE-TIPS: a paused fight and the loop watch', () => {
  const base = { running: true, hidden: false, sinceFrame: 0, faults: 0, restarts: 0, rebuilt: false };
  it('a paused fight is never loaded again, however long its loop has stood', () => {
    assert.equal(loopCure({ ...base, sinceFrame: LOOP.STALL_MS * 10, restarts: LOOP.RESTARTS + 5 }), 'reload');
    assert.equal(loopCure({ ...base, paused: true, sinceFrame: LOOP.STALL_MS * 10, restarts: LOOP.RESTARTS + 5 }), 'restart');
    assert.equal(loopCure({ ...base, paused: true, faults: LOOP.FAULTS, rebuilt: true }), 'none');
    assert.equal(loopCure({ ...base, paused: true, faults: LOOP.FAULTS }), 'rebuild');
  });
  it('a paused fight whose picture turns is left alone', () => {
    assert.equal(loopCure({ ...base, paused: true, sinceFrame: 100 }), 'none');
  });
});
