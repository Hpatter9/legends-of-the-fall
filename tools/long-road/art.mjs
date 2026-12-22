// LONG-ROAD-ART shots (docs/notes/long-road-art.md): the owner's paintings for the Long Road where no other tool reaches them, at the three
// upright phones, on the tools' mid-game save with the road walked to stage 59 and three of its achievements earned (two claimed):
//   achievements-<w>   the Achievements page at the road's five: the painted road medal, lit on the three earned, dim on the two to come
//   sign-<w>           the Battle Overlook's signpost close up (the painting in place of the pixel sign)
// It fails unless the road's medals wear ui/long-road/achievement-medal.webp, the signpost is the painting and has loaded, and no page
// error. The road map, its medals and the waystone's moment are tools/long-road/map.mjs and prizes.mjs; Gravesong's glow is relic.mjs.
// Run after `npm run web`:  node tools/long-road/art.mjs
import { mkdirSync } from 'node:fs';
import { serve, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = 'docs/samples/long-road-art';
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
  s.longRoad = { best: 59, paid: 5, told: true };
  s.achievements = [...(s.achievements ?? []), 'road20', 'road30', 'road50'];
  s.claimed = [...(s.claimed ?? []), 'road20', 'road30'];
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
    if (sessionStorage.getItem('lra-set')) return;
    sessionStorage.setItem('lra-set', '1');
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
  // (the signpost on the Overlook)
  await page.waitForTimeout(800);
  const sign = await page.evaluate(() => {
    const im = document.querySelector('#hmRoad .cpRoadSign');
    return im ? { src: im.getAttribute('src') ?? '', ok: im.complete && im.naturalWidth > 0, painted: im.classList.contains('painted') } : null;
  });
  if (!sign || !/ui\/long-road\/signpost\.webp$/.test(sign.src) || !sign.ok || !sign.painted) problems.push(`${w}: the signpost is ${JSON.stringify(sign)}`);
  const slot = await page.locator('#hmRoad').boundingBox();
  if (slot) {
    const pad = 40;
    const x = Math.max(0, slot.x - pad), y = Math.max(0, slot.y - 90);
    await page.screenshot({ path: `${OUT}/sign-${w}.jpg`, quality: 88, clip: { x, y, width: Math.min(w - x, slot.width + 2 * pad), height: Math.min(h - y, slot.height + 130) } });
  } else problems.push(`${w}: no Long Road slot on the Overlook`);
  // (the Achievements page at the road's five)
  await page.locator('#hmTrophy').click();
  await page.waitForTimeout(1800);
  const medals = await page.evaluate(() =>
    [...document.querySelectorAll('.brow.ach')].filter((r) => /of the Long Road/.test(r.textContent ?? '')).map((r) => {
      const i = r.querySelector('.achMedal');
      return { lit: i?.classList.contains('lit'), url: i ? getComputedStyle(i).getPropertyValue('--medal') : '' };
    }),
  );
  if (medals.length < 5 || medals.some((m) => !/ui\/long-road\/achievement-medal\.webp/.test(m.url))) problems.push(`${w}: the road's medals are ${JSON.stringify(medals)}`);
  if (medals.filter((m) => m.lit).length !== 3) problems.push(`${w}: ${medals.filter((m) => m.lit).length} road medals lit, not 3`);
  await page.evaluate(() => {
    const r = [...document.querySelectorAll('.brow.ach')].find((x) => /Long Road/.test(x.textContent ?? ''));
    r?.scrollIntoView({ block: 'start' });
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/achievements-${w}.jpg`, quality: 85 });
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
