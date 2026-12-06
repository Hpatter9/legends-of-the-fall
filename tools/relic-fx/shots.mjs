// RELIC-FX shots, clips and cost (docs/notes/relic-fx.md):
//   node tools/relic-fx/shots.mjs            (SIZES=393 for one; NO_CLIPS=1, NO_COST=1 to skip those)
// Builds the preview page (`preview.ts` beside it, with the game's own `relicFx.ts`) into out/relic-fx, then at 393x852, 360x780 and
// 412x915: a still of every frame (deploy medallions and a shelf of relics), the reduced-motion page, and clips of the frames' loops and
// of every moment, stepped picture by picture (each animation paused and moved on by hand, so a clip is the same every run). Writes
// docs/samples/relic-fx/. The cost: on a phone's CPU (throttled four times), the frames a second and long tasks over six seconds with
// every frame looping, and again with a moment fired every 400 ms, against the page with every frame still.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const OUT = 'docs/samples/relic-fx';
const DIR = 'out/relic-fx';
const SIZES = (process.env.SIZES ?? '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
mkdirSync(OUT, { recursive: true });
mkdirSync(DIR, { recursive: true });
await build({ entryPoints: ['tools/relic-fx/preview.ts'], bundle: true, outfile: `${DIR}/preview.js`, loader: { '.webp': 'dataurl', '.png': 'dataurl' }, define: { __GAME_VERSION__: '"preview"' }, logLevel: 'warning' });
writeFileSync(`${DIR}/index.html`, '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Relic frames</title><body><script src="preview.js"></script>');
const URL_ = `file://${process.cwd()}/${DIR}/index.html`;
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let errors = 0;
let fails = 0;
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++; };

async function open(w, h, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr ?? 2, reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  if (o.clock) await page.clock.install({ time: 0 });
  await page.goto(URL_);
  await page.waitForFunction(() => [...document.images].length === 0 && document.getAnimations().length >= 13 || document.getAnimations().length >= 13 || matchMedia('(prefers-reduced-motion: reduce)').matches);
  await page.evaluate(() => Promise.all([...document.querySelectorAll('.pic,.medal')].map((e) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = getComputedStyle(e).backgroundImage.slice(5, -2); }))));
  return { ctx, page };
}

/** Every animation paused and moved on to `ms` from its own start (new ones begin at 0). */
const stepAll = (page, dt) => page.evaluate((dt) => {
  for (const a of document.getAnimations()) { a.pause(); a.currentTime = (Number(a.currentTime) || 0) + dt; }
}, dt);

/** Frames (PNGs) to an animated WebP, by PIL. */
function toWebp(files, out, ms) {
  execFileSync('python3', ['-c', `
import sys
from PIL import Image
fs=[Image.open(f).convert('RGB') for f in sys.argv[3:]]
fs[0].save(sys.argv[1], save_all=True, append_images=fs[1:], duration=int(sys.argv[2]), loop=0, quality=60, method=4)
`, out, String(ms), ...files]);
}

const tmp = `${DIR}/tmp`;
for (const [w, h] of SIZES) {
  console.log(`${w}x${h}`);
  // (the still: every animation stopped at the same moment, the frames mid-loop)
  {
    const { ctx, page } = await open(w, h);
    await stepAll(page, 0);
    await page.evaluate(() => { for (const a of document.getAnimations()) a.currentTime = 700; });
    await page.screenshot({ path: `${OUT}/frames-${w}.webp`.replace('.webp', '.png') });
    const r = await page.evaluate(() => ({
      frames: document.querySelectorAll('.rfFrame').length,
      over: [...document.querySelectorAll('.rfFrame')].some((e) => { const b = e.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth; }),
      scroll: document.documentElement.scrollWidth > innerWidth,
      window: (() => { const p = document.querySelector('.pic'); const f = p.querySelector('.rfFrame'); const a = p.getBoundingClientRect(), b = f.getBoundingClientRect(); return Math.abs(b.width * 90 / 144 - a.width); })(),
    }));
    check(r.frames === 13, `${r.frames} frames laid`);
    check(!r.over && !r.scroll, 'every frame on the screen, no sideways scroll');
    check(r.window < 1, `the window lies over its picture (${r.window.toFixed(2)} px off)`);
    await ctx.close();
  }
  // (reduced motion: every frame its still picture, no animation running)
  {
    const { ctx, page } = await open(w, h, { reduced: true });
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
    check(running === 0, `reduced motion: ${running} animations running`);
    await page.screenshot({ path: `${OUT}/reduced-${w}.png` });
    // (a reduced-motion moment: the still picture, faded; the unlock still reveals)
    await page.evaluate(() => window.relicPreview.moments.Unlock());
    await page.waitForTimeout(300);
    const locked = await page.evaluate(() => document.querySelectorAll('.pic.locked').length);
    check(locked === 0, 'reduced motion: the unlock reveals at once');
    await ctx.close();
  }
  if (process.env.NO_CLIPS) continue;
  // (the clips, at one device pixel: the frames' loop, then each moment in turn)
  {
    rmSync(tmp, { recursive: true, force: true });
    mkdirSync(tmp, { recursive: true });
    const { ctx, page } = await open(w, h, { dpr: 1, clock: true });
    await stepAll(page, 0);
    const files = [];
    for (let i = 0; i < 32; i++) {
      const f = `${tmp}/l${String(i).padStart(3, '0')}.png`;
      await page.screenshot({ path: f, clip: { x: 0, y: 0, width: w, height: 540 } });
      files.push(f);
      await stepAll(page, 70);
    }
    toWebp(files, `${OUT}/loop-${w}.webp`, 70);
    for (const name of ['Set', 'Trigger', 'Rank I', 'Rank III', 'Rank V', 'Unlock', 'Rewind', 'Shade', 'Decree']) {
      const shots = [];
      // (the clip a band round the moment's relic: its picture, with room for the largest burst)
      const band = await page.evaluate((n) => {
        const { pics, medals } = window.relicPreview;
        const el = { Trigger: medals[3], 'Rank I': pics[0], 'Rank III': pics[2], 'Rank V': pics[3], Set: pics[1], Unlock: pics[2], Rewind: pics[4], Shade: pics[5], Decree: pics[6] }[n];
        const b = el.getBoundingClientRect();
        return Math.max(0, Math.round(b.top + b.height / 2 - 110));
      }, name);
      await page.evaluate((n) => void window.relicPreview.moments[n](), name);
      for (let i = 0; i < 28; i++) {
        await page.clock.runFor(50);
        await stepAll(page, 50);
        const f = `${tmp}/${name.replace(' ', '')}-${String(i).padStart(3, '0')}.png`;
        await page.screenshot({ path: f, clip: { x: 0, y: band, width: w, height: 220 } });
        shots.push(f);
      }
      await page.clock.runFor(3000);
      const left = await page.evaluate(() => document.querySelectorAll('.rfMoment').length);
      check(left === 0, `${name}: its layers taken away when it is over`);
      if (w === 393 || name === 'Rank V') toWebp(shots, `${OUT}/${name.replace(' ', '-').toLowerCase()}-${w}.webp`, 50);
    }
    await ctx.close();
  }
}

// (the stills to WebP)
execFileSync('python3', ['-c', `
import glob, os
from PIL import Image
for f in glob.glob('${OUT}/*.png'):
    Image.open(f).convert('RGB').save(f[:-4] + '.webp', quality=82); os.remove(f)
`]);

if (!process.env.NO_COST) {
  // (on a phone's CPU: four times throttled, at 393x852)
  const run = async (what, prep) => {
    const { ctx, page } = await open(393, 852, { dpr: 2.75 });
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.evaluate(prep);
    const r = await page.evaluate(() => new Promise((res) => {
      let frames = 0, long = 0, longMs = 0, worst = 0, last = performance.now();
      new PerformanceObserver((l) => { for (const e of l.getEntries()) { long++; longMs += e.duration; } }).observe({ type: 'longtask' });
      const t0 = performance.now();
      const tick = (t) => { frames++; worst = Math.max(worst, t - last); last = t; if (t - t0 < 6000) requestAnimationFrame(tick); else res({ fps: frames / ((t - t0) / 1000), long, longMs: Math.round(longMs), worst: Math.round(worst) }); };
      requestAnimationFrame(tick);
    }));
    console.log(`cost ${what}: ${r.fps.toFixed(1)} frames a second, worst gap ${r.worst} ms, ${r.long} long tasks (${r.longMs} ms)`);
    await ctx.close();
    return r;
  };
  const still = await run('every frame still', () => { for (const e of document.querySelectorAll('.rfFrame')) e.classList.add('rfStill'); });
  const loop = await run('every frame looping', () => {});
  const storm = await run('looping, a moment every 400 ms', () => { const n = Object.values(window.relicPreview.moments); let i = 0; setInterval(() => n[i++ % n.length](), 400); });
  writeFileSync(`${OUT}/cost.json`, JSON.stringify({ throttle: 4, viewport: '393x852', still, loop, storm }, null, 1));
}
rmSync(tmp, { recursive: true, force: true });
await browser.close();
console.log(errors || fails ? `${errors} page errors, ${fails} checks failed` : 'all checks passed');
process.exit(errors || fails ? 1 : 0);
