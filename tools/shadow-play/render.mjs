// SHADOW-PLAY: draws a film's frames. Serves the film's folder (and the kit as /kit/) to the installed Chromium, steps its page a frame at a
// time (nothing in it reads a clock) and pipes each frame to ffmpeg. make.py calls it; by hand:
//   node tools/shadow-play/render.mjs films/orcs-warlord [--from 3] [--to 6] [--out x.mp4] [--step 5] [--crf 10] [--still 4.2,7.5]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire('/opt/node-tools/')('playwright')); }
const KIT = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(KIT, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const HERE = existsSync(path.join(KIT, process.argv[2])) ? path.join(KIT, process.argv[2]) : path.resolve(process.argv[2]);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let file = url.startsWith('/fonts/') ? path.join(ROOT, 'node_modules/@fontsource', url.slice(7)) : url.startsWith('/kit/') ? path.join(KIT, url.slice(5)) : path.join(HERE, url);
  if (url === '/film.html' && !existsSync(file)) file = path.join(KIT, 'film.html');
  try { const b = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(b); } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, r));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('console', (m) => !/GL Driver/.test(m.text()) && console.log('[page]', m.text()));
page.on('pageerror', (e) => { console.error('[page error]', e.message, (e.stack ?? '').split('\n')[1] ?? ''); process.exit(1); });
await page.goto(`http://localhost:${server.address().port}/film.html`);
await page.waitForFunction('window.ready === true', null, { timeout: 60000 }).catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1); });
const { fps, total } = await page.evaluate('({ fps: FILM.fps, total: FILM.total })');
const grab = async (t) => Buffer.from((await page.evaluate((tt) => window.FILM.frame(tt), t)).split(',')[1], 'base64');
const stills = arg('still');
if (stills) { const dir = path.join(HERE, 'work', 'stills'); mkdirSync(dir, { recursive: true }); for (const s of stills.split(',')) writeFileSync(path.join(dir, `t${(+s).toFixed(2)}.png`), await grab(+s)); }
else {
  const from = +arg('from', 0), to = Math.min(+arg('to', total), total), out = path.resolve(arg('out', path.join(HERE, 'work', 'video.mp4'))), step = +arg('step', 1);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps / step), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', arg('crf', '9'), '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n0 = Math.round(from * fps), n1 = Math.round(to * fps), began = Date.now();
  for (let n = n0; n < n1; n += step) { if (!ff.stdin.write(await grab(n / fps))) await new Promise((r) => ff.stdin.once('drain', r)); if ((n - n0) % 60 === 59) console.log(`${n - n0 + 1}/${n1 - n0} frames, ${((Date.now() - began) / 1000).toFixed(0)} s`); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
}
await browser.close(); server.close();
