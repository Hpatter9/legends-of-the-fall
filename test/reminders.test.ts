// REMINDERS (docs/notes/reminders.md): what the phone is left with as the player goes, when it may show, and that it is off until asked for.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { byDay, REMINDER_WORDS, REMINDERS, remindersFor } from '../src/reminderRules';
import { DEFAULTS, parseSettings } from '../src/settings';
import { startBuild } from '../src/sim/castle';
import { startedMeta } from '../src/sim/meta';
import { STAMINA, settleStamina } from '../src/sim/stamina';

const NOON = new Date(2026, 11, 30, 12, 0).getTime();
const at = (day: number, h: number, min = 0): number => new Date(2026, 11, day, h, min).getTime();
/** A keep with its builders idle and its stamina full. */
const keep = () => {
  const m = startedMeta(7);
  delete m.works;
  settleStamina(m, NOON).n = STAMINA.CAP;
  return m;
};

test('a keep with nothing under way leaves no reminder', () => {
  assert.deepEqual(remindersFor(keep(), NOON), []);
});

test('the builders’ work is told of when it stands, by its name and level', () => {
  const m = keep();
  m.crowns = 1e6;
  m.castle.barracks = 2;
  assert.ok(startBuild(m, 'barracks', NOON));
  const [r, ...rest] = remindersFor(m, NOON);
  assert.equal(rest.length, 0);
  assert.equal(r.id, REMINDERS.WORKS);
  assert.equal(r.at, m.works!.doneAt);
  assert.equal(r.title, 'Barracks: level 3 is finished');
  assert.equal(REMINDER_WORDS.works('Chapel', 1), 'Chapel: finished');
  // (left again as it is about to stand, or after: nothing)
  assert.deepEqual(remindersFor(m, m.works!.doneAt - REMINDERS.SOON_MS + 1), []);
  assert.deepEqual(remindersFor(m, m.works!.doneAt + 5), []);
});

test('the stamina is told of as the last of it comes back, and not when it is full or over', () => {
  const m = keep();
  const s = settleStamina(m, NOON);
  s.n = STAMINA.CAP - 10;
  s.at = NOON;
  const [r] = remindersFor(m, NOON);
  assert.equal(r.id, REMINDERS.STAMINA);
  assert.equal(r.at, NOON + 10 * STAMINA.EVERY_MS);
  assert.equal(settleStamina(m, r.at).n, STAMINA.CAP);
  s.n = STAMINA.CAP + 40;
  assert.deepEqual(remindersFor(m, NOON), []);
});

test('none shows in the night: it waits for the morning, the same day’s or the next', () => {
  assert.equal(byDay(at(30, 8)), at(30, 8));
  assert.equal(byDay(at(30, 21, 59)), at(30, 21, 59));
  assert.equal(byDay(at(30, 22)), at(31, 8));
  assert.equal(byDay(at(31, 23, 30)), at(32, 8), 'over the year’s end');
  assert.equal(byDay(at(30, 3, 15)), at(30, 8));
});

test('off until the player turns it on, and the words sell nothing', () => {
  assert.equal(DEFAULTS.reminders, false);
  assert.equal(parseSettings('{"music":40}').reminders, false);
  assert.equal(parseSettings('{"reminders":true}').reminders, true);
  // (Google Play is strict about notices that advertise)
  for (const w of Object.values(REMINDER_WORDS)) assert.doesNotMatch(typeof w === 'string' ? w : w('Barracks', 2), /shop|sale|refill|buy|raven|crown/i);
  // (the icon named is in the app)
  assert.match(readFileSync('src/reminders.ts', 'utf8'), /smallIcon: 'ic_reminder'/);
  for (const d of ['xxhdpi', 'xxxhdpi']) assert.ok(existsSync(`android/app/src/main/res/drawable-${d}/ic_reminder.png`), d);
});
