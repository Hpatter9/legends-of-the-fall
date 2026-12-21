// FIX-SPEED (docs/notes/fix-speed.md): the first load on a throttled phone. A first visit (nothing cached, no service worker), the CPU
// slowed (4 times by default), for a new player and for a mid-game save: the files and bytes fetched, game.js's and the page's size, the
// time until the loading card is painted (the first contentful paint), until game.js has arrived, until the first tap can be made (a new
// player's title card with Begin; a save's camp, the loading card gone), and every long task on the way (how many, their sum, the worst).
//
//   npm run web && node tools/fix-speed/load.mjs [--cpu 4] [--runs 3] [--json out.json]     ROOT=<another build> for the "before"
import { statSync, writeFileSync } from 'node:fs';
import { serve, launch, phone, opt, root, mid, MB } from './lib.mjs';
const CPU = Number(opt('--cpu', 4));
const RUNS = Number(opt('--runs', 3));
const srv = serve();
const browser = await launch();
const out = {};
for (const kind of ['new', 'mid']) {
  const takes = [];
  for (let i = 0; i < RUNS; i++) {
    srv.sent.length = 0;
    const { context, page, cdp, errors } = await phone(browser, { withSave: kind === 'mid' });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const t0 = Date.now();
    await page.goto(`http://localhost:${srv.port()}/`, { waitUntil: 'commit', timeout: 240000 });
    // (a new player's first tap is the title card's Begin, over the loading card; a save's is the camp, once the loading card is gone)
    await page.waitForFunction(() => !document.getElementById('loading') || [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Begin' && b.offsetParent), null, { timeout: 240000, polling: 50 });
    const ready = Date.now() - t0;
    const script = await page.evaluate(() => Math.round(performance.getEntriesByType('resource').find((r) => r.name.endsWith('game.js'))?.responseEnd ?? 0));
    const atReady = srv.sent.reduce((n, f) => n + f.bytes, 0);
    await page.waitForTimeout(6000);
    const got = await page.evaluate(() => ({ fcp: Math.round(performance.getEntriesByType('paint').find((p) => p.name === 'first-contentful-paint')?.startTime ?? 0), long: window.__long, heap: performance.memory?.usedJSHeapSize ?? 0, nodes: document.querySelectorAll('*').length }));
    const longTo = got.long.filter((l) => l.at < ready);
    takes.push({ fcp: got.fcp, script, ready, files: srv.sent.length, bytesAtReady: atReady, bytes: srv.sent.reduce((n, f) => n + f.bytes, 0), longN: longTo.length, longSum: longTo.reduce((n, l) => n + l.ms, 0), longWorst: Math.max(0, ...longTo.map((l) => l.ms)), longAfter: got.long.filter((l) => l.at >= ready).reduce((n, l) => n + l.ms, 0), heapMB: MB(got.heap), nodes: got.nodes, errors: errors.length, top: [...srv.sent].sort((a, b) => b.bytes - a.bytes).slice(0, 12) });
    await context.close();
  }
  const m = (k) => mid(takes.map((t) => t[k]));
  out[kind] = { fcpMs: m('fcp'), gameJsInMs: m('script'), readyMs: m('ready'), files: m('files'), MBatReady: MB(m('bytesAtReady')), MBin6s: MB(m('bytes')), longTasks: m('longN'), longSumMs: m('longSum'), longWorstMs: m('longWorst'), longAfterReadyMs: m('longAfter'), heapMB: m('heapMB'), nodes: m('nodes'), errors: m('errors'), biggest: takes[0].top.map((f) => `${f.path} ${MB(f.bytes)} MB`) };
}
out.sizes = { 'game.js MB': MB(statSync(`${root}/game.js`).size), 'index.html MB': MB(statSync(`${root}/index.html`).size) };
console.log(JSON.stringify(out, null, 1));
if (opt('--json', '')) writeFileSync(opt('--json', ''), JSON.stringify(out, null, 1));
await browser.close();
srv.server.close();
