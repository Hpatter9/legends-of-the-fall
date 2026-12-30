// THE FALL (docs/notes/the-fall.md): played again from Settings on a save well on its way: the rows, the talk, the battle, Skip, and the save as it was, a run
// under way included.
//   npm run web && node tools/the-fall/again.mjs [--size 393x852] [--shots <dir>]
import { mkdirSync } from 'node:fs';
import { chromiumPath, midSave, openGame, playwright, serve } from '../hero-field/lib.mjs';
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const [width, height] = opt('--size', '393x852').split('x').map(Number);
const SHOTS = opt('--shots', 'out/the-fall-again');
mkdirSync(SHOTS, { recursive: true });
const server = serve();
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const { page, errors } = await openGame(browser, server.address().port, { width, height, save: { ...midSave(), king: { xp: 0, owned: ['iron_stag'] } } });
let bad = 0;
const check = (what, ok) => { console.log(ok ? 'ok  ' : 'FAIL', what); if (!ok) bad++; };
const state = () => page.evaluate(() => { const m = JSON.parse(JSON.stringify(window.__game.meta)); delete m.fall; return JSON.stringify([m.unlocked, m.xp, m.crowns, m.castle, m.party, m.king, m.quests?.active?.length, m.stones]); });
check('an old save opens on the camp', await page.evaluate(() => !window.__game.fall && window.__game.home.isOpen));
const before = await state();
const runBefore = await page.evaluate(() => window.__game.run.seed);
const settings = async () => { await page.evaluate(() => document.querySelector('#settings [data-page=gameplay]') || document.getElementById('gear').click()); await page.evaluate(() => { document.getElementById('settings').hidden && document.querySelector('[aria-label="Settings"]:not(#gear)')?.click(); }); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('#settings [data-page=gameplay]')?.click()); await page.waitForTimeout(300); };
await settings();
const row = page.locator('#settings .setting', { hasText: 'The last keep but one' });
await row.scrollIntoViewIfNeeded();
await page.screenshot({ path: `${SHOTS}/settings-${width}.png` });
await row.locator('button').click();
// (the talk before it, skipped by its button)
await page.locator('#cutscene .csSkip').click({ timeout: 60000 });
await page.waitForFunction(() => !!document.querySelector('.fallRoot'), null, { timeout: 60000 });
await page.waitForTimeout(3500);
await page.screenshot({ path: `${SHOTS}/again-${width}.png` });
check('it is the Fall, on a borrowed save', await page.evaluate(() => !!window.__game.fall && window.__game.meta.unlocked.length === 4));
check('the stored save is still the player\'s', await page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta')).unlocked.length > 5));
await page.locator('.fallSkip').click();
await page.waitForFunction(() => !window.__game.fall && window.__game.home.isOpen, null, { timeout: 60000 });
await page.waitForTimeout(1500);
await page.screenshot({ path: `${SHOTS}/back-${width}.png` });
check('the save as it was', (await state()) === before);
check('and the board behind the camp', (await page.evaluate(() => window.__game.run.seed)) === runBefore);
check('nothing of it left on the page', await page.evaluate(() => !document.querySelector('.fallRoot, .fallDark') && !document.body.classList.contains('theFall')));
check(`no errors ${errors.slice(0, 3).join(' | ')}`, !errors.length);
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
