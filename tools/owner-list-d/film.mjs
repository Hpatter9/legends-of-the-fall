// OWNER-LIST D (docs/notes/owner-list-d-2.md): films a busy fight, for the owner's list of faults. Two films:
//   --mode fight   the Orc Warband's boss wave with a party of level 40 (ultimates, falls, a boss): the screen shake, before and after;
//                  prints how far the board's picture was moved, at most, through the film.
//   --mode nivra   the same fight with the War Horn blown and Nivra called: the ice's glitter, before and after (--pick for another).
//
//   npm run web && node tools/owner-list-d/film.mjs --mode fight --out docs/samples/owner-list-d/shake-after.webm
//   ROOT=<another build's folder> films an older build beside this one. The setting-up is EIDOLON-SMOOTH's (tools/eidolon-smooth/measure.mjs).
import { createRequire } from 'node:module';
import { settled } from '../lib/settledSave.mjs';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const MODE = opt('--mode', 'fight');
const OUT = opt('--out', `docs/samples/owner-list-d/${MODE}.webm`);
const PICK = opt('--pick', 'nivra');
const SECS = Number(opt('--secs', 14));
const SAVER = false, SHORT = false;
const [W, H] = opt('--size', '393x852').split('x').map(Number);
const PORT = Number(process.env.PORT ?? 9183);
const root = process.env.ROOT ?? 'out/web';
const TMP = `${dirname(OUT)}/.film-${process.pid}`;
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const PARTY = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];


async function take(pick) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, recordVideo: { dir: TMP, size: { width: W, height: H } } });
  const page = await ctx.newPage();
  const began = Date.now();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([owned, xp, eid, saver, short, settledParts]) => {
    if (sessionStorage.getItem('es-set')) return;
    sessionStorage.setItem('es-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(Object.assign({ seed: 7, crowns: 1200, unlocked: owned, party: owned.slice(0, 5), pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs', 'undead', 'beasts'], eidolons: eid }, settledParts)));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, ...(short ? { eidolonFull: false } : {}), ...(saver ? { saver: true } : {}) }));
  }, [PARTY, xpAt(40), { horn: 1000, bound: process.env.BOUND === 'all' ? ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'] : [pick], chosen: process.env.CHOSEN ?? pick, confirmed: true, ...(SHORT ? { seen: [pick] } : {}) }, SAVER, SHORT, settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 } })]);
  await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.mouse.click(196, 300);
  const gotIt = async () => { for (let i = 0; i < 10; i++) { const had = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Got it|Skip)$/.test((x.textContent ?? '').trim()) && x.offsetParent); b?.click(); return !!b; }); if (!had) break; await page.waitForTimeout(450); } };
  await page.evaluate(([party]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 15, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => {}); // (the home page left as the game leaves it: its painted scenes stopped)
    g.startRun(r);
    g.autoArrange(true);
  }, [PARTY]);
  // (three seconds of placing the heroes, as a player takes at the least: what is made ready ahead is made ready here)
  await page.waitForTimeout(900);
  await gotIt();
  // (EIDOLON-HORN: the deploy screen's frames, its pictures warmed as the board is first seen)
  await page.waitForTimeout(2100);
  // (a boss's film or its entrance may play first: skipped, and the fight waited for)
  for (let i = 0; i < 40; i++) { await gotIt(); if (await page.evaluate(() => { const b = document.getElementById('fight'); return !!b && !!b.offsetParent && !document.querySelector('.scene, #scene, .cine'); })) break; await page.waitForTimeout(300); }
  await page.evaluate(() => document.getElementById('fight').click());
  const cut = (Date.now() - began) / 1000;
  await page.waitForTimeout(600);
  await gotIt();
  // (both sides outlast the measure: the wave must not end under the call)
  // (the heroes outlast the film; the foes fall as they fall, so the film has its falls. With an Eidolon to call, both sides outlast it.)
  await page.evaluate((all) => { for (const u of window.__game.b.units) if (all || u.side === 'hero') { u.maxHp *= all ? 50 : 4; u.hp = u.maxHp; } }, MODE !== 'fight');
  // (how far the board's picture is moved by the fight's shake, read every frame)
  await page.evaluate(() => { const m = (window.__shk = { most: 0, moved: 0, frames: 0 }); const tick = () => { const f = window.__game?.fx; if (f) { const d = Math.hypot(f.shakeX, f.shakeY); m.frames++; if (d > 0.01) m.moved++; m.most = Math.max(m.most, d); } requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  if (MODE === 'fight') await page.waitForTimeout(SECS * 1000);
  else {
    await page.waitForTimeout(2500);
    await page.evaluate(() => document.querySelector('.ehFight')?.click());
    await page.waitForTimeout(500);
    await page.evaluate((id) => document.querySelector(`.hfNode[data-id='${id}']`)?.click(), pick);
    await page.waitForTimeout(1200);
    for (let i = 0; i < 130; i++) { if (!(await page.evaluate(() => !!document.querySelector('.ecLayer, .ecBoard, .ecPass')))) break; await page.waitForTimeout(100); }
    await page.waitForTimeout(1500);
  }
  const shk = await page.evaluate(() => window.__shk);
  const video = page.video();
  await ctx.close();
  mkdirSync(dirname(OUT), { recursive: true });
  // (the film is cut to the fight: the loading and the deploy screen are left out)
  const raw = await video.path();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(Math.max(0, cut - 0.5)), '-i', raw, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '38', '-an', OUT]);
  rmSync(TMP, { recursive: true, force: true });
  return { shk, errors };
}
const t = await take(PICK);
console.log(`${MODE} (${root}) filmed to ${OUT}: the board's picture moved in ${t.shk.moved} of ${t.shk.frames} frames, ${t.shk.most.toFixed(1)} px at most`);
if (t.errors.length) console.log('  errors', t.errors);
await browser.close();
srv.close();
