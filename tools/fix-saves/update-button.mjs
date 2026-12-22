// SAVE-FORMAT (docs/notes/fix-saves.md): the Update button of the card for a newer version's save, in a real browser with the real service
// worker: one version installed, a keep from a later one in the storage, the next version put on the server, the button pressed: the page
// must come back on that version, the keep as it was.
//
//   npm run web && node tools/fix-saves/update-button.mjs      (ROOT=<folder>)
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { launch, midSave } from './lib.mjs';

const ROOT = process.env.ROOT || 'out/web';
const hash = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 16);
// (the next version: the same game with the card's title changed, and the worker's list to match)
const TITLE = 'This save is from a newer version';
const game = readFileSync(`${ROOT}/game.js`);
const text = game.toString('utf8');
if (!text.includes(TITLE)) throw new Error('the card is not in this build');
const next = Buffer.from(text.split(TITLE).join('The next version is here'), 'utf8');
const sw = readFileSync(`${ROOT}/sw.js`, 'utf8');
if (!sw.includes(hash(game))) throw new Error('the worker does not list game.js by its hash');
const version = sw.match(/\d+\.\d+\.\d+ · \w+/)[0];
const swNext = sw.split(hash(game)).join(hash(next)).split(version).join(`${version}-next`);
let later = false;
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', webmanifest: 'application/manifest+json', opus: 'audio/ogg', mp4: 'video/mp4' };
const server = createServer((q, r) => {
  const f = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html';
  const type = { 'content-type': types[f.split('.').pop()] ?? 'application/octet-stream' };
  if (later && (f === 'game.js' || f === 'sw.js')) return r.writeHead(200, type), r.end(f === 'sw.js' ? swNext : next);
  const p = `${ROOT}/${f}`;
  if (!existsSync(p) || statSync(p).isDirectory()) return r.writeHead(404), r.end();
  r.writeHead(200, type);
  createReadStream(p).pipe(r);
}).listen(0);
await new Promise((ok) => server.once('listening', ok));
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
const context = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const fail = async (why) => { console.log(`FAIL ${why}`); await page.screenshot({ path: 'out/fix-saves/update-button.png' }).catch(() => {}); process.exit(1); };
await page.goto(`${base}CREDITS-none`).catch(() => {});
const keep = JSON.stringify({ ...midSave(), format: 99, futureField: 1 });
await page.evaluate((k) => localStorage.setItem('legends.meta', k), keep);
const title = () => page.waitForFunction(() => document.querySelector('#newerSave .omTitle')?.textContent, null, { timeout: 60000 }).then((h) => h.jsonValue(), () => null);
await page.goto(base);
if ((await title()) !== TITLE) await fail('the card did not come up');
// (the first version's worker in charge)
await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 90000 }).catch(() => fail('no worker took charge'));
await page.reload();
await title();
const line = () => page.evaluate(() => document.querySelector('#newerSave .omNote, #newerSave [role=status]')?.textContent);
await page.click('#newerSave .omPrimary');
await page.waitForFunction(() => /No newer version/.test(document.querySelector('#newerSave [role=status]')?.textContent ?? ''), null, { timeout: 30000 }).catch(async () => fail(`with nothing newer, the line reads "${await line()}"`));
console.log('PASS with nothing newer on the server it says so');
later = true;
const t0 = Date.now();
await page.click('#newerSave .omPrimary');
await page.waitForFunction(() => document.querySelector('#newerSave .omTitle')?.textContent === 'The next version is here', null, { timeout: 90000 }).catch(async () => fail(`the page did not come back on the next version ("${await line()}")`));
console.log(`PASS Update brought the next version in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if ((await page.evaluate(() => localStorage.getItem('legends.meta'))) !== keep) await fail('the keep was changed');
console.log('PASS the keep is byte for byte as it was');
await browser.close();
server.close();
process.exit(0);
