// INTRO-ROLLCALL: renders the film's frames. Serves the repo, opens film.html in the installed Chromium, steps `draw(g)`
// and writes each frame as a PNG.
//   node tools/intro-rollcall/render.mjs [--from 0] [--to 570] [--out out/intro-rollcall/frames]
import { createServer } from 'node:http';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const out = arg('--out', 'out/intro-rollcall/frames');
mkdirSync(out, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', json: 'application/json', woff2: 'font/woff2' };
const server = createServer((q, r) => {
  const file = decodeURIComponent(q.url.split('?')[0].slice(1));
  if (!existsSync(file)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(file));
}).listen(0);
await new Promise((res) => server.once('listening', res));
const port = server.address().port;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => { console.error('page error:', e.message); process.exitCode = 1; });
page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
await page.goto(`http://localhost:${port}/tools/intro-rollcall/film.html`);
await page.evaluate(() => window.ready);
const total = await page.evaluate(() => window.FRAMES);
const from = Number(arg('--from', 0)), to = Math.min(total, Number(arg('--to', total)));
for (let g = from; g < to; g++) {
  const url = await page.evaluate((n) => { window.draw(n); return document.getElementById('c').toDataURL('image/png'); }, g);
  writeFileSync(`${out}/f${String(g).padStart(4, '0')}.png`, Buffer.from(url.slice(22), 'base64'));
}
console.log(`frames ${from} to ${to - 1} of ${total} in ${out}`);
await browser.close();
server.close();
