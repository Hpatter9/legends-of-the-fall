// LONG-ROAD 3 shots (docs/notes/long-road-3.md): Gravesong, the kept relic, at the three upright phones, on the tools' mid-game save with the
// Reliquary built and the road's sixth waystone claimed (its legend recorded):
//   reveal-<w>        the camp opening: Gravesong given and revealed (the feat's way, as an old save's is)
//   reliquary3-<w>    the Reliquary's third page (Epics and Legendaries), as it was before Gravesong
//   reliquary4-<w>    its fourth page, the four Uniques' own, Gravesong held
//   card-<w>          Gravesong's card: its painting and glow, its rule and where it is found
// It fails unless Gravesong is given once, its cell is on the page, and the Reliquary does not scroll; and (the director's check) if ever
// two cards are up at once through the camp's opening (its reveal and a word of advice, say): each is closed in turn, by its own button.
// Run after `npm run web`:  node tools/long-road/relic.mjs
import { mkdirSync } from 'node:fs';
import { serve, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = 'docs/samples/long-road-3';
mkdirSync(OUT, { recursive: true });
const server = serve();
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
const sizes = [[393, 852], [360, 780], [412, 915]];
const problems = [];
const met = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } };

function save() {
  const s = midSave();
  const ids = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'];
  s.armies = Object.fromEntries(ids.slice(0, 5).map((id) => [id, { ...met }]));
  s.armySeen = ids;
  s.longRoad = { best: 64, paid: 6, told: true, got: ['book:longDawn', 'legend:gravesong'] };
  s.legends = { gravesong: 0 };
  s.castle = { ...(s.castle ?? {}), armoury: Math.max(1, s.castle?.armoury ?? 0) };
  return s;
}

for (const [w, h] of sizes) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((meta) => {
    if (sessionStorage.getItem('lr-set')) return;
    sessionStorage.setItem('lr-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(meta));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
  }, save());
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
  // (through the opening, every 150 ms: how many cards are up; each closed in turn by its own button once seen, a shot of the reveal taken)
  const cards = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.omVeil, .rvCard, #tip:not([hidden])')]
        .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.classList.contains('omClosing'))
        .map((e) => e.id || e.className),
    );
  let most = 0;
  let shot = false;
  const seen = [];
  for (let t = 0; t < 14000; t += 150) {
    const up = await cards();
    if (up.length > most) most = up.length;
    if (up.length > 1) problems.push(`${w}: two cards up at once: ${up.join(' + ')}`);
    for (const id of up) if (!seen.includes(id)) seen.push(id);
    if (up.includes('krRevealCard') && !shot) {
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${OUT}/reveal-${w}.jpg`, quality: 85 });
      shot = true;
    }
    if (up.length === 1 && (shot || up[0] !== 'krRevealCard')) {
      await page.waitForTimeout(500);
      await page.evaluate(() => (document.querySelector('.omVeil .omPrimary') ?? document.querySelector('.omVeil .omBack'))?.click());
    }
    await page.waitForTimeout(150);
    if (shot && !up.length && t > 6000) break;
  }
  if (!shot) problems.push(`${w}: Gravesong's reveal never came up`);
  console.log(`${w}: the opening's cards, one at a time: ${seen.join(', ') || 'none'}`);
  const rank = await page.evaluate(() => window.__game.meta.reliquary?.ranks?.gravesong ?? 0);
  if (rank !== 1) problems.push(`${w}: Gravesong was not given on opening (rank ${rank}; is the Reliquary built?)`);
  // (the reveal's cards closed, then the Reliquary's third page)
  for (let i = 0; i < 6 && (await page.locator('.omVeil').count()); i++) {
    await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
    await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove()));
    await page.waitForTimeout(400);
  }
  await page.evaluate(() => window.__game.home.openReliquary());
  await page.waitForTimeout(800);
  const scrolls = () =>
    page.evaluate(() => {
      const b = document.querySelector('#krReliquary .omBody');
      return b ? b.scrollHeight - b.clientHeight : -1;
    });
  for (const [n, want] of [[3, 6], [4, 4]]) {
    await page.locator('#krReliquary .krPager button').last().click();
    await page.waitForTimeout(n === 3 ? 400 : 0);
    if (n === 3) {
      await page.locator('#krReliquary .krPager button').last().click();
      await page.waitForTimeout(400);
    }
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/reliquary${n}-${w}.jpg`, quality: 85 });
    const scroll = await scrolls();
    if (scroll > 1) problems.push(`${w}: the Reliquary's page ${n} scrolls by ${scroll} px`);
    const cells = await page.locator('#krReliquary .krGrid > *').count();
    if (cells !== want) problems.push(`${w}: page ${n} has ${cells} relics, not ${want}`);
  }
  // (Gravesong's card, from its cell: the last on the page)
  await page.locator('#krReliquary .krGrid > *').last().click();
  await page.waitForTimeout(800);
  const card = await page.evaluate(() => document.querySelector('.omVeil:last-of-type')?.textContent ?? '');
  if (!/Gravesong/.test(card) || !/fells a foe heals 8%/.test(card)) problems.push(`${w}: Gravesong's card reads "${card.slice(0, 120)}"`);
  await page.screenshot({ path: `${OUT}/card-${w}.jpg`, quality: 85 });
  problems.push(...errors.map((e) => `${w}: ${e}`));
  await context.close();
}
await browser.close();
server.close();
if (problems.length) {
  console.log(problems.join('\n'));
  process.exit(1);
}
console.log(`shots written to ${OUT}`);
