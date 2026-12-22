// SHADOW-SCENES: a film played through a frame at a time and written as a clip (this machine draws too slowly to film it live, so the
// player's own clock is stepped a thirtieth of a second at a time and each frame is taken): needs ffmpeg.
// Its sound is laid under it after (`mix.py`): the scene's music and every cue at the moment the player called for it.
//   node tools/shadow-scenes/clip.mjs [web dir] [out dir] [--only=quest] [--w=360] [--dpr=2] [--calm]
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { arg, begin, has, launch, open, serve, six } from './lib.mjs';
const [root = 'out/web', out = 'out/shadow-scenes/clips'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const w = Number(arg('w', 360));
const port = Number(arg('port', 8862));
const films = six();
const only = arg('only', Object.keys(films).join(',')).split(',');
mkdirSync(out, { recursive: true });
const srv = await serve(root, port);
const browser = await launch();
for (const id of only) {
  const page = await open(browser, port, w, { deviceScaleFactor: Number(arg('dpr', 2)), reducedMotion: has('calm') ? 'reduce' : 'no-preference' });
  // the page's clock in the tool's hand: frames asked for are run only when it steps
  await page.evaluate(() => {
    const real = requestAnimationFrame.bind(window);
    let now = performance.now();
    let queue = [];
    window.__hold = () => {
      performance.now = () => now;
      window.requestAnimationFrame = (f) => queue.push(f);
      window.__step = (ms) => new Promise((ok) => {
        now += ms;
        const q = queue;
        queue = [];
        for (const f of q) f(now);
        real(() => ok(window.__over));
      });
    };
  });
  await page.evaluate(() => window.__hold());
  await page.evaluate(() => (window.__cueLog = []));
  await begin(page, films[id].play);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-movflags', '+faststart', `${out}/${id}-silent.mp4`]);
  const t0 = Date.now();
  let n = 0;
  for (let over = null; !over && n < 30 * 90; ) {
    over = await page.evaluate(() => window.__step(1000 / 30));
    const ready = n > 0 || (await page.evaluate(() => window.__game.scenes.run?.clock > 0));
    if (!ready) { await page.waitForTimeout(15); if (Date.now() - t0 > 40000) break; continue; }
    const shot = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(shot)) await new Promise((ok) => ff.stdin.once('drain', ok));
    n++;
  }
  ff.stdin.end();
  await new Promise((ok) => ff.on('close', ok));
  // the cues with no recording are the synth's: each rendered once by the page
  const cues = await page.evaluate(() => window.__cueLog);
  mkdirSync('out/shadow-scenes/cues', { recursive: true });
  for (const c of new Set(cues.map(([n]) => n))) {
    if (existsSync(`src/sfx/cues/${c}-1.opus`) || existsSync(`out/shadow-scenes/cues/${c}.f32`)) continue;
    const b64 = await page.evaluate(async (c) => { const b = await window.__audioApi.renderCue(c); const u = new Uint8Array(b.getChannelData(0).buffer); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, c);
    writeFileSync(`out/shadow-scenes/cues/${c}.f32`, Buffer.from(b64, 'base64'));
  }
  writeFileSync(`${out}/${id}.json`, JSON.stringify({ cues, music: films[id].play.music ?? 'boss', s: n / 30 }));
  const file = `${out}/${id}-${w}${has('calm') ? '-calm' : ''}.mp4`;
  execFileSync('python3', ['tools/shadow-scenes/mix.py', `${out}/${id}.json`, `${out}/${id}-silent.mp4`, file], { stdio: 'inherit' });
  rmSync(`${out}/${id}-silent.mp4`);
  rmSync(`${out}/${id}.json`);
  console.log(id, `${(n / 30).toFixed(1)} s`, `${((Date.now() - t0) / 1000).toFixed(0)} s to film`, page.faults.join(' | '));
  await page.context().close();
}
await browser.close();
srv.close();
