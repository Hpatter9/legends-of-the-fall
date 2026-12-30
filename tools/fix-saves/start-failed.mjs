// FIX-SAVES 2 (docs/notes/fix-saves.md): a game that cannot start (here: the browser gives no graphics context). The card must come up
// over the loading screen at the three phones, fit, copy a save code that holds the keep, and Start over in two taps must leave no
// keep. Shots into docs/samples/fix-saves/.
//
//   npm run web && node tools/fix-saves/start-failed.mjs
import { mkdirSync } from 'node:fs';
import { serve, launch, midSave } from './lib.mjs';

const dir = 'docs/samples/fix-saves';
mkdirSync(dir, { recursive: true });
const server = serve(process.env.ROOT || 'out/web');
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
const fails = [];
for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const page = await context.newPage();
  await page.addInitScript((save) => {
    if (!sessionStorage.getItem('fs-set')) {
      sessionStorage.setItem('fs-set', '1');
      localStorage.setItem('legends.meta', JSON.stringify(save));
    }
    // (no graphics context: the renderer cannot be made, and the start fails)
    HTMLCanvasElement.prototype.getContext = () => null;
  }, midSave());
  await page.goto(base);
  const up = await page.waitForSelector('#startFailed', { timeout: 60000 }).then(() => true, () => false);
  if (!up) {
    fails.push(`${w}: no card (the loading screen says "${(await page.evaluate(() => document.querySelector('#loading')?.textContent ?? '')).slice(0, 80)}")`);
    await context.close();
    continue;
  }
  await page.waitForTimeout(600);
  const box = await page.evaluate(() => {
    const veil = document.querySelector('#startFailed');
    const c = veil.querySelector('.omCard') ?? veil.firstElementChild;
    const r = c.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + 40);
    return { l: r.left, r: r.right, t: r.top, b: r.bottom, onTop: veil.contains(top), buttons: [...veil.querySelectorAll('.omChoice b')].map((b) => b.textContent) };
  });
  if (!(box.l >= 0 && box.r <= w && box.t >= 0 && box.b <= h)) fails.push(`${w}: the card does not fit (${Math.round(box.l)},${Math.round(box.t)} to ${Math.round(box.r)},${Math.round(box.b)})`);
  if (!box.onTop) fails.push(`${w}: the card is under something`);
  await page.screenshot({ path: `${dir}/start-failed-${w}.png` });
  // (the save code holds the keep)
  await page.locator('#startFailed .omChoice', { hasText: 'Copy save code' }).click();
  await page.waitForSelector('#saveCodeCopy .saveCodeBox', { timeout: 10000 }).catch(() => {});
  const code = await page.evaluate(() => document.querySelector('#saveCodeCopy .saveCodeBox')?.value ?? '');
  if (!code.startsWith('LOTK')) fails.push(`${w}: no save code shown`);
  await page.screenshot({ path: `${dir}/start-failed-code-${w}.png` });
  await page.evaluate(() => [...document.querySelectorAll('#saveCodeCopy button')].find((b) => /close/i.test(b.textContent))?.click());
  await page.waitForTimeout(500);
  // (Start over: one tap asks, the second wipes)
  const over = page.locator('#startFailed .omChoice', { hasText: 'Start over' });
  await over.click();
  // (FIX-FINGERS: a second tap within half a second is a bounce, and no answer)
  await page.waitForTimeout(700);
  if ((await page.evaluate(() => localStorage.getItem('legends.meta'))) === null) fails.push(`${w}: one tap wiped the keep`);
  await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('#startFailed .omChoice', { hasText: 'Sure' }).click()]);
  await page.waitForTimeout(1500);
  const left = await page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta') ?? 'null')?.crowns ?? null);
  if (left) fails.push(`${w}: the keep is still there after Start over (${left} crowns)`);
  console.log(`${w}x${h}: the card fits, on top, with ${box.buttons.join(' / ')}; a code of ${code.length} letters; Start over in two taps`);
  await context.close();
}
console.log(fails.length ? `FAILED\n- ${fails.join('\n- ')}` : 'A game that cannot start: the card, the save code and Start over all work');
await browser.close();
server.close();
if (fails.length) process.exit(1);
