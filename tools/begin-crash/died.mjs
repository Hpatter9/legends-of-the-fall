// BEGIN-CRASH (docs/notes/begin-crash.md): a new game's page killed in the talk after Begin, as a phone does it, then opened again as the app does.
// It should know, say so in its log, run lean, and go from Begin straight to the first battle.
//   node tools/begin-crash/died.mjs
import { serve, launch } from '../fix-speed/lib.mjs';
const srv = serve();
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
// (the page takes itself for the installed app)
await ctx.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', isPluginAvailable: () => false, Plugins: {} }; Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); });
const cdp = await browser.newBrowserCDPSession();
const url = `http://localhost:${srv.port()}/?fall=1&nocool`;
const open = async () => {
  const page = await ctx.newPage();
  const half = [];
  const errors = [];
  page.on('request', (r) => /\/half/.test(r.url()) && half.push(r.url()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.locator('#titleBeat button').last().click({ timeout: 60000 });
  return { page, half, errors };
};
const alive = (p) => p.evaluate(() => localStorage.getItem('legends.alive'));
const one = await open();
await one.page.waitForTimeout(4000);
console.log('first page', await alive(one.page), 'half-size files', one.half.length, one.errors);
const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
const gone = new Promise((ok) => one.page.on('crash', ok));
for (const p of processInfo) if (p.type === 'renderer') process.kill(p.id, 'SIGKILL');
await gone;
console.log('killed');
const two = await open();
await two.page.waitForFunction(() => !!document.querySelector('.fallRoot') && window.__game?.b?.phase === 'deploy', null, { timeout: 40000 });
console.log('second page is at the first battle, no talk skipped by hand', await alive(two.page), 'half-size files', two.half.length, two.errors);
console.log('log', await two.page.evaluate(() => localStorage.getItem('legends.diag')));
await two.page.goto('about:blank');
const three = await ctx.newPage();
await three.goto(`http://localhost:${srv.port()}/icon-192.png`);
console.log('left in good order', await alive(three));
await browser.close();
process.exit(0);
