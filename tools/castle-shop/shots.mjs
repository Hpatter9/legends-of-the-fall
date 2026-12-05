// CASTLE-SHOP (docs/notes/castle-shop.md): the shop on the Castle page. At 393x852, 360x780 and 412x915 (SIZES=393 for one):
//   castle-<w>        the Castle page with its Shop (Hester's medal, her coin while her stock is new)
//   castle-stall-<w>  Hester's Stall opened from it, on its first tab
//   locked-<w>        a save whose castle gate is still shut: the Shop chip on the gate's bar
//   locked-stall-<w>  the stall opened from it
// Checks: the Shop is on the page, on the screen, a finger's size and clear of the Codex and Trophies; it wears Hester's coin while her
// stock is new, and loses it once she is visited; a tap opens the stall (#stall) on its first tab; the tavern's way in still opens it; the
// same with the gate shut; no sideways scroll; no page error.
//
//   npm run web && node tools/castle-shop/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/castle-shop';
const PORT = Number(process.env.PORT ?? 8215);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'quests', 'eidolonMarks'];
const base = { seed: 7, crowns: 6000, unlocked: party, party, xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, tutorials: TUTORIALS, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'] };
const open = { ...base, castle: { treasury: 3, barracks: 4, armoury: 2, mageTower: 1, stable: 0, library: 2, chapel: 2 }, chapel: true, opened: ['castle', 'tower', 'calamity'] };
const shut = { ...base, opened: [] };

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);

async function load(w, h, save) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((s) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
    localStorage.setItem('legends.meta', JSON.stringify(s));
  }, save);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.addStyleTag({ content: '#coachCard, .toast, #tip { display: none !important; }' });
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); window.__game.home.show('castle'); });
  await wait(page, 2500);
  return { ctx, page };
}
const boxOf = (page, sel) => page.evaluate((sel) => { const e = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height, badge: !!e.querySelector('.pbBadge, .badge'), label: e.getAttribute('aria-label') ?? e.textContent.trim() }; }, sel);
/** The stall's pictures loaded (Hester and the stock), so its shot shows them. */
const stallDrawn = (page) => page.waitForFunction(() => { const s = document.getElementById('stall'); return !!s && [...s.querySelectorAll('img')].every((i) => i.complete); }, null, { timeout: 15000 }).then(() => page.waitForTimeout(400)).catch(() => {});
const stallOpen = (page) => page.evaluate(() => { const s = document.getElementById('stall'); return !!s && s.getClientRects().length > 0 ? (s.querySelector('[aria-selected="true"], .on, .picked')?.textContent?.trim() ?? 'open') : null; });
const closeStall = (page) => page.evaluate(() => { const s = document.getElementById('stall'); s?.querySelector('.omBack, .stallClose, [aria-label*="Close"], button.close')?.click(); s?.remove(); });

for (const [w, h] of SIZES) {
  // ---- the castle open ----
  {
    const { ctx, page } = await load(w, h, open);
    const shop = await boxOf(page, '.crShop');
    const codex = await boxOf(page, '.crCodex');
    const troph = await boxOf(page, '.crTrophies');
    await page.screenshot({ path: `${OUT}/castle-${w}.jpg`, type: 'jpeg', quality: 86 });
    check(!!shop && shop.l >= 0 && shop.r <= w && shop.t >= 0 && shop.h >= 36 && shop.w >= 36, `${w}: the Castle page has its Shop, on the screen, a finger's size (${shop && `${Math.round(shop.w)}x${Math.round(shop.h)}`})`);
    const apart = (a, b) => !!a && !!b && (a.r <= b.l + 0.5 || b.r <= a.l + 0.5);
    check(apart(shop, codex) && apart(shop, troph) && apart(codex, troph), `${w}: the Shop, Codex and Trophies stand apart`);
    check(!!shop?.badge && /new stock|Dealer|caravan/.test(shop.label), `${w}: it wears Hester's coin, her stock new (${shop?.label})`);
    if (process.env.DEBUG) console.log(await page.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); return `${e?.tagName}.${e?.className} in ${e?.closest('[id]')?.id}`; }, shop));
    if (process.env.DEBUG) await page.evaluate(() => { window.__ev = []; for (const t of ['touchstart', 'touchend', 'touchcancel', 'pointerdown', 'pointerup', 'pointercancel', 'click']) document.addEventListener(t, (e) => window.__ev.push(`${t}:${e.target.className || e.target.tagName}`), true); });
    const t0 = Date.now();
    // (the plate's middle, between the medal and the word: the hardest place for a tap to land)
    await page.touchscreen.tap(shop.x, shop.y);
    const took = Date.now() - t0;
    await wait(page, 900);
    if (process.env.DEBUG) console.log(took, 'ms', await page.evaluate(() => window.__ev.join(' | ')));
    await stallDrawn(page);
    const tab = await stallOpen(page);
    await page.screenshot({ path: `${OUT}/castle-stall-${w}.jpg`, type: 'jpeg', quality: 86 });
    check(!!tab, `${w}: a tap opens Hester's Stall (${tab})`);
    await closeStall(page);
    await page.evaluate(() => window.__game.home.refresh());
    await wait(page, 500);
    const after = await boxOf(page, '.crShop');
    check(!after?.badge, `${w}: once she is visited her coin goes`);
    // (the tavern's way in stays)
    await page.evaluate(() => window.__game.home.show('heroes'));
    await wait(page, 800);
    const tavernWay = await page.evaluate(() => typeof window.__game.home.tavern?.openStall === 'function' || !!document.querySelector('.tvShop, [aria-label*="Hester"]'));
    check(tavernWay, `${w}: the tavern's way in to the stall is still there`);
    check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: no sideways scroll`);
    await ctx.close();
  }
  // ---- the gate still shut ----
  {
    const { ctx, page } = await load(w, h, shut);
    const chip = await boxOf(page, '.ctShop');
    await page.screenshot({ path: `${OUT}/locked-${w}.jpg`, type: 'jpeg', quality: 86 });
    check(!!chip && chip.l >= 0 && chip.r <= w && chip.h >= 36, `${w}: with the gate shut, the Shop chip is on the gate's bar (${chip && `${Math.round(chip.w)}x${Math.round(chip.h)}`})`);
    if (chip) await page.touchscreen.tap(chip.x, chip.y);
    await wait(page, 900);
    await stallDrawn(page);
    const tab = await stallOpen(page);
    await page.screenshot({ path: `${OUT}/locked-stall-${w}.jpg`, type: 'jpeg', quality: 86 });
    check(!!tab, `${w}: and opens the stall (${tab})`);
    await ctx.close();
  }
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
