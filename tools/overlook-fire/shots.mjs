// OVERLOOK-FIRE shots (docs/notes/overlook-fire.md): build with `npm run web` first, then node tools/overlook-fire/shots.mjs
// Writes docs/samples/overlook-fire/ at 393x852, 360x780 and 412x915:
//   party<n>-<w>.jpg   the Battle Overlook with 1, 3 and 5 heroes round the fire;
//   flicker-<w>-a/b.jpg two frames 0.35 s apart (the firelight and the shadows move);
//   strip-<w>.jpg       eight frames of the fire, its smoke and embers, a quarter second apart, side by side;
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
      // (the flicker: two frames a moment apart)
      await page.screenshot({ path: `${OUT}/flicker-${w}-a.jpg`, quality: 85 });
      await ahead(page, 350);
      await page.screenshot({ path: `${OUT}/flicker-${w}-b.jpg`, quality: 85 });
      // (the fire's smoke and embers: eight frames a quarter second apart, cut round the fire and laid side by side)
      const box = await page.evaluate(() => {
        const c = window.__game.home.camp;
        const r = c.canvas.getBoundingClientRect();
        return { x: r.left + c.camp.fire.x * c.unit - 70, y: r.top + (c.camp.fire.y - 150) * c.unit, width: 140, height: 190 };
      });
      const frames = [];
      for (let k = 0; k < 8; k++) {
        await ahead(page, 250);
        frames.push((await page.screenshot({ clip: box, type: 'png' })).toString('base64'));
      }
      const strip = await ctx.newPage();
      await strip.setViewportSize({ width: 140 * 8, height: 190 });
      await strip.setContent(`<body style="margin:0;display:flex;background:#000">${frames.map((f) => `<img src="data:image/png;base64,${f}" style="width:140px;height:190px">`).join('')}</body>`);
      await strip.screenshot({ path: `${OUT}/strip-${w}.jpg`, quality: 88 });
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
