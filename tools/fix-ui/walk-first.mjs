// FIX-UI (docs/notes/fix-ui.md): the walk of everything a NEW player sees: the title card, the opening film's frame, the king and starter
// picks, the guided first run's coach marks, the camp's tour, every tutorial card, the one-time notices and the cards an old save is told.
//
//   FIXUI_ROOT=out/web-base FIXUI_OUT=out/fix-ui/first timeout 280 node tools/fix-ui/walk-first.mjs [scene ...] [--w 393]
//
// Each scene opens its own page (its own save), takes its pictures with `shot` and closes; a scene that fails is logged ("FAIL scene")
// and the walk goes on. `--list` names the scenes.
import { saveOf, clear, shot, finish, SIZES, browser, base } from './lib.mjs';

const args = process.argv.slice(2);
const wAt = args.indexOf('--w');
const W = wAt >= 0 ? Number(args[wAt + 1]) : 393;
const [, H] = SIZES.find(([w]) => w === W) ?? [W, 852];
const want = args.filter((a, i) => !a.startsWith('--') && i !== wAt + 1);
const wait = (page, ms) => page.waitForTimeout(ms);
const mid = (page, sel) => page.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
const tapSel = async (page, sel) => { const at = await mid(page, sel); if (at) await page.touchscreen.tap(at[0], at[1]); return !!at; };
const tapText = (page, re, scope = 'button') => page.evaluate(([src, scope]) => { const re = new RegExp(src); const b = [...document.querySelectorAll(scope)].find((x) => x.getBoundingClientRect().width > 0 && re.test(x.textContent.trim())); b?.click(); return !!b; }, [re.source, scope]);
const coachTitle = (page) => page.evaluate(() => document.querySelector('#coachCard .omTitle')?.textContent ?? null);
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---- saves
const BAND = ['paladin', 'inquisitor', 'cleric'];
const RUN = ['hire', 'place', 'hire2', 'place2', 'fight', 'lives', 'hire3', 'place3', 'traits', 'fight2', 'skills', 'onward'];
const CAMP = ['campCastle', 'campTrophy', 'campRecruit', 'campHeroes', 'campSpells', 'campBattle', 'campDaily'];
const army = (met) => ({ waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: met }, first: 1, chests: [] });
/** A save just past its guided run (tools/first-hour-3/shots.mjs): the Orc Warband beaten for `stars`, the buildings given. */
const young = (stars, castle, done, more = {}) => ({
  seed: 7, crowns: 400, stones: 3, unlocked: BAND, party: BAND, xp: Object.fromEntries(BAND.map((k) => [k, 900])), bestStage: 15,
  armies: stars ? { orcs: army((1 << stars) - 1) } : {}, armySeen: ['orcs', 'undead'], opened: ['orcs'], king: { owned: ['iron_stag'], chosen: 'iron_stag' },
  castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 0, stable: 0, library: 0, ...castle }, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], gearPaid: true,
  firstSteps: { done: [...RUN, ...done], ran: true }, gatesSettled: true, runsBegun: 1, ...more,
});
/** A page with a save written whole (not spread over lib's 'mid'): storage set, then the game loaded. */
async function openRaw(meta, { settings = {}, store = {}, tipsOff = true, viewport = { width: W, height: H }, ua } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, ...(ua ? { userAgent: ua } : {}) });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.clock.setFixedTime(new Date(Date.UTC(2026, 9, 21, 16, 0)));
  await page.addInitScript(([m, settings, store, tipsOff]) => {
    if (sessionStorage.getItem('fixui-set')) return;
    sessionStorage.setItem('fixui-set', '1');
    localStorage.clear();
    if (m) localStorage.setItem('legends.meta', JSON.stringify(m));
    if (tipsOff) localStorage.setItem('lotf-tips-off', '1');
    if (m || Object.keys(settings).length) localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, quips: false, ...settings }));
    for (const [k, v] of Object.entries(store)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, [meta, settings, store, tipsOff]);
  await tryCss(page);
  await page.goto(base);
  page.__size = `${viewport.width}`;
  return { ctx, page };
}
const TUT_ALL = ['pause', 'decree', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'runeFirst', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'eidolonMarks', 'ultimates', 'autoPlace', 'tavern', 'quests', 'warband', 'relics', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'shop'];
/** FIXUI_CSS=<css>: a fix tried by injection (a throwaway run, with FIXUI_OUT somewhere else). */
const tryCss = (page) => (process.env.FIXUI_CSS ? page.addInitScript((css) => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }), process.env.FIXUI_CSS) : null);
const boxes = (page, sels) => page.evaluate((sels) => sels.map((s) => { const e = document.querySelector(s); if (!e) return `${s}: none`; const r = e.getBoundingClientRect(); return `${s}: ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} (scroll ${e.scrollWidth}x${e.scrollHeight})`; }).join('\n      '), sels);
/** lib's save of a kind ('mid', 'late'), opened our way (so a fix can be tried by injection, and a notice queued before the load). */
const TIPS = ['home', 'deploy', 'fight', 'mana', 'skill', 'ult', 'summon', 'crowns', 'talents', 'castle', 'spellbook', 'stash', 'equipment', 'recycle', 'retry', 'autoReplay'];
async function openKind(kind, extra = {}, store = {}) {
  const o = await openRaw(saveOf(kind, extra), { settings: { speed: 1, ruler: 'iron_stag' }, store: { 'legends.tips': TIPS, ...store } });
  await homeUp(o.page);
  await wait(o.page, 1200);
  return o;
}
const homeUp = (page) => page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });

/** The new player's start by touch: Begin, the film skipped, the first king, the first pack; ends on the first deploy. */
async function begin(page, { shots = false, king = 0, pack = 0 } = {}) {
  await page.waitForSelector('#titleBeat .omPrimary', { timeout: 120000 });
  await wait(page, 800);
  if (shots) await shot(page, 'boot-title');
  await tapSel(page, '#titleBeat .omPrimary');
  // (with animations removed, the film's card in its place: its Begin; else the opening film, if the build plays one: its frame and Skip pictured, then skipped)
  for (let i = 0; i < 40; i++) {
    if (await page.evaluate(() => !!document.querySelector('#kingPick .kpKing'))) break;
    const skip = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getBoundingClientRect().width > 0 && /^(Skip|Begin)/.test(x.textContent.trim())); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, Math.round(r.width), Math.round(r.height), b.id || b.className]; });
    if (skip) {
      if (shots) { await wait(page, 1500); await shot(page, 'boot-film'); console.log('   film skip', JSON.stringify(skip)); }
      await page.touchscreen.tap(skip[0], skip[1]);
    }
    await wait(page, 500);
  }
  await page.waitForSelector('#kingPick .kpKing', { timeout: 60000 });
  await wait(page, 900);
  if (shots) await shot(page, 'boot-king-0');
  const kings = await page.evaluate(() => [...document.querySelectorAll('#kingPick .kpKing')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
  if (shots) for (let i = 0; i < kings.length; i++) { await page.touchscreen.tap(...kings[i]); await shot(page, `boot-king-${i + 1}`); }
  await page.touchscreen.tap(...kings[king]);
  await wait(page, 300);
  await tapSel(page, '#kingPick .omPrimary');
  for (let i = 0; i < 40; i++) {
    if (await page.evaluate(() => !!document.querySelector('#starter .omChoice'))) break;
    await tapText(page, /^Skip/);
    await wait(page, 500);
  }
  await page.waitForSelector('#starter .omChoice', { timeout: 60000 });
  await wait(page, 900);
  if (shots) await shot(page, 'boot-starter-0');
  const packs = await page.evaluate(() => [...document.querySelectorAll('#starter .omChoice')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + 40]; }));
  if (shots) for (let i = 0; i < packs.length; i++) { await page.touchscreen.tap(...packs[i]); await shot(page, `boot-starter-${i + 1}`); }
  await page.touchscreen.tap(...packs[pack]);
  await wait(page, 300);
  await tapSel(page, '#starter .omPrimary');
}

/** The guided run played by touch as tools/first-steps/walk.mjs plays it, each new mark pictured, until `until(seenTitles)` or the time is up. */
async function guided(page, prefix, limitMs, stopAt = []) {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y })) });
  const drag = async (x0, y0, x1, y1, n = 14) => { await touch('touchStart', [[x0, y0]]); for (let i = 1; i <= n; i++) { await touch('touchMove', [[x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]]); await wait(page, 16); } await touch('touchEnd', []); };
  const seen = [];
  const flags = new Set();
  const t0 = Date.now();
  while (Date.now() - t0 < limitMs) {
    const s = await page.evaluate(() => {
      const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().width > 0;
      const m = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
      const card = document.querySelector('#coachCard .om');
      if (card && document.querySelector('#coach')) {
        const ring = document.querySelector('#coach .coRing').getBoundingClientRect();
        const hand = document.querySelector('#coach .coHand');
        const hx = parseFloat(hand.style.left), hy = parseFloat(hand.style.top);
        const dx = parseFloat(hand.style.getPropertyValue('--dx') || 'NaN'), dy = parseFloat(hand.style.getPropertyValue('--dy') || 'NaN');
        const nx = card.querySelector('.omPrimary:not(:disabled)');
        return { kind: 'coach', title: card.querySelector('.omTitle').textContent, next: nx ? m(nx) : null, from: [ring.left + ring.width / 2, ring.top + ring.height / 2], to: Number.isFinite(dx) ? [hx + dx, hy + dy] : null };
      }
      const phase = document.body.dataset.phase;
      if (!document.getElementById('home').hidden) return { kind: 'home' };
      const tut = document.querySelector('#tutorialCard .omPrimary');
      if (vis(tut)) return { kind: 'card', at: m(tut), what: 'tutorial-' + (document.querySelector('#tutorialCard .omTitle')?.textContent ?? '') };
      const om = [...document.querySelectorAll('.omVeil .omPrimary, .omVeil .omBack')].filter(vis);
      if (om.length) return { kind: 'card', at: m(om[0]), what: 'card-' + (om[0].closest('.omVeil')?.id || om[0].closest('.omVeil')?.querySelector('.omTitle')?.textContent || 'x') };
      const ev = [...document.querySelectorAll('#events button')].filter(vis);
      if (ev.length) return { kind: 'card', at: m(ev[ev.length - 1]), what: 'event' };
      const nx = document.getElementById('next');
      if (vis(nx)) return { kind: 'card', at: m(nx), what: 'wave-end' };
      const rc = [...document.querySelectorAll('#recap button')].filter(vis);
      if (rc.length) return { kind: 'card', at: m(rc[rc.length - 1]), what: 'recap' };
      const tip = document.getElementById('tipGot');
      if (vis(tip)) return { kind: 'card', at: m(tip), what: 'tip' };
      if (phase === 'deploy') { const f = document.getElementById('fight'); if (vis(f) && !f.disabled) return { kind: 'tap', at: m(f), what: 'deploy' }; }
      return { kind: 'wait', what: 'phase-' + phase };
    });
    if (s.kind === 'coach') {
      if (seen.at(-1)?.title !== s.title) {
        await wait(page, 700);
        seen.push({ title: s.title, tries: 0 });
        await shot(page, `${prefix}-${String(seen.length).padStart(2, '0')}-${slug(s.title)}`);
        if (stopAt.includes(s.title)) return seen;
      }
      if (++seen.at(-1).tries > 8) { console.log(`   stuck on "${s.title}"`); return seen; }
      if (s.next) await page.touchscreen.tap(...s.next);
      else if (s.to) await drag(s.from[0], s.from[1], s.to[0], s.to[1]);
      else await page.touchscreen.tap(...s.from);
      await wait(page, 900);
      continue;
    }
    if (s.kind === 'home') return seen;
    // (each other kind of thing pictured the first time it shows)
    if (s.what && !flags.has(s.what)) {
      flags.add(s.what);
      await shot(page, `${prefix}-x-${slug(s.what)}`.slice(0, 60));
    }
    if (s.at) await page.touchscreen.tap(...s.at);
    await wait(page, s.kind === 'wait' ? 1500 : 1000);
  }
  return seen;
}

const SCENES = {
  // the loading screen, the title card, the film's frame, both picks, the first deploy with its first mark
  async boot() {
    const { ctx, page } = await openRaw(null, { tipsOff: false });
    try {
      await page.waitForSelector('body', { timeout: 20000 });
      await shot(page, 'boot-loading', { wait: 0, check: false });
      await begin(page, { shots: true });
      await page.waitForFunction(() => !!document.querySelector('#coachCard .om'), null, { timeout: 90000 });
      await wait(page, 1200);
      await shot(page, 'boot-first-deploy');
      // (Skip tutorial asks once more)
      await tapSel(page, '#coachCard .omBack');
      await wait(page, 700);
      await shot(page, 'boot-skip-confirm');
    } finally { await ctx.close(); }
  },
  // the guided run's marks by touch, wave 1 and 2
  async guided() {
    const { ctx, page } = await openRaw(null, { tipsOff: false });
    try {
      await begin(page);
      await page.waitForFunction(() => !!document.querySelector('#coachCard .om'), null, { timeout: 90000 });
      const seen = await guided(page, 'guided', 200000, ['The road ahead']);
      console.log('   marks:', seen.map((s) => s.title).join(' | '));
    } finally { await ctx.close(); }
  },
  // the camp's tour: each step's mark on a save just past its guided run (tools/first-hour-3/shots.mjs)
  async tour() {
    const T = [
      ['sanctum', young(1, {}, [], { stones: 0 })],
      ['trophy', young(1, { sanctum: 1 }, ['campCastle'], { stones: 0 })],
      ['recruit', young(1, { sanctum: 1 }, ['campCastle', 'campTrophy'])],
      ['heroes', young(1, { sanctum: 1, heroHall: 1 }, ['campCastle', 'campTrophy', 'campRecruit'])],
      ['spells', young(3, { sanctum: 1, heroHall: 1, mageTower: 1 }, ['campCastle', 'campTrophy', 'campRecruit', 'campHeroes'])],
      ['battle', young(3, { sanctum: 1, heroHall: 1, mageTower: 1 }, ['campCastle', 'campTrophy', 'campRecruit', 'campHeroes', 'campSpells'], { stones: 0, pulls: 1 })],
      ['daily', young(3, { sanctum: 1, heroHall: 1, mageTower: 1 }, ['campCastle', 'campTrophy', 'campRecruit', 'campHeroes', 'campSpells', 'campBattle'], { stones: 0, pulls: 1 })],
    ];
    for (const [name, meta] of T) {
      const { ctx, page } = await openRaw(meta);
      try {
        await homeUp(page);
        let got = null;
        for (let i = 0; i < 14 && !(got = await coachTitle(page)); i++) {
          const t = await page.evaluate(() => { const c = document.querySelector('#tutorialCard, .omVeil:not(#coachCard)'); return c ? (c.querySelector('.omTitle')?.textContent ?? c.id) : null; });
          if (t) { await shot(page, `tour-${name}-pre-${slug(t)}`.slice(0, 70)); await page.evaluate(() => document.querySelector('#tutorialCard .omPrimary, .omVeil:not(#coachCard) .omPrimary')?.click()); }
          await wait(page, 1000);
        }
        await wait(page, 700);
        console.log(`   ${name}: "${got}"`);
        await shot(page, `tour-${name}`);
        // (the mark done as it asks, and what it opens pictured)
        const ring = await mid(page, '#coach .coRing');
        const next = await mid(page, '#coachCard .omPrimary:not(:disabled)');
        if (next) await page.touchscreen.tap(...next); else if (ring) await page.touchscreen.tap(...ring);
        await wait(page, 2500);
        await shot(page, `tour-${name}-after`);
      } finally { await ctx.close(); }
    }
  },
  // the Overlook as a brand-new save sees it: the tutorial skipped and Home pressed; the locked tabs and their shut cards
  async overlook() {
    for (const [name, meta] of [['fresh', young(0, {}, [], { firstSteps: { done: [], off: true }, xp: {}, bestStage: 0, runsBegun: 0, armySeen: [], opened: [] })], ['first-win', young(1, {}, [...CAMP], { stones: 0 })]]) {
      const { ctx, page } = await openRaw(meta);
      try {
        await homeUp(page);
        await wait(page, 2000);
        await shot(page, `overlook-${name}-0`);
        await clear(page);
        await shot(page, `overlook-${name}`);
        console.log('      road tag:', await page.evaluate(() => { const t = document.querySelector('#hmRoad .cpTag'); if (!t) return 'none'; const c = getComputedStyle(t); const sm = t.querySelector('small'); const r = sm.getBoundingClientRect(); const at = document.elementsFromPoint(r.left + r.width / 2, r.bottom - 3).slice(0, 4).map((e) => e.tagName + '.' + e.className); const cs = getComputedStyle(sm); return JSON.stringify({ overflow: c.overflow, pad: c.padding, border: c.borderWidth, biw: c.borderImageWidth, bis: c.borderImageSource.slice(-30), slice: c.borderImageSlice, bg: c.backgroundImage.slice(0, 40), h: c.height, filter: c.filter, smallColor: cs.color, smallFont: cs.font, smallOverflow: cs.overflow, smallH: r.height, smallScroll: sm.scrollHeight, at }); }));
        console.log('     ', await boxes(page, ['.cpWrap', '.cpDailySlot', '#hmDaily', '#hmDaily .cpTag', '.cpRoadSlot', '#hmRoad', '#hmRoad .cpTag', '#hmRoad .cpTag b', '#hmRoad .cpTag small', '.hmGateCall', '.hmBanner', '#hmTabs']));
        const tabs = await page.evaluate(() => [...document.querySelectorAll('#hmTabs .hmTab')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), locked: b.classList.contains('locked'), at: [r.left + r.width / 2, r.top + r.height / 2], w: Math.round(r.width), h: Math.round(r.height) }; }));
        console.log('   tabs', JSON.stringify(tabs.map((t) => `${t.t}${t.locked ? '(locked)' : ''} ${t.w}x${t.h}`)));
        for (const t of tabs) {
          await page.touchscreen.tap(...t.at);
          await wait(page, 1500);
          await shot(page, `overlook-${name}-tab-${slug(t.t)}`);
          await clear(page, 4);
        }
        // (the shut cards with no tab of their own)
        for (const f of ['relics', 'eidolons']) {
          await page.evaluate((f) => window.__game.home.shutCard(f), f);
          await shot(page, `overlook-${name}-shut-${f}`, { wait: 700 });
          await clear(page, 4);
        }
      } finally { await ctx.close(); }
    }
  },
  // the castle gates' cards: each building's first stand, the first relic, an old save's settled card
  async gates() {
    for (const f of ['summoning', 'heroes', 'spells', 'relics', 'eidolons']) {
      const { ctx, page } = await openRaw(young(3, { sanctum: 1, heroHall: 1, mageTower: 1, reliquary: 1, summoner: 1 }, [...CAMP], { tutorials: TUT_ALL, gatesOpen: true }), { store: { 'legends.notices': [{ kind: 'gate', feature: f }] } });
      try {
        await homeUp(page);
        await page.waitForSelector('.omVeil .om', { timeout: 15000 });
        await shot(page, `gate-opened-${f}`, { wait: 900 });
      } finally { await ctx.close(); }
    }
    const { ctx, page } = await openRaw(young(3, { sanctum: 1, heroHall: 1, mageTower: 1 }, [...CAMP], { tutorials: TUT_ALL, gatesNote: ['summoning', 'heroes', 'spells', 'relics', 'eidolons'] }));
    try {
      await homeUp(page);
      await page.waitForSelector('.omVeil .om', { timeout: 15000 });
      await shot(page, 'gate-settled', { wait: 900 });
    } finally { await ctx.close(); }
  },
  // the notices owed on the main menus: spells learnt, a building finished, the Long Road opened
  async notices() {
    const N = [
      ['spells', { kind: 'spells', tiers: [{ tier: 1, spells: ['rally', 'spearThrow', 'meteor', 'venom'] }, { tier: 2, spells: ['warcry', 'pikeWall', 'cinders'] }] }],
      ['built', { kind: 'built', site: 'treasury', level: 2 }],
      ['road', { kind: 'road' }],
    ];
    for (const [name, n] of N) {
      // (a young save owes nothing else; the late save is owed the ending's card, the road's and a relic's reveal: all pictured once)
      const { ctx, page } = name === 'road' ? await openKind('late', {}, {}) : await openRaw(young(3, { sanctum: 1, heroHall: 1, mageTower: 1 }, [...CAMP], { tutorials: TUT_ALL, pulls: 1, stones: 0 }), { store: { 'legends.notices': [n] } });
      try {
        await homeUp(page);
        // (the late save is owed the ending's card too: each card pictured as it comes, then closed)
        for (let i = 0; i < 5; i++) {
          const ok = await page.waitForSelector('.omVeil .om', { timeout: 8000 }).catch(() => null);
          if (!ok) break;
          await wait(page, 900);
          const t = await page.evaluate(() => document.querySelector('.omVeil .om .omTitle')?.textContent ?? 'card');
          await shot(page, `notice-${name}-${slug(t)}`.slice(0, 60));
          await page.evaluate(() => (document.querySelector('.omVeil .omBack') ?? document.querySelector('.omVeil .omPrimary'))?.click());
          await wait(page, 1200);
        }
      } finally { await ctx.close(); }
    }
  },
  // what an old save is told once: the gear paid back (a card), and the toasts for the Assault, the Last Stand, the Calamity, the Trial
  async gone() {
    const G = {
      gear: { gearGone: { crowns: 48250, pieces: 37, sold: 30100, glyphs: 9150, repairs: 2400, smithy: 6600, shards: [{ id: 'greatEmber', n: 8 }, { id: 'phoenixFeather', n: 4 }, { id: 'squireSignet', n: 4 }], legends: 2 } },
      assault: { assaultGone: { crowns: 12850, soldiers: 140, scouts: 12, holds: 6, drill: 2000 } },
      stand: { standGone: { crowns: 3136, stones: 12, badges: 4, waves: 23, chests: 3, best: 31 } },
      calamity: { calamityGone: { crowns: 1700, ores: 14, maps: 4, clears: 3 } },
      trial: { trialGone: { crowns: 2500, stones: 6, tiers: 2, laurels: 3, ended: true } },
    };
    for (const [name, extra] of Object.entries(G)) {
      const o = await openRaw(saveOf('mid', { tutorials: TUT_ALL, ...extra }), { settings: { speed: 1, ruler: 'iron_stag' }, store: { 'legends.tips': TIPS } });
      try {
        const page = o.page;
        await homeUp(page);
        if (name !== 'gear') {
          // (a card over the camp holds the toast back: sent away, then the toast caught once it has slid in)
          for (let i = 0; i < 20; i++) {
            const t = await page.evaluate(() => { const e = document.querySelector('.toast.show'); if (!e) return null; const r = e.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}: ${e.textContent}`; });
            if (t) { console.log('   toast', t); break; }
            await page.evaluate(() => document.querySelector('#tutorialCard .omPrimary, .omVeil .omBack, .omVeil .omPrimary')?.click());
            await wait(page, 500);
          }
          await wait(page, 450);
        }
        await shot(page, `gone-${name}`, { wait: name === 'gear' ? 1200 : 100 });
      } finally { await o.ctx.close(); }
    }
  },
  // every tutorial card, opened from Settings, Tutorials (the same card the moment raises), and the page itself
  async tutorials() {
    const part = Number(process.env.PART ?? 0);
    const { ctx, page } = await openKind('late');
    try {
      await clear(page);
      await page.evaluate(() => { [...document.querySelectorAll('#gear, #hmGear, [aria-label="Settings"]')].find((e) => e.offsetParent)?.click(); });
      await wait(page, 700);
      if (!part) await shot(page, 'settings-menu');
      await page.evaluate(() => document.querySelector('.setMenu[data-page="tutorials"]')?.click());
      await wait(page, 700);
      if (!part) await shot(page, 'tutorials-page');
      const rows = await page.evaluate(() => [...document.querySelectorAll('#tutorials .tuRow')].map((b) => b.querySelector('b')?.textContent ?? b.textContent.trim()));
      console.log('   rows', rows.length, rows.join(' | '));
      const from = part ? 18 : 0, to = part ? rows.length : 18;
      for (let i = from; i < Math.min(to, rows.length); i++) {
        await page.evaluate((i) => { const r = document.querySelectorAll('#tutorials .tuRow')[i]; r.scrollIntoView({ block: 'center' }); r.click(); }, i);
        await wait(page, 600);
        const up = await page.evaluate(() => { const c = document.querySelector('#tutorialCard .om, #coachCard .om, .omVeil:not(#settings) .om'); return c ? (c.querySelector('.omTitle')?.textContent ?? '?') : null; });
        if (!up) { console.log(`   no card for "${rows[i]}"`); await shot(page, `tut-${String(i).padStart(2, '0')}-none-${slug(rows[i])}`.slice(0, 60)); continue; }
        await shot(page, `tut-${String(i).padStart(2, '0')}-${slug(rows[i])}`.slice(0, 60));
        await page.evaluate(() => (document.querySelector('#tutorialCard .omPrimary') ?? document.querySelector('.omVeil:not(#settings) .omPrimary'))?.click());
        await wait(page, 350);
      }
    } finally { await ctx.close(); }
  },
  // a phone held sideways
  async turn() {
    const { ctx, page } = await openRaw(young(3, { sanctum: 1, heroHall: 1, mageTower: 1 }, [...CAMP], { tutorials: TUT_ALL }), { viewport: { width: H, height: W } });
    try {
      await homeUp(page);
      page.__size = `${W}`;
      await shot(page, 'turn-up', { wait: 1500 });
    } finally { await ctx.close(); }
  },
  // a new player who skips the tutorial: the plain first deploy with the old tips, hiring, the first fight's HUD, the wave's end, Home
  async skiphome() {
    const { ctx, page } = await openRaw(null, { tipsOff: false });
    try {
      await begin(page);
      await page.waitForFunction(() => !!document.querySelector('#coachCard .om'), null, { timeout: 90000 });
      await wait(page, 800);
      await tapSel(page, '#coachCard .omBack');
      await wait(page, 600);
      await tapSel(page, '#coachSkip .omPrimary');
      await wait(page, 1500);
      // (the old tips, each pictured as it comes)
      const tips = async (tag) => { for (let i = 0; i < 6; i++) { const t = await page.evaluate(() => { const e = document.getElementById('tip'); return e && !e.hidden ? document.getElementById('tipText').textContent : null; }); if (!t) break; await shot(page, `skip-${tag}-tip${i}`); console.log('   tip:', t.slice(0, 90)); await tapSel(page, '#tipGot'); await wait(page, 700); } };
      await shot(page, 'skip-deploy-0');
      await tips('deploy');
      for (let i = 0; i < 2; i++) { await tapSel(page, '#summon'); await wait(page, 700); await tips(`hire${i}`); }
      await shot(page, 'skip-deploy-hired');
      // (a bench hero tapped: its card)
      await page.evaluate(() => window.__game.autoArrange(true));
      await wait(page, 900);
      await tips('placed');
      await shot(page, 'skip-deploy-placed');
      await tapSel(page, '#fight');
      await wait(page, 2500);
      await tips('fight');
      await shot(page, 'skip-fight');
      await tapSel(page, '#speed');
      // (the foes weakened so the wave ends soon; whatever card comes is pictured)
      for (let i = 0; i < 60; i++) {
        const st = await page.evaluate(() => { const g = window.__game; for (const u of g.b.units) if (u.side === 'foe' && u.alive) u.hp = Math.min(u.hp, 1); const vis = (e) => e && e.offsetParent !== null; return { phase: document.body.dataset.phase, card: document.querySelector('.omVeil .omTitle')?.textContent ?? null, next: vis(document.getElementById('next')), tip: !document.getElementById('tip').hidden }; });
        if (st.tip) await tips(`fight${i}`);
        if (st.card) { await shot(page, `skip-fight-card-${slug(st.card)}`.slice(0, 60)); await page.evaluate(() => (document.querySelector('.omVeil .omPrimary') ?? document.querySelector('.omVeil .omBack'))?.click()); }
        if (st.next || st.phase === 'deploy') { console.log('   wave over:', JSON.stringify(st)); break; }
        await wait(page, 1000);
      }
      await wait(page, 1200);
      await shot(page, 'skip-wave-end');
      await tapSel(page, '#next');
      await wait(page, 2500);
      await tips('wave2');
      await shot(page, 'skip-deploy-wave2');
      // (Home, as a player leaving the run)
      await tapText(page, /^Home/);
      await wait(page, 2500);
      await shot(page, 'skip-home-0');
      for (let i = 0; i < 5; i++) {
        const t = await page.evaluate(() => { const e = document.getElementById('tip'); if (e && !e.hidden) return 'tip'; const c = document.querySelector('#tutorialCard .omTitle, .omVeil .omTitle'); return c ? c.textContent : null; });
        if (!t) break;
        await shot(page, `skip-home-${i + 1}-${slug(t)}`.slice(0, 60));
        await page.evaluate(() => { const e = document.getElementById('tip'); if (e && !e.hidden) return document.getElementById('tipGot').click(); (document.querySelector('#tutorialCard .omPrimary') ?? document.querySelector('.omVeil .omPrimary') ?? document.querySelector('.omVeil .omBack'))?.click(); });
        await wait(page, 1200);
      }
      await shot(page, 'skip-home');
    } finally { await ctx.close(); }
  },
  // the first run's end: the last wave won (the first clear's card and what follows), and a run lost
  async runend() {
    for (const how of ['won', 'lost']) {
      const { ctx, page } = await openRaw(young(0, {}, [], { firstSteps: { done: [...RUN], ran: true }, stones: 0 }));
      try {
        await homeUp(page);
        await wait(page, 1500);
        await clear(page);
        await page.evaluate(() => {
          const g = window.__game;
          const r = JSON.parse(JSON.stringify(g.run));
          Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 15, over: false, cleared: false, gold: 40, event: undefined, roster: ['paladin', 'inquisitor', 'cleric'].map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
          document.getElementById('home').hidden = true;
          g.startRun(r);
          g.autoArrange(true);
        });
        await wait(page, 1500);
        // (the boss's film, if one plays: its frame pictured once, then skipped)
        for (let i = 0; i < 8; i++) { const at = await mid(page, '.efSkip'); if (!at) break; if (!i && how === 'won') await shot(page, 'runend-film', { check: false }); await page.touchscreen.tap(...at); await wait(page, 900); }
        await clear(page);
        await shot(page, `runend-${how}-deploy`);
        // (Fight pressed until the fight is on: a film's veil closing can swallow the first tap)
        for (let i = 0; i < 6 && (await page.evaluate(() => window.__game.b?.phase)) !== 'fight'; i++) { await tapSel(page, '#fight'); await wait(page, 1500); }
        await wait(page, 1000);
        await shot(page, `runend-${how}-fight`);
        const seen = new Set();
        for (let i = 0; i < 70; i++) {
          const st = await page.evaluate((how) => {
            const g = window.__game;
            if (g.b?.phase === 'fight') {
              if (how === 'won') { for (const u of g.b.units) if (u.side === 'foe' && u.alive) u.hp = Math.min(u.hp, 1); }
              else { if (g.b.lives) g.b.lives.left = 0; for (const u of g.b.units) if (u.side === 'hero' && u.alive) u.hp = Math.min(u.hp, 1); }
            }
            const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().width > 0;
            const what = [];
            for (const id of ['result', 'recap', 'events', 'cutscene']) if (vis(document.getElementById(id))) what.push(id);
            for (const v of document.querySelectorAll('.omVeil:not(#resultCard, #recap)')) if (vis(v.querySelector('.om'))) what.push('om:' + (v.id || '') + ':' + (v.querySelector('.omTitle')?.textContent ?? ''));
            for (const c of ['.rvCard', '.unlock', '.earnedArrival', '.chestShow']) if (vis(document.querySelector(c))) what.push(c);
            return { phase: document.body.dataset.phase, home: !document.getElementById('home').hidden, what: what.join('|') };
          }, how);
          if (st.what && !seen.has(st.what)) {
            seen.add(st.what);
            await wait(page, st.what === 'result' ? 250 : 1300);
            await shot(page, `runend-${how}-${String(seen.size).padStart(2, '0')}-${slug(st.what)}`.slice(0, 70));
            console.log('   ', st.what);
          }
          if (st.home && !st.what) break;
          { const at = await mid(page, '.efSkip'); if (at) { await page.touchscreen.tap(...at); await wait(page, 900); continue; } }
          // (go on as a player would: the card's main button, the result's Next, the recap's last button)
          if (st.what) await page.evaluate(() => {
            const vis = (e) => e && e.offsetParent !== null && e.getBoundingClientRect().width > 0;
            const b = [...document.querySelectorAll('.omVeil .omPrimary, .omVeil .omBack, #next, #recap button, .rvCard button, .unlock button, .chestShow button, #cutscene button')].filter(vis);
            (b.find((x) => x.matches('.omPrimary')) ?? b[b.length - 1])?.click();
          });
          await wait(page, 1000);
        }
        await wait(page, 1500);
        await shot(page, `runend-${how}-home`);
      } finally { await ctx.close(); }
    }
  },
  // a helper earned: its tutorial's card on the deploy screen with its button lit, and the toast for one whose card was seen
  async told() {
    const beaten = { orcs: army(1), undead: army(1), beasts: army(1), golems: army(1) };
    for (const [name, more] of [['card', { tutorials: TUT_ALL.filter((t) => !['autoMerge', 'traitPerks', 'autoPlace', 'runeFirst', 'autoRunes'].includes(t)), featuresTold: [] }], ['toast', { tutorials: TUT_ALL, featuresTold: [] }]]) {
      const { ctx, page } = await openRaw(young(3, { sanctum: 1, heroHall: 1, mageTower: 1 }, [...CAMP], { armies: beaten, pulls: 1, stones: 0, runsBegun: 9, ...more }));
      try {
        await homeUp(page);
        await wait(page, 1500);
        await clear(page);
        const ids = await page.evaluate(() => Object.keys(window.__game.meta.armies));
        console.log('   armies', ids.join(','));
        await page.evaluate(() => {
          const g = window.__game;
          const r = JSON.parse(JSON.stringify(g.run));
          Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 90, event: undefined, roster: ['paladin', 'paladin', 'inquisitor', 'cleric'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
          document.getElementById('home').hidden = true;
          g.startRun(r);
        });
        for (let i = 0; i < 6; i++) {
          await wait(page, 900);
          const t = await page.evaluate(() => document.querySelector('#tutorialCard .omTitle')?.textContent ?? (document.querySelector('.toast.show') ? 'toast: ' + document.querySelector('.toast.show').textContent : null));
          if (!t) { if (i > 2) break; continue; }
          await shot(page, `told-${name}-${i}-${slug(t)}`.slice(0, 60));
          console.log('   ', t);
          await page.evaluate(() => document.querySelector('#tutorialCard .omPrimary')?.click());
          if (t.startsWith('toast')) await wait(page, 2500);
        }
        await shot(page, `told-${name}-deploy`);
      } finally { await ctx.close(); }
    }
  },
  // where the progress may not be kept (an iPhone's Safari, an app's own browser), a save that cannot be read, a new version ready
  async storage() {
    const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
    const INAPP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/450.0.0.38.108;]';
    const m = young(3, { sanctum: 1, heroHall: 1, mageTower: 1 }, [...CAMP], { tutorials: TUT_ALL, pulls: 1, stones: 0 });
    for (const [name, meta, opts] of [['safari', m, { ua: IOS }], ['inapp', m, { ua: INAPP }], ['safari-new', null, { ua: IOS }], ['unreadable', null, { store: { 'legends.meta': '{"seed":7,"crowns":' } }], ['run-unreadable', m, { store: { 'legends.run': '{"seed":7,"stage":' } }]]) {
      const { ctx, page } = await openRaw(meta, opts);
      try {
        const ok = await page.waitForSelector('.omVeil .om', { timeout: 20000 }).catch(() => null);
        if (!ok) { console.log(`   ${name}: no card`); continue; }
        await wait(page, 900);
        const t = await page.evaluate(() => document.querySelector('.omVeil .omTitle')?.textContent);
        console.log(`   ${name}: "${t}"`);
        await shot(page, `storage-${name}`);
      } finally { await ctx.close(); }
    }
    // (the new version's card: a worker stood in for, its change of controller played by hand)
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true });
    const page = await ctx.newPage();
    try {
      await page.addInitScript((m) => {
        const sw = { controller: {}, addEventListener: (t, f) => { if (t === 'controllerchange') window.__swChange = f; }, removeEventListener() {}, register: () => new Promise(() => {}), ready: new Promise(() => {}), getRegistration: async () => undefined, getRegistrations: async () => [] };
        Object.defineProperty(Navigator.prototype, 'serviceWorker', { get: () => sw, configurable: true });
        if (sessionStorage.getItem('fixui-set')) return;
        sessionStorage.setItem('fixui-set', '1');
        localStorage.clear();
        localStorage.setItem('legends.meta', JSON.stringify(m));
        localStorage.setItem('lotf-tips-off', '1');
        localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, quips: false }));
      }, m);
      await tryCss(page);
      await page.goto(base);
      page.__size = `${W}`;
      await homeUp(page);
      await wait(page, 2000);
      await clear(page);
      const had = await page.evaluate(() => { if (!window.__swChange) return false; window.__swChange(new Event('controllerchange')); return true; });
      console.log('   update hook', had);
      await page.waitForSelector('#updateReady .om', { timeout: 8000 });
      await shot(page, 'update-ready', { wait: 800 });
    } finally { await ctx.close(); }
  },
};

const names = want.length ? want : Object.keys(SCENES);
if (args.includes('--list')) console.log(Object.keys(SCENES).join(' '));
else {
  try {
    for (const n of names) {
      if (!SCENES[n]) { console.log('no scene', n); continue; }
      console.log(`== ${n} (${W}x${H})`);
      try { await SCENES[n](); } catch (e) { console.log(`FAIL scene ${n}: ${String(e.message ?? e).split('\n')[0]}`); }
    }
  } finally { await finish(`first-${W}-${names.join("+")}${process.env.PART ? "-p" + process.env.PART : ""}`); }
}
