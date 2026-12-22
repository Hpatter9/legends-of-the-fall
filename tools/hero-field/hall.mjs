// HERO-FIELD 2 (docs/notes/hero-field-2.md): the Hall of Heroes as a building of the castle, at the three upright phones. An old save
// (its castle from before the keep map, no word of the Hall in it) opens the Castle tab; the map is shot as the player first sees it, the
// Hall found on it and tapped where it stands, and its page shot. Fails if the Hall is off the opening view, a tap on it opens anything
// but its page, or the page throws. Run after `npm run web`.
//   node tools/hero-field/hall.mjs [DIR]     pictures into DIR (default docs/samples/hero-field-2), castle-hall-<w>.jpg, hall-page-<w>.jpg
import { mkdirSync } from 'node:fs';
import { serve, openGame, midSave, playwright } from './lib.mjs';
const dir = process.argv[2] || 'docs/samples/hero-field-2';
mkdirSync(dir, { recursive: true });
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const failures = [];
const check = (name, ok, detail = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : detail); if (!ok) failures.push(name); };
// (the Hall's ground on the map, as src/keepMapRules.ts has it)
const HALL = { x: 702, y: 744, w: 88, h: 82 };
try {
  for (const [width, height] of [[393, 852], [360, 780], [412, 915]]) {
    const save = { ...midSave(), opened: ['undead', 'beasts', 'castle'] };
    delete save.keep;
    const { context, page, errors } = await openGame(browser, port, { width, height, scale: 2, save });
    await page.evaluate(() => { document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))); window.__game.home.show('castle'); });
    await page.waitForFunction(() => { const m = window.__game.home.castle.map; return m.frames > 2 && m.rendered && [...m.pics.values()].every(Boolean); }, null, { timeout: 90000 });
    // (any first-time card over the map is put away, as a player would)
    await page.waitForTimeout(800);
    await page.evaluate(() => { document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))); document.getElementById('tipSkip')?.click(); });
    await page.waitForFunction(() => { const m = window.__game.home.castle.map; m.draw(); return [...m.pics.values()].every(Boolean); }, null, { timeout: 90000 });
    await page.waitForTimeout(1200);
    const box = await page.locator('.kmCanvas, #castle canvas').first().boundingBox();
    const at = await page.evaluate((h) => {
      const m = window.__game.home.castle.map;
      const c = m.cam;
      const p = (x, y) => [(x - c.x) * c.s + m.vw / 2, (y - c.y) * c.s + m.vh / 2];
      return { cam: c, vw: m.vw, vh: m.vh, a: p(h.x, h.y), b: p(h.x + h.w, h.y + h.h), keep: window.__game.home.meta?.keep ?? null };
    }, HALL);
    check(`the old save is laid onto the map ${width}`, !!at.keep, JSON.stringify(at.keep));
    check(`the Hall is on the opening view ${width}`, at.a[0] >= 0 && at.b[0] <= at.vw && at.a[1] >= 0 && at.b[1] <= at.vh, JSON.stringify(at));
    await page.screenshot({ path: `${dir}/castle-hall-${width}.jpg`, type: 'jpeg', quality: 82 });
    // (a tap where it stands, on its door)
    const tx = box.x + (at.a[0] + at.b[0]) / 2;
    const ty = box.y + at.a[1] + (at.b[1] - at.a[1]) * 0.62;
    await page.mouse.click(tx, ty);
    await page.waitForTimeout(1000);
    const up = await page.evaluate(() => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].map((v) => v.id));
    check(`a tap on the Hall opens its page ${width}`, up.length === 1 && up[0] === 'hallOfHeroes', JSON.stringify(up));
    await page.screenshot({ path: `${dir}/hall-page-${width}.jpg`, type: 'jpeg', quality: 82 });
    check(`no page errors ${width}`, !errors.length, errors.join(' | '));
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
if (failures.length) {
  console.log(`${failures.length} failed`);
  process.exit(1);
}
console.log('all ok');
