// SHADOW-SCENES: what the tools here share: the built page served, a browser, the six films of the trial.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
export const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
export const H = { 360: 780, 393: 852, 412: 915 };
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', opus: 'audio/ogg', css: 'text/css', mp4: 'video/mp4' };
export function serve(root, port) {
  const srv = createServer((q, r) => {
    const p = `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html');
    if (!existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
    r.end(readFileSync(p));
  });
  return new Promise((ok) => srv.listen(port, () => ok(srv)));
}
export function six() {
  mkdirSync('out/shadow-scenes', { recursive: true });
  execFileSync('npx', ['esbuild', 'tools/shadow-scenes/six.ts', '--bundle', '--platform=node', '--outfile=out/shadow-scenes/six.cjs', '--log-level=error']);
  return JSON.parse(execFileSync('node', ['out/shadow-scenes/six.cjs'], { maxBuffer: 1 << 26 }).toString());
}
export const arg = (k, d) => process.argv.filter((a) => a.startsWith(`--${k}=`)).map((a) => a.slice(k.length + 3))[0] ?? d;
export const has = (k) => process.argv.includes(`--${k}`);
export const launch = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
export async function open(browser, port, w, more = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: H[w] ?? 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, ...more });
  const page = await ctx.newPage();
  page.faults = [];
  page.on('pageerror', (e) => page.faults.push(e.message));
  page.on('console', (m) => (m.type() === 'error' || /shadow|WebGL|GL_/i.test(m.text())) && !/ReadPixels/.test(m.text()) && page.faults.push(m.text().slice(0, 400)));
  await page.addInitScript(() => localStorage.setItem('lotf-tips-off', '1'));
  await page.goto(`http://localhost:${port}/?seed=7`);
  await page.waitForFunction(() => window.__game?.scenes, null, { timeout: 90000 });
  await page.waitForTimeout(1500);
  return page;
}
export const PARTY = { party: ['knight', 'peasant', 'samurai', 'cleric', 'wizard'] };
/** `pace`: 'moving' (full size, as made), 'stiller', or null: the film measures the phone, as in the game. */
export async function begin(page, scene, style = 'shadow', pace = arg('pace', 'moving')) {
  for (let k = 0; k < 40 && (await page.evaluate(() => !(document.getElementById('cutscene')?.hidden ?? true))); k++) {
    await page.evaluate(() => document.querySelector('.csSkip')?.click());
    await page.waitForTimeout(250);
  }
  await page.evaluate(([s, st, p, pace]) => { window.__game.scenes.style = st; window.__game.scenes.pace = pace; window.__over = null; void window.__game.scenes.play(s, p).then((e) => (window.__over = e)); }, [scene, style, PARTY, pace]);
}
