// FIX-LATE-GAME (docs/notes/fix-late-game.md): the calendar walked in the built page on a late save, the phone's clock and time zone in
// our hands: the New Year with the game open and with it closed, the daily's card read over midnight, 28 February and the leap day,
// both of a year's clock changes (and a land whose clocks change at midnight), a phone carried over the date line both ways, a clock
// set back a day, and one set forward a year and put right. Each step writes what the save and the page say, and the walk fails on a
// page fault, a "NaN" or "undefined" on the page, or a check that does not hold.
//
//   node build.mjs --out out/late-cal && node tools/fix-late-game/calendar.mjs [walk ...]
import { writeFileSync } from 'node:fs';
import { phone, done, faults, OUT } from './cal-lib.mjs';

const only = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--w');
const log = [];
const fails = [];
const say = (s) => { console.log(s); log.push(s); };
const check = (ok, what) => { say(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const HOUR = 3600_000;

async function note(p, label) {
  const s = await p.state();
  say(`  [${label}] ${s.local} · plate "${s.dailyPlate}" · board stocked ${s.stocked} · tickets ${JSON.stringify(s.tickets)} · works ${s.works ? Math.round(s.works.left / 60000) + ' min left' : 'none'} · daily ${JSON.stringify(s.daily)}`);
  check(s.bad.length === 0, `${label}: no "undefined", "NaN" or "Invalid Date" on the page${s.bad.length ? ': ' + s.bad.join(' | ') : ''}`);
  return s;
}
/** The Daily's card: opened from the camp; its day line. */
async function dailyCard(p) {
  await p.page.evaluate(() => document.getElementById('hmDaily').click());
  await p.page.waitForTimeout(500);
  return p.page.evaluate(() => { const c = document.getElementById('dailyCard'); return c ? c.innerText.replace(/\s+/g, ' ').slice(0, 160) : null; });
}
const fightDaily = async (p) => { await p.page.evaluate(() => [...document.querySelectorAll('#dailyCard button')].find((b) => /Fight/.test(b.textContent))?.click()); await p.page.waitForTimeout(1500); };
const runOf = (p) => p.page.evaluate(() => { const r = window.__game.run; return r?.mode ? { ...r.mode, stage: r.stage, over: r.over } : null; });
const home = async (p) => { await p.page.evaluate(() => window.__game.home.open()); await p.page.waitForTimeout(500); await p.clear(); };
/** The quest board opened and read: its words. */
async function board(p) {
  await p.page.evaluate(() => window.__game.home.openQuests('board'));
  await p.page.waitForTimeout(700);
  const t = await p.page.evaluate(() => document.getElementById('questBoard')?.innerText.replace(/\s+/g, ' ').slice(0, 400) ?? null);
  await p.clear();
  return t;
}

const WALKS = {
  /** The New Year with the game open, nothing touched: the camp sees the day turn by itself. */
  async 'new-year-open'() {
    const p = await phone({ name: 'new-year-open' });
    await p.open('2026-12-31T23:59:20');
    const a = await note(p, 'before');
    await p.shot('new-year-open-1-before');
    await p.pass(60_000);
    await p.page.waitForTimeout(1500);
    const b = await note(p, 'after, untouched');
    await p.shot('new-year-open-2-after');
    check(b.local.startsWith('2027-01-01'), 'the phone says 1 January 2027');
    check(a.dailyPlate !== b.dailyPlate, 'the camp shows the new day\'s daily without a tap');
    check(b.stocked === 20270101, 'the quest board was restocked for 1 January');
    const card = await dailyCard(p);
    say(`  card: ${card}`);
    check(/Friday 1 January/.test(card ?? ''), 'the Daily\'s card names Friday 1 January');
    await p.close();
  },
  /** The Daily's card read over midnight: the day it showed is the day that starts and is counted. */
  async 'card-over-midnight'() {
    const p = await phone({ name: 'card-over-midnight' });
    await p.open('2026-12-31T23:59:20');
    const card = await dailyCard(p);
    check(/Thursday 31 December/.test(card ?? ''), `the card names Thursday 31 December (${card?.slice(0, 60)})`);
    await p.pass(60_000);
    await fightDaily(p);
    const run = await runOf(p);
    const s = await note(p, 'fighting');
    say(`  run: ${JSON.stringify(run)}`);
    check(run?.kind === 'daily' && run.date === 20261231 && !run.practice, 'the run is 31 December\'s, counted: the day the card showed');
    check(s.daily['20261231']?.plays === 1 && !s.daily['20270101'], 'the play is counted on 31 December, and 1 January\'s is still to come');
    // (back at the camp on 1 January: the old day's run is still in its slot; the Daily offers the new day)
    await home(p);
    const card2 = await dailyCard(p);
    check(/Friday 1 January/.test(card2 ?? ''), `at the camp again the card names Friday 1 January (${card2?.slice(0, 60)})`);
    await p.shot('card-over-midnight');
    await p.close();
  },
  /** The New Year with the game closed: put down on the 31st with a daily begun, picked up on the 1st. */
  async 'new-year-closed'() {
    const p = await phone({ name: 'new-year-closed' });
    await p.open('2026-12-31T18:00:00');
    await dailyCard(p);
    await fightDaily(p);
    const a = await note(p, '31 December, a daily begun');
    check(a.daily['20261231']?.plays === 1, 'the daily is begun and counted');
    await p.close();
    await p.open('2027-01-01T09:00:00');
    const b = await note(p, '1 January');
    await p.shot('new-year-closed');
    check(/not tried/.test(b.dailyPlate ?? ''), 'the new day\'s daily is not tried');
    check(b.stocked === 20270101, 'the board was restocked for 1 January');
    const card = await dailyCard(p);
    check(/Friday 1 January/.test(card ?? ''), 'the card names Friday 1 January');
    await p.close();
  },
  /** 28 February 2027 (no leap day), 28 and 29 February 2028 (one). */
  async 'leap-days'() {
    for (const [from, to, words] of [['2027-02-28', '2027-03-01', 'Monday 1 March'], ['2028-02-28', '2028-02-29', 'Tuesday 29 February'], ['2028-02-29', '2028-03-01', 'Wednesday 1 March']]) {
      const p = await phone({ name: `leap ${from}` });
      await p.open(`${from}T23:59:20`);
      await p.pass(60_000);
      await p.page.waitForTimeout(1200);
      const s = await note(p, `${from} over midnight`);
      check(s.local.startsWith(to), `the day after ${from} is ${to}`);
      check(s.stocked === Number(to.replaceAll('-', '')), 'the board is restocked for it');
      const card = await dailyCard(p);
      check(new RegExp(words).test(card ?? ''), `the Daily's card names ${words} (${card?.slice(0, 70)})`);
      if (to === '2028-02-29') await p.shot('leap-day');
      await p.close();
    }
  },
  /** The clocks change: the hour that is skipped, the hour lived twice, and a land whose clocks change at midnight itself. */
  async 'clock-changes'() {
    for (const [zone, at, day, what] of [
      ['America/Denver', '2027-03-14T01:59:30', '2027-03-14', 'spring forward in the Mountains'],
      ['America/Denver', '2027-11-07T01:59:30', '2027-11-07', 'fall back in the Mountains'],
      ['Europe/London', '2027-03-28T00:59:30', '2027-03-28', 'spring forward in London'],
      ['Europe/London', '2027-10-31T01:59:30', '2027-10-31', 'fall back in London'],
      ['America/Santiago', '2027-09-04T23:59:30', '2027-09-05', 'Chile, where midnight itself is skipped'],
      ['America/Santiago', '2027-04-03T23:59:30', '2027-04-03', 'Chile, where the hour before midnight is lived twice'],
    ]) {
      const p = await phone({ name: what, zone });
      await p.open(at);
      await p.pass(60_000);
      await p.page.waitForTimeout(1200);
      const s = await note(p, what);
      check(s.local.startsWith(day), `${what}: the day is ${day} (${s.local})`);
      check(s.stocked === Number(day.replaceAll('-', '')), `${what}: the board is stocked for that day`);
      const b = await board(p);
      check(b !== null && !/NaN|undefined|-\d+ ?(h|m)\b/.test(b), `${what}: the board's waits read sanely`);
      await p.close();
    }
  },
  /** A phone carried west over the date line (a day lived twice) and east over it (a day never lived). */
  async 'date-line'() {
    const p = await phone({ name: 'date-line', zone: 'Pacific/Auckland' });
    await p.open('2027-01-02T01:00:00');
    await dailyCard(p);
    await fightDaily(p);
    const a = await note(p, 'Auckland, 2 January 01:00, a daily begun');
    check(a.daily['20270102']?.plays === 1, '2 January\'s daily is begun in Auckland');
    await p.close();
    // (nine hours' flight: Auckland 2 January 10:00 is Honolulu 1 January 11:00)
    await p.open('2027-01-01T11:00:00', { zone: 'Pacific/Honolulu' });
    const b = await note(p, 'Honolulu, 1 January 11:00');
    check(/not tried/.test(b.dailyPlate ?? ''), 'the 1st, lived again, has its own daily to play');
    check(b.stocked === 20270101, 'the board is stocked for the day the phone says');
    const brd = await board(p);
    check(brd !== null && !/NaN|undefined/.test(brd), 'the board reads sanely');
    await p.close();
    await p.open('2027-01-02T09:00:00');
    const c = await note(p, 'Honolulu, 2 January');
    check(!/not tried/.test(c.dailyPlate ?? ''), 'the 2nd, begun in Auckland, is not offered as new again');
    await p.close();
    // (and east again: Honolulu 2 January 22:00 is Auckland 3 January 21:00; landing on the 4th)
    await p.open('2027-01-04T06:00:00', { zone: 'Pacific/Auckland' });
    const d = await note(p, 'Auckland, 4 January (the 3rd never lived)');
    check(/not tried/.test(d.dailyPlate ?? '') && d.stocked === 20270104, 'the 4th is a new day like any other');
    await p.close();
  },
  /** The clock set back a day, with builders at work, the auto runs spent and the daily played. */
  async 'clock-back-a-day'() {
    const p = await phone({ name: 'clock-back-a-day' });
    // (noon on 5 January in the Mountains, written into the save as the game would have: a three-hour level begun, the day's auto runs
    // spent, the daily played)
    const noon = Date.parse('2027-01-05T12:00:00-07:00');
    p.edit((m) => { m.works = { id: 'barracks', level: 5, doneAt: noon + 3 * HOUR }; m.autoTickets = { day: 20270105, used: 10 }; m.daily['20270105'] = { best: 0, plays: 1 }; });
    await p.open('2027-01-05T12:00:00');
    const a = await note(p, '5 January: three hours of building left');
    await p.close();
    await p.open('2027-01-04T12:00:00');
    const b = await note(p, 'the clock set back to 4 January');
    await p.shot('clock-back-a-day');
    check(b.works && b.works.left <= 3 * HOUR + 1000, `the builders have their three hours left, not twenty-seven (${b.works ? (b.works.left / HOUR).toFixed(1) : '?'} h)`);
    check(/not tried/.test(b.dailyPlate ?? ''), 'the 4th\'s daily is there to play');
    await p.close();
    await p.open('2027-01-05T12:30:00');
    const c = await note(p, 'the clock put right, 5 January');
    check(!c.works || c.works.left <= 2.5 * HOUR + 1000, `the builders are no later than they were (${c.works ? (c.works.left / HOUR).toFixed(1) + ' h left' : 'the level stands'})`);
    check(!/not tried/.test(c.dailyPlate ?? ''), 'the 5th\'s daily is still the one already played');
    await p.close();
  },
  /** The clock set forward a year, the game played there (a build begun, the board opened, a daily begun), and the clock put right. */
  async 'year-ahead-and-back'() {
    const p = await phone({ name: 'year-ahead-and-back' });
    await p.open('2027-01-05T12:00:00');
    await note(p, '5 January 2027');
    await p.close();
    // (a three-hour level begun at noon on 5 January 2028, by the clock that was a year ahead)
    p.edit((m) => { m.works = { id: 'barracks', level: 5, doneAt: Date.parse('2028-01-05T12:00:00-07:00') + 3 * HOUR }; });
    await p.open('2028-01-05T12:00:00');
    const brd = await board(p);
    say(`  the board a year ahead: ${brd?.slice(0, 120)}`);
    await dailyCard(p);
    await fightDaily(p);
    await home(p);
    const a = await note(p, '5 January 2028, a build and a daily begun');
    check(a.stocked === 20280105, 'the board is stocked for the day the phone says');
    await p.close();
    await p.open('2027-01-05T12:10:00');
    const b = await note(p, 'the clock put right: 5 January 2027');
    await p.shot('year-ahead-and-back');
    check(b.works && b.works.left <= 3 * HOUR + 1000, `the builders have three hours left, not a year (${b.works ? (b.works.left / HOUR).toFixed(1) : '?'} h)`);
    check(b.stocked === 20270105, 'the board is stocked for today');
    check(/not tried/.test(b.dailyPlate ?? ''), 'today\'s daily is there to play');
    const brd2 = await board(p);
    check(brd2 !== null && !/NaN|undefined|\d{3,} ?(h|d)\b/.test(brd2), `the board's waits read sanely (${brd2?.slice(0, 100)})`);
    await p.close();
  },
  /** The starter pack's 72 hours (the Shop shown by the web build's `?shop=fake`) with the clock set forward, back and over a day's turn. */
  async 'starter-offer'() {
    const offer = (p) => p.page.evaluate(() => { const f = window.__game.meta.purchases?.starterFrom ?? null; return { from: f, hoursLeft: f === null ? null : Math.round(((f + 72 * 3600_000 - Date.now()) / 3600_000) * 10) / 10, pip: !!document.querySelector('.hasOffer, .starterPip, [class*=starter]') }; });
    // (forward and back: the offer begun at 22:00 on 31 December; over the day's turn; a year ahead; put right)
    let p = await phone({ name: 'starter, forward and back', query: '?shop=fake' });
    await p.open('2026-12-31T22:00:00');
    const a = await offer(p);
    say(`  begun: ${JSON.stringify(a)}`);
    check(a.from !== null && a.hoursLeft === 72, 'the offer begins with 72 hours');
    await p.close();
    await p.open('2027-01-01T01:00:00');
    const b = await offer(p);
    check(b.from === a.from && b.hoursLeft === 69, `over the day's turn it has 69 hours left (${b.hoursLeft})`);
    await p.close();
    await p.open('2028-01-01T01:00:00');
    const c = await offer(p);
    await note(p, 'a year ahead');
    check(c.from === a.from && c.hoursLeft < 0, 'a year ahead it reads gone, and its start is not touched');
    await p.close();
    await p.open('2027-01-01T08:00:00');
    const d = await offer(p);
    check(d.from === a.from && d.hoursLeft === 62, `the clock put right, it is back with the 62 hours it truly has (${d.hoursLeft})`);
    await p.close();
    // (begun under a clock a year ahead, then put right: 72 hours from now, not a year)
    p = await phone({ name: 'starter, begun a year ahead', query: '?shop=fake' });
    await p.open('2028-01-01T08:00:00');
    const e = await offer(p);
    check(e.hoursLeft === 72, 'begun a year ahead: 72 hours');
    await p.close();
    await p.open('2027-01-01T08:00:00');
    const f = await offer(p);
    await note(p, 'begun a year ahead, the clock put right');
    check(f.hoursLeft === 72, `the clock put right: 72 hours from now, not a year and 72 hours (${f.hoursLeft})`);
    await p.close();
    await p.open('2027-01-04T08:10:00');
    const g = await offer(p);
    check(g.hoursLeft < 0, 'and three days on it is gone');
    await p.close();
    // (the clock set back a day in the middle)
    p = await phone({ name: 'starter, a day back', query: '?shop=fake' });
    await p.open('2027-01-05T12:00:00');
    await p.close();
    await p.open('2027-01-04T12:00:00');
    const h = await offer(p);
    check(h.hoursLeft === 72, `the clock a day back: 72 hours from now at the most (${h.hoursLeft})`);
    await p.close();
  },
  /** The changeover to one Monday week (31 December to 10 January is one week of eleven days), at the three phones: the daily won in the
   *  page on 4, 5 and 11 January by a save that had the week's Warband chests on 2 January and by one that had not. The win is a real
   *  one of the day's last wave (its foes' health taken down by hand); the chests are what the page itself paid. (The plea cannot be
   *  walked: the Nemesis War, which sells it, is switched off for players, `NEMESIS`; its week is held by the rule tests.)
   *  `--w 360` walks one phone, `--had` / `--none` one of the two saves, so the six can be run side by side. */
  async changeover() {
    const ten = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7, 1: 7, 2: 7, 3: 1 } };
    const win = async (p, day) => {
      await dailyCard(p);
      await fightDaily(p);
      const got = await p.page.evaluate(() => {
        const g = window.__game;
        g.run.stage = 10;
        g.newBattle();
        g.endIntro?.();
        g.autoArrange();
        g.begin();
        g.speed = 3;
        return { phase: g.b.phase, before: g.meta.stash.length };
      });
      for (let i = 0; i < 60; i++) {
        const over = await p.page.evaluate(() => { const g = window.__game; for (const u of g.b.units) { if (u.side === 'foe') u.hp = Math.min(u.hp, 1); else u.hp = u.maxHp; } return g.b.phase === 'won' && !!g.settled; });
        if (over) break;
        await p.page.clock.runFor(500);
      }
      await p.page.waitForTimeout(400);
      const r = await p.page.evaluate((n) => { const g = window.__game; return { won: g.b.phase, cleared: !!g.run.cleared, chests: g.meta.stash.slice(n).map((c) => c.army), result: document.getElementById('result')?.innerText.replace(/\s+/g, ' ').slice(0, 160) }; }, got.before);
      say(`  ${p.name}, ${day}: ${JSON.stringify(r)}`);
      return r;
    };
    const one = async (w, h, had) => {
      const p = await phone({ name: `${w}x${h} ${had ? 'had them on 2 January' : 'had none'}`, w, h });
      p.edit((m) => { for (const id of Object.keys(m.armies)) m.armies[id] = { ...ten }; m.stash = []; if (had) m.daily['20270102'] = { best: 0, plays: 1, cleared: true, over: true, wave: 10 }; });
      for (const [when, words, want] of [['2027-01-04T10:00:00', 'Monday 4 January', !had], ['2027-01-05T10:00:00', 'Tuesday 5 January', false], ['2027-01-11T10:00:00', 'Monday 11 January', true]]) {
        await p.open(when);
        const r = await win(p, words);
        const n = r.chests.filter((a) => a !== 'daily').length;
        check(r.cleared && r.chests.includes('daily'), `${p.name}, ${words}: the daily is won and its chest paid`);
        check(want ? n > 0 : n === 0, `${p.name}, ${words}: ${want ? 'the Warbands\' chests come' : 'no Warband chest'} (${n})`);
        await home(p);
        if (words.includes('Monday')) await p.shot(`changeover-${w}-${had ? 'had' : 'none'}-${when.slice(5, 10)}`);
        const s = await p.state();
        check(s.bad.length === 0, `${p.name}, ${words}: nothing broken on the page`);
      }
      await p.close();
    };
    const sizes = [[393, 852], [360, 780], [412, 915]].filter(([w]) => !process.argv.includes('--w') || w === Number(process.argv[process.argv.indexOf('--w') + 1]));
    for (const [w, h] of sizes) for (const had of [true, false].filter((x) => !process.argv.includes(x ? '--none' : '--had'))) await one(w, h, had);
  },
};

for (const [name, walk] of Object.entries(WALKS)) {
  if (only.length && !only.some((o) => name.includes(o))) continue;
  say(`\n${name}`);
  try {
    await walk();
  } catch (e) {
    check(false, `${name}: the walk stopped: ${String(e).slice(0, 300)}`);
  }
}
check(faults.length === 0, `no fault on the page in any walk${faults.length ? ': ' + [...new Set(faults)].slice(0, 6).join(' | ') : ''}`);
writeFileSync(`${OUT}/calendar.txt`, log.join('\n') + '\n');
await done();
console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nEvery check held');
process.exit(fails.length ? 1 : 0);
