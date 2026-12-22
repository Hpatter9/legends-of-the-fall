// FIX-FIRST-HOUR (docs/notes/fix-first-hour.md): does the game play with no connection? The owner plays on planes, so every file the page
// fetches by URL must be in the service worker's list (`FILES`, written into out/web/sw.js by build.mjs).
//
//   npm run web && node tools/fix-first-hour/offline.mjs [--static] [--no-offline | --only-offline] [--update | --only-update]      (ROOT=out/web, OUT=out/fix-first-hour)
//
// Four checks, each failing the tool (exit 1) with the files named:
//   1. the list: every file the build wrote for the page is in FILES, and every file in FILES was written (`--static` stops here; the
//      test `fix-first-hour` runs the same check when out/web is there);
//   2. the tour, online: a brand-new save (the title, the film, the king, the band, a fight), then a long-played one through every tab,
//      every screen the camp opens, every button on each, a fight on every army's land with spells, ultimates and an Eidolon, a draw, every
//      film and every track: each request the page makes is recorded, and one for a file not in FILES, one answered 404, or one to another
//      site fails;
//   3. the tour again with the server stopped (after the page, opened as an installed app is, has kept the whole game), then every file
//      of the list asked of the worker one by one (each film, track and painting): any request that fails, any picture that does not
//      load, any page error fails;
//   4. `--update`: a new version arrives while a run is on (the server swapped to a second build under another version's name): the page
//      on show keeps playing, nothing it asks for fails, the run is still in the save, and the next start is the new version, offline too.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { chromiumPath } from '../lib/browser.mjs';
import { settled } from '../lib/settledSave.mjs';
import { listedFiles as listedIn, listFaults as faultsIn } from './list.mjs';
const { chromium } = createRequire(existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/' : import.meta.url)('playwright');

const args = process.argv.slice(2);
const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'out/fix-first-hour';
const PORT = Number(process.env.PORT ?? 8731);
mkdirSync(OUT, { recursive: true });

/* ------------------------------------------------------------------ 1. the list (`list.mjs`) */
const listedFiles = () => listedIn(ROOT);
const listFaults = () => faultsIn(ROOT);

async function main() {
  let failed = false;
  const fail = (what, list) => { if (!list.length) return; failed = true; console.log(`FAIL ${what} (${list.length}):`); for (const x of list.slice(0, 40)) console.log(`   ${x}`); if (list.length > 40) console.log(`   … and ${list.length - 40} more`); };
  const lf = listFaults();
  console.log(`1. the list: ${lf.listed} files listed, ${lf.built} built`);
  fail('built for the page but not in FILES', lf.unlisted);
  fail('in FILES but not built', lf.missing);
  fail('in FILES twice', lf.twice);
  if (args.includes('--static')) process.exit(failed ? 1 : 0);

  const listed = new Set(listedFiles());
  // (`--only-update`: the fourth check alone)
  if (args.includes('--only-update')) { await update(`http://localhost:${PORT}/`, listed, fail); console.log(failed ? 'FAILED' : 'OK: a new version mid-run breaks nothing'); process.exit(failed ? 1 : 0); }
  const server = serve(ROOT, PORT);
  const base = `http://localhost:${PORT}/`;
  const profile = `${OUT}/profile`;
  rmSync(profile, { recursive: true, force: true });
  const ctx = await chromium.launchPersistentContext(profile, {
    executablePath: chromiumPath(), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
    viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true,
  });
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  const cdp = await ctx.newCDPSession(page);
  // (opened as an installed app is: the page tells the worker so, and the worker keeps the whole game, `sw.js`)
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] });
  const rec = { asked: new Map(), bad: [], errors: [], where: 'start' };
  page.on('pageerror', (e) => rec.errors.push(`${rec.where}: ${e.message}`));
  page.on('request', (r) => {
    const u = r.url();
    if (/^(data|blob):/.test(u)) return;
    if (!u.startsWith(base)) return void rec.bad.push(`${rec.where}: another site asked: ${u}`);
    const path = decodeURIComponent(new URL(u).pathname.slice(1)) || '.';
    if (!rec.asked.has(path)) rec.asked.set(path, rec.where);
  });
  page.on('requestfailed', (r) => { const u = r.url(); if (/^blob:/.test(u) || /ERR_ABORTED/.test(r.failure()?.errorText ?? '')) return; rec.bad.push(`${rec.where}: failed: ${u.replace(base, '')} (${r.failure()?.errorText})`); });
  page.on('response', (r) => { if (r.status() >= 400) rec.bad.push(`${rec.where}: answered ${r.status()}: ${r.url().replace(base, '')}`); });

  /* ---------------------------------------------------------------- 2. the tour, online */
  // (`--only-offline`: the page opened once online, no tour, then the third check alone: the two tours can then run side by side)
  if (args.includes('--only-offline')) await page.goto(base, { timeout: 180000 });
  else {
  console.log('2. the tour, online');
  await tour(page, rec, base, { fresh: true });
  const outside = [...rec.asked].filter(([p]) => !listed.has(p) && p !== 'sw.js' && p !== 'index.html').map(([p, where]) => `${p}   (first asked: ${where})`);
  console.log(`   ${rec.asked.size} files asked for, ${[...rec.asked.keys()].filter((p) => listed.has(p)).length} of them in FILES`);
  fail('asked for by the page but not in FILES', outside);
  fail('requests that went wrong online', rec.bad.splice(0));
  fail('page errors online', rec.errors.splice(0));
  writeFileSync(`${OUT}/asked.json`, JSON.stringify(Object.fromEntries(rec.asked), null, 1));
  }

  if (!args.includes('--no-offline')) {
    /* -------------------------------------------------------------- 3. the tour, offline */
    // (the worker keeps the whole game once told the page is installed: wait for its cache to hold every file)
    const whole = different(listed);
    const kept = await keptAll(page, whole);
    console.log(`3. the tour, offline: the worker holds ${kept} of the game's ${whole} different files (${listed.size} names)`);
    if (kept < whole) fail('the worker did not keep the whole game', [`${kept} of ${whole}`]);
    await new Promise((ok) => { server.closeAllConnections?.(); server.close(ok); });
    rec.asked.clear();
    await tour(page, rec, base, { fresh: true, offline: true });
    console.log(`   ${rec.asked.size} files asked for with the server stopped`);
    fail('requests that failed offline', rec.bad.splice(0));
    fail('page errors offline', rec.errors.splice(0));
    // (and every file of the list asked of the worker, one by one: each film, each track, each painting, whether the tour reached it or not)
    rec.where = 'offline, the whole list';
    const lost = await page.evaluate(async (files) => {
      const out = [];
      for (let i = 0; i < files.length; i += 24) await Promise.all(files.slice(i, i + 24).map((f) => fetch(f).then(async (r) => { if (!r.ok || (await r.arrayBuffer()).byteLength === 0) out.push(`${f} (${r.status})`); }, (e) => out.push(`${f} (${e.message})`))));
      return out;
    }, [...listed].filter((f) => f !== '.'));
    fail('files of the list the worker could not give offline', lost);
    const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map((i) => i.getAttribute('src').slice(0, 120)));
    fail('pictures on the page that did not load offline', broken);
  }
  await ctx.close();
  await new Promise((ok) => { try { server.closeAllConnections?.(); server.close(ok); } catch { ok(); } });
  if (args.includes('--update')) await update(base, listed, fail);
  console.log(failed ? 'FAILED' : 'OK: the game plays offline');
  process.exit(failed ? 1 : 0);
}

/* ------------------------------------------------------------------ the server */

function serve(root, port) {
  const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/manifest+json', ogg: 'audio/ogg', opus: 'audio/ogg', mp4: 'video/mp4', css: 'text/css' };
  const state = { root };
  const srv = createServer((q, r) => {
    let name = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html';
    // (the next version, for `--update`: its own sw.js and game.js, its renamed pictures under their new names only)
    const nx = state.next;
    if (nx && (name === 'sw.js' || name === 'game.js')) { const body = Buffer.from(name === 'sw.js' ? nx.sw : nx.game); r.writeHead(200, { 'content-type': 'text/javascript', 'content-length': body.length, 'cache-control': 'no-cache' }); return r.end(body); }
    if (nx?.gone.has(name)) { r.writeHead(404); return r.end(); }
    if (nx?.back.has(name)) name = nx.back.get(name);
    const p = `${state.root}/${name}`;
    if (!existsSync(p) || statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    const size = statSync(p).size;
    const type = types[p.split('.').pop()] ?? 'application/octet-stream';
    const range = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? '');
    if (range) { const a = Number(range[1]); const b = range[2] ? Number(range[2]) : size - 1; r.writeHead(206, { 'content-type': type, 'content-range': `bytes ${a}-${b}/${size}`, 'accept-ranges': 'bytes', 'content-length': b - a + 1 }); return createReadStream(p, { start: a, end: b }).pipe(r); }
    r.writeHead(200, { 'content-type': type, 'content-length': size, 'cache-control': 'no-cache' });
    createReadStream(p).pipe(r);
  }).listen(port);
  srv.state = state;
  return srv;
}

/* ------------------------------------------------------------------ the tour */

const HEROES = (() => { const u = readFileSync('src/sim/units.ts', 'utf8'); const list = (n) => [...(u.match(new RegExp(`export const ${n}[^=]*= \\[([^\\]]*)\\]`))?.[1] ?? '').matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]); return [...new Set([...list('HEROES'), ...list('ALL_HEROES'), ...list('MYTHIC_KINDS')])]; })();
const ARMIES = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'];
const EIDOLONS = ['askel', 'nivra', 'aurelan', 'voltara', 'gorm', 'vaelkhar'];
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));

/** A long-played save: every hero owned and past level 30, every army met, the castle raised, stones and crowns to spend. */
function richSave() {
  const save = {
    seed: 7, crowns: 90000, stones: 40, unlocked: HEROES, party: HEROES.slice(0, 5), pulls: 0, dry: 0, dryMythic: 0,
    castle: { treasury: 3, barracks: 3, armoury: 3, mageTower: 3, stable: 3, library: 3, sanctum: 1, heroHall: 1, shrine: 1, reliquary: 1, chapel: 1 },
    shards: {}, stars: {}, xp: Object.fromEntries(HEROES.map((k) => [k, xpAt(32)])), bestStage: 30, daily: {}, bosses: [], achievements: [],
    armies: Object.fromEntries(ARMIES.map((a) => [a, { met: { 0: 7, 1: 3 }, best: 15 }])), armySeen: ARMIES, stash: [],
    eidolons: { bound: EIDOLONS, chosen: 'askel', confirmed: true, horn: 1000 },
  };
  return { ...save, ...settled(save) };
}

const DANGER = /start over|erase|reset|delete|wipe|reload|buy|purchase|restore|export|import|load a save|save code|privacy|terms|rate|share|sign|log ?in|replay the tutorial|show tips again/i;

async function tour(page, rec, base, { fresh = false, offline = false } = {}) {
  const at = (w) => { rec.where = (offline ? 'offline, ' : '') + w; };
  const wait = (ms) => page.waitForTimeout(ms);
  const tapSel = async (sel) => { const b = await page.locator(sel).filter({ visible: true }).first().boundingBox({ timeout: 1500 }).catch(() => null); if (!b) return false; await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); return true; };
  if (fresh) {
    // ---- a brand-new save, as a new player meets it
    at('a new save: the title');
    await page.goto(base, { timeout: 180000 }).catch((e) => rec.bad.push(`${rec.where}: the page did not open: ${e.message}`));
    await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('legends.') || k.startsWith('lotf')) localStorage.removeItem(k); });
    await page.goto(base, { timeout: 180000 }).catch((e) => rec.bad.push(`${rec.where}: the page did not open: ${e.message}`));
    await page.waitForSelector('#titleBeat .omPrimary', { timeout: 120000 });
    await wait(1500);
    await tapSel('#titleBeat .omPrimary');
    at('a new save: the intro film');
    await page.waitForSelector('#filmHost video, #kingPick .kpKing', { timeout: 30000 });
    if (await page.$('#filmHost video')) {
      await wait(4000);
      const v = await page.evaluate(() => { const v = document.querySelector('#filmHost video'); return v ? { t: v.currentTime, err: v.error?.message ?? null } : null; });
      if (!v || v.err || v.t <= 0) rec.bad.push(`${rec.where}: the film did not play (${JSON.stringify(v)})`);
      await tapSel('#filmHost .efSkip');
    } else rec.bad.push(`${rec.where}: no film after Begin`);
    at('a new save: the king and the band');
    await page.waitForSelector('#kingPick .kpKing', { timeout: 30000 });
    await wait(600);
    await tapSel('#kingPick .kpKing');
    await wait(400);
    await tapSel('#kingPick .omPrimary');
    await page.waitForSelector('#starter .omChoice', { timeout: 30000 });
    await wait(600);
    await tapSel('#starter .omChoice');
    await wait(400);
    await tapSel('#starter .omPrimary');
    at('a new save: the first fight');
    await wait(5000);
    // (the guided steps done as they ask: hire, drag to the hand's tile, hire, drag, Fight!)
    for (let i = 0; i < 14; i++) {
      const c = await page.evaluate(() => { const hand = document.querySelector('#coach .coHand'); const card = document.querySelector('#coachCard .om'); if (!hand || !card) return null; const hx = parseFloat(hand.style.left), hy = parseFloat(hand.style.top); const dx = parseFloat(hand.style.getPropertyValue('--dx') || 'NaN'), dy = parseFloat(hand.style.getPropertyValue('--dy') || 'NaN'); const ring = document.querySelector('#coach .coRing').getBoundingClientRect(); const next = card.querySelector('.omPrimary:not(:disabled):not(.coWait)'); const nb = next?.getBoundingClientRect(); return { ring: [ring.left + ring.width / 2, ring.top + ring.height / 2], from: [hx, hy], to: Number.isFinite(dx) ? [hx + dx, hy + dy] : null, next: nb ? [nb.left + nb.width / 2, nb.top + nb.height / 2] : null, phase: document.body.dataset.phase }; });
      if (!c) { if ((await page.evaluate(() => document.body.dataset.phase)) === 'fight') break; await wait(800); continue; }
      if (c.next) await page.touchscreen.tap(...c.next);
      else if (c.to) await drag(page, c.from, c.to);
      else await page.touchscreen.tap(...c.ring);
      await wait(1300);
    }
    await page.evaluate(() => { const g = window.__game; if (g) g.speed = 3; });
    // (the Decree's card holds the fight the first time it fills: closed by its own button, as any card that comes up is)
    for (let i = 0; i < 150 && (await page.evaluate(() => window.__game?.b?.phase)) === 'fight'; i++) { await page.evaluate(() => document.querySelectorAll('.omVeil .omPrimary').forEach((b) => b.click())); await wait(2000); }
    if ((await page.evaluate(() => window.__game?.b?.phase)) === 'fight') rec.bad.push(`${rec.where}: the first fight did not end`);
    await wait(3000);
  }
  // ---- a long-played save
  at('the camp');
  await page.evaluate((save) => { for (const k of Object.keys(localStorage)) if (k.startsWith('legends.')) localStorage.removeItem(k); localStorage.setItem('legends.meta', JSON.stringify(save)); localStorage.setItem('lotf-tips-off', '1'); }, richSave());
  await page.goto(base, { timeout: 180000 }).catch((e) => rec.bad.push(`${rec.where}: the page did not open: ${e.message}`));
  await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('home').hidden, null, { timeout: 120000 }).catch(() => rec.bad.push(`${rec.where}: the camp did not open`));
  await wait(2500);
  const home = () => page.evaluate(() => { const g = window.__game; document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove()); g.home.open(); g.home.show('battle'); });
  /** Every button on the layer on top, pressed once each (and what that opens, one level down), backing out after each. */
  const pressed = new Set();
  const crawl = async (label, depth = 1) => {
    for (let n = 0; n < 60; n++) {
      const b = await page.evaluate(([danger, done]) => {
        const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); };
        const veils = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter(vis);
        const layer = veils.at(-1) ?? document.body;
        const key = (e) => `${layer.id || 'page'}|${e.id}|${(e.textContent ?? '').trim().slice(0, 28)}|${e.className}`;
        for (const e of layer.querySelectorAll('button, [role="button"], summary, .omChoice, .omPick, .omRow')) {
          if (!vis(e) || e.disabled || e.closest('#hmTabs') || e.classList.contains('omBack')) continue;
          const words = (e.textContent ?? '') + ' ' + (e.getAttribute('aria-label') ?? '');
          if (new RegExp(danger, 'i').test(words) || /^(close|‹ back|back|later|not now)$/i.test(words.trim())) continue;
          const k = key(e);
          if (done.includes(k)) continue;
          const r = e.getBoundingClientRect();
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (!top || !(top === e || e.contains(top) || top.contains(e))) continue;
          return { k, x: r.left + r.width / 2, y: r.top + r.height / 2, veils: veils.length };
        }
        return null;
      }, [DANGER.source, [...pressed]]);
      if (!b) return;
      pressed.add(b.k);
      at(`${label}: ${b.k.split('|')[2] || b.k.split('|')[1] || 'a button'}`);
      await page.touchscreen.tap(b.x, b.y);
      await wait(700);
      const now = await page.evaluate(() => ({ veils: [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter((e) => e.getBoundingClientRect().width > 0).length, home: !document.getElementById('home').hidden, phase: document.body.dataset.phase }));
      if (!now.home) return 'left';
      if (now.veils > b.veils) {
        if (depth > 0) await crawl(label, depth - 1);
        // (back out by the card's own way out)
        for (let i = 0; i < 4; i++) {
          const more = await page.evaluate((n) => { const vs = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter((e) => e.getBoundingClientRect().width > 0); if (vs.length <= n) return false; const v = vs.at(-1); const out = v.querySelector('.omBack') ?? [...v.querySelectorAll('button')].find((x) => /^(close|‹ back|back|got it|later|not now|continue|done)$/i.test(x.textContent.trim())); if (out) out.click(); else v.remove(); return true; }, b.veils);
          if (!more) break;
          await wait(350);
        }
      }
    }
  };
  const screens = [
    ['the Battle tab', (g) => g.home.show('battle')],
    ['the Rookery tab', (g) => g.home.show('recruit')],
    ['the Heroes tab', (g) => g.home.show('heroes')],
    ['the Castle tab', (g) => g.home.show('castle')],
    ['the Spells tab', (g) => g.home.show('spells')],
    ['the War Room', (g) => g.home.openArmies()],
    ...ARMIES.map((a) => [`the War Room: ${a}`, `(g) => g.home.openArmies('${a}')`]),
    ['the quest board', (g) => g.home.openQuests()],
    ['the quests\' ledger', (g) => g.home.openQuests('done')],
    ['the Hall of Heroes', (g) => g.home.openHall()],
    ['the Reliquary', (g) => g.home.openReliquary()],
    ['the Dark Council', (g) => g.home.openCouncil()],
    ['the gallery', (g) => g.home.openGallery()],
    ['the Shop', (g) => g.home.openShop()],
    ['the Codex', (g) => g.home.openCodex()],
    ['Settings', () => document.querySelector('#hmSettings, #settingsBtn, [aria-label="Settings"]')?.click()],
  ];
  /** The game up and at the camp (the page opened again if a button led away from it, or a start is still under way). */
  const ensure = async () => {
    if (await page.evaluate(() => !!window.__game?.home).catch(() => false)) return;
    await page.goto(base, { timeout: 180000 }).catch((e) => rec.bad.push(`${rec.where}: the page did not open: ${e.message}`));
    await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('home').hidden, null, { timeout: 120000 }).catch(() => rec.bad.push(`${rec.where}: the camp did not open`));
    await wait(1500);
  };
  const reopen = async () => { await page.goto(base, { timeout: 180000 }).catch(() => {}); await ensure(); };
  for (const [label, open] of screens) {
    at(label);
    await ensure();
    await home().catch(() => {});
    await wait(300);
    const err = await page.evaluate((src) => { try { (0, eval)(`(${src})`)(window.__game); return null; } catch (e) { return String(e.message ?? e); } }, typeof open === 'string' ? open : open.toString());
    if (err) { if (!offline) console.log(`   (${label}: ${err})`); continue; }
    await wait(1500);
    if ((await crawl(label)) === 'left') await reopen();
  }
  // (the camp's own tabs by touch too, whatever they are called)
  for (let i = 0; i < 5; i++) {
    at(`the camp's tab ${i + 1}`);
    await ensure();
    await home().catch(() => {});
    const b = await page.locator('#hmTabs .hmTab').nth(i).boundingBox().catch(() => null);
    if (!b) continue;
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await wait(1800);
    if ((await crawl(`the camp's tab ${i + 1}`)) === 'left') await reopen();
  }
  // ---- a draw at the Rookery, watched whole
  at('a draw at the Rookery');
  await ensure();
  await home().catch(() => {});
  // (the crawl has sent the save's ravens already: ten more put in hand)
  await page.evaluate(() => { const g = window.__game; g.meta.stones = Math.max(g.meta.stones ?? 0, 20); g.home.show('battle'); g.home.show('recruit'); }).catch(() => {});
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some((x) => /^Send 10 ravens/.test(x.textContent.trim()) && !x.disabled && x.getBoundingClientRect().width > 0), null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => document.querySelectorAll('.omVeil .omPrimary').forEach((b) => b.click()));
  await wait(800);
  const sent = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Send 10 ravens/.test(x.textContent.trim()) && !x.disabled && x.getBoundingClientRect().width > 0); b?.click(); return !!b; });
  if (!sent) rec.bad.push(`${rec.where}: no Send 10 ravens to press (on the screen: ${await page.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.textContent.trim().replace(/\s+/g, ' ').slice(0, 24) + (x.disabled ? ' [off]' : '')).slice(0, 14).join(' | '))})`);
  for (let i = 0; i < 50; i++) { await wait(1500); await page.touchscreen.tap(196, 430); if (i > 6 && !(await page.evaluate(() => document.body.classList.contains('revealUp') || !!document.querySelector('.rkFlight, #revealHost > *, .earnedArrival')))) break; }
  await reopen();
  // ---- a fight on every army's land: spells, ultimates, an Eidolon each
  for (const [i, army] of ARMIES.entries()) {
    for (const stage of [1, 8, 15]) {
      at(`a fight: ${army}, wave ${stage}`);
      const began = await page.evaluate(([army, stage, eid, party]) => {
        try {
          const g = window.__game;
          document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove());
          g.closeResult?.();
          if (g.meta.eidolons) Object.assign(g.meta.eidolons, { horn: 1000, chosen: eid, confirmed: true });
          const r = JSON.parse(JSON.stringify(g.run));
          Object.assign(r, { seed: 4000 + stage * 31 + army.length, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, roster: party.map((kind, k) => ({ id: 100 + k, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
          document.getElementById('home').hidden = true;
          g.startRun(r);
          g.autoArrange(true);
          return null;
        } catch (e) { return String(e.message ?? e); }
      }, [army, stage, EIDOLONS[(i + stage) % EIDOLONS.length], HEROES.slice((i * 5 + stage) % (HEROES.length - 5), ((i * 5 + stage) % (HEROES.length - 5)) + 5)]);
      if (began) { rec.bad.push(`${rec.where}: the fight did not begin: ${began}`); continue; }
      await wait(1500);
      await page.evaluate(() => { document.getElementById('bossCard')?.click(); document.querySelectorAll('.omVeil .omPrimary').forEach((b) => b.click()); document.getElementById('fight').click(); window.__game.speed = 3; });
      for (let t = 0; t < 12; t++) {
        await wait(1200);
        const phase = await page.evaluate((t) => {
          const g = window.__game; const b = g.b;
          document.getElementById('bossCard')?.click();
          document.querySelectorAll('.omVeil .omPrimary').forEach((x) => x.click());
          if (b.phase !== 'fight') return b.phase;
          // (an ultimate tapped when ready, the horn blown once, a spell cast at the foes' middle)
          document.querySelector('.fhRow.ready')?.firstElementChild?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
          document.querySelector('.fhRow.ready')?.click();
          if (t === 2) document.querySelector('#hornBtn, .hornBtn, [data-horn]')?.click();
          if (t % 3 === 1) { const foe = b.units.find((u) => u.side === 'foe' && u.alive); const id = (g.meta.loadout?.spells ?? []).find(Boolean); if (foe && id && window.__castSpell) window.__castSpell(id, foe.u, foe.v); }
          return b.phase;
        }, t);
        if (phase !== 'fight') break;
      }
    }
  }
  at('the end of the tour');
  await page.evaluate(() => { const g = window.__game; g.closeResult?.(); document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove()); g.home.open(); }).catch(() => {});
  await wait(1500);
}

async function drag(page, [x0, y0], [x1, y1], steps = 14) {
  const cdp = await page.context().newCDPSession(page);
  const pt = (x, y) => [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x0, y0) });
  await page.waitForTimeout(120);
  for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps) }); await page.waitForTimeout(22); }
  await page.waitForTimeout(80);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

/* ------------------------------------------------------------------ 4. a new version, mid-run */

/** The whole game in the worker's cache (the page told it is installed): how many files it holds once it has them all, or after ten minutes. */
const keptAll = (page, n) => page.evaluate(async (n) => {
  const reg = await navigator.serviceWorker.ready;
  reg.active?.postMessage({ kind: 'installed' });
  let have = 0;
  for (let i = 0; i < 600; i++) {
    have = 0;
    for (const k of await caches.keys()) if (!['legends-installed', 'legends-meta', 'legends-extra'].includes(k)) have += (await (await caches.open(k)).keys()).length;
    if (have >= n) break;
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  return have;
}, n);
const hashOf = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 16);
/** How many different files the game is made of (QUICK-UPDATES: two names with one content are kept once). */
const different = (listed) => new Set([...listed].map((f) => hashOf(readFileSync(`${ROOT}/${f === '.' ? 'index.html' : f}`)))).size;

/** The next version, made of this one: another cache name, and every picture the build names by its contents (`name-HASH.webp`) under a
 *  new name, as if each had been painted again; game.js asks for the new names, and the server no longer has the old ones. */
function nextVersion(listed) {
  const hashed = [...listed].filter((f) => /-[A-Z0-9]{8}\.\w+$/.test(f));
  const renamed = (f) => f.replace(/-([A-Z0-9]{8})(\.\w+)$/, (_, h, ext) => `-Z${h.slice(0, 7)}${ext}`);
  const to = new Map(hashed.map((f) => [f.split('/').pop(), renamed(f).split('/').pop()]));
  const swap = (text) => text.replace(/[\w.-]+-[A-Z0-9]{8}\.\w+/g, (m) => to.get(m) ?? m);
  const game = swap(readFileSync(`${ROOT}/game.js`, 'utf8'));
  // (QUICK-UPDATES: the worker's list carries each file's hash: the renamed pictures keep theirs, the code's is its new one)
  const at = [...listed].indexOf('game.js');
  const sw = swap(readFileSync(`${ROOT}/sw.js`, 'utf8'))
    .replace(/const VERSION = "([^"]*)"/, (_, v) => `const VERSION = "${v}-next"`)
    .replace(/const HASHES = '([0-9a-f]*)'/, (_, h) => `const HASHES = '${h.slice(0, at * 16)}${hashOf(Buffer.from(game))}${h.slice((at + 1) * 16)}'`)
    .replace(/const CACHE = '([^']*)'/, (_, v) => `const CACHE = '${v}-next'`);
  return { sw, game, gone: new Set(hashed), back: new Map(hashed.map((f) => [renamed(f), f])), hashed };
}

async function update(base, listed, fail) {
  console.log('4. a new version arrives mid-run');
  const server = serve(ROOT, PORT);
  const profile = `${OUT}/profile-update`;
  rmSync(profile, { recursive: true, force: true });
  const ctx = await chromium.launchPersistentContext(profile, {
    executablePath: chromiumPath(), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
    viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true,
  });
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] });
  const bad = [];
  const errors = [];
  let where = 'the version before';
  page.on('pageerror', (e) => errors.push(`${where}: ${e.message}`));
  page.on('requestfailed', (r) => { if (!/^blob:/.test(r.url()) && !/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) bad.push(`${where}: failed: ${r.url().replace(base, '')} (${r.failure()?.errorText})`); });
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${where}: answered ${r.status()}: ${r.url().replace(base, '')}`); });
  const wait = (ms) => page.waitForTimeout(ms);
  await page.goto(base, { timeout: 180000 });
  await page.evaluate((save) => { for (const k of Object.keys(localStorage)) if (k.startsWith('legends.')) localStorage.removeItem(k); localStorage.setItem('legends.meta', JSON.stringify(save)); localStorage.setItem('lotf-tips-off', '1'); }, richSave());
  await page.goto(base, { timeout: 180000 });
  await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('home').hidden, null, { timeout: 120000 });
  const kept = await keptAll(page, different(listed));
  console.log(`   the version before: the worker holds ${kept} of the game's ${different(listed)} different files`);
  // (a run begun and a wave fought, so the save holds a run under way)
  const begin = (army, stage) => page.evaluate(([army, stage, party]) => {
    const g = window.__game;
    document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove());
    g.closeResult?.();
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 5000 + stage, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, roster: party.map((kind, k) => ({ id: 100 + k, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, [army, stage, HEROES.slice(0, 5)]);
  const fightOn = async (ms) => { await page.evaluate(() => { document.getElementById('bossCard')?.click(); document.querySelectorAll('.omVeil .omPrimary').forEach((b) => b.click()); document.getElementById('fight').click(); window.__game.speed = 3; }); await wait(ms); };
  await begin('orcs', 1);
  await wait(1200);
  await fightOn(1000);
  await page.waitForFunction(() => window.__game.b.phase !== 'fight', null, { timeout: 90000 }).catch(() => bad.push(`${where}: the wave did not end`));
  await wait(4000);
  const before = await page.evaluate(() => ({ wave: window.__game.run.stage, phase: window.__game.b.phase }));
  // (the new version is published; the page on show asks after it, as a browser does at a start, and its worker takes over)
  where = 'the new version taking over';
  const next = nextVersion(listed);
  server.state.next = next;
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
  /** Wait for the new version's worker to come to `state`; the state it is in then. */
  const comes = (state, ms) => page.evaluate(async ([state, ms]) => {
    const t0 = Date.now();
    const at = async () => { const r = await navigator.serviceWorker.getRegistration(); return r.installing ? 'installing' : r.waiting ? 'waiting' : window.__wasWaiting ? 'in charge' : 'no new version seen'; };
    let now = await at();
    while (now !== state && Date.now() - t0 < ms) { await new Promise((ok) => setTimeout(ok, 250)); now = await at(); }
    if (now === 'waiting') window.__wasWaiting = true;
    return now;
  }, [state, ms]);
  const sample = () => page.evaluate(async (files) => { const out = []; for (const f of files) await fetch(f).then(async (r) => { await r.arrayBuffer(); if (!r.ok) out.push(`${f} (${r.status})`); }, (e) => out.push(`${f} (${e.message})`)); return out; }, next.hashed.filter((_, i) => i % 9 === 0));
  // (QUICK-UPDATES: installed whole, it waits while the run is played, on the version the run was begun on)
  const came = await comes('waiting', 300000);
  if (came !== 'waiting') fail('the new version', [`expected it installed and waiting, it is ${came}`]);
  where = 'playing on with the new version waiting';
  for (const [army, stage] of [['undead', 2], ['infernal', 8], ['yokai', 15]]) { await begin(army, stage); await wait(1200); await fightOn(9000); }
  const still = await comes('waiting', 0);
  console.log(`   the new version is installed; three more fights on, it is ${still}`);
  if (still !== 'waiting') fail('the new version', [`it did not wait for the run: ${still}`]);
  fail('pictures of the version before its page could not get while playing', await sample());
  // (home: the page asks, and it takes over; the old page is still the one on show)
  await begin('orcs', before.wave);
  await wait(1500);
  await page.evaluate(() => document.getElementById('homeBtn')?.click());
  where = 'the new version taking over, at the home screen';
  const over = await comes('in charge', 90000);
  console.log(`   at the home screen it is ${over}`);
  if (over !== 'in charge') fail('the new version', [`it did not take over at the home screen: ${over}`]);
  fail('pictures of the version before that its page, still on show, could no longer get', await sample());
  fail('requests that went wrong for the page on show', bad.splice(0));
  // (the run: still in the save, and there to continue at the next start, which is the new version)
  await begin('orcs', before.wave);
  await wait(1500);
  await page.evaluate(() => document.getElementById('homeBtn')?.click());
  await wait(1500);
  const saved = await page.evaluate(() => { try { const r = JSON.parse(localStorage.getItem('legends.run') ?? 'null'); return r ? { stage: r.stage, army: r.mode?.army, roster: r.roster?.length } : null; } catch { return null; } });
  console.log(`   the run in the save: ${JSON.stringify(saved)}`);
  if (!saved) fail('the run', ['no run in the save after the new version took over']);
  // (the next start, with no connection: the new version, from its own cache)
  where = 'the next start, offline';
  await new Promise((ok) => { server.closeAllConnections?.(); server.close(ok); });
  await page.goto(base, { timeout: 180000 }).catch((e) => bad.push(`${where}: the page did not open: ${e.message}`));
  await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('home').hidden, null, { timeout: 120000 }).catch(() => bad.push(`${where}: the camp did not open`));
  await wait(3000);
  const cont = await page.evaluate(() => { const b = document.querySelector('#home .hmCont'); return !!b && b.getBoundingClientRect().width > 0 ? b.textContent.trim().replace(/\s+/g, ' ') : null; });
  console.log(`   the next start, offline: ${cont ? `"${cont}"` : 'no run to continue'}`);
  if (!cont) fail('the run', ['the next start offers no run to continue']);
  const asksNew = await page.evaluate(async (files) => { const out = []; for (const f of files) await fetch(f).then((r) => { if (!r.ok) out.push(`${f} (${r.status})`); }, (e) => out.push(`${f} (${e.message})`)); return out; }, [...next.back.keys()].filter((_, i) => i % 9 === 0));
  fail('pictures of the new version it could not get offline', asksNew);
  for (const [army, stage] of [['beasts', 3], ['golems', 8]]) { await begin(army, stage); await wait(1200); await fightOn(8000); }
  await wait(7000);
  const caches3 = await page.evaluate(() => caches.keys());
  console.log(`   caches after the next start: ${caches3.join(', ')}`);
  const left = await page.evaluate(async () => (await caches.has('legends-store') ? (await (await caches.open('legends-store')).keys()).length : -1));
  console.log(`   files held after the next start: ${left} (the game is ${different(listed)} different files)`);
  if (caches3.some((k) => /^legends-\d/.test(k) && !k.endsWith('-next')) || (left >= 0 && left !== different(listed))) fail('the version before', [`what only it needed was not cleared once the new version's page was the only one open: ${caches3.join(', ')}; ${left} files held`]);
  fail('requests that went wrong at the next start, offline', bad.splice(0));
  fail('page errors through the update', errors.splice(0));
  await ctx.close();
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
