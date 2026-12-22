// RAVENS stage 1 shots (docs/notes/ravens-1.md): the words on the screens that show them most, at the three upright phones, on the tools'
// mid-game save with ravens to send:
//   rookery-<w>    the Rookery tab (once Recruit, the Summoning Sanctum): "Send 1 raven", "Send 10 ravens", the ravens held, the odds
//   odds-<w>       the odds sheet: "Raven odds", "A raven", "A lucky raven", "One plea or renewed oath"
//   results-<w>    a ten-raven draw, every card turned: "The ravens return", "Replies received", pleas and renewed oaths
//   pleas-<w>      a hero still to answer, its card on the Hero Field: "Pleas received", "To the Rookery"
//   oaths-<w>      a hero you have, its sheet: its rank by renewed oaths
// It fails on an old word on any of these screens (summoning stone, a hero's shards, the Sanctum, the Recruit tab), a missing new word,
// or a page error. Run after `npm run web`:  node tools/ravens/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, openGame, midSave, toField, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = 'docs/samples/ravens-1';
mkdirSync(OUT, { recursive: true });
const server = serve();
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
const sizes = [[393, 852], [360, 780], [412, 915]];
const problems = [];
const OLD = /summoning stone|\bshards?\b(?! of relic)|Sanctum|Recruit tab|joins your company/i;
const words = (page) => page.evaluate(() => document.body.innerText);
const tab = (name) => `.hmTab:has-text("${name}")`;
const shut = async (page) => {
  for (let quiet = 0, i = 0; quiet < 3 && i < 30; i++) {
    await page.waitForTimeout(400);
    if (!(await page.evaluate(() => document.querySelectorAll('.omVeil:not(#oddsSheet)').length))) quiet++;
    else {
      quiet = 0;
      await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
      await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove()));
    }
  }
};
/** What a screen says against the old words and the new. */
async function check(page, w, what, want) {
  const text = (await words(page)).replace(/relic shards?/gi, '').replace(/Legendary's shards/g, '');
  const old = text.match(OLD);
  if (old) problems.push(`${w} ${what}: still says "${old[0]}" (…${text.slice(Math.max(0, old.index - 40), old.index + 40).replace(/\s+/g, ' ')}…)`);
  for (const re of want) if (!re.test(text)) problems.push(`${w} ${what}: no ${re}`);
}

for (const [w, h] of sizes) {
  const save = { ...midSave(), stones: 40, pulls: 12 };
  const { context, page, errors } = await openGame(browser, port, { width: w, height: h, scale: 2, save });
  await page.addStyleTag({ content: '.toast { display: none !important; }' });
  await shut(page);
  // (the Rookery)
  await page.locator(tab('Rookery')).click();
  await page.waitForTimeout(1500);
  await shut(page);
  await check(page, w, 'the Rookery', [/Rookery/, /Send 1 raven/, /Send 10 ravens/, /40 ravens|ravens/]);
  await page.screenshot({ path: `${OUT}/rookery-${w}.jpg`, quality: 85 });
  // (the odds)
  await page.locator('[aria-label^="Odds"]').first().click().catch(() => problems.push(`${w}: no Odds button`));
  await page.waitForTimeout(800);
  await check(page, w, 'the odds', [/Raven odds/, /A lucky raven/, /One plea or renewed oath/]);
  await page.screenshot({ path: `${OUT}/odds-${w}.jpg`, quality: 85 });
  await page.evaluate(() => document.querySelectorAll('#oddsSheet').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await page.waitForTimeout(500);
  // (a ten-raven draw, every card turned)
  await page.getByText('Send 10 ravens').first().click();
  await page.waitForTimeout(1500);
  for (let i = 0; i < 6; i++) {
    const all = page.getByText(/^(Skip|Flip all|Reveal all)$/).first();
    if (await all.isVisible().catch(() => false)) await all.click().catch(() => undefined);
    await page.waitForTimeout(900);
  }
  // (any new hero's reveal tapped through)
  for (let i = 0; i < 12 && (await page.locator('.tarotReveal, .earnedArrival').count()); i++) {
    await page.mouse.click(w / 2, h / 2);
    await page.waitForTimeout(1200);
  }
  await page.waitForTimeout(1500);
  await check(page, w, 'the results', [/Replies received|ravens return/, /pleas?|renewed oaths?/]);
  await page.screenshot({ path: `${OUT}/results-${w}.jpg`, quality: 85 });
  // (a hero still to answer: its card on the Hero Field)
  await page.evaluate(() => window.__game.home.open());
  await shut(page);
  await toField(page);
  const kind = await page.evaluate(() => {
    const f = window.__game.home.tavern;
    const st = f.statues.find((s) => !s.words.secret && s.words.now > 0) ?? f.statues.find((s) => !s.words.secret);
    if (!st) return null;
    f.openStatue(st.words);
    return st.kind;
  });
  if (!kind) problems.push(`${w}: no hero still to answer`);
  await page.waitForTimeout(800);
  await check(page, w, 'a hero to answer', [/Pleas received \d+\/\d+|No raven has reached/, /To the Rookery/]);
  await page.screenshot({ path: `${OUT}/pleas-${w}.jpg`, quality: 85 });
  await shut(page);
  // (a hero you have: its sheet, its rank by renewed oaths)
  await page.evaluate(() => window.__game.home.openSheet(window.__game.meta.unlocked[0]));
  await page.waitForTimeout(1200);
  await check(page, w, 'a hero you have', [/renewed oaths/]);
  await page.screenshot({ path: `${OUT}/oaths-${w}.jpg`, quality: 85 });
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
