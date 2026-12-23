// ONE-FIGURE (docs/notes/one-figure.md): Soraya as the owner met her: a lucky raven brings her, she walks in; then the Heroes field with the three mended
// heroes in front.   npm run web && node tools/one-figure/shots.mjs [DIR]     (the attacks: node tools/fix-runs/swings.mjs --only inquisitor,seaReaver,nightstalker)
import { mkdirSync } from 'node:fs';
import { serve, openGame, midSave, toField, heroKinds, playwright, chromiumPath } from '../hero-field/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const OUT = process.argv[2] ?? 'docs/samples/one-figure';
mkdirSync(OUT, { recursive: true });
const server = serve();
await new Promise((r) => server.once('listening', r));
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
const faults = [];
for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  for (const show of ['raven', 'field']) {
    const mid = midSave();
    const owned = show === 'raven' ? heroKinds().filter((k) => k !== 'inquisitor') : ['inquisitor', 'seaReaver', 'nightstalker', 'knight', 'archer'];
    const save = { ...mid, stones: 40, unlocked: owned, party: owned.slice(0, 5), xp: Object.fromEntries(owned.map((k, i) => [k, 9000 - i * 100])) };
    const { context, page, errors } = await openGame(browser, server.address().port, { width: w, height: h, scale: 2, save: { ...save, ...settled(save) } });
    await page.addStyleTag({ content: '.toast { display: none !important; }' });
    if (show === 'raven') {
      await page.locator('.hmTab:has-text("Rookery")').click();
      await page.waitForTimeout(1500);
      await page.evaluate(() => { document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove()); window.__forceLucky = true; });
      await page.getByText('Send 1 raven').first().click();
      await page.waitForFunction(() => window.__rookery?.flight, {}, { timeout: 20000 });
      await page.evaluate(() => window.__rookery.flight.skip());
      await page.waitForSelector('.earnedArrival', { timeout: 20000 }).catch(() => faults.push(`${w}: no arrival`));
      for (let i = 0; i < 6; i++) { await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/raven-${w}-${i}.jpg`, quality: 85 }); }
      await page.waitForTimeout(1500);
      if (!/Soraya/.test(await page.evaluate(() => document.querySelector('.earnedArrival')?.textContent ?? ''))) faults.push(`${w}: it is not Soraya who came`);
      await page.screenshot({ path: `${OUT}/raven-${w}-last.jpg`, quality: 85 });
    } else {
      await toField(page);
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${OUT}/field-${w}.jpg`, quality: 85 });
    }
    faults.push(...errors.map((e) => `${w} ${show}: ${e}`));
    await context.close();
  }
}
await browser.close(); server.close();
console.log(faults.length ? faults.join('\n') : 'no faults');
process.exit(faults.length ? 1 : 0);
