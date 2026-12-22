// FIX-SPEED 2 (docs/notes/fix-speed.md): the card a run waits behind when its pictures will not come. A mid-game save; every request for
// one army's own foes is refused, and a run against it is asked for. It fails unless: the card "Readying the battlefield…" is up and no
// fighter is made; it then offers Try again and Back; Try again with the line still down asks again; Back leaves the player at the camp;
// and, with the line mended, the same run opens on its deploy with every fighter's sheet in. Shots of the card at the three phones in --out.
//   npm run web && node tools/fix-speed/gate.mjs [--out out/fix-speed/gate]
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { serve, launch, phone, opt } from './lib.mjs';
const out = opt('--out', 'out/fix-speed/gate');
mkdirSync(out, { recursive: true });
const srv = serve();
const browser = await launch();
const { page, errors } = await phone(browser);
let cut = true;
// (the golems' sheets, whichever name each is built under)
await page.route(/art\/units\/[^/]*(golem|forge)[^/]*$/i, (r) => (cut ? r.abort() : r.continue()));
await page.goto(`http://localhost:${srv.port()}/`, { timeout: 120000 });
await page.waitForFunction(() => !!window.__game?.home && !document.getElementById('loading'), null, { timeout: 120000 });
const ask = () => page.evaluate(() => {
  const g = window.__game;
  document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose')));
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 77, mode: { kind: 'army', army: 'golems' }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, nemesis: undefined, roster: g.meta.party.map((k, i) => ({ id: 100 + i, kind: k, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  window.__wasB = g.b;
  g.home.go(() => g.startRun(r));
});
const failCard = () => page.waitForFunction(() => !!document.querySelector('#sheetsFail'), null, { timeout: 40000 });
const press = (word) => page.evaluate((word) => [...document.querySelectorAll('#sheetsFail button')].find((b) => b.textContent.includes(word)).click(), word);
await ask();
await page.waitForFunction(() => document.querySelector('#loading .ldLine')?.textContent === 'Readying the battlefield…', null, { timeout: 10000 });
assert.ok(await page.evaluate(() => window.__game.b === window.__wasB), 'no board is built while its pictures are missing');
await page.screenshot({ path: `${out}/readying.png` });
await failCard();
for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400); await page.screenshot({ path: `${out}/fail-${w}.png` }); }
await page.setViewportSize({ width: 393, height: 852 });
await press('Try again');
await page.waitForFunction(() => !document.querySelector('#sheetsFail'), null, { timeout: 5000 });
await failCard();
await press('Back');
await page.waitForFunction(() => window.__game.homeUp && !document.getElementById('loading') && !document.querySelector('#sheetsFail'), null, { timeout: 8000 });
assert.ok(await page.evaluate(() => window.__game.b === window.__wasB && window.__game.sceneHold === 0), 'Back leaves the old board and nothing held');
await page.screenshot({ path: `${out}/back.png` });
cut = false;
await ask();
await page.waitForFunction(() => window.__game.b !== window.__wasB && window.__game.b.phase === 'deploy' && !document.getElementById('loading'), null, { timeout: 40000 });
assert.equal(await page.evaluate(() => window.__sheets().misses), 0);
await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/deploy.png` });
console.log(`the gate holds: card, Try again, Back and the mended line all as they should be; page errors ${errors.length} ${errors.slice(0, 2).join(' | ')}`);
await browser.close();
srv.server.close();
process.exit(errors.length ? 1 : 0);
