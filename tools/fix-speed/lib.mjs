// FIX-SPEED (docs/notes/fix-speed.md): the measuring tools' shared start: a server over a built game (ROOT, default out/web) that counts the
// bytes it sends, a browser as the other tools launch it, and a settled mid-game save.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { settled } from '../lib/settledSave.mjs';
import { midSave } from '../hero-field/lib.mjs';
import { chromiumPath } from '../lib/browser.mjs';
export const { chromium } = createRequire(existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/' : import.meta.url)('playwright');

export const args = process.argv.slice(2);
export const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
export const root = process.env.ROOT ?? 'out/web';
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', json: 'application/json', opus: 'audio/ogg', ogg: 'audio/ogg', mp4: 'video/mp4', webmanifest: 'application/manifest+json' };

/** Serve the built game; `sent` keeps every file sent and its bytes. `mbps`: the whole server held to that speed, shared by every
 *  request at once (the page's and the offline worker's alike: the browser's own line emulation holds the page's fetches only, so a
 *  worker installing would race ahead of it). */
export function serve({ mbps = 0, gzip = false } = {}) {
  // (`gzip`: text sent compressed, as the game's host sends it)
  const zipped = new Map();
  const sent = [];
  // (the shared line: each open reply is given its share of the bytes a 20 ms beat allows)
  const open = [];
  if (mbps) setInterval(() => {
    let budget = (mbps * 1e6) / 8 / 50;
    const share = Math.max(1024, Math.ceil(budget / Math.max(1, open.length)));
    for (const o of [...open]) {
      if (budget <= 0) break;
      const n = Math.min(share, o.body.length - o.at, budget);
      o.r.write(o.body.subarray(o.at, o.at + n));
      o.at += n;
      budget -= n;
      if (o.at >= o.body.length) { o.r.end(); open.splice(open.indexOf(o), 1); }
    }
  }, 20).unref();
  const server = createServer((q, r) => {
    let path = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
    if (existsSync(path) && statSync(path).isDirectory()) path += '/index.html';
    if (!existsSync(path)) { r.writeHead(404); r.end(); return; }
    let body = readFileSync(path);
    const zip = gzip && /\.(js|html|css|json|webmanifest)$/.test(path) && /gzip/.test(q.headers['accept-encoding'] ?? '');
    if (zip) { if (!zipped.has(path)) zipped.set(path, gzipSync(body)); body = zipped.get(path); }
    sent.push({ path: path.slice(root.length + 1), bytes: body.length });
    r.writeHead(200, { 'content-type': types[path.split('.').pop()] || 'application/octet-stream', 'content-length': body.length, ...(zip ? { 'content-encoding': 'gzip' } : {}) });
    if (!mbps) return r.end(body);
    const o = { r, body, at: 0 };
    open.push(o);
    r.on('close', () => { const i = open.indexOf(o); if (i >= 0) open.splice(i, 1); });
  }).listen(0);
  return { server, sent, port: () => server.address().port };
}

export async function launch() {
  const pinned = chromiumPath();
  return chromium.launch({ ...(pinned ? { executablePath: pinned } : {}), args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
}

/** A mid-game save, settled (every tutorial read, the gates standing, a king chosen). */
export function save() {
  const s = midSave();
  return { ...s, ...settled(s) };
}

/** A phone's page (393x852 at two device pixels), with a save (or none: a new player's). The service worker is blocked, so each load is a first visit's. */
export async function phone(browser, { withSave = true, extra = {}, worker = false } = {}) {
  // (`worker`: the offline worker let in, as on a real first visit; without it each load is the page's own fetches alone)
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: worker ? 'allow' : 'block' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.addInitScript(([s, extra]) => {
    // (the browser's own long tasks, kept from the first moment)
    window.__long = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push({ at: Math.round(e.startTime), ms: Math.round(e.duration) }); }).observe({ type: 'longtask', buffered: true }); } catch { /* none */ }
    if (sessionStorage.getItem('fs-set')) return;
    sessionStorage.setItem('fs-set', '1');
    localStorage.clear();
    if (s) {
      localStorage.setItem('legends.meta', JSON.stringify(Object.assign(s, extra)));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
    }
  }, [withSave ? save() : null, extra]);
  const cdp = await context.newCDPSession(page);
  return { context, page, cdp, errors };
}

export const mid = (a) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0);
export const MB = (n) => +(n / 1048576).toFixed(1);
