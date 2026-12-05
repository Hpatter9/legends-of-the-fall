// HERO-FIELD (docs/notes/hero-field.md): what the Heroes tab costs on a throttled phone, the Hero Field against the old Tavern. Run after
// `npm run web`; ROOT= points at another build (the Tavern's, from main) to measure that one the same way.
//   node tools/hero-field/perf.mjs [--throttle 4] [--seconds 6] [--scale 2] [--owned N]   (scale: the device pixels a CSS pixel, a phone's 2;
//   HERO-ROW: --owned N owns that many heroes, 999 all of them, so the one row spans many screens; `drawnMost` is the most heroes one
//   frame drew, `statuesMost` the statues, which stay the few on the screen however long the line)
// At 393x852 with the CPU slowed (4 times by default), on the Heroes tab with a mid-game save: the frames' times (mean and 95th
// percentile, ms) at rest and while a finger drags the page side to side, the long tasks, and memory: the page's JavaScript heap, every
// picture the page holds decoded (its pixels' bytes: the sheets among them) and the field's own canvases.
import { serve, openGame, toField, playwright, midSave, heroKinds } from './lib.mjs';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const throttle = arg('--throttle', 4);
const seconds = arg('--seconds', 6);
const ownedN = arg('--owned', 0);
const save = midSave();
if (ownedN) {
  save.unlocked = [...save.unlocked, ...heroKinds().filter((k) => !save.unlocked.includes(k))].slice(0, ownedN);
  save.xp = Object.fromEntries(save.unlocked.map((k, i) => [k, 30 * (ownedN + 4 - i) * (ownedN + 5 - i)]));
}
const server = serve();
const browser = await playwright.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
try {
  const scale = arg('--scale', 2);
  const { context, page, errors } = await openGame(browser, server.address().port, { width: 393, height: 852, scale, save });
  await toField(page);
  await page.waitForTimeout(1500);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await cdp.send('HeapProfiler.collectGarbage');
  const frames = async (ms, drag) => {
    await page.evaluate(() => {
      const w = (window.__perf = { t: [], long: 0 });
      const step = (t) => { w.t.push(t); if (w.on) requestAnimationFrame(step); };
      w.on = true;
      requestAnimationFrame(step);
      try { new PerformanceObserver((l) => (w.long += l.getEntries().length)).observe({ type: 'longtask' }); } catch {}
      // (the field's own drawing, timed: the old Tavern's page has none, it stands still)
      w.draws = [];
      const f = window.__game.home.tavern;
      if (f && typeof f.draw === 'function' && !f.__timed) {
        const d = f.draw.bind(f);
        f.draw = () => { const a = performance.now(); d(); window.__perf.draws.push(performance.now() - a); window.__perf.drawn = Math.max(window.__perf.drawn ?? 0, f.drawn ?? 0); window.__perf.statues = Math.max(window.__perf.statues ?? 0, f.statuesDrawn ?? 0); };
        f.__timed = true;
      }
    });
    if (drag) {
      const box = await page.locator('#hmPages').boundingBox();
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      const end = Date.now() + ms;
      let dir = -1;
      while (Date.now() < end) {
        await page.mouse.move(cx, cy);
        await page.mouse.down();
        for (let k = 1; k <= 20; k++) await page.mouse.move(cx + (dir * k * box.width * 0.8) / 20, cy + (k % 2), { steps: 1 });
        await page.mouse.up();
        dir = -dir;
      }
    } else await page.waitForTimeout(ms);
    return page.evaluate(() => {
      const w = window.__perf;
      w.on = false;
      const d = w.t.slice(1).map((t, i) => t - w.t[i]).sort((a, b) => a - b);
      const mean = d.reduce((a, b) => a + b, 0) / Math.max(1, d.length);
      const dr = w.draws.sort((a, b) => a - b);
      const dm = dr.reduce((a, b) => a + b, 0) / Math.max(1, dr.length);
      return { drawnMost: w.drawn ?? null, statuesMost: w.statues ?? null, frames: d.length, mean: +mean.toFixed(1), p95: +(d[Math.floor(d.length * 0.95)] ?? 0).toFixed(1), long: w.long, draws: dr.length, drawMean: +dm.toFixed(1), drawP95: +(dr[Math.floor(dr.length * 0.95)] ?? 0).toFixed(1) };
    });
  };
  const rest = await frames(seconds * 1000, false);
  const drag = await frames(seconds * 1000, true);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await cdp.send('HeapProfiler.collectGarbage');
  const mem = await page.evaluate(() => {
    const heap = performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null;
    // (every picture on the page or held by the sheets, by its pixels: what the phone keeps decoded)
    const imgs = new Set([...document.images]);
    let px = 0;
    for (const im of imgs) if (im.complete) px += im.naturalWidth * im.naturalHeight;
    const f = window.__game.home.tavern;
    let field = 0;
    if (f && (f.silhouettes || f.blobPics || f.stones)) {
      // (HERO-ROW part 2: the statues' stones and plinths in place of the blobs)
      const pics = f.stones ? [...[...f.stones.values()].map((x) => x?.pic), ...f.plinths.values()] : [...(f.blobPics ?? f.silhouettes).values()];
      for (const c of [f.plain, f.back, ...pics, ...f.plates.values()]) if (c) field += c.width * c.height;
      field += f.canvas.width * f.canvas.height;
    }
    return { heapMB: heap, pageImagesMB: +((px * 4) / 1048576).toFixed(1), fieldCanvasesMB: +((field * 4) / 1048576).toFixed(1), drawn: f?.drawn ?? null, owned: f?.heroes.length ?? null, fieldW: f?.w ?? null };
  });
  console.log(JSON.stringify({ root: process.env.ROOT || 'out/web', throttle, scale, rest, drag, mem, errors }, null, 1));
  await context.close();
} finally {
  await browser.close();
  server.close();
}
