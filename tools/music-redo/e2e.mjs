// MUSIC-REDO: the game plays the tracks that have landed in place of the old ones (docs/notes/music-redo.md). After `npm run web`:
//
//   node tools/music-redo/e2e.mjs
//
// Opens the built game at its camp, taps to start the sound (the page starts its audio on the first tap), rings the victory sting
// through the page's own hook, and watches which music files it fetches: every old id a landed track replaces must be fetched from
// audio/redo/ and never from its old file; an id still to land from its old file. Prints the engine's state. Fails on a page error.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const ROOT = process.env.ROOT ?? 'out/web';
const redo = JSON.parse(/REDO_MANIFEST: Record<string, RedoEntry> = (\{[\s\S]*?\});\s*$/m.exec(readFileSync('src/render/redoManifest.ts', 'utf8'))?.[1] ?? '{}');
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', css: 'text/css', opus: 'audio/ogg' };
const srv = createServer((q, r) => {
  const p = `${ROOT}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(0);
await new Promise((ok) => srv.once('listening', ok));
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 393, height: 852 } });
let errors = 0;
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
const fetched = new Set();
page.on('request', (q) => { const m = /\/audio\/(.+\.opus)/.exec(q.url()); if (m) fetched.add(m[1]); });
const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
await page.goto(`http://localhost:${srv.address().port}/?x=1`);
await page.evaluate((party) => {
  localStorage.clear();
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false }));
  localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 100, unlocked: party, party, xp: {}, armies: {}, bestStage: 2, opened: ['castle'], tutorials: ['decree'] }));
}, PARTY);
await page.goto(`http://localhost:${srv.address().port}/`);
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
await page.waitForTimeout(1500);
await page.mouse.click(196, 300);
await page.waitForTimeout(4000);
await page.evaluate(() => window.__audioApi?.playSting('victory'));
await page.waitForTimeout(3000);
const state = await page.evaluate(() => JSON.stringify(window.__audioDebug?.() ?? null));
console.log('fetched:', [...fetched].sort().join(', '));
console.log('engine:', state.slice(0, 400));
const landedFor = Object.fromEntries(Object.values(redo).flatMap((e) => e.replaces.map((id) => [id, e.file])));
for (const [id, file] of [['camp', 'camp.opus'], ['victory', 'victory.opus']]) {
  if (landedFor[id]) {
    check(fetched.has(landedFor[id]), `${id}: the new ${landedFor[id]} is played`);
    check(!fetched.has(file), `${id}: the old ${file} is not fetched`);
  } else check(fetched.has(file), `${id}: no new track yet: the old ${file} plays`);
}
await browser.close();
srv.close();
console.log(errors || bad ? `${errors} page errors, ${bad} checks failed` : 'all checks passed');
process.exit(errors || bad ? 1 : 0);
