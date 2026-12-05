// DECREE-EXPLAIN (docs/notes/decree-explain.md): the Decree told, at 393x852, 360x780 and 412x915 at a device pixel ratio of 3.
//   npm run web && node tools/decree-explain/shots.mjs
// Shots into docs/samples/decree-explain/: the fight's first-time card (the Decree first full: the fight held, the card raised once a
// save), the hold card (a long press on the crown in the spell fan: the card, and nothing cast), Settings' ruler page (the Decree's row)
// and the King page (its chip and the well's words). Fails if a card does not come, the fight is not held, a hold casts, or the page throws.
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, openGame, closeAll, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';
const dir = 'docs/samples/decree-explain';
mkdirSync(dir, { recursive: true });
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const failures = [];
const check = (name, ok, detail = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : detail); if (!ok) failures.push(name); };
const shot = async (page, name) => {
  const png = `${dir}/${name}.png`;
  await page.screenshot({ path: png });
  execFileSync('python3', ['-c', `from PIL import Image; import os; Image.open(${JSON.stringify(png)}).save(${JSON.stringify(png.replace('.png', '.webp'))}, quality=82, method=6); os.remove(${JSON.stringify(png)})`]);
};
const card = (page) => page.evaluate(() => {
  const c = document.getElementById('decreeCard');
  return c ? { eyebrow: c.querySelector('.omEyebrow')?.textContent ?? '', title: c.querySelector('.omTitle')?.textContent ?? '', lines: [...c.querySelectorAll('.tuLines li')].map((l) => l.textContent) } : null;
});
/** Into the orcs' wave 3, deployed by Auto, the fight begun. */
const toFight = async (page) => {
  await page.evaluate(() => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: g.meta.party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => {});
    g.startRun(r);
    g.autoArrange(true);
  });
  await page.waitForTimeout(1500);
  await closeAll(page);
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForFunction(() => window.__game.b.phase === 'fight', null, { timeout: 20000 });
  await page.evaluate(() => { for (const u of window.__game.b.units) { u.maxHp *= 50; u.hp = u.maxHp; } });
  // (the wave's own tutorials first, "Got it" on each: the Decree's card waits for them, as it waits for any show)
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(700);
    const had = await page.evaluate(() => { const b = [...document.querySelectorAll('#tutorialCard button')].find((x) => /Got it/.test(x.textContent)); b?.click(); return !!b; });
    if (!had && i > 1) break;
  }
  await page.waitForTimeout(800);
};
for (const [width, height] of [[393, 852], [360, 780], [412, 915]]) {
  // (1. the fight's first-time card)
  {
    const { context, page, errors } = await openGame(browser, port, { width, height, scale: 3, save: midSave() });
    await toFight(page);
    await page.evaluate(() => { const d = window.__game.b.spells.decree; d.fill = 1e6; });
    await page.waitForSelector('#decreeCard', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(600);
    const c = await card(page);
    const held = await page.evaluate(() => ({ paused: window.__game.paused, seen: window.__game.meta.tutorials?.includes('decree') }));
    check(`the first full Decree raises its card ${width}`, c?.eyebrow === 'Your Decree is ready' && c.lines.length === 5, JSON.stringify(c));
    check(`the fight is held under it, and it is marked seen ${width}`, held.paused === 'tips' && held.seen, JSON.stringify(held));
    await shot(page, `first-card-${width}`);
    await page.evaluate(() => [...document.querySelectorAll('#decreeCard button')].find((b) => /Got it/.test(b.textContent))?.click());
    await page.waitForTimeout(600);
    check(`Got it lets the fight run on ${width}`, (await page.evaluate(() => window.__game.paused)) === null);
    // (2. the hold card: the fan open, a long press on its crown)
    await page.evaluate(() => document.getElementById('spellBtn').click());
    await page.waitForTimeout(1500);
    const node = await page.locator('.sfNode.sfDecree').boundingBox();
    const usedBefore = await page.evaluate(() => !!window.__game.b.spells.decree?.used);
    await page.mouse.move(node.x + node.width / 2, node.y + node.height / 2);
    await page.mouse.down();
    // (held well past the hold's 450 ms: at a ratio of 3 this machine's software drawing can take a long frame, and the lift must not
    //  be handled before the hold's timer has run)
    await page.waitForTimeout(1500);
    await page.mouse.up();
    await page.waitForTimeout(500);
    const h = await card(page);
    check(`a hold on the crown opens the card ${width}`, h?.eyebrow === 'The king’s Decree', JSON.stringify(h));
    check(`a hold casts nothing ${width}`, !usedBefore && !(await page.evaluate(() => !!window.__game.b.spells.decree?.used)));
    await shot(page, `hold-card-${width}`);
    await closeAll(page);
    check(`no page errors in the fight ${width}`, !errors.length, errors.join('; '));
    await context.close();
  }
  // (3. Settings' ruler page)
  {
    const { context, page, errors } = await openGame(browser, port, { width, height, scale: 3, save: midSave() });
    await page.evaluate(() => document.getElementById('hmGear').click());
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelector('.setMenu[data-page="ruler"]').click());
    await page.waitForTimeout(800);
    check(`the ruler page shows the Decree ${width}`, await page.evaluate(() => !!document.querySelector('.decreeRow') && /Stand Fast/.test(document.querySelector('.decreeRow').textContent)));
    await shot(page, `ruler-page-${width}`);
    await page.evaluate(() => document.querySelector('.decreeOpen').click());
    await page.waitForTimeout(500);
    check(`"What is it?" opens the card ${width}`, !!(await card(page)));
    await shot(page, `ruler-card-${width}`);
    check(`no page errors on the ruler page ${width}`, !errors.length, errors.join('; '));
    await context.close();
  }
  // (4. the King page, opened by the king's head on the camp, as a player opens it)
  {
    const { context, page, errors } = await openGame(browser, port, { width, height, scale: 3, save: midSave() });
    await page.evaluate(() => document.getElementById('hmKing').click());
    await page.waitForTimeout(1500);
    await closeAll(page);
    check(`the King page shows the Decree ${width}`, await page.evaluate(() => !!document.querySelector('.kgDecree') && !!document.querySelector('.kgDecreeNote')));
    // (the page never scrolls: nothing of it hangs below the screen)
    const over = await page.evaluate(() => { const p = document.querySelector('.kgPage'); const r = p.getBoundingClientRect(); return { bottom: Math.round(r.bottom), h: innerHeight, scroll: p.scrollHeight - p.clientHeight }; });
    check(`the King page still fits ${width}`, over.scroll <= 1, JSON.stringify(over));
    await shot(page, `king-page-${width}`);
    check(`no page errors out of the fight ${width}`, !errors.length, errors.join('; '));
    await context.close();
  }
}
await browser.close();
server.close();
console.log(failures.length ? `${failures.length} failed` : 'all checks passed');
process.exit(failures.length ? 1 : 0);
