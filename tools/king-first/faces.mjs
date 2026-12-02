// KING-FIRST 8, the faces fixed (docs/notes/king-first-8.md): each of the ten rulers' face on the camp's king badge and on the King page's
// plate, close up at 393 x 852 (the two sold in the Shop as if bought). For each ruler: badge-<id> and plate-<id>.
//   node tools/king-first/faces.mjs   (ROOT=out/web, OUT=docs/samples/king-first-8)
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/king-first-8';
const PORT = 8179;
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

async function open(w, h, meta, ruler = 'iron_stag') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((items) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(items)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, { 'lotf-tips-off': '1', 'legends.settings': { cinematics: false, speed: 1, ruler, rulerPicked: true }, 'legends.meta': meta, 'legends.purchases': { entitlements: ['ruler_ember', 'ruler_starlit'] } });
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

const RULERS = ['iron_stag', 'ash_empress', 'sun_viper', 'frost_witch', 'rose_duchess', 'storm_corsair', 'gilded_necromancer', 'moon_oracle', 'ember_sovereign', 'starlit_empress'];
for (const id of RULERS) {
  const s = await open(393, 852, META({ king: { xp: 5200, told: 12, converted: true, owned: RULERS, quests: true } }), id);
  await s.page.evaluate(() => window.__game.home.show('battle'));
  await s.page.waitForTimeout(600);
  const b = await s.page.evaluate(() => { const r = document.getElementById('hmKing').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, src: document.querySelector('#hmKing img').getAttribute('src')?.slice(0, 30), ok: document.querySelector('#hmKing img').naturalWidth > 0, face: document.querySelector('#hmKing img').getBoundingClientRect().width }; });
  check(b.ok && b.face >= b.w * 0.9, `badge-${id}: the face is drawn, filling the badge (${Math.round(b.face)} of ${Math.round(b.w)} px)`);
  await s.page.screenshot({ path: `${OUT}/badge-${id}.png`, clip: { x: Math.max(0, b.x - 14), y: Math.max(0, b.y - 14), width: b.w + 40, height: b.h + 26 } });
  await s.page.evaluate(() => window.__game.home.show('spells'));
  await s.page.waitForTimeout(700);
  const p = await s.page.evaluate(() => { const r = document.querySelector('.kgPlate').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, ok: document.querySelector('.kgPlate img.kgHead').naturalWidth > 0 }; });
  check(p.ok, `plate-${id}: the face is drawn`);
  await s.page.screenshot({ path: `${OUT}/plate-${id}.png`, clip: { x: p.x, y: p.y, width: p.w, height: p.h } });
  await s.ctx.close();
}

await browser.close();
srv.close();
console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
