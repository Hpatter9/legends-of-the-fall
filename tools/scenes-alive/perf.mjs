// SCENES-ALIVE: what the painted films' life costs on a throttled phone (docs/notes/scenes-alive.md).
//   node tools/scenes-alive/perf.mjs [web dir] [--films=quest:kbWitchWinter,bond:knight|peasant:1,awaken:knight] [--cpu=4] [--secs=12]
// Plays each film upright at 393 x 852 with the processor slowed `--cpu` times (as tools/eidolon-smooth/measure.mjs does) and counts the
// page's frames while it plays: frames a second, the 95th and worst gaps between frames, and long tasks. Run it on a build without the
// life (an older one's out/web) and with it, and compare.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 8857);
const [root = 'out/web'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const arg = (k) => process.argv.filter((a) => a.startsWith(`--${k}=`)).map((a) => a.slice(k.length + 3))[0];
const films = (arg('films') ?? 'quest:kbWitchWinter,bond:knight|peasant:1,awaken:knight').split(',');
const CPU = Number(arg('cpu') ?? 4);
const SECS = Number(arg('secs') ?? 12);
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', css: 'text/css', mp4: 'video/mp4', opus: 'audio/ogg' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.goto(`http://localhost:${PORT}/?seed=7&nocool`);
await page.evaluate(() => localStorage.setItem('lotf-tips-off', '1'));
await page.waitForFunction(() => window.__game, null, { timeout: 90000 });
await page.waitForTimeout(1500);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
for (const id of films) {
  await page.evaluate((id) => void window.__game.playScene(id), id);
  await page.waitForTimeout(1500);
  const m = await page.evaluate((secs) => new Promise((ok) => {
    const gaps = [];
    const tasks = [];
    let obs;
    try { obs = new PerformanceObserver((l) => { for (const e of l.getEntries()) tasks.push(e.duration); }); obs.observe({ entryTypes: ['longtask'] }); } catch { /* none */ }
    let last = performance.now();
    const end = last + secs * 1000;
    const f = (now) => {
      gaps.push(now - last);
      last = now;
      if (now < end) requestAnimationFrame(f);
      else { obs?.disconnect(); ok({ gaps, tasks }); }
    };
    requestAnimationFrame(f);
  }), SECS);
  const g = m.gaps.slice(1).sort((a, b) => a - b);
  const p95 = g[Math.floor(g.length * 0.95)] ?? 0;
  console.log(`${id}: ${(g.length / SECS).toFixed(1)} frames/s, p95 ${p95.toFixed(1)} ms, worst ${(g[g.length - 1] ?? 0).toFixed(1)} ms, long tasks ${m.tasks.length} (${Math.round(m.tasks.reduce((a, b) => a + b, 0))} ms)`);
  for (let k = 0; k < 20 && (await page.evaluate(() => !(document.getElementById('cutscene')?.hidden ?? true))); k++) {
    await page.evaluate(() => document.querySelector('.csSkip')?.click());
    await page.waitForTimeout(400);
  }
}
await browser.close();
srv.close();
