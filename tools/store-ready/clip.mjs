// STORE-CLIP (docs/notes/play-listing.md): the takes a short upright clip of the game is cut from (`clip-cut.mjs`), filmed from the built game at
// 1080x1920, picture and sound, at the game's true speed. The page's whole clock is ours, so every frame is whole however slow the machine, and
// the game's own sound graph is rendered offline on the same clock (as `tools/eidolon-restage/film.mjs` does it, whose shape this keeps).
// Each take is a real fight; its picture goes to out/store-clip/<take>.mp4, its sound to <take>.wav (the game's Music slider at 0, so that one piece
// of the game's music can run under every cut) and what happened when (s) to <take>.json.
//
//   npm run web && node tools/store-ready/clip.mjs [take ...]        (side by side: one process a take)
import * as esbuild from 'esbuild';
import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { serve } from '../audit/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const FPS = 30, MS = 1000 / FPS, DIR = 'out/store-clip';
/** The takes: a fight (army, wave, tier, four heroes), how long it runs before the camera starts and how long the camera runs (ms), and what is
 *  done in it (ms of the camera's clock): an Eidolon called, the king's spells cast on the thickest knot of foes, a hero's ultimate fired. */
const TAKES = {
  vaelkhar: { army: 'wildwood', party: ['knight', 'samurai', 'wizard', 'cleric'], before: 4200, secs: 17, call: ['vaelkhar', 300] },
  askel: { army: 'orcs', party: ['paladin', 'archer', 'wizard', 'priestess'], before: 4200, secs: 15, call: ['askel', 300] },
  fight: { army: 'orcs', party: ['knight', 'samurai', 'wizard', 'archer'], before: 3800, secs: 11, casts: [['chain', 1400], ['meteor', 4600]] },
  ult: { army: 'golems', party: ['samurai', 'knight', 'wizard', 'priestess'], before: 3000, secs: 9, ult: ['samurai', 200] },
  ultMage: { army: 'ogres', party: ['lightningMage', 'knight', 'archer', 'cleric'], before: 3000, secs: 9, ult: ['lightningMage', 200] },
};
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(TAKES);
mkdirSync(DIR, { recursive: true });
const savesAt = `${DIR}/saves-${process.pid}.mjs`;
await esbuild.build({ entryPoints: ['tools/store-ready/saves.ts'], bundle: true, platform: 'node', format: 'esm', outfile: savesAt, logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' } });
const S = await import(`../../${savesAt}`);
rmSync(savesAt);
const srv = serve('out/web');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
let errors = 0;

async function take(name) {
  const T = TAKES[name];
  if (!T) throw new Error(`No such take. The takes: ${Object.keys(TAKES).join(', ')}`);
  const pick = T.call?.[0];
  const ctx = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log(name, 'PAGE ERROR', e.stack ?? e.message); });
  await page.clock.install({ time: new Date('2026-10-21T16:00:00Z') });
  const m = S.meta();
  Object.assign(m, settled(m), { party: T.party });
  for (const k of T.party) { if (!m.unlocked.includes(k)) m.unlocked.push(k); if (!m.heroesSeen?.includes(k)) (m.heroesSeen ??= []).push(k); m.xp[k] ??= m.xp.knight; }
  if (pick) m.eidolons = { horn: 1000, bound: [pick], chosen: pick, confirmed: true, seen: [] };
  await page.addInitScript((m) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    // (the film's picture is set to the call's clock by hand, below)
    HTMLMediaElement.prototype.play = () => Promise.resolve();
    // (the game's sound, its graph built in an offline context whose clock is the page's: rendered once the take is over)
    const OAC = window.OfflineAudioContext;
    window.AudioContext = function () {
      const c = new OAC(2, 48000 * 75, 48000), born = performance.now();
      Object.defineProperties(c, { currentTime: { get: () => (performance.now() - born) / 1000 }, state: { get: () => 'running' }, baseLatency: { value: 0 }, outputLatency: { value: 0 } });
      c.resume = c.suspend = c.close = () => Promise.resolve();
      window.__snd = { c, born };
      return c;
    };
    // (a part let go when its sound is over would be silent in a graph rendered afterwards, so it stays; but where the page moves the whole mix
    //  from one limiter to the other it names what it lets go of, and that is done: both at once would double every sound a millisecond apart)
    const letGo = AudioNode.prototype.disconnect;
    AudioNode.prototype.disconnect = function (...to) { if (to.length) letGo.apply(this, to); };
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.tips', JSON.stringify(['home', 'deploy', 'fight', 'mana', 'skill', 'ult', 'summon', 'crowns', 'talents', 'castle', 'spellbook', 'stash', 'equipment', 'recycle', 'retry', 'autoReplay']));
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, ruler: 'iron_stag', music: 0 }));
  }, m);
  await page.goto(`http://localhost:${srv.address().port}/`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.addStyleTag({ content: '#version, #tip { display: none !important; }' });
  await page.waitForTimeout(1500);
  // (every card a new moment tells sent away: by its Close if it has one, else by its main button)
  const tidy = () => page.evaluate(() => {
    if (document.getElementById('tipSkip')?.offsetParent) return document.getElementById('tipSkip').click(), true;
    const card = [...document.querySelectorAll('#tutorialCard, #gateSettled, .om')].find((e) => e.offsetParent || getComputedStyle(e).position === 'fixed');
    const btns = [...(card?.querySelectorAll('button') ?? [])].filter((x) => x.getClientRects().length);
    const b = btns.find((x) => /^(Close|Got it|Skip)$/.test((x.textContent ?? '').trim())) ?? btns.find((x) => x.classList.contains('omPrimary')) ?? btns.find((x) => /^Splendid$/.test((x.textContent ?? '').trim()));
    b?.click();
    return !!b;
  });
  for (let i = 0, quiet = 0; i < 40 && quiet < 5; i++) { quiet = (await tidy()) ? 0 : quiet + 1; await page.waitForTimeout(400); }
  // (the first touch, for the sound, on nothing)
  await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerdown')));
  if (pick && !(await page.evaluate((id) => window.__game.eid.warmShadow(id), pick))) throw new Error('the film was not fetched');
  await page.evaluate(([army, party]) => {
    const g = window.__game;
    g.app.ticker.start();
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army, tier: 2 }, stage: 12, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 3, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, [T.army, T.party]);
  for (let i = 0, quiet = 0; i < 30 && quiet < 4; i++) { await page.waitForTimeout(400); quiet = (await tidy()) ? 0 : quiet + 1; }
  // (the clock is ours from here)
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1500);
  await page.evaluate(() => {
    const seen = new Map();
    window.__game.watchLoop = () => {};
    window.__css = (ms) => {
      for (const a of new Set([...seen.keys(), ...document.getAnimations()])) {
        if (!a.effect?.target?.isConnected || a.playState === 'idle') { seen.delete(a); continue; }
        if (a.effect.target.closest?.('.ecLayer.stop')) { if (a.playbackRate !== 0) a.playbackRate = 0; continue; }
        const at = seen.has(a) ? seen.get(a) + ms : 0;
        seen.set(a, at);
        if (at >= a.effect.getComputedTiming().endTime && a.constructor.name === 'CSSTransition') { a.playbackRate = 1; a.finish(); seen.delete(a); continue; }
        if (a.playbackRate !== 0) a.playbackRate = 0;
        a.currentTime = at;
      }
    };
  });
  let owed = 0;
  const tick = async (ms) => { owed += ms; const whole = Math.floor(owed); owed -= whole; const a = Math.floor(whole / 2); await page.clock.runFor(a); await page.clock.runFor(whole - a); await page.evaluate((x) => window.__css(x), whole); };
  await page.evaluate(() => document.getElementById('fight').click());
  for (let i = 0; i < 4; i++) { await tick(48); await tidy(); }
  for (let t = 0; t < T.before; t += 50) await tick(50);
  for (let i = 0; i < 6 && (await tidy()); i++) await tick(400);
  // (a look at the first frame, so a card left standing is seen before the whole take is filmed)
  await page.screenshot({ path: `${DIR}/${name}-first.jpg`, type: 'jpeg', quality: 80 });
  if (process.env.LOOK) return void (await ctx.close());
  const from = await page.evaluate(() => (window.__snd ? performance.now() - window.__snd.born : -1));
  const mp4 = `${DIR}/${name}.mp4`;
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', mp4], { stdio: ['pipe', 'inherit', 'inherit'] });
  const enc = new Promise((ok) => ff.on('close', ok));
  const marks = [];
  const due = [...(T.casts ?? [])];
  let n = 0, calling = T.call ? 1 : 0, ult = T.ult ? 1 : 0, was = '';
  for (let t = 0; t < T.secs * 1000; t += MS) {
    if (calling && t >= T.call[1]) {
      // (the horn, and its fan: the one bound Eidolon picked; the pick waits on its pictures, which come in the machine's time)
      if (calling === 1) { await page.evaluate(() => document.querySelector('.ehFight').click()); calling = 2; }
      await page.waitForTimeout(60);
      await page.evaluate((id) => { if (!window.__game.eid.playing) document.querySelector(`.hfLayer.hfOpen .hfNode[data-id="${id}"]`)?.click(); }, pick);
      if (await page.evaluate(() => !!window.__game.eid.playing)) calling = 0;
    }
    if (due.length && t >= due[0][1]) {
      const [id] = due.shift();
      const ok = await page.evaluate((id) => {
        const b = window.__game.b, foes = b.units.filter((u) => u.alive && u.side === 'foe');
        const near = (f) => foes.filter((x) => Math.max(Math.abs(x.u - f.u), Math.abs(x.v - f.v)) <= 1).length;
        const f = foes.sort((a, c) => near(c) - near(a) || a.id - c.id)[0];
        if (!f) return false;
        if (!b.spells.known?.includes?.(id)) b.spells.known?.push?.(id);
        b.spells.mana = 99;
        b.spells.ready[id] = 0;
        return window.__castSpell(b, id, f.u, f.v);
      }, id);
      marks.push([n / FPS, `cast ${id}: ${ok}`]);
    }
    if (ult && t >= T.ult[1]) {
      const on = await page.evaluate((def) => {
        const g = window.__game;
        if (g.ultm.queue.current) return true;
        for (const u of g.b.units) if (u.side === 'hero' && u.def !== def) u.charge2 = 0;
        const u = g.b.units.find((h) => h.def === def && h.alive);
        if (u) { u.charge2 = 100; document.querySelector(`.fhRow[data-unit="${u.id}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
        return false;
      }, T.ult[0]);
      if (on) { ult = 0; marks.push([n / FPS, 'ult']); }
    }
    await tick(MS);
    const now = await page.evaluate(async () => {
      const g = window.__game, p = g.eid.p, v = document.querySelector('.ecFilm:not([data-gone])');
      const state = `${g.b.phase}${p ? (p.t < p.m.EXIT ? ' call' : p.t < p.m.STRIKE ? ' film' : ' strike') : ''}`;
      window.__sought = true;
      if (!v || !p) return state;
      if (v.readyState < 2) await new Promise((ok) => { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', ok, { once: true }); });
      if (p.t < p.m.EXIT) { v.style.visibility = 'hidden'; return state; }
      const at = Math.min(v.duration - 0.02, Math.max(0, (p.t - p.m.EXIT) / 1000));
      if (Math.abs(v.currentTime - at) < 0.004) return state;
      window.__sought = false;
      window.__want = at;
      v.addEventListener('seeked', () => (window.__sought = true), { once: true });
      v.currentTime = at;
      return state;
    });
    // (now and then the browser never says a seek is done: asked again, by the tool's clock, as the page's stands still)
    for (let i = 1; i <= 400 && !(await page.evaluate(() => window.__sought || !document.querySelector('.ecFilm:not([data-gone])'))); i++) {
      if (i % 100 === 0) await page.evaluate(() => { const v = document.querySelector('.ecFilm:not([data-gone])'); if (v) v.currentTime = window.__want + 0.001; });
      await new Promise((ok) => setTimeout(ok, 10));
    }
    if (now !== was) marks.push([n / FPS, (was = now)]);
    const buf = await page.screenshot({ type: 'jpeg', quality: 96 });
    if (!ff.stdin.write(buf)) await new Promise((ok) => ff.stdin.once('drain', ok));
    n++;
  }
  ff.stdin.end();
  await enc;
  const pcm = await page.evaluate(async () => {
    const s = window.__snd;
    if (!s) return null;
    const b = await OfflineAudioContext.prototype.startRendering.call(s.c);
    const out = new Int16Array(b.length * 2), l = b.getChannelData(0), r = b.getChannelData(1);
    for (let i = 0; i < b.length; i++) { out[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; out[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; }
    const u = new Uint8Array(out.buffer);
    let str = '';
    for (let i = 0; i < u.length; i += 32768) str += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
    return btoa(str);
  });
  if (!pcm || from < 0) throw new Error('no sound was made');
  writeFileSync(`${DIR}/${name}.pcm`, Buffer.from(pcm, 'base64'));
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 's16le', '-ar', '48000', '-ac', '2', '-ss', (from / 1000).toFixed(3), '-i', `${DIR}/${name}.pcm`, '-t', String(n / FPS), `${DIR}/${name}.wav`]);
  rmSync(`${DIR}/${name}.pcm`);
  writeFileSync(`${DIR}/${name}.json`, JSON.stringify(marks.map(([at, what]) => [Number(at.toFixed(2)), what])));
  console.log(name, n, 'frames', JSON.stringify(marks.map(([at, what]) => [Number(at.toFixed(2)), what])));
  await ctx.close();
}
for (const n of names) await take(n).catch((e) => { errors++; console.log(n, 'FAILED', e.message); });
await browser.close();
srv.close();
process.exit(errors ? 1 : 0);
