// HERO-WINDOWS (docs/notes/hero-windows.md): what the Heroes tab costs on a throttled phone. After `npm run web`; ROOT= another build (the Hero
// Field's, before it) measured the same way:
//   node tools/hero-windows/perf.mjs [--throttle 4] [--seconds 6]
// At 393x852, two device pixels, a mid-game save: from the tap to the page's first frames (the longest gap in the 2.5 s after it) and to
// every window in view drawn; the frames at rest and while a finger swipes page after page; the page's own work a frame; and its canvases' memory.
import { serve, openGame, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const seconds = arg('--seconds', 6), throttle = arg('--throttle', 4);
const server = serve();
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const { page, context, errors } = await openGame(browser, server.address().port, { width: 393, height: 852, scale: 2, save: midSave() });
await page.waitForTimeout(3000);
const cdp = await context.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
await page.evaluate(() => {
  const w = (window.__perf = { t: [], work: [], glass: [], long: [] });
  // (a gap between two frames counts as `moving` while the pages move enough for a pause to be seen: `SwipePager.swift`)
  w.move = [];
  const step = (t) => { if (w.t.length && window.__game.home.tavern.pages?.swift) w.move.push(t - w.t.at(-1)); w.t.push(t); requestAnimationFrame(step); };
  requestAnimationFrame(step);
  new PerformanceObserver((l) => l.getEntries().forEach((e) => w.long.push(Math.round(e.duration)))).observe({ type: 'longtask' });
  const f = window.__game.home.tavern;
  const time = (name, into) => { if (typeof f[name] !== 'function') return; const g = f[name].bind(f); f[name] = (...a) => { const s = performance.now(); g(...a); into.push(performance.now() - s); }; };
  time(f.drawLife ? 'drawLife' : 'draw', w.work); time('drawHere', w.glass);
  // (and each part of the page's work, by name, over the swipes)
  w.parts = {}; for (const n of ['buildPage', 'paintCell', 'pageCanvas', 'glassFor', 'layCell']) if (typeof f[n] === 'function') { const g = f[n].bind(f), v = (w.parts[n] = []); f[n] = (...a) => { const s = performance.now(); const r = g(...a); v.push(performance.now() - s); return r; }; }
});
const read = () => page.evaluate(() => {
  const w = window.__perf, d = w.t.slice(1).map((t, i) => t - w.t[i]).sort((a, b) => a - b), q = (v, k) => +([...v].sort((a, b) => a - b)[Math.floor(v.length * k)] ?? 0).toFixed(1);
  const out = { frames: d.length, median: q(d, 0.5), p95: q(d, 0.95), worst: q(d, 0.9999), long: w.long.length, longMs: w.long.reduce((a, b) => a + b, 0), work: { n: w.work.length, median: q(w.work, 0.5), p95: q(w.work, 0.95) }, moving: { n: w.move.length, median: q(w.move, 0.5), p95: q(w.move, 0.95), worst: q(w.move, 0.9999) }, glass: { n: w.glass.length, median: q(w.glass, 0.5), worst: q(w.glass, 0.9999) } };
  out.parts = Object.fromEntries(Object.entries(w.parts).map(([k, v]) => [k, { n: v.length, median: q(v, 0.5), worst: q(v, 0.9999) }])); for (const v of Object.values(w.parts)) v.length = 0;
  w.move.length = w.t.length = w.work.length = w.glass.length = w.long.length = 0;
  return out;
});
await read();
const t0 = Date.now();
await page.evaluate(() => window.__game.home.show('heroes'));
const drawn = await page.waitForFunction(() => { const t = window.__game.home.tavern; return !t.pages || (t.cells.length && t.cells.filter((c) => c.page === t.pages.at).every((c) => c.shows === c.want)); }, null, { timeout: 30000, polling: 50 }).then(() => Date.now() - t0);
await page.waitForTimeout(Math.max(0, 2500 - (Date.now() - t0)));
const opening = { allDrawnMs: drawn, ...(await read()) };
await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
await page.waitForTimeout(4000); await read();
if (process.env.TRY) await page.evaluate(process.env.TRY);
await page.waitForTimeout(seconds * 1000);
const rest = await read();
const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 450 }] });
for (let i = 0; i < 6; i++) {
  const dir = i < 3 ? -1 : 1;
  await touch('touchStart', 196 - dir * 120);
  for (let k = 1; k <= 15; k++) { await touch('touchMove', 196 - dir * 120 + dir * k * 16); await page.waitForTimeout(12); }
  await touch('touchEnd'); await page.waitForTimeout(500);
}
const swipe = await read();
await cdp.send('HeapProfiler.collectGarbage');
const mem = await page.evaluate(() => {
  const seen = new Set(), t = window.__game.home.tavern;
  const canv = (v, d) => { if (!v || d > 4 || typeof v !== 'object' || seen.has(v)) return 0; seen.add(v); if (v instanceof HTMLCanvasElement) return v.width * v.height; if (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap) return v.width * v.height; if (v instanceof Map || v instanceof Set || Array.isArray(v)) return [...(v instanceof Map ? v.values() : v)].reduce((a, x) => a + canv(x, d + 1), 0); return v.constructor === Object ? Object.values(v).reduce((a, x) => a + canv(x, d + 1), 0) : 0; };
  let px = 0; for (const [, v] of Object.entries(t)) px += canv(v, 0);
  for (const c of t.root.querySelectorAll('canvas')) if (!seen.has(c)) px += c.width * c.height;
  return { canvasesMB: +((px * 4) / 1048576).toFixed(1), heapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) };
});
console.log(JSON.stringify({ root: process.env.ROOT || 'out/web', throttle, opening, rest, swipe, mem, errors }, null, 1));
await browser.close(); server.close();
