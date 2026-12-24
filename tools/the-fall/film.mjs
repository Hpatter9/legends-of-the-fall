// THE FALL (docs/notes/the-fall.md): the whole play filmed, picture and sound, at the game's true speed, by a hand that does what the marks say (a
// pale dot is the finger), and its ten moments kept as stills. The page's whole clock is ours, as EIDOLON-RESTAGE's film tool's is
// (`tools/eidolon-restage/film.mjs`, where the how of it is told), so each frame is whole however slow the machine.
//   npm run web && node tools/the-fall/film.mjs --out <file.mp4> --stills <dir> [--size 393x852] [--fps 20] [--most 260]
import { createRequire } from 'node:module';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { serve } from '../hero-field/lib.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const [W, H] = opt('--size', '393x852').split('x').map(Number);
const FPS = Number(opt('--fps', 20)), MOST = Number(opt('--most', 260)), OUT = opt('--out', 'out/the-fall.mp4'), STILLS = opt('--stills', 'out/the-fall');
mkdirSync(STILLS, { recursive: true });
const srv = serve();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' });
const page = await ctx.newPage();
let errors = 0;
page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.stack ?? e.message); });
await page.clock.install({ time: new Date('2026-06-01T12:00:00') });
await page.addInitScript((SECS) => {
  let z = 0x2545f491;
  Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
  const real = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { return window.__ours ? Promise.resolve() : real.call(this); };
  const OAC = window.OfflineAudioContext;
  window.__snd = null;
  window.AudioContext = function () {
    const c = new OAC(2, 48000 * SECS, 48000);
    const born = performance.now();
    Object.defineProperties(c, { currentTime: { get: () => (performance.now() - born) / 1000 }, state: { get: () => 'running' }, baseLatency: { value: 0 }, outputLatency: { value: 0 } });
    c.resume = c.suspend = c.close = () => Promise.resolve();
    window.__snd = { c, born };
    return c;
  };
  AudioNode.prototype.disconnect = function () {};
}, MOST + 90);
await page.goto(`http://localhost:${srv.address().port}/?fall=1`, { timeout: 240000 });
await page.locator('#titleBeat button').last().click({ timeout: 240000 });
while (!(await page.evaluate(() => !!document.querySelector('.fallRoot')))) {
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^Skip/.test(b.textContent ?? '') && !b.classList.contains('fallSkip'))?.click());
  await page.waitForTimeout(150);
}
await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 300);
await page.evaluate(() => {
  window.__ours = true;
  const seen = new Map();
  window.__game.watchLoop = () => {};
  window.__css = (ms) => {
    for (const a of new Set([...seen.keys(), ...document.getAnimations()])) {
      if (!a.effect?.target?.isConnected || a.playState === 'idle') { seen.delete(a); continue; }
      if (a.effect.target.closest?.('.ecLayer.stop')) { if (a.playbackRate !== 0) a.playbackRate = 0; continue; }
      const at = seen.has(a) ? seen.get(a) + ms : 0;
      seen.set(a, at);
      const end = a.effect.getComputedTiming().endTime;
      if (at >= end && (a.constructor.name === 'CSSTransition' || a.constructor === Animation)) { a.playbackRate = 1; a.finish(); seen.delete(a); continue; }
      if (a.playbackRate !== 0) a.playbackRate = 0;
      a.currentTime = at;
    }
  };
  const dot = document.createElement('div');
  dot.id = 'finger';
  dot.style.cssText = 'position:fixed;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:#ffffff66;border:2px solid #ffffffcc;z-index:99999;pointer-events:none;display:none';
  document.body.append(dot);
});
let owed = 0;
const tick = async (ms) => { owed += ms; const whole = Math.floor(owed); owed -= whole; for (let left = whole; left > 0; left -= 17) await page.clock.runFor(Math.min(17, left)); await page.evaluate((m) => window.__css(m), whole); };
const from = await page.evaluate(() => (window.__snd ? performance.now() - window.__snd.born : -1));
mkdirSync(OUT.replace(/[^/]*$/, '') || '.', { recursive: true });
const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=590:-2', '-c:v', 'libx264', '-preset', 'slow', '-crf', opt('--crf', '28'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${OUT}.v.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
const enc = new Promise((ok) => ff.on('close', ok));

/** An Eidolon's film set to the call's clock by hand. */
const callFilm = async () => {
  const at = await page.evaluate(async () => {
    const p = window.__game.eid.p, v = document.querySelector('.ecFilm:not([data-gone])');
    if (!v || !p) return null;
    if (v.readyState < 2) await new Promise((ok) => { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', ok, { once: true }); });
    if (p.t < p.m.EXIT) { v.style.visibility = 'hidden'; return null; }
    const at = Math.min(v.duration - 0.02, Math.max(0, (p.t - p.m.EXIT) / 1000));
    if (Math.abs(v.currentTime - at) < 0.004) return null;
    window.__sought = false;
    v.addEventListener('seeked', () => (window.__sought = true), { once: true });
    v.currentTime = at;
    return at;
  });
  for (let i = 1; at !== null && i <= 400; i++) {
    if (await page.evaluate(() => window.__sought || !document.querySelector('.ecFilm:not([data-gone])'))) break;
    if (i % 100 === 0) await page.evaluate((x) => { const v = document.querySelector('.ecFilm:not([data-gone])'); if (v) v.currentTime = x + 0.001; }, at);
    await new Promise((ok) => setTimeout(ok, 10));
  }
};
const look = () => page.evaluate(() => {
  const g = window.__game, b = g.b;
  const mid = (e) => { const x = e?.getBoundingClientRect(); return x && x.width ? { x: x.left + x.width / 2, y: x.top + x.height / 2 } : null; };
  const marked = !!document.querySelector('.fallRoot.marked');
  const say = marked ? document.querySelector('.fallSay').textContent : '';
  let to = null;
  if (/^Drag|^All of/.test(say)) { const c = g.coachSpot(); to = c && { x: c.x + c.w / 2, y: c.y + c.h / 2 }; }
  if (/^Two/.test(say)) { const on = b.units.find((u) => u.def === 'samurai' && u.side === 'hero'); const c = on && g.coachBox(g.spriteBox(on.id)); to = c && { x: c.x + c.w / 2, y: c.y + c.h * 0.6 }; }
  const s = b.fall;
  const ready = s?.risen !== undefined ? mid([...document.querySelectorAll('#fightHud .fhRow.ready .fhPic, #fightHud .fhRow.full .fhPic')][0]) : null;
  return { stage: g.run.stage, phase: b.phase, t: b.t, say, at: marked ? mid(document.querySelector('.fallRing')) : null, to, ready, risen: s?.risen, lives: b.lives?.left, up: b.units.filter((u) => u.alive && u.side === 'hero' && u.owner === undefined).length, playing: g.eid.playing, ult: g.ultm.queue.current?.name ?? '', intro: !!g.intro?.started, introT: g.intro?.t ?? 0, eclock: g.eid.p?.t ?? 0, dark: document.querySelector('.fallWords.on')?.textContent ?? (document.querySelector('.fallName.on') ? 'name' : ''), king: !!document.querySelector('#kingPick') && !document.querySelector('.fallDark:not(.off)'), fall: !!g.fall };
});
const finger = (p) => page.evaluate((p) => { const d = document.getElementById('finger'); d.style.display = p ? 'block' : 'none'; if (p) { d.style.left = `${p.x}px`; d.style.top = `${p.y}px`; } }, p);

const taken = new Set();
let stillNo = 0;
const still = async (name, when) => {
  if (taken.has(name) || !when) return;
  taken.add(name);
  await page.screenshot({ path: `${STILLS}/${String(++stillNo).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 90 });
};
let gesture = null, key = '', since = 0, last = -9999, n = 0, done = -1, seenUp = 5, note = '';
const MS = 1000 / FPS;
const since0 = Date.now();
for (let t = 0; t < MOST * 1000 && (done < 0 || t - done < 3000); t += MS) {
  await tick(MS);
  await callFilm();
  const v = await look();
  const k = `${v.stage}:${v.say}`;
  if (k !== key) { key = k; since = t; }
  const sum = `w${v.stage} ${v.phase} ${v.say || v.dark || (v.playing ? 'call' : v.ult)}`;
  if (sum !== note) { note = sum; console.log(`${(t / 1000).toFixed(1)} s`, sum, `fight ${(v.t / 1000).toFixed(1)}`, 'up', v.up, 'lives', v.lives ?? '-', `(${((Date.now() - since0) / 60000).toFixed(1)} min)`); }
  const said = (re) => page.evaluate((re) => new RegExp(re).test(document.querySelector('.fallLine')?.textContent ?? '') && Number(getComputedStyle(document.querySelector('.fallLine')).opacity) > 0.95, re);
  await still('the-bench', v.stage === 1 && /^Drag/.test(v.say) && t - since > 700);
  await still('a-handsome-win', v.stage === 1 && v.phase === 'fight' && v.t > 6500);
  await still('they-have-found-the-gate', v.stage === 2 && v.phase === 'deploy' && await page.evaluate(() => (window.__game.destinationReveal?.left ?? 9999) < 900));
  await still('the-storm-is-ready', v.stage === 2 && /^The storm/.test(v.say) && t - since > 400);
  await still('the-meteor', v.stage === 2 && /^Now tap/.test(v.say) && t - since > 250);
  await still('the-lich-king', v.stage === 3 && v.intro && v.introT > 4600);
  await still('aurelan', v.stage === 3 && v.playing && v.eclock > 6500);
  await still('they-get-up', v.risen !== undefined && await said('getting up'));
  await still('one-stands-alone', v.up === 1 && await said('alone'));
  await still('the-king-is-taken', v.up === 0 && v.t > 0 && await page.evaluate(() => { const g = window.__game; return g.b.fall?.taken !== undefined && g.b.t - g.b.fall.taken > 3000; }));
  await still('one-keep', v.dark.startsWith('One keep') && await page.evaluate(() => Number(getComputedStyle(document.querySelector('.fallWords')).opacity) > 0.95));
  // (the hand)
  if (gesture) {
    const g = gesture;
    g.i++;
    if (g.to) {
      const f = Math.min(1, g.i / g.n), e = f * f * (3 - 2 * f), p = { x: g.at.x + (g.to.x - g.at.x) * e, y: g.at.y + (g.to.y - g.at.y) * e };
      await page.mouse.move(p.x, p.y);
      await finger(p);
      if (g.i >= g.n + 2) { await page.mouse.up(); await finger(null); gesture = null; last = t; }
    } else if (g.i === 2) await page.mouse.up();
    else if (g.i >= 5) { await finger(null); gesture = null; last = t; }
  } else if (v.at && t - since > 1000 && t - last > (/^All of/.test(v.say) ? 250 : 900)) {
    if (/^Drag|^All of|^Two/.test(v.say) ? v.to : true) {
      gesture = { at: v.at, to: v.to, i: 0, n: Math.round(FPS * 0.55) };
      await page.mouse.move(v.at.x, v.at.y);
      await page.mouse.down();
      await finger(v.at);
    }
  } else if (v.risen !== undefined && v.phase === 'fight' && v.ready && t - last > 2500 && v.t - v.risen > 3000) {
    gesture = { at: v.ready, i: 0 };
    await page.mouse.move(v.ready.x, v.ready.y);
    await page.mouse.down();
    await finger(v.ready);
  }
  const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
  if (!ff.stdin.write(buf)) await new Promise((ok) => ff.stdin.once('drain', ok));
  n++;
  if (done < 0 && v.king && !v.fall) done = t;
}
ff.stdin.end();
await enc;
const pcm = await page.evaluate(async () => {
  const s = window.__snd;
  if (!s) return null;
  const b = await OfflineAudioContext.prototype.startRendering.call(s.c);
  const out = new Int16Array(b.length * 2);
  const l = b.getChannelData(0), r = b.getChannelData(1);
  for (let i = 0; i < b.length; i++) { out[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; out[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; }
  window.__pcm = new Uint8Array(out.buffer);
  return window.__pcm.length;
});
if (pcm && from >= 0) {
  const parts = [];
  for (let i = 0; i < pcm; i += 6e6) parts.push(Buffer.from(await page.evaluate((i) => { const u = window.__pcm.subarray(i, i + 6e6); let s = ''; for (let j = 0; j < u.length; j += 32768) s += String.fromCharCode.apply(null, u.subarray(j, j + 32768)); return btoa(s); }, i), 'base64'));
  writeFileSync(`${OUT}.pcm`, Buffer.concat(parts));
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', `${OUT}.v.mp4`, '-f', 's16le', '-ar', '48000', '-ac', '2', '-ss', (from / 1000).toFixed(3), '-i', `${OUT}.pcm`, '-t', (n / FPS).toFixed(3), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
  rmSync(`${OUT}.pcm`);
  rmSync(`${OUT}.v.mp4`);
} else console.log('NO SOUND was made');
console.log(done < 0 ? 'NEVER ENDED' : `ended at ${(done / 1000).toFixed(0)} s`, n, 'frames; stills', stillNo, '; page errors', errors);
await browser.close();
srv.close();
