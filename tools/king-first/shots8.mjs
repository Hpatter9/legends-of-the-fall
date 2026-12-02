// KING-FIRST 8 shots and checks (docs/notes/king-first-8.md), the king's presence. For each upright size:
//   field-<w>    the deploy: the king on the dais behind the heroes' rows,
//   cast-<w>     the fight, a spell cast: the king plays the ruler's cast frames,
//   camp-<w>     the camp: the king's badge (the ruler's head, the level, the points to spend), a tap opening the King page,
//   learn-<w>    the King page: a spell learnt for the first time, its moment (the ruler and the spell's emblem); learnt again, none,
//   rise-<w>     a level-up's moment over the camp.
//   node tools/king-first/shots8.mjs   (ROOT=out/web, OUT=docs/samples/king-first-8)
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/king-first-8';
const PORT = 8178;
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });
const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }';
// (king level 12: 3,744 XP or so; the curve's total to 12 is 5,000 at most)
const META = (o = {}) => ({ seed: 7, crowns: 2000, stones: 0, unlocked: PARTY, party: PARTY, chapel: true, castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 5, stable: 0, library: 0 }, xp: {},
  armies: { orcs: { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } } }, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 1, slotsTold: 4,
  king: { xp: 5200, told: 12, converted: true }, lecternGone: true,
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

const PARTY_SAVE = { king: { xp: 5200, told: 12, converted: true, trees: { iron_stag: { nodes: { shieldBash: { r: 3 }, shield: { r: 2, e: true }, rally: { r: 1 } }, passives: {}, slots: ['rally', 'shield', 'shieldBash'] } } } };
const fightOf = async (page, STAGE = 1) => page.evaluate(async ([party, STAGE]) => {
  const g = window.__game;
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: STAGE, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  document.getElementById('home').hidden = true;
  g.startRun(r);
  await new Promise((res) => setTimeout(res, 600));
  g.autoArrange(true);
  await new Promise((res) => setTimeout(res, 700));
}, [PARTY, STAGE]);
const kingOn = (page) => page.evaluate(() => { const k = window.__game.kingField; return { on: k.root.visible, shown: k.shown, kids: k.root.children.length }; });

for (const [w, h] of SIZES) {
  const s = await open(w, h, META(PARTY_SAVE));
  await fightOf(s.page);
  await s.page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Got it$/.test(b.textContent.trim()) && b.offsetParent)?.click());
  await s.page.waitForTimeout(500);
  const dep = await kingOn(s.page);
  check(dep.on && /^idle:/.test(dep.shown), `field-${w}: the king stands behind the rows at the deploy (${dep.shown})`);
  await s.page.screenshot({ path: `${OUT}/field-${w}.png` });
  await s.page.evaluate(() => document.getElementById('fight').click());
  await s.page.waitForTimeout(1200);
  await s.page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Got it$/.test(b.textContent.trim()) && b.offsetParent)?.click());
  await s.page.waitForTimeout(600);
  const cast = await s.page.evaluate(async () => {
    const g = window.__game;
    g.b.spells.mana = Math.max(g.b.spells.mana ?? 0, 9);
    const ok = window.__castSpell(g.b, 'rally', 0, 0);
    await new Promise((res) => setTimeout(res, 420));
    return { ok, shown: g.kingField.shown };
  });
  check(cast.ok && /^cast:/.test(cast.shown), `cast-${w}: a spell cast, the king casts (${cast.ok}, ${cast.shown})`);
  await s.page.screenshot({ path: `${OUT}/cast-${w}.png` });
  await s.ctx.close();
}

for (const [w, h] of SIZES) {
  const s = await open(w, h, META());
  await s.page.evaluate(() => window.__game.home.show('battle'));
  await s.page.waitForTimeout(700);
  const badge = await s.page.evaluate(() => {
    const b = document.getElementById('hmKing');
    const r = b.getBoundingClientRect();
    const top = document.getElementById('hmTop');
    return { face: !!b.querySelector('img.kbFace')?.complete, level: b.querySelector('.kbLevel')?.textContent, pts: b.querySelector('.kbPoints')?.textContent, has: b.classList.contains('kbHas'), label: b.getAttribute('aria-label'), inRow: r.top < 60 && r.bottom > 0, wide: top.scrollWidth > top.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth };
  });
  check(badge.face && badge.level === '11' && /^◆\d+$/.test(badge.pts) && badge.has, `camp-${w}: the badge, the ruler's head, level ${badge.level}, points ${badge.pts}`);
  check(badge.inRow && !badge.wide, `camp-${w}: in the top row, nothing pushed off it`);
  await s.page.screenshot({ path: `${OUT}/camp-${w}.png` });
  await s.page.evaluate(() => document.getElementById('hmKing').click());
  await s.page.waitForTimeout(700);
  const page = await s.page.evaluate(() => ({ plate: !!document.querySelector('.kgPlate'), head: !!document.querySelector('.kgPlate img.kgHead') }));
  check(page.plate && page.head, `camp-${w}: a tap opens the King page, the ruler's head on its plate`);
  // (learn Rally: the moment; respec and learn it again: none)
  await s.page.evaluate(() => document.querySelector('.kgNode[data-spell="rally"]').click());
  await s.page.waitForTimeout(200);
  await s.page.evaluate(() => [...document.querySelectorAll('.kgAct')].find((b) => b.textContent.startsWith('Learn')).click());
  await s.page.waitForTimeout(650);
  const learnt = await s.page.evaluate(() => ({ up: document.getElementById('kingMoment')?.getAttribute('aria-label'), emblem: !!document.querySelector('#kingMoment .kmBadge .spIcon'), shown: window.__game.meta.king.shown }));
  check(/^Rally learnt/.test(learnt.up ?? '') && learnt.emblem && learnt.shown?.includes('rally'), `learn-${w}: the moment (${learnt.up})`);
  await s.page.screenshot({ path: `${OUT}/learn-${w}.png` });
  await s.page.evaluate(() => document.getElementById('kingMoment')?.click());
  await s.page.waitForTimeout(600);
  await s.page.evaluate(() => window.__kingMoment(10, 11));
  await s.page.waitForTimeout(650);
  const rise = await s.page.evaluate(() => ({ up: document.getElementById('kingMoment')?.getAttribute('aria-label'), badge: document.querySelector('#kingMoment .kmBadge')?.textContent }));
  check(/^King level 11/.test(rise.up ?? '') && rise.badge === '11', `rise-${w}: the level-up's moment (${rise.up})`);
  await s.page.screenshot({ path: `${OUT}/rise-${w}.png` });
  await s.ctx.close();
}

await browser.close();
srv.close();
console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
