// FIX-UI, the `castle` area's walk: the Castle tab (the map, the plots' build drawers, every building's card), the Hall of Heroes, the
// Reliquary and its relic cards, the Eidolons' Pact Gallery, the Rookery (a draw watched to its end), the Heroes tab (the field, a far
// campfire's card, a secret hero) and the hero pages (Overview, Progression, Skills, talents, rank up, tomes), at one phone's size a run.
//
//   FIXUI_ROOT=out/web-base FIXUI_OUT=out/fix-ui/castle timeout 280 node tools/fix-ui/walk-castle.mjs [scene ...] [--w 393]
//
// Scenes are named; with none named every scene runs (too long for one 280 s run: name a few). `--list` prints the names.
import * as esbuild from 'esbuild';
import { SIZES, open, clear, shot, finish } from './lib.mjs';

const args = process.argv.slice(2);
const wAt = args.indexOf('--w');
const W = wAt >= 0 ? Number(args[wAt + 1]) : 393;
const H = (SIZES.find((s) => s[0] === W) ?? [W, 852])[1];
// (`--draw`: the Rookery scene goes straight to its draws)
const DRAW_ONLY = args.includes('--draw');
const picked = args.filter((a, i) => !a.startsWith('--') && (wAt < 0 || i !== wAt + 1));

// (the sim's own sums for the saves: XP for a level, every hero, the shards a rank takes)
await esbuild.build({
  stdin: { contents: `export { xpFor, MAX_LEVEL } from './src/sim/levels'; export { ALL_HEROES, UNITS } from './src/sim/units'; export { ARMIES } from './src/sim/armies'; export { ORES } from './src/sim/awakenMats';`, resolveDir: '.', loader: 'ts' },
  bundle: true, platform: 'node', format: 'esm', outfile: 'out/shots/fixUiCastle.mjs', logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' },
});
const K = await import('../../out/shots/fixUiCastle.mjs');
// (the collector's save lib.mjs builds its 'late' kind from: read here to patch a few heroes of it)
const S = await import('../../out/shots/fixUiSaves.mjs');

const wait = (page, ms) => page.waitForTimeout(ms);
const ev = (page, fn, arg) => page.evaluate(fn, arg);

/* ------------------------------------------------------------------------------------------------ the saves */
const CASTLE_NEW = { castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 0, stable: 0, library: 0 }, chapel: false, keep: { plots: {} }, crowns: 5 };
const CASTLE_MID = { castle: { treasury: 3, barracks: 4, armoury: 3, mageTower: 2, stable: 2, library: 3, chapel: 2, heroHall: 1, sanctum: 1 }, chapel: true };
const CASTLE_MAX = { castle: { treasury: 5, barracks: 7, armoury: 7, mageTower: 7, stable: 5, library: 5, chapel: 3, watchtower: 3, hall: 4, heroHall: 1, sanctum: 1, shrine: 1 }, chapel: true };
/** Every hero owned at the top level and rank, twice awakened: the richest save. */
const richHeroes = () => ({
  unlocked: [...K.ALL_HEROES],
  heroesSeen: [...K.ALL_HEROES],
  shards: Object.fromEntries(K.ALL_HEROES.map((k) => [k, 999])),
  xp: Object.fromEntries(K.ALL_HEROES.map((k) => [k, K.xpFor(K.MAX_LEVEL) + 5])),
  awakened: Object.fromEntries(K.ALL_HEROES.map((k) => [k, 2])),
  crowns: 9876543, stones: 123456,
});

/* ------------------------------------------------------------------------------------------------ the helpers */
/** The Castle tab, its map drawn. */
async function castle(page) {
  await ev(page, () => { const g = window.__game; g.home.open(); g.home.show('castle'); });
  await page.waitForFunction(() => { const m = window.__game.home.castle.map; return m.frames > 2 && (!('rendered' in m) || (m.rendered && [...m.pics.values()].every(Boolean))); }, null, { timeout: 60000 }).catch(() => console.log('  (map not settled)'));
  await wait(page, 1200);
  await clear(page);
}
/** Whatever card is up, shut. */
async function shut(page) {
  await ev(page, () => { const h = window.__game.home; h.castleMenu?.close(); h.closeSheet?.(); document.querySelectorAll('.om').forEach((e) => { const b = [...e.querySelectorAll('button')].find((x) => /Close|Back/.test(x.textContent ?? '')); b?.click(); }); });
  await wait(page, 350);
}
/** Whether the card up scrolls (a card that must not). */
const scrollOf = (page, sel = '.om .omBody') => ev(page, (sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent).map((e) => `${e.scrollHeight}/${e.clientHeight}`).join(' '), sel);
/** A card's body scrolled to its foot and pictured again, when it scrolls. */
async function shotBoth(page, name, sel = '.om .omBody') {
  await shot(page, name);
  const more = await ev(page, (sel) => { const e = [...document.querySelectorAll(sel)].filter((x) => x.offsetParent).pop(); if (!e || e.scrollHeight <= e.clientHeight + 4) return false; e.scrollTop = e.scrollHeight; return true; }, sel);
  if (more) await shot(page, name + '-foot');
}


/** Every building's card for a castle. */
async function cardsAt(name, extra) {
  const { ctx, page } = await open(W, H, 'late', { extra });
  try {
    await castle(page);
    for (const id of SITES) {
      await ev(page, (id) => window.__game.home.openBuilding(id), id);
      await wait(page, 500);
      await shotBoth(page, `card-${name}-${id}`);
      console.log('   scroll', await scrollOf(page));
      await shut(page);
    }
  } finally { await ctx.close(); }
}
/** A scroller pictured a screen at a time, to its foot (at most `max` pictures). */
async function scrollShots(page, name, sel, max = 4) {
  for (let i = 0; i < max; i++) {
    await shot(page, `${name}-${i + 1}`);
    const more = await ev(page, (sel) => { const e = [...document.querySelectorAll(sel)].filter((x) => x.offsetParent).pop(); if (!e) return false; const at = e.scrollTop; e.scrollTop = at + e.clientHeight - 40; return e.scrollTop > at + 4; }, sel);
    if (!more) break;
  }
}


/** The save for the hero pages: the collector, with a hero of level 1, one of level 30 at rank 1, one at the top of everything, one with
 *  ranks earned and not taken, one ready to awaken, tomes to read and a mythic. */
function heroSave() {
  const top = K.xpFor(K.MAX_LEVEL) + 5;
  const m = S.meta();
  const xp = { knight: top, lightningMage: 0, samuraiCommander: K.xpFor(30), minotaur: K.xpFor(30), vael: K.xpFor(55), demonSwordsman: K.xpFor(12), kitsune: K.xpFor(64) };
  const shards = { knight: 999, lightningMage: 0, samuraiCommander: 1, minotaur: 3, vael: 6, demonSwordsman: 1, kitsune: 400, samurai: 10, wizard: 60 };
  const unlocked = [...new Set([...m.unlocked, ...Object.keys(xp), ...Object.keys(shards)])];
  return {
    unlocked, heroesSeen: unlocked,
    xp: { ...m.xp, ...xp },
    shards: { ...m.shards, ...shards },
    awakened: { knight: 2, paladin: 1 },
    ranked: { ...Object.fromEntries(unlocked.map((k) => [k, 4])), samurai: 2 },
    tomes: { small: 12, medium: 3, large: 1 },
    ores: Object.fromEntries(Object.keys(K.ORES).map((k) => [k, 99])),
    castle: CASTLE_MAX.castle, chapel: true,
    crowns: 9876543,
  };
}
/** The hero pages of some heroes: each tab pictured a screen at a time (`max` screens a tab). */
async function heroPages(kinds, max) {
  const { ctx, page } = await open(W, H, 'late', { extra: heroSave() });
  try {
    for (const kind of kinds) {
      await ev(page, (k) => window.__game.home.openSheet(k), kind);
      await wait(page, 1100);
      const tabs = await page.locator('#hmSheet .heroTabs button').count();
      if (!tabs) { await shot(page, `hero-${kind}-nosheet`); continue; }
      for (let i = 0; i < tabs; i++) {
        await page.locator('#hmSheet .heroTabs button').nth(i).click();
        await wait(page, 500);
        await ev(page, () => { for (const e of document.querySelectorAll('#hmSheetBox, #hmSheetBox *')) if (e.scrollTop) e.scrollTop = 0; });
        const tab = ['overview', 'progression', 'skills'][i] ?? `tab${i}`;
        await scrollShots(page, `hero-${kind}-${tab}`, '#hmSheetBox', max);
      }
    }
  } finally { await ctx.close(); }
}

const SITES = ['treasury', 'barracks', 'armoury', 'mageTower', 'stable', 'library', 'chapel', 'watchtower', 'hall', 'shrine', 'sanctum', 'heroHall'];

/* ------------------------------------------------------------------------------------------------ the scenes */
const scenes = {
  // The map at rest for three castles, panned and zoomed, and the shut castle.
  async map() {
    for (const [name, kind, extra] of [['mid', 'mid', {}], ['late', 'late', {}], ['max', 'late', CASTLE_MAX], ['new', 'mid', CASTLE_NEW]]) {
      const { ctx, page } = await open(W, H, kind, { extra });
      try {
        await castle(page);
        await shot(page, `map-${name}`);
        if (name === 'max') {
          for (const [n, cam] of [['close', { x: 512, y: 780, s: 1.1 }], ['west', { x: 200, y: 600, s: 0.8 }], ['east', { x: 850, y: 500, s: 0.8 }]]) {
            await ev(page, (cam) => { const m = window.__game.home.castle.map; m.cam = cam; m.draw(); }, cam);
            await wait(page, 900);
            await shot(page, `map-max-${n}`);
          }
        }
      } finally { await ctx.close(); }
    }
    const { ctx, page } = await open(W, H, 'mid', { extra: { armies: {}, stars: {}, bestStage: 1, opened: [], castle: CASTLE_NEW.castle } });
    try { await castle(page); await shot(page, 'map-shut'); } finally { await ctx.close(); }
  },

  // Each open plot's drawer (every page), a shut far plot's reason, for a new castle and a mid one.
  async drawer() {
    for (const [name, kind, extra] of [['new', 'mid', { ...CASTLE_NEW, crowns: 5 }], ['mid', 'mid', {}], ['rich', 'late', { crowns: 9876543 }]]) {
      const { ctx, page } = await open(W, H, kind, { extra });
      try {
        await castle(page);
        const plots = await ev(page, () => { const h = window.__game.home; const k = h.meta.keep?.plots ?? {}; return ['N1', 'NE1', 'SE1', 'SW1', 'NW1', 'N2', 'NE2', 'SE2', 'SW2', 'NW2'].filter((p) => !k[p]); });
        console.log(`  ${name}: free plots ${plots.join(' ')}`);
        const p = plots[0];
        if (p) {
          await ev(page, (p) => window.__game.home.openBuildList(p), p);
          await wait(page, 900);
          let pages = 1;
          for (let i = 0; i < pages && i < 6; i++) {
            await shot(page, `drawer-${name}-p${i + 1}`);
            console.log('   scroll', await scrollOf(page));
            const next = page.locator('#castleBuild button', { hasText: /Page \d+ of \d+/ });
            if (!(await next.count())) break;
            pages = Number((await next.textContent()).match(/of (\d+)/)[1]);
            await next.click();
            await wait(page, 300);
          }
          await shut(page);
        }
        // (a far plot still shut: tapped on the map)
        const far = await ev(page, () => { const m = window.__game.home.castle.map; return m.onShut ? 'onShut' : Object.keys(m).filter((k) => /shut|Shut/.test(k)).join(','); });
        console.log('  shut hook:', far);
      } finally { await ctx.close(); }
    }
  },

  // Every building's card at level 0 (all offered, crowns to spare), and poor with 5 crowns.
  async cards0() {
    for (const [name, extra] of [['zero', { ...CASTLE_NEW, crowns: 9876543 }], ['poor', { ...CASTLE_NEW, crowns: 5 }]]) {
      const { ctx, page } = await open(W, H, 'late', { extra });
      try {
        await castle(page);
        for (const id of name === 'poor' ? ['treasury', 'mageTower', 'chapel', 'shrine'] : SITES) {
          await ev(page, (id) => { const h = window.__game.home; h.placing = { plot: 'N1', site: id }; id === 'chapel' ? h.openChapel() : h.openBuilding(id); }, id);
          await wait(page, 500);
          await shotBoth(page, `card-${name}-${id}`);
          await shut(page);
        }
      } finally { await ctx.close(); }
    }
  },
  // Every building's card at a middle level and at the top.
  async cardsMid() { await cardsAt('mid', { ...CASTLE_MID, crowns: 800 }); },
  async cardsMax() { await cardsAt('max', { ...CASTLE_MAX, crowns: 9876543 }); },
  // The builders at work: the card of the site being built, and another's (the builders elsewhere); the drawer's note.
  async works() {
    const doneAt = Date.UTC(2026, 9, 21, 16, 0) + 23 * 3600e3 + 59 * 60e3;
    const { ctx, page } = await open(W, H, 'late', { extra: { ...CASTLE_MID, castle: { ...CASTLE_MID.castle, barracks: 6 }, crowns: 9876543, works: { id: 'barracks', level: 7, doneAt } } });
    try {
      await castle(page);
      await shot(page, 'works-map');
      for (const id of ['barracks', 'mageTower', 'watchtower']) {
        await ev(page, (id) => window.__game.home.openBuilding(id), id);
        await wait(page, 500);
        await shotBoth(page, `works-card-${id}`);
        await shut(page);
      }
      const p = await ev(page, () => { const k = window.__game.home.meta.keep?.plots ?? {}; return ['N1', 'NE1', 'SE1', 'SW1', 'NW1', 'N2', 'NE2', 'SE2', 'SW2', 'NW2'].find((p) => !k[p]); });
      if (p) { await ev(page, (p) => window.__game.home.openBuildList(p), p); await wait(page, 1200); await shot(page, 'works-drawer'); console.log('   scroll', await scrollOf(page)); await shut(page); }
    } finally { await ctx.close(); }
  },
  // BUILDING-LOOKS: the Library's card and its looks, one bought by two taps and seen on the map, the longest list, the keep's, a poor save.
  async looks() {
    const castle = { treasury: 5, barracks: 7, armoury: 7, mageTower: 7, stable: 5, library: 5, chapel: 3, watchtower: 3, hall: 4, sanctum: 1, heroHall: 1, shrine: 1 };
    const { ctx, page } = await open(W, H, 'late', { extra: { castle, chapel: true, crowns: 150000, keep: undefined, looks: undefined } });
    const looks = () => ev(page, () => JSON.stringify([window.__game.meta.crowns, window.__game.meta.looks ?? null]));
    const pick = (id) => ev(page, (id) => window.__game.home.castle.pick(id), id);
    const tile = (i) => page.locator('#castleLooks .clLook').nth(i).locator('button');
    try {
      await ev(page, () => window.__game.home.show('castle'));
      await wait(page, 3000); await clear(page);
      await pick('mageTower'); await wait(page, 900); await shot(page, 'looks-card');
      await page.locator('[data-looks]').click(); await wait(page, 1600); await shot(page, 'looks-tower');
      await tile(1).click(); await wait(page, 700); await shot(page, 'looks-ask');
      const before = await looks(); await tile(1).click(); await wait(page, 1500); await shot(page, 'looks-bought');
      console.log('  LOOKS', before, '->', await looks());
      const fit = await ev(page, () => { const b = document.querySelector('#castleLooks .omBody'); return [b.scrollHeight, b.clientHeight, [...b.querySelectorAll('button')].map((x) => Math.round(x.getBoundingClientRect().height)).join()]; });
      console.log('  LOOKS fit', JSON.stringify(fit));
      await page.locator('#castleLooks .omBack').click(); await wait(page, 700); await shot(page, 'looks-map');
      await ev(page, () => window.__game.home.castle.openKeepCard()); await wait(page, 900);
      await ev(page, () => document.querySelector('[data-looks=keep]').scrollIntoView({ block: 'center' })); await shot(page, 'looks-keepcard');
      await page.locator('[data-looks=keep]').click(); await wait(page, 1700); await shot(page, 'looks-keep');
      await tile(2).click(); await wait(page, 700); await tile(2).click(); await wait(page, 1500); await shot(page, 'looks-keep-bought');
      await page.goBack().catch(() => {}); await wait(page, 600);
      console.log('  LOOKS Back', await ev(page, () => !document.getElementById('castleLooks')), await looks());
      await page.reload(); await page.waitForFunction(() => window.__game?.meta, null, { timeout: 40000 });
      console.log('  LOOKS after a reload', await looks());
    } finally { await ctx.close(); }
  },
  // The keep's card (a tap on the keep), its ruler and court pickers, the Trophies wall, a shut plot's words.
  async keep() {
    for (const [name, kind, extra] of [['late', 'late', {}], ['max', 'late', { ...CASTLE_MAX, ...richHeroes() }]]) {
      const { ctx, page } = await open(W, H, kind, { extra });
      try {
        await castle(page);
        await ev(page, () => window.__game.home.castle.openKeepCard());
        await wait(page, 800);
        await shotBoth(page, `keep-${name}`, '#castleCourt .omBody');
        if (name === 'late') {
          for (const [n, fn] of [['ruler', 'openRulerPicker'], ['court', 'openCourtPicker']]) {
            await ev(page, (fn) => window.__game.home.castle[fn](), fn);
            await wait(page, 900);
            await shotBoth(page, `keep-${n}`, '#castleCourt .omBody');
          }
          await ev(page, () => window.__game.home.castle.courtMenu?.close());
          await wait(page, 300);
          await page.locator('.crTrophies').click();
          await wait(page, 900);
          await shot(page, 'keep-trophies');
          await ev(page, () => { const t = window.__game.home.castle.trophyModal; (t.close ?? t.hide)?.call(t); });
          await wait(page, 300);
          await clear(page, 3);
          // (a far plot still shut, tapped: its words)
          const at = await ev(page, () => {
            const v = window.__game.home.castle.map, b = v.canvas.getBoundingClientRect();
            v.hooks?.shut?.('N2', b.x + b.width / 2, b.y + 120);
            return Object.keys(v).filter((k) => typeof v[k] === 'object' && v[k] && 'shut' in v[k]);
          });
          console.log('  callbacks field:', at);
          await wait(page, 500);
          await shot(page, 'keep-shut-words');
        }
      } finally { await ctx.close(); }
    }
  },
  // Real taps on the map: an open plot's "+", a shut far plot (its reason), a building, the keep, the Hall and the Rookery, a hero.
  async taps() {
    const { ctx, page } = await open(W, H, 'late', {});
    try {
      await castle(page);
      const at = await ev(page, () => {
        const v = window.__game.home.castle.map;
        const b = v.canvas.getBoundingClientRect();
        return { x: b.x, y: b.y, w: b.width, h: b.height };
      });
      console.log('  canvas', JSON.stringify(at));
      // (points read off the late map's picture at 393; scaled for the other phones)
      const k = at.w / 393, ky = at.h / 590;
      const pts = { plus: [590 - 393, 365], shut: [473 - 393, 440], building: [590 - 393, 470], keep: [197, 540], hall: [680 - 393, 510], rookery: [500 - 393, 510] };
      for (const [n, [x, y]] of Object.entries(pts)) {
        await page.touchscreen.tap(at.x + x * k, at.y + (y - 210) * ky);
        await wait(page, 1100);
        await shot(page, `tap-${n}`);
        await shut(page);
        await ev(page, () => { const h = window.__game.home; if (h.tab !== 'castle') h.show('castle'); });
        await wait(page, 500);
        await clear(page, 4);
      }
    } finally { await ctx.close(); }
  },

  // The Hall of Heroes: head, sets (a claim waiting), every hero; after the claim; a nearly empty one and the richest.
  async hall() {
    for (const [name, kind, extra] of [['late', 'late', {}], ['mid', 'mid', {}], ['rich', 'late', richHeroes()]]) {
      const { ctx, page } = await open(W, H, kind, { extra });
      try {
        await ev(page, () => window.__game.home.openHall());
        await wait(page, 900);
        await scrollShots(page, `hall-${name}`, '#hallOfHeroes .omBody', name === 'late' ? 6 : 3);
        if (name === 'late') {
          const claim = page.locator('.hallClaim').first();
          if (await claim.count()) { await claim.scrollIntoViewIfNeeded(); await shot(page, 'hall-claim'); await claim.click(); await wait(page, 700); await shot(page, 'hall-claimed'); }
        }
      } finally { await ctx.close(); }
    }
  },

  // The Reliquary: its pages, a relic's card (held, not held, a Unique), the socket picker, the Relic Altar.
  async relics() {
    // (a save with every relic at its top rank is not made here: the collection's shape is the sim's, `keptCollection.ts`)
    for (const [name, kind, extra] of [['late', 'late', { castle: CASTLE_MAX.castle, chapel: true }]]) {
      const { ctx, page } = await open(W, H, kind, { extra });
      try {
        await ev(page, () => window.__game.home.openReliquary());
        await wait(page, 1200);
        await clear(page, 6);
        await ev(page, () => { if (!document.getElementById('krReliquary')) window.__game.home.openReliquary(); });
        await wait(page, 800);
        const pages = await ev(page, () => document.querySelectorAll('#krReliquary .krPager span i').length);
        for (let i = 0; i < pages; i++) {
          await shotBoth(page, `relics-${name}-p${i + 1}`, '#krReliquary .omBody');
          console.log('   scroll', await scrollOf(page, '#krReliquary .omBody'));
          if (i === 0) {
            // (a held relic's card, a locked one's; a socket's picker)
            const cells = await ev(page, () => [...document.querySelectorAll('#krReliquary .krCell')].map((c) => [c.dataset.relic, c.classList.contains('locked')]));
            for (const pick of [cells.find((c) => !c[1]), cells.find((c) => c[1])].filter(Boolean)) {
              await page.locator(`#krReliquary .krCell[data-relic="${pick[0]}"]`).click();
              await wait(page, 600);
              await shotBoth(page, `relic-${name}-${pick[1] ? 'locked' : 'held'}`, '#krCard .omBody');
              await page.locator('#krCard .omFoot button').first().click();
              await wait(page, 600);
            }
            const sock = page.locator('#krSockets button').first();
            if (await sock.count()) { await sock.click(); await wait(page, 700); await shotBoth(page, `relics-${name}-socket`); await ev(page, () => { const o = [...document.querySelectorAll('.om')].pop(); if (o && o.id !== 'krReliquary') [...o.querySelectorAll('.omFoot button')][0]?.click(); }); await wait(page, 500); }
          }
          if (i < pages - 1) { await page.locator('#krReliquary .krPager button[aria-label="Next page"]').click(); await wait(page, 600); }
        }
        // (a Unique's card, from the last page)
        const u = page.locator('#krReliquary .krCell').first();
        if (await u.count()) { await u.click(); await wait(page, 600); await shotBoth(page, `relic-${name}-unique`, '#krCard .omBody'); await page.locator('#krCard .omFoot button').first().click(); await wait(page, 600); }
        const altar = page.locator('#krReliquary .omFoot button', { hasText: 'Relic Altar' });
        if (await altar.count()) { await altar.click(); await wait(page, 900); await shotBoth(page, `relics-${name}-altar`); }
      } finally { await ctx.close(); }
    }
  },

  // The Pact Gallery: none bound, four bound (a bound one's panel, an unbound one's, a piece's card, the binding's card).
  async eidolons() {
    const bound = { quests: { active: [], offers: [], done: [], chains: { askel: { part: 3, progress: 0, bound: true }, nivra: { part: 3, progress: 0, trialWon: true, bound: true }, aurelan: { part: 3, progress: 0, trialWon: true, bound: true }, voltara: { part: 3, progress: 0, trialWon: true, bound: true }, gorm: { part: 1, progress: 0 } }, pieces: ['emberHeart', 'kennelCollar', 'kennelBell', 'rimeScale', 'merePearl', 'heldBreath', 'dawnThread', 'sunCrown', 'dawnLamp', 'copperCoil', 'clockFace', 'stormGlass'] }, eidolons: { horn: 400, bound: ['askel', 'nivra', 'aurelan', 'voltara'], chosen: 'voltara', seen: ['askel', 'nivra', 'aurelan', 'voltara'], confirmed: true }, castle: CASTLE_MAX.castle, chapel: true };
    for (const [name, extra] of [['none', { castle: CASTLE_MAX.castle, chapel: true }], ['bound', bound]]) {
      const { ctx, page } = await open(W, H, 'late', { extra });
      try {
        await ev(page, () => window.__game.home.openGallery());
        await wait(page, 1500);
        await shotBoth(page, `gallery-${name}`, '#pactGallery .omBody');
        const n = await page.locator('#pactGallery .ecnAlcove').count();
        for (const i of name === 'none' ? [0, 5] : [0, 1, 3, 4, 5].filter((i) => i < n)) {
          await page.locator('#pactGallery .ecnAlcove').nth(i).click();
          await wait(page, 600);
          await shot(page, `gallery-${name}-a${i}`);
        }
        if (name === 'bound') {
          await page.locator('#pactGallery .ecnAlcove').nth(0).click(); await wait(page, 500);
          const piece = page.locator('#pactGallery .ecnDetail .ecnPieceBtn').first();
          if (await piece.count()) { await piece.click(); await wait(page, 700); await shot(page, 'gallery-piece'); console.log('   piece card:', await ev(page, () => { const l = document.querySelector('.ecnLayer:not(.gallery)'); if (!l) return 'none'; const c = l.querySelector('.ecnPiece').getBoundingClientRect(); const top = document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2); return `in the page, z-index ${getComputedStyle(l).zIndex}; on top at its middle: ${top?.className}`; })); await ev(page, () => document.querySelector('.ecnLayer:not(.gallery) button.primary')?.click()); await wait(page, 500); }
          const watch = page.locator('#pactGallery .ecnDRow button', { hasText: /binding/i });
          if (await watch.count()) { await watch.click(); await wait(page, 1500); await shot(page, 'gallery-binding'); await clear(page, 5); }
          await shut(page);
          // (the quest log's Eidolons tab, the chains' own list)
          await ev(page, () => window.__game.home.openQuests('eidolons'));
          await wait(page, 1200);
          await shotBoth(page, 'eidolons-tab');
        }
      } finally { await ctx.close(); }
    }
  },

  // The Rookery: at rest (two saves), its odds and rules, a ten-raven draw watched to its end, a lucky single draw and the arrival.
  async rookery() {
    for (const [name, kind, extra] of [['mid', 'mid', { stones: 40, pulls: 12, unlock: { lightningMage: 2, gorgon: 1 } }], ['rich', 'late', { stones: 123456, crowns: 9876543 }], ['none', 'mid', { stones: 0 }]]) {
      const { ctx, page } = await open(W, H, kind, { extra });
      try {
        await page.addStyleTag({ content: '.toast { display: none !important; }' });
        await ev(page, () => { const g = window.__game; g.home.open(); g.home.show('recruit'); });
        await wait(page, 1800);
        await clear(page);
        await shot(page, `rookery-${name}`);
        if (name !== 'mid') continue;
        const odds = page.locator('.hlOddsBtn');
        if (!DRAW_ONLY && await odds.count() && await odds.isVisible()) { await odds.click(); await wait(page, 700); await shotBoth(page, 'rookery-odds'); await clear(page, 4); await shut(page); }
        const view = page.locator('.hlOdds');
        if (!DRAW_ONLY && await view.count() && await view.isVisible()) {
          await view.click(); await wait(page, 900);
          await shot(page, 'rookery-collection');
          await ev(page, () => { document.getElementById('collectionPanel').open = true; document.getElementById('collectionPanel').dispatchEvent(new Event('toggle')); });
          await wait(page, 700);
          await scrollShots(page, 'rookery-collection-open', '#gacha .gachaBody', 3);
          await ev(page, () => { document.getElementById('collectionPanel').open = false; document.getElementById('summonRules').open = true; document.querySelector('#gacha .gachaBody').scrollTop = 0; });
          await wait(page, 400);
          await scrollShots(page, 'rookery-rules', '#gacha .gachaBody', 3);
          await page.locator('#gachaClose').click();
          await wait(page, 600);
        }
        // (ten ravens, one lost over the Mire, held at each beat)
        const hold = (ms) => ev(page, (ms) => window.__rookery.flight.hold(ms), ms);
        await ev(page, () => { window.__rookery.forceLost = 'swamp'; });
        await page.locator('button:visible', { hasText: 'Send 10 ravens' }).first().click();
        await page.waitForFunction(() => window.__rookery?.flight, {}, { timeout: 20000 });
        await hold(520); await wait(page, 700);
        await shot(page, 'rookery-10-seal');
        const p10 = await ev(page, () => window.__rookery.flight.plan);
        await hold(p10.ravens.reduce((a, r) => Math.max(a, r.outAt), 0) + 600); await wait(page, 500);
        await shot(page, 'rookery-10-out');
        const homes = p10.ravens.filter((r) => r.idx >= 0).map((r) => r.homeAt).sort((a, b) => a - b);
        await hold(Math.max(p10.lost?.at ?? 0, homes[Math.min(6, homes.length - 1)]) + 120); await wait(page, 1300);
        await shot(page, 'rookery-10-reports');
        await hold(homes[homes.length - 1] + 400); await wait(page, 1300);
        await shot(page, 'rookery-10-all');
        await ev(page, () => { window.__rookery.flight.hold(null); window.__rookery.flight.skip(); });
        for (let i = 0; i < 20 && (await page.locator('.earnedArrival').count()); i++) { if (i === 0) { await wait(page, 2500); await shot(page, 'rookery-10-arrival'); } await page.mouse.click(W / 2, H / 2); await wait(page, 900); }
        await page.waitForFunction(() => !document.getElementById('gacha').classList.contains('flipStage'), {}, { timeout: 30000 }).catch(() => console.log('  (the draw never let go)'));
        await wait(page, 800);
        await scrollShots(page, 'rookery-10-done', '#gacha .gachaBody', 3);
        await page.locator('#gachaClose').click();
        await wait(page, 700);
        await clear(page, 4);
        // (a lucky raven: a whole hero answers)
        await ev(page, () => { window.__rookery.forceLost = null; window.__forceLucky = true; });
        await page.locator('button:visible', { hasText: 'Send 1 raven' }).first().click();
        await page.waitForFunction(() => window.__rookery?.flight, {}, { timeout: 20000 });
        const p1 = await ev(page, () => window.__rookery.flight.plan);
        await hold(p1.ravens[0].homeAt - 330); await wait(page, 600);
        await shot(page, 'rookery-1-token');
        await ev(page, () => { window.__forceLucky = false; window.__rookery.flight.hold(null); });
        await page.waitForSelector('.earnedArrival', { timeout: 15000 }).catch(() => console.log('  (no arrival)'));
        await wait(page, 1500);
        await shot(page, 'rookery-1-arrival');
        await wait(page, 2800);
        await shot(page, 'rookery-1-arrived');
        for (let i = 0; i < 12 && (await page.locator('.earnedArrival').count()); i++) { await page.mouse.click(W / 2, H / 2); await wait(page, 900); if (i === 0) await shot(page, 'rookery-1-arrived-2'); }
        await wait(page, 1200);
        await shot(page, 'rookery-1-done');
      } finally { await ctx.close(); }
    }
  },

  // The Heroes tab: the field at rest and panned, a far campfire, its card with Letters, a secret hero's fire and card.
  async field() {
    for (const [name, kind, extra] of [['mid', 'mid', { unlock: { lightningMage: 9, gorgon: 4, mercenary: 4, beastmaster: 1 } }], ['late', 'late', {}], ['rich', 'late', richHeroes()]]) {
      const { ctx, page } = await open(W, H, kind, { extra });
      try {
        await ev(page, () => { const g = window.__game; g.home.open(); g.home.show('heroes'); });
        await wait(page, 2500);
        await clear(page);
        await ev(page, () => window.__game.home.tavern.view('home'));
        await wait(page, 700);
        await shot(page, `field-${name}`);
        const n = await ev(page, () => window.__game.home.tavern.statues.length);
        console.log(`  ${name}: ${n} far fires`);
        // (panned to the field's two ends, and pinched in)
        for (const [tag, fx] of [['left', 0.02], ['right', 0.98]]) {
          await ev(page, (fx) => { const f = window.__game.home.tavern; const xs = f.heroes.map((h) => h.spot.x); const x = Math.min(...xs) + (Math.max(...xs) - Math.min(...xs)) * fx; const h = f.heroes[0].spot; f.view({ x, y: h.y - h.fig, s: 1.6 }); }, fx);
          await wait(page, 800);
          await shot(page, `field-${name}-${tag}`);
        }
        if (!n || name === 'late') continue;
        const tapFar = async (i, s) => {
          await ev(page, ([i, s]) => { const f = window.__game.home.tavern; const st = f.statues[i].spot; f.view({ x: st.x, y: st.y - st.fig, s }); }, [i, s]);
          await wait(page, 900);
          await shot(page, `field-${name}-far${i === 0 ? '' : '-secret'}`);
          const at = await ev(page, (i) => { const f = window.__game.home.tavern; const c = f.camNow(); const st = f.statues[i]; const b = f.canvas.getBoundingClientRect(); return [b.x + (st.spot.x - c.x) * c.s + f.vw / 2, b.y + (st.spot.y - st.spot.fig * 0.8 - c.y) * c.s + f.vh / 2]; }, i);
          await page.mouse.click(at[0], at[1]);
          await wait(page, 800);
          await shotBoth(page, `field-${name}-card${i === 0 ? '' : '-secret'}`, '#hfStatue .omBody');
          await shut(page);
        };
        await tapFar(0, 1.8);
        await tapFar(n - 1, 2.2);
      } finally { await ctx.close(); }
    }
  },

  // The hero pages: every tab of a hero, a screen at a time, for heroes of several kinds (a level 1, a level 30, the top level and rank,
  // the longest names); `heroesB` the rest, the head of each tab only.
  async heroesA() { await heroPages(['knight', 'lightningMage', 'samuraiCommander'], 4); },
  async heroesB() { await heroPages(['samurai', 'kitsune', 'demonSwordsman'], 3); },
  async heroesC() { await heroPages(['minotaur', 'wizard', 'vael', 'seraph'], 2); },
  // The cards a hero's page raises: Rank up, Awakening, the tome sheet, a talent's box, Auto-spend, Respec's second tap, the artwork,
  // Retire's confirm, all bonds; a hero not owned (its letters) and a secret one.
  async heroCards() {
    const { ctx, page } = await open(W, H, 'late', { extra: heroSave() });
    try {
      const sheet = async (kind, tab) => { await ev(page, ([k, t]) => window.__game.home.openSheet(k, t), [kind, tab ?? 'overview']); await wait(page, 900); };
      // Rank up (samurai has ranks earned and not taken)
      await sheet('samurai');
      await shot(page, 'hero-rankbadge');
      const badge = page.locator('#hmSheet .rankBadge');
      if (await badge.count()) { await badge.click(); await wait(page, 1500); await shotBoth(page, 'hero-rankup', '#rankUp .omBody'); console.log('   scroll', await scrollOf(page, '#rankUp .omBody')); await ev(page, () => document.querySelector('#rankUp .omBack, #rankUp .omFoot button')?.click()); await wait(page, 500); } else console.log('  (no rank badge)');
      // Awakening (kitsune at the top rank with oaths to spare)
      await sheet('kitsune');
      const b2 = page.locator('#hmSheet .rankBadge');
      if (await b2.count()) { await b2.click(); await wait(page, 1500); await shotBoth(page, 'hero-awaken-card', '#rankUp .omBody'); console.log('   scroll', await scrollOf(page, '#rankUp .omBody')); await ev(page, () => document.querySelector('#rankUp .omBack, #rankUp .omFoot button')?.click()); await wait(page, 500); } else console.log('  (no awaken badge)');
      // The tome sheet
      const tome = page.locator('#hmSheet .tomeUse');
      if (await tome.count()) { await tome.click(); await wait(page, 800); await shotBoth(page, 'hero-tomes'); await clear(page, 3); await shut(page); await sheet('kitsune'); } else console.log('  (no tome button)');
      // The artwork
      const art = page.locator('#hmSheet .heroArtOpen');
      if (await art.count()) { await art.click(); await wait(page, 1200); await shot(page, 'hero-artwork'); await page.keyboard.press('Escape'); await ev(page, () => [...document.querySelectorAll('button')].find((b) => b.offsetParent && /Close|Back/.test(b.textContent) && b.closest('.heroArtView, .artView, [class*=Artwork], [class*=artwork]'))?.click()); await wait(page, 500); }
      // Talents: the tree, a node's box, Auto-spend, Respec's second tap
      await sheet('wizard', 'talents');
      await wait(page, 500);
      await shot(page, 'hero-talents-tree');
      await scrollShots(page, 'hero-talents-scroll', '#hmSheetBox', 4);
      await ev(page, () => { document.getElementById('hmSheetBox').scrollTop = 1e6; });
      await shot(page, 'hero-talents-foot');
      const node = page.locator('#hmSheet .tTree button:not(:disabled)').first();
      if (await node.count()) { await node.scrollIntoViewIfNeeded(); await node.click(); await wait(page, 700); await shot(page, 'hero-talent-ask'); await ev(page, () => document.querySelector('#talentAsk .omBack')?.click()); await wait(page, 400); }
      const auto = page.locator('#hmSheet .tPanel button', { hasText: /Auto/ }).first();
      if (await auto.count()) { await auto.scrollIntoViewIfNeeded(); await shot(page, 'hero-talent-bar'); await auto.click(); await wait(page, 700); await shotBoth(page, 'hero-talent-auto', '#talentAuto .omBody'); await ev(page, () => document.querySelector('#talentAuto .omPrimary')?.click()); await wait(page, 700); await ev(page, () => { document.getElementById('hmSheetBox').scrollTop = 1e6; }); await shot(page, 'hero-talents-learned'); } else console.log('  (no Auto button)');
      const re = page.locator('#hmSheet .tPanel button', { hasText: /Respec/ }).first();
      if (await re.count() && await re.isEnabled()) { await re.scrollIntoViewIfNeeded(); await re.click(); await wait(page, 400); await shot(page, 'hero-talent-respec'); }
      // All bonds, Details folded out, Retire's confirm (the knight, level 100)
      await sheet('knight');
      await ev(page, () => { document.querySelector('#hmSheet details.dossierFold').open = true; });
      await page.locator('#hmSheet .dossierFold').scrollIntoViewIfNeeded();
      await shot(page, 'hero-details-open');
      const retire = page.locator('#hmSheet .dossierLegacy button').first();
      if (await retire.count()) { await retire.scrollIntoViewIfNeeded(); await shot(page, 'hero-legacy'); if (await retire.isEnabled()) { await retire.click(); await wait(page, 500); await retire.scrollIntoViewIfNeeded().catch(() => {}); await shot(page, 'hero-retire-confirm'); } } else console.log('  (no legacy block)');
      // A hero not owned, and a secret one
      const others = await ev(page, () => { const g = window.__game; const f = g.home.tavern; g.home.show('heroes'); return (f.statues ?? []).map((s) => [s.kind, s.words?.name]); });
      console.log('  far heroes:', others.length, JSON.stringify(others.slice(0, 3)), JSON.stringify(others.slice(-2)));
      const named = others.find((o) => o[1] !== '???'), secret = others.find((o) => o[1] === '???') ?? others[others.length - 1];
      console.log('  secret:', JSON.stringify(secret));
      if (named) { await sheet(named[0]); await scrollShots(page, 'hero-locked', '#hmSheetBox', 2); }
      if (secret) { await sheet(secret[0]); await shot(page, 'hero-secret'); }
    } finally { await ctx.close(); }
  },
  // The unit info card (a long press on a hero or a foe on the board, a tap on the bench): a hero at the top of everything, a level 1,
  // a boss and a plain foe, on a run's deploy screen.
  async unitInfo() {
    const { ctx, page } = await open(W, H, 'late', { extra: heroSave() });
    try {
      const party = ['knight', 'samuraiCommander', 'lightningMage', 'kitsune', 'wizard'];
      await ev(page, (party) => {
        const g = window.__game;
        const r = JSON.parse(JSON.stringify(g.run));
        Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs', tier: 2 }, stage: 15, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 3, paid: 30 })), squad: [], nextId: 200 });
        document.getElementById('home').hidden = true;
        g.startRun(r);
        g.autoArrange(true);
      }, party);
      await wait(page, 1800);
      // (a boss wave's film: skipped)
      for (let i = 0; i < 8; i++) { const sk = page.locator('button:visible', { hasText: /^Skip$/ }).first(); if (!(await sk.count())) break; await sk.click().catch(() => {}); await wait(page, 700); }
      await clear(page);
      await ev(page, () => window.__game.autoArrange(true));
      await wait(page, 800);
      await shot(page, 'info-deploy');
      // (by touch: a finger rested on a hero opens its card and the lift does not close it; then a tap outside, Close and Back each do)
      // (the middle of the knight as it stands now: the deploy's camera may still be easing)
      const find = () => ev(page, () => { const g = window.__game, at = []; for (let y = 200; y < innerHeight - 260; y += 4) for (let x = 20; x < innerWidth - 20; x += 4) if (g.unitAtScreen(x, y)?.def === 'knight') at.push([x, y]); return at[at.length >> 1] ?? null; });
      const up = () => ev(page, () => document.querySelector('#unitInfo .omTitle')?.textContent ?? null);
      for (const [way, go] of [['a tap outside', () => page.mouse.click(W / 2, 8)], ['Close', () => page.locator('#unitInfo .omBack').click()], ['Back', () => page.goBack().catch(() => {})]]) {
        const spot = await find();
        if (!spot) { console.log(`  HOLD FAIL: no knight to press before ${way}`); continue; }
        await page.mouse.move(spot[0], spot[1]); await page.mouse.down(); await wait(page, 600); await page.mouse.up(); await wait(page, 500);
        const was = await up(); if (!was) { console.log(`  HOLD FAIL: no card before ${way}; over the spot: ${await ev(page, ([x, y]) => { const e = document.elementFromPoint(x, y); return `${e?.tagName}#${e?.id}.${e?.className}`; }, spot)}`); await shot(page, 'hold-fail'); continue; } await go(); await wait(page, 500);
        console.log(`  HOLD ${was && !(await up()) ? 'ok' : 'FAIL'}: ${was} opened, ${way} closes it (now ${await up()})`);
      }
      const units = await ev(page, () => window.__game.b.units.map((u, i) => [i, u.def, u.side, !!u.boss || /Chief|Warlord|King|Lord/.test(u.def)]));
      console.log('  units:', JSON.stringify(units));
      const pick = [units.find((u) => u[1] === 'knight'), units.find((u) => u[1] === 'lightningMage'), units.find((u) => u[1] === 'samuraiCommander'), units.find((u) => u[2] === 'foe' && u[3]), units.find((u) => u[2] === 'foe' && !u[3])].filter(Boolean);
      for (const [i, kind, side] of pick) {
        await ev(page, (i) => { const g = window.__game; g.openInfo(g.b.units[i]); }, i);
        await wait(page, 700);
        await shot(page, `info-${side}-${kind}`);
        const more = await ev(page, () => { const c = document.querySelector('#unitInfo .uiCard'); if (!c) return 'no card'; const sc = [c, ...c.querySelectorAll('*')].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4); if (!sc) return ''; sc.scrollTop = sc.scrollHeight; return `scrolls ${sc.scrollHeight}/${sc.clientHeight}`; });
        if (more) { console.log('   ', more); if (more !== 'no card') await shot(page, `info-${side}-${kind}-foot`); }
        await ev(page, () => window.__game.info.close());
        await wait(page, 300);
      }
    } finally { await ctx.close(); }
  },
};

/* ------------------------------------------------------------------------------------------------ the run */
if (args.includes('--list')) { console.log(Object.keys(scenes).join(' ')); process.exit(0); }
try {
  for (const name of picked.length ? picked : Object.keys(scenes)) {
    const fn = scenes[name];
    if (!fn) { console.log(`no scene ${name}`); continue; }
    console.log(`== ${name}`);
    const t = Date.now();
    try { await fn(); } catch (e) { console.log(`FAIL scene ${name}: ${e?.message ?? e}`); }
    console.log(`   (${Math.round((Date.now() - t) / 1000)} s)`);
  }
} finally {
  await finish(`castle-${W}${picked.length ? '-' + picked.join('+') : ''}`);
}
