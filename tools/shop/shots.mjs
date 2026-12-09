// Screenshots of Hester's Stall and the skill books (SHOP-BOOKS-GEAR) at the three phone sizes. Run after `npm run web`;
// the pictures go to docs/samples/shop-*.png (with the size in the name for any size but 393x852). (KEPT-RELICS 4 and 5 took the gear
// out: Hester has no Gear, Sell or Repair tab and the heroes no Equipment panel, so those shots went; her Relics shelf is shot instead.)
//   node tools/shop/shots.mjs [port]
import { serve, launch, boot, SIZES } from './lib.mjs';
const port = Number(process.argv[2] ?? 8941);
const srv = serve('out/web', port);
const browser = await launch();
const extra = {
  books: { firstFires: 1, shieldwallDrill: 2, riverbankIaido: 1, pocketbook: 1 },
  learned: { knight: ['whirlingStep'] }, loadout: { knight: ['whirlingStep', 'own2'] },
  study: { archer: { book: 'boatswainsHook', done: 2 } },
  stall: { day: 0, sold: {}, spent: 4600 },
};
const show = async (page, sel) => {
  // (the sheet's tabs stay stuck at its top: the panel is scrolled to just under them)
  await page.evaluate((sel) => {
    const e = document.querySelector(sel);
    e?.scrollIntoView({ block: 'start' });
    const tabs = document.querySelector('.heroTabs');
    if (e && tabs) e.closest('.hsheet')?.scrollBy?.(0, -tabs.getBoundingClientRect().height - 8);
  }, sel);
  await page.waitForTimeout(400);
};
const click = async (page, sel, text) => {
  await page.evaluate(([sel, text]) => { const e = [...document.querySelectorAll(sel)].find((x) => !text || x.textContent.includes(text)); e?.click(); }, [sel, text]);
  await page.waitForTimeout(900);
};
for (const [w, h] of SIZES) {
  const tag = w === 393 ? '' : `-${w}x${h}`;
  const out = (n) => `docs/samples/shop-${n}${tag}.png`;
  const { ctx, page, errors } = await boot(browser, port, w, h, extra);
  await page.screenshot({ path: out('camp') });
  await page.evaluate(() => window.__game.home.tavern.shop?.onStall());
  await page.waitForTimeout(800);
  await page.screenshot({ path: out('books') });
  if (w === 393) {
    await click(page, '.hsWare');
    await page.screenshot({ path: out('book-page') });
    await click(page, '.hsShut');
    await click(page, '.hsTab', 'Chests');
    await page.screenshot({ path: out('chests') });
  }
  await click(page, '.hsTab', 'Relics');
  await page.screenshot({ path: out('relics') });
  await click(page, '.hsBack');
  // (the knight's sheet, on its Skills tab: the Skill book panel)
  await click(page, '.hmTab', 'Heroes');
  await page.evaluate(() => window.__game.home.openSheet('knight'));
  await click(page, '.heroTabs button, [role=tab]', 'Skills');
  await show(page, '.kbPanel');
  await page.screenshot({ path: out('skill-book') });
  if (w === 393) {
    await click(page, '.kbSlot');
    await show(page, '.kbPanel');
    await page.screenshot({ path: out('skill-picker') });
    await click(page, '.kbPanel button', 'Back');
    await click(page, '.kbRead');
    await show(page, '.kbPanel');
    await page.screenshot({ path: out('read-a-book') });
  }
  console.log(w, h, errors.length ? `${errors.length} page errors` : 'no page errors');
  await ctx.close();
}
await browser.close();
srv.close();
