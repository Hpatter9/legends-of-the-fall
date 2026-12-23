// ASKEL-SHADOW-CALL (docs/notes/askel-shadow-call.md): a call filmed from a real fight, a frame at a time on a clock of our own (so the clip is whole on
// any machine), with its sound laid from the cues the page asked for; and the checks of it: the strike on the cut, a skip, a wave that
// ends on the strike, reduced motion, no film in hand.
//   npm run web && node tools/askel-shadow-call/clip.mjs [--style film|now] [--stage 14] [--short] [--size 393x852] [--dsf 2] [--out dir] [--pick askel|nivra|voltara|gorm] [--own: the Eidolon's own switch] [--low: a phone short of memory] [--check]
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
const PICK = opt('--pick', 'askel'), PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'], xp = Math.round(30 * 39 * 40 * 4);
let faults = 0; const fault = (m) => { faults++; console.log('FAULT', m); };

/** A fight, the horn full, stopped on a clock of ours just before it is blown. */
async function fight({ style, stage, short, reduced = false, tip = false }) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, hasTouch: true, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); page.on('pageerror', (e) => fault(`page: ${e.message}`)); page.on('response', (r) => r.status() === 404 && fault(`404 ${r.url()}`));
  if (has('--low')) await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }));
  await page.addInitScript(([owned, xp, short, pick, tip]) => {
    let z = 0x2545f491; Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('set')) return; sessionStorage.setItem('set', '1'); localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ ...(tip ? { firstSteps: { done: [], ran: true, off: true } } : {}), seed: 7, crowns: 1200, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: tip ? 3 : 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), eidolons: { horn: 1000, bound: [pick], chosen: pick, confirmed: true, ...(short ? { seen: [pick] } : {}) } }));
    localStorage.setItem('lotf-tips-off', '1'); if (tip) localStorage.setItem('legends.tips', JSON.stringify(['home', 'deploy', 'fight', 'summon', 'crowns', 'talents', 'castle', 'spellbook', 'stash', 'recycle', 'retry', 'autoReplay', 'runes'])); localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, ...(short ? { eidolonFull: false } : {}) }));
  }, [PARTY, xp, short, PICK, tip]);
  await page.goto(`http://localhost:${srv.address().port}/`, { timeout: 240000 }); await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 }); await page.waitForTimeout(1500);
  const gotIt = async () => { for (let i = 0; i < 10; i++) { if (!(await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Got it|Close|.? ?Close$)/.test((x.textContent ?? '').trim()) && !x.closest('#tip') && x.getClientRects().length); b?.click(); return !!b; }))) return; await page.waitForTimeout(150); } };
  await page.evaluate(() => {
    document.getElementById('tipSkip')?.click(); const g = window.__game, seen = new Map(); window.__cues = []; window.__at = 0;
    window.__step = async (ms) => {
      // (a machine slower than a phone: the film is given the time to be decoded, which the page's own clock would not wait for)
      for (let i = 0, f = document.querySelector('.ecFilm:not([data-gone])'); f && f.readyState < 2 && i < 200; i++) await new Promise((ok) => setTimeout(ok, 25));
      for (let t = 0; t < ms - 0.5; t += 1000 / 48) { const d = 1000 / 48; g.frame(d, d); window.__at += d;
        for (const a of new Set([...seen.keys(), ...document.getAnimations()])) { if (!a.effect?.target?.isConnected || a.playState === 'idle') continue; if (a.effect.target.closest?.('.ecLayer.stop')) { if (a.playbackRate !== 0) a.playbackRate = 0; continue; } const at = seen.has(a) ? seen.get(a) + d : 0; seen.set(a, at); if (a.playbackRate !== 0) a.playbackRate = 0; a.currentTime = at; } }
      // (the film is set to the call's own clock and waited for: a real page plays it, and only sets it right when it drifts)
      const v = document.querySelector('.ecFilm:not([data-gone])'), p = g.eid.p; if (v && p && p.t >= p.m.EXIT && p.t < p.m.STRIKE) { v.pause(); const want = (p.m.STRIKE - p.m.EXIT) / 1000 - (p.m.STRIKE - p.t) / 1000; if (Math.abs(v.currentTime - want) > 0.005) { const done = new Promise((ok) => v.addEventListener('seeked', ok, { once: true })); v.currentTime = want; await Promise.race([done, new Promise((ok) => setTimeout(ok, 1500))]); } v.style.visibility = 'visible'; }
      g.app.render();
    };
  });
  await page.evaluate(([party, stage]) => { const g = window.__game; g.app.ticker.start(); const r = JSON.parse(JSON.stringify(g.run)); Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 }); document.getElementById('home').hidden = true; g.startRun(r); g.autoArrange(true); }, [PARTY, stage]);
  await page.waitForTimeout(800); await gotIt();
  if (style === 'now') await page.evaluate(() => { window.__game.eid.style = 'now'; });
  if (style === 'film') { const ok = await page.evaluate(async ([id, own]) => { const e = window.__game.eid; if (!own) e.style = 'film'; for (let i = 0; i < 80; i++) { if (await e.warmShadow(id)) return true; await new Promise((ok) => setTimeout(ok, 100)); } return false; }, [PICK, has('--own')]); if (!ok) fault('the film was not fetched'); }
  await page.evaluate(() => { document.getElementById('fight').click(); window.__game.watchLoop = () => {}; window.__game.app.ticker.stop(); });
  for (let i = 0; i < 4; i++) { await page.evaluate(() => window.__step(64)); await page.waitForTimeout(250); await gotIt(); }
  await page.evaluate(() => window.__step(3400)); await gotIt(); if (await page.evaluate(() => !!document.querySelector('.omVeil:not([hidden])'))) fault('a card stands over the fight'); return { ctx, page };
}
const gotItIn = (page) => page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /^(Got it|Close|Skip)/.test((x.textContent ?? '').trim()) && x.getClientRects().length)?.click());
const blow = async (page) => { await page.evaluate(() => document.querySelector('.ehFight').click()); for (let i = 0; i < 40; i++) { if (await page.evaluate(() => { const n = [...document.querySelectorAll('[data-eidolon], .hfNode, .ehNode')].find((x) => x.getClientRects().length); if (n && !window.__game.eid.playing) n.click(); return window.__game.eid.playing; })) return; await page.waitForTimeout(100); await page.evaluate(() => window.__step(21)); } fault('the horn was not answered'); };
const look = (page) => page.evaluate(() => { const g = window.__game, p = g.eid.p, v = document.querySelector('.ecFilm:not([data-gone])'); return { t: p && Math.round(p.t), strike: p?.m.STRIKE, resume: p?.m.RESUME, struck: p?.struckDone ?? null, film: !!v && v.style.visibility === 'visible', phase: g.b.phase, foes: g.b.units.filter((u) => u.side === 'foe' && u.alive).length, hp: g.b.units.filter((u) => u.side === 'foe').reduce((n, u) => n + Math.max(0, u.hp), 0) }; });

// (one of them by its name, so that they can be run side by side: --check full | skip | end | reduced | tip | cards | now; all of them with none named)
const one = args[args.indexOf('--check') + 1], want = (n) => !one || one.startsWith('--') || one === n;
if (has('--check')) {
  if (want('full')) { // the strike lands on the cut and not before; the fight then goes on
    const { ctx, page } = await fight({ style: 'film', stage: 14, short: false }); const at0 = await look(page); await blow(page); let first = null, filmMs = 0, last = null; for (let i = 0, end = (await page.evaluate(() => window.__game.eid.p.m.RESUME)) + 1500; i * 21 < end; i++) { await page.evaluate(() => window.__step(21)); const l = await look(page); if (l.film) filmMs += 21; if (l.film && !l.struck && l.hp !== at0.hp && l.t < l.strike - 30) fault('a foe was hurt under the film'); if (l.struck && !l.film && first === null) first = l; if (l.t === null) { last = l; break; } } console.log('full', JSON.stringify({ filmMs, first, last })); if (!first || first.t > first.strike + 60 || first.hp >= at0.hp) fault('the blow did not land on the cut'); if (!last) fault('the call never ended'); await ctx.close(); }
  if (want('skip')) { // skipped half-way: the film goes at once, the strike still lands
    const { ctx, page } = await fight({ style: 'film', stage: 14, short: true }); const at0 = await look(page); await blow(page); await page.evaluate(() => window.__step(21)); await page.evaluate(() => window.__step(680)); const a = await look(page); await page.evaluate(() => document.querySelector('.ecLayer').click()); await page.evaluate(() => window.__step(21)); const b = await look(page); await page.evaluate(() => window.__step(700)); const c = await look(page); console.log('skip', JSON.stringify({ a, b, c })); if (!a.film || b.film || !(c.hp < at0.hp)) fault('skip'); await ctx.close(); }
  if (want('end')) { // a plain wave that ends on the strike: the blow is still seen, the call ends, the result comes
    const { ctx, page } = await fight({ style: 'film', stage: 3, short: false }); await page.evaluate(() => window.__game.b.units.forEach((u) => u.side === 'foe' && (u.hp = 1))); await blow(page); console.log('blown', JSON.stringify(await look(page))); await page.evaluate(() => window.__step(21)); await page.evaluate(() => window.__step(window.__game.eid.p.m.STRIKE - 71)); console.log('at the end of the film', JSON.stringify(await look(page))); let seen = 0, done = null; for (let i = 0; i < 150; i++) { await page.evaluate(() => window.__step(21)); const l = await look(page); if (l.struck && !l.film) seen += 21; if (l.t === null) { done = l; break; } } console.log('ends', JSON.stringify({ blowSeenMs: seen, done })); if (seen < 500 || !done || done.foes) fault('a wave that ends on the strike'); await ctx.close(); }
  if (want('reduced')) { // less motion asked for: today's still version
    const { ctx, page } = await fight({ style: 'film', stage: 14, short: false, reduced: true }); await blow(page); if (await page.evaluate(() => !!document.querySelector('.ecFilm:not([data-gone])') || !document.querySelector('.ecLayer.still'))) fault('reduced motion was given the film'); console.log('reduced ok'); await ctx.close(); }
  if (want('tip')) { // a save that has not seen the fight's tips: none is up from the horn to the end of the landing, and they come after it (unless the strike ended the wave: there is no fight for a fight's tip then)
    const { ctx, page } = await fight({ style: 'film', stage: 14, short: true, tip: true }); const up = () => page.evaluate(() => ({ tip: !document.getElementById('tip').hidden, playing: window.__game.eid.playing })); const before = await up(); await blow(page); let over = 0, after = false; for (let i = 0; i < 260 && !after; i++) { await page.evaluate(() => window.__step(42)); const n = await up(); if (n.playing && n.tip) over++; if (!n.playing && n.tip) after = true; }
    console.log('tip', JSON.stringify({ before: before.tip, picturesOverTheCall: over, after })); if (over) fault('a tip came up over the call'); const on = await page.evaluate(() => window.__game.b.phase === 'fight'); if (!after && !on) console.log('the strike ended the wave: no tip was due'); if (!after && on) fault('the tip never came back after the call'); await ctx.close();
  }
  if (want('cards')) { // the Decree full for the first time and Duchess come on to the field, all under a short call: no card of either until the landing is over, then both
    const { ctx, page } = await fight({ style: 'film', stage: 14, short: true, tip: true }); await blow(page);
    const armed = await page.evaluate(() => { const g = window.__game, m = g.meta, b = g.b; delete (m.tutorials ??= {}).decree; if (Array.isArray(m.tutorials)) m.tutorials = m.tutorials.filter((x) => x !== 'decree'); b.spells.decree ??= { used: false, fill: 0 }; b.spells.decree.used = false; b.spells.decree.fill = 100; b.spells.events.push({ kind: 'duchess', by: 1 }); return JSON.stringify([b.spells.decree, m.tutorials]); });
    const up = () => page.evaluate(() => ({ playing: window.__game.eid.playing, wait: window.__game.afterCall.map((e) => e.kind), decree: !!document.getElementById('decreeCard'), duchess: document.body.classList.contains('dfUp'), quip: !!document.querySelector('#quip.on') }));
    let over = 0, waited = false; const came = { decree: false, duchess: false }; for (let i = 0; i < 300 && !(came.decree && came.duchess); i++) { await page.evaluate(() => window.__step(42)); const n = await up(); if (n.wait.includes('duchess')) waited = true; if (n.playing) { if (n.decree || n.duchess || n.quip) over++; } else { if (n.decree) came.decree = true; if (n.duchess) came.duchess = true; await gotItIn(page); } }
    console.log('cards', JSON.stringify({ armed, picturesOverTheCall: over, duchessWaited: waited, came })); if (over) fault('a card came up over the call'); if (!came.decree || !came.duchess) { if (await page.evaluate(() => window.__game.b.phase === 'fight')) fault('a card held back by the call never came'); else console.log('the strike ended the wave: no card of the fight was due'); } await ctx.close();
  }
  if (want('now')) { // the old call, when it is asked for
    const { ctx, page } = await fight({ style: 'now', stage: 14, short: false }); await blow(page); if (await page.evaluate(() => !!document.querySelector('.ecFilm:not([data-gone])') || !document.querySelector('.ecLayer.epic'))) fault("the old call did not play"); console.log('old call ok'); await ctx.close(); }
} else console.log('the clips are filmed by tools/eidolon-restage/film.mjs, with the sound the game itself plays');
console.log('faults:', faults); await browser.close(); srv.close(); process.exit(faults ? 1 : 0);
