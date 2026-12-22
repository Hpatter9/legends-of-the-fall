// KEPT-RELICS 4 (docs/notes/kept-relics-4.md): the game with the gear gone, at 393x852, 360x780 and 412x915 (SIZES=393 for one):
//   payback-<w>   the pay-back's card, shown once as a save that had gear loads
//   hero-<w>      a hero's page: Overview, Progression and Skills, no Equipment
//   stall-<w>     Hester's Stall: Books, Relics, Tomes and Chests
//   build-<w>     the Castle's build list on the Smithy's freed plot: no Smithy among the buildings
// Checks: the card says what was paid and its crowns are in the save; it shows once; the hero page has no Equipment tab; Hester has no
// Gear, Sell, Repair or Enchant tab; the Smithy is gone from the castle and its list; nothing scrolls sideways; no page error.
//
//   npm run web && node tools/kept-relics-4/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../lib/shots.mjs';

const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/kept-relics-4';
const PORT = Number(process.env.PORT ?? 8241);
const ALL = [[393, 852], [360, 780], [412, 915]];
const SIZES = process.env.SIZES ? ALL.filter(([w]) => process.env.SIZES.split(',').includes(String(w))) : ALL;
mkdirSync(OUT, { recursive: true });

const PARTY = ['knight', 'cleric', 'archer', 'wizard', 'samurai'];
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'shop', 'quests', 'eidolonMarks'];
// (a save from before: seven pieces worn by the knight, two of them Legendary and one glyphed and worn down, a named Legend in the stash,
// and a Smithy at level 2 on the south-west's inner plot with the stable behind it)
const SLOTS = ['head', 'torso', 'main', 'off', 'feet', 'belt', 'acc'];
const BASES = { head: 'seerSpectacles', torso: 'leatherJerkin', main: 'ironSword', off: 'grimoire', feet: 'bootsOfHaste', belt: 'scholarScroll', acc: 'luckyCharm' };
const equipment = SLOTS.map((slot, i) => ({ id: i + 1, base: BASES[slot], rarity: i < 2 ? 4 : 2, level: 12, ...(i === 2 ? { glyphs: ['a', 'b'], wear: 8 } : {}) }));
const META = {
  seed: 7, crowns: 1000, stones: 5, unlocked: PARTY, party: PARTY, chapel: true, xp: Object.fromEntries(PARTY.map((k) => [k, 999999])), bestStage: 14,
  opened: ['undead', 'beasts', 'castle'], tutorials: TUTORIALS, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'],
  castle: { treasury: 3, barracks: 4, armoury: 2, mageTower: 1, stable: 1, library: 2, chapel: 2, smithy: 2 },
  keep: { plots: { SW1: 'smithy', SW2: 'stable', NE1: 'treasury', SE1: 'barracks', NW1: 'library', N1: 'chapel', N2: 'mageTower' } },
  equipment, equipped: { knight: Object.fromEntries(SLOTS.map((s, i) => [s, i + 1])) },
};
const QUIET = '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, .toast, #coachCard { display: none !important; }';

const srv = serve(ROOT, PORT);
const browser = await launch();
let bad = 0;
let errors = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
const wait = (page, ms) => page.waitForTimeout(ms);
const shot = (page, name, w) => page.screenshot({ path: `${OUT}/${name}-${w}.jpg`, type: 'jpeg', quality: 85 });
const scrolls = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); return !!e && e.scrollHeight > e.clientHeight + 2; }, sel);
const closeMenus = (page) => page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose')) || v.remove()));

for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.goto(`http://localhost:${PORT}/?x=1`);
  await page.evaluate((meta) => {
    localStorage.clear();
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
    localStorage.setItem('legends.meta', JSON.stringify(meta));
  }, META);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await page.addStyleTag({ content: QUIET });
  await page.waitForSelector('#gearGoneCard', { timeout: 15000 }).catch(() => {});
  await wait(page, 900);
  // ---- the pay-back's card
  await shot(page, 'payback', w);
  const card = await page.evaluate(() => ({ up: !!document.getElementById('gearGoneCard'), text: document.querySelector('#gearGoneCard .ggTotal')?.textContent ?? '', shards: document.querySelectorAll('#gearGoneCard .ggShard').length, crowns: window.__game.meta.crowns, paid: window.__game.meta.gearPaid }));
  check(card.up && /crowns in all/.test(card.text), `${w}: the pay-back's card shows as the save loads (${card.text})`);
  check(card.shards >= 1, `${w}: the Legendary pieces paid relic shards (${card.shards} relic${card.shards === 1 ? '' : 's'})`);
  const marks = await page.evaluate(() => [...document.querySelectorAll('#gearGoneCard .ggShard')].map((c) => ({ mark: c.querySelector('.countMark')?.textContent ?? '', size: parseFloat(getComputedStyle(c.querySelector('.countMark') ?? c).fontSize), name: c.querySelector('.ggName')?.textContent ?? '' })));
  check(marks.length > 0 && marks.every((x) => /^×\d+$/.test(x.mark) && x.size >= 13 && /(Common|Rare|Epic|Legendary) shards ×\d+$/.test(x.name)), `${w}: each relic's count is the bright count mark, its name and rarity beside it (${marks.map((x) => `${x.name} ${x.mark}`).join('; ')})`);
  check(card.crowns > 1000 && card.paid === true, `${w}: the crowns are in the save (${card.crowns}) and it is marked paid`);
  check(!(await scrolls(page, '#gearGoneCard .omBody')), `${w}: the card does not scroll`);
  check(await page.evaluate(() => (window.__game.meta.equipment ?? []).length === 7), `${w}: the save's gear is kept as it was`);
  check(await page.evaluate(() => (window.__game.meta.castle.smithy ?? 0) === 0 && window.__game.meta.keep.plots.SW1 === 'stable'), `${w}: the Smithy is down, the stable moved in to its plot`);
  await closeMenus(page);
  // (it shows once: a reload finds no card)
  await page.reload();
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 });
  await wait(page, 1500);
  check(!(await page.evaluate(() => !!document.getElementById('gearGoneCard'))), `${w}: the card shows only once`);
  await page.addStyleTag({ content: QUIET });
  // ---- a hero's page
  await page.evaluate(() => window.__game.home.goTo({ to: 'heroes', hero: 'knight', tab: 'overview' }));
  await wait(page, 1500);
  await shot(page, 'hero', w);
  const tabs = await page.evaluate(() => [...document.querySelectorAll('.heroTabs [role="tab"]')].map((b) => b.textContent.trim()));
  check(tabs.join() === 'Overview,Progression,Skills', `${w}: the hero's page has Overview, Progression and Skills (${tabs.join(', ')})`);
  // ---- Hester's Stall
  await page.evaluate(() => { window.__game.home.open(); window.__game.home.show('castle'); window.__game.home.openShop(); });
  await wait(page, 1200);
  await shot(page, 'stall', w);
  const stallTabs = await page.evaluate(() => [...document.querySelectorAll('#stall .hsTabs button, #stall [role="tab"]')].map((b) => (b.getAttribute('aria-label') ?? b.textContent).trim()).filter(Boolean));
  check(!stallTabs.some((t) => /Gear|Sell|Repair|Enchant/.test(t)) && stallTabs.some((t) => /Relics/.test(t)), `${w}: Hester has no Gear, Sell, Repair or Enchant tab (${stallTabs.join(', ')})`);
  await page.evaluate(() => document.getElementById('stall')?.remove());
  // ---- the Castle's build list on the freed plot
  await page.evaluate(() => { window.__game.home.show('castle'); window.__game.home.openBuildList('SW2'); });
  await wait(page, 900);
  await shot(page, 'build', w);
  const rows = await page.evaluate(() => document.getElementById('castleBuild')?.textContent ?? '');
  check(!!rows && !/Smithy/.test(rows), `${w}: the build list has no Smithy`);
  check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `${w}: no sideways scroll`);
  await ctx.close();
}
await browser.close();
srv.close();
console.log(errors ? `${errors} page error(s)` : 'no page errors');
if (bad || errors) process.exit(1);
