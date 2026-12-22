// FIX-LATE-GAME, the calendar: the rules a date is handed to, swept a day at a time over the New Year, a leap day and both of a year's
// clock changes, and held to what a player would see. No clock is read: every date is made here and passed in.

import test from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_THEMES, DAILY_THEMES_FROM, THEME_GAP, dailyTheme, dayNumber as themeDay } from '../src/sim/dailyThemes';
import { dailyArmy, dailyBossName, DAILY_WAVES } from '../src/sim/daily';
import { dailyRun, dailySeed, dateKey, warbandChests } from '../src/sim/modes';
import { weekOf as councilWeek } from '../src/sim/council';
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

test('the day counts run on by one a day through the year\'s end and the leap day, and the weeks turn once in seven days, on the same weekday all through', () => {
  for (let i = 1; i < SPAN.length; i++) {
    assert.equal(dayNumber(SPAN[i]) - dayNumber(SPAN[i - 1]), 1, `${SPAN[i]}`);
    assert.equal(themeDay(SPAN[i]) - themeDay(SPAN[i - 1]), 1, `${SPAN[i]}`);
  }
  for (const [name, wk, turnsOn] of [['the caravan and respec week', weekOf, 0], ['the Council and Warband week', councilWeek, 3]] as const) {
    let turns = 0;
    for (let i = 1; i < SPAN.length; i++) {
      const step = wk(SPAN[i]) - wk(SPAN[i - 1]);
      assert.ok(step === 0 || step === 1, `${name} at ${SPAN[i]}`);
      if (step) {
        turns++;
        assert.equal(weekdayOf(SPAN[i]), turnsOn, `${name} turns on ${SPAN[i]}`);
      }
    }
    assert.ok(Math.abs(turns - (SPAN.length - 1) / 7) < 1);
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
