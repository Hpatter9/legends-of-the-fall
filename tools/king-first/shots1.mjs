// KING-FIRST 1 shots and checks (docs/notes/king-first-1.md). For each upright size:
//   book-<w>     the spellbook of a Fire save (the Ash Empress) with the Mage Tower at 7: the school's ten, the Basics marked free,
//   fight-<w>    a fight carrying Ember, Hearthfire, Meteor and Heal; Ember and Cinders cast by hand (the borrowed looks play, no page error),
//   tower-<w>    the castle's Mage Tower card at level 7.
// Exits 1 on a failed check.
//
//   npm run web && node tools/king-first/shots1.mjs          (SIZES=393 for one size)
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../calmap/lib.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/king-first-1';
const PORT = 8171;
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });
const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip { display: none !important; }';
const FIRE = ['ember', 'hearthfire', 'meteor', 'cinders', 'firewall', 'flameLeap', 'phoenix', 'inferno', 'heatHaze', 'starfall'];
const armies = Object.fromEntries(['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal'].map((id) => [id, { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } }]));
const META = { seed: 7, crowns: 9000, stones: 0, unlocked: PARTY, party: PARTY, chapel: true, castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 7, stable: 0, library: 0 }, xp: {}, armies,
  featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'], bestStage: 1, slotsTold: 4,
  spellbook: { owned: ['heal', 'meteor', 'haste', ...FIRE.filter((x) => x !== 'meteor')], equipped: ['ember', 'hearthfire', 'meteor'], open: 'heal', school: 'ash_empress', slots: 4 } };

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };

async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((items) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(items)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  }, { 'lotf-tips-off': '1', 'legends.settings': { cinematics: false, speed: 1, ruler: 'ash_empress', rulerPicked: true }, 'legends.meta': META });
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.addStyleTag({ content: QUIET });
  return { ctx, page };
}

for (const [w, h] of SIZES) {
  // the spellbook
  let s = await open(w, h);
  await s.page.evaluate(() => window.__game.home.show('spells'));
  await s.page.waitForTimeout(900);
  const book = await s.page.evaluate(() => ({
    cards: [...document.querySelectorAll('.lbPage .sbCard[data-spell]')].map((e) => e.dataset.spell),
    wide: document.documentElement.scrollWidth > innerWidth,
    text: document.querySelector('.lbPage')?.textContent ?? '',
  }));
  check(FIRE.every((id) => book.cards.includes(id)), `book-${w}: the Fire school's ten have cards (${book.cards.length} cards)`);
  check(!book.wide, `book-${w}: no sideways page scroll`);
  await s.page.screenshot({ path: `${OUT}/book-${w}.png` });
  await s.ctx.close();

  // a fight
  s = await open(w, h);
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
  await s.page.waitForTimeout(1500);
  // (a first-time card may come up over the fight: it is let go)
  await s.page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Got it$/.test(b.textContent.trim()) && b.offsetParent)?.click());
  await s.page.waitForTimeout(3000);
  const orbs = await s.page.evaluate(() => [...document.querySelectorAll('#spellCards > .spell')].map((e) => ({ id: e.dataset.id, cost: e.querySelector('em')?.textContent })));
  check(orbs.some((o) => o.id === 'ember'), `fight-${w}: Ember's orb is in the row (${orbs.map((o) => `${o.id} ${o.cost}`).join(', ')})`);
  const cast = await s.page.evaluate(() => {
    const g = window.__game;
    const foe = g.b.units.find((x) => x.alive && x.side === 'foe');
    if (!foe) return 'no foe';
    const ok = window.__castSpell(g.b, 'ember', foe.u, foe.v) && (g.b.spells.ready.cinders = 0, window.__castSpell(g.b, 'cinders', foe.u, foe.v), true);
    return ok === false ? 'refused' : 'cast';
  });
  check(cast === 'cast', `fight-${w}: Ember cast by hand (${cast})`);
  await s.page.waitForTimeout(350);
  await s.page.screenshot({ path: `${OUT}/fight-${w}.png` });
  await s.page.waitForTimeout(1500);
  await s.ctx.close();

  // the Mage Tower's card
  s = await open(w, h);
  await s.page.evaluate(() => window.__game.home.show('castle'));
  await s.page.waitForTimeout(900);
  await s.page.evaluate(() => [...document.querySelectorAll('button, [role=tab]')].find((b) => b.textContent.trim() === 'Buildings' && b.offsetParent)?.click());
  await s.page.waitForTimeout(900);
  const tower = await s.page.evaluate(() => {
    const hit = [...document.querySelectorAll('*')].filter((e) => e.offsetParent && e.children.length === 0 && /starting mana/.test(e.textContent));
    hit[0]?.scrollIntoView({ block: 'center' });
    return hit.length > 0;
  });
  await s.page.waitForTimeout(400);
  check(tower, `tower-${w}: the castle says the top levels add starting mana`);
  await s.page.screenshot({ path: `${OUT}/tower-${w}.png` });
  await s.ctx.close();
}

await browser.close();
srv.close();
console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
