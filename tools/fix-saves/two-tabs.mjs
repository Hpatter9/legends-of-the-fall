// FIX-SAVES (docs/notes/fix-saves.md): the game open in two tabs. Tab A is opened, then tab B; B earns crowns and saves; A, which still
// holds the keep as it was, is then hidden (its save as it is put away). The storage must still hold B's keep: A, once another tab has
// written the save, must stop saving and say so. Then Start over in B: A must not write the old game back either.
//
//   npm run web && node tools/fix-saves/two-tabs.mjs
import { serve, launch, ready, midSave } from './lib.mjs';
import { settled } from '../lib/settledSave.mjs';

const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const save = { ...midSave(), ...settled(midSave()) };
const errors = [];
const open = async () => {
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await ready(page);
  return page;
};
// (the keep is put in the storage once, before either tab's game starts)
const first = await context.newPage();
await first.goto(`${base}manifest.webmanifest`);
await first.evaluate((s) => localStorage.setItem('legends.meta', JSON.stringify(s)), save);
await first.close();
const a = await open();
const b = await open();
const crownsOf = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta') ?? 'null')?.crowns ?? null);
const hide = (page) => page.evaluate(() => dispatchEvent(new Event('pagehide')));
const fails = [];
const start = await crownsOf(b);
// (B earns 500 crowns and saves, as any wave's end does)
await b.bringToFront();
await b.evaluate(() => { window.__game.meta.crowns += 500; });
await hide(b);
const earned = await crownsOf(b);
if (earned !== start + 500) fails.push(`tab B's save did not go in (${start} then ${earned})`);
await a.waitForTimeout(600);
// (A is put away: it must not write its older keep over B's)
await a.bringToFront();
await a.waitForTimeout(300);
await hide(a);
const after = await crownsOf(b);
if (after !== start + 500) fails.push(`tab A wrote its old keep over tab B's: ${after} crowns saved, tab B had earned ${start + 500}`);
const told = await a.evaluate(() => !!document.querySelector('#otherTab'));
if (!told) fails.push('tab A did not say the game had been opened elsewhere');
// (A's card loads the game again, from B's keep)
if (told) {
  await Promise.all([a.waitForNavigation({ waitUntil: 'load' }), a.locator('#otherTab button').last().click()]);
  await a.waitForFunction(() => typeof window.__game?.meta?.crowns === 'number', null, { timeout: 30000 }).catch(() => {});
  const got = await a.evaluate(() => window.__game?.meta?.crowns ?? null);
  if (got !== start + 500) fails.push(`tab A, loaded again, holds ${got} crowns, not tab B's ${start + 500}`);
}
if (errors.length) fails.push(`page errors: ${errors.join('; ')}`);
console.log(fails.length ? `FAILED\n- ${fails.join('\n- ')}` : 'Two tabs: the tab left behind stops saving, says so, and loads the newer keep');
await browser.close();
server.close();
if (fails.length) process.exit(1);
