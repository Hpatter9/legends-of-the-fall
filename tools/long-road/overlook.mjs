// LONG-ROAD 3 shots (docs/notes/long-road-3.md): the Battle Overlook at its most crowded, at the three upright phones, on the tools' mid-game
// save (`tools/hero-field/lib.mjs` `midSave`) with 15 army stars: the Long Road's signpost, the party round the campfire, the Trial and the
// Daily, the enemy's plate, and under the painting the next army's line, the call to raise a building, a tracked quest and Choose your
// battle, all at once:
//   overlook-<w>
// It fails unless every one of them is on the screen whole, above the tabs, and none of the pieces over the painting covers another or is
// covered by the bar under it.
// Run after `npm run web`:  node tools/long-road/overlook.mjs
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
  s.longRoad = { best: 27, paid: 2, told: true };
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
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.querySelectorAll('.omVeil').forEach((v) => v.remove()));
  // (the next army's line shows on a first look at a new army: asked for again; a quest tracked)
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) if (/announce/i.test(k)) localStorage.removeItem(k);
    const g = window.__game;
    const q = g.meta.quests;
    if (q && !q.tracked && q.active?.length) q.tracked = q.active[0].id;
    g.home.refresh?.();
  });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelectorAll('.omVeil, .toast, #dispatch, .hmDispatch').forEach((v) => v.remove()));
  await page.screenshot({ path: `${OUT}/overlook-${w}.jpg`, quality: 85 });
  const boxes = await page.evaluate(() => {
    const box = (sel) => {
      const e = document.querySelector(sel);
      if (!e || e.hidden || !e.offsetParent) return null;
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    return {
      tabs: box('#hmTabs'),
      bar: box('.hm-battle .hmFront'),
      battle: box('#hmBattle'),
      gate: box('.hmGateCall'),
      quest: box('#hmQuest'),
      banner: box('.hmBanner'),
      road: box('#hmRoad'),
      roadTag: box('#hmRoad .cpTag'),
      trial: box('#hmTrial'),
      daily: box('#hmDaily'),
      plate: box('.cpPlate'),
    };
  });
  const need = ['battle', 'gate', 'quest', 'road', 'trial', 'daily', 'plate'];
  for (const k of need) if (!boxes[k]) problems.push(`${w}: ${k} is not on the screen`);
  const tabsTop = boxes.tabs ? boxes.tabs.y : h;
  for (const k of ['battle', 'gate', 'quest', 'banner']) {
    const b = boxes[k];
    if (b && (b.y < 0 || b.y + b.h > tabsTop + 0.5)) problems.push(`${w}: ${k} runs under the tabs (${Math.round(b.y + b.h)} > ${Math.round(tabsTop)})`);
  }
  // (the pieces over the painting stand clear of each other and of the bar)
  const over = (a, b) => a && b && a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1;
  const scene = ['roadTag', 'trial', 'daily', 'plate'];
  for (let i = 0; i < scene.length; i++) {
    for (let j = i + 1; j < scene.length; j++) if (over(boxes[scene[i]], boxes[scene[j]])) problems.push(`${w}: ${scene[i]} overlaps ${scene[j]}`);
    if (over(boxes[scene[i]], boxes.bar)) problems.push(`${w}: ${scene[i]} is under the bar`);
  }
  console.log(`${w}x${h}: bar ${Math.round(boxes.bar?.h ?? 0)} px, Choose your battle ${Math.round(boxes.battle?.y ?? 0)} to ${Math.round((boxes.battle?.y ?? 0) + (boxes.battle?.h ?? 0))}, tabs at ${Math.round(tabsTop)}`);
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
