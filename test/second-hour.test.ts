// SECOND-HOUR (docs/notes/second-hour.md): what a newcomer did not understand between the second win and the third army, put right.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lentLine } from '../src/dailyLent';
import { builtLine, stillNews, type Notice } from '../src/noticeRules';
import { dailyTheme } from '../src/sim/dailyThemes';
import { newMeta } from '../src/sim/meta';
import { pullOnce } from '../src/sim/meta';
import type { SpellId } from '../src/sim/spells';

describe('SECOND-HOUR: news while it is news', () => {
  const none = { cast: false, learnt: () => false };
  it('the Mage Tower\'s opening is let go once a spell has been cast; any other building\'s waits for its card', () => {
    const tower: Notice = { kind: 'gate', feature: 'spells' };
    assert.deepEqual(stillNews(tower, none), tower);
    assert.equal(stillNews(tower, { ...none, cast: true }), null);
    const shrine: Notice = { kind: 'gate', feature: 'eidolons' };
    assert.deepEqual(stillNews(shrine, { ...none, cast: true }), shrine);
  });
  it('a spell tier\'s card leaves out what has been learnt since, and goes when nothing is left', () => {
    const n: Notice = { kind: 'spells', tiers: [{ tier: 1, spells: ['heal', 'meteor'] as SpellId[] }] };
    assert.deepEqual(stillNews(n, { cast: true, learnt: (id) => id === 'heal' }), { kind: 'spells', tiers: [{ tier: 1, spells: ['meteor'] }] });
    assert.equal(stillNews(n, { cast: true, learnt: () => true }), null);
  });
  it('a building finished in a run is said at once in one line, and the win stays at the camp while a card is owed', () => {
    assert.equal(builtLine('Mage Tower', 'mageTower', 1, 1), 'The Mage Tower stands. The king can cast his spells.');
    assert.equal(builtLine('Mage Tower', 'mageTower', 2, 2), 'Mage Tower raised to level 2. 2 new spells wait on the Spells tab.');
    assert.equal(builtLine('Barracks', 'barracks', 1, 0), 'The Barracks stands.');
    const main = readFileSync('src/main.ts', 'utf8');
    assert.match(main, /if \(!this\.homeUp\) \{[\s\S]{0,200}toastLines\(\[builtLine\(/);
    assert.match(main, /if \(this\.notices\.due\) return;\n[\s\S]{0,200}const focus = focusAfterClear/);
  });
});

describe('SECOND-HOUR: the Daily\'s card says whose heroes fight', () => {
  it('while one of the five is not the player\'s own; and what it wins is kept for the day it joins', () => {
    const date = 20261225;
    const m = newMeta(3);
    m.unlocked = ['paladin', 'cleric', 'inquisitor'];
    assert.match(lentLine(m, date)!, /lends you these five.*starts at level 1/);
    m.unlocked.push(...dailyTheme(date)!.five);
    assert.equal(lentLine(m, date), null);
    // (the XP of a hero not owned stays its own as it joins)
    const j = newMeta(3);
    j.unlocked = ['paladin', 'cleric', 'inquisitor'];
    j.firstSteps = { done: [], ran: true };
    for (const k of dailyTheme(date)!.five) j.xp[k] = 500;
    j.stones = 60;
    for (let i = 0; i < 60 && !dailyTheme(date)!.five.some((k) => j.unlocked.includes(k)); i++) pullOnce(j);
    const joined = dailyTheme(date)!.five.find((k) => j.unlocked.includes(k));
    assert.ok(joined, 'one of them joined');
    assert.equal(j.xp[joined!], 500);
  });
});
