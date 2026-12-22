// IPHONE-MEMORY (docs/notes/iphone-memory.md): what a first visit stores on the phone, and whether the game plays offline after it.
// Playwright's iPhone 14 profile with the service worker on (localhost counts as secure): a fresh browser, the game opened and played to
// its first deploy, then `navigator.storage.estimate()` and the Cache Storage (entries and bytes, each cache) read; the page loaded again
// offline (does the game start?). Then the page says it is installed (as one opened from the Home Screen does) and the worker keeps the
// whole game: read again, and loaded offline again. Writes out/iphone-memory/storage-<TAG>.json.
//
//   npm run web && TAG=after node tools/iphone-memory/storage.mjs        (ROOT=<a build> for another)
import { mkdirSync, writeFileSync } from 'node:fs';
import { serve, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';

const TAG = process.env.TAG ?? 'now';
mkdirSync('out/iphone-memory', { recursive: true });
const server = serve(process.env.ROOT || 'out/web');
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ ...playwright.devices['iPhone 14'], viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.addInitScript((s) => {
  if (localStorage.getItem('legends.meta')) return;
  localStorage.setItem('legends.meta', JSON.stringify(s));
  localStorage.setItem('legends.homeTip', '1');
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ music: 0, effects: 0, cinematics: false, quips: false }));
}, midSave());
const out = {};

/** What the phone holds for the site now. */
const stored = () => page.evaluate(async () => {
  const est = await navigator.storage.estimate();
  const caches_ = {};
  for (const name of await caches.keys()) {
    const c = await caches.open(name);
    const keys = await c.keys();
    let bytes = 0;
    for (const k of keys) bytes += (await (await c.match(k)).blob()).size;
    caches_[name] = { entries: keys.length, mb: +(bytes / 1048576).toFixed(1) };
  }
  let ls = 0;
  for (let i = 0; i < localStorage.length; i++) ls += localStorage.getItem(localStorage.key(i)).length * 2;
  return { usageMB: +(est.usage / 1048576).toFixed(1), caches: caches_, localStorageKB: Math.round(ls / 1024) };
});
/** The cache's entry count, settled: read until it stops growing for a few seconds (the worker's install, or its keeping all). */
const settle = async (ms = 4000, most = 600000) => {
  const t0 = Date.now();
  let last = -1, still = 0;
  while (Date.now() - t0 < most) {
    const n = await page.evaluate(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length; return n; });
    if (n === last) { still += 1000; if (still >= ms) return n; } else { still = 0; last = n; }
    await page.waitForTimeout(1000);
  }
  return last;
};
const offlineStart = async () => {
  await ctx.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
  const ok = await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 90000 }).then(() => true).catch(() => false);
  await ctx.setOffline(false);
  return ok;
};

await page.goto(`http://localhost:${port}/`);
await page.waitForFunction(() => !!window.__game?.home && !!navigator.serviceWorker.controller, null, { timeout: 180000 }).catch(() => {});
await page.evaluate(async () => {
  document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose')));
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, roster: ['knight', 'cleric', 'archer', 'wizard', 'samurai'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
});
await page.waitForTimeout(8000);
await settle();
out.firstVisit = await stored();
console.log('first visit, a browser tab:', JSON.stringify(out.firstVisit));
out.offlineTab = await offlineStart();
console.log('  loaded again offline, the game starts:', out.offlineTab);

// (installed: the page says so, as one opened from the Home Screen does, and the worker keeps the whole game)
await page.evaluate(() => navigator.serviceWorker.ready.then((r) => r.active.postMessage({ kind: 'installed' })));
await page.waitForTimeout(3000);
await settle(8000);
out.installed = await stored();
console.log('installed, the whole game kept:', JSON.stringify(out.installed));
out.offlineInstalled = await offlineStart();
console.log('  loaded again offline, the game starts:', out.offlineInstalled);
writeFileSync(`out/iphone-memory/storage-${TAG}.json`, JSON.stringify(out, null, 1));
await browser.close();
server.close();
