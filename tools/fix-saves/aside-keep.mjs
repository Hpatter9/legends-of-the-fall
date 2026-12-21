// FIX-SAVES 2 (docs/notes/fix-saves.md): a keep kept aside as damaged that can be read now. At the start the card offers it; "Keep
// this one" changes nothing and is not asked again; "Restore the old keep" changes the two over and the game loads as the old keep,
// the other set aside. At the three phones, with shots into docs/samples/fix-saves/.
//
//   npm run web && node tools/fix-saves/aside-keep.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch, phone, ready, storageOf, midSave } from './lib.mjs';
import { settled } from '../lib/settledSave.mjs';

const dir = 'docs/samples/fix-saves';
mkdirSync(dir, { recursive: true });
const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
const here = { ...midSave(), ...settled(midSave()), crowns: 150 };
// (set aside by an earlier version: its crowns written as no value)
const old = JSON.stringify({ ...midSave(), ...settled(midSave()), seed: 4242, crowns: null, stones: 77 });
const fails = [];
for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  const { context, page, errors } = await phone(browser, ([s, o]) => {
    localStorage.setItem('legends.meta', JSON.stringify(s));
    localStorage.setItem('legends.meta.unreadable', o);
  }, [here, old]);
  await page.setViewportSize({ width: w, height: h });
  await page.goto(base);
  const up = await page.waitForSelector('#asideKeep', { timeout: 60000 }).then(() => true, () => false);
  if (!up) {
    fails.push(`${w}: the old keep was not offered`);
    await context.close();
    continue;
  }
  await page.waitForTimeout(700);
  const box = await page.evaluate(() => {
    const c = document.querySelector('#asideKeep .omCard') ?? document.querySelector('#asideKeep').firstElementChild;
    const r = c.getBoundingClientRect();
    return { l: r.left, r: r.right, t: r.top, b: r.bottom, words: document.querySelector('#asideKeep .omWell')?.textContent ?? '' };
  });
  if (!(box.l >= 0 && box.r <= w && box.t >= 0 && box.b <= h)) fails.push(`${w}: the card does not fit`);
  await page.screenshot({ path: `${dir}/aside-keep-${w}.png` });
  // (no: nothing changes, and the next start does not ask)
  await page.locator('#asideKeep button', { hasText: 'Keep this one' }).click();
  await ready(page);
  let st = await storageOf(page);
  if (JSON.parse(st['legends.meta']).seed !== here.seed || st['legends.meta.unreadable'] !== old) fails.push(`${w}: "Keep this one" changed something`);
  await page.reload();
  await ready(page);
  if (await page.locator('#asideKeep').count()) fails.push(`${w}: asked again after "Keep this one"`);
  // (asked afresh, and yes: the old keep is the keep, the other aside)
  await page.evaluate(() => localStorage.removeItem('legends.meta.unreadable.left'));
  const before = (await storageOf(page))['legends.meta'];
  await page.reload();
  await page.waitForSelector('#asideKeep', { timeout: 60000 });
  await page.waitForTimeout(700);
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('#asideKeep button', { hasText: 'Restore the old keep' }).click()]);
  await page.waitForSelector('#asideKeep', { timeout: 60000 }).catch(() => fails.push(`${w}: after the change the keep set aside was not offered back`));
  await page.locator('#asideKeep button', { hasText: 'Keep this one' }).click().catch(() => {});
  await ready(page);
  st = await storageOf(page);
  const now = JSON.parse(st['legends.meta']);
  if (now.seed !== 4242 || now.stones !== 77) fails.push(`${w}: the keep after Restore is seed ${now.seed} with ${now.stones} stones, not the old keep`);
  if (st['legends.meta.unreadable'] !== before) fails.push(`${w}: the keep that was played was not set aside as it was`);
  if (errors.length) fails.push(`${w}: page errors: ${errors.join('; ')}`);
  console.log(`${w}x${h}: offered ("${box.words.slice(0, 90)}..."), declined without change, then restored; the other keep set aside`);
  await context.close();
}
console.log(fails.length ? `FAILED\n- ${fails.join('\n- ')}` : 'A keep kept aside: offered, never changed unasked, restored on the player\'s word');
await browser.close();
server.close();
if (fails.length) process.exit(1);
