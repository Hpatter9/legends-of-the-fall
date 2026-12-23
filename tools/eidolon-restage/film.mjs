// EIDOLON-RESTAGE's clips (docs/notes/eidolon-restage.md): a call filmed in a real fight, picture and sound, at the game's true speed. The
// page's whole clock is ours (timers, frames, the stylesheet's animations), so each frame is whole however slow the machine, and the
// game's own sound graph is rendered offline on the same clock: what the game would have played, at the moment it would have.
//
//   npm run web && node tools/eidolon-restage/film.mjs --style film|now|own --out <file.mp4>      (own: the Eidolon's own switch, as a player has it)
//     [--stage 14] [--army orcs] [--size 393x852] [--short] [--reduced] [--saver] [--lead 700] [--tail 1500] [--fps 30] [--dpr 2] [--wait 3900]
//     [--no-music: the Music slider at 0]
//     (`QUERY='?seventh=1' ... --pick duchess`: the seventh, while her switch is off: DUCHESS-EIDOLON)
//     (`COST=1 ... --shots <dir>`: the cost of drawing each of those moments, instead of its photograph)
//     [--hurt: the party at half its health and one fallen, before the call (Duchess mends them)]
//     [--skip 600,3000: a tap at those times of the call]
//     [--film <file.mp4>: an Eidolon's landing under a film not chosen yet, its sounds left out]
//     [--shots <dir> --every 200 --from 0 --most 16000]   photographs every so many ms instead (no sound, one device pixel), with the brightness of each
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const has = (k) => args.includes(k);
const STYLE = opt('--style', 'film'), PICK = opt('--pick', 'askel'), ARMY = opt('--army', 'orcs'), STAGE = Number(opt('--stage', 14));
const [W, H] = opt('--size', '393x852').split('x').map(Number);
const SHOTS = opt('--shots', ''), EVERY = Number(opt('--every', 200));
const FPS = Number(opt('--fps', 30)), DPR = Number(opt('--dpr', SHOTS ? 1 : 2));
const LEAD = Number(opt('--lead', SHOTS ? 0 : 700)), TAIL = Number(opt('--tail', 1500)), WAIT = Number(opt('--wait', 3900)), MOST = Number(opt('--most', 16000)), FROM = Number(opt('--from', 0));
const SKIPS = opt('--skip', '').split(',').filter(Boolean).map((at) => ({ at: Number(at), done: false }));
const OUT = opt('--out', 'out/eidolon-restage.mp4');
const root = process.env.ROOT ?? 'out/web';
const TRIAL = opt('--film', ''), TRIAL_MS = TRIAL ? Math.floor((Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=duration', '-of', 'csv=p=0', TRIAL])) * 1000) / 50) * 50 : 0;
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = TRIAL && q.url.endsWith('/trial.mp4') ? TRIAL : `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
});
await new Promise((ok) => srv.listen(0, ok));
const PORT = srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, hasTouch: true, reducedMotion: has('--reduced') ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
const page = await ctx.newPage();
let errors = 0;
page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.stack ?? e.message); });
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !/ReadPixels|willReadFreq|Service Worker/.test(m.text())) console.log('page:', m.text().slice(0, 400)); });
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__now = real; });
const costs = [];
await page.clock.install({ time: new Date('2026-06-01T12:00:00') });
const xpAt = (l) => Math.round(30 * (l - 1) * l * (l > 20 ? 4 : 1));
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];
const castle = { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 };
await page.addInitScript(([owned, xp, style, short, saver, pick, told, castle, SECS, quiet]) => {
  let z = 0x2545f491;
  Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
  // (the film's picture is set to the call's clock by hand, below)
  if (style !== 'now') HTMLMediaElement.prototype.play = () => Promise.resolve();
  // (the game's sound, its graph built in an offline context whose clock is the page's: rendered once the film is over)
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
  localStorage.clear();
  localStorage.setItem('legends.meta', JSON.stringify(Object.assign({ seed: 7, crowns: 1200, unlocked: owned, party: owned.slice(0, 5), pulls: 0, castle, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'castle'], eidolons: { horn: 1000, bound: [pick], chosen: pick, confirmed: true, ...(short ? { seen: [pick] } : {}) } }, told)));
  localStorage.setItem('lotf-tips-off', '1');
  localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, ...(short ? { eidolonFull: false } : {}), ...(saver ? { saver: true } : {}), ...(quiet ? { music: 0 } : {}) }));
}, [PARTY, xpAt(40), STYLE, has('--short'), has('--saver'), PICK, settled({ castle }), castle, 75, has('--no-music')]);
await page.goto(`http://localhost:${PORT}/${process.env.QUERY ?? ''}`, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.waitForTimeout(1200);
await page.evaluate(() => document.getElementById('tipSkip')?.click());
// (the first touch, for the sound, on nothing: a real tap would land on one button or another, by the phone's size)
await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerdown')));
if (STYLE !== 'now' && !(await page.evaluate(([id, ms, own]) => { const e = window.__game.eid; if (!own) e.style = 'film'; return e.warmShadow(id, ms ? { full: { file: 'trial', ms, cues: [], hush: [0, 1] }, short: { file: 'trial', ms, cues: [], hush: [0, 1] } } : undefined); }, [PICK, TRIAL_MS, STYLE === 'own']))) console.log('FAIL the film was not fetched');
await page.evaluate(([party, stage, army]) => {
  const g = window.__game;
  g.app.ticker.start();
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  g.autoArrange(true);
}, [PARTY, STAGE, ARMY]);
const tidy = () => page.evaluate(() => { const bs = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && /^(Got it|Skip)/.test((x.textContent ?? '').trim())); bs[0]?.click(); return bs.length; });
for (let i = 0; i < 8; i++) { await page.waitForTimeout(350); if (!(await tidy()) && i > 3) break; }
await page.waitForTimeout(1500);
// (the clock is ours from here)
const START = await page.evaluate(() => Date.now());
await page.clock.pauseAt(START + 1500);
await page.evaluate(() => {
  const seen = new Map();
  window.__game.watchLoop = () => {};
  window.__css = (ms) => {
    for (const a of new Set([...seen.keys(), ...document.getAnimations()])) {
      if (!a.effect?.target?.isConnected || a.playState === 'idle') { seen.delete(a); continue; }
      if (a.effect.target.closest?.('.ecLayer.stop')) { if (a.playbackRate !== 0) a.playbackRate = 0; continue; }
      const at = seen.has(a) ? seen.get(a) + ms : 0;
      seen.set(a, at);
      const end = a.effect.getComputedTiming().endTime;
      if (at >= end && a.constructor.name === 'CSSTransition') { a.playbackRate = 1; a.finish(); seen.delete(a); continue; }
      if (a.playbackRate !== 0) a.playbackRate = 0;
      a.currentTime = at;
    }
  };
});
const step = async (ms) => { for (let left = ms; left > 0.01; left -= 1000 / 60) { await page.clock.runFor(Math.min(left, 1000 / 60) > 16 ? 17 : Math.ceil(left)); } await page.evaluate((m) => window.__css(m), ms); };
// (timers count whole ms: a frame of the film is 33 or 34 of them, the odd ones carried)
let owed = 0;
const tick = async (ms) => { owed += ms; const whole = Math.floor(owed); owed -= whole; const a = Math.floor(whole / 2); await page.clock.runFor(a); await page.clock.runFor(whole - a); await page.evaluate((m) => window.__css(m), whole); };
await page.evaluate(() => document.getElementById('fight').click());
for (let i = 0; i < 4; i++) { await step(48); await tidy(); }
for (let t = 0; t < WAIT - LEAD; t += 100) await tick(100);
await tidy();
const from = await page.evaluate(() => (window.__snd ? performance.now() - window.__snd.born : -1));
let n = 0;
let ff = null;
let enc = null;
const lum = [];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
else {
  mkdirSync(OUT.replace(/[^/]*$/, '') || '.', { recursive: true });
  ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', opt('--crf', '20'), '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', `${OUT}.v.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  enc = new Promise((ok) => ff.on('close', ok));
}
const frame = async (name) => {
  // (the film where the call's clock is, its picture there before ours is taken)
  const at = await page.evaluate(async () => {
    const p = window.__game.eid.p, v = document.querySelector('.ecFilm:not([data-gone])');
    if (!v || !p) return null;
    if (v.readyState < 2) await new Promise((ok) => { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', ok, { once: true }); });
    if (p.t < p.m.EXIT) {
      v.style.visibility = 'hidden';
      return null;
    }
    const at = Math.min(v.duration - 0.02, Math.max(0, (p.m.STRIKE - p.m.EXIT - (p.m.STRIKE - p.t)) / 1000));
    if (Math.abs(v.currentTime - at) < 0.004) return null;
    // (now and then the browser never says a seek is done: asked again, by the tool's clock, as the page's stands still)
    window.__sought = false;
    v.addEventListener('seeked', () => (window.__sought = true), { once: true });
    v.currentTime = at;
    return at;
  });
  for (let i = 1; i <= 400 && at !== undefined && at !== null; i++) {
    if (await page.evaluate(() => window.__sought || !document.querySelector('.ecFilm:not([data-gone])'))) break;
    if (i % 100 === 0) { console.log('a seek asked again at', at); await page.evaluate((x) => { const v = document.querySelector('.ecFilm:not([data-gone])'); if (v) v.currentTime = x + 0.001; }, at); }
    await new Promise((ok) => setTimeout(ok, 10));
  }
  // (`COST=1`: what the board's picture costs to draw at this moment, the middle of nine drawings, ms)
  if (SHOTS && process.env.COST) return void costs.push([Number(name), await page.evaluate(() => { const { app } = window.__game, gl = app.renderer.gl, px = new Uint8Array(4), all = []; for (let i = 0; i < 9; i++) { const t = window.__now(); app.renderer.render(app.stage); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); all.push(window.__now() - t); } return all.sort((x, y) => x - y)[4]; })]);
  if (SHOTS) return void (await page.screenshot({ path: `${SHOTS}/${String(name).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 88 }));
  const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
  if (!ff.stdin.write(buf)) await new Promise((ok) => ff.stdin.once('drain', ok));
};
const MS = SHOTS ? EVERY : 1000 / FPS;
for (let t = 0; t < LEAD; t += MS) { await tick(MS); await frame(n++); }
// (the horn, and its fan: the one bound Eidolon picked)
await page.evaluate(() => document.querySelector('.ehFight').click());
await page.evaluate((id) => document.querySelector(`.hfLayer.hfOpen .hfNode[data-id="${id}"]`)?.click(), PICK);
// (`--hurt`: the party has lost half its health, and one has fallen: what Duchess mends)
if (has('--hurt')) await page.evaluate(() => { const b = window.__game.b; b.units.filter((u) => u.side === 'hero').forEach((u, i) => { u.hp = i === 2 ? 0 : Math.round(u.maxHp * 0.5); if (i === 2) { u.alive = false; u.diedAt = b.t; } }); });
let begun = -1, over = -1;
for (let t = 0; (begun < 0 ? t < 12000 : t - begun < MOST) && (over < 0 || over < TAIL); t += MS) {
  // (the pick waits on its pictures, which come in the machine's time, not the film's)
  if (begun < 0) await page.waitForTimeout(60);
  const wait = SHOTS && begun < 0 ? 17 : MS;
  await tick(wait);
  const s = await page.evaluate(() => ({ playing: !!window.__game.eid.playing, clock: window.__game.eid.clock }));
  if (begun < 0 && s.playing) { begun = t; n = 0; console.log('call begins', Math.round(t)); }
  if (!SHOTS) await frame(n++);
  else if (begun >= 0) { const at = Math.round(n++ * MS); if (at >= FROM) await frame(at); }
  for (const k of SKIPS.filter((k) => !k.done && begun >= 0 && s.clock >= k.at)) { k.done = true; await page.evaluate(() => document.querySelector('.ecLayer').click()); console.log('skipped at', s.clock); }
  if (begun >= 0 && !s.playing) { if (over < 0) console.log('call over', Math.round(t - begun)); over = over < 0 ? 0 : over + MS; }
}
if (!SHOTS) {
  ff.stdin.end();
  await enc;
  const secs = n / FPS;
  // (the sound: the offline graph rendered, the film's stretch of it cut out)
  const pcm = await page.evaluate(async () => {
    const s = window.__snd;
    if (!s) return null;
    const b = await OfflineAudioContext.prototype.startRendering.call(s.c);
    const out = new Int16Array(b.length * 2);
    const l = b.getChannelData(0), r = b.getChannelData(1);
    for (let i = 0; i < b.length; i++) { out[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; out[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; }
    const u = new Uint8Array(out.buffer);
    let str = '';
    for (let i = 0; i < u.length; i += 32768) str += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
    return btoa(str);
  });
  if (pcm && from >= 0) {
    writeFileSync(`${OUT}.pcm`, Buffer.from(pcm, 'base64'));
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', `${OUT}.v.mp4`, '-f', 's16le', '-ar', '48000', '-ac', '2', '-ss', (from / 1000).toFixed(3), '-i', `${OUT}.pcm`, '-t', secs.toFixed(3), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
    rmSync(`${OUT}.pcm`);
    rmSync(`${OUT}.v.mp4`);
  } else console.log('NO SOUND was made');
}
if (has('--dom')) console.log(await page.evaluate(() => { const o = (e) => `${e.tagName}#${e.id}.${String(e.className?.baseVal ?? e.className).slice(0, 40)}`; return [...document.body.children].map(o).join('\n') + '\nPANEL\n' + [...document.getElementById('panel').children].map(o).join('\n'); }));
console.log('ok', STYLE, n, 'frames;', JSON.stringify(await page.evaluate(() => ({ phase: window.__game.b.phase, foes: window.__game.b.units.filter((u) => u.side === 'foe' && u.alive).length, away: document.body.classList.contains('eidAway') }))), 'page errors:', errors);
if (costs.length) console.log('cost', (costs.reduce((x, [, ms]) => x + ms, 0) / costs.length).toFixed(1), 'ms a picture on the mean; the dearest', Math.max(...costs.map(([, ms]) => ms)).toFixed(1), '|', costs.map(([at, ms]) => `${at}:${ms.toFixed(0)}`).join(' '));
await browser.close();
srv.close();
