// HERO-WINDOWS (docs/notes/hero-windows.md): a window lit as its hero answers, and one brightened by a rank taken, on the real page. After
// `npm run web`:
//   node tools/hero-windows/light.mjs [DIR] [--clip]     lit-<ms>.jpg and rise-<ms>.jpg, its checks; --clip: one film of both, light.webm
import { mkdirSync, renameSync } from 'node:fs';
import { serve, openGame, toField, playwright, chromiumPath } from '../hero-field/lib.mjs';
import { richSave, settled } from './shots.mjs';
const dir = process.argv[2]?.startsWith('--') || !process.argv[2] ? 'docs/samples/hero-windows' : process.argv[2];
const clip = process.argv.includes('--clip');
mkdirSync(dir, { recursive: true });
let bad = 0, n = 0;
const check = (what, ok, more = '') => { n++; if (!ok) { bad++; console.log('FAIL', what, more); } };
const server = serve();
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// (the page last showed the Ranger and the Gunslinger still waiting: both have answered since)
const shown = () => localStorage.setItem('legends.heroStatues', JSON.stringify(['ranger', 'gunslinger', 'lightningMage', 'gorgon']));
const run = async (reduced) => {
  const { context, page, errors } = await openGame(browser, server.address().port, { width: 393, height: 852, scale: clip ? 1 : 2, save: richSave(), setup: shown, reduced, ...(clip ? { video: dir } : {}) });
  const now = () => page.evaluate(() => window.__game.home.tavern.revealNow());
  const t = (fn, arg) => page.evaluate(fn, arg);
  /** Hold the page's clock at a moment of what plays, drawn, and picture it. */
  const at = async (ms, name) => {
    await t((ms) => { const w = window.__game.home.tavern; cancelAnimationFrame(w.raf); w.raf = 0; w.active = false; w.now = w.play.start + ms; w.stepPlay(); w.drawLife(); }, ms);
    await page.screenshot({ path: `${dir}/${name}-${ms}${reduced ? '-reduced' : ''}.jpg`, type: 'jpeg', quality: 86 });
  };
  await toField(page);
  await page.waitForFunction(() => window.__game.home.tavern.revealNow(), null, { timeout: 15000 });
  check('the first to answer is lit first', (await now()).kind === 'ranger', JSON.stringify(await now()));
  if (clip) {
    await page.waitForFunction(() => { const w = window.__game.home.tavern; return !w.due.length && !w.revealNow(); }, null, { timeout: 20000 });
    await page.waitForTimeout(900);
  } else {
    for (const ms of reduced ? [350] : [100, 900, 1700, 2200, 2700, 3300]) await at(ms, 'lit');
    await t(() => { const w = window.__game.home.tavern; w.active = true; w.kick(); });
    await page.waitForFunction(() => window.__game.home.tavern.revealNow()?.kind === 'gunslinger', null, { timeout: 15000 });
    check('the second follows on its own page', await t(() => { const w = window.__game.home.tavern; return w.play.cell.page === w.pages.at; }));
    // (a finger down lights it at once)
    await page.touchscreen.tap(196, 500); await page.waitForTimeout(300);
  }
  await settled(page);
  check('both are lit, and noted', await t(() => { const w = window.__game.home.tavern; return w.lit('ranger') && w.lit('gunslinger') && !JSON.parse(localStorage.getItem('legends.heroStatues')).includes('ranger'); }));
  await t(() => { const w = window.__game.home.tavern; if (w.tallOn) w.closeOne(); w.pages.go(0); });
  await settled(page);
  // a rank taken from the tall window
  await t(() => window.__game.home.tavern.openOne('archer')); await settled(page); await page.waitForTimeout(clip ? 900 : 100);
  await t(() => { const h = window.__game.home; h.meta.ranked.archer = 3; h.tavern.update(h.meta); });
  await page.waitForFunction(() => window.__game.home.tavern.revealNow()?.phase === 'rise', null, { timeout: 15000 });
  if (!clip) {
    for (const ms of [100, 500, 800, 1200]) await at(ms, 'rise');
    await t(() => { const w = window.__game.home.tavern; w.active = true; w.kick(); });
  }
  await page.waitForFunction(() => !window.__game.home.tavern.revealNow(), null, { timeout: 15000 });
  await settled(page); if (clip) await page.waitForTimeout(1200);
  check('the window keeps its new metal', await t(() => window.__game.home.tavern.cells.some((c) => c.kind === 'archer' && c.tall && c.shows.endsWith(':3.0'))));
  // the page seen again plays nothing twice
  await t(() => window.__game.home.show('battle')); await page.waitForTimeout(500); await toField(page); await page.waitForTimeout(400);
  check('nothing plays twice', !(await now()));
  check('no errors', !errors.length, errors.join());
  const video = clip && page.video();
  await context.close();
  if (video) renameSync(await video.path(), `${dir}/light.webm`);
};
await Promise.all(clip ? [run(false)] : [run(false), run(true)]);
await browser.close(); server.close();
console.log(`${n - bad} of ${n} checks pass`); process.exit(bad ? 1 : 0);
