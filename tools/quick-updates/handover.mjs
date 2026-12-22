// QUICK-UPDATES: the moment a new version takes over, hammered. A tiny site served with the game's own worker (`src/serviceWorker.js`) in a
// real browser: the page of the version before asks for its own files without a pause while the new version installs and takes over, the
// server no longer having any of them (each answer read to its end: one left unread keeps the worker busy, and any worker, the simplest
// too, is then never retired and the next page never opens). Every answer must be the file. About ten seconds.
//   node tools/quick-updates/handover.mjs [rounds]
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { chromiumPath } from '../lib/browser.mjs';
const { chromium } = createRequire(existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/' : import.meta.url)('playwright');
const ROUNDS = Number(process.argv[2] ?? 4);
/** The wait between one loop's requests (ms): 0 is a flood no page makes, under which a browser holds a takeover off for good. */
/** `ASK=0`: the new version is never asked, and each page is opened again with it waiting: then only the opening is checked. */
const ASK = process.env.ASK !== '0';
const PACE = Number(process.env.PACE ?? 15);
const PORT = Number(process.env.PORT ?? 8761);
const SW = readFileSync(process.env.SW ?? 'src/serviceWorker.js', 'utf8');
const N = 60;
const site = (v) => { const f = { '.': `<!doctype html><title>${v}</title>`, 'index.html': `<!doctype html><title>${v}</title>`, 'game.js': `// ${v}` }; for (let i = 0; i < N; i++) f[`art/p${i}-V${v}.webp`] = `picture ${i}`; return f; };
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const worker = (v) => { const f = site(v); const k = Object.keys(f); return SW.replace("'__VERSION__'", () => `'v${v}'`).replace('__FILES__', () => JSON.stringify(k)).replace("'__HASHES__'", () => `'${k.map((x) => hash(f[x])).join('')}'`).replace('__SHELL__', () => JSON.stringify(['.', 'index.html', 'game.js'])); };
let v = 1;
const srv = createServer((q, r) => { const name = q.url.split('?')[0].slice(1); const body = name === 'sw.js' ? worker(v) : site(v)[name || '.']; if (body === undefined) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': name.endsWith('.js') ? 'text/javascript' : name.endsWith('.webp') ? 'image/webp' : 'text/html', 'cache-control': 'no-cache' }); r.end(body); }).listen(PORT);
const browser = await chromium.launch({ executablePath: chromiumPath() });
const page = await (await browser.newContext()).newPage();
await page.goto(`http://localhost:${PORT}/`);
await page.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise((ok) => navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true })); reg.active.postMessage({ kind: 'installed' }); });
let bad = 0, asked = 0, slowest = 0, never = 0;
for (let i = 0; i < ROUNDS; i++) {
  // (looked at by hand: waitForFunction takes an async answer's promise for a yes, and the server moved on with the filling half done)
  for (let k = 0; ; k++) {
    if ((await page.evaluate(async () => ((await caches.has('legends-store')) ? (await (await caches.open('legends-store')).keys()).length : 0))) >= N + 2) break;
    if (k > 100) throw new Error('the version before was never whole');
    await page.waitForTimeout(100);
  }
  const t0 = Date.now();
  const opened = await page.goto(`http://localhost:${PORT}/`, { timeout: 15000 }).then(() => true, () => false);
  if (!opened) { console.log(`FAILED: the page did not open after ${Date.now() - t0} ms`); process.exit(1); }
  slowest = Math.max(slowest, Date.now() - t0);
  await page.waitForTimeout(300);
  // (the files of the version this page really is, which a takeover held off may leave behind the server's)
  const old = Object.keys(site(await page.title())).filter((f) => f.startsWith('art/'));
  v++;
  const out = await page.evaluate(async ([old, PACE, ASK]) => {
    const bad = []; let asked = 0, k = 0, on = true, took = 0;
    const t0 = performance.now();
    navigator.serviceWorker.addEventListener('controllerchange', () => (took = performance.now() - t0), { once: true });
    // (as a game's page asks: a second of steady requests, then a rest; and at once again when the new version takes over)
    let rest = false;
    if (ASK) setTimeout(() => (rest = !took), 1000);
    navigator.serviceWorker.addEventListener('controllerchange', () => (rest = false), { once: true });
    const one = async () => { while (on) { if (rest) { await new Promise((ok) => setTimeout(ok, 20)); continue; } const f = old[k++ % old.length]; const at = performance.now() - t0; asked++; const r = await fetch(f).then(async (r) => { await r.arrayBuffer(); return r; }).catch((e) => ({ ok: false, status: e.message })); if (!r.ok) bad.push([f, r.status, Math.round(at)]); if (PACE) await new Promise((ok) => setTimeout(ok, PACE)); } };
    const all = Array.from({ length: 6 }, one);
    const reg = await navigator.serviceWorker.getRegistration();
    await reg.update();
    // (asked to take over as the game's page asks it, every tenth of a second here)
    for (let i = 0; i < (ASK ? 160 : 40) && !took; i++) { if (ASK && reg.waiting) reg.active?.postMessage({ kind: 'handOver' }); await new Promise((ok) => setTimeout(ok, 50)); }
    await new Promise((ok) => setTimeout(ok, 500));
    on = false; await Promise.all(all);
    return { bad, asked, took: Math.round(took) };
  }, [old, PACE, ASK]);
  bad += out.bad.length; asked += out.asked;
  if (ASK && !out.took) never++;
  console.log(`round ${i + 1}: took over at ${out.took} ms; ${out.asked} asked, ${out.bad.length} not given${out.bad.length ? `: ${JSON.stringify(out.bad.slice(0, 4))}` : ''}`);
}
await browser.close(); srv.close();
console.log(`the page opened in ${slowest} ms at the slowest`);
console.log(bad || never ? `FAILED: ${bad} of ${asked} not given, ${never} versions did not take over` : `OK: all ${asked} given through ${ROUNDS} takeovers`);
process.exit(bad || never ? 1 : 0);
