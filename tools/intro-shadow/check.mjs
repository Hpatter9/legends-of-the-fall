// INTRO-SHADOW (docs/notes/intro-shadow.md): the shadow play as the game's intro, checked in the real build at the three upright phones.
// At each: a new save's title card, Begin, the film (a picture of every caption and of the title, with a notch laid over the page), its
// end, and the hand-over to the king's pick as the page drew it. Then, at 393 x 852: Skip, the sound switch and the Music slider, a phone
// that refuses sound before a tap, the game put away and back, a film that is missing, broken, slow or never answers, one that stalls, reduced motion, and saves
// that have seen the old intro. Writes docs/samples/intro-shadow/first-start-<width>.jpg and hand-over-<width>.jpg; fails on a page
// error or a check.                                                       npm run web && node tools/intro-shadow/check.mjs [sizes|rules]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { serve } from '../audit/lib.mjs';
import { listedFiles } from '../fix-first-hour/list.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const OUT = 'docs/samples/intro-shadow', TMP = 'tools/intro-shadow/work/check';
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });
const PART = process.argv[2];
// (FIX-SOUND: each film is turned down by its own measure to -24 LUFS, `src/filmGainRules.ts`)
const GAIN = Math.min(1, 10 ** ((-24 - JSON.parse(readFileSync('src/filmLoudness.json', 'utf8')).intro) / 20));
const srv = serve(process.env.ROOT ?? 'out/web');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let fails = 0;
const ok = (good, what) => { console.log(`  ${good ? 'ok  ' : 'FAIL'} ${what}`); if (!good) fails++; };

async function open({ w = 393, h = 852, meta = null, settings = {}, mute = false, reduced = false, route = null, init = null, notch = 0, worker = false, url = `http://localhost:${srv.address().port}/` } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: reduced ? 'reduce' : 'no-preference', serviceWorkers: worker ? 'allow' : 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(90000);
  page.on('pageerror', (e) => ok(false, `page error: ${e.message}`));
  if (route) await page.route('**/films/intro.mp4', route);
  await page.addInitScript(([meta, settings, mute]) => {
    if (sessionStorage.getItem('is-set')) return;
    sessionStorage.setItem('is-set', '1');
    if (meta) localStorage.setItem('legends.meta', JSON.stringify(meta));
    localStorage.setItem('legends.settings', JSON.stringify({ volCurve: true, ...settings }));
    if (mute) localStorage.setItem(mute, 'off');
  }, [meta, settings, mute]);
  // (when the film's page and the king's pick came up, by the page's own clock)
  await page.addInitScript(() => {
    window.__at = {};
    document.addEventListener('DOMContentLoaded', () => new MutationObserver(() => {
      for (const id of ['filmHost', 'kingPick']) if (!window.__at[id] && document.getElementById(id)) window.__at[id] = performance.now();
    }).observe(document.body, { childList: true }));
  });
  if (init) await page.addInitScript(init);
  const cdp = await ctx.newCDPSession(page);
  if (notch) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: notch, topMax: notch, bottom: 34, bottomMax: 34, left: 0, right: 0 } });
  await page.goto(url);
  return { ctx, page, cdp };
}
const begin = async (page) => { await page.waitForSelector('#titleBeat .omPrimary'); await page.tap('#titleBeat .omPrimary'); };
/** How long the film's page stood before the king's pick, in ms. */
const waited = (page) => page.evaluate(() => Math.round(window.__at.kingPick - window.__at.filmHost));
const video = (page) => page.evaluate(() => { const v = document.querySelector('#filmHost video'); return v && { t: v.currentTime, len: v.duration, paused: v.paused, muted: v.muted, volume: v.volume, h: v.videoHeight }; });
const plays = (page, t = 0.3) => page.waitForFunction((t) => (document.querySelector('#filmHost video')?.currentTime ?? 0) > t, t, { timeout: 30000, polling: 50 }).then(() => true, () => false);
const kings = (page, ms = 20000) => page.waitForSelector('#kingPick .kpKing', { timeout: ms }).then(() => true, () => false);
const seek = async (page, t) => { await page.evaluate((t) => new Promise((done) => { const v = document.querySelector('#filmHost video'); v.pause(); v.addEventListener('seeked', () => requestAnimationFrame(() => requestAnimationFrame(done)), { once: true }); v.currentTime = t; }), t); };
const sheet = (files, out, cols, cell) => execFileSync('python3', ['-c', `
import sys
from PIL import Image
out, cols, cell, *fs = sys.argv[1:]; cols = int(cols); cell = int(cell)
ims = [Image.open(f).convert('RGB') for f in fs]; ch = round(cell * ims[0].height / ims[0].width)
s = Image.new('RGB', (cols * (cell + 8) - 8, -(-len(ims) // cols) * (ch + 8) - 8), (90, 90, 90))
for i, im in enumerate(ims): s.paste(im.resize((cell, ch), Image.LANCZOS), (i % cols * (cell + 8), i // cols * (ch + 8)))
s.save(out, quality=86)`, out, String(cols), String(cell), ...files]);

// 1. The first start at a phone's size
async function size(w, h) {
  const { ctx, page, cdp } = await open({ w, h, notch: 47 });
  const files = [];
  const shot = async (name) => { const f = `${TMP}/${w}-${name}.png`; await page.screenshot({ path: f }); files.push(f); };
  await page.waitForSelector('#titleBeat .omPrimary');
  await page.waitForTimeout(600);
  await shot('title');
  await begin(page);
  ok(await plays(page), `${w}: Begin plays the film`);
  for (const t of [3.4, 8.4, 15.4, 20.8, 24.6, 31, 35.8]) { await seek(page, t); await shot(`film-${t}`); }
  // (the end, as the page draws it: every frame it sends from the film's last second on)
  await seek(page, 35.6);
  const frames = [];
  cdp.on('Page.screencastFrame', (f) => { frames.push(f); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: w, maxHeight: h, everyNthFrame: 1 });
  await page.evaluate(() => document.querySelector('#filmHost video').play());
  ok(await kings(page), `${w}: its end goes on to the king's pick`);
  await page.waitForTimeout(1200);
  await cdp.send('Page.stopScreencast');
  await shot('kings');
  ok(await page.evaluate(() => !document.querySelector('video, #filmHost, .filmClear') && !document.body.classList.contains('filmUp')), `${w}: nothing of the film left on the page`);
  sheet(files, `${OUT}/first-start-${w}.jpg`, 5, 300);
  const hand = frames.map((f, i) => { const p = `${TMP}/${w}-hand-${String(i).padStart(3, '0')}.jpg`; writeFileSync(p, Buffer.from(f.data, 'base64')); return p; });
  const keep = hand.length > 18 ? hand.slice(-18) : hand;
  sheet(keep, `${OUT}/hand-over-${w}.jpg`, 6, 200);
  console.log(`  ${w}: ${frames.length} frames of the hand-over`);
  await ctx.close();
}

// 2. The rules, each on a page of its own
/** Skip's fade: the video's volume as it goes, sampled each 40 ms from the tap. */
const fade = (page) => page.evaluate(() => new Promise((done) => {
  const v = document.querySelector('#filmHost video'), out = [];
  document.querySelector('#filmHost .efSkip').click();
  const t = setInterval(() => { out.push(v.paused ? 0 : +v.volume.toFixed(2)); if (out.length > 12) { clearInterval(t); done(out); } }, 40);
}));
const skipTo = async (page) => {
  await page.evaluate(() => document.querySelector('#filmHost .efSkip').addEventListener('click', () => (window.__at.skip = performance.now()), true));
  await page.tap('#filmHost .efSkip');
  return (await kings(page)) ? page.evaluate(() => Math.round(window.__at.kingPick - window.__at.skip)) : Infinity;
};
const RULES = {
  async skip() {
    const { ctx, page } = await open({ init: () => {
      window.__ctxs = [];
      const A = window.AudioContext;
      window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ctxs.push(this); } };
    } });
    await begin(page);
    ok(await plays(page), 'plays with sound after Begin');
    const v = await video(page);
    ok(!v.muted && Math.abs(v.volume - GAIN) < 0.01 && v.h === 1280, `sound on, at the intro's own gain (${v.volume.toFixed(3)}), ${v.h} lines`);
    // (a tap on the film is the first the game's own sound hears: it must not start its music under the film's)
    await page.touchscreen.tap(190, 500);
    await page.waitForTimeout(1500);
    const running = await page.evaluate(() => window.__ctxs.filter((c) => c.state === 'running').length);
    ok(running === 0 && !(await video(page)).paused, `a tap on the film: it plays on, and none of the game's own sound under it (${running} running)`);
    const ms = await skipTo(page);
    ok(ms < 200, `Skip goes to the king's pick (${ms} ms)`);
    await page.tap('#kingPick .kpKing');
    ok(await page.evaluate(() => !!document.querySelector('#kingPick .kpKing.on')), 'the pick answers a tap at once');
    ok((await page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta')).films)).includes('intro'), 'marked once in the save');
    await page.reload();
    await begin(page);
    ok(await kings(page) && !(await page.$('#filmHost')), 'closed before the pick: not played again');
    await ctx.close();
  },
  async sound() {
    const a = await open({ mute: 'legends.sound' });
    const key = await a.page.evaluate(() => Object.keys(localStorage));
    await begin(a.page); await plays(a.page);
    ok((await video(a.page)).muted, `the sound switch off: silent (${key.filter((k) => /sound|mute/i.test(k))})`);
    ok(!(await a.page.$('.efSound')), 'and no "Tap for sound"');
    await a.ctx.close();
    const b = await open({ settings: { music: 50 } });
    await begin(b.page); await plays(b.page);
    const v = await video(b.page);
    ok(!v.muted && Math.abs(v.volume - 0.316 * GAIN) < 0.01, `Music at half: ${v.volume.toFixed(3)} (-10 dB, times the intro's own gain)`);
    const f = await fade(b.page);
    ok(f[0] > 0 && f.at(-1) === 0 && f.every((x, i) => !i || x <= f[i - 1]), `Skip fades the sound (${f.slice(0, 7).join(' ')})`);
    ok(await b.page.evaluate(() => !document.querySelector('video')), 'and lets the video go');
    await b.ctx.close();
  },
  async refused() {
    const { ctx, page } = await open({ init: () => {
      const play = HTMLMediaElement.prototype.play; let tapped = false;
      HTMLMediaElement.prototype.play = function () { return this.muted || tapped ? play.call(this) : Promise.reject(new DOMException('no', 'NotAllowedError')); };
      window.__allow = () => (tapped = true);
    } });
    await begin(page);
    ok(await plays(page) && (await video(page)).muted, 'sound refused: the film plays without');
    ok(!!(await page.$('.efSound')), '"Tap for sound" shows');
    await page.screenshot({ path: `${TMP}/refused.png` });
    await page.evaluate(() => window.__allow());
    await page.touchscreen.tap(190, 500);
    await page.waitForTimeout(200);
    const v = await video(page);
    ok(!v.muted && !v.paused && !(await page.$('.efSound')), 'a tap brings the sound');
    await ctx.close();
  },
  async away() {
    const { ctx, page } = await open();
    await begin(page); await plays(page, 1);
    const sight = (hide) => page.evaluate((hide) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => hide }); document.dispatchEvent(new Event('visibilitychange')); }, hide);
    await sight(true);
    const a = await video(page);
    await page.waitForTimeout(3000);
    const b = await video(page);
    ok(b.paused && Math.abs(b.t - a.t) < 0.1, 'put away: the film waits');
    await sight(false);
    await page.waitForTimeout(800);
    const c = await video(page);
    ok(c && !c.paused && c.t > b.t + 0.3 && c.t < b.t + 2, `back: it goes on from there (${b.t.toFixed(1)} to ${c?.t.toFixed(1)} s)`);
    await ctx.close();
  },
  async missing() {
    const { ctx, page } = await open({ route: (r) => r.fulfill({ status: 404, body: '' }) });
    await begin(page);
    ok(await kings(page) && await waited(page) < 1000, `a missing film goes on to the pick (${await waited(page)} ms)`);
    await ctx.close();
  },
  async broken() {
    const { ctx, page } = await open({ route: (r) => r.fulfill({ status: 200, contentType: 'video/mp4', body: Buffer.alloc(200000, 7) }) });
    await begin(page);
    ok(await kings(page) && await waited(page) < 1000, `a broken film goes on to the pick (${await waited(page)} ms)`);
    await ctx.close();
  },
  async hangs() {
    const { ctx, page } = await open({ route: () => undefined });
    await begin(page);
    await page.waitForSelector('#filmHost .efSkip');
    ok(await page.evaluate(() => /url\(/.test(getComputedStyle(document.getElementById('filmHost')).backgroundImage)), 'a film on its way: the title\u2019s painting, and Skip');
    await page.screenshot({ path: `${TMP}/waiting.png` });
    const up = await kings(page, 12000);
    ok(up && await waited(page) < 4400, `a film that never answers goes on to the pick (${await waited(page)} ms)`);
    ok((await page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta')).films)).includes('intro'), 'and counts as seen');
    await ctx.close();
  },
  async waitSkip() {
    const { ctx, page } = await open({ route: () => undefined });
    await begin(page);
    await page.waitForSelector('#filmHost .efSkip');
    const ms = await skipTo(page);
    ok(ms < 200, `Skip answers before the film is in (${ms} ms)`);
    await ctx.close();
  },
  async slow() {
    // (the film dripping in at 250 KB a second, 25 s in all, from the title on: a player who taps Begin at once, and one who reads on)
    const film = readFileSync('src/films/intro.mp4');
    const drip = createServer((q, r) => {
      r.writeHead(200, { 'content-type': 'video/mp4', 'content-length': film.length, 'access-control-allow-origin': '*' });
      let n = 0;
      const t = setInterval(() => { r.write(film.subarray(n, n += 25000)); if (n >= film.length) { clearInterval(t); r.end(); } }, 100);
      r.on('close', () => clearInterval(t));
    }).listen(0);
    await new Promise((ok) => drip.once('listening', ok));
    const port = drip.address().port;
    const one = async (what, read, want) => {
      const { ctx, page } = await open({ init: `{ const f = window.fetch; window.fetch = (u, o) => f(String(u).endsWith('films/intro.mp4') ? 'http://localhost:${port}/' : u, o); }` });
      await page.waitForSelector('#titleBeat .omPrimary');
      await page.waitForTimeout(read);
      await begin(page);
      const got = (await Promise.race([plays(page).then((x) => x && 'film'), kings(page).then((x) => x && 'pick')])) || 'neither';
      ok(got === want && (got === 'film' || await waited(page) < 4400), `slow, Begin ${what}: the ${got}${got === 'pick' ? ` (${await waited(page)} ms)` : ''}`);
      await ctx.close();
    };
    await Promise.all([one('at once', 0, 'pick'), one('after 28 s', 28000, 'film')]);
    drip.close();
  },
  async stall() {
    const { ctx, page } = await open();
    await begin(page); await plays(page, 1);
    // (a video that stands still with no word of it)
    const t0 = await page.evaluate(() => { document.querySelector('#filmHost video').pause(); return performance.now(); });
    ok(await kings(page, 9000), 'a film that stalls goes on to the pick');
    const ms = await page.evaluate((t0) => Math.round(window.__at.kingPick - t0), t0);
    ok(ms < 4400, `within ${ms} ms of standing still`);
    await ctx.close();
  },
  async offline() {
    // (the whole game kept by the worker, as an installed app does; then the server gone, and a brand-new save's first start)
    const own = serve(process.env.ROOT ?? 'out/web');
    const { ctx, page } = await open({ worker: true, url: `http://localhost:${own.address().port}/` });
    await page.waitForSelector('#titleBeat .omPrimary');
    // (QUICK-UPDATES: the worker keeps each file once, by its content, under its hash: every content its list names must be in the store,
    //  each looked for by name, the film's among them)
    const sw = readFileSync(`${process.env.ROOT ?? 'out/web'}/sw.js`, 'utf8');
    const files = [...listedFiles(process.env.ROOT ?? 'out/web')];
    const all = /HASHES = '([0-9a-f]+)'/.exec(sw)[1];
    const hashes = files.map((_, i) => all.slice(i * 16, i * 16 + 16));
    const film = hashes[files.indexOf('films/intro.mp4')];
    const have = !!film && all.length === files.length * 16 && await page.evaluate(async ([want, film]) => {
      (await navigator.serviceWorker.ready).active.postMessage({ kind: 'installed' });
      for (let i = 0; i < 240; i++) {
        const kept = new Set((await caches.has('legends-store')) ? (await (await caches.open('legends-store')).keys()).map((r) => r.url.split('/').pop()) : []);
        if (want.every((h) => kept.has(h))) return kept.has(film);
        await new Promise((ok) => setTimeout(ok, 500));
      }
      return false;
    }, [[...new Set(hashes)], film]);
    ok(have, 'the worker keeps the whole game, the film with it');
    own.closeAllConnections(); await new Promise((ok) => own.close(ok));
    await page.reload();
    await begin(page);
    ok(await plays(page, 1), 'with no connection: the film plays');
    await ctx.close();
  },
  async reduced() {
    const { ctx, page } = await open({ reduced: true });
    await begin(page);
    await page.waitForSelector('#storyFilm .omPrimary');
    ok(!(await page.$('#filmHost')), 'reduced motion: the card, no film by itself');
    await page.getByText('Watch', { exact: true }).tap();
    ok(await plays(page), 'Watch plays it');
    await page.tap('#filmHost .efSkip');
    await page.waitForSelector('#filmHost', { state: 'detached' });
    await page.tap('#storyFilm .omPrimary');
    ok(await kings(page), 'Begin goes on to the pick');
    await ctx.close();
  },
  async seen() {
    // (a save that has its king, from before this film; and one that saw the old intro and closed the page before its king)
    const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
    const old = { seed: 7, crowns: 1200, unlocked: PARTY, party: PARTY, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1 }, shards: {}, stars: {}, xp: {}, bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [] };
    for (const [what, meta] of [['which never saw a film', old], ['which saw the old intro', { ...old, films: ['intro'] }]]) {
      const { ctx, page } = await open({ meta });
      let film = false;
      await page.exposeFunction('__film', () => { film = true; });
      await page.evaluate(() => new MutationObserver(() => document.getElementById('filmHost') && window.__film()).observe(document.body, { childList: true }));
      await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 90000 });
      await page.waitForTimeout(2500);
      ok(!film && !(await page.$('#titleBeat')), `an old save ${what}: no intro`);
      await ctx.close();
    }
  },
};

// (three pages at a time)
const JOBS = [
  ...(PART === 'rules' ? [] : [[393, 852], [360, 780], [412, 915]].map(([w, h]) => () => size(w, h))),
  ...(PART === 'sizes' ? [] : Object.entries(RULES).filter(([k]) => !process.argv[3] || process.argv[3].split(",").includes(k)).map(([k, f]) => () => f().catch((e) => ok(false, `${k}: ${e.message.split('\n')[0]}`)))),
];
const next = async () => { for (let j = JOBS.shift(); j; j = JOBS.shift()) await j(); };
await Promise.all([next(), next(), next()]);
await browser.close();
srv.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
