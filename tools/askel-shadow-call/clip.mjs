// ASKEL-SHADOW-CALL (docs/notes/askel-shadow-call.md): a call filmed from a real fight, a frame at a time on a clock of our own (so the clip is whole on
// any machine), with its sound laid from the cues the page asked for; and the checks of it: the strike on the cut, a skip, a wave that
// ends on the strike, reduced motion, no film in hand.
//   npm run web && node tools/askel-shadow-call/clip.mjs [--style shadow|now] [--stage 14] [--short] [--size 393x852] [--dsf 2] [--out dir] [--check]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), has = (k) => args.includes(k), opt = (k, d) => (has(k) ? args[args.indexOf(k) + 1] : d);
const ROOT = process.env.ROOT ?? 'out/web', OUT = opt('--out', 'out/askel-shadow-call'), [W, H] = opt('--size', '393x852').split('x').map(Number), DSF = Number(opt('--dsf', '2')), FPS = 24;
mkdirSync(OUT, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', opus: 'audio/ogg', css: 'text/css', mp4: 'video/mp4' };
const srv = createServer((q, r) => { const p = `${ROOT}/` + (decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'); if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' }); r.end(readFileSync(p)); });
await new Promise((ok) => srv.listen(0, ok));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'], xp = Math.round(30 * 39 * 40 * 4);
let faults = 0; const fault = (m) => { faults++; console.log('FAULT', m); };

/** A fight, the horn full, stopped on a clock of ours just before it is blown. */
async function fight({ style, stage, short, reduced = false }) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, hasTouch: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); page.on('pageerror', (e) => fault(`page: ${e.message}`)); page.on('response', (r) => r.status() === 404 && fault(`404 ${r.url()}`));
  await page.addInitScript(([owned, xp, short]) => {
    let z = 0x2545f491; Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('set')) return; sessionStorage.setItem('set', '1'); localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), eidolons: { horn: 1000, bound: ['askel'], chosen: 'askel', confirmed: true, ...(short ? { seen: ['askel'] } : {}) } }));
    localStorage.setItem('lotf-tips-off', '1'); localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, ...(short ? { eidolonFull: false } : {}) }));
  }, [PARTY, xp, short]);
  await page.goto(`http://localhost:${srv.address().port}/`, { timeout: 240000 }); await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 }); await page.waitForTimeout(1500);
  const gotIt = async () => { for (let i = 0; i < 10; i++) { if (!(await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Got it|Close|.? ?Close$)/.test((x.textContent ?? '').trim()) && x.getClientRects().length); b?.click(); return !!b; }))) return; await page.waitForTimeout(150); } };
  await page.evaluate(() => {
    document.getElementById('tipSkip')?.click(); const g = window.__game, seen = new Map(); window.__cues = []; window.__at = 0;
    window.__step = async (ms) => {
      // (a machine slower than a phone: the film is given the time to be decoded, which the page's own clock would not wait for)
      for (let i = 0, f = document.querySelector('.ecFilm:not(.tear)'); f && f.readyState < 2 && i < 200; i++) await new Promise((ok) => setTimeout(ok, 25));
      for (let t = 0; t < ms - 0.5; t += 1000 / 48) { const d = 1000 / 48; g.frame(d, d); window.__at += d;
        for (const a of new Set([...seen.keys(), ...document.getAnimations()])) { if (!a.effect?.target?.isConnected || a.playState === 'idle') continue; if (a.effect.target.closest?.('.ecLayer.stop')) { if (a.playbackRate !== 0) a.playbackRate = 0; continue; } const at = seen.has(a) ? seen.get(a) + d : 0; seen.set(a, at); if (a.playbackRate !== 0) a.playbackRate = 0; a.currentTime = at; } }
      // (the film is set to the call's own clock and waited for: a real page plays it, and only sets it right when it drifts)
      const v = document.querySelector('.ecFilm:not(.tear)'), p = g.eid.p; if (v && p && p.t >= p.m.EXIT && p.t < p.m.STRIKE) { v.pause(); const want = (p.m.BARS ? 4.45 : 1.6) - (p.m.STRIKE - p.t) / 1000; if (Math.abs(v.currentTime - want) > 0.005) { const done = new Promise((ok) => v.addEventListener('seeked', ok, { once: true })); v.currentTime = want; await Promise.race([done, new Promise((ok) => setTimeout(ok, 1500))]); } v.style.visibility = 'visible'; }
      g.app.render();
    };
  });
  await page.evaluate(([party, stage]) => { const g = window.__game; g.app.ticker.start(); const r = JSON.parse(JSON.stringify(g.run)); Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 }); document.getElementById('home').hidden = true; g.startRun(r); g.autoArrange(true); }, [PARTY, stage]);
  await page.waitForTimeout(800); await gotIt();
  if (style === 'shadow') { const ok = await page.evaluate(() => { const e = window.__game.eid; e.style = 'shadow'; return e.warmShadow('askel'); }); if (!ok) fault('the film was not fetched'); }
  await page.evaluate(() => { document.getElementById('fight').click(); window.__game.watchLoop = () => {}; window.__game.app.ticker.stop(); });
  for (let i = 0; i < 4; i++) { await page.evaluate(() => window.__step(64)); await page.waitForTimeout(250); await gotIt(); }
  await page.evaluate(() => window.__step(3400)); await gotIt(); if (await page.evaluate(() => !!document.querySelector('.omVeil:not([hidden])'))) fault('a card stands over the fight'); return { ctx, page };
}
const blow = async (page) => { await page.evaluate(() => document.querySelector('.ehFight').click()); for (let i = 0; i < 40; i++) { if (await page.evaluate(() => { const n = [...document.querySelectorAll('[data-eidolon], .hfNode, .ehNode')].find((x) => x.getClientRects().length); if (n && !window.__game.eid.playing) n.click(); return window.__game.eid.playing; })) return; await page.waitForTimeout(100); await page.evaluate(() => window.__step(21)); } fault('the horn was not answered'); };
const look = (page) => page.evaluate(() => { const g = window.__game, p = g.eid.p, v = document.querySelector('.ecFilm:not(.tear)'); return { t: p && Math.round(p.t), strike: p?.m.STRIKE, resume: p?.m.RESUME, struck: p?.struckDone ?? null, film: !!v && v.style.visibility === 'visible', phase: g.b.phase, foes: g.b.units.filter((u) => u.side === 'foe' && u.alive).length, hp: g.b.units.filter((u) => u.side === 'foe').reduce((n, u) => n + Math.max(0, u.hp), 0) }; });

if (has('--check')) {
  { // the strike lands on the cut and not before; the fight then goes on
    const { ctx, page } = await fight({ style: 'shadow', stage: 14, short: false }); const at0 = await look(page); await blow(page); let first = null, filmMs = 0, last = null; for (let i = 0; i < 400; i++) { await page.evaluate(() => window.__step(21)); const l = await look(page); if (l.film) filmMs += 21; if (l.film && !l.struck && l.hp !== at0.hp && l.t < l.strike - 30) fault('a foe was hurt under the film'); if (l.struck && !l.film && first === null) first = l; if (l.t === null) { last = l; break; } } console.log('full', JSON.stringify({ filmMs, first, last })); if (!first || first.t > first.strike + 60 || first.hp >= at0.hp) fault('the blow did not land on the cut'); if (!last) fault('the call never ended'); await ctx.close(); }
  { // skipped half-way: the film goes at once, the strike still lands
    const { ctx, page } = await fight({ style: 'shadow', stage: 14, short: true }); const at0 = await look(page); await blow(page); await page.evaluate(() => window.__step(21)); await page.evaluate(() => window.__step(680)); const a = await look(page); await page.evaluate(() => document.querySelector('.ecLayer').click()); await page.evaluate(() => window.__step(21)); const b = await look(page); await page.evaluate(() => window.__step(700)); const c = await look(page); console.log('skip', JSON.stringify({ a, b, c })); if (!a.film || b.film || !(c.hp < at0.hp)) fault('skip'); await ctx.close(); }
  { // a plain wave that ends on the strike: the blow is still seen, the call ends, the result comes
    const { ctx, page } = await fight({ style: 'shadow', stage: 3, short: false }); await page.evaluate(() => window.__game.b.units.forEach((u) => u.side === 'foe' && (u.hp = 1))); await blow(page); console.log('blown', JSON.stringify(await look(page))); await page.evaluate(() => window.__step(21)); await page.evaluate(() => window.__step(4820)); console.log('at the end of the film', JSON.stringify(await look(page))); let seen = 0, done = null; for (let i = 0; i < 150; i++) { await page.evaluate(() => window.__step(21)); const l = await look(page); if (l.struck && !l.film) seen += 21; if (l.t === null) { done = l; break; } } console.log('ends', JSON.stringify({ blowSeenMs: seen, done })); if (seen < 500 || !done || done.foes) fault('a wave that ends on the strike'); await ctx.close(); }
  { // less motion asked for: today's still version
    const { ctx, page } = await fight({ style: 'shadow', stage: 14, short: false, reduced: true }); await blow(page); if (await page.evaluate(() => !!document.querySelector('.ecFilm') || !document.querySelector('.ecLayer.still'))) fault('reduced motion was given the film'); console.log('reduced ok'); await ctx.close(); }
  { // the default is today's call
    const { ctx, page } = await fight({ style: 'now', stage: 14, short: false }); await blow(page); if (await page.evaluate(() => !!document.querySelector('.ecFilm') || !document.querySelector('.ecLayer.epic'))) fault("the default is not today's call"); console.log('default ok'); await ctx.close(); }
} else {
  const style = opt('--style', 'shadow'), short = has('--short'), name = opt('--name', `${style}${short ? '-short' : ''}`), dir = `${OUT}/frames-${name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const { ctx, page } = await fight({ style, stage: Number(opt('--stage', '14')), short }); let n = 0; const shot = async () => { await page.screenshot({ path: `${dir}/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 95, timeout: 180000 }); };
  for (let i = 0; i < 12; i++) { await page.evaluate((d) => window.__step(d), 1000 / FPS); await shot(); }
  const from = n; await blow(page); let after = 0; const marks = {}; while (after < 40 && n < 500) { await page.evaluate((d) => window.__step(d), 1000 / FPS); await shot(); const l = await look(page); if (l.film && marks.film === undefined) marks.film = n; if (l.struck && marks.strike === undefined) marks.strike = n; if (l.t === null) after++; }
  writeFileSync(`${dir}/marks.json`, JSON.stringify({ fps: FPS, from, ...marks, n })); console.log(name, JSON.stringify({ from: from / FPS, film: marks.film / FPS, strike: marks.strike / FPS, end: n / FPS })); await ctx.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', `${dir}/%04d.jpg`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2', `${OUT}/${name}-silent.mp4`]);
  if (style === 'shadow') { // (its sound: the cues the page asks for, from their recordings, at their times; the fight's music under them, ducked as the page ducks it)
    const src = readFileSync('src/eidolonShadowRules.ts', 'utf8'), cut = src.slice(src.indexOf(short ? 'short: { file' : 'full: { file')), cues = [...cut.split(']], hush')[0].matchAll(/\[(\d+), '(\w+)'/g)].map((m) => [Number(m[1]) / 1000, m[2]]), film = marks.film / FPS;
    const list = [...(short ? [] : [[from / FPS, 'horn']]), ...cues.map(([t, c]) => [film + t, c]), [marks.strike / FPS, 'fireBoom'], [marks.strike / FPS, 'ultImpact']].filter(([, c]) => existsSync(`src/sfx/cues/${c}-1.opus`));
    const [h0, h1] = cut.match(/hush: \[(\d+), (\d+)\]/).slice(1).map((v) => film + Number(v) / 1000);   // (down in about a third of a second; back over a second, from the roar)
    const f = [`[1:a]atrim=20:${20 + n / FPS},asetpts=PTS-STARTPTS,volume='if(between(t,${h0},${h1 + 0.3}),0.36*exp(-(t-${h0})/0.117),if(gt(t,${h1 + 0.3}),0.6*(1-exp(-(t-${h1 + 0.3})/0.333)),if(gt(t,${from / FPS}),0.36,0.6)))':eval=frame[m]`, ...list.map(([t, c], i) => `[${i + 2}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${Math.max(0, Math.round(t * 1000))}:all=1[c${i}]`), `[m]${list.map((_, i) => `[c${i}]`).join('')}amix=inputs=${list.length + 1}:normalize=0,volume=1.5,alimiter=limit=0.85:level=false,aresample=48000[a]`];
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${OUT}/${name}-silent.mp4`, '-i', 'src/audio/battle.opus', ...list.flatMap(([, c]) => ['-i', `src/sfx/cues/${c}-1.opus`]), '-filter_complex', f.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-t', String(n / FPS), '-movflags', '+faststart', `${OUT}/${name}.mp4`]); console.log('sound:', list.map(([t, c]) => `${c} ${t.toFixed(2)}`).join(', '));
  }
}
console.log('faults:', faults); await browser.close(); srv.close(); process.exit(faults ? 1 : 0);
