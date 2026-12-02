// KING-FIRST 5 shots and checks (docs/notes/king-first-5.md). For each upright size:
//   king-<w>     the King page of an Iron Stag save at king level 12, Mage Tower 5: fits with no scroll up and down; the tree slides sideways,
//   learn-<w>    Rally picked and learnt with a point (the well tells it, its node turns learnt),
//   grand-<w>    the tree slid to its end (the Grand spell and the Key Passives),
//   fight-<w>    a fight whose orbs are the king's three slots,
//   old-<w>      a save from before the tree: its Steel spells learnt, its ranks' marks back as points, its equipped spells slotted.
// Exits 1 on a failed check.
//
//   npm run web && node tools/king-first/shots3.mjs          (SIZES=393 for one size)
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/king-first-5';
const PORT = 8175;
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
  // (the ruler for this page: `open.ruler`)
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((items) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(items)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, { 'lotf-tips-off': '1', 'legends.settings': { cinematics: false, speed: 1, ruler: open.ruler ?? 'iron_stag', rulerPicked: true }, 'legends.meta': meta });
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


const OTHERS = ['frost_witch', 'storm_corsair', 'rose_duchess', 'moon_oracle', 'gilded_necromancer'];
for (const [w, h] of SIZES) {
  for (const k of OTHERS) {
    open.ruler = k;
    const s = await open(w, h, META({ king: { xp: 5200, told: 12, converted: true, owned: ['iron_stag', ...OTHERS] } }));
    await kingPage(s.page);
    const fit = await s.page.evaluate(() => {
      const wrap = document.querySelector('.lbWrap');
      return { up: wrap.scrollHeight - wrap.clientHeight, nodes: document.querySelectorAll('.kgNode').length, passives: document.querySelectorAll('.kgPassive').length, keys: document.querySelectorAll('.kgKey').length, name: document.querySelector('.kgName')?.textContent };
    });
    check(fit.up <= 1 && fit.nodes === 10 && fit.passives === 6 && fit.keys === 2, `king-${k}-${w}: fits, ten spells, six passives, two keys (${fit.name}; ${fit.up}px over)`);
    if (k === 'gilded_necromancer' || w === 393) await s.page.screenshot({ path: `${OUT}/king-${k}-${w}.png` });
    await s.ctx.close();
  }
  // a Death fight: Bone Spear and the Army of the Dead cast by hand
  open.ruler = 'gilded_necromancer';
  const s = await open(w, h, META({ king: { xp: 5200, told: 12, converted: true, owned: ['gilded_necromancer'], trees: { gilded_necromancer: { nodes: { graveBolt: { r: 1 }, drain: { r: 1 }, boneSpear: { r: 2 }, armyOfDead: { r: 1 } }, passives: {}, slots: ['boneSpear', 'armyOfDead', 'drain'] } } } }));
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
  await s.page.waitForTimeout(3000);
  const cast = await s.page.evaluate(() => {
    const g = window.__game;
    const foe = g.b.units.find((x) => x.alive && x.side === 'foe');
    const hero = g.b.units.find((x) => x.alive && x.side === 'hero' && x.id !== 0);
    g.b.spells.mana = 10;
    const a = foe ? window.__castSpell(g.b, 'boneSpear', foe.u, foe.v) : false;
    const b = hero ? window.__castSpell(g.b, 'armyOfDead', hero.u, hero.v) : false;
    return { a, b, orbs: [...document.querySelectorAll('#spellCards > .spell')].map((e) => e.dataset.id) };
  });
  check(cast.orbs.join() === 'boneSpear,armyOfDead,drain', `fight-death-${w}: the orbs are the Death king's slots (${cast.orbs.join(', ')})`);
  check(cast.a && cast.b, `fight-death-${w}: Bone Spear and the Army of the Dead cast by hand`);
  await s.page.waitForTimeout(450);
  await s.page.screenshot({ path: `${OUT}/fight-death-${w}.png` });
  await s.page.waitForTimeout(1500);
  await s.ctx.close();
}

await browser.close();
srv.close();
console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
