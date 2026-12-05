// IPHONE-SAVES 2 (docs/notes/iphone-saves-2.md): the built game, in Playwright's iPhone profile, checked for the two fixes.
//   1. Put away: the keep and a run at its deploy are written on `pagehide` and on `visibilitychange` to hidden (a change made in memory
//      only, then the event: the storage holds it); mid-fight the run is not written.
//   2. Safari's Block All Cookies (reading `localStorage` itself throws "SecurityError: The operation is insecure"): the game starts, on
//      a storage in memory, and the card says nothing is kept. Before the fix it stopped on "Could not start". Shot at 393, 360 and 412
//      (docs/samples/iphone-saves-2/blocked-<w>.png; the samples kept are those turned to WebP).
// Exits 1 on a failed check.
//
//   npm run web && node tools/iphone-saves-2/checks.mjs
import { mkdirSync } from 'node:fs';
import { serve, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';

const OUT = process.env.OUT ?? 'docs/samples/iphone-saves-2';
mkdirSync(OUT, { recursive: true });
const IPHONE = playwright.devices['iPhone 14'];
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };

async function open(w, h, init) {
  const ctx = await browser.newContext({ ...IPHONE, viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(init.fn, init.arg);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded' });
  return { ctx, page, errors };
}

// (1) the flush
{
  const { ctx, page, errors } = await open(393, 852, {
    fn: (save) => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', '1'); localStorage.clear(); localStorage.setItem('legends.meta', JSON.stringify(save)); localStorage.setItem('legends.homeTip', '1'); localStorage.setItem('lotf-tips-off', '1'); },
    arg: midSave(),
  });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  // (a run begun and at its deploy)
  await page.evaluate(async () => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 99, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, gold: 40, roster: ['knight', 'cleric', 'archer'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 800));
  });
  const stored = () => page.evaluate(() => ({ crowns: JSON.parse(localStorage.getItem('legends.meta')).crowns, gold: JSON.parse(localStorage.getItem('legends.run') ?? 'null')?.gold }));
  await page.evaluate(() => { const g = window.__game; g.meta.crowns = 7777; g.run.gold = 321; });
  check((await stored()).crowns !== 7777, 'a change in memory is not yet in storage');
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  let s = await stored();
  check(s.crowns === 7777 && s.gold === 321, `pagehide at a deploy writes the keep and the run (${JSON.stringify(s)})`);
  await page.evaluate(() => { const g = window.__game; g.meta.crowns = 8888; g.run.gold = 654; Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.visibilityState; });
  s = await stored();
  check(s.crowns === 8888 && s.gold === 654, `visibilitychange to hidden does the same (${JSON.stringify(s)})`);
  // (mid-fight: the keep, not the run)
  await page.evaluate(async () => { window.__game.autoArrange(true); await new Promise((r) => setTimeout(r, 600)); document.getElementById('fight').click(); });
  for (let i = 0; i < 6; i++) {
    const had = await page.evaluate(() => { const c = document.getElementById('tutorialCard'); if (!c || c.hidden || !c.offsetParent) return false; const b = [...c.querySelectorAll('button')].pop(); b?.click(); return !!b; });
    if (!had) break;
    await page.waitForTimeout(400);
  }
  await page.waitForFunction(() => window.__game.b.phase === 'fight', null, { timeout: 30000 }).catch(() => {});
  const phase = await page.evaluate(() => window.__game.b.phase);
  check(phase === 'fight', `the fight is on (${phase})`);
  const goldAtStart = (await stored()).gold;
  await page.evaluate(() => { const g = window.__game; g.meta.crowns = 9999; g.run.gold = 999; window.dispatchEvent(new Event('pagehide')); });
  s = await stored();
  check(s.crowns === 9999 && s.gold === goldAtStart, `mid-fight, pagehide writes the keep and leaves the run as the wave began (${JSON.stringify(s)}, run's gold at the wave's start ${goldAtStart})`);
  if (errors.length) { console.log(errors); bad++; }
  await ctx.close();
}

// (2) storage blocked as Safari's Block All Cookies blocks it
for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  const { ctx, page, errors } = await open(w, h, {
    fn: () => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('The operation is insecure.', 'SecurityError'); }, configurable: true }); },
    arg: null,
  });
  const card = await page.waitForSelector('#keepElsewhere .om', { timeout: 120000 }).then(() => true).catch(() => false);
  check(card, `${w}: storage blocked, the card is up`);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/blocked-${w}.png` });
  const words = await page.locator('#keepElsewhere').innerText().catch(() => '');
  check(/Block All Cookies/.test(words), `${w}: it names Safari's setting`);
  await page.locator('#keepElsewhere .omBack').click().catch(() => {});
  const king = await page.waitForSelector('#kingPick', { timeout: 60000 }).then(() => true).catch(() => false);
  check(king, `${w}: and the game goes on to the king's pick, not "Could not start"`);
  check(!(await page.evaluate(() => document.body.innerText.includes('Could not start'))), `${w}: no "Could not start"`);
  if (errors.length) { console.log(errors); bad++; }
  await ctx.close();
}
await browser.close();
server.close();
if (bad) process.exit(1);
