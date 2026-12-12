// OVERLOOK-FIRE shots (docs/notes/overlook-fire.md): build with `npm run web` first, then node tools/overlook-fire/shots.mjs
// Writes docs/samples/overlook-fire/ at 393x852, 360x780 and 412x915:
//   party<n>-<w>.jpg   the Battle Overlook with 1, 3 and 5 heroes round the fire;
//   flicker-<w>-a/b.jpg two moments, the fire at its dimmest and brightest (0.35 s or more apart: the pool and the shadows move);
//   strip-<w>.jpg       eight frames of the fire, its smoke and embers (to well over the leader's head), a quarter second apart;
//   close-<w>.jpg       the fire and the five round it at twice the size;
//   reduced-<w>.jpg     with motion reduced (a steady glow).
// `--before` (with ROOT=<an older build>) writes before-<w>.jpg only.
import { mkdirSync } from 'node:fs';
import { serve, launch, SIZES } from '../calmap/lib.mjs';
const BEFORE = process.argv.includes('--before');
const OUT = 'docs/samples/overlook-fire';
mkdirSync(OUT, { recursive: true });
const PORT = 8147;
const srv = serve(process.env.ROOT ?? 'out/web', PORT);
const browser = await launch();
const PARTY = ['knight', 'archer', 'wizard', 'cleric', 'samurai'];
const problems = [];

async function open(w, h, n, { reduced = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`page error ${w}: ${e.message}`));
  await page.addInitScript(() => localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, quips: false })));
  await page.goto(`http://localhost:${PORT}/?seed=7`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(([party]) => {
    const g = window.__game;
    g.meta.unlocked = ['knight', 'archer', 'wizard', 'cleric', 'samurai', 'mercenary', 'druid'];
    g.meta.party = party;
    g.meta.heroesSeen = [...g.meta.unlocked];
    g.meta.bestStage = 14;
    localStorage.removeItem('legends.run');
    g.home.open();
    document.getElementById('tip').hidden = true;
  }, [PARTY.slice(0, n)]);
  await page.locator('#tipSkip').evaluate((b) => b.click()).catch(() => {});
  for (let i = 0; i < 4; i++) {
    const skip = page.locator('.csSkip:visible');
    if (!(await skip.count())) break;
    await skip.first().click();
    await page.waitForTimeout(400);
  }
  await page.waitForFunction((n) => { const c = window.__game.home.camp; return c.bossRig && c.goatArt && c.actors.size === n; }, n);
  await page.waitForTimeout(600);
  return { ctx, page };
}

/** Runs the camp ahead by hand (its loop stopped) and paints it once. */
const ahead = (page, ms) => page.evaluate((ms) => {
  const c = window.__game.home.camp;
  c.stop();
  for (let t = 0; t < ms; t += 50) c.frame(c.last + 50 + 1000 / 30);
  c.draw();
}, ms);

for (const [w, h] of SIZES) {
  if (BEFORE) {
    const { ctx, page } = await open(w, h, 5);
    await page.screenshot({ path: `${OUT}/before-${w}.jpg`, quality: 85 });
    await ctx.close();
    continue;
  }
  for (const n of [1, 3, 5]) {
    const { ctx, page } = await open(w, h, n);
    await ahead(page, 2000);
    await page.screenshot({ path: `${OUT}/party${n}-${w}.jpg`, quality: 85 });
    if (n === 5) {
      // (the flicker: two moments 0.35 s or more apart, the fire at its dimmest and at its brightest over the next few seconds, so the
      //  pool's size and the shadows' length differ as the eye sees them)
      const pick = await page.evaluate(() => {
        const c = window.__game.home.camp;
        // (the scan runs ahead six seconds and the clock is then set back to where it began, so it must begin well past zero)
        c.now += 10000;
        let lo = { at: 0, f: 9 }, hi = { at: 0, f: -9 };
        for (let k = 0; k < 120; k++) {
          c.frame(c.last + 50 + 1000 / 30);
          c.draw();
          if (c.flickNow < lo.f) lo = { at: k, f: c.flickNow };
          if (c.flickNow > hi.f) hi = { at: k, f: c.flickNow };
        }
        return { lo, hi };
      });
      const [first, second] = pick.lo.at < pick.hi.at ? [pick.lo, pick.hi] : [pick.hi, pick.lo];
      await page.evaluate(() => { const c = window.__game.home.camp; c.now -= 120 * 50; });
      await ahead(page, first.at * 50);
      await page.screenshot({ path: `${OUT}/flicker-${w}-a.jpg`, quality: 85 });
      await ahead(page, Math.max(350, (second.at - first.at) * 50));
      await page.screenshot({ path: `${OUT}/flicker-${w}-b.jpg`, quality: 85 });
      console.log(`flicker ${w}: ${first.f.toFixed(2)} then ${second.f.toFixed(2)}`);
      const fireBox = (up, down, half) => page.evaluate(([up, down, half]) => {
        const c = window.__game.home.camp;
        const r = c.canvas.getBoundingClientRect();
        return { x: r.left + c.camp.fire.x * c.unit - half, y: r.top + (c.camp.fire.y - up) * c.unit, width: half * 2, height: up + down };
      }, [up, down, half]);
      /** Pictures laid side by side at `zoom` times, pixelated, as one jpg. */
      const lay = async (pics, cw, ch, zoom, path) => {
        const strip = await ctx.newPage();
        await strip.setViewportSize({ width: Math.round(cw * zoom * pics.length), height: Math.round(ch * zoom) });
        await strip.setContent(`<body style="margin:0;display:flex;background:#000">${pics.map((f) => `<img src="data:image/png;base64,${f}" style="width:${cw * zoom}px;height:${ch * zoom}px;image-rendering:pixelated">`).join('')}</body>`);
        await strip.screenshot({ path, quality: 88 });
        await strip.close();
      };
      // (a close crop of the fire and the five round it, at twice the size)
      const close = await fireBox(150, 70, 140);
      await lay([(await page.screenshot({ clip: close, type: 'png' })).toString('base64')], close.width, close.height, 2, `${OUT}/close-${w}.jpg`);
      // (the fire's smoke and embers: eight frames a quarter second apart, from over the leader's head down to the fire's stones)
      const box = await fireBox(290, 40, 75);
      const frames = [];
      for (let k = 0; k < 8; k++) {
        await ahead(page, 250);
        frames.push((await page.screenshot({ clip: box, type: 'png' })).toString('base64'));
      }
      await lay(frames, box.width, box.height, 1, `${OUT}/strip-${w}.jpg`);
    }
    await ctx.close();
  }
  const r = await open(w, h, 5, { reduced: true });
  await r.page.waitForTimeout(800);
  await r.page.screenshot({ path: `${OUT}/reduced-${w}.jpg`, quality: 85 });
  await r.ctx.close();
}
await browser.close();
srv.close();
if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
console.log('shots written to', OUT);
