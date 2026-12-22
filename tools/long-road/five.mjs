// LONG-ROAD 5 shots (docs/notes/long-road-5.md), at the three upright phones, on the tools' mid-game save with the road open. A road run
// set out from the beginning, two heroes hired and set, played through the real flow:
//   result-<w>      stretch 1's last boss won: the wave's card says "Walk on (stage 11)", no waystone card
//   banner-<w>      Walk on: the checkpoint banner over stretch 2's first board, the run walked straight on
//   crowd-<w>       stretch 10's last boss on its army's big map: 30 foes, the deploy
//   crowdfight-<w>  the same, two seconds into the fight
//   camp-<w>        back at the camp: the waystones passed, told on the main menus (QUIET-NOTICES)
//   restart-<w>     the road page: "Start from stage 11 · Your run as it stood"
//   resumed-<w>     taken up: no party to pick, the same heroes, gold, Boons and runes as when the waystone was passed
// It fails on a waystone card, no banner, no snapshot, a crowd short of 30 or a foe not placed, the camp's card missing, a restart that
// asks for a party or brings different heroes, gold or Boons, or a page error.
// Run after `npm run web`:  node tools/long-road/five.mjs
import { mkdirSync } from 'node:fs';
import { serve, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = 'docs/samples/long-road-5';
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
  s.longRoad = { best: 9, paid: 0, told: true };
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
const killFoes = (page) => page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'foe') { u.hp = 0; u.alive = false; } });

for (const [w, h] of sizes) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((meta) => {
    if (sessionStorage.getItem('lr5-set')) return;
    sessionStorage.setItem('lr5-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(meta));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
  }, save());
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
  await shut(page);
  await page.addStyleTag({ content: '.toast { display: none !important; }' });
  // (set out from the beginning, hire two and set them)
  await page.locator('#hmRoad').click();
  await page.waitForTimeout(1600);
  await page.locator('#roadPage .omChoice[data-road="beginning"]').click();
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    const go = [...document.querySelectorAll('#party button')].find((b) => /march|battle|go|start/i.test(b.textContent ?? '') && !b.disabled);
    go?.click();
  });
  await page.waitForTimeout(2500);
  await shut(page);
  for (let i = 0; i < 2; i++) {
    await page.locator('#summon').click();
    await page.waitForTimeout(700);
  }
  // (a Boon on the run, so the restart can be seen to keep it)
  await page.evaluate(() => {
    const g = window.__game;
    g.run.relics = ['stormRing'];
    g.run.stage = 10;
    g.newBattle();
  });
  await page.waitForTimeout(1200);
  await shut(page);
  await page.locator('#auto').click();
  await page.waitForTimeout(800);
  // (stretch 1's last boss, won)
  await page.locator('#fight').click();
  await page.waitForTimeout(700);
  await killFoes(page);
  await page.locator('#next').waitFor({ state: 'visible', timeout: 120000 });
  await page.waitForTimeout(900);
  const next = await page.locator('#next').textContent();
  if (!/Walk on \(stage 11\)/.test(next ?? '')) problems.push(`${w}: the wave's card says "${next}"`);
  if (await page.locator('#roadStone').count()) problems.push(`${w}: a waystone card came up`);
  await page.screenshot({ path: `${OUT}/result-${w}.jpg`, quality: 85 });
  const passed = await page.evaluate(() => {
    const g = window.__game;
    const stones = JSON.parse(localStorage.getItem('legends.roadStones') ?? '{}');
    return { leg: g.run.mode?.leg, stage: g.run.stage, snap: stones[1] ? { kinds: stones[1].roster.map((x) => x.kind).sort(), gold: stones[1].gold, relics: stones[1].relics } : null };
  });
  if (passed.leg !== 2 || passed.stage !== 1) problems.push(`${w}: the run did not walk on (${JSON.stringify(passed)})`);
  if (!passed.snap) problems.push(`${w}: waystone 1 kept no snapshot`);
  await page.locator('#next').click();
  await page.waitForTimeout(700);
  const banner = await page.locator('#roadCheckpoint').textContent().catch(() => null);
  if (!/Checkpoint reached · Waystone 1/.test(banner ?? '')) problems.push(`${w}: the banner reads "${banner}"`);
  await page.screenshot({ path: `${OUT}/banner-${w}.jpg`, quality: 85 });
  await page.waitForTimeout(3600);
  // (stretch 10's last boss: the crowd on the big map)
  await page.evaluate(() => {
    const g = window.__game;
    g.run.mode = { kind: 'road', leg: 10, from: 1 };
    delete g.run.area;
    g.run.stage = 10;
    g.newBattle();
  });
  await page.waitForTimeout(2500);
  await shut(page);
  const crowd = await page.evaluate(() => ({ foes: window.__game.b.units.filter((u) => u.side === 'foe').length, w: window.__game.b.board.w, d: window.__game.b.board.d }));
  if (crowd.foes !== 30 || crowd.w < 14) problems.push(`${w}: the crowd is ${JSON.stringify(crowd)}`);
  await page.screenshot({ path: `${OUT}/crowd-${w}.jpg`, quality: 85 });
  await page.locator('#auto').click();
  await page.waitForTimeout(500);
  await page.locator('#fight').click();
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${OUT}/crowdfight-${w}.jpg`, quality: 85 });
  // (back at the camp: the waystone passed is told there)
  await page.evaluate(() => {
    const g = window.__game;
    g.run.over = true;
    g.goHome();
  });
  await page.waitForTimeout(800);
  await page.locator('#roadStone').waitFor({ state: 'visible', timeout: 20000 }).catch(() => problems.push(`${w}: no waystones card at the camp`));
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/camp-${w}.jpg`, quality: 85 });
  await page.locator('#roadStone .omBack').click().catch(() => undefined);
  await shut(page);
  // (the road page's start from waystone 1: the run as it stood)
  await page.locator('#hmRoad').click();
  await page.waitForTimeout(1600);
  const line = await page.locator('#roadPage .omChoice[data-road="waystone"]').textContent();
  if (!/Your run as it stood/.test(line ?? '')) problems.push(`${w}: the waystone start reads "${line}"`);
  await page.screenshot({ path: `${OUT}/restart-${w}.jpg`, quality: 85 });
  await page.locator('#roadPage .omChoice[data-road="waystone"]').click();
  await page.waitForTimeout(2200);
  if (await page.evaluate(() => !document.getElementById('party')?.hidden)) problems.push(`${w}: a party was asked for`);
  await shut(page);
  const back = await page.evaluate(() => {
    const r = window.__game.run;
    return { leg: r.mode?.leg, stage: r.stage, kinds: r.roster.map((x) => x.kind).sort(), gold: r.gold, relics: r.relics };
  });
  if (back.leg !== 2 || back.stage !== 1 || JSON.stringify(back.kinds) !== JSON.stringify(passed.snap?.kinds) || back.gold !== passed.snap?.gold || JSON.stringify(back.relics) !== JSON.stringify(passed.snap?.relics))
    problems.push(`${w}: the run taken up is ${JSON.stringify(back)}, the snapshot ${JSON.stringify(passed.snap)}`);
  await page.locator('#auto').click().catch(() => undefined);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/resumed-${w}.jpg`, quality: 85 });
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
