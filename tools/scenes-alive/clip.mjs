// SCENES-ALIVE: a painted film filmed as it plays in the game, upright, with its loops and with its stills (docs/notes/scenes-alive.md).
//   node tools/scenes-alive/clip.mjs [web dir] [out dir] [--films=quest:kbWitchWinter,questAfter:kbWitchWinter] [--width=393] [--still]
// Writes <out>/<name>-<alive|still>-<width>.webm (the page as recorded) and .mp4 (H.264), where <name> is the films joined. `--still`
// films it as it was: every loop file refused, so each panel keeps its painting. A tap goes on every few seconds, as a player reads.
// Checks as it goes: no page error, and (unless --still) that a loop played: a land's video showing, or a figure's canvas drawn.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 8853);
const [root = 'out/web', out = 'docs/samples/scenes-alive'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const arg = (k) => process.argv.filter((a) => a.startsWith(`--${k}=`)).map((a) => a.slice(k.length + 3))[0];
const films = (arg('films') ?? 'quest:kbWitchWinter,questAfter:kbWitchWinter').split(',');
const w = Number(arg('width') ?? 393);
const H = { 393: 852, 360: 780, 412: 915 };
const h = H[w] ?? 852;
const still = process.argv.includes('--still');
const TAP_MS = Number(arg('tap') ?? 3600);
mkdirSync(out, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', opus: 'audio/ogg', css: 'text/css', mp4: 'video/mp4' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, recordVideo: { dir: `${out}/.rec`, size: { width: w, height: h } } });
if (still) await ctx.route('**/cine-alive/**', (r) => r.abort());
const page = await ctx.newPage();
const born = Date.now();
let problems = 0;
page.on('pageerror', (e) => (problems++, console.log('PAGE ERROR', e.message)));
await page.goto(`http://localhost:${PORT}/?seed=7&nocool`);
await page.evaluate(() => localStorage.setItem('lotf-tips-off', '1'));
await page.waitForFunction(() => window.__game, null, { timeout: 90000 });
await page.waitForTimeout(1500);
const up = () => page.evaluate(() => !(document.getElementById('cutscene')?.hidden ?? true));
for (let k = 0; k < 20 && (await up()); k++) {
  await page.evaluate(() => document.querySelector('.csSkip')?.click());
  await page.waitForTimeout(400);
}
// (the tutorial's first steps would sit over the films: skipped, as a player may)
await page.evaluate(() => {
  for (const b of document.querySelectorAll('#coachSkip button')) if (/^skip$/i.test(b.textContent.trim())) b.click();
});
const t0 = Date.now();
let alive = 0;
for (const id of films) {
  await page.evaluate((id) => void window.__game.playScene(id), id);
  await page.waitForTimeout(800);
  const played = await page.evaluate(() => document.getElementById('cutscene')?.classList.contains('painted'));
  if (!played) (problems++, console.log(id, 'did not play painted'));
  const box = await page.locator('#cutscene').boundingBox();
  for (let t = 0; t < 60000 && (await up()); t += 400) {
    alive = Math.max(alive, await page.evaluate(() => document.querySelectorAll('#cutscene .pcLoop.on, #cutscene canvas.pcFig').length));
    await page.waitForTimeout(400);
    if (t && t % TAP_MS < 400) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 3);
  }
}
const t1 = Date.now();
if (!still && !alive) (problems++, console.log('no loop played'));
const vid = await page.video().path();
await ctx.close();
await browser.close();
srv.close();
const name = `${films.map((f) => f.replace(/[^\w-]/g, '_')).join('+')}-${still ? 'still' : 'alive'}-${w}`;
renameSync(vid, `${out}/${name}.webm`);
// (cut to the films alone: from the first's start to the last's end)
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', ((t0 - born) / 1000 + 0.3).toFixed(2), '-t', ((t1 - t0) / 1000 - 0.3).toFixed(2), '-i', `${out}/${name}.webm`, '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', '-r', '25', '-movflags', '+faststart', `${out}/${name}.mp4`]);
console.log(name, Math.round((Date.now() - t0) / 1000), 's,', statSync(`${out}/${name}.mp4`).size, 'bytes,', alive, 'loops at most at once');
console.log(problems ? `${problems} problem(s)` : 'no problems');
process.exit(problems ? 1 : 0);
