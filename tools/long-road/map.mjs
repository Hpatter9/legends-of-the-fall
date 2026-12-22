// LONG-ROAD 2 shots (docs/notes/long-road-2.md): the road page's map at the three upright phones, on the tools' mid-game save
// (`tools/hero-field/lib.mjs` `midSave`) with the road open (15 army stars):
//   map-new-<w>       nothing walked yet: the road from its foot, waystone 1 beckoning, the fog past stretch 3;
//   map-mid-<w>       two waystones claimed, best stage 27: the road walked inked, waystones 1 and 2 lit, "Start" after waystone 2;
//   map-far-<w>       seven claimed, best stage 79, a run under way at stage 74: "You" on it, the road below and ahead;
//   map-zoom-<w>      the mid save pinched in (two fingers) on a stretch's army and its boss;
//   map-pick-<w>      waystone 1 tapped: ringed, its line under the map, the choice "Start from stage 11";
//   map-boss-<w>      a mid-boss's dagger tapped: its line;
//   map-prize-<w>     waystone 4 tapped: its prize, the Hymn of the Long Dawn, in its line and lettered under it.
// It also starts the road from the waystone picked and checks the run is on stretch 2 with waystone 1's gold, that a pan moves the map,
// that the page never scrolls, and that the map draws at rest (the waystones breathe) only as fast as its frame cap.
// Run after `npm run web`:  node tools/long-road/map.mjs   (fails on a page error or a check that does not hold)
import { mkdirSync } from 'node:fs';
import { serve, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = 'docs/samples/long-road-2';
mkdirSync(OUT, { recursive: true });
const server = serve();
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
// (`--sizes 393`: one phone alone)
const only = process.argv.includes('--sizes') ? process.argv[process.argv.indexOf('--sizes') + 1].split(',').map(Number) : null;
const sizes = [[393, 852], [360, 780], [412, 915]].filter(([w]) => !only || only.includes(w));
const problems = [];
const met = { waves: 15, best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } };

function save(road) {
  const s = midSave();
  const ids = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'];
  s.armies = Object.fromEntries(ids.slice(0, 5).map((id) => [id, { ...met }]));
  s.armySeen = ids;
  // (`filmed`: the road's film has had its one turn (FILM-WIRE-2). It plays before the War Council at a save's first set-out, and the Council
  //  then came up after this tool had given up waiting and gone on to the camp)
  s.longRoad = { told: true, filmed: true, ...road };
  return s;
}

async function open(width, height, meta, slot) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([meta, slot]) => {
    if (sessionStorage.getItem('lr-set')) return;
    sessionStorage.setItem('lr-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(meta));
    if (slot) localStorage.setItem('legends.road', JSON.stringify(slot));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, music: 0, effects: 0, quips: false }));
  }, [meta, slot]);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
  await page.waitForTimeout(2500);
  await shut(page);
  return { context, page, errors };
}
const shut = async (page) => {
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove()));
  await page.waitForTimeout(300);
};
/** The road page opened from the Overlook's signpost, its map drawn with its pictures in. */
async function roadPage(page, w) {
  // (the camp's cards first, each closed in its turn: the owed notices, then any word of advice, which waits behind them)
  for (let quiet = 0, i = 0; quiet < 3 && i < 30; i++) {
    await page.waitForTimeout(500);
    const up = await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').length);
    if (!up) quiet++;
    else {
      quiet = 0;
      await shut(page);
    }
  }
  await page.locator('#hmRoad').click();
  await page.waitForTimeout(1600);
  if (!(await page.locator('#roadPage .roadMap canvas').count())) problems.push(`${w}: the road page's map did not come up`);
  const box = await page.locator('#roadPage .roadMap').boundingBox();
  if (!box || box.height < 150) problems.push(`${w}: the map is ${box?.height ?? 0} px tall`);
  const scrolls = await page.evaluate(() => {
    const b = document.querySelector('#roadPage .omBody');
    return b ? b.scrollHeight - b.clientHeight : 0;
  });
  if (scrolls > 1) problems.push(`${w}: the road page scrolls by ${scrolls} px`);
  return box;
}
/** A tap on a stage's mark, through the map's own reading of the view. */
async function tapStage(page, stage) {
  const box = await page.locator('#roadPage .roadMap').boundingBox();
  const at = await page.evaluate((st) => window.__roadMap.stageOnScreen(st), stage);
  // (a waystone's seal stands a little above its stage point)
  await page.touchscreen.tap(box.x + at[0], box.y + at[1] - 6);
  await page.waitForTimeout(400);
}
/** Bring a stage into the view (the tools' camera), at the map's opening zoom. */
async function lookAt(page, stage) {
  await page.evaluate((st) => {
    const m = window.__roadMap;
    m.view('home');
    const [x, y] = m.stageOnScreen(st);
    const c = m.cam;
    m.view({ x: c.x, y: c.y + (y - m.vh / 2) / c.s, s: c.s });
    void x;
  }, stage);
  await page.waitForTimeout(200);
}

for (const [w, h] of sizes) {
  {
    const { context, page, errors } = await open(w, h, save({ best: 0, paid: 0 }));
    await roadPage(page, w);
    await page.screenshot({ path: `${OUT}/map-new-${w}.jpg`, quality: 85 });
    problems.push(...errors.map((e) => `${w} new: ${e}`));
    await context.close();
  }
  {
    const { context, page, errors } = await open(w, h, save({ best: 27, paid: 2 }));
    await roadPage(page, w);
    await page.screenshot({ path: `${OUT}/map-mid-${w}.jpg`, quality: 85 });
    // a pan with a finger moves the map
    const before = await page.evaluate(() => ({ ...window.__roadMap.cam }));
    const box = await page.locator('#roadPage .roadMap').boundingBox();
    await page.evaluate(([x, y]) => {
      const c = document.querySelector('#roadPage .roadMapCanvas');
      const ev = (type, yy) => c.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: yy, bubbles: true, pointerType: 'touch' }));
      ev('pointerdown', y);
      for (let i = 1; i <= 8; i++) ev('pointermove', y + i * 20);
      ev('pointerup', y + 160);
    }, [box.x + box.width / 2, box.y + box.height / 3]);
    const after = await page.evaluate(() => ({ ...window.__roadMap.cam }));
    if (!(after.y < before.y - 50)) problems.push(`${w}: a pan did not move the map (${before.y} → ${after.y})`);
    // a pinch zooms in on a stretch's army
    await page.evaluate(([x, y]) => {
      const c = document.querySelector('#roadPage .roadMapCanvas');
      const ev = (type, id, xx) => c.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: xx, clientY: y, bubbles: true, pointerType: 'touch' }));
      ev('pointerdown', 1, x - 30);
      ev('pointerdown', 2, x + 30);
      for (let i = 1; i <= 8; i++) {
        ev('pointermove', 1, x - 30 - i * 10);
        ev('pointermove', 2, x + 30 + i * 10);
      }
      ev('pointerup', 1, x - 110);
      ev('pointerup', 2, x + 110);
    }, [box.x + box.width / 2, box.y + box.height / 2]);
    const zoomed = await page.evaluate(() => window.__roadMap.cam.s);
    if (!(zoomed > after.s * 1.5)) problems.push(`${w}: a pinch did not zoom (${after.s} → ${zoomed})`);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/map-zoom-${w}.jpg`, quality: 85 });
    // waystone 1 tapped: ringed, its line, the choice from it
    await lookAt(page, 10);
    await tapStage(page, 10);
    const line = await page.locator('#roadPage .roadMapLine').textContent();
    if (!/Waystone 1 · lit · start from stage 11/.test(line ?? '')) problems.push(`${w}: waystone 1's line is "${line}"`);
    if (!(await page.locator('#roadPage .omChoice', { hasText: 'Start from stage 11' }).count())) problems.push(`${w}: no "Start from stage 11" after picking waystone 1`);
    await page.screenshot({ path: `${OUT}/map-pick-${w}.jpg`, quality: 85 });
    // a mid-boss tapped
    await lookAt(page, 15);
    await tapStage(page, 15);
    const bl = await page.locator('#roadPage .roadMapLine').textContent();
    if (!/Stage 15 · .*mid-boss/.test(bl ?? '')) problems.push(`${w}: stage 15's line is "${bl}"`);
    await page.screenshot({ path: `${OUT}/map-boss-${w}.jpg`, quality: 85 });
    // a prize waystone tapped (LONG-ROAD 2: the Hymn of the Long Dawn at waystone 4)
    await lookAt(page, 40);
    await tapStage(page, 40);
    const pl = await page.locator('#roadPage .roadMapLine').textContent();
    if (!/Waystone 4 · stage 40 .*The Hymn of the Long Dawn \(book\)/.test(pl ?? '')) problems.push(`${w}: waystone 4's line is "${pl}"`);
    await page.screenshot({ path: `${OUT}/map-prize-${w}.jpg`, quality: 85 });
    // the frame cap at rest: about 30 a second (the waystones breathe), never the screen's own rate
    const f0 = await page.evaluate(() => window.__roadMap.frames);
    await page.waitForTimeout(2000);
    const f1 = await page.evaluate(() => window.__roadMap.frames);
    const fps = (f1 - f0) / 2;
    if (fps > 34) problems.push(`${w}: the map draws ${fps} frames a second at rest`);
    if (w === 393) console.log(`map at rest: ${fps} frames a second`);
    // set out from the waystone picked: stretch 2 with waystone 1's gold
    await lookAt(page, 10);
    await tapStage(page, 10);
    await page.locator('#roadPage .omChoice', { hasText: 'Start from stage 11' }).click();
    await page.waitForTimeout(900);
    await page.evaluate(() => {
      const go = [...document.querySelectorAll('#party button')].find((b) => /march|battle|go|start/i.test(b.textContent ?? '') && !b.disabled);
      go?.click();
    });
    await page.waitForTimeout(2500);
    const mode = await page.evaluate(() => window.__game.run?.mode);
    const gold = await page.evaluate(() => window.__game.run?.gold);
    if (mode?.kind !== 'road' || mode.leg !== 2 || mode.from !== 1) problems.push(`${w}: the start from waystone 1 is ${JSON.stringify(mode)}`);
    if (!(gold >= 655)) problems.push(`${w}: the start's gold is ${gold}, not waystone 1's budget`);
    problems.push(...errors.map((e) => `${w} mid: ${e}`));
    await context.close();
  }
  {
    const { context, page, errors } = await open(w, h, save({ best: 79, paid: 7 }));
    // (a run under way at stage 74: set out from waystone 7, four stages in, saved in the road's slot as the game saves it)
    await roadPage(page, w);
    await page.locator('#roadPage .omChoice', { hasText: 'Start from stage 71' }).click();
    await page.waitForTimeout(900);
    await page.evaluate(() => {
      const go = [...document.querySelectorAll('#party button')].find((b) => /march|battle|go|start/i.test(b.textContent ?? '') && !b.disabled);
      go?.click();
    });
    await page.waitForTimeout(2500);
    await page.evaluate(() => {
      const g = window.__game;
      g.run.stage = 4;
      g.run.best = 4;
      localStorage.setItem('legends.road', JSON.stringify(g.run));
      g.goHome();
    });
    await page.waitForTimeout(1500);
    await shut(page);
    await roadPage(page, w);
    await page.screenshot({ path: `${OUT}/map-far-${w}.jpg`, quality: 85 });
    problems.push(...errors.map((e) => `${w} far: ${e}`));
    await context.close();
  }
}
await browser.close();
server.close();
if (problems.length) {
  console.log(problems.join('\n'));
  process.exit(1);
}
console.log(`shots written to ${OUT}`);
