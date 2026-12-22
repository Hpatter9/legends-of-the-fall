// FIX-LATE-GAME, the calendar: the rules a date is handed to, swept a day at a time over the New Year, a leap day and both of a year's
// clock changes, and held to what a player would see. No clock is read: every date is made here and passed in.

import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_THEMES, DAILY_THEMES_FROM, THEME_GAP, dailyTheme, dayNumber as themeDay } from '../src/sim/dailyThemes';
import { dailyArmy, dailyBossName, DAILY_WAVES } from '../src/sim/daily';
import { dailyRun, dailySeed, dateKey, warbandChests } from '../src/sim/modes';
import { MONDAY_WEEKS_FROM, SHARD_WEEK, buyShard, shardHeroes, shardsLeft, weekOf as councilWeek } from '../src/sim/council';
import { newWar } from '../src/sim/nemesis';
import { ARMIES, armyStars } from '../src/sim/armies';
import { TENTH_STAR } from '../src/sim/armyStars';
import { startedMeta, type Meta } from '../src/sim/meta';
import { caravanIn, caravanStock, weekdayOf, weekOf } from '../src/sim/traders';
import { stockOf } from '../src/sim/stall';
import { dayNumber } from '../src/sim/quests';
import { loadMeta } from '../src/sim/meta';
import { HEROES, UNITS } from '../src/sim/units';
import { mountainNow, weekDayKey } from '../src/weekClock';
import { todayKey } from '../src/modes';

/** Every day from `from` to `to` (yyyymmdd), by the calendar itself. */
function days(from: number, to: number): number[] {
  const out: number[] = [];
  const d = new Date(Date.UTC(Math.floor(from / 10000), (Math.floor(from / 100) % 100) - 1, from % 100));
  for (;;) {
    const key = dateKey(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    if (key > to) return out;
    out.push(key);
    d.setUTCDate(d.getUTCDate() + 1);
  }
}
const SPAN = days(20261201, 20280305);
const noStore = { getItem: () => null };

test('the sweep itself crosses the New Year, 28 February 2027 into March, and 29 February 2028', () => {
  assert.equal(SPAN.includes(20261231) && SPAN[SPAN.indexOf(20261231) + 1] === 20270101, true);
  assert.equal(SPAN[SPAN.indexOf(20270228) + 1], 20270301);
  assert.equal(SPAN[SPAN.indexOf(20280228) + 1], 20280229);
  assert.equal(SPAN[SPAN.indexOf(20280229) + 1], 20280301);
});

test('every day has a daily: a theme, its five heroes, ten waves and a boss with a name; never the same host army or land two days running, no theme back within the gap', () => {
  const last = new Map<string, number>();
  let before: ReturnType<typeof dailyTheme> = null;
  for (const date of SPAN) {
    const t = dailyTheme(date);
    assert.ok(t, `${date} has no theme`);
    for (const k of [...t.five, ...t.more]) assert.ok(UNITS[k], `${date}: ${k} is no hero`);
    const army = dailyArmy(date);
    assert.equal(army.waves.length, DAILY_WAVES);
    assert.ok(dailyBossName(date).length > 0);
    const run = dailyRun(date);
    assert.equal(run.squad.length, 5);
    assert.ok(Number.isFinite(run.seed));
    if (before) {
      assert.notEqual(t.host, before.host, `${date} has yesterday's host army`);
      assert.notEqual(t.area, before.area, `${date} has yesterday's land`);
    }
    const seen = last.get(t.id);
    if (seen !== undefined) assert.ok(themeDay(date) - seen >= THEME_GAP, `${t.id} is back on ${date} within ${THEME_GAP} days`);
    last.set(t.id, themeDay(date));
    before = t;
  }
  // (every theme comes round: none is lost when the year turns)
  assert.equal(last.size, DAILY_THEMES.length);
});

test('no two days of the span share a daily seed, and a date with no theme (before the themes) still has a daily', () => {
  assert.equal(new Set(SPAN.map(dailySeed)).size, SPAN.length);
  assert.equal(dailyTheme(DAILY_THEMES_FROM - 1), null);
  assert.equal(dailyArmy(20260101).waves.length, DAILY_WAVES);
});

test('a clock set far ahead still finds its theme (the blocks are worked out in a loop, never a call inside a call for each)', () => {
  for (const date of [20991231, 30261221, 99991231]) assert.ok(dailyTheme(date), `${date}`);
});

test('the day counts run on by one a day through the year\'s end and the leap day, and the caravan\'s week turns on Mondays all through', () => {
  for (let i = 1; i < SPAN.length; i++) {
    assert.equal(dayNumber(SPAN[i]) - dayNumber(SPAN[i - 1]), 1, `${SPAN[i]}`);
    assert.equal(themeDay(SPAN[i]) - themeDay(SPAN[i - 1]), 1, `${SPAN[i]}`);
  }
  // (the caravan's and the respec's week turns on Monday all through)
  for (let i = 1; i < SPAN.length; i++) {
    const step = weekOf(SPAN[i]) - weekOf(SPAN[i - 1]);
    assert.ok(step === 0 || step === 1, `${SPAN[i]}`);
    assert.equal(step === 1, weekdayOf(SPAN[i]) === 0, `the caravan's week at ${SPAN[i]}`);
  }
  // (the weekday is the calendar's own: 31 December 2026 is a Thursday, 1 January 2027 a Friday, 29 February 2028 a Tuesday)
  assert.deepEqual([20261231, 20270101, 20280229].map(weekdayOf), [3, 4, 1]);
});

test('the stall and the caravan have their shelves every day of the span, for a new save and for one that owns every hero', () => {
  const fresh = loadMeta(7, noStore);
  // (a save past its starter pick: the stall is not reached before it)
  fresh.unlocked = ['knight', 'archer', 'wizard'];
  const full = loadMeta(7, noStore);
  full.unlocked = [...new Set([...full.unlocked, ...HEROES, ...Object.keys(UNITS).filter((k) => UNITS[k].side === 'hero')])];
  for (const m of [fresh, full])
    for (const date of SPAN) {
      assert.ok(stockOf(m, date).tomes.length > 0);
      assert.ok(caravanStock(m, date).length >= 2);
      const wait = caravanIn(m, date);
      assert.ok(wait >= 0 && wait <= 6);
      assert.ok(Array.isArray(warbandChests(m, date)));
    }
});

test('the week\'s clock: Monday 00:00 in Mountain time, through the New Year and both clock changes', () => {
  const at = (iso: string) => new Date(iso);
  // (New Year in the Mountains is 07:00 UTC on 1 January)
  assert.equal(weekDayKey(at('2027-01-01T06:59:59Z')), 20261231);
  assert.equal(weekDayKey(at('2027-01-01T07:00:00Z')), 20270101);
  // (the week that spans the year: Monday 28 December 2026 to Sunday 3 January 2027 is one week, and Monday the 4th the next)
  const wk = (iso: string) => weekOf(weekDayKey(at(iso)));
  assert.equal(wk('2026-12-28T07:00:00Z'), wk('2027-01-04T06:59:59Z'));
  assert.equal(wk('2026-12-28T06:59:59Z') + 1, wk('2026-12-28T07:00:00Z'));
  assert.equal(wk('2027-01-04T07:00:00Z'), wk('2026-12-28T07:00:00Z') + 1);
  // (spring forward, Sunday 14 March 2027: the day is 23 hours long and the week still turns at Monday's midnight, now 06:00 UTC)
  assert.equal(weekDayKey(at('2027-03-14T08:59:59Z')), 20270314);
  assert.equal(mountainNow(at('2027-03-14T09:00:00Z')).secs, 3 * 3600);
  assert.equal(wk('2027-03-15T05:59:59Z') + 1, wk('2027-03-15T06:00:00Z'));
  // (fall back, Sunday 7 November 2027: 25 hours, and Monday's midnight is 07:00 UTC again)
  assert.equal(wk('2027-11-08T06:59:59Z') + 1, wk('2027-11-08T07:00:00Z'));
  // (the leap day)
  assert.equal(weekDayKey(at('2028-02-29T12:00:00Z')), 20280229);
  assert.equal(weekDayKey(at('2028-03-01T07:00:00Z')), 20280301);
});

test('today\'s date is the phone\'s own calendar day, the last of the year and the first of the next', () => {
  assert.equal(todayKey(new Date(2026, 11, 31, 23, 59, 59)), 20261231);
  assert.equal(todayKey(new Date(2027, 0, 1, 0, 0, 0)), 20270101);
  assert.equal(todayKey(new Date(2028, 1, 29, 12)), 20280229);
});

test('one week, turning on Monday: the pleas\' and the Warbands\' week turned on Thursdays to the end of 2026, and on Mondays from 4 January 2027; the changeover week is eleven days, once', () => {
  assert.equal(MONDAY_WEEKS_FROM, 20270104);
  assert.equal(weekdayOf(MONDAY_WEEKS_FROM), 0, 'a Monday, the first of January 2027');
  for (let i = 1; i < SPAN.length; i++) {
    const day = SPAN[i];
    const step = councilWeek(day) - councilWeek(SPAN[i - 1]);
    assert.ok(step === 0 || step === 1, `the week never jumps or goes back: ${day}`);
    if (day <= 20261231) assert.equal(step === 1, weekdayOf(day) === 3, `to the year's end it turns on Thursdays: ${day}`);
    else if (day <= 20270110) assert.equal(step, 0, `31 December to 10 January is one week: ${day}`);
    else assert.equal(step === 1, weekdayOf(day) === 0, `from then on it turns on Mondays: ${day}`);
  }
  // (and from the 11th the two weeks of the game turn together)
  assert.equal(councilWeek(20270111) - councilWeek(20270110), 1);
  assert.equal(weekOf(20270111) - weekOf(20270110), 1);
});

/** A save with a War, trophies to spend and a hero still to be won. */
function warSave(): Meta {
  const m = startedMeta(9);
  m.war = { ...newWar(), trophies: 600 };
  return m;
}

test('the changeover week, a plea: one bought in the old week\'s last days is that week\'s (the next on Monday the 11th); none bought, it is there on Monday the 4th, once', () => {
  const kind = (m: Meta) => shardHeroes(m)[0];
  // (claimed: a plea on Saturday 2 January)
  const a = warSave();
  assert.ok(buyShard(a, kind(a), 20270102));
  for (const day of [20270103, 20270104, 20270107, 20270110]) assert.equal(shardsLeft(a.war!, day), 0, `not paid twice: ${day}`);
  assert.equal(buyShard(a, kind(a), 20270104), null);
  assert.equal(shardsLeft(a.war!, 20270111), SHARD_WEEK, 'Monday the 11th');
  // (claimed before the old week began: Wednesday 30 December is the week before, so the new week's plea is there from Thursday as ever)
  const b = warSave();
  assert.ok(buyShard(b, kind(b), 20261230));
  assert.equal(shardsLeft(b.war!, 20261231), SHARD_WEEK, 'nobody\'s week is cut short: the old week still turns on its Thursday');
  // (not claimed: the week's plea waits through the changeover)
  const c = warSave();
  for (const day of [20261231, 20270103, 20270104]) assert.equal(shardsLeft(c.war!, day), SHARD_WEEK);
  assert.ok(buyShard(c, kind(c), 20270104));
  assert.equal(shardsLeft(c.war!, 20270110), 0);
  assert.equal(shardsLeft(c.war!, 20270111), SHARD_WEEK);
  // (and an ordinary Monday week after)
  assert.ok(buyShard(c, kind(c), 20270113));
  assert.equal(shardsLeft(c.war!, 20270117), 0);
  assert.equal(shardsLeft(c.war!, 20270118), SHARD_WEEK);
});

test('the changeover week, the Warbands\' chests: a daily cleared on 2 January was the week\'s first, so none comes again before Monday the 11th; none cleared, Monday the 4th\'s clear brings them', () => {
  const full = (): Meta => {
    const m = startedMeta(9);
    // (every army's tenth star won: the Warbands regroup for each)
    for (const a of ARMIES) m.armies[a.id] = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7, 1: 7, 2: 7, 3: 1 } } as never;
    return m;
  };
  const m = full();
  if (!ARMIES.some((a) => armyStars(m, a).got >= TENTH_STAR)) return assert.fail('the test save has no army at its tenth star');
  // (claimed: the daily cleared on Saturday 2 January)
  assert.ok(warbandChests(m, 20270102).length > 0 || warbandChests(m, 20270111).length > 0, 'some army\'s turn falls in one of the two weeks');
  m.daily['20270102'] = { best: 0, plays: 1, cleared: true };
  for (const day of [20270103, 20270104, 20270108, 20270110]) assert.deepEqual(warbandChests(m, day), [], `not paid twice: ${day}`);
  // (not claimed: the same chests are there on any day of the eleven, once)
  const n = full();
  assert.deepEqual(warbandChests(n, 20270104).map((c) => c.army), warbandChests(n, 20261231).map((c) => c.army));
  assert.deepEqual(warbandChests(n, 20270104).map((c) => c.seed), warbandChests(n, 20270102).map((c) => c.seed));
  n.daily['20270104'] = { best: 0, plays: 1, cleared: true };
  assert.deepEqual(warbandChests(n, 20270109), []);
  // (and the armies still take turns week about: the week of the 11th is the other armies')
  const turn = (day: number) => warbandChests(full(), day).map((c) => c.army).join();
  assert.notEqual(turn(20270111), turn(20270104));
  assert.equal(turn(20270118), turn(20270104));
});
