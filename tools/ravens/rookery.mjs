// RAVENS stage 2 shots (docs/notes/ravens-2.md): the Rookery's flight at the three upright phones, on the tools' mid-game save with
// ravens to send, the flight held at its moments (`__rookery.flight.hold`):
//   seal-<w>      a ten-raven draw: the king's seal pressed into wax at the keep
//   out-<w>       the ravens out over the war table's map to their heroes' lands
//   reports-<w>   ravens home and on the way, the reports with the heroes' replies, and a raven lost over a land (named by the tools'
//                 `forceLost`: words only, as every lost raven is)
//   token-<w>     a lucky raven: the hero's raven home with its token
//   arrival-<w>   its arrival: the token and its reply at the top, the hero walking in by the campfire
//   arrived-<w>   the arrival in full: "Your plea is answered", its name
//   done-<w>      the draw ended: the map, the reports and the screen back
//   STARFALL=1: the same with Starfall bought and worn (its stars on the seal, the ravens and the replies, its burst on the arrival),
//                 each shot named <shot>-starfall-<w>; it fails if Starfall's look is not on the flight.
// It fails on an old word (summoning stone, a hero's shards, the Sanctum), a missing reply line or lost line, or a page error.
// Run after `npm run web`:  node tools/ravens/rookery.mjs
import { mkdirSync } from 'node:fs';
import { serve, openGame, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = process.env.OUT ?? 'docs/samples/ravens-2';
mkdirSync(OUT, { recursive: true });
const server = serve();
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
const STAR = !!process.env.STARFALL;
const name = (shot, w) => `${OUT}/${shot}${STAR ? '-starfall' : ''}-${w}.jpg`;
const sizes = (process.env.SIZES ?? '393x852,360x780,412x915').split(',').map((s) => s.split('x').map(Number));
const problems = [];
const OLD = /summoning stone|\bshards?\b|Sanctum|Recruit tab|joins your company/i;
const tab = (name) => `.hmTab:has-text("${name}")`;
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
async function check(page, w, what, want) {
  const text = (await page.evaluate(() => document.body.innerText)).replace(/relic shards?/gi, '');
  const old = text.match(OLD);
  if (old) problems.push(`${w} ${what}: still says "${old[0]}" (…${text.slice(Math.max(0, old.index - 40), old.index + 40).replace(/\s+/g, ' ')}…)`);
  for (const re of want) if (!re.test(text)) problems.push(`${w} ${what}: no ${re}`);
}
const hold = (page, ms) => page.evaluate((ms) => window.__rookery.flight.hold(ms), ms);
const plan = (page) => page.evaluate(() => window.__rookery.flight.plan);
const flying = (page) => page.waitForFunction(() => window.__rookery?.flight, {}, { timeout: 20000 });

for (const [w, h] of sizes) {
  const save = { ...midSave(), stones: 40, pulls: 12 };
  const { context, page, errors } = await openGame(browser, port, { width: w, height: h, scale: 2, save });
  if (STAR) {
    // (Starfall bought and chosen: the page is loaded again to read them)
    await page.evaluate(() => {
      localStorage.setItem('legends.purchases', JSON.stringify({ entitlements: ['starfall_summons'] }));
      localStorage.setItem('legends.settings', JSON.stringify({ ...JSON.parse(localStorage.getItem('legends.settings') ?? '{}'), starfall: true }));
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
    await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
  }
  await page.addStyleTag({ content: '.toast { display: none !important; }' });
  await shut(page);
  await page.locator(tab('Rookery')).click();
  await page.waitForTimeout(1500);
  await shut(page);
  // (a ten-raven draw, one lost over the Mire)
  await page.evaluate(() => { window.__rookery.forceLost = 'swamp'; });
  await page.getByText('Send 10 ravens').first().click();
  await flying(page);
  await hold(page, 520);
  // (Starfall's burst goes off as the seal is pressed, and is gone in under a second: it is looked for, and photographed, at once)
  await page.waitForTimeout(STAR ? 200 : 700);
  await check(page, w, 'the seal', [/seal is pressed/]);
  if (STAR !== (await page.locator('.rkFlight.starfall').count() > 0)) problems.push(`${w}: Starfall ${STAR ? 'not ' : ''}worn on the flight`);
  if (STAR && !(await page.locator('.rkSeal .sfBurst').count())) problems.push(`${w}: no Starfall burst on the seal`);
  await page.screenshot({ path: name('seal', w), quality: 85 });
  const p10 = await plan(page);
  const out = p10.ravens.reduce((a, r) => Math.max(a, r.outAt), 0) + 600;
  await hold(page, out);
  await page.waitForTimeout(500);
  await check(page, w, 'the ravens out', [/The ravens fly/]);
  await page.screenshot({ path: name('out', w), quality: 85 });
  const homes = p10.ravens.filter((r) => r.idx >= 0).map((r) => r.homeAt).sort((a, b) => a - b);
  // (RAVENS 2c: the map fills the stage until the first reply lands, then eases to its place over the reports: caught mid-ease)
  const tall = await page.evaluate(() => document.querySelector('.rkRoomBox').getBoundingClientRect().height);
  await hold(page, homes[0] + 20);
  await page.waitForTimeout(380);
  await page.screenshot({ path: name('easing', w), quality: 85 });
  await page.waitForTimeout(900);
  const short = await page.evaluate(() => document.querySelector('.rkRoomBox').getBoundingClientRect().height);
  if (!(tall > short * 1.3)) problems.push(`${w}: the map did not fill the stage before the replies (${Math.round(tall)} then ${Math.round(short)} px)`);
  const room = await page.evaluate(() => { const b = document.querySelector('.rkRoomBox').getBoundingClientRect(); const f = document.getElementById('flipFoot').getBoundingClientRect(); return f.top - b.bottom; });
  if (room < 0) problems.push(`${w}: the map overlaps Skip`);
  await hold(page, Math.max(p10.lost.at + 60, homes[6] + 120));
  await page.waitForTimeout(800);
  await check(page, w, 'the reports', [/The ravens return/, /One raven was lost over the Mire/, /“|”|\w{6,}.*\./, /plea|renewed oath/]);
  const lines = await page.locator('.rkLine').count();
  if (!lines) problems.push(`${w}: no reply line in the reports`);
  await page.screenshot({ path: name('reports', w), quality: 85 });
  await page.evaluate(() => { window.__rookery.flight.hold(null); window.__rookery.flight.skip(); });
  for (let i = 0; i < 20 && (await page.locator('.earnedArrival').count()); i++) {
    await page.mouse.click(w / 2, h / 2);
    await page.waitForTimeout(900);
  }
  await page.waitForFunction(() => !document.getElementById('gacha').classList.contains('flipStage'), {}, { timeout: 30000 }).catch(() => problems.push(`${w}: the ten-raven draw never let go`));
  await page.waitForTimeout(600);
  await check(page, w, 'the draw ended', [/ravens returned/, /The ravens return/]);
  await page.screenshot({ path: name('done', w), quality: 85 });
  // (a lucky raven: a whole hero answers; its raven home with its token, then its arrival)
  await page.evaluate(() => { window.__rookery.forceLost = null; window.__forceLucky = true; });
  await page.getByText('Send 1 raven').first().click();
  await flying(page);
  const p1 = await plan(page);
  await hold(page, p1.ravens[0].homeAt - 330);
  await page.waitForTimeout(600);
  // (the ravens are drawn on the room's canvases: the room says who brings a token, and where it is)
  if (!(await page.evaluate(() => window.__rookery.flight.room.birds.some((b) => b.token >= 0 && b.at.pose !== 'away')))) problems.push(`${w}: no token raven on the way home`);
  await page.screenshot({ path: name('token', w), quality: 85 });
  await page.evaluate(() => { window.__forceLucky = false; window.__rookery.flight.hold(null); });
  await page.waitForSelector('.earnedArrival', { timeout: 15000 }).catch(() => problems.push(`${w}: no arrival`));
  await page.waitForTimeout(1500);
  await check(page, w, 'the arrival', [/raven returns/i, /rides for the keep/]);
  await page.screenshot({ path: name('arrival', w), quality: 85 });
  await page.waitForTimeout(2600);
  await check(page, w, 'the arrival in full', [/A lucky raven|Your plea is answered/i, /Answers your call/i]);
  await page.screenshot({ path: name('arrived', w), quality: 85 });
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
