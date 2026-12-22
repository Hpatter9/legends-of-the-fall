// ROAD-BOONS shots (docs/notes/road-boons.md): the pick of three Boons at a Long Road mid-boss's win, at the three upright phones, on the
// tools' mid-game save with the road open:
//   dealt-<w>    LONG-ROAD 5: the full-screen pick as its three cards land (a Storied one among them), none chosen yet
//   pick-<w>     a card tapped: lifted, its rule, price and story under the cards
//   sweep-<w>    Take: the chosen card on its way into the king's seal
//   hud-<w>      the prep screen after Take: the Boon in the run's strip, the board set up again with it
//   codex-<w>    the codex's Boons tab, the Boon taken marked found, the rest dark
// It fails unless the card is the only card up, Take puts the Boon on the run and in the strip, the codex marks it, no page error.
// Run after `npm run web`:  node tools/long-road/boons.mjs
import { mkdirSync } from 'node:fs';
import { serve, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = process.env.OUT ?? 'docs/samples/road-boons';
mkdirSync(OUT, { recursive: true });
const server = serve();
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
const sizes = [[393, 852], [360, 780], [412, 915]];
const problems = [];
const met = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } };
const OFFER = ['cinderCollar', 'stormRing', 'mossBell'];

function save() {
  const s = midSave();
  const ids = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'];
  s.armies = Object.fromEntries(ids.slice(0, 5).map((id) => [id, { ...met }]));
  s.armySeen = ids;
  // (`filmed`: the road's own film has had its turn, so it does not play before the War Council)
  s.longRoad = { best: 4, paid: 0, told: true, filmed: true };
  return s;
}
const shut = async (page) => {
  for (let quiet = 0, i = 0; quiet < 3 && i < 30; i++) {
    await page.waitForTimeout(500);
    if (!(await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').length))) quiet++;
    else {
      quiet = 0;
      await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
      await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove()));
    }
  }
};

for (const [w, h] of sizes) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((meta) => {
    if (sessionStorage.getItem('rb-set')) return;
    sessionStorage.setItem('rb-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(meta));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
  }, save());
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
  await shut(page);
  // (set out on the road from the beginning: the War Council, then march)
  await page.locator('#hmRoad').click();
  await page.waitForTimeout(1600);
  await page.locator('#roadPage .omChoice[data-road="beginning"], #roadPage .omChoice[data-road="waystone"]').first().click();
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    const go = [...document.querySelectorAll('#party button')].find((b) => /march|battle|go|start/i.test(b.textContent ?? '') && !b.disabled);
    go?.click();
  });
  await page.waitForTimeout(2500);
  await shut(page);
  // (the stretch's mid-boss won: the run on stage 6 with its offer waiting, raised as the page raises it after the result card)
  await page.evaluate((offer) => {
    const g = window.__game;
    if (g.run.mode?.kind !== 'road') throw new Error('not on the road');
    g.run.stage = 6;
    g.run.boons = offer;
    g.newBattle();
    g.offerBoonsWhenClear();
  }, OFFER);
  await page.waitForTimeout(1200);
  const cards = await page.evaluate(() => document.querySelectorAll('.omVeil, .rvCard, .unlock').length);
  if (cards !== 1) problems.push(`${w}: ${cards} cards up with the pick`);
  const rows = await page.locator('#roadBoons .rbCard').count();
  if (rows !== 3) problems.push(`${w}: the pick shows ${rows} Boons`);
  const storied = await page.locator('#roadBoons .rbCard.rb-storied').count();
  if (storied !== 1) problems.push(`${w}: ${storied} Storied cards framed as Storied, not 1`);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/dealt-${w}.jpg`, quality: 85 });
  await page.locator('#roadBoons .rbCard').nth(1).click();
  await page.waitForTimeout(400);
  const fit = await page.evaluate(() => {
    const box = document.querySelector('#roadBoons .om').getBoundingClientRect();
    const ok = (e) => { const r = e?.getBoundingClientRect(); return !!r && r.top >= Math.max(0, box.top) - 1 && r.bottom <= Math.min(innerHeight, box.bottom) + 1 && r.left >= box.left - 1 && r.right <= box.right + 1; };
    return [...document.querySelectorAll('#roadBoons .rbCard, #roadBoons .rbSeal, #roadBoons .omPrimary, #roadBoons .omBack')].every(ok);
  });
  if (!fit) problems.push(`${w}: a card, the seal or a button is off the screen`);
  const lifted = await page.locator('#roadBoons .rbCard.on').getAttribute('data-boon');
  if (lifted !== 'stormRing') problems.push(`${w}: the card lifted is ${lifted}`);
  const read = await page.locator('#roadBoons .rbDetail').textContent();
  if (!/Voltara's Wedding Ring/.test(read ?? '') || !/But one hero starts each fight struck/.test(read ?? '')) problems.push(`${w}: the card's words read "${read}"`);
  await page.screenshot({ path: `${OUT}/pick-${w}.jpg`, quality: 85 });
  await page.locator('#roadBoons .omPrimary').click();
  // (mid-sweep: the chosen card on its way into the king's seal, the others falling away)
  await page.waitForTimeout(30);
  await page.screenshot({ path: `${OUT}/sweep-${w}.jpg`, quality: 85 });
  // (the sweep into the seal, its flare, and the screen gone)
  await page.waitForTimeout(1800);
  if (await page.locator('#roadBoons').count()) problems.push(`${w}: the pick is still up after Take`);
  const held = await page.evaluate(() => window.__game.run.relics ?? []);
  if (!held.includes('stormRing')) problems.push(`${w}: Take left the run holding ${JSON.stringify(held)}`);
  const inStrip = await page.evaluate(() => document.querySelectorAll('#relics img').length);
  if (!inStrip) problems.push(`${w}: the Boon is not in the run's strip`);
  const onBoard = await page.evaluate(() => !!window.__game.b.relics && window.__game.b.phase === 'deploy');
  if (!onBoard) problems.push(`${w}: the next board was not set up again`);
  // (two heroes hired and set out, so the board the Boon works on has its warband; the unlock toasts kept out of the shots)
  await page.addStyleTag({ content: '.toast { display: none !important; }' });
  for (let i = 0; i < 2; i++) {
    await page.locator('#summon').click();
    await page.waitForTimeout(700);
  }
  await page.locator('#auto').click();
  await page.waitForTimeout(1200);
  await shut(page);
  await page.screenshot({ path: `${OUT}/hud-${w}.jpg`, quality: 85 });
  // (the codex's Boons tab)
  const found = await page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta') ?? '{}').longRoad?.boons ?? []);
  if (!found.includes('stormRing')) problems.push(`${w}: the save did not mark it found (${JSON.stringify(found)})`);
  await page.evaluate(() => { window.__game.home.open(); window.__game.home.openCodex(); });
  await page.waitForTimeout(900);
  await shut(page);
  await page.addStyleTag({ content: '.toast { display: none !important; }' });
  await page.locator('.cxTab', { hasText: 'Boons' }).click();
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const row = [...document.querySelectorAll('.cxBoon')].find((r) => !r.classList.contains('locked'));
    row?.scrollIntoView({ block: 'center' });
  });
  await page.waitForTimeout(300);
  const lit = await page.evaluate(() => [...document.querySelectorAll('.cxBoon:not(.locked) b')].map((b) => b.textContent));
  if (lit.length !== 1 || !/Voltara/.test(lit[0] ?? '')) problems.push(`${w}: the codex marks ${JSON.stringify(lit)}`);
  await page.screenshot({ path: `${OUT}/codex-${w}.jpg`, quality: 85 });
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
