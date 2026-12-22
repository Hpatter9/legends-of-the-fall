// SHADOW-SCENES: the six films with no connection: the page is opened once, its service worker let finish, then the server is stopped, the page
// loaded again and each film played at a few of its beats. Fails if a film is not the shadow play, or anything asked for is not found.
//   node tools/shadow-scenes/offline.mjs [web dir]
import { begin, launch, open, serve, six } from './lib.mjs';
const films = six();
const srv = await serve(process.argv[2] ?? 'out/web', 8866);
const browser = await launch();
const page = await open(browser, 8866, 360);
// (the worker keeps the whole game once told the page is installed: waited for until it has stopped growing)
const kept = await page.evaluate(async () => {
  const reg = await navigator.serviceWorker.ready;
  reg.active?.postMessage({ kind: 'installed' });
  let last = -1;
  for (let i = 0, same = 0; i < 300 && same < 8; i++) {
    let have = 0;
    for (const k of await caches.keys()) have += (await (await caches.open(k)).keys()).length;
    same = have === last ? same + 1 : 0;
    last = have;
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  return last;
});
console.log('files kept:', kept);
srv.close();
srv.closeAllConnections();
page.faults.length = 0;
const failed = [];
page.on('requestfailed', (r) => !/^blob:/.test(r.url()) && !/ERR_ABORTED/.test(r.failure()?.errorText ?? '') && failed.push(r.url()));
await page.reload();
await page.waitForFunction(() => window.__game?.scenes, null, { timeout: 90000 });
await page.waitForTimeout(1500);
let bad = 0;
for (const [id, f] of Object.entries(films)) {
  await begin(page, f.play);
  await page.waitForFunction(() => document.querySelector('.pcText')?.textContent || document.querySelector('.pcCap')?.textContent, null, { timeout: 30000 });
  for (let i = 0; i < f.shots.length; i++) { await page.evaluate((i) => window.__game.scenes.seek(i, 0, 0.5), i); await page.waitForTimeout(250); }
  const ok = await page.evaluate(() => !!document.querySelector('.pcRoot.shadow canvas.shStage'));
  if (!ok) bad++;
  console.log(id, ok ? 'played as a shadow play, offline' : 'FELL BACK');
}
console.log('not found:', failed.length, failed.slice(0, 5), 'faults:', page.faults);
await browser.close();
process.exit(bad || failed.length || page.faults.length ? 1 : 0);
