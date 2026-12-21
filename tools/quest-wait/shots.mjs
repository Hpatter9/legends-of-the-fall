// QUEST-WAIT (docs/notes/speed-lock-quest-wait.md): the quest board's waits at the three upright phones, from the quest board's own mid-game
// save: a stamped paper claimed (its place says "New quest in 4 h"), three places waiting at once with different times left
// (waits-<w>.jpg), the countdown written again as the time passes, and a wait ending while the board is open (its paper pinned up:
// refilled-<w>.jpg). The board never scrolls and its lines stay on their places.
// Run after `npm run web`:  node tools/quest-wait/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, openGame, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = process.env.OUT ?? 'docs/samples/speed-lock-quest-wait';
mkdirSync(OUT, { recursive: true });
const server = serve();
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const problems = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) problems.push(what); };
const H = 3600000;
for (const [width, height] of [[393, 852], [360, 780], [412, 915]]) {
  const { context, page, errors } = await openGame(browser, server.address().port, { width, height, scale: 2 });
  const wait = (ms) => page.waitForTimeout(ms);
  const shot = async (name) => {
    await page.screenshot({ path: `${OUT}/quest-${name}-${width}.jpg`, type: 'jpeg', quality: 84 });
    const fit = await page.evaluate(() => {
      const b = document.querySelector('#questBoard .omBody');
      const card = document.querySelector('#questBoard .om')?.getBoundingClientRect();
      // (each empty place's line inside its own place, and inside the board)
      const lines = [...document.querySelectorAll('.qbTomorrow')].map((l) => { const r = l.getBoundingClientRect(); const p = l.parentElement.getBoundingClientRect(); return r.left >= p.left - 1 && r.right <= p.right + 1 && r.width > 0; });
      return b ? { over: b.scrollHeight - b.clientHeight, onScreen: !!card && card.top >= 0 && card.bottom <= innerHeight + 1, lines: lines.every(Boolean) } : null;
    });
    check(!!fit && fit.over <= 1 && fit.onScreen && fit.lines, `${width} ${name}: nothing scrolls, the card on the screen, each line on its place (${JSON.stringify(fit)})`);
  };
  const lines = () => page.evaluate(() => [...document.querySelectorAll('.qbTomorrow')].map((l) => l.textContent));
  await page.evaluate(() => window.__game.home.show('battle'));
  await wait(300);
  await page.evaluate(() => window.__game.home.openQuests('board'));
  await wait(1200);
  // (the stamped paper claimed: its place empty, four hours to wait)
  await page.locator('.qbPaper.s-complete').first().click();
  await wait(600);
  await page.locator('#questBoard .omPrimary').click();
  await wait(1300);
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#questBoard)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await wait(500);
  let said = await lines();
  // (near midnight the day's turn is sooner than four hours: either way it is a time)
  check(said.length === 1 && /^New quest in (4 h|[0-3] h( \d+ m)?|\d+ m)$/.test(said[0]), `${width}: a claimed place says how long is left (${said.join(' | ')})`);
  await shot('claimed');
  const sub = await page.evaluate(() => document.querySelector('#questBoard .omSub')?.textContent);
  check(/new quest in /.test(sub ?? ''), `${width}: the sub line says the soonest (${sub})`);
  // (left and opened again at once: the place still waits)
  await page.locator('#questBoard .omBack').click();
  await wait(500);
  await page.evaluate(() => window.__game.home.openQuests('board'));
  await wait(1000);
  check((await lines()).length === 1, `${width}: opened again, the place still waits`);
  // (three places waiting, each with its own time left: two more papers taken down as claims at other moments would leave them)
  await page.evaluate((H) => {
    const g = window.__game;
    const s = g.meta.quests;
    const now = Date.now();
    const empty = s.board.indexOf(null);
    const others = s.board.map((id, at) => (id ? at : -1)).filter((at) => at >= 0).slice(-2);
    s.emptied = s.board.map(() => null);
    s.emptied[empty] = now - (H + 46 * 60000);
    const left = [14 * 60000 + 20000, 3 * H + 59 * 60000];
    others.forEach((at, i) => { s.active = s.active.filter((a) => a.id !== s.board[at]); s.board[at] = null; s.emptied[at] = now - (4 * H - left[i]); });
    // (the day's turn out of the way of the picture: the device's midnight may be near)
    window.__keepMidnight = true;
  }, H);
  await page.locator('#questBoard .omBack').click();
  await wait(400);
  await page.evaluate(() => window.__game.home.openQuests('board'));
  await wait(1200);
  said = await lines();
  check(said.length === 3 && said.every((l) => /^New quest in /.test(l)), `${width}: three places, three waits (${said.join(' | ')})`);
  await shot('waits');
  // (one wait ends while the board is open: at the next tick its paper is pinned up, the others still counting)
  const before = await page.evaluate((H) => { const s = window.__game.meta.quests; const at = s.emptied.findIndex((t) => t !== null); s.emptied[at] = Date.now() - 4 * H + 2500; return { at, pool: s.offers.length }; }, H);
  await wait(9000);
  const after = await page.evaluate(() => { const s = window.__game.meta.quests; return { board: s.board.map((id) => !!id), unread: s.active.filter((a) => a.unread).length, papers: document.querySelectorAll('.qbPaper').length }; });
  said = await lines();
  check(after.board[before.at] && said.length === 2, `${width}: the wait over, its paper is pinned up with the board open; two still wait (${said.join(' | ')}; pool ${before.pool})`);
  await shot('refilled');
  // (the clock set back a week: the place shows four hours at most)
  await page.evaluate(() => { const s = window.__game.meta.quests; const at = s.emptied.findIndex((t) => t !== null); s.emptied[at] = Date.now() + 7 * 24 * 3600000; });
  await wait(6000);
  said = await lines();
  check(said.every((l) => /^New quest in (4 h|[0-3] h( \d+ m)?|\d+ m)$/.test(l)), `${width}: a time from the future never shows more than four hours (${said.join(' | ')})`);
  if (errors.length) problems.push(`${width}: ${errors.join('; ')}`);
  await context.close();
}
await browser.close();
server.close();
console.log(problems.length ? `${problems.length} problem(s):\n${problems.join('\n')}` : 'all good');
process.exit(problems.length ? 1 : 0);
