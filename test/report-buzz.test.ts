// REPORT (docs/notes/report-problem.md) and BUZZ (docs/notes/buzz.md): what a problem report holds and how faults are kept; which moments
// of a fight buzz the phone, and the switch that stops it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BUZZ, BUZZ_GAP_MS, buzzDue, fightBuzz, mergeBuzz } from '../src/buzzRules';
import { FAULTS, faultOf, mailLink, parseFaults, REPORT_TO, REPORT_WORDS, reportText, whereFrom, withFault, type Fault } from '../src/reportRules';
import { DEFAULTS, parseSettings, settingsPages } from '../src/settings';
import { BOSS_IDS } from '../src/sim/foes';
import { keyOf, ultimateOf } from '../src/sim/abilities';
import type { BattleEvent, Unit } from '../src/sim/battle';

const T = Date.UTC(2026, 11, 30, 12);
const fault = (what: string, at = T): Fault => ({ at, n: 1, v: '1', what, from: [] });

test('a fault keeps its words and where it came from, with no address in it; a late layout is no fault', () => {
  const e = new TypeError('x is not a function');
  e.stack = 'TypeError: x is not a function\n    at a (https://example.test/some/where/game.js?v=12:3:456)\n    at https://localhost/game.js:9:1\n    at b (capacitor://localhost/game.js:7:7)';
  const f = faultOf(e, T, '0.1.0', 'the drawing')!;
  assert.equal(f.what, 'the drawing: TypeError: x is not a function');
  assert.deepEqual(f.from, ['at a (game.js:3:456)', 'at game.js:9:1', 'at b (game.js:7:7)']);
  assert.equal(faultOf('ResizeObserver loop completed with undelivered notifications.', T, '1'), null);
  // (whatever is thrown: a promise may be refused with anything)
  for (const odd of [undefined, null, 'text', 4, {}, { message: 5 }]) assert.ok(faultOf(odd, T, '1')!.what.length > 0);
  assert.ok(faultOf('y'.repeat(5000), T, '1')!.what.length <= FAULTS.WORDS);
  assert.deepEqual(whereFrom(undefined), []);
});

test('the same fault is counted, not listed twice, and only the newest are kept', () => {
  let log: Fault[] = [];
  for (let i = 0; i < 50; i++) log = withFault(log, fault('again', T + i));
  assert.equal(log.length, 1);
  assert.equal(log[0].n, 50);
  assert.equal(log[0].at, T + 49);
  for (let i = 0; i < 30; i++) log = withFault(log, fault(`other ${i}`));
  assert.equal(log.length, FAULTS.KEEP);
  assert.equal(log.at(-1)!.what, 'other 29');
  assert.deepEqual(parseFaults(JSON.stringify(log)), log);
  for (const bad of [null, '', '{', '4', '{"a":1}', '[null,3,{"at":"x"}]']) assert.deepEqual(parseFaults(bad), []);
});

test('the report holds the player’s words, where they were, the version, the errors newest first, and the stops', () => {
  const text = reportText({ said: '  The boss froze.  ', at: T, phone: 'Pixel 7', where: 'The Goblin Host · wave 7/15, fight', head: 'Version 0.1.0', set: 'battery saver off', faults: [fault('first'), fault('second')], stops: ['a stop'] });
  for (const s of ['The boss froze.\n', 'Pixel 7', 'wave 7/15', 'Version 0.1.0', 'battery saver off', 'a stop']) assert.ok(text.includes(s), s);
  assert.ok(text.indexOf('second') < text.indexOf('first'));
  const bare = reportText({ said: '', at: T, where: 'x', head: '', set: '', faults: [], stops: [] });
  assert.equal(bare.match(/None seen\./g)?.length, 2);
  assert.ok(bare.includes('(nothing written)'));
});

test('a mail holds the whole report, or says it was cut, and names nobody', () => {
  const body = (l: string): string => new URL(l).searchParams.get('body')!;
  assert.equal(body(mailLink('short & plain?', '')), 'short & plain?');
  const long = mailLink('⚔️🐐é '.repeat(900), '');
  assert.ok(long.length <= 1800 && long.length > 1700, String(long.length));
  assert.ok(body(long).endsWith(REPORT_WORDS.cut));
  assert.ok(long.startsWith('mailto:?subject='));
  // (and to the support address, once there is one)
  assert.ok(mailLink('x', 'help@example.test').startsWith('mailto:help@example.test?subject='));
});

test('the game sends nothing by itself: no server, and no stray address, in the report’s files', () => {
  for (const f of ['report', 'reportRules', 'reportView']) assert.doesNotMatch(readFileSync(`src/${f}.ts`, 'utf8'), /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|https?:\/\/[a-z]/i, f);
  // (an address, if any, is the one line `REPORT_TO`)
  for (const f of ['report', 'reportView']) assert.doesNotMatch(readFileSync(`src/${f}.ts`, 'utf8'), /[\w.]+@[\w-]+\.\w+/, f);
  assert.match(REPORT_TO, /^$|^[\w.+-]+@[\w.-]+\.\w+$/);
  for (const store of ['', 'play']) assert.ok(settingsPages(store).some((p) => p.id === 'report'), store || 'web');
});

test('a hero’s ultimate buzzes; an ordinary skill, a foe’s move and a blow do not', () => {
  const hero = { id: 1, side: 'hero', def: 'knight', alive: true, level: 60 } as Unit;
  const foe = { id: 2, side: 'foe', def: 'skeleton', alive: true } as Unit;
  const ult = keyOf(ultimateOf(hero)!);
  const skill = (by: number, name: string) => ({ kind: 'skill', by, name }) as BattleEvent;
  assert.equal(fightBuzz([skill(1, ult)], [hero, foe], new Set()), 'ult');
  assert.equal(fightBuzz([skill(1, 'something else'), skill(2, ult), { kind: 'hit' } as BattleEvent], [hero, foe], new Set()), null);
});

test('a boss’s fall buzzes once, and again only if it got up; a common foe’s fall never does', () => {
  const boss = { id: 3, side: 'foe', def: BOSS_IDS[0], alive: true } as Unit;
  const foe = { id: 4, side: 'foe', def: 'skeleton', alive: false } as Unit;
  const seen = new Set<number>();
  const tick = () => fightBuzz([], [boss, foe], seen);
  assert.equal(tick(), null);
  boss.alive = false;
  assert.deepEqual([tick(), tick()], ['boss', null]);
  boss.alive = true;
  assert.equal(tick(), null);
  boss.alive = false;
  assert.equal(tick(), 'boss');
});

test('a party’s ultimates do not run into one long buzz; a merge and a boss never wait; every buzz is short', () => {
  assert.equal(buzzDue('ult', BUZZ_GAP_MS - 1, 0), false);
  assert.equal(buzzDue('ult', BUZZ_GAP_MS, 0), true);
  for (const w of ['merge', 'mergeHigh', 'boss'] as const) assert.equal(buzzDue(w, 1, 0), true);
  assert.deepEqual([mergeBuzz(2), mergeBuzz(3), mergeBuzz(4)], ['merge', 'mergeHigh', 'mergeHigh']);
  for (const b of Object.values(BUZZ)) assert.ok(b.reduce((a, x) => a + x, 0) <= 300);
});

test('vibration is on until it is turned off, and the choice is kept', () => {
  assert.equal(DEFAULTS.buzz, true);
  assert.equal(parseSettings('{"music":40}').buzz, true, 'a save from before it');
  assert.equal(parseSettings('{"buzz":false}').buzz, false);
  assert.match(readFileSync('src/buzz.ts', 'utf8'), /if \(!settings\(\)\.buzz/);
});
