// FIX-SPEED 2 with QUICK-UPDATES (docs/notes/fix-speed.md): a first visit fetches nothing twice. The game registers its worker only once it
// is up, then asks for the files it had already fetched again through it: the browser's own cache answers and the worker keeps each by its
// hash. The server here lets files be kept for ten minutes, as the game's host does, and counts every file it sends. As an installed app
// and as a browser tab: it fails if any file fetched before the worker, but the shell (which its install always fetches afresh), is sent twice, if an installed
// game does not end with every file of its list, if a tab lacks a file the page had fetched, or on a page error.
//   npm run web && node tools/fix-speed/handover.mjs
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { chromium, save, root, MB } from './lib.mjs';
import { chromiumPath } from '../lib/browser.mjs';
const sw = readFileSync(`${root}/sw.js`, 'utf8');
const FILES = JSON.parse(/const FILES = (\[[\s\S]*?\]);/.exec(sw)[1].replaceAll("'", '"'));
const SHELL = new Set(JSON.parse(/const SHELL = (\[[\s\S]*?\]);/.exec(sw)[1].replaceAll("'", '"')).map((f) => (f === '.' ? 'index.html' : f)).concat('sw.js'));
const HASHES = /const HASHES = '([0-9a-f]+)'/.exec(sw)[1];
const contents = new Set(FILES.map((_, i) => HASHES.slice(i * 16, i * 16 + 16))).size;
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', opus: 'audio/ogg', mp4: 'video/mp4', webmanifest: 'application/manifest+json' };
let bad = 0;
async function visit(installed) {
  const sent = new Map();
  const srv = createServer((q, r) => {
    const f = decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html';
    if (!existsSync(`${root}/${f}`) || statSync(`${root}/${f}`).isDirectory()) { r.writeHead(404); return r.end(); }
    const body = readFileSync(`${root}/${f}`);
    sent.set(f, { n: (sent.get(f)?.n ?? 0) + 1, b: body.length });
    r.writeHead(200, { 'content-type': types[f.split('.').pop()] ?? 'application/octet-stream', 'cache-control': 'max-age=600' });
    r.end(body);
  }).listen(0);
  // (a kept profile, as a player's browser has: a private window, which the other tools open, never answers a file from its cache)
  const dir = mkdtempSync(`${tmpdir()}/fs-`);
  const pinned = chromiumPath();
  const browser = await chromium.launchPersistentContext(dir, { ...(pinned ? { executablePath: pinned } : {}), viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.addInitScript((s) => {
    if (localStorage.getItem('legends.meta')) return;
    localStorage.setItem('legends.meta', JSON.stringify(s));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
  }, save());
  if (installed) await page.addInitScript(() => { const real = matchMedia.bind(window); window.matchMedia = (q) => (q.includes('standalone') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : real(q)); });
  await page.goto(`http://localhost:${srv.address().port}/`, { timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('loading'), null, { timeout: 120000 });
  const before = [...sent.keys()];
  await page.waitForFunction(() => window.__sheets().behind === 0, null, { timeout: 120000 });
  const held = () => page.evaluate(async () => ((await caches.has('legends-store')) ? (await (await caches.open('legends-store')).keys()).length : 0));
  let last = -1, same = 0, n = 0;
  for (let i = 0; i < 240 && same < 8 && !(installed && n >= contents); i++) { await page.waitForTimeout(1000); n = await held(); same = n === last && n ? same + 1 : 0; last = n; }
  // (what a tab holds of what the page had fetched before the worker was there)
  const at = new Map(FILES.map((f, i) => [f, HASHES.slice(i * 16, i * 16 + 16)]));
  const keys = new Set(await page.evaluate(async () => (await (await caches.open('legends-store')).keys()).map((r) => r.url.split('/').pop())));
  const lacks = before.filter((f) => at.has(f) && !keys.has(at.get(f)));
  const again = [...sent].filter(([f, v]) => v.n > 1 && !SHELL.has(f));
  const twice = again.filter(([f]) => before.includes(f));
  // (a picture the page loads late, while an installed worker works down a list it made earlier, may come both ways: said, not failed)
  const late = again.filter(([f]) => !before.includes(f));
  const ok = !twice.length && !lacks.length && !errors.length && (!installed || n >= contents);
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${installed ? 'installed' : 'a tab'}: ${before.length} files fetched before the worker; it holds ${n}${installed ? ` of ${contents}` : ''}; sent twice beside the shell: ${twice.length} (${MB(twice.reduce((s, [, v]) => s + v.b * (v.n - 1), 0))} MB) ${twice.slice(0, 4).map(([f]) => f).join(', ')}; loaded late and also by the worker: ${late.length} (${MB(late.reduce((s, [, v]) => s + v.b * (v.n - 1), 0))} MB); fetched but not held: ${lacks.length} ${lacks.slice(0, 4).join(', ')}; page errors ${errors.length}`);
  await browser.close();
  rmSync(dir, { recursive: true, force: true });
  srv.close();
}
await visit(true);
await visit(false);
process.exit(bad ? 1 : 0);
