// SHADOW-SCENES: what the live shadow play costs on a slowed phone (the page's own thread four times slower, by the real clock):
//   node tools/shadow-scenes/measure.mjs [web dir] [--only=march,boss] [--rate=4] [--style=shadow|painted] [--dpr=2]
// For each film: how long it takes to be made ready, the frames drawn a second, the longest wait between two, the page's own work a frame
// (this machine has no graphics card, so the picture itself is drawn by the processor: the wait between frames is far worse than a phone's,
// the page's work is not), long tasks, and what is still held once it is over.
import { arg, begin, has, launch, open, serve, six } from './lib.mjs';
const [root = 'out/web'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const films = six();
const only = arg('only', Object.keys(films).join(',')).split(',');
const style = arg('style', 'shadow');
const srv = await serve(root, 8864);
const browser = await launch();
const page = await open(browser, 8864, 360, { deviceScaleFactor: Number(arg('dpr', 2)), reducedMotion: has('calm') ? 'reduce' : 'no-preference' });
await page.evaluate(() => {
  const P = WebGL2RenderingContext.prototype;
  window.__gl = { made: 0, freed: 0, lost: 0 };
  const { createTexture, deleteTexture } = P;
  P.createTexture = function () { if (this.canvas.className === 'shStage') window.__gl.made++; return createTexture.call(this); };
  P.deleteTexture = function (t) { if (this.canvas.className === 'shStage') window.__gl.freed++; return deleteTexture.call(this, t); };
  const raf = window.requestAnimationFrame.bind(window);
  window.__m = null;
  window.requestAnimationFrame = (f) => raf((now) => {
    const t = performance.now();
    f(now);
    const m = window.__m;
    if (!m || !document.querySelector('.pcRoot')) return;
    m.work.set(now, (m.work.get(now) ?? 0) + performance.now() - t);
  });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m?.tasks.push([Math.round(e.startTime - window.__m.from), Math.round(e.duration)]); }).observe({ type: 'longtask' });
});
const cdp = await page.context().newCDPSession(page);
await cdp.send('HeapProfiler.enable');
const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize / 1e6; };
await begin(page, films.boss.play, style);
await page.waitForFunction(() => window.__over, null, { timeout: 120000 });
const h0 = await heap();
for (const id of only) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(arg('rate', 4)) });
  await page.evaluate(() => (window.__m = { from: performance.now(), work: new Map(), tasks: [], ready: 0, most: 0 }));
  await page.evaluate(() => { const w = () => { const m = window.__m; if (!m || (m.ready && window.__over)) return; const run = window.__game.scenes.run; m.size = document.querySelector('.shStage')?.width ?? 0; m.most = Math.max(m.most, run?.shadow?.most ?? 0); if (!m.ready && run?.clock > 0) m.ready = performance.now(); if (!m.whole && (run?.shadow?.whole || (m.ready && !run?.shadow))) m.whole = performance.now(); setTimeout(w, 8); }; w(); });
  await begin(page, films[id].play, style);
  await page.waitForFunction(() => window.__over, null, { timeout: 180000 });
  const r = await page.evaluate(() => {
    const m = window.__m;
    window.__m = null;
    const all = [...m.work].filter(([t]) => t > m.ready + 200);
    const work = all.map(([, w]) => w).sort((a, b) => a - b);
    const gaps = all.slice(1).map(([t], i) => t - all[i][0]).sort((a, b) => a - b);
    const q = (l, k) => +(l[Math.floor((l.length - 1) * k)] ?? 0).toFixed(1);
    return { ready: Math.round(m.ready - m.from), whole: Math.round(m.whole - m.from), longWhileMade: Math.max(0, ...m.tasks.filter(([t]) => t > m.ready - m.from && t < m.whole - m.from).map(([, d]) => d)), fps: +(1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length)).toFixed(1), gap95: q(gaps, 0.95), gapMost: q(gaps, 1), work50: q(work, 0.5), work95: q(work, 0.95), workMost: q(work, 1), longBefore: m.tasks.filter(([t, d]) => t < m.ready - m.from && d > 200).map(([, d]) => d), drawnAt: m.size, pictures: +(m.most / 1e6).toFixed(1), gl: { ...window.__gl } };
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page.waitForTimeout(800);
  console.log(id.padEnd(10), JSON.stringify(r), `heap +${((await heap()) - h0).toFixed(1)} MB after, canvases left ${await page.evaluate(() => document.querySelectorAll('.shStage').length)}`);
}
console.log('faults', page.faults);
await browser.close();
srv.close();
