// FIX-SAVES (docs/notes/fix-saves.md): Load save code on the real page. A keep is played, another keep's code is pasted into Settings,
// Save and data, Load save code, and after the page has loaded again the storage must hold the code's keep, not the one that was in
// memory (the page's save as it is put away wrote the old keep straight back), and none of the old keep's notices.
//
//   npm run web && node tools/fix-saves/load-code.mjs
import { serve, launch, phone, clearCards, openSaveSettings, midSave } from './lib.mjs';

const server = serve();
const base = `http://localhost:${server.address().port}/`;
const browser = await launch();
// (the keep here: the tools' mid-game save with 4200 crowns, and a notice owed to it)
const { page, errors } = await phone(browser, (save) => {
  localStorage.setItem('legends.meta', JSON.stringify(save));
  localStorage.setItem('legends.notices', JSON.stringify([{ kind: 'built', site: 'treasury', level: 3 }]));
  localStorage.setItem('legends.homeTip', '1');
}, midSave());
await page.goto(base);
await page.waitForTimeout(4000);
await clearCards(page);
// (the code's keep: another seed, 77 crowns)
const other = { ...midSave(), seed: 4242, crowns: 77 };
const code = `LOTK0${Buffer.from(JSON.stringify({ v: 1, keys: { 'legends.meta': JSON.stringify(other) } })).toString('base64')}`;
await openSaveSettings(page);
await page.locator('.saveCodeLoad').click();
await page.waitForTimeout(400);
await page.locator('#saveCodeLoad .saveCodeBox').fill(code);
await page.locator('#saveCodeLoad button', { hasText: 'Load' }).click();
await page.waitForTimeout(600);
await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.locator('#saveCodeConfirm button', { hasText: 'Replace and reload' }).click()]);
await page.waitForTimeout(4000);
const got = await page.evaluate(() => ({ meta: JSON.parse(localStorage.getItem('legends.meta') ?? 'null'), notices: localStorage.getItem('legends.notices') }));
const fails = [];
if (got.meta?.seed !== 4242 || got.meta?.crowns !== 77) fails.push(`the keep after the load is seed ${got.meta?.seed} with ${got.meta?.crowns} crowns, not the code's (seed 4242, 77 crowns)`);
if (got.notices && got.notices !== '[]') fails.push(`the old keep's notices are still owed: ${got.notices}`);
if (errors.length) fails.push(`page errors: ${errors.join('; ')}`);
console.log(fails.length ? `FAILED\n- ${fails.join('\n- ')}` : 'Load save code: the code\'s keep is the keep after the reload');
await browser.close();
server.close();
if (fails.length) process.exit(1);
