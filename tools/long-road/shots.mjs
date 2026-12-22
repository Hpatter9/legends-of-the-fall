// LONG-ROAD shots (docs/notes/long-road-1.md): the Long Road's slice 1 at the three upright phones, on the tools' mid-game save
// (`tools/hero-field/lib.mjs` `midSave`):
//   overlook-shut-<w>    the Overlook with the road's signpost shut (3 army stars of the 15 it needs);
//   overlook-open-<w>    the same with 15 stars (five armies' Normal): the signpost lit, "Not walked yet";
//   road-page-<w>        the road page (two waystones claimed, best stage 27): the ways on, the waystones near;
//   stage-<w>            a stage: the road's first fight, its deploy (stretch 3's army, the gold of a restart from waystone 2);
//   waystone-<w>         waystone 3 passed: the checkpoint banner over stretch 4's first board (LONG-ROAD 5: no card);
//   loss-<w>             the loss card's two ways back;
//   restart-<w>          a restart from the waystone: the fresh warband's muster, its gold budget on the bench bar.
// Run after `npm run web`:  node tools/long-road/shots.mjs   (fails on a page error or a screen that did not come up)
import { mkdirSync } from 'node:fs';
import { serve, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = 'docs/samples/long-road-1';
mkdirSync(OUT, { recursive: true });
const server = serve();
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
const sizes = [[393, 852], [360, 780], [412, 915]];
const problems = [];
const met = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } };

/** The mid-game save, with `stars` army stars won (three a Normal army) and the road as given. */
function save(stars, road) {
  const s = midSave();
  const ids = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'];
  s.armies = Object.fromEntries(ids.slice(0, Math.ceil(stars / 3)).map((id) => [id, { ...met }]));
  s.armySeen = ids;
  if (road) s.longRoad = road;
  return s;
}

async function open(width, height, meta) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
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
  }, meta);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
  await page.waitForTimeout(2500);
  await shut(page);
  return { context, page, errors };
}
/** Close every card up (an unlock notice, a coach card), until none has come up for a moment: a tip waits for a clear screen (LONG-ROAD 3),
 *  so it comes up after the cards before it are closed. */
const shut = async (page) => {
  for (let quiet = 0, i = 0; quiet < 3 && i < 30; i++) {
    await page.waitForTimeout(400);
    if (!(await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').length))) quiet++;
    else {
      quiet = 0;
      await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
      await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove()));
    }
  }
};
const need = async (page, sel, what) => {
  if (!(await page.locator(sel).count())) problems.push(`${what}: ${sel} did not come up`);
};

for (const [w, h] of sizes) {
  // 1, 2: the Overlook's signpost, shut and open
  {
    const { context, page, errors } = await open(w, h, save(3));
    await need(page, '.cpRoadSlot.shut #hmRoad', `overlook shut ${w}`);
    await page.screenshot({ path: `${OUT}/overlook-shut-${w}.jpg`, quality: 85 });
    problems.push(...errors.map((e) => `${w} shut: ${e}`));
    await context.close();
  }
  const { context, page, errors } = await open(w, h, save(15, { best: 27, paid: 2, told: true }));
  await need(page, '.cpRoadSlot:not(.shut) #hmRoad', `overlook open ${w}`);
  await page.screenshot({ path: `${OUT}/overlook-open-${w}.jpg`, quality: 85 });
  // 3: the road page, opened by a tap on the signpost
  await page.locator('#hmRoad').click();
  await page.waitForTimeout(700);
  await need(page, '#roadPage', `road page ${w}`);
  await page.screenshot({ path: `${OUT}/road-page-${w}.jpg`, quality: 85 });
  // 7: a restart from the waystone: the party's screen, then the fresh warband's muster with its gold
  await page.locator('#roadPage .omChoice', { hasText: 'Start from stage 21' }).click();
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    const go = [...document.querySelectorAll('#party button')].find((b) => /march|battle|go|start/i.test(b.textContent ?? '') && !b.disabled);
    go?.click();
  });
  await page.waitForTimeout(2500);
  await shut(page);
  const gold = await page.evaluate(() => window.__game.run?.gold);
  const mode = await page.evaluate(() => window.__game.run?.mode);
  if (mode?.kind !== 'road' || mode.leg !== 3) problems.push(`${w}: the restart is not on stretch 3 (${JSON.stringify(mode)})`);
  if (!(gold >= 1845)) problems.push(`${w}: the restart's gold is ${gold}, not the waystone's budget`);
  await page.screenshot({ path: `${OUT}/restart-${w}.jpg`, quality: 85 });
  // 4: a stage: the warband hired with the budget (the Auto hire and merge the bot uses), then the deploy with the stretch's army ahead
  for (let i = 0; i < 12; i++) {
    const hire = page.locator('button:visible', { hasText: /^\s*Hire/ }).first();
    if (!(await hire.count()) || (await hire.isDisabled())) break;
    await hire.click();
    await page.waitForTimeout(150);
  }
  await page.locator('button:visible', { hasText: /^\s*Auto\s*$/ }).first().click().catch(() => {});
  await page.waitForTimeout(1500);
  await shut(page);
  await page.evaluate(() => document.querySelectorAll('.toast, .toasts > *').forEach((t) => t.remove()));
  await page.screenshot({ path: `${OUT}/stage-${w}.jpg`, quality: 85 });
  // 5: waystone 3 passed (LONG-ROAD 5: no card): the run walked on to stretch 4, the checkpoint banner over its first board
  await page.evaluate(() => {
    const g = window.__game;
    const run = g.run;
    run.mode = { kind: 'road', leg: 4, from: 2 };
    delete run.area;
    run.stage = 1;
    run.cleared = false;
    run.over = false;
    g.roadPay = { n: 3, reward: { stones: 12, crowns: 455, shards: 0, tomes: 1 }, paid: true };
    g.afterResult();
  });
  await page.waitForTimeout(800);
  await need(page, '#roadCheckpoint', `checkpoint banner ${w}`);
  await page.screenshot({ path: `${OUT}/waystone-${w}.jpg`, quality: 85 });
  await shut(page);
  // 6: the loss card
  await page.evaluate(() => {
    const g = window.__game;
    g.run.mode = { kind: 'road', leg: 3, from: 2 };
    g.run.stage = 7;
    g.run.cleared = false;
    g.run.over = true;
    g.roadEnd();
  });
  await page.waitForTimeout(800);
  await need(page, '#roadLoss [data-road="waystone"]', `loss card restart ${w}`);
  await need(page, '#roadLoss [data-road="beginning"]', `loss card beginning ${w}`);
  await page.screenshot({ path: `${OUT}/loss-${w}.jpg`, quality: 85 });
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
