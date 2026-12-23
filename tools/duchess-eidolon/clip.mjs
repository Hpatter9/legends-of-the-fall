// DUCHESS-EIDOLON: a clip of her day (docs/notes/duchess-eidolon.md), on a clock of our own so it is smooth however slow the machine: at the camp in her last look (she walks, grazes, comes when
// tapped, lies down), then in a fight, where she goes to the hero worst hurt and keeps the vigil beside one who has fallen.          npm run web && node tools/duchess-eidolon/clip.mjs <out.mp4> [393x852]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { serve } from '../audit/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = process.argv[2] ?? 'out/duchess-day.mp4', [W, H] = (process.argv[3] ?? '393x852').split('x').map(Number), FPS = 20;
const srv = serve('out/web');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
async function open() {
  const m = {
    seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, 180000])), bestStage: 14, daily: {}, bosses: [],
    armySeen: ['orcs', 'undead'], armies: { orcs: { best: 15, won: 15, clears: 1, stars: {} } }, stash: [], opened: ['castle', 'undead'], duchessTaps: 9, duchessLucky: true, duchessHay: true, duchessLook: 4,
    eidolons: { horn: 0, bound: ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'], chosen: 'askel', confirmed: true },
  };
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true })).newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.clock.install({ time: new Date('2026-06-01T12:00:00') });
  await page.addInitScript((m) => {
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, quips: false, duchessHat: 'none' }));
  }, { ...m, ...settled(m) });
  await page.goto(`http://localhost:${srv.address().port}/?seventh=1`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.waitForTimeout(2500);
  return page;
}
const skip = (page) => page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Skip tutorial|Got it)$/.test(x.textContent?.trim() ?? ''))?.click());
const hold = async (page) => page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
async function film(page, secs, clip, at = {}) {
  for (let i = 0; i < secs * FPS; i++) {
    if (at[i]) await page.evaluate(at[i]);
    await page.clock.runFor(25);
    await page.clock.runFor(25);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92, clip });
    if (!ff.stdin.write(buf)) await new Promise((ok) => ff.stdin.once('drain', ok));
  }
}
const box = (y) => ({ x: 0, y: Math.round(y), width: W, height: Math.round(W * 1.1) });
{
  const page = await open();
  await skip(page);
  await page.waitForTimeout(9000);
  await hold(page);
  await film(page, 11, box(H * 0.36), {
    0: () => { const c = window.__game.home.camp, g = c.goat; Object.assign(g, { mode: 'walk', x: c.goatGround(c.camp).min + 4, to: c.goatGround(c.camp).max - 2, dir: 1, then: 'graze' }); },
    100: () => {
      const c = window.__game.home.camp, b = c.canvas.getBoundingClientRect(), g = c.goatGround(c.camp), clientX = b.left + c.goat.x * c.unit, clientY = b.top + (g.y - 12) * c.unit;
      for (const k of ['pointerdown', 'pointerup']) c.canvas.dispatchEvent(new PointerEvent(k, { clientX, clientY, bubbles: true }));
      c.canvas.dispatchEvent(new MouseEvent('click', { clientX, clientY, bubbles: true }));
    },
    170: () => { const g = window.__game.home.camp.goat; g.mode = 'nest'; g.at = performance.now(); g.until = g.at + 60000; },
  });
  await page.context().close();
}
{
  const page = await open();
  await page.evaluate((party) => {
    const g = window.__game, r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 6, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, party);
  await page.waitForTimeout(1500);
  await skip(page);
  await page.evaluate(() => (document.getElementById('bossCard')?.click(), document.getElementById('fight').click()));
  await page.waitForFunction(() => window.__game.b.phase === 'fight', null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  await skip(page);
  await hold(page);
  await page.evaluate(() => {
    const g = window.__game;
    for (const u of g.b.units) if (u.side === 'foe') { u.maxHp = u.hp = 1e7; u.atk = 1; }
    const h = g.b.units.find((u) => u.def === 'archer');
    h.hp = Math.round(h.maxHp * 0.25);
    g.goat.plan = { arrive: 0, stay: 60000 };
    g.goat.planAt = performance.now() - 4000;
    g.goat.wake();
  });
  await film(page, 14, box(H * 0.22), {
    16: () => window.__game.goat.tap(),
    150: () => { const b = window.__game.b, h = b.units.find((u) => u.def === 'wizard'); if (b.lives) b.lives.left = 0; h.hp = 0; h.alive = false; h.diedAt = b.t; },
  });
}
ff.stdin.end();
await new Promise((ok) => ff.on('close', ok));
await browser.close();
srv.close();
console.log('ok', OUT);
