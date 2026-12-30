// SECOND-HOUR (docs/notes/second-hour.md): what a newcomer did not understand between the second win and the third army, put right.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { campCall } from '../src/campCallRules';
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
    assert.match(main, /if \(this\.notices\.waiting\) return;\n[\s\S]{0,200}const focus = focusAfterClear/);
  });
});

describe('SECOND-HOUR: the camp\'s one call', () => {
  const save = () => { const m = newMeta(3); m.firstSteps = { done: [], ran: true }; Object.assign(m.castle, { sanctum: 1, heroHall: 1, mageTower: 1, armoury: 1 }); m.armies.orcs = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } }; m.armies.undead = { ...m.armies.orcs }; m.crowns = 0; m.stash = []; return m; };
  it('a building that opens a feature first, then chests, then what the crowns can pay for; else nothing', () => {
    const m = save();
    assert.equal(campCall(m), null);
    m.crowns = 55;
    assert.deepEqual(campCall(m), { kind: 'build', site: 'treasury', line: 'Raise the Treasury · 50 crowns' });
    m.works = { id: 'treasury', level: 1, doneAt: 1 };
    assert.equal(campCall(m), null, 'the builders are busy');
    delete m.works;
    m.castle.treasury = 1;
    m.crowns = 1000;
    assert.match(campCall(m)!.line, /^Raise the (Barracks|Stable|Library) · 60 crowns$/);
    const all = { ...m.castle, treasury: 1, barracks: 1, stable: 1, library: 1 };
    assert.equal(campCall({ ...m, castle: all, crowns: 99999 }), null, 'every building raised: no call for a higher level');
    m.stash = [{ army: 'orcs', at: 3, tier: 0, seed: 1 }] as typeof m.stash;
    assert.deepEqual(campCall(m), { kind: 'chests', line: 'A chest waits. Open it' });
    m.stash.push({ ...m.stash[0], seed: 2 });
    assert.equal(campCall(m)!.line, '2 chests wait. Open them');
    // (FIRST-HOUR-4: achievements to claim before the chests: their ravens are the first a new Rookery sends)
    m.achievements.push('firstWin');
    assert.deepEqual(campCall(m), { kind: 'deeds', line: 'An achievement waits. Claim it' });
    m.achievements.push('perfect');
    assert.equal(campCall(m)!.line, '2 achievements wait. Claim them');
    delete (m.castle as Partial<typeof m.castle>).mageTower;
    assert.equal(campCall(m)!.kind, 'gate', 'the feature\'s building before either');
  });
});

describe('SECOND-HOUR: the Daily\'s card says whose heroes fight', () => {
  it('while one of the four is not the player\'s own; and what it wins is kept for the day it joins', () => {
    const date = 20261225;
    const m = newMeta(3);
    m.unlocked = ['paladin', 'cleric', 'inquisitor'];
    assert.match(lentLine(m, date)!, /^Lent for the day\..*starts at level 1/);
    m.unlocked.push(...dailyTheme(date)!.four);
    assert.equal(lentLine(m, date), null);
    // (the XP of a hero not owned stays its own as it joins)
    const j = newMeta(3);
    j.unlocked = ['paladin', 'cleric', 'inquisitor'];
    j.firstSteps = { done: [], ran: true };
    for (const k of dailyTheme(date)!.four) j.xp[k] = 500;
    j.stones = 200;
    for (let i = 0; i < 200 && !dailyTheme(date)!.four.some((k) => j.unlocked.includes(k)); i++) pullOnce(j);
    const joined = dailyTheme(date)!.four.find((k) => j.unlocked.includes(k));
    assert.ok(joined, 'one of them joined');
    assert.equal(j.xp[joined!], 500);
  });
});
