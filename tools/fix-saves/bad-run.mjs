// FIX-SAVES (docs/notes/fix-saves.md): saved runs that read as runs but could not lay their boards (the king's relics written as
// something they are not; a land the game does not have; a castle that is none). The game laid a loaded run's board as it started, so
// such a run stopped it at "Could not start" on every visit, the keep out of reach. Now each either loads mended and can be carried
// on, or is kept aside and taken out of its slot with the player told once; the game always starts, and the keep is as it was.
//
//   npm run web && node tools/fix-saves/bad-run.mjs        (ROOT=<folder> for another build)
import { serve, launch, phone, ready, storageOf, midSave, simRun } from './lib.mjs';
import { settled } from '../lib/settledSave.mjs';

const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
const save = { ...midSave(), ...settled(midSave()) };
const good = await simRun();
const fails = [];
for (const [what, change] of [['relics that are not relics', { keptRelics: { slots: [null, 'x'], ranks: null } }], ['a land the game does not have', { area: 'atlantis' }], ['a castle that is none', { castle: null }]]) {
  const bad = { ...good, ...change };
  const { page, errors } = await phone(browser, ([s, run]) => {
    localStorage.setItem('legends.meta', JSON.stringify(s));
    localStorage.setItem('legends.run', JSON.stringify(run));
  }, [save, bad]);
  await page.goto(base);
  const up = () => page.evaluate(() => ({ stopped: /Could not start/.test(document.querySelector('#loading')?.textContent ?? ''), card: !!document.querySelector('#runUnreadable'), home: !!window.__game?.home }));
  await page.waitForFunction(() => !!window.__game?.home || !!document.querySelector('#runUnreadable') || /Could not start/.test(document.querySelector('#loading')?.textContent ?? ''), null, { timeout: 90000 });
  const first = await up();
  if (first.stopped) fails.push(`${what}: the game did not start: "${await page.evaluate(() => document.querySelector('#loading')?.textContent)}"`);
  else if (first.card) {
    // (kept aside: told once, out of its slot, and not told again)
    await page.locator('#runUnreadable button').last().click().catch(() => {});
    await ready(page);
    const st = await storageOf(page);
    if (st['legends.run.unreadable'] !== JSON.stringify(bad)) fails.push(`${what}: the damaged run was not kept aside as it was`);
    if (st['legends.run'] === JSON.stringify(bad)) fails.push(`${what}: the damaged run is still in the run slot`);
    await page.reload();
    await ready(page);
    if (await page.locator('#runUnreadable').count()) fails.push(`${what}: the card came back on the next visit`);
    console.log(`${what}: kept aside, the player told once`);
  } else {
    // (mended: the run is there to carry on, at its wave, with its heroes)
    await ready(page);
    const run = await page.evaluate(() => JSON.parse(localStorage.getItem('legends.run') ?? 'null'));
    if (!run || run.stage !== good.stage || run.roster?.length !== good.roster.length) fails.push(`${what}: the run was not kept to carry on`);
    console.log(`${what}: mended, the run carries on`);
  }
  const st = await storageOf(page);
  if (JSON.parse(st['legends.meta']).crowns !== save.crowns) fails.push(`${what}: the keep changed`);
  if (errors.length) fails.push(`${what}: page errors: ${errors.join('; ')}`);
  await page.context().close();
}
console.log(fails.length ? `FAILED\n- ${fails.join('\n- ')}` : 'Runs that could not lay their boards: the game starts every time');
await browser.close();
server.close();
if (fails.length) process.exit(1);
