// FIX-LATE-GAME, the clock set wrong: a phone whose clock is set forward a year and put right, set back a day, or carried back over the
// date line. Whatever the save wrote while the clock was ahead must not hold the player for the months it was ahead: the builders, a
// repeatable quest's rest, a quest's days, a streak. No clock is read here: every moment and date is passed in.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startedMeta, type Meta } from '../src/sim/meta';
import { BUILD_MS, buildMs, settleWorks, worksLeft } from '../src/sim/castle';
import { LEGACY } from '../src/sim/legacy';
import { settleClockBack } from '../src/sim/clockBack';
import { questById, QUESTS } from '../src/sim/questData';
import { FAIL_COOLDOWN, canOffer, cooledDown, daysLeft, daysSince, isDone, noteQuests, readQuest, takeQuest, tickQuests, type QuestFight } from '../src/sim/quests';
import { ticketsLeft, spendTicket, AUTO_TICKETS } from '../src/sim/autoReplay';
import { startDaily } from '../src/sim/modes';
import { STARTER_MS, noteStarter, starterLeft, starterState } from '../src/iapRules';

const DAY_MS = 24 * 60 * 60 * 1000;
/** A moment (ms since 1970) the tests call now: about noon on 31 December 2026. */
const NOW = Date.UTC(2026, 11, 31, 12);
const YEAR = 365 * DAY_MS;

test('builders set to work while the clock was a year ahead are busy for the build\'s own length once it is put right, not for a year', () => {
  const m = startedMeta(5);
  // (a three-hour level, begun with the clock a year ahead)
  m.works = { id: 'barracks', level: 5, doneAt: NOW + YEAR + buildMs('barracks', 5) };
  assert.equal(buildMs('barracks', 5), BUILD_MS[4]);
  // (before the fix this read a year and three hours, and nothing else could be built until then)
  assert.equal(settleClockBack(m, NOW), true);
  assert.equal(worksLeft(m, NOW), BUILD_MS[4]);
  // (and it is settled once: the time then runs down as any build's)
  assert.equal(settleClockBack(m, NOW + 60_000), false);
  assert.equal(worksLeft(m, NOW + 60_000), BUILD_MS[4] - 60_000);
  assert.equal(settleWorks(m, NOW + BUILD_MS[4]), 'barracks');
});

test('a build under way by a right clock is left alone, to the last millisecond of its length; a clock set forward only ends it early', () => {
  const m = startedMeta(5);
  m.works = { id: 'barracks', level: 5, doneAt: NOW + BUILD_MS[4] };
  assert.equal(settleClockBack(m, NOW), false);
  assert.equal(m.works.doneAt, NOW + BUILD_MS[4]);
  assert.equal(settleClockBack(m, NOW + YEAR), false);
  assert.equal(settleWorks(m, NOW + YEAR), 'barracks');
});

test('a recalled mentor\'s seat is empty for seven days from now at the longest', () => {
  const m = startedMeta(5);
  m.recalled = { martial: NOW + YEAR + LEGACY.RECALL_MS, arcane: NOW + 3 * DAY_MS };
  assert.equal(settleClockBack(m, NOW), true);
  assert.deepEqual(m.recalled, { martial: NOW + LEGACY.RECALL_MS, arcane: NOW + 3 * DAY_MS });
});

const fight = (over: Partial<QuestFight>): QuestFight => ({ won: true, waves: 1, boss: false, heroes: ['knight', 'archer', 'wizard'], flawless: true, kills: [], dailyCleared: false, mode: 'army', army: 'beasts', tier: 1, spells: [], ults: [], ...over });
function withQuest(id: string, day: number): Meta {
  const m = startedMeta(11);
  m.quests = { active: [], offers: [{ id, giver: questById(id)!.giver, day }], done: [], day };
  assert.ok(takeQuest(m, id, day) && readQuest(m, id, day), id);
  return m;
}

test('the days since a day the save wrote: a day later than today counts as long ago', () => {
  assert.equal(daysSince(20261231, 20270101), 1);
  assert.equal(daysSince(20270228, 20270301), 1);
  assert.equal(daysSince(20280228, 20280301), 2);
  assert.equal(daysSince(20261231, 20261231), 0);
  assert.equal(daysSince(20271231, 20261231), Infinity);
});

test('a repeatable quest handed in while the clock was a year ahead is offered again once it is put right; one handed in today still rests its day', () => {
  const q = QUESTS.find((d) => d.repeat === 1 && d.needs.kind === 'any')!;
  const m = startedMeta(11);
  m.quests = { active: [], offers: [], done: [], day: 20261231, last: { [q.id]: 20271231 } };
  assert.equal(cooledDown(m, q, 20261231), true, 'before the fix: held for a year');
  m.quests.last = { [q.id]: 20261231 };
  assert.equal(cooledDown(m, q, 20261231), false);
  assert.equal(cooledDown(m, q, 20270101), true, 'the day after, over the New Year');
  // (and a quest that failed by an old save's rules)
  m.quests.failed = { [q.id]: 20271231 };
  m.quests.last = {};
  assert.equal(canOffer(m, q, 20261231), true);
  m.quests.failed = { [q.id]: 20261231 };
  assert.equal(canOffer(m, q, 20261231), false);
  assert.ok(FAIL_COOLDOWN > 0);
});

test('a quest with days to do it in, taken while the clock was ahead, has its own days from today: never more', () => {
  const q = QUESTS.find((d) => d.within)!;
  const m = withQuest(q.id, 20271231);
  const a = m.quests!.active[0];
  assert.equal(daysLeft(a, 20261231), q.within, 'before the fix: a year and more of days left');
  tickQuests(m, 20261231);
  assert.equal(a.took, 20261231);
  assert.equal(daysLeft(a, 20270101), q.within! - 1);
});

test('a streak runs over the New Year and the leap day; yesterday lived twice (back over the date line) neither counts again nor breaks it; a clock that was a year ahead starts it again and does not hold it', () => {
  const q = QUESTS.find((d) => d.streak === 3 && d.goal.n === 1 && d.id === 'musterDaily') ?? QUESTS.find((d) => d.streak && d.goal.n === 1)!;
  const play = (m: Meta, date: number) => (tickQuests(m, date), noteQuests(m, fight({ mode: 'daily', dailyCleared: true }), date));
  let m = withQuest(q.id, 20261230);
  for (const date of [20261230, 20261231, 20270101]) play(m, date);
  assert.equal(m.quests!.active[0].progress, 3, 'three days running over the New Year');
  m = withQuest(q.id, 20280228);
  for (const date of [20280228, 20280229, 20280301]) play(m, date);
  assert.equal(m.quests!.active[0].progress, 3, 'and over the leap day');
  // (28 February to 1 March in a leap year misses the 29th)
  m = withQuest(q.id, 20280228);
  for (const date of [20280228, 20280301]) play(m, date);
  assert.equal(m.quests!.active[0].progress, 1);
  // (a traveller: 1 and 2 January, then back over the date line into 1 January again, then the 2nd again, then the 3rd)
  m = withQuest(q.id, 20270101);
  for (const date of [20270101, 20270102, 20270101]) play(m, date);
  assert.equal(m.quests!.active[0].progress, 2, 'before the fix: the streak fell back to 1 on the day lived twice');
  play(m, 20270102);
  assert.equal(m.quests!.active[0].progress, 2, 'the day lived twice counts once');
  play(m, 20270103);
  assert.equal(m.quests!.active[0].progress, Math.min(3, q.streak!));
  // (a clock a year ahead for one play, then put right: the streak starts again that day and builds as ever)
  m = withQuest(q.id, 20261229);
  for (const date of [20261229, 20271230, 20261230, 20261231, 20270101]) play(m, date);
  assert.ok(isDone(m.quests!.active[0]) || m.quests!.active[0].progress === 3, `three days after the clock was put right: ${m.quests!.active[0].progress}`);
});

test('the day\'s counts start again on any other date, earlier or later: the auto runs and the daily\'s counted play', () => {
  const m = startedMeta(5);
  for (let i = 0; i < AUTO_TICKETS; i++) assert.ok(spendTicket(m, 20261231));
  assert.equal(ticketsLeft(m, 20261231), 0);
  assert.equal(ticketsLeft(m, 20270101), AUTO_TICKETS, 'the New Year refills them');
  assert.equal(ticketsLeft(m, 20261230), AUTO_TICKETS, 'and a clock set back does not strand them');
  // (the daily: the first play of a date counts, on 31 December and again on 1 January; a date gone back to is practice)
  assert.equal((startDaily(m, 20261231).mode as { practice?: boolean }).practice, false);
  assert.equal((startDaily(m, 20270101).mode as { practice?: boolean }).practice, false);
  assert.equal((startDaily(m, 20261231).mode as { practice?: boolean }).practice, true);
});

test('the starter pack\'s 72 hours and a clock set wrong: never lost by it, never kept for ever by it', () => {
  const none = { entitlements: [] };
  const HOUR = 3600_000;
  const offered = (): Meta => {
    const m = startedMeta(5);
    const rec = { waves: 10, best: 10, won: 10, clears: 1, stars: {} };
    m.armies.orcs = { ...rec };
    m.armies.undead = { ...rec };
    return m;
  };
  // (the clock set forward a year in the middle of the offer, the Shop looked at, and the clock put right: the offer read gone while
  // it was ahead, nothing was kept of that, and it is back with the time it truly has left)
  let m = offered();
  assert.equal(noteStarter(m, NOW), true);
  assert.equal(starterState(m, none, NOW + YEAR), 'gone');
  assert.equal(noteStarter(m, NOW + YEAR), false);
  assert.equal(m.purchases!.starterFrom, NOW);
  assert.equal(starterState(m, none, NOW + 10 * HOUR), 'open');
  assert.equal(starterLeft(m, NOW + 10 * HOUR), '62 h left');
  // (the offer begun while the clock was a year ahead, then the clock put right: before the fix it stood open for a year and 72 hours,
  // "8832 h left"; now it has its 72 hours from the moment the clock is right, and no more)
  m = offered();
  assert.equal(noteStarter(m, NOW + YEAR), true);
  assert.equal(starterState(m, none, NOW), 'open');
  assert.equal(starterLeft(m, NOW), '72 h left');
  assert.equal(noteStarter(m, NOW), false, 'not begun again: nothing is told twice');
  assert.equal(m.purchases!.starterFrom, NOW);
  assert.equal(starterState(m, none, NOW + STARTER_MS - 1), 'open');
  assert.equal(starterState(m, none, NOW + STARTER_MS), 'gone');
  // (the clock set back a day in the middle of the offer: it has its 72 hours from then at the most, and ends with them)
  m = offered();
  noteStarter(m, NOW);
  noteStarter(m, NOW - DAY_MS);
  assert.equal(starterLeft(m, NOW - DAY_MS), '72 h left');
  assert.equal(starterState(m, none, NOW - DAY_MS + STARTER_MS), 'gone');
  // (a day's turn is nothing to it: the window is hours of the world's clock, the same in every time zone)
  m = offered();
  noteStarter(m, Date.UTC(2026, 11, 31, 23, 0));
  assert.equal(starterState(m, none, Date.UTC(2027, 0, 1, 1, 0)), 'open');
  assert.equal(starterLeft(m, Date.UTC(2027, 0, 1, 1, 0)), '70 h left');
  // (and once bought it is bought, whatever the clock says)
  assert.equal(starterState(m, { entitlements: ['starter'] }, NOW - YEAR), 'bought');
});
