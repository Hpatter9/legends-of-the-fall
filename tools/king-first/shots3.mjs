// KING-FIRST 3b shots and checks (docs/notes/king-first-3.md). For each upright size:
//   king-<w>     the King page of an Iron Stag save at king level 12, Mage Tower 5: fits with no scroll up and down; the tree slides sideways,
//   learn-<w>    Rally picked and learnt with a point (the well tells it, its node turns learnt),
//   grand-<w>    the tree slid to its end (the Grand spell and the Key Passives),
//   fight-<w>    a fight whose spell nodes (THUMB-HUD's fan) are the king's three slots,
//   old-<w>      a save from before the tree: its Steel spells learnt, its ranks' marks back as points, its equipped spells slotted.
// Exits 1 on a failed check.
//
//   npm run web && node tools/king-first/shots3.mjs          (SIZES=393 for one size)
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/king-first-3';
const PORT = 8173;
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });
const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }';
// (king level 12: 3,744 XP or so; the curve's total to 12 is 5,000 at most)
const META = (o = {}) => ({ seed: 7, crowns: 2000, stones: 0, unlocked: PARTY, party: PARTY, chapel: true, castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 5, stable: 0, library: 0 }, xp: {},
  armies: { orcs: { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } } }, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 1, slotsTold: 4,
  king: { xp: 5200, told: 12, converted: true },
  spellbook: { owned: ['heal', 'meteor', 'haste', 'shieldBash', 'shield'], equipped: ['shieldBash', 'shield'], open: 'heal', school: 'iron_stag', slots: 4 }, ...o });

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };

async function open(w, h, meta) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((items) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(items)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, { 'lotf-tips-off': '1', 'legends.settings': { cinematics: false, speed: 1, ruler: 'iron_stag', rulerPicked: true }, 'legends.meta': meta });
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.addStyleTag({ content: QUIET });
  return { ctx, page };
}
const kingPage = async (page) => {
  await page.evaluate(() => window.__game.home.show('spells'));
  await page.waitForTimeout(900);
};

for (const [w, h] of SIZES) {
  let s = await open(w, h, META());
  await kingPage(s.page);
  const fit = await s.page.evaluate(() => {
    const wrap = document.querySelector('.lbWrap');
    const tree = document.querySelector('.kgTree');
    return { up: wrap.scrollHeight - wrap.clientHeight, side: tree.scrollWidth - tree.clientWidth, wide: document.documentElement.scrollWidth > innerWidth, nodes: document.querySelectorAll('.kgNode').length, level: document.querySelector('.kgLevel')?.textContent };
  });
  check(fit.up <= 1, `king-${w}: no scroll up and down (${fit.up}px over)`);
  check(fit.side > 20 && !fit.wide, `king-${w}: the tree slides sideways (${fit.side}px), the page does not`);
  check(fit.nodes === 10, `king-${w}: the school's ten nodes (${fit.nodes}); ${fit.level}`);
  await s.page.screenshot({ path: `${OUT}/king-${w}.png` });
  await s.page.evaluate(() => document.querySelector('.kgNode[data-spell="rally"]').click());
  await s.page.waitForTimeout(200);
  await s.page.evaluate(() => [...document.querySelectorAll('.kgAct')].find((b) => b.textContent.startsWith('Learn')).click());
  await s.page.waitForTimeout(300);
  const learnt = await s.page.evaluate(() => ({ cls: document.querySelector('.kgNode[data-spell="rally"]').className, saved: JSON.parse(localStorage.getItem('legends.meta')).king.trees.iron_stag.nodes.rally, slots: [...document.querySelectorAll('.kgSlot b')].map((b) => b.textContent) }));
  check(/kgLearnt/.test(learnt.cls) && learnt.saved?.r === 1, `learn-${w}: Rally learnt and saved`);
  check(learnt.slots.join() === 'Shield Bash,Shield,Rally', `learn-${w}: into the empty slot (${learnt.slots.join(', ')})`);
  await s.page.screenshot({ path: `${OUT}/learn-${w}.png` });
  await s.page.evaluate(() => { const t = document.querySelector('.kgTree'); t.scrollLeft = t.scrollWidth; });
  await s.page.waitForTimeout(400);
  await s.page.evaluate(() => document.querySelector('.kgKey')?.click());
  await s.page.waitForTimeout(200);
  await s.page.screenshot({ path: `${OUT}/grand-${w}.png` });
  await s.ctx.close();

  // a fight carries the slots
  s = await open(w, h, META({ king: { xp: 5200, told: 12, converted: true, trees: { iron_stag: { nodes: { shieldBash: { r: 3 }, shield: { r: 2, e: true }, rally: { r: 1 } }, passives: {}, slots: ['rally', 'shield', 'shieldBash'] } } } }));
  await s.page.evaluate(async (party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((res) => setTimeout(res, 600));
    g.autoArrange(true);
    await new Promise((res) => setTimeout(res, 500));
  }, PARTY);
  await s.page.evaluate(() => document.getElementById('fight').click());
  await s.page.waitForTimeout(1200);
  await s.page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Got it$/.test(b.textContent.trim()) && b.offsetParent)?.click());
  await s.page.waitForTimeout(1500);
  const orbs = await s.page.evaluate(() => ({ ids: [...document.querySelectorAll('.sfNodes .sfNode, #spellCards > .spell')].map((e) => e.dataset.id), fx: window.__game.b.spells.kingFx }));
  check(orbs.ids.join() === 'rally,shield,shieldBash', `fight-${w}: the orbs are the king's slots (${orbs.ids.join(', ')})`);
  check(orbs.fx?.ranks?.shieldBash === 3 && orbs.fx?.enh?.shield === true, `fight-${w}: the fight carries the tree`);
  await s.page.screenshot({ path: `${OUT}/fight-${w}.png` });
  await s.ctx.close();

  // an old save
  s = await open(w, h, META({ king: undefined, castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 2, stable: 0, library: 0 },
    spellbook: { owned: ['heal', 'meteor', 'haste', 'shieldBash', 'shield', 'rally', 'bulwark'], equipped: ['rally', 'shield'], open: 'heal', school: 'iron_stag', ranks: { rally: 3, shield: 2 } } }));
  await kingPage(s.page);
  const old = await s.page.evaluate(() => {
    const k = JSON.parse(localStorage.getItem('legends.meta')).king ?? window.__game.meta.king;
    return { k: window.__game.meta.king, slots: [...document.querySelectorAll('.kgSlot b')].map((b) => b.textContent), saved: !!k };
  });
  check(old.k?.converted && old.k?.bonus === 3, `old-${w}: converted, three marks back as points (${old.k?.bonus})`);
  check(old.k?.trees?.iron_stag?.nodes?.rally?.e === true && old.k?.trees?.iron_stag?.nodes?.bulwark, `old-${w}: Rally enhanced, Bulwark learnt`);
  check(old.slots.join() === 'Rally,Shield,Shield Bash', `old-${w}: slotted from its loadout (${old.slots.join(', ')})`);
  await s.page.screenshot({ path: `${OUT}/old-${w}.png` });
  await s.ctx.close();
}

await browser.close();
srv.close();
console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
