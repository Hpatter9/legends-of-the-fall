// EIDOLON-SHADOW: renders a film's frames, as the intro's stepper does (`tools/intro-shadow/render.mjs`): serves this folder to the installed
// Chromium, steps `film.html` a frame at a time and pipes each to ffmpeg.
//   node tools/eidolon-shadow/render.mjs --film askel-prologue [--from 4] [--to 8] [--out x.mp4] | --still 1,2.5,4 --sheet x.jpg [--cols 6] [--w 240] [--phone: what the tallest phone shows of it]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]); const file = url.startsWith('/fonts/') ? path.join(ROOT, 'node_modules/@fontsource', url.slice(7)) : path.join(HERE, url);
  try { const b = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(b); } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, r));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
let bad = '';
page.on('console', (m) => { if (!/404/.test(m.text()) && m.type() === 'error') console.log('[page]', m.text()); });
page.on('pageerror', (e) => { bad = e.message; console.error('[page error]', e.message); });
const film = arg('film');
await page.goto(`http://localhost:${server.address().port}${arg('page', '/film.html')}?film=${film}`);
await page.waitForFunction('window.ready === true', null, { timeout: 60000 }).catch(() => { console.error('not ready', bad); process.exit(1); });
const { fps, total } = await page.evaluate('({ fps: FILM.fps, total: FILM.total })');
const grab = async (t) => Buffer.from((await page.evaluate((tt) => window.FILM.frame(tt), t)).split(',')[1], 'base64');
const stills = arg('still');
if (arg('pieces')) { // (--pieces out.png: the sheet of pieces a film's landing is drawn with, where its module makes one)
  const b64 = await page.evaluate(async (m) => { const b = await (await import(`./${m}.js`)).default.pieces(); return await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(b); }); }, film.split('-')[0]); writeFileSync(path.resolve(arg('pieces')), Buffer.from(b64, 'base64'));
} else if (stills) {
  const dir = path.join(HERE, 'work', `stills-${film}-${process.pid}`); mkdirSync(dir, { recursive: true });
  const [a, b, n] = stills.includes(':') ? stills.split(':').map(Number) : []; const ts = n ? Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1)) : stills.split(',').map(Number); let i = 0;
  for (const s of ts) writeFileSync(path.join(dir, `${String(i++).padStart(3, '0')}.png`), await grab(Math.min(s, total - 0.04)));
  const cols = Math.min(ts.length, +arg('cols', 6)); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(dir, '%03d.png'), '-vf', `${process.argv.includes('--phone') ? 'crop=576:1280,' : ''}scale=${arg('w', 330)}:-1,tile=${cols}x${Math.ceil(ts.length / cols)}:padding=6`, '-frames:v', '1', '-q:v', '3', arg('sheet', path.join(HERE, 'work', `${film}.jpg`))]);
  rmSync(dir, { recursive: true });
} else {
  const n0 = Math.round(+arg('from', 0) * fps), n1 = Math.round(+arg('to', total) * fps);
  const step = +arg('step', 1);   // (--step 2: every other frame, for a rough cut)
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps / step), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', '-pix_fmt', 'yuv420p', path.resolve(arg('out'))], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let n = n0; n < n1; n += step) if (!ff.stdin.write(await grab(n / fps))) await new Promise((r) => ff.stdin.once('drain', r));
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
}
await browser.close(); server.close(); if (bad) process.exitCode = 1;
