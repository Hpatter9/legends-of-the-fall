// LONG-ROAD 4 shots (docs/notes/long-road-4.md): the Calamity's orphans as Long Road prizes, at the three upright phones, on the tools'
// mid-game save with the road walked to stage 199 (nineteen waystones claimed, so 20 and 22 are still to win):
//   prizes-low-<w>     the map over waystones 8, 9 and 10 (claimed: no Prize plate left), waystone 10 tapped: the Hourglass is its prize
//   prizes-high-<w>    the map over waystones 18 to 22, waystone 20 tapped: "Prize" plates under 20 and 22, its line naming Vaelkhar
//   card-10-<w>        waystone 10 passed, told at the camp (LONG-ROAD 5: its card, the Hourglass a Unique relic)
//   card-20-<w>        waystone 20 passed, told at the camp (Vaelkhar, an Eidolon)
// It fails unless each tapped waystone's line names its prize, and each card its prize; no page error.
// Run after `npm run web`:  node tools/long-road/prizes.mjs
import { mkdirSync } from 'node:fs';
import { serve, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = 'docs/samples/long-road-4';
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
  s.longRoad = { best: 199, paid: 19, told: true };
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
/** Bring a stage into the map's view and tap its waystone; the line under the map. */
async function tapStage(page, stage) {
  await page.evaluate((st) => {
    const m = window.__roadMap;
    m.view('home');
    const [, y] = m.stageOnScreen(st);
    const c = m.cam;
    m.view({ x: c.x, y: c.y + (y - m.vh / 2) / c.s, s: c.s });
  }, stage);
  await page.waitForTimeout(200);
  const box = await page.locator('#roadPage .roadMap').boundingBox();
  const at = await page.evaluate((st) => window.__roadMap.stageOnScreen(st), stage);
  await page.touchscreen.tap(box.x + at[0], box.y + at[1] - 6);
  await page.waitForTimeout(500);
  return page.locator('#roadPage .roadMapLine').textContent();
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
  await shut(page);
  await page.locator('#hmRoad').click();
  await page.waitForTimeout(1600);
  const low = await tapStage(page, 100);
  if (!/Waystone 10 · start from stage 101/.test(low ?? '')) problems.push(`${w}: waystone 10's line is "${low}"`);
  await page.screenshot({ path: `${OUT}/prizes-low-${w}.jpg`, quality: 85 });
  const high = await tapStage(page, 200);
  if (!/Waystone 20 · stage 200 .*Vaelkhar \(Eidolon\)/.test(high ?? '')) problems.push(`${w}: waystone 20's line is "${high}"`);
  await page.evaluate(() => {
    const m = window.__roadMap;
    const c = m.cam;
    m.view({ x: c.x, y: c.y - 260, s: c.s });
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/prizes-high-${w}.jpg`, quality: 85 });
  // (the waystones' cards as they pay: set out from waystone 19, then each card shown as the road's end shows it)
  await page.locator('#roadPage .omChoice[data-road="waystone"]').click();
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    const go = [...document.querySelectorAll('#party button')].find((b) => /march|battle|go|start/i.test(b.textContent ?? '') && !b.disabled);
    go?.click();
  });
  await page.waitForTimeout(2500);
  await shut(page);
  const cards = [
    [10, { stones: 16, crowns: 3700, shards: 2, tomes: 0, mark: 'Roadwarden', markKind: 'title', prizes: [{ kind: 'relic', id: 'karnokHourglass' }] }, /Karnok's Hourglass \(Unique relic\)/],
    [20, { stones: 25, crowns: 34400, shards: 3, tomes: 0, mark: 'Walker of the Long Road', markKind: 'title', prizes: [{ kind: 'eidolon', id: 'vaelkhar' }] }, /Vaelkhar \(Eidolon\)/],
  ];
  // (LONG-ROAD 5: a waystone no longer raises a card mid-run; what it paid is told at the camp, in the waystones' card, from the notices)
  await page.evaluate(() => { window.__game.run.over = true; window.__game.goHome(); });
  await page.waitForTimeout(800);
  await shut(page);
  for (const [n, reward, want] of cards) {
    await page.evaluate(([n, reward]) => {
      window.__game.notices.owe((q) => void q.push({ kind: 'waystones', pays: [{ n, reward, paid: true, given: reward.prizes }] }));
    }, [n, reward]);
    await page.locator('#roadStone').waitFor({ state: 'visible', timeout: 20000 }).catch(() => undefined);
    await page.waitForTimeout(600);
    const text = await page.evaluate(() => document.querySelector('#roadStone')?.textContent ?? '');
    if (!want.test(text)) problems.push(`${w}: waystone ${n}'s card reads "${text.slice(0, 160)}"`);
    await page.screenshot({ path: `${OUT}/card-${n}-${w}.jpg`, quality: 85 });
    await page.locator('#roadStone .omBack').click().catch(() => undefined);
    await page.waitForTimeout(500);
  }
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
