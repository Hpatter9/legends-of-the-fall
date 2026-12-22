// INTRO-SHADOW: renders the film's frames. Serves this folder to the installed Chromium, steps `film.html` a frame at a time
// (nothing in it reads a clock) and pipes each frame to ffmpeg.
//
//   node tools/intro-shadow/render.mjs [--from 10.5] [--to 22.6] [--out work/film.mp4] [--still 14.2,17.5] [--crf 16]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = createRequire('/opt/node-tools/')('playwright')); }
const KIT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(KIT, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };

// (another shadow play's folder beside this one, `--film witch-shadow`; it finds this folder's modules under /kit/)
const HERE = arg('film') ? path.join(ROOT, 'tools', arg('film')) : KIT;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = url.startsWith('/fonts/') ? path.join(ROOT, 'node_modules/@fontsource', url.slice(7)) : url.startsWith('/kit/') ? path.join(KIT, url.slice(5)) : path.join(HERE, url);
  try { const b = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, r));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
page.on('console', (m) => console.log('[page]', m.text()));
page.on('pageerror', (e) => { console.error('[page error]', e.message); process.exit(1); });
await page.goto(`http://localhost:${server.address().port}/film.html`);
await page.waitForFunction('window.ready === true', null, { timeout: 60000 }).catch((e) => { console.error(e.message.split('\n')[0]); process.exit(1); });
const { fps, total } = await page.evaluate('({ fps: FILM.fps, total: FILM.total })');
const grab = async (t) => Buffer.from((await page.evaluate((tt) => window.FILM.frame(tt), t)).split(',')[1], 'base64');

const stills = arg('still');
if (stills) {
  const dir = path.join(HERE, 'work', 'stills'); mkdirSync(dir, { recursive: true });
  for (const s of stills.split(',')) { writeFileSync(path.join(dir, `t${(+s).toFixed(2)}.png`), await grab(+s)); }
} else {
  const from = +arg('from', 0), to = +arg('to', total), out = path.resolve(arg('out', path.join(HERE, 'work', 'video.mp4')));
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps / +arg('step', 1)), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', arg('crf', '10'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n0 = Math.round(from * fps), n1 = Math.round(to * fps); const began = Date.now();
  const step = +arg('step', 1);
  for (let n = n0; n < n1; n += step) {
    if (!ff.stdin.write(await grab(n / fps))) await new Promise((r) => ff.stdin.once('drain', r));
    if ((n - n0) % 60 === 59) console.log(`${n - n0 + 1}/${n1 - n0} frames, ${((Date.now() - began) / 1000).toFixed(0)} s`);
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  console.log('wrote', out);
}
await browser.close(); server.close();
