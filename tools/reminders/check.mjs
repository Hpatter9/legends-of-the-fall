// REMINDERS (docs/notes/reminders.md): on the built game with a stand-in for the Android app's bridge, at the three phones: the switch asks
// the phone, a refusal leaves it off and says why, and as the page is hidden and seen again the real plugin hands over the works and the
// stamina due and takes them back. In a browser there is no switch. Shots into docs/samples/reminders/.
//   npm run web && node tools/reminders/check.mjs
import { mkdirSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
import { serve, launch } from '../audit/lib.mjs';

const dir = 'docs/samples/reminders';
mkdirSync(dir, { recursive: true });
const srv = serve('out/web');
const browser = await launch();
const fails = [];
const must = (ok, what) => { if (!ok) fails.push(what); console.log(ok ? 'ok  ' : 'FAIL', what); };
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];

async function open(w, h, app) {
  // (the middle of the day there, whenever this is run, so that nothing waits for a morning)
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const noon = new Date();
  noon.setHours(12, 0, 0, 0);
  await page.clock.install({ time: noon });
  page.on('pageerror', (e) => fails.push(`${w}: ${e.message}`));
  await page.addInitScript(([owned, parts, app]) => {
    window.__calls = [];
    window.__grant = 'denied';
    if (app) {
      window.androidBridge = { postMessage() {} };
      window.Capacitor = {
        isNativePlatform: () => true,
        PluginHeaders: [{ name: 'LocalNotifications', methods: ['requestPermissions', 'checkPermissions', 'createChannel', 'schedule', 'cancel', 'removeAllDeliveredNotifications'].map((name) => ({ name, rtype: 'promise' })) }],
        nativePromise: async (plugin, method, options) => { window.__calls.push([method, JSON.parse(JSON.stringify(options ?? null))]); return /Permissions/.test(method) ? { display: window.__grant } : {}; },
      };
    }
    window.__see = (hidden) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (hidden ? 'hidden' : 'visible') });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    if (sessionStorage.getItem('set')) return;
    sessionStorage.setItem('set', '1');
    const now = Date.now();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, xp: Object.fromEntries(owned.map((k) => [k, 119040])), bestStage: 30, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood', 'castle'], shards: {}, stars: {}, ...parts, works: { id: 'barracks', level: 4, doneAt: now + 3_000_000 }, stamina: { n: 100, at: now, king: 99 } }));
    localStorage.setItem('lotf-tips-off', '1');
  }, [PARTY, settled({}), app]);
  await page.goto(`http://localhost:${srv.address().port}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.locator('#hmGear').click();
  await page.locator('.setMenu[data-page="gameplay"]').click();
  await page.waitForTimeout(300);
  return { ctx, page, row: page.locator('#settingsBody .setting', { hasText: 'Reminders' }) };
}
const taken = (page) => page.evaluate(() => window.__calls.splice(0));
const names = (calls) => calls.map((c) => c[0]).join();

async function app(w, h) {
  const { ctx, page, row } = await open(w, h, true);
  must(await row.isVisible(), `${w}: the app has the switch`);
  const start = names(await taken(page));
  must(!/requestPermissions|schedule/.test(start), `${w}: nothing asked and nothing left at the start (${start})`);
  await page.evaluate(() => window.__see(true));
  must(!/schedule/.test(names(await taken(page))), `${w}: off, nothing is left`);
  await page.evaluate(() => window.__see(false));
  await row.locator('button').click({ timeout: 5000 });
  await page.waitForTimeout(300);
  must(/allow notifications/i.test(await row.innerText()) && (await row.locator('button').getAttribute('aria-pressed')) === 'false', `${w}: refused, it stays off and says why`);
  await page.screenshot({ path: `${dir}/refused-${w}.png` });
  await page.evaluate(() => (window.__grant = 'granted'));
  await row.locator('button').click({ timeout: 5000 });
  await page.waitForTimeout(300);
  must((await row.locator('button').getAttribute('aria-pressed')) === 'true', `${w}: allowed, it is on`);
  await page.screenshot({ path: `${dir}/on-${w}.png` });
  await taken(page);
  await page.evaluate(() => window.__see(true));
  await page.waitForTimeout(100);
  const left = (await taken(page)).filter((c) => c[0] === 'schedule');
  const list = left[0]?.[1]?.notifications ?? [];
  must(left.length === 1 && list.length === 2 && list[0].title === 'Barracks: level 4 is finished' && list[1].title === 'Your stamina is full', `${w}: hidden, both are left in one call`);
  must(list.every((n) => Date.parse(n.schedule.at) > 0), `${w}: each with its moment (${list.map((n) => n.schedule.at)})`);
  await page.evaluate(() => window.__see(false));
  await page.waitForTimeout(100);
  must(/cancel/.test(names(await taken(page))), `${w}: seen again, they are taken away`);
  await ctx.close();
}
async function web() {
  const { ctx, row } = await open(393, 852, false);
  must((await row.count()) === 0, 'a browser has no switch');
  await ctx.close();
}
const jobs = [() => app(393, 852), () => app(360, 780), () => app(412, 915), web];
const next = async () => { for (let j; (j = jobs.shift()); ) await j().catch((e) => fails.push(String(e).slice(0, 500))); };
await Promise.all([next(), next()]);
await browser.close();
srv.close();
console.log(fails.length ? `FAILED:\n${fails.join('\n')}` : 'all well');
process.exit(fails.length ? 1 : 0);
