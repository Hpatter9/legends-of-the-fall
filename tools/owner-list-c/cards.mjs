// OWNER-LIST C (docs/notes/owner-list-c.md): the King page's spell cards saying where each reshaped spell reaches (the "Reach" line, first),
// and its passives' words. After `npm run web`:
//   node tools/owner-list-c/cards.mjs        (ROOT=out/web, OUT=docs/samples/owner-list-c, SIZES=393,360,412)
// The Fire school's Meteor and Inferno (the Ash Empress) and the Ice school's Frost Nova and Hail (the Frost Witch), each node tapped:
// card-<spell>-<w>.webp. Checks each card has its Reach line with the words of its shape, and that the card does not scroll.
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/owner-list-c';
const PORT = 8193;
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });
const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }';
/** Each card shot: the ruler, the spell and the words its Reach line must hold. */
const CARDS = [
  ['ash_empress', 'meteor', 'diamond'],
  ['ash_empress', 'inferno', '5x5'],
  ['frost_witch', 'frost', 'ring'],
  ['frost_witch', 'hail', '5x5'],
];
const META = (ruler, spells) => ({ seed: 7, crowns: 2000, stones: 0, unlocked: PARTY, party: PARTY, chapel: true, castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 5, stable: 0, library: 0 }, xp: {},
  armies: { orcs: { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } } }, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 1, slotsTold: 4,
  king: { xp: 5200, told: 12, converted: true, pcasts: true, casts: Object.fromEntries(spells.map((s) => [s, 40])), trees: { [ruler]: { nodes: Object.fromEntries(spells.map((s) => [s, { r: 2 }])), passives: {}, slots: spells.slice(0, 3) } } }, lecternGone: true,
  spellbook: { owned: ['heal', 'haste', ...spells], equipped: spells.slice(0, 3), open: 'heal', school: ruler, slots: 4 } });

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };

for (const [w, h] of SIZES)
  for (const ruler of [...new Set(CARDS.map((c) => c[0]))]) {
    const mine = CARDS.filter((c) => c[0] === ruler);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); });
    await page.goto(`http://localhost:${PORT}/?x=1`);
    await page.evaluate((items) => {
      localStorage.clear();
      for (const [k, v] of Object.entries(items)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    }, { 'lotf-tips-off': '1', 'legends.settings': { cinematics: false, speed: 1, ruler, rulerPicked: true }, 'legends.meta': META(ruler, mine.map((c) => c[1])) });
    await page.goto(`http://localhost:${PORT}/`);
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
    await page.waitForTimeout(1200);
    await page.addStyleTag({ content: QUIET });
    await page.evaluate(() => window.__game.home.show('spells'));
    await page.waitForTimeout(900);
    for (const [, spell, words] of mine) {
      await page.evaluate((s) => document.querySelector(`.kgNode[data-spell="${s}"]`)?.click(), spell);
      await page.waitForTimeout(500);
      const card = await page.evaluate(() => {
        const stats = [...document.querySelectorAll('#kgNodeCard .kgStat')].map((e) => e.textContent.trim());
        const body = document.querySelector('#kgNodeCard .omBody');
        return { stats, scroll: body ? body.scrollHeight - body.clientHeight : -1 };
      });
      const reach = card.stats.find((s) => /^Reach/.test(s));
      check(!!reach && reach.includes(words), `${w} ${spell}: ${reach ?? 'no Reach line'} (${card.stats.length} lines)`);
      check(card.scroll <= 1, `${w} ${spell}: the card does not scroll (${card.scroll})`);
      await page.screenshot({ path: `${OUT}/card-${spell}-${w}.png` });
      await page.evaluate(() => document.querySelector('#kgNodeCard .omBack')?.click());
      await page.waitForTimeout(400);
    }
    await ctx.close();
  }
console.log(bad ? `FAIL: ${bad}` : 'every card says its reach');
await browser.close();
srv.close();
process.exit(bad ? 1 : 0);
