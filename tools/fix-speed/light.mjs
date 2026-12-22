// LIGHT-CODE (docs/notes/light-code.md): the first screen on a slow line, text compressed as the game's host sends it, CPU x4, a first visit by
// a new player: when anything is first painted, when the loading card's painting is up (the browser's own largest-paint record), and when the
// title's Begin can be tapped, the middle of the runs; and what an update of the code alone would send.
//   npm run web && node tools/fix-speed/light.mjs [--mbps 20] [--runs 3]     ROOT=<another build>
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { serve, launch, phone, opt, root, mid } from './lib.mjs';
const srv = serve({ mbps: Number(opt('--mbps', 20)), gzip: true });
const browser = await launch();
const takes = [];
for (let i = 0; i < Number(opt('--runs', 3)); i++) {
  const { context, page, cdp, errors } = await phone(browser, { withSave: false });
  await page.addInitScript(() => { window.__lcp = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp.push({ t: Math.round(e.startTime), url: e.url.slice(0, 60), size: e.size }); }).observe({ type: 'largest-contentful-paint', buffered: true }); });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const t0 = Date.now();
  await page.goto(`http://localhost:${srv.port()}/`, { waitUntil: 'commit', timeout: 300000 });
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Begin' && b.offsetParent), null, { timeout: 300000, polling: 50 });
  const title = Date.now() - t0;
  const p = await page.evaluate(() => ({ fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0), art: window.__lcp.filter((e) => e.url && !/first-hour/.test(e.url)).at(0)?.t ?? null }));
  takes.push({ ...p, title, errors: errors.length });
  await context.close();
}
const gz = (f) => gzipSync(readFileSync(`${root}/${f}`)).length;
console.log(JSON.stringify({ root, firstPaintMs: mid(takes.map((t) => t.fcp)), paintingMs: mid(takes.map((t) => t.art ?? 0)), titleMs: mid(takes.map((t) => t.title)), errors: takes.reduce((n, t) => n + t.errors, 0), 'a code update MB': +((gz('game.js') + gz('index.html')) / 1e6).toFixed(2) }));
await browser.close();
process.exit(0);
