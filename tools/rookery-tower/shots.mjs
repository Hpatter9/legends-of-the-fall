// ROOKERY-TOWER shots (docs/notes/rookery-tower.md): the raven tower's room at the three upright phones, on the tools' mid-game save with
// ravens to send, a draw held at its moments (`__rookery.flight.hold`):
//   rest-<w>      the Rookery's tab: the room at rest, every raven at home
//   seal-<w>      a ten-raven draw: the king's seal pressed on the letter at the desk
//   out-<w>       the ravens swooping over the desk and out through the window
//   away-<w>      the ravens away: a glint over each land on the horizon, the perches empty
//   home-<w>      ravens coming home through the window, the first replies under the room, the sill's raven lost over the Mire
//   done-<w>      the draw told: every raven on its perch with its letter, the reports, the screen back
//   single-<w>    a single raven out, its land named beside its glint
//   token-<w>     a lucky raven home: gold, its token at its feet
// It fails on a raven or a perch off the room, a missing layer, a missing reply or lost line, or a page error.
// Run after `npm run web`:  node tools/rookery-tower/shots.mjs   (SIZES=393x852 for one phone; OUT=<folder>)
import { mkdirSync } from 'node:fs';
import { serve, openGame, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = process.env.OUT ?? 'docs/samples/rookery-tower';
mkdirSync(OUT, { recursive: true });
const server = serve();
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
const name = (shot, w) => `${OUT}/${shot}-${w}.jpg`;
const sizes = (process.env.SIZES ?? '393x852,360x780,412x915').split(',').map((s) => s.split('x').map(Number));
const problems = [];
const tab = (name) => `.hmTab:has-text("${name}")`;
const shut = async (page) => {
  for (let quiet = 0, i = 0; quiet < 3 && i < 30; i++) {
    await page.waitForTimeout(400);
    if (!(await page.evaluate(() => document.querySelectorAll('.omVeil').length))) quiet++;
    else {
      quiet = 0;
      await page.evaluate(() => document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))));
      await page.evaluate(() => document.querySelectorAll('.omVeil').forEach((v) => v.remove()));
    }
  }
};
const hold = (page, ms) => page.evaluate((ms) => window.__rookery.flight.hold(ms), ms);
const plan = (page) => page.evaluate(() => window.__rookery.flight.plan);
const flying = (page) => page.waitForFunction(() => window.__rookery?.flight, {}, { timeout: 20000 });
const text = (page) => page.evaluate(() => document.body.innerText);

/** The room's pieces on the screen: every layer loaded, every raven shown inside the room's box, how many sit and how many fly. */
const room = (page, sel) => page.evaluate((sel) => {
  const box = document.querySelector(sel)?.getBoundingClientRect();
  if (!box) return null;
  const imgs = [...document.querySelectorAll(`${sel} .rtSky, ${sel} .rtHeaven, ${sel} .rtWall, ${sel} .rtFore, ${sel} .rtCagePic`)].map((i) => i.complete && i.naturalWidth > 0);
  // (the ravens are drawn on the room's canvases: the room itself says where each is)
  const r = sel === '.hlRoom' ? window.__hall.room : window.__rookery.flight.room;
  const layer = r.layer.getBoundingClientRect();
  const birds = r.ravens().filter((b) => b.pose !== 'away').map((b) => {
    const cx = layer.x + b.x * layer.width;
    const cy = layer.y + b.y * layer.height;
    return { pose: b.pose, sky: b.sky, cx, cy, off: cx < box.x || cx > box.right || cy < box.y || cy > box.bottom };
  });
  return { imgs, birds, glints: document.querySelectorAll(`${sel} .rtGlint.on`).length, names: [...document.querySelectorAll(`${sel} .rtLandName`)].map((n) => n.textContent) };
}, sel);
function look(w, what, r, want = {}) {
  if (!r) return problems.push(`${w} ${what}: no room`);
  if (r.imgs.length !== 5 || r.imgs.some((ok) => !ok)) problems.push(`${w} ${what}: a layer of the room is missing`);
  const off = r.birds.filter((b) => b.off);
  if (off.length) problems.push(`${w} ${what}: ${off.length} raven(s) off the room (${off.map((b) => b.pose).join(', ')})`);
  for (const [k, n] of Object.entries(want)) {
    const have = k === 'glints' ? r.glints : r.birds.filter((b) => (k === 'sky' ? b.sky : b.pose === k)).length;
    if (typeof n === 'number' ? have !== n : have < n.min) problems.push(`${w} ${what}: ${have} ${k}, wanted ${typeof n === 'number' ? n : `${n.min} or more`}`);
  }
}

for (const [w, h] of sizes) {
  const save = { ...midSave(), stones: 40, pulls: 12 };
  const { context, page, errors } = await openGame(browser, port, { width: w, height: h, scale: 2, save });
  await page.addStyleTag({ content: '.toast { display: none !important; }' });
  await shut(page);
  await page.locator(tab('Rookery')).click();
  await page.waitForTimeout(1800);
  await shut(page);
  look(w, 'at rest', await room(page, '.hlRoom'), { perch: 11 });
  await page.screenshot({ path: name('rest', w), quality: 85 });

  // (a ten-raven draw, the sill's raven lost over the Mire)
  await page.evaluate(() => { window.__rookery.forceLost = 'swamp'; });
  await page.getByText('Send 10 ravens').first().click();
  await flying(page);
  await hold(page, 520);
  await page.waitForTimeout(700);
  if (!/seal is pressed/.test(await text(page))) problems.push(`${w}: no "seal is pressed"`);
  look(w, 'the seal', await room(page, '.rkRoomBox'), { perch: 11 });
  await page.screenshot({ path: name('seal', w), quality: 85 });
  const p10 = await plan(page);
  await hold(page, p10.ravens[4].outAt + 420);
  await page.waitForTimeout(300);
  look(w, 'the ravens out', await room(page, '.rkRoomBox'));
  await page.screenshot({ path: name('out', w), quality: 85 });
  const lastOut = p10.ravens.reduce((a, r) => Math.max(a, r.outAt), 0) + 1150;
  await hold(page, lastOut);
  await page.waitForTimeout(600);
  if (!/The ravens fly/.test(await text(page))) problems.push(`${w}: no "The ravens fly"`);
  look(w, 'the ravens away', await room(page, '.rkRoomBox'), { perch: 0, glints: { min: 2 } });
  await page.screenshot({ path: name('away', w), quality: 85 });
  const homes = p10.ravens.filter((r) => r.idx >= 0).map((r) => r.homeAt).sort((a, b) => a - b);
  await hold(page, homes[3] + 500);
  await page.waitForTimeout(1100);
  const t = await text(page);
  if (!/The ravens return/.test(t)) problems.push(`${w}: no "The ravens return"`);
  look(w, 'the ravens home', await room(page, '.rkRoomBox'), { home: { min: 4 } });
  if (!(await page.locator('.rkLine').count())) problems.push(`${w}: no reply in a hero's words`);
  await page.screenshot({ path: name('home', w), quality: 85 });
  await hold(page, null);
  await page.evaluate(() => window.__rookery.flight.skip());
  await page.waitForFunction(() => !document.getElementById('gacha').classList.contains('flipStage') && !document.querySelector('.earnedArrival'), {}, { timeout: 60000 }).catch(() => problems.push(`${w}: the draw never ended`));
  await page.waitForTimeout(500);
  if (!/lost over the Mire/.test(await text(page))) problems.push(`${w}: no lost line`);
  look(w, 'the draw told', await room(page, '.rkRoomBox'), { home: 10, perch: 0 });
  await page.screenshot({ path: name('done', w), quality: 85 });

  // (a single raven: its land named beside its glint; forced lucky, so its hero answers)
  await page.evaluate(() => { window.__rookery.forceLost = null; window.__forceLucky = true; });
  await page.getByText('Send 1 raven').first().click();
  await flying(page);
  const p1 = await plan(page);
  await hold(page, p1.ravens[0].outAt + 1150);
  await page.waitForTimeout(600);
  const one = await room(page, '.rkRoomBox');
  look(w, 'a single away', one, { perch: 10, glints: 1 });
  if (one && one.names.length !== 1) problems.push(`${w}: a single raven's land is not named (${one.names.join(', ')})`);
  await page.screenshot({ path: name('single', w), quality: 85 });
  await hold(page, p1.ravens[0].homeAt + 200);
  await page.waitForTimeout(1100);
  look(w, 'a single home', await room(page, '.rkRoomBox'), { home: 1, perch: 10 });
  await page.screenshot({ path: name('token', w), quality: 85 });
  for (const e of errors) problems.push(`${w}: page error: ${e}`);
  await context.close();
}
await browser.close();
server.close();
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`ROOKERY-TOWER: shots in ${OUT}, nothing wrong`);
