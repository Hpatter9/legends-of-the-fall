// QUEST-DAILY (docs/notes/quest-daily.md): the quest board's once-a-day restock at the three upright phones, on the tools' mid-game save
// (`tools/hero-field/lib.mjs` `midSave`: three papers up, one stamped Complete, more waiting in the pool):
//   1 `full`: the first opening of the day: every empty place filled from the pool;
//   2 `claimed`: the same day, after claims: the paper stamped Complete claimed (by taps) beside two places emptied earlier that day,
//     each empty place with its line on the planks, "New quests tomorrow";
//   3 `next-day`: the page's clock a day on: the board restocked, every place filled again.
// Run after `npm run web`:  node tools/quest-daily/shots.mjs   (shots in docs/samples/quest-daily/; fails on a page error)
import { mkdirSync } from 'node:fs';
import { serve, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = 'docs/samples/quest-daily';
mkdirSync(OUT, { recursive: true });
const server = serve();
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
const sizes = [[393, 852], [360, 780], [412, 915]];
const today = new Date();
const key = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const problems = [];

/** The game opened on a save, with the page's clock moved `days` on (the Date the page reads: the board's day is the device's). */
async function open(width, height, save, days = 0) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([save, days]) => {
    if (days) {
      const off = days * 86400000;
      const D = Date;
      class Later extends D {
        constructor(...a) { if (a.length) super(...a); else super(D.now() + off); }
        static now() { return D.now() + off; }
      }
      window.Date = Later;
    }
    if (sessionStorage.getItem('qd-set')) return;
    sessionStorage.setItem('qd-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(save));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
  }, [save, days]);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await page.waitForTimeout(300);
  return { context, page, errors };
}

const board = async (page) => {
  await page.evaluate(() => window.__game.home.openQuests('board'));
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#questBoard)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await page.waitForTimeout(300);
};
const tap = async (page, sel) => {
  const b = await page.locator(sel).filter({ visible: true }).first().boundingBox({ timeout: 8000 });
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
};
/** The save stamped as restocked today, with two places emptied earlier that day (as claims would leave them). */
const claimedToday = () => {
  const s = midSave();
  s.quests.board = ['cartersWheels', null, 'roundForTheHouse', null, 'quietHands', null];
  s.quests.stocked = key(today);
  return s;
};

for (const [w, h] of sizes) {
  // 1: the day's first opening: the board stocked to six
  {
    const { context, page, errors } = await open(w, h, midSave());
    await board(page);
    await page.screenshot({ path: `${OUT}/full-${w}.jpg`, type: 'jpeg', quality: 84 });
    const n = await page.locator('#questBoard .qbPaper').count();
    if (n !== 6) problems.push(`full-${w}: ${n} papers, not 6`);
    if (errors.length) problems.push(`full-${w}: ${errors.join('; ')}`);
    await context.close();
  }
  // 2: the same day, after claims: the stamped paper claimed by taps; three empty places, each with its line
  {
    const { context, page, errors } = await open(w, h, claimedToday());
    await board(page);
    await tap(page, '.qbPaper.s-complete');
    await page.waitForTimeout(900);
    await tap(page, '#questBoard .omPrimary');
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelectorAll('.omVeil:not(#questBoard)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
    await page.waitForTimeout(500);
    // (left and opened again the same day: still empty, each place saying so)
    await tap(page, '#questBoard .omBack');
    await page.waitForTimeout(600);
    await board(page);
    await page.screenshot({ path: `${OUT}/claimed-${w}.jpg`, type: 'jpeg', quality: 84 });
    const lines = await page.locator('#questBoard .qbTomorrow').count();
    const papers = await page.locator('#questBoard .qbPaper').count();
    if (lines !== 4 || papers !== 2) problems.push(`claimed-${w}: ${papers} papers and ${lines} lines, not 2 and 4`);
    if (errors.length) problems.push(`claimed-${w}: ${errors.join('; ')}`);
    await context.close();
  }
  // 3: the next day: the board restocked
  {
    const { context, page, errors } = await open(w, h, claimedToday(), 1);
    await board(page);
    await page.screenshot({ path: `${OUT}/next-day-${w}.jpg`, type: 'jpeg', quality: 84 });
    const n = await page.locator('#questBoard .qbPaper').count();
    if (n !== 6) problems.push(`next-day-${w}: ${n} papers, not 6`);
    if (errors.length) problems.push(`next-day-${w}: ${errors.join('; ')}`);
    await context.close();
  }
}
await browser.close();
server.close();
console.log(problems.length ? `problems:\n${problems.join('\n')}` : `shots in ${OUT}`);
process.exit(problems.length ? 1 : 0);
