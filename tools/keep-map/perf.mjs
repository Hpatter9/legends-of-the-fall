// CASTLE-DETAIL: what the Castle map costs a frame, two builds side by side (the before and the after), on a phone-slow page (the CPU
// throttled four times): a fully built castle at 393x852, by day and at dusk, panned back and forth with a finger for four seconds. Each
// build is measured in turns, ROUNDS times, so a busy moment of the machine falls on both. Prints the time a frame's drawing takes (mean
// and p95) for each, and the memory (the pieces' pictures held decoded, at each size; the ground's tiles; the JS heap). With --zoom the
// pan is at that zoom over the keep (1.1 is the closest), not the home zoom; with --warm the same pan is made once first, unmeasured (the
// pieces' full sizes cut close in), so it measures the steady cost.
//   node tools/keep-map/perf.mjs --a <before out/web> --b out/web [--rounds 3] [--zoom 1.1] [--warm]
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const roots = { before: arg('--a', null), after: arg('--b', 'out/web') };
const ROUNDS = Number(arg('--rounds', '3'));
const ZOOM = arg('--zoom', null);
const WARM = process.argv.includes('--warm');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', opus: 'audio/ogg' };
const serve = (root, port) => createServer((q, r) => {
  const file = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(file)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(file));
}).listen(port);
const servers = { before: serve(roots.before, 8781), after: serve(roots.after, 8782) };
const ports = { before: 8781, after: 8782 };

const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const heroes = [...party, 'paladin', 'druid', 'barbarian', 'ranger', 'warlock', 'illusionist', 'gunslinger', 'mercenary', 'buccaneer', 'lancer', 'reaper'];
const meta = { seed: 7, crowns: 9000, stones: 25, unlocked: heroes, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armies: {}, armySeen: [], achievements: [], stash: [], opened: ['castle', 'tower', 'calamity'], castle: { treasury: 5, barracks: 7, armoury: 7, mageTower: 7, stable: 5, library: 5, chapel: 3, smithy: 3, watchtower: 3, hall: 4 }, chapel: true };

const stats = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return { mean: s.reduce((a, b) => a + b, 0) / s.length, p95: s[Math.floor(s.length * 0.95)] };
};
const mem = { before: [], after: [] };
const memEnd = { before: [], after: [] };
const all = { before: { day: { draw: [], gap: [] }, dusk: { draw: [], gap: [] } }, after: { day: { draw: [], gap: [] }, dusk: { draw: [], gap: [] } } };

const browser = await chromium.launch({ args: ['--no-sandbox'] });
try {
  for (let round = 0; round < ROUNDS; round++) {
    for (const which of round % 2 ? ['after', 'before'] : ['before', 'after']) {
      const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
      const page = await context.newPage();
      await page.addInitScript((s) => {
        if (sessionStorage.getItem('km-perf')) return;
        sessionStorage.setItem('km-perf', '1');
        localStorage.setItem('legends.meta', JSON.stringify(s));
        localStorage.setItem('lotf-tips-off', '1');
        localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
      }, meta);
      await page.goto(`http://localhost:${ports[which]}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
      await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); window.__game.home.show('castle'); });
      await page.waitForFunction(() => { const m = window.__game.home.castle.map; return m.frames > 2 && m.rendered && [...m.pics.values()].every(Boolean); }, null, { timeout: 90000 });
      const cdp = await context.newCDPSession(page);
      // (CASTLE-DETAIL 2: the memory, as the castle opens and after the pans: the pictures held decoded, the ground's, and the page's JS heap)
      await cdp.send('Performance.enable');
      const memNow = async () => {
        const heap = (await cdp.send('Performance.getMetrics')).metrics.find((x) => x.name === 'JSHeapUsedSize').value;
        return page.evaluate((heap) => {
          const m = window.__game.home.castle.map;
          let pics = 0;
          for (const im of m.pics.values()) if (im && im !== true) pics += (im.naturalWidth ?? im.width) * (im.naturalHeight ?? im.height) * 4;
          // (CASTLE-DETAIL 2: the pieces and the ground held in tiles at each size, those cut so far)
          const held = (want) => (m.art ?? []).map((l) => { let n = 0; for (const [k, ts] of l) if ((k === 'ground') === want) for (const t of ts) if (t.im) n += t.im.width * t.im.height * 4; return n; });
          const sizes = held(false);
          return { pics: pics + sizes.reduce((x, y) => x + y, 0), sizes, base: m.art ? held(true).reduce((x, y) => x + y, 0) : m.textureBytes, heap };
        }, heap);
      };
      mem[which].push(await memNow());
      for (const time of ['day', 'dusk']) {
        await page.evaluate(({ night, zoom }) => { const m = window.__game.home.castle.map; m.nightNow = () => night; if (zoom) m.cam = { x: 512, y: 780, s: zoom }; m.draw(); }, { night: time === 'dusk', zoom: ZOOM && Number(ZOOM) });
        await page.waitForFunction(() => { const m = window.__game.home.castle.map; m.draw(); return m.rendered && [...m.pics.values()].every(Boolean); }, null, { timeout: 90000 });
        await page.waitForTimeout(1500);
        // (CASTLE-DETAIL 2: --warm pans the same way once, unmeasured, and waits for the pieces' full sizes to be cut: the steady cost)
        if (WARM) {
          const b0 = await page.locator('.kmCanvas').boundingBox();
          await page.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2);
          await page.mouse.down();
          for (let i = 0; i <= 80; i++) {
            const t = (i / 80) * Math.PI * 2;
            await page.mouse.move(b0.x + b0.width / 2 + Math.sin(t) * 140, b0.y + b0.height / 2 + Math.sin(t * 2) * 160);
            await page.waitForTimeout(10);
          }
          await page.mouse.up();
          await page.waitForFunction(() => { const m = window.__game.home.castle.map; m.draw(); return !m.want?.size && !m.cutting; }, null, { timeout: 30000 });
        }
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        await page.evaluate(() => {
          const m = window.__game.home.castle.map;
          window.__perf = { draw: [], gap: [] };
          if (!m.__timed) {
            const d = m.draw.bind(m);
            m.draw = (...a) => { const t = performance.now(); const r = d(...a); window.__perf?.draw.push(performance.now() - t); return r; };
            m.__timed = true;
          }
          let last = performance.now();
          const step = () => { if (!window.__perf) return; const n = performance.now(); window.__perf.gap.push(n - last); last = n; requestAnimationFrame(step); };
          requestAnimationFrame(step);
        });
        // (a finger panning left and right, then up and down, across the map's middle)
        const box = await page.locator('.kmCanvas').boundingBox();
        const cx = box.x + box.width / 2;
        const cy = box.y + box.height / 2;
        await page.mouse.move(cx, cy);
        await page.mouse.down();
        for (let i = 0; i <= 80; i++) {
          const t = (i / 80) * Math.PI * 2;
          await page.mouse.move(cx + Math.sin(t) * 140, cy + Math.sin(t * 2) * 160);
          await page.waitForTimeout(40);
        }
        await page.mouse.up();
        const got = await page.evaluate(() => { const p = window.__perf; window.__perf = null; return p; });
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        all[which][time].draw.push(...got.draw);
        all[which][time].gap.push(...got.gap.slice(2));
      }
      memEnd[which].push(await memNow());
      await context.close();
    }
  }
  for (const time of ['day', 'dusk']) {
    for (const which of ['before', 'after']) {
      const d = stats(all[which][time].draw);
      const g = stats(all[which][time].gap);
      console.log(`${time.padEnd(4)} ${which.padEnd(6)}  draw mean ${d.mean.toFixed(2)} ms  p95 ${d.p95.toFixed(2)} ms   frame gap mean ${g.mean.toFixed(1)} ms  p95 ${g.p95.toFixed(1)} ms   (${all[which][time].draw.length} draws)`);
    }
  }
  for (const which of ['before', 'after']) {
    const x = mem[which].at(-1);
    const y = memEnd[which].at(-1);
    if (x) console.log(`memory ${which.padEnd(6)}  pieces held ${(x.pics / 1e6).toFixed(1)} MB${x.sizes.length ? ` (${x.sizes.map((v) => (v / 1e6).toFixed(1)).join(' + ')} by size)` : ''}  ground ${(x.base / 1e6).toFixed(1)} MB  JS heap ${(x.heap / 1e6).toFixed(1)} MB`);
    if (y) console.log(`  after the pans ${which.padEnd(6)}  pieces held ${(y.pics / 1e6).toFixed(1)} MB${y.sizes.length ? ` (${y.sizes.map((v) => (v / 1e6).toFixed(1)).join(' + ')} by size)` : ''}  ground ${(y.base / 1e6).toFixed(1)} MB  JS heap ${(y.heap / 1e6).toFixed(1)} MB`);
  }
} finally {
  await browser.close();
  servers.before.close();
  servers.after.close();
}
