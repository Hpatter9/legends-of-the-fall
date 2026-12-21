// FIX-SAVES (docs/notes/fix-saves.md): a saved run that reads as a run but cannot lay its board (here, its king's relics written as
// something they are not). The game laid a loaded run's board as it started, so such a run stopped it at "Could not start" on every
// visit, the keep out of reach. Now: the game starts, the run is kept aside and taken out of its slot, the player is told once, and the
// next visit starts clean. The same run left in the Long Road's slot: its Continue tells the player and the road's page comes back.
//
//   npm run web && node tools/fix-saves/bad-run.mjs        (ROOT=<folder> for another build)
import { serve, launch, phone, ready, storageOf, midSave, simRun } from './lib.mjs';
import { settled } from '../lib/settledSave.mjs';

const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
const save = { ...midSave(), ...settled(midSave()) };
const bad = { ...(await simRun()), keptRelics: { slots: [null, 'x'], ranks: null } };
const fails = [];
{
  const { page, errors } = await phone(browser, ([s, run]) => {
    localStorage.setItem('legends.meta', JSON.stringify(s));
    localStorage.setItem('legends.run', JSON.stringify(run));
  }, [save, bad]);
  await page.goto(base);
  const started = await page.waitForFunction(() => !!window.__game?.home || !!document.querySelector('#runUnreadable') || /Could not start/.test(document.querySelector('#loading')?.textContent ?? ''), null, { timeout: 90000 }).then(() => page.evaluate(() => !/Could not start/.test(document.querySelector('#loading')?.textContent ?? '')));
  if (!started) fails.push(`the game did not start: "${await page.evaluate(() => document.querySelector('#loading')?.textContent)}"`);
  else {
    await page.waitForSelector('#runUnreadable', { timeout: 20000 }).catch(() => fails.push('no card said the run could not be read'));
    await page.locator('#runUnreadable button').last().click().catch(() => {});
    await ready(page);
    const st = await storageOf(page);
    if (st['legends.run.unreadable'] !== JSON.stringify(bad)) fails.push('the damaged run was not kept aside as it was');
    if (st['legends.run'] === JSON.stringify(bad)) fails.push('the damaged run is still in the run slot');
    if (JSON.parse(st['legends.meta']).crowns !== save.crowns) fails.push('the keep changed');
    // (the next visit: no card, the home screen)
    await page.reload();
    await ready(page);
    if (await page.locator('#runUnreadable').count()) fails.push('the card came back on the next visit');
  }
  if (errors.length) fails.push(`page errors: ${errors.join('; ')}`);
  await page.context().close();
}
console.log(fails.length ? `FAILED\n- ${fails.join('\n- ')}` : 'A run that cannot lay its board: the game starts, the run is kept aside, the player told once');
await browser.close();
server.close();
if (fails.length) process.exit(1);
