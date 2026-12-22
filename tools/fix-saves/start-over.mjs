// FIX-SAVES (docs/notes/fix-saves.md): Start over on the real page, with a keep, a run in every slot and every mark on the device, and
// a second tab of the game open. After it: nothing of the old game is left (only what is kept on purpose: settings, sound, the notes
// read, purchases, diagnostics), the new game is a new game, and the second tab, put away afterwards, writes nothing of the old game back.
//
//   npm run web && node tools/fix-saves/start-over.mjs
import { serve, launch, ready, storageOf, openSaveSettings, midSave, simRun } from './lib.mjs';
import { settled } from '../lib/settledSave.mjs';

const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const save = { ...midSave(), ...settled(midSave()) };
const run = await simRun();
const KEPT = ['legends.settings', 'legends.sound', 'legends.updatesSeen', 'legends.purchases', 'legends.fakeStore', 'legends.diag'];
const first = await context.newPage();
await first.goto(`${base}manifest.webmanifest`);
await first.evaluate(([s, r]) => {
  localStorage.setItem('legends.meta', JSON.stringify(s));
  localStorage.setItem('legends.run', JSON.stringify(r));
  for (const k of ['legends.notices']) localStorage.setItem(k, JSON.stringify([{ kind: 'built', site: 'treasury', level: 3 }]));
  for (const k of ['legends.heroStatues', 'legends.boardStamps']) localStorage.setItem(k, '["knight"]');
  for (const k of ['legends.tableRanks']) localStorage.setItem(k, '{"orcs":"gold"}');
  for (const k of ['legends.homeTip', 'legends.altarHelp', 'lotf-cal-hint', 'lotf-army-shown', 'lotf-achievements-seen']) localStorage.setItem(k, '1');
  for (const k of ['legends.meta.unreadable', 'legends.run.unreadable', 'legends.tower', 'legends.stand', 'legends.calamity']) localStorage.setItem(k, '{old');
  localStorage.setItem('legends.tips', '["home","old-game-tip"]');
  localStorage.setItem('legends.sound', 'off');
}, [save, run]);
await first.close();
const errors = [];
const open = async () => {
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await ready(page);
  return page;
};
// (the first tab, then a second: the second is the one played in)
const old = await open();
const now = await open();
const fails = [];
await now.bringToFront();
await openSaveSettings(now);
const over = now.locator('#settings button.danger');
await over.click();
await now.waitForTimeout(300);
await Promise.all([now.waitForNavigation({ waitUntil: 'load' }), over.click()]);
// (the new game's first screen: its title, or the king's pick)
await now.waitForTimeout(6000);
const after = await storageOf(now);
// (the new game marks the tips its coach covers as it starts: its own list, with nothing of the old game's in it)
if ((after['legends.tips'] ?? '').includes('old-game-tip')) fails.push('the old game\'s tips are still on the device');
const left = Object.keys(after).filter((k) => /^legends\.|^lotf/.test(k) && !KEPT.includes(k) && k !== 'legends.meta' && k !== 'legends.tips');
if (left.length) fails.push(`left on the device after Start over: ${left.join(', ')}`);
const meta = JSON.parse(after['legends.meta'] ?? 'null');
if (meta && (meta.crowns !== 0 || meta.unlocked.length !== 0)) fails.push(`the keep after Start over holds ${meta.crowns} crowns and ${meta.unlocked.length} heroes`);
if (after['legends.sound'] !== 'off') fails.push('the sound switch was not kept');
// (the first tab is put away: it must write nothing back)
await old.bringToFront();
await old.waitForTimeout(500);
await old.evaluate(() => dispatchEvent(new Event('pagehide')));
const later = await storageOf(old);
const back = JSON.parse(later['legends.meta'] ?? 'null');
if (back && (back.crowns !== 0 || back.unlocked.length !== 0)) fails.push(`the first tab wrote the old keep back: ${back.crowns} crowns, ${back.unlocked.length} heroes`);
if (later['legends.run']) fails.push('the first tab wrote the old run back');
if (!(await old.locator('#otherTab').count())) fails.push('the first tab did not say the game had been taken over');
if (errors.length) fails.push(`page errors: ${errors.join('; ')}`);
console.log(fails.length ? `FAILED\n- ${fails.join('\n- ')}` : 'Start over: nothing of the old game is left, and a second tab writes nothing back');
await browser.close();
server.close();
if (fails.length) process.exit(1);
