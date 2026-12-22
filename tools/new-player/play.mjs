// NEW-PLAYER-REVIEW (docs/notes/new-player-review-1.md): a brand-new save played at 393x852 by touch, as a new player would, reading the
// screen only for where to tap (nothing set or skipped through `window.__game`; the fights sped with the game's own speed button):
// the king pick, the starter pick, every coach mark done as it asks, every card answered with its first choice, heroes hired while gold
// allows and placed with Auto (or by the coach's drag), the king's spells cast from the fan now and then, a ready ultimate tapped, the
// first army run to its end, the camp's tour, then a second run from the war table.
// Every new card, coach mark, wave and result is photographed once as it first shows, numbered in order, into OUT, and logged with its
// words to OUT/log.json (the diary is written from it).
//
//   npm run web && node tools/new-player/play.mjs        (KING=1 PACK=0: which king and band; LIMIT_MIN: the walk's time limit)
import { writeFileSync } from 'node:fs';
import { open, OUT } from './lib.mjs';

const KING = Number(process.env.KING ?? 1);
const PACK = Number(process.env.PACK ?? 0);
const LIMIT = Number(process.env.LIMIT_MIN ?? 50) * 60000;
const RUNS = Number(process.env.RUNS ?? 2);
const RESUME = !!process.env.RESUME;
const p = await open({ fresh: !RESUME });
const { page } = p;
const cdp = await page.context().newCDPSession(page);
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
const drag = async (x0, y0, x1, y1, n = 16) => {
  await touch('touchStart', [[x0, y0]]);
  for (let i = 1; i <= n; i++) { await touch('touchMove', [[x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]]); await p.wait(18); }
  await touch('touchEnd', []);
};
const log = [];
let n = 0;
const t0 = Date.now();
const clock = () => `${Math.floor((Date.now() - t0) / 60000)}:${String(Math.floor(((Date.now() - t0) / 1000) % 60)).padStart(2, '0')}`;
async function shot(label, words = '') {
  n++;
  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const file = `${String(n).padStart(3, '0')}-${slug}.jpg`;
  await p.page.screenshot({ path: `${OUT}/${file}`, type: 'jpeg', quality: 78 });
  const hud = await page.evaluate(() => document.getElementById('status')?.textContent?.trim() ?? '');
  log.push({ n, file, label, words, at: clock(), hud });
  console.log(`${clock()} ${file}  ${words.slice(0, 160)}`);
  writeFileSync(`${OUT}/log.json`, JSON.stringify(log, null, 1));
}
const seen = new Set();
const once = async (key, label, words) => { if (seen.has(key)) return false; seen.add(key); await p.wait(500); await shot(label, words); return true; };

if (RESUME) {
  const { readdirSync } = await import('node:fs');
  n = readdirSync(OUT).filter((f) => /^\d{3}-/.test(f)).length;
  try { log.push(...JSON.parse((await import('node:fs')).readFileSync(`${OUT}/log.json`, 'utf8'))); } catch {}
  // (a resumed walk plays the build just made: the service worker and its caches go, or it would serve the build it first cached)
  await page.evaluate(async (drop) => {
    for (const r of (await navigator.serviceWorker?.getRegistrations?.()) ?? []) await r.unregister();
    for (const k of await caches.keys()) await caches.delete(k);
    // (DROP_RUN=1: the run in progress put away, even the one the page writes as it is hidden, so the walk starts from the camp)
    if (drop) { localStorage.removeItem('legends.run'); addEventListener('pagehide', () => localStorage.removeItem('legends.run')); }
  }, !!process.env.DROP_RUN);
  // (FORGET=spell,...: coach steps to show again, taken out of the save before the reload, for shots of a step already seen)
  await page.reload();
  await p.wait(5000);
  if (process.env.FORGET) await page.evaluate((ids) => { const m = window.__game.meta; m.firstSteps.done = m.firstSteps.done.filter((d) => !ids.includes(d)); }, process.env.FORGET.split(','));
} else {
await p.wait(4500);
const mid = (sel, i = 0) => page.evaluate(([s, i]) => { const e = document.querySelectorAll(s)[i]; if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + Math.min(r.height / 2, 40)]; }, [sel, i]);
// ---- the title card (FIRST-HOUR-2), the king pick, then the starter band
await page.waitForSelector('#titleBeat .omPrimary, #kingPick .kpKing', { timeout: 120000 });
if (await page.$('#titleBeat')) {
  await shot('title card', await page.evaluate(() => document.querySelector('#titleBeat')?.innerText ?? ''));
  await p.tap(...(await mid('#titleBeat .omPrimary')));
  // (FIX-FIRST-HOUR: the intro film plays after Begin, once a save; FILM=watch sits through it, else its Skip is tapped)
  await page.waitForSelector('#filmHost .efSkip, #kingPick .kpKing', { timeout: 30000 });
  if (await page.$('#filmHost .efSkip')) {
    await p.wait(1500);
    await shot('the intro film', '');
    if (process.env.FILM !== 'watch') await p.tap(...(await mid('#filmHost .efSkip')));
  }
  await page.waitForFunction(() => !!document.querySelector('#kingPick .kpKing'), null, { timeout: 90000 });
  await p.wait(800);
}
await shot('first screen: choose your king', await page.evaluate(() => document.querySelector('#kingPick')?.innerText ?? ''));
await p.tap(...(await mid('#kingPick .kpKing', KING)));
await p.wait(500);
await shot('a king chosen');
await p.tap(...(await mid('#kingPick .omPrimary')));
await page.waitForFunction(() => !!document.querySelector('#starter .omChoice'), null, { timeout: 30000 });
await p.wait(800);
await shot('starter: who answers your call', await page.evaluate(() => document.querySelector('#starter')?.innerText ?? ''));
await p.tap(...(await mid('#starter .omChoice', PACK)));
await p.wait(500);
await shot('a band chosen');
await p.tap(...(await mid('#starter .omPrimary')));
await p.wait(4500);

}
let runs = Number(process.env.RUNS_DONE ?? 0) + 1;
let lastWave = '';
let lastPhase = '';
let castAt = 0;
const hires = {};
let waveNo = 0;
const waveKey = () => `${runs}:${waveNo}`;
const tries = {};
const merges = {};
let fightShots = 0;
let homeVisits = 0;
let pullsMade = 0;
let marchedAgain = false;
let summoned = false;
let picked = false;
let adds = 0;
const claims = {};
const gates = {};
const pans = {};
let lastMetric = '';
let looks = 0;
const metrics = [];
// (FIRST-HOUR-3: a call to a building tried again on later visits, up to three times each)
while (Date.now() - t0 < LIMIT) {
  const s = await page.evaluate(() => {
    const vis = (e) => !!e && e.getBoundingClientRect().width > 0 && (e.checkVisibility ? e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) : e.offsetParent !== null);
    const mid = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
    const txt = (e) => (e?.innerText ?? '').replace(/\s+\n/g, '\n').trim();
    const phase = document.body.dataset.phase;
    const status = document.getElementById('status')?.textContent?.trim() ?? '';
    const homeOpen = !document.getElementById('home').hidden;
    const card = document.querySelector('#coachCard .om');
    if (card && vis(card)) {
      const ring = document.querySelector('#coach .coRing')?.getBoundingClientRect();
      const hand = document.querySelector('#coach .coHand');
      const hx = parseFloat(hand?.style.left), hy = parseFloat(hand?.style.top);
      const dx = parseFloat(hand?.style.getPropertyValue('--dx') || 'NaN'), dy = parseFloat(hand?.style.getPropertyValue('--dy') || 'NaN');
      const nx = card.querySelector('.omPrimary:not(:disabled)');
      return { kind: 'coach', title: card.querySelector('.omTitle')?.textContent ?? '', words: txt(card), next: nx ? mid(nx) : null, from: ring ? [ring.left + ring.width / 2, ring.top + ring.height / 2] : null, to: Number.isFinite(dx) ? [hx + dx, hy + dy] : null, phase, status, homeOpen };
    }
    // (any standard card over the page: its title, its words, a choice to make, its buttons)
    const veils = [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].filter(vis);
    const veil = veils.at(-1);
    if (veil) {
      const title = veil.querySelector('.omTitle')?.textContent?.trim() ?? veil.id;
      const choice = [...veil.querySelectorAll('.omChoice, .omPick, .bnPick, .rlPick, [data-pick]')].filter((e) => vis(e) && !e.disabled);
      // (FIRST-HOUR-3: a plot's build list: the first building that can be raised, tapped on its upper part (at 412x915 an emulated touch on
      //  a row's middle gives no click: docs/notes/first-hour-3.md))
      if (veil.id === 'castleBuild') {
        const row = choice[0];
        const r = row?.getBoundingClientRect();
        return { kind: 'card', title, id: veil.id, words: txt(veil), choice: r ? [Math.round(r.left + r.width / 2), Math.round(r.top + 14)] : null, primary: null, back: [...veil.querySelectorAll('.omBack')].filter(vis).map(mid)[0] ?? null, phase, status, homeOpen };
      }
      const go = [...veil.querySelectorAll('button')].filter((b) => vis(b) && !b.disabled && /Prepare Battle|March to battle|March with this warband|^Continue ·/.test(b.textContent.trim()));
      const prim = go.length ? go : [...veil.querySelectorAll('.omPrimary')].filter((b) => vis(b) && !b.disabled);
      const back = [...veil.querySelectorAll('.omBack')].filter(vis);
      return { kind: 'card', title, id: veil.id, words: txt(veil), choice: choice.length ? mid(choice[0]) : null, primary: prim.length ? mid(prim.at(-1)) : null, back: back.length ? mid(back[0]) : null, phase, status, homeOpen };
    }
    const tip = document.getElementById('tipGot');
    if (vis(tip)) return { kind: 'tap', at: mid(tip), title: 'tip', words: txt(tip.closest('[id]')), phase, status };
    const ev = [...document.querySelectorAll('#events button')].filter(vis);
    if (ev.length) return { kind: 'tap', at: mid(ev[0]), title: 'event', words: txt(document.getElementById('events')), phase, status };
    const rc = [...document.querySelectorAll('#recap button')].filter(vis);
    if (rc.length) return { kind: 'tap', at: mid(rc.at(-1)), title: 'recap', words: txt(document.getElementById('recap')), phase, status };
    const down = [...document.querySelectorAll('#reveal .tarotResult:not(.up) .tarotTurn')].filter(vis);
    if (down.length) return { kind: 'tap', at: mid(down[0]), title: 'turn the card', words: txt(document.getElementById('reveal')).slice(0, 300), phase, status };
    const tapOn = [...document.querySelectorAll('body *')].find((e) => e.childElementCount === 0 && /^tap to (continue|skip|flip)/i.test(e.textContent.trim()) && vis(e));
    if (tapOn) return { kind: 'tap', at: [innerWidth / 2, innerHeight / 2], title: `reveal: ${tapOn.textContent.trim()}`, words: txt(tapOn.closest('[id]')).slice(0, 400), phase, status };
    const lone = [...document.querySelectorAll('button')].filter((b) => vis(b) && !b.disabled && /^(Continue|Got it|Close|OK|Collect|Take|Onward)$/.test(b.textContent.trim()) && !b.closest('#home'));
    if (lone.length && phase !== 'fight') return { kind: 'tap', at: mid(lone.at(-1)), title: `card: ${lone.at(-1).textContent.trim()}`, words: txt(lone.at(-1).closest('section, article, [id], div')).slice(0, 600), phase, status };
    const nx = document.getElementById('next');
    if (vis(nx) && !nx.disabled) return { kind: 'tap', at: mid(nx), title: `next: ${nx.textContent.trim()}`, words: txt(nx), phase, status };
    const councilUp = [...document.querySelectorAll('button')].some((b) => /March (to battle|with this warband)/.test(b.textContent) && b.getBoundingClientRect().width > 0 && b.checkVisibility());
    if (homeOpen || councilUp) {
      const cont = document.querySelector('#home .hmCont');
      const tabs = homeOpen ? [...document.querySelectorAll('#hmTabs .hmTab')].map((b) => ({ name: b.textContent.trim(), at: mid(b), on: b.classList.contains('on') })) : [];
      return { kind: 'home', cont: vis(cont) ? mid(cont) : null, tabs, words: txt(document.getElementById('home')).slice(0, 600), sub: !document.getElementById('hmSub').hidden, phase, status };
    }
    const btn = (id) => { const e = document.getElementById(id); return vis(e) && !e.disabled ? mid(e) : null; };
    const bench = [...document.querySelectorAll('#bench .slot, #bench > *')].filter(vis).length;
    const ready = [...document.querySelectorAll('.fhRow.ready')].filter(vis).map((r) => mid(r.firstElementChild ?? r));
    const spell = btn('spellBtn');
    const nodes = [...document.querySelectorAll('#spellFan .sfNode:not(.sfDecree)')].filter((e) => vis(e) && !e.classList.contains('off') && !e.disabled && !e.classList.contains('short')).map(mid);
    const decree = [...document.querySelectorAll('#spellFan .sfDecree')].filter((e) => vis(e) && (e.classList.contains('ready') || e.classList.contains('on'))).map(mid)[0] ?? null;
    const gold = Number(document.getElementById('gold')?.textContent?.replace(/\D/g, '') || 0);
    const hire = document.getElementById('summon');
    const cost = Number(hire?.textContent?.replace(/\D/g, '') || 999);
    return { kind: 'play', phase, status, fight: btn('fight'), hire: vis(hire) && !hire.disabled && gold >= cost ? mid(hire) : null, auto: btn('auto'), speed: btn('speed'), speedOn: document.getElementById('speed')?.dataset.speed, ready, spell, nodes, decree, bench, fanOpen: document.getElementById('spellFan')?.classList.contains('open') };
  });

  // (FIX-FIRST-HOUR: NOW=1 keeps a picture of the screen as it is, _now.jpg, and a line of what the walk sees, every twentieth look)
  if (process.env.NOW && ++looks % 20 === 0) { await page.screenshot({ path: `${OUT}/_now.jpg`, type: 'jpeg', quality: 60 }); console.log(`  now ${clock()}: ${s.kind} ${s.phase ?? ''} ${s.status ?? ''} ${s.title ?? ''}`); }
  if (s.kind === 'coach') {
    await once(`coach:${s.title}`, `coach: ${s.title}`, s.words);
    // (the spell's mark, as its line says: the spell button, then a spell, then a tile)
    if (/king.s magic/i.test(s.title) && !s.next) {
      const at = (sel) => page.evaluate((sel) => { const e = [...document.querySelectorAll(sel)].find((x) => x.getBoundingClientRect().width > 0); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
      const btn = await at('#spellBtn');
      if (btn) { await p.tap(...btn); await p.wait(900); }
      const node = await at('.sfNode:not(.sfDecree):not(.dim)');
      if (node) { await p.tap(...node); await p.wait(600); await shot('the first spell aimed', ''); const foe = await page.evaluate(() => { const g = window.__game; const card = document.querySelector('#coachCard .om')?.getBoundingClientRect(); for (const u of g?.b?.units ?? []) { if (u.side === 'hero' || !u.alive) continue; const b = g.spriteBox(u.id); if (!b) continue; const x = b.x + b.w / 2, y = b.y + b.h / 2; if (y < 120 || y > innerHeight - 330 || (card && y > card.top - 10 && y < card.bottom + 10)) continue; return [x, y]; } return null; }); await p.tap(...(foe ?? [197, 470])); await p.wait(1500); await shot('the first spell cast', ''); }
      continue;
    }
    if (s.next) await p.tap(...s.next);
    else if (s.to && s.from) await drag(s.from[0], s.from[1], s.to[0], s.to[1]);
    else if (s.from) await p.tap(...s.from);
    await p.wait(1000);
    continue;
  }
  if (s.kind === 'card') {
    await once(`card:${s.title}:${s.words.slice(0, 60)}`, `card: ${s.title}`, s.words);
    if (s.choice && !s.primary) { await p.tap(...s.choice); await p.wait(700); continue; }
    if (s.choice && /choose|pick|take/i.test(s.words)) { await p.tap(...s.choice); await p.wait(500); }
    const go = s.primary ?? s.back;
    if (go) await p.tap(...go);
    await p.wait(1200);
    continue;
  }
  if (s.kind === 'tap') {
    if (s.title === 'recap') { const r = await page.evaluate(() => { const r = window.__game?.run; return r ? { best: r.best, mode: r.mode?.army ?? r.mode?.kind, tier: r.mode?.tier ?? 0 } : null; }); console.log(`RESULT run ${runs} ${s.words.split('\n')[0]} ${JSON.stringify(r)}`); }
    await once(`${s.title}:${s.words.slice(0, 60)}`, s.title, s.words);
    await p.tap(...s.at);
    await p.wait(1300);
    continue;
  }
  if (s.kind === 'home') {
    homeVisits++;
    // (FIRST-HOUR-3's measures, read from the save, nothing changed: the heroes held, the stars and crowns, the buildings standing and the
    //  one the camp calls for; a line each time any changes)
    const metric = await page.evaluate(() => {
      const m = window.__game?.meta;
      if (!m) return null;
      const bits = (n) => { let c = 0; for (let x = n; x; x >>= 1) c += x & 1; return c; };
      const stars = Object.values(m.armies ?? {}).reduce((n, a) => n + Object.values(a.met ?? {}).reduce((k, v) => k + bits(v), 0), 0);
      const built = ['sanctum', 'heroHall', 'mageTower', 'armoury', 'shrine'].filter((s) => (m.castle?.[s] ?? 0) > 0).join('+') || 'none';
      const call = document.querySelector('#home .hmGateCall')?.textContent?.trim() ?? '';
      return { heroes: m.unlocked.length, stars, crowns: m.crowns, stones: m.stones ?? 0, built, call, works: m.works?.id ?? '' };
    });
    const mk = JSON.stringify(metric);
    if (metric && mk !== lastMetric) { lastMetric = mk; console.log(`METRIC ${clock()} run ${runs} ${mk}`); metrics.push({ at: clock(), run: runs, ...metric }); writeFileSync(`${OUT}/metrics.json`, JSON.stringify(metrics, null, 1)); }
    // (the camp, as a player who has just come back: take what is offered, look round, then march again from the war table)
    const look = await page.evaluate(() => {
      const vis = (e) => !!e && e.getBoundingClientRect().width > 0 && e.checkVisibility();
      const mid = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
      const btns = [...document.querySelectorAll('button')].filter((b) => vis(b) && !b.disabled);
      const claim = btns.find((b) => /^Claim all/.test(b.textContent.trim())) ?? btns.find((b) => /^Claim/.test(b.textContent.trim()));
      const table = document.querySelector('.wtRoot');
      const army = document.getElementById('armyPage');
      const prep = btns.find((b) => b.classList.contains('asFight'));
      const marchAny = [...document.querySelectorAll('button')].find((b) => vis(b) && /March (to battle|with this warband)/.test(b.textContent));
      const march = marchAny && !marchAny.disabled ? marchAny : null;
      const autoPick = marchAny ? btns.find((b) => /Auto-pick/.test(b.textContent)) : null;
      const offTile = marchAny ? [...document.querySelectorAll('.plTile:not(.on)')].find((b) => vis(b) && !b.disabled) : null;
      const choose = btns.find((b) => /Choose your battle/i.test(b.textContent));
      const summon = btns.find((b) => /^Send 1 raven/.test(b.textContent.trim()));
      const back = btns.find((b) => /‹ Back|^Back$/.test(b.textContent.trim()) || b.id === 'hmSubBack');
      // (CASTLE-GATES: the camp's call to raise the next building, and the Castle's map)
      const gate = [...document.querySelectorAll('#home .hmGateCall')].find(vis);
      const map = [...document.querySelectorAll('.kmWrap')].find(vis);
      let camp = null;
      // (SECOND-HOUR: the glowing camp off the screen: the table is dragged to it, as a player looking for the glow does)
      let pan = null;
      if (vis(table) && table.table) { const r = table.querySelector('.wtCanvas')?.getBoundingClientRect(); const glow = table.table.states?.indexOf('next') ?? -1; const g = r && glow >= 0 ? table.table.campOnScreen(glow) : null; if (g && !(g[0] > 30 && g[0] < r.width - 30 && g[1] > 120 && g[1] < r.height - 120)) { const lim = (v, m) => Math.max(-m, Math.min(m, v)); pan = [r.left + r.width / 2, r.top + r.height / 2, lim(r.width / 2 - g[0], 130), lim(r.height / 2 - g[1], 220)]; } for (const i of [...(glow >= 0 ? [glow] : []), ...Array.from({ length: 12 }, (_, k) => k)]) { if (!r || camp) break; const c = table.table.campOnScreen(i); if (c && c[0] > 30 && c[0] < r.width - 30 && c[1] > 120 && c[1] < r.height - 120) camp = [r.left + c[0], r.top + c[1] - 30]; } }
      const dailyGlow = [...document.querySelectorAll('#hmDaily.cpNext')].find(vis);
      return { pan, daily: dailyGlow ? mid(dailyGlow) : null, gate: gate ? [mid(gate), gate.dataset.gate, gate.textContent.trim()] : null, map: map ? mid(map) : null, claim: claim ? [mid(claim), claim.textContent.trim()] : null, march: march ? mid(march) : null, council: !!marchAny, autoPick: autoPick ? mid(autoPick) : null, offTile: offTile ? mid(offTile) : null, prep: vis(army) && prep ? mid(prep) : null, camp, choose: choose ? mid(choose) : null, summon: summon ? mid(summon) : null, back: back ? mid(back) : null, title: document.querySelector('#hmSub h2, #hmSub .hmSubTitle, .omTitle')?.textContent?.trim() ?? '', words: marchAny ? (marchAny.closest('[id]')?.innerText ?? '').slice(0, 500) : (document.getElementById('hmSub')?.hidden === false ? document.getElementById('hmSub').innerText : document.getElementById('home').innerText).slice(0, 500) };
    });
    await once(`home:${runs}:${look.title}:${look.words.slice(0, 40)}`, `camp ${look.title || 'home'}`, look.words);
    if (homeVisits % 5 === 1) console.log(`  camp: ${JSON.stringify({ claim: look.claim?.[1], march: !!look.march, prep: !!look.prep, camp: !!look.camp, choose: !!look.choose, back: !!look.back, summon: !!look.summon, tabs: s.tabs.map((t) => t.name + (t.on ? '*' : '')).join('|') })}`);
    // (a player with stones and the Rookery tab's badge spends them while the heroes come whole: FIRST-HOUR-3 round 3, until six)
    const wantPull = metric && metric.built.includes('sanctum') && metric.stones > 0 && metric.heroes < 6 && pullsMade < 12;
    if (look.summon && (!summoned || wantPull) && s.tabs.some((t) => t.on && t.name.startsWith('Rookery'))) { summoned = true; pullsMade++; await once(`summon:${metric?.heroes}`, `recruit: before a stone is spent (${metric?.heroes} heroes)`, look.words); await p.tap(...look.summon); await p.wait(3500); await shot('recruit: a stone spent', ''); continue; }
    if (wantPull && !look.council && !look.prep && !s.sub && !look.claim) { const rec = s.tabs.find((t) => t.name.startsWith('Rookery')); if (rec && !rec.on) { await p.tap(...rec.at); await p.wait(1500); continue; } }
    if (look.claim && (claims[look.claim[1]] = (claims[look.claim[1]] ?? 0) + 1) <= 2) { await p.tap(...look.claim[0]); await p.wait(1500); continue; }
    // (CASTLE-GATES: the next building the camp calls for, raised as a player would: the call, its spot or plot where the map glides)
    if (look.gate && !look.council && !look.prep && !s.sub && s.tabs.some((t) => t.on && t.name.startsWith('Battle')) && (gates[look.gate[1]] = (gates[look.gate[1]] ?? 0) + 1) <= 3) {
      await once(`gate:${look.gate[1]}`, `camp: ${look.gate[2]}`, look.words);
      await p.tap(...look.gate[0]);
      await p.wait(2600);
      const map = await page.evaluate(() => { const m = [...document.querySelectorAll('.kmWrap')].find((e) => e.getBoundingClientRect().width > 0); if (!m) return null; const r = m.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      if (map) { await shot(`castle: the map glided to the ${look.gate[1]}'s building`, ''); await p.tap(map[0], map[1]); await p.wait(1600); }
      continue;
    }
    if (runs > RUNS) break;
    // (FIRST-WIN: the Daily's plaque glowing is where the camp points: followed)
    if (look.daily && !look.council && !look.prep && !s.sub && s.tabs.some((t) => t.on && t.name.startsWith('Battle'))) { await once(`daily:${runs}`, 'camp: the Daily glows', look.words); await p.tap(...look.daily); await p.wait(2500); continue; }
    if (look.council) await once(`council:${runs}`, 'the war council', look.words);
    if (look.council && !look.march && look.autoPick && !picked) { picked = true; await p.tap(...look.autoPick); await p.wait(1500); await shot('war council: auto-pick', ''); continue; }
    if (look.council && !look.march && picked && look.offTile && (adds++ < 3)) { await p.tap(...look.offTile); await p.wait(1200); await once(`added:${runs}`, 'war council: a fourth hero added by hand', ''); continue; }
    if (look.march) {
      await once(`march:${runs}`, 'war council before the march', '');
      const held = await page.evaluate(() => window.__game?.meta?.unlocked?.length ?? 0);
      console.log(`METRIC ${clock()} run ${runs + 1} starts with ${held} heroes`);
      metrics.push({ at: clock(), run: runs + 1, startHeroes: held });
      await p.tap(...look.march); runs++; await p.wait(4000);
      const mode = await page.evaluate(() => { const r = window.__game?.run; return r ? { mode: r.mode, party: r.party?.length ?? null } : null; });
      console.log(`RUN ${runs} ${JSON.stringify(mode)}`);
      continue;
    }
    if (look.prep) { await once(`army:${runs}`, 'the army page', ''); await p.tap(...look.prep); await p.wait(2500); continue; }
    if (look.pan && !look.council && !look.prep && (pans[runs] = (pans[runs] ?? 0) + 1) <= 8) { await drag(look.pan[0], look.pan[1], look.pan[0] + look.pan[2], look.pan[1] + look.pan[3]); await p.wait(900); continue; }
    if (look.camp) { await once(`table:${runs}`, 'the war table', ''); await p.tap(...look.camp); await p.wait(2500); continue; }
    if (look.back && homeVisits % 3 === 0) { await p.tap(...look.back); await p.wait(1500); continue; }
    const battle = s.tabs.find((t) => t.name.startsWith('Battle'));
    if (battle && !battle.on) { await p.tap(...battle.at); await p.wait(2000); continue; }
    if (look.choose) { await once(`choose:${runs}`, 'battle tab: choose your battle', look.words); await p.tap(...look.choose); await p.wait(2500); continue; }
    await p.wait(1500);
    continue;
  }
  // ---- the run itself
  if (s.status !== lastWave || s.phase !== lastPhase) {
    const m = /Wave (\d+)\/(\d+)/.exec(s.status);
    const wave = m ? Number(m[1]) : waveNo;
    waveNo = wave;
    if (s.phase === 'deploy' && (wave <= 3 || wave % 5 === 0 || wave >= Number(m?.[2] ?? 99) - 1)) await once(`deploy:${runs}:${wave}`, `run ${runs} wave ${wave}: deploy`, s.status);
    if (s.phase === 'fight') fightShots = 0;
    lastWave = s.status;
    lastPhase = s.phase;
  }
  if (s.phase === 'deploy') {
    // (as a player: hire while the gold lasts and the bench has room, then each hero still off the field tapped (a pair merges on a tap)
    //  and set on the nearest free tile to the foe; Auto where the game offers it)
    const free = await page.evaluate(() => [...document.querySelectorAll('#bench .card:not(.placed)')].filter((c) => c.getBoundingClientRect().width > 0 && !/On field|Sits out/.test(c.innerText)).map((c) => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
    const hire = await page.evaluate(() => { const b = document.getElementById('summon'); if (!b || b.disabled || !b.getBoundingClientRect().width) return null; const g = Number(document.getElementById('gold')?.textContent?.replace(/\D/g, '') || 0); const c = Number(b.textContent.replace(/\D/g, '') || 0); if (g < c) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    if (hire && free.length < 3 && (hires[waveKey()] ?? 0) < 4) { hires[waveKey()] = (hires[waveKey()] ?? 0) + 1; await p.tap(...hire); await p.wait(1000); continue; }
    // (a ready pair first: its rising-star badge, a tap merges it)
    const badge = await page.evaluate(() => { const b = [...document.querySelectorAll('#bench .card .mergeBadge')].find((e) => e.getBoundingClientRect().width > 0 && e.checkVisibility()); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    if (badge && (merges[waveKey()] ?? 0) < 4) { merges[waveKey()] = (merges[waveKey()] ?? 0) + 1; await p.tap(...badge); await p.wait(1500); continue; }
    if (free.length && (tries[waveKey()] ?? 0) < 8) {
      tries[waveKey()] = (tries[waveKey()] ?? 0) + 1;
      // (where the eye sees an open lit tile beside the party: read from the board's own drawing, nothing changed)
      const tile = await page.evaluate(() => {
        const g = window.__game;
        const c = g.app.canvas.getBoundingClientRect();
        const k = g.scale * g.zoom;
        const scr = (t) => [c.left + g.world.x + t.x * k, c.top + g.world.y + t.y * k];
        const feet = g.b.units.filter((u) => u.alive).map((u) => g.sprites.get(u.id)?.root?.getBounds()).filter(Boolean).map((r) => [c.left + r.x + r.width / 2, c.top + r.y + r.height]);
        const king = g.kingField?.root?.getBounds?.() ?? null;
        const kf = king ? [c.left + king.x + king.width / 2, c.top + king.y + king.height] : null;
        const floor = document.getElementById('panel')?.getBoundingClientRect().top ?? c.bottom;
        const tops = g.placementTops().map(scr).filter(([x, y]) => y > 150 && y < floor - 30 && x > 24 && x < innerWidth - 24)
          .filter(([x, y]) => !feet.some(([fx, fy]) => Math.abs(fx - x) < 24 * k + 6 && Math.abs(fy - y) < 14 * k + 8))
          .filter(([x, y]) => !kf || Math.hypot(kf[0] - x, kf[1] - y) > 40 * k);
        if (!tops.length) return null;
        const near = (t) => (feet.length ? Math.min(...feet.map(([fx, fy]) => Math.hypot(fx - t[0], fy - t[1]))) : Math.hypot(t[0] - innerWidth / 2, t[1] - 400));
        return tops.sort((a, b) => near(a) - near(b))[0];
      });
      const before = await page.evaluate(() => document.getElementById('status')?.textContent);
      if (tile) {
        // (a tap on the card, then on the tile; a drag if that did not take)
        await p.tap(...free[0]);
        await p.wait(500);
        const picked = await page.evaluate(() => document.getElementById('status')?.textContent);
        await p.tap(tile[0], tile[1] - 4);
        await p.wait(700);
        const after = await page.evaluate(() => document.getElementById('status')?.textContent);
        console.log(`  tap: ${before} | ${picked} | ${after}`);
        if (after === before || /^Place/.test(after ?? '')) { await drag(free[0][0], free[0][1], tile[0], tile[1] - 4); }
      }
      await p.wait(600);
      console.log(`  placed a hero: ${tile ? tile.map(Math.round) : 'no open tile seen'} → ${await page.evaluate(() => document.getElementById('status')?.textContent)}`);
      await p.wait(800);
      continue;
    }
    if (s.auto) { await p.tap(...s.auto); await p.wait(900); }
    if (s.fight) { await once(`deployed:${runs}:${lastWave}`, `${lastWave.split('·')[0].trim()}: ready to fight`, lastWave); await p.tap(...s.fight); await p.wait(1500); }
    else await p.wait(1000);
    continue;
  }
  if (s.phase === 'fight') {
    if (s.speed && s.speedOn === '1') { await p.tap(...s.speed); await p.wait(300); }
    const m = /Wave (\d+)/.exec(s.status);
    if (fightShots === 0 && Number(m?.[1] ?? 0) <= 3) { fightShots++; await p.wait(4000); await shot(`run ${runs} wave ${m?.[1]}: fighting`, s.status); continue; }
    if (s.ready.length) { await p.tap(...s.ready[0]); await once(`ult:${runs}`, 'an ultimate tapped', ''); await p.wait(600); continue; }
    if (s.spell && Date.now() - castAt > 7000) {
      castAt = Date.now();
      await p.tap(...s.spell);
      await p.wait(1100);
      const nodes = await page.evaluate(() => [...document.querySelectorAll('.sfNode')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(); return { at: [r.left + r.width / 2, r.top + r.height / 2], cls: e.className, label: e.getAttribute('aria-label') ?? e.title ?? '' }; }));
      await once(`fan:${runs}`, 'the spell fan open', JSON.stringify(nodes.map((x) => `${x.label} [${x.cls}]`)));
      const decreeNode = nodes.find((x) => /sfDecree/.test(x.cls) && !/dim/.test(x.cls));
      const wave = Number(/Wave (\d+)\/(\d+)/.exec(s.status)?.[1] ?? 0);
      const pick = (decreeNode && (wave >= 13 || /boss|Warlord/i.test(s.status)) ? decreeNode : null) ?? nodes.find((x) => !/sfDecree|dim/.test(x.cls));
      if (pick) { await p.tap(...pick.at); await p.wait(400); await p.tap(197, 300); await p.wait(400); }
      else await p.tap(...s.spell);
      await p.wait(500);
      continue;
    }
    await p.wait(1200);
    continue;
  }
  await p.wait(1000);
}
await shot('where the walk ended', await page.evaluate(() => document.body.innerText.slice(0, 600)));
writeFileSync(`${OUT}/log.json`, JSON.stringify(log, null, 1));
console.log(p.errors.length ? p.errors.join('\n') : 'no page errors');
await p.close();
