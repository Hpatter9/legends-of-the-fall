// FIX-UI: real taps a few px outside the War Council's small buttons (their larger reach is unseen): does each land?
//   npm run web && node tools/fix-ui/taps.mjs
import { open, clear, finish } from './lib.mjs';
let bad = 0;
const say = (ok, what, got) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}: ${got}`); };
try {
  const { page } = await open(360, 780, 'late');
  await page.evaluate(() => window.__game.home.openArmies('undead')); await page.waitForTimeout(1200);
  await page.locator('#armyPage .asFight').click(); await page.waitForTimeout(2200); await clear(page, 4);
  const at = () => page.evaluate(() => [...document.querySelectorAll('.plDot')].findIndex((d) => d.classList.contains('on')));
  const tap = async (sel, nth, dy) => { const b = await page.locator(sel).nth(nth).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, dy < 0 ? b.y + dy : b.y + b.height + dy); await page.waitForTimeout(700); };
  await tap('#plPager > button', 1, 6); say((await at()) === 1, 'next page, 6 px under the arrow', `page ${await at()}`);
  await tap('#plPager > button', 0, -6); say((await at()) === 0, 'previous page, 6 px over the arrow', `page ${await at()}`);
  await tap('.plDot', 2, 6); say((await at()) === 2, 'the third dot, 6 px under it', `page ${await at()}`);
  const on = () => page.evaluate(() => document.querySelector('.plRole.on')?.textContent);
  const was = await on(); await tap('.plRole', 1, -4); say((await on()) !== was, 'the second role chip, 4 px over it', `${was} -> ${await on()}`);
} catch (e) { bad++; console.log('ERR', e.message.slice(0, 300)); } finally { await finish('taps'); }
process.exit(bad ? 1 : 0);
