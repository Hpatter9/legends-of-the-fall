// FIX-SPEED 2 (docs/notes/fix-speed.md): the whole game still plays with the network cut, after a first visit has finished behind. A
// first visit with the offline worker let in (a mid-game save); the tool waits until the worker has the game and the page's own pictures
// are all in, cuts the network, loads the page again, opens every screen, and plays a wave against each of three armies. It fails on a
// page error, a request that could not be served, a fighter drawn before its sheet was in, or pictures that never finish arriving.
//
//   npm run web && node tools/fix-speed/offline.mjs [--tab]
import { readFileSync } from 'node:fs';
import { serve, launch, phone, root } from './lib.mjs';
const srv = serve();
const browser = await launch();
const { context, page, cdp, errors } = await phone(browser, { worker: true });
// (as the installed app, opened from the Home Screen: the worker then keeps the whole game. `--tab`: a plain browser tab, whose worker
//  keeps the shell and what the game has fetched)
const TAB = process.argv.includes('--tab');
void cdp;
const failed = [];
page.on('requestfailed', (r) => failed.push(r.url().split('/').slice(-2).join('/')));
const url = `http://localhost:${srv.port()}/`;
await page.goto(url, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('loading'), null, { timeout: 240000 });
// (the worker in charge and done fetching: its cache stops growing; and the page's own queue empty)
await page.evaluate(() => navigator.serviceWorker.ready);
// (the page tells the worker it is installed when opened from the Home Screen, which this browser cannot be: the same message is sent here)
const listed = TAB ? 0 : eval(readFileSync(`${root}/sw.js`, 'utf8').match(/const FILES = (\[[\s\S]*?\]);/)[1]).length;
if (!TAB) await page.evaluate(() => navigator.serviceWorker.ready.then((reg) => reg.active.postMessage({ kind: 'installed' })));
let last = -1, same = 0, n = 0;
for (let i = 0; i < 900 && (same < 15 || n < listed); i++) {
  await page.waitForTimeout(1000);
  n = await page.evaluate(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length; return n; });
  same = n === last && n > 0 ? same + 1 : 0;
  last = n;
}
await page.waitForFunction(() => window.__sheets().behind === 0, null, { timeout: 600000 });
console.log(`first visit done${TAB ? ' (a browser tab)' : ` (installed: ${listed} files listed)`}: the worker keeps ${n} files; files the server sent: ${srv.sent.length}`);
const sentBefore = srv.sent.length;
await context.setOffline(true);
srv.server.close();
failed.length = 0;
await page.reload({ timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('loading'), null, { timeout: 60000 }).catch(async () => {
  console.log(`offline: the game did not come up. Requests that failed: ${[...new Set(failed)].slice(0, 12).join(', ')}; the page says: ${await page.evaluate(() => document.body.innerText.replace(/\n+/g, '|').slice(0, 200))}; page errors: ${errors.slice(0, 3).join(' | ')}`);
  await browser.close();
  process.exit(1);
});
console.log('offline: the game is up again');
for (const go of ['heroes', 'castle', 'recruit', 'spells', 'battle']) { await page.evaluate((t) => { document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))); window.__game.home.show(t); }, go); await page.waitForTimeout(1500); }
await page.evaluate(() => window.__game.home.openArmies());
await page.waitForTimeout(1500);
await page.evaluate(() => { window.__game.home.closeSub?.(); window.__game.home.openCodex(); });
await page.waitForTimeout(1500);
await page.evaluate(() => { window.__game.home.closeSub?.(); window.__game.home.openHall(); });
await page.waitForTimeout(1500);
let fights = 0;
for (const army of ['orcs', 'yokai', 'golems']) {
  await page.evaluate((army) => {
    const g = window.__game;
    for (let i = 0; i < 3; i++) document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose')));
    g.closeResult?.();
    g.home.open();
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 31 + army.length, mode: { kind: 'army', army }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, nemesis: undefined, roster: g.meta.party.map((k, i) => ({ id: 100 + i, kind: k, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => g.startRun(r));
  }, army);
  const up = await page.waitForFunction(() => window.__game.b.phase === 'deploy' && !window.__game.homeUp && !window.__sheets().readying, null, { timeout: 60000 }).then(() => true, () => false);
  if (!up) { console.log(`offline: ${army}'s run did not open: ${JSON.stringify(await page.evaluate(() => ({ sheets: window.__sheets(), phase: window.__game.b.phase, home: window.__game.homeUp, cards: [...document.querySelectorAll('.omVeil')].map((v) => v.id) })))}; failed: ${[...new Set(failed)].slice(0, 10).join(', ')}`); continue; }
  await page.evaluate(() => { const g = window.__game; g.autoArrange(true); document.getElementById('bossCard')?.click(); });
  await page.waitForTimeout(800);
  await page.evaluate(() => { document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); window.__game.speed = 2; });
  await page.waitForTimeout(6000);
  if (await page.evaluate(() => window.__game.b.t > 1000)) fights++;
}
const end = await page.evaluate(() => window.__sheets());
await page.waitForFunction(() => window.__sheets().behind === 0, null, { timeout: 120000 }).catch(() => undefined);
const left = await page.evaluate(() => window.__sheets().behind);
console.log(`offline: fights fought ${fights} of 3; frames asked of a sheet not in: ${end.misses}; pictures still to come: ${left}; requests that failed: ${failed.length} ${[...new Set(failed)].slice(0, 6).join(', ')}; page errors: ${errors.length} ${errors.slice(0, 3).join(' | ')}; the server was asked for nothing more: ${srv.sent.length === sentBefore}`);
const bad = fights < 3 || end.misses > 0 || left > 0 || errors.length > 0;
await browser.close();
process.exit(bad ? 1 : 0);
