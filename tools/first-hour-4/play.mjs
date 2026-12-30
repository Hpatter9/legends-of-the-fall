// FIRST-HOUR-4 (docs/notes/first-hour-4.md): the first hour from an empty save, on a real clock, by real touches, in four manners:
//   careful   reads every word at a reading pace, watches the film, does what the tour asks, casts, merges, follows every call at the camp
//   hasty     taps through: half a second a card, the film skipped, no spell cast that was not asked for
//   loser     does what the tour asks and no more: hires nobody else, casts nothing, until its first run is lost; then plays on
//   wanderer  skips the tour at its second mark, leaves the run half way, looks in every tab and page, then plays
// `recorder.js` logs what comes up over the game; this keeps a picture of each the first time it shows.
//
//   npm run web && node tools/first-hour-4/play.mjs careful     (MIN=60, OUT=folder, PORT, SIZE=393x852, WEB=out/web, DPR=2)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from '../lib/shots.mjs';
import { chromiumPath } from '../lib/browser.mjs';
import { lightThree } from '../lib/chapel.mjs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const MANNER = process.argv[2] ?? 'careful';
const M = {
  careful: { read: (n) => 900 + n * 250, gap: 1400, film: true },
  hasty: { read: () => 450, gap: 450, film: false },
  loser: { read: (n) => 700 + n * 90, gap: 1100, film: false },
  wanderer: { read: (n) => 700 + n * 110, gap: 1000, film: false },
}[MANNER];
const [VW, VH] = (process.env.SIZE ?? '393x852').split('x').map(Number);
const PORT = Number(process.env.PORT ?? 8461);
const OUT = process.env.OUT ?? `out/first-hour-4/${MANNER}`;
const LIMIT = Number(process.env.MIN ?? 60) * 60000;
mkdirSync(OUT, { recursive: true });
const server = serve(process.env.WEB ?? 'out/web', PORT);
const browser = await chromium.launch({ executablePath: chromiumPath(), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: Number(process.env.DPR ?? 2), hasTouch: true, isMobile: true });
await ctx.addInitScript({ content: readFileSync(new URL('./recorder.js', import.meta.url), 'utf8') });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`${clock()} PAGE ${e.message}`));
// (a file the server has not got: which one)
page.on('response', (r) => r.status() >= 400 && errors.push(`${clock()} ${r.status()} ${r.url()}`));
page.on('console', (m) => m.type() === 'error' && errors.push(`${clock()} CONSOLE ${m.text()}`));
const t0 = Date.now();
const clock = () => `${Math.floor((Date.now() - t0) / 60000)}:${String(Math.floor(((Date.now() - t0) / 1000) % 60)).padStart(2, '0')}`;
const diary = [];
const say = (t) => { diary.push(`${clock()} ${t}`); console.log(`${clock()} ${t}`); };
const wait = (ms) => page.waitForTimeout(ms);
await page.goto(`http://localhost:${PORT}/`);
const cdp = await ctx.newCDPSession(page);
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
const tap = async (x, y) => { await touch('touchStart', [[x, y]]); await wait(50); await touch('touchEnd', []); };
const drag = async (x0, y0, x1, y1, n = 16) => {
  await touch('touchStart', [[x0, y0]]);
  for (let i = 1; i <= n; i++) { await touch('touchMove', [[x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]]); await wait(18); }
  await touch('touchEnd', []);
};
let shots = 0;
const seen = new Set();
async function shot(label) {
  const file = `${String(++shots).padStart(3, '0')}-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 44)}.jpg`;
  await page.screenshot({ path: `${OUT}/${file}`, type: 'jpeg', quality: 80 }).catch(() => {});
  return file;
}
// ---- the watcher beside the player: a picture of each thing the first time it shows, and the log kept on the disk
let stop = false;
const pics = {};
let fps = 0;
const watcher = (async () => {
  let from = 0, frames = 0, was = Date.now(), n = 0;
  while (!stop) {
    const r = await page.evaluate((from) => ({ log: window.__rec.log.slice(from), frames: window.__rec.frames }), from).catch(() => null);
    if (r) {
      for (const x of r.log) {
        from = x.i + 1;
        const key = `${x.el}|${x.title || x.words.replace(/\d+/g, '#').slice(0, 40)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        await wait(250);
        pics[x.i] = await shot(`${x.title || x.el}`);
        say(`UP ${x.el} "${x.title}" ${x.words.slice(0, 90)}`);
      }
      if (++n % 40 === 0) { fps = (r.frames - frames) / ((Date.now() - was) / 1000); frames = r.frames; was = Date.now(); await save(); }
    }
    await wait(250);
  }
})();
async function save() {
  const rec = await page.evaluate(() => window.__rec).catch(() => null);
  if (rec) writeFileSync(`${OUT}/log.json`, JSON.stringify({ manner: MANNER, min: (Date.now() - t0) / 60000, fps, errors, diary, pics, ...rec }, null, 1));
}
const nWords = (t) => (t ?? '').split(/\s+/).filter(Boolean).length;
const readKeys = new Set();
/** The time a card is looked at: at this player's pace the first time, a glance after. */
const read = async (key, words) => { const first = !readKeys.has(key); readKeys.add(key); await wait(first ? Math.min(25000, M.read(nWords(words))) : Math.min(900, M.gap)); };
const mid = (sel, i = 0) => page.evaluate(([s, i]) => { const e = document.querySelectorAll(s)[i]; if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + Math.min(r.height / 2, 40)] : null; }, [sel, i]);

// ---- the title, the film, the king, the band
await page.waitForSelector('#titleBeat .omPrimary', { timeout: 120000 });
say('the title card');
await read('title', await page.evaluate(() => document.querySelector('#titleBeat')?.innerText));
await shot('title');
await tap(...(await mid('#titleBeat .omPrimary')));
await page.waitForSelector('#filmHost .efSkip, #kingPick .kpKing', { timeout: 40000 });
if (!M.film && (await page.$('#filmHost .efSkip'))) { await wait(1500); await tap(...(await mid('#filmHost .efSkip'))); }
await page.waitForSelector('#kingPick .kpKing', { timeout: 120000 });
say('the kings');
await read('king', await page.evaluate(() => document.querySelector('#kingPick')?.innerText));
await tap(...(await mid('#kingPick .kpKing', { careful: 1, hasty: 0, loser: 2, wanderer: 1 }[MANNER])));
await wait(M.gap);
await tap(...(await mid('#kingPick .omPrimary')));
await page.waitForSelector('#starter .stWin', { timeout: 60000 });
await wait(700);
say('the bands');
await shot('starter');
await read('band', await page.evaluate(() => document.querySelector('#starter')?.innerText));
await lightThree(page, MANNER === 'careful' ? 0 : 1);
await wait(M.gap);
await tap(...(await mid('#starter .omPrimary')));
say('band chosen');

const look = () => page.evaluate(() => {
  const vis = (e) => !!e && e.getBoundingClientRect().width > 0 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const mid = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
  const txt = (e) => (e?.innerText ?? '').replace(/\s+/g, ' ').trim();
  const phase = document.body.dataset.phase;
  const status = document.getElementById('status')?.textContent?.trim() ?? '';
  const homeOpen = !document.getElementById('home').hidden;
  const base = { phase, status, homeOpen };
  const card = document.querySelector('#coachCard .om');
  if (card && vis(card) && !document.getElementById('coachSkip')) {
    const ring = document.querySelector('#coach .coRing')?.getBoundingClientRect();
    const hand = document.querySelector('#coach .coHand');
    const hx = parseFloat(hand?.style.left), hy = parseFloat(hand?.style.top);
    const dx = parseFloat(hand?.style.getPropertyValue('--dx') || 'NaN'), dy = parseFloat(hand?.style.getPropertyValue('--dy') || 'NaN');
    const nx = card.querySelector('.omPrimary:not(:disabled):not(.coWait)');
    const skip = card.querySelector('.coSkip');
    return { ...base, kind: 'coach', title: card.querySelector('.omTitle')?.textContent ?? '', words: txt(card), skip: vis(skip) ? mid(skip) : null, next: nx ? mid(nx) : null, from: ring ? [ring.left + ring.width / 2, ring.top + ring.height / 2] : null, to: Number.isFinite(dx) ? [hx + dx, hy + dy] : null };
  }
  const film = document.querySelector('#filmHost .efSkip, #cutscene button');
  if (film && vis(film)) return { ...base, kind: 'film', at: mid(film) };
  const veil = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter(vis).at(-1);
  if (veil) {
    const title = veil.querySelector('.omTitle')?.textContent?.trim() ?? veil.id;
    const choice = [...veil.querySelectorAll('.omChoice, .omPick, .bnPick, .rlPick, .rbCard, [data-pick]')].filter((e) => vis(e) && !e.disabled);
    if (veil.id === 'castleBuild') { const r = choice[0]?.getBoundingClientRect(); return { ...base, kind: 'card', id: veil.id, title, words: txt(veil), choice: r ? [Math.round(r.left + r.width / 2), Math.round(r.top + 14)] : null, primary: null, back: [...veil.querySelectorAll('.omBack')].filter(vis).map(mid)[0] ?? null }; }
    const go = [...veil.querySelectorAll('button')].filter((b) => vis(b) && !b.disabled && /Prepare Battle|March to battle|March with this warband|^Continue ·/.test(b.textContent.trim()));
    const prim = go.length ? go : [...veil.querySelectorAll('.omPrimary')].filter((b) => vis(b) && !b.disabled);
    const back = [...veil.querySelectorAll('.omBack')].filter(vis);
    return { ...base, kind: 'card', id: veil.id, title, words: txt(veil), choice: choice.length ? mid(choice[0]) : null, primary: prim.length ? mid(prim.at(-1)) : null, back: back.length ? mid(back[0]) : null };
  }
  const tip = document.getElementById('tipGot');
  if (vis(tip)) return { ...base, kind: 'tap', at: mid(tip), title: 'tip', words: txt(document.getElementById('tip')) };
  const ev = [...document.querySelectorAll('#events button')].filter(vis);
  if (ev.length) return { ...base, kind: 'tap', at: mid(ev[0]), title: 'event', words: txt(document.getElementById('events')) };
  const rc = [...document.querySelectorAll('#recap button')].filter(vis);
  if (rc.length) return { ...base, kind: 'tap', at: mid(rc.at(-1)), title: 'recap', words: txt(document.getElementById('recap')) };
  const tapOn = [...document.querySelectorAll('body *')].find((e) => e.childElementCount === 0 && /^tap to (continue|skip|flip|close)/i.test(e.textContent.trim()) && vis(e));
  if (tapOn) return { ...base, kind: 'tap', at: [innerWidth / 2, innerHeight / 2], title: 'reveal', words: txt(tapOn.closest('[id]')).slice(0, 400) };
  const setBack = document.getElementById('settingsClose');
  if (vis(document.getElementById('settings')) && vis(setBack)) return { ...base, kind: 'tap', at: mid(setBack), title: 'settings', words: txt(document.getElementById('settings')).slice(0, 200) };
  const lone = [...document.querySelectorAll('button')].filter((b) => vis(b) && !b.disabled && /^(Continue|Got it|Close|OK|Collect|Collect all|Take|Onward)$/.test(b.textContent.trim()) && !b.closest('#home'));
  if (lone.length && phase !== 'fight') return { ...base, kind: 'tap', at: mid(lone.at(-1)), title: `card: ${lone.at(-1).textContent.trim()}`, words: txt(lone.at(-1).closest('section, article, [id], div')).slice(0, 600) };
  const nx = document.getElementById('next');
  if (vis(nx) && !nx.disabled) return { ...base, kind: 'tap', at: mid(nx), title: 'the wave card', words: txt(document.getElementById('result')) };
  const btns = [...document.querySelectorAll('button')].filter((b) => vis(b) && !b.disabled);
  const marchAny = [...document.querySelectorAll('button')].find((b) => vis(b) && /March (to battle|with this warband)/.test(b.textContent));
  if (homeOpen || marchAny) {
    const table = document.querySelector('.wtRoot');
    const army = document.getElementById('armyPage');
    const claim = btns.find((b) => /^Claim all/.test(b.textContent.trim())) ?? btns.find((b) => /^Claim/.test(b.textContent.trim()));
    const prep = btns.find((b) => b.classList.contains('asFight'));
    const cont = document.querySelector('#home .hmCont');
    let camp = null, pan = null;
    if (vis(table) && table.table) {
      const r = table.querySelector('.wtCanvas')?.getBoundingClientRect(), glow = table.table.states?.indexOf('next') ?? -1, g = r && glow >= 0 ? table.table.campOnScreen(glow) : null;
      if (g && !(g[0] > 30 && g[0] < r.width - 30 && g[1] > 120 && g[1] < r.height - 120)) { const lim = (v, m) => Math.max(-m, Math.min(m, v)); pan = [r.left + r.width / 2, r.top + r.height / 2, lim(r.width / 2 - g[0], 130), lim(r.height / 2 - g[1], 220)]; }
      for (const i of [...(glow >= 0 ? [glow] : []), ...Array.from({ length: 12 }, (_, k) => k)]) { if (!r || camp) break; const c = table.table.campOnScreen(i); if (c && c[0] > 30 && c[0] < r.width - 30 && c[1] > 120 && c[1] < r.height - 120) camp = [r.left + c[0], r.top + c[1] - 30]; }
    }
    const gate = [...document.querySelectorAll('#home .hmGateCall')].find(vis);
    const map = [...document.querySelectorAll('.kmWrap')].find(vis);
    const m = window.__game?.meta;
    return { ...base, kind: 'home', sub: !document.getElementById('hmSub').hidden, tabs: homeOpen ? [...document.querySelectorAll('#hmTabs .hmTab')].map((b) => ({ name: b.textContent.trim(), at: mid(b), on: b.classList.contains('on') })) : [],
      cont: vis(cont) ? mid(cont) : null, pan, camp, claim: claim ? [mid(claim), claim.textContent.trim()] : null, gate: gate ? [mid(gate), gate.dataset.gate, gate.textContent.trim()] : null, map: map ? mid(map) : null,
      daily: [...document.querySelectorAll('#hmDaily.cpNext')].filter(vis).map(mid)[0] ?? null, council: !!marchAny, march: marchAny && !marchAny.disabled ? mid(marchAny) : null, autoPick: marchAny ? (btns.filter((b) => /Auto-pick/.test(b.textContent)).map(mid)[0] ?? null) : null,
      offTile: marchAny ? ([...document.querySelectorAll('.plTile:not(.on)')].filter((b) => vis(b) && !b.disabled).map(mid)[0] ?? null) : null, prep: vis(army) && prep ? mid(prep) : null, choose: btns.filter((b) => /Choose your battle/i.test(b.textContent)).map(mid)[0] ?? null, summon: btns.filter((b) => /^Send 1 raven/.test(b.textContent.trim())).map(mid)[0] ?? null,
      back: btns.filter((b) => /‹ Back|^Back$/.test(b.textContent.trim()) || b.id === 'hmSubBack').map(mid)[0] ?? null, words: txt(document.getElementById('hmSub').hidden ? document.getElementById('home') : document.getElementById('hmSub')).slice(0, 500), heroes: m?.unlocked.length, stones: m?.stones ?? 0, crowns: m?.crowns };
  }
  const btn = (id) => { const e = document.getElementById(id); return vis(e) && !e.disabled ? mid(e) : null; };
  const gold = Number(document.getElementById('gold')?.textContent?.replace(/\D/g, '') || 0);
  const hire = document.getElementById('summon');
  const cost = Number(hire?.textContent?.replace(/\D/g, '') || 999);
  const badge = [...document.querySelectorAll('#bench .card .mergeBadge')].find((e) => vis(e));
  return { ...base, kind: 'play', fight: btn('fight'), homeBtn: btn('homeBtn'), auto: btn('auto'), spell: btn('spellBtn'), hire: vis(hire) && !hire.disabled && gold >= cost ? mid(hire) : null, badge: badge ? mid(badge) : null,
    free: [...document.querySelectorAll('#bench .card:not(.placed)')].filter((c) => vis(c) && !/On field|Sits out/.test(c.innerText)).map(mid), traits: [...document.querySelectorAll('#traits > *')].filter(vis).map(mid)[0] ?? null,
    ready: [...document.querySelectorAll('.fhRow.ready')].filter(vis).map((r) => mid(r.firstElementChild ?? r)) };
});
const openTile = (nth = 0) => page.evaluate((nth) => {
  const g = window.__game, c = g.app.canvas.getBoundingClientRect(), k = g.scale * g.zoom;
  const feet = g.b.units.filter((u) => u.alive).map((u) => g.sprites.get(u.id)?.root?.getBounds()).filter(Boolean).map((r) => [c.left + r.x + r.width / 2, c.top + r.y + r.height]);
  const floor = document.getElementById('panel').getBoundingClientRect().top;
  const tops = g.placementTops().map((t) => [c.left + g.world.x + t.x * k, c.top + g.world.y + t.y * k]).filter(([x, y]) => y > 150 && y < floor - 30 && x > 24 && x < innerWidth - 24).filter(([x, y]) => !feet.some(([fx, fy]) => Math.abs(fx - x) < 24 * k + 6 && Math.abs(fy - y) < 14 * k + 8));
  const near = (t) => (feet.length ? Math.min(...feet.map(([fx, fy]) => Math.hypot(fx - t[0], fy - t[1]))) : Math.hypot(t[0] - innerWidth / 2, t[1] - 400));
  const list = tops.sort((a, b) => near(a) - near(b));
  return list[Math.min(nth, list.length - 1)] ?? null;
}, nth);
const foeAt = () => page.evaluate(() => { const g = window.__game, card = document.querySelector('#coachCard .om')?.getBoundingClientRect(); for (const u of g?.b?.units ?? []) { if (u.side === 'hero' || !u.alive) continue; const b = g.spriteBox(u.id); if (!b) continue; const x = b.x + b.w / 2, y = b.y + b.h / 2; if (y < 120 || y > innerHeight - 330 || (card && y > card.top - 10 && y < card.bottom + 10)) continue; return [x, y]; } return null; });
async function cast(btn) {
  await tap(...btn); await wait(800);
  const node = await page.evaluate(() => { const e = [...document.querySelectorAll('.sfNode:not(.sfDecree):not(.dim):not(.off):not(.short)')].find((x) => x.getBoundingClientRect().width > 0); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  if (!node) { await tap(...btn); return false; }
  await tap(...node); await wait(500);
  await tap(...((await foeAt()) ?? [197, 420])); await wait(500);
  return true;
}
let lost = false, runs = 1, castAt = 0, wandered = 0, tried = {}, stuck = 0, lastSig = '', tabAt = 0;
const count = (k, max) => ((tried[k] = (tried[k] ?? 0) + 1) <= max);
let lastStatus = '';
while (Date.now() - t0 < LIMIT) {
  let s;
  try { s = await look(); } catch (e) { say(`look failed ${e.message.slice(0, 120)}`); await wait(1000); continue; }
  const sig = `${s.kind}|${s.title ?? ''}|${s.status}|${s.phase}|${(s.words ?? '').slice(0, 80)}`;
  if (sig === lastSig) stuck++; else { stuck = 0; lastSig = sig; }
  if (stuck === 25 && s.phase !== 'fight') { say(`STUCK on ${sig.slice(0, 160)}`); await shot('stuck'); }
  if (stuck > 25 && stuck % 6 === 0 && s.phase !== 'fight') { const b = s.back ?? s.homeBtn; if (b) await tap(...b); else await tap(VW / 2, 60); await wait(1500); continue; }
  if (s.status !== lastStatus) { lastStatus = s.status; if (/^Wave/.test(s.status)) say(`-- ${s.phase} ${s.status}`); }
  if (s.kind === 'film') { if (!M.film) { await wait(1200); await tap(...s.at); } await wait(1000); continue; }
  if (s.kind === 'coach') {
    if (MANNER === 'wanderer' && s.skip && count('skipTour', 3) && readKeys.size > 4) { await wait(900); say(`skips the tutorial at "${s.title}"`); await tap(...s.skip); await wait(1200); continue; }
    await read(`coach:${s.title}`, s.words);
    if (/king.s magic/i.test(s.title) && !s.next) { const b = await mid('#spellBtn'); if (b) await cast(b); continue; }
    if (s.next) await tap(...s.next);
    else if (s.to && s.from) await drag(...s.from, ...s.to);
    else if (s.from) await tap(...s.from);
    await wait(M.gap);
    continue;
  }
  if (s.kind === 'card') {
    await read(`card:${s.title}:${s.words.slice(0, 50)}`, s.words);
    if (s.choice && !s.primary) { await tap(...s.choice); await wait(M.gap); continue; }
    if (s.choice && /choose|pick|take/i.test(s.words)) { await tap(...s.choice); await wait(500); }
    // (a last wave lost may be fought once more: taken)
    const again = await mid('#lastWave');
    const go = again ?? s.primary ?? s.back;
    if (go) await tap(...go); else await tap(VW / 2, 40);
    await wait(M.gap);
    continue;
  }
  if (s.kind === 'tap') {
    if (s.title === 'recap') { say(`RECAP ${s.words.slice(0, 200)}`); lost = true; }
    await read(`${s.title}:${s.words.replace(/\d+/g, '#').slice(0, 40)}`, s.title === 'the wave card' ? s.words.slice(0, 160) : s.words);
    await tap(...s.at);
    await wait(M.gap);
    continue;
  }
  if (s.kind === 'home') {
    const on = s.tabs.find((t) => t.on)?.name ?? '';
    const key = `camp:${on}:${s.sub}:${s.council}:${s.words.slice(0, 30)}`;
    if (!seen.has(key)) { seen.add(key); await shot(`camp ${on} ${s.council ? 'council' : s.sub ? 'page' : ''}`); say(`camp [${on}${s.sub ? ' page' : ''}] heroes ${s.heroes} stones ${s.stones} crowns ${s.crowns}: ${s.words.slice(0, 110)}`); await read(key, s.words.slice(0, 200)); }
    // (the wanderer looks in every tab, and at the king, the trophies and the settings, before it goes on)
    if (MANNER === 'wanderer' && !s.council && wandered < 9 && s.tabs.length) {
      const pages = ['#hmKing', '#hmTrophy', '#hmGear'];
      const k = wandered++;
      if (s.sub && s.back) { await tap(...s.back); await wait(M.gap); }
      const at = k < s.tabs.length ? s.tabs[k].at : await mid(pages[k - s.tabs.length] ?? '#none');
      if (at) { say(`wanders to ${k < s.tabs.length ? s.tabs[k].name : pages[k - s.tabs.length]}`); await tap(...at); await wait(2500); await shot(`wander ${k}`); }
      continue;
    }
    if (s.claim && count(`claim${runs}:${s.claim[1]}`, 3)) { await tap(...s.claim[0]); await wait(M.gap + 500); continue; }
    if (s.summon && s.stones > 0 && on.startsWith('Rookery') && count(`pull${runs}`, 6)) { await tap(...s.summon); await wait(3500); continue; }
    if (s.stones > 0 && !s.sub && !s.council && !on.startsWith('Rookery') && !s.gate && count(`toRook${runs}`, 1)) { const r = s.tabs.find((t) => t.name.startsWith('Rookery')); if (r) { await tap(...r.at); await wait(1800); continue; } }
    if (s.gate && !s.council && !s.prep && !s.sub && on.startsWith('Battle') && count(`gate:${s.gate[1]}`, 3)) { say(`follows "${s.gate[2]}"`); await tap(...s.gate[0]); await wait(2600); const map = await mid('.kmWrap'); if (map) { const m = await page.evaluate(() => { const r = [...document.querySelectorAll('.kmWrap')].find((e) => e.getBoundingClientRect().width > 0)?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; }); if (m) await tap(...m); await wait(1600); } continue; }
    if (s.march) { say(`marches with ${s.heroes} heroes`); await tap(...s.march); runs++; await wait(3000); continue; }
    if (s.council && s.autoPick && count(`auto${runs}`, 2)) { await tap(...s.autoPick); await wait(M.gap); continue; }
    if (s.council && s.offTile && count(`add${runs}`, 4)) { await tap(...s.offTile); await wait(M.gap); continue; }
    if (s.prep) { await tap(...s.prep); await wait(2200); continue; }
    if (s.pan && !s.council && count(`pan${runs}`, 8)) { await drag(s.pan[0], s.pan[1], s.pan[0] + s.pan[2], s.pan[1] + s.pan[3]); await wait(800); continue; }
    if (s.camp && !s.council) { await tap(...s.camp); await wait(2000); continue; }
    if (s.cont && !s.council) { say('continues the run'); await tap(...s.cont); await wait(2500); continue; }
    if (s.daily && !s.sub && on.startsWith('Battle') && count(`daily${runs}`, 1)) { say('taps the glowing Daily'); await tap(...s.daily); await wait(2000); continue; }
    const battle = s.tabs.find((t) => t.name.startsWith('Battle'));
    if (s.sub && s.back && stuck > 2) { await tap(...s.back); await wait(M.gap); continue; }
    if (battle && !battle.on) { await tap(...battle.at); await wait(1500); continue; }
    if (s.choose) { await tap(...s.choose); await wait(2200); continue; }
    await wait(800);
    continue;
  }
  if (s.phase === 'deploy') {
    const wave = `${runs}:${/Wave (\d+)/.exec(s.status)?.[1] ?? ''}`;
    if (MANNER === 'wanderer' && runs === 1 && /Wave 3/.test(s.status) && s.homeBtn && count('leave', 1)) { say('leaves the run by Home'); wandered = 0; await tap(...s.homeBtn); await wait(2000); continue; }
    if (MANNER === 'careful' && s.traits && count(`traits${runs}`, 1)) { await tap(...s.traits); await wait(M.gap); continue; }
    const lazy = MANNER === 'loser' && !lost;
    if (!lazy && s.badge && count(`merge${wave}`, 4)) { await tap(...s.badge); await wait(M.gap); continue; }
    if (!lazy && s.hire && s.free.length < 3 && count(`hire${wave}`, 4)) { await tap(...s.hire); await wait(M.gap); continue; }
    if (s.free.length && count(`put${wave}:${s.status}`, 7)) { const again = tried[`put${wave}:${s.status}`] - 1; if (again) { say(`the tile did not take it (try ${again + 1})`); if (again === 1) await shot('tile refused'); } const t = await openTile(again * 3); if (t) { await tap(...s.free[0]); await wait(500); await tap(t[0], t[1] - 4); } await wait(M.gap); continue; }
    if (s.fight) { await wait(MANNER === 'careful' ? 1500 : 200); await tap(...s.fight); await wait(1200); } else await wait(700);
    continue;
  }
  if (s.phase === 'fight') {
    if (s.ready.length && MANNER !== 'loser') { await tap(...s.ready[0]); await wait(600); continue; }
    if (s.spell && (MANNER === 'careful' || MANNER === 'wanderer' || lost) && Date.now() - castAt > 8000) { castAt = Date.now(); await cast(s.spell); continue; }
    await wait(900);
    continue;
  }
  await wait(700);
}
stop = true;
await watcher;
await shot('the end');
await save();
say(`done: ${errors.length} errors`);
writeFileSync(`${OUT}/diary.txt`, diary.join('\n'));
await browser.close();
server.close();
