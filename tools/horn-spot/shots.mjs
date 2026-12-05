// HORN-SPOT shots and checks (docs/notes/horn-spot.md). After `npm run web`:
//   node tools/horn-spot/shots.mjs [--tag before|after] [--sizes 393,360,412]
// The camp at 393x852, 360x780 and 412x915 on each tab (Battle, Heroes, Castle, Recruit, Spells), with the War Horn held (an Eidolon
// bound, the horn at 166 of 1000), and once more with large sums (11M crowns, 10992 stones). Writes docs/samples/horn-spot/<tag>-<tab>-<w>
// (and <tag>-big-<tab>-<w>) and reports, for each: how many rows the top bar takes, where the horn is, and whether it covers anything of
// the page's own (a title or a control) under it.
import { mkdirSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { playwright, chromiumPath, serve, midSave, openGame, closeAll } from '../hero-field/lib.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const TAG = opt('--tag', 'after');
const SIZES = opt('--sizes', '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const TABS = ['battle', 'heroes', 'castle', 'recruit', 'spells'];
const OUT = 'docs/samples/horn-spot';
mkdirSync(OUT, { recursive: true });
const server = serve();
await new Promise((ok) => server.once('listening', ok));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let fails = 0;
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++; };

const save = (big) => ({ ...midSave(), crowns: big ? 11_000_000 : 4200, stones: big ? 10992 : 10, eidolons: { horn: 166, bound: ['askel'], chosen: 'askel', confirmed: true } });

const look = (page) => page.evaluate(() => {
  const r = (el) => el && el.offsetParent !== null ? el.getBoundingClientRect() : null;
  const top = document.getElementById('hmTop').getBoundingClientRect();
  const items = ['hmCrowns', 'hmStones', 'hmKing', 'hmTrophy', 'hmGear'].map((id) => r(document.getElementById(id))).filter(Boolean);
  const rows = new Set(items.map((b) => Math.round(b.top / 12))).size;
  const horn = document.querySelector('.ehCamp');
  const hb = r(horn);
  // (what of the page's own lies under the horn: a heading or a control on the open tab)
  const page = document.querySelector('.hmPage.on');
  const under = [];
  if (hb && page) {
    for (const el of page.querySelectorAll('h1, h2, h3, .omTitle, button, [role=button], a, input, .hmBanner, .cpTitle, [class*=Title], [class*=title]')) {
      const b = el.getBoundingClientRect();
      if (!el.offsetParent || b.width === 0) continue;
      if (b.left < hb.right && b.right > hb.left && b.top < hb.bottom && b.bottom > hb.top) under.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}:${(el.textContent ?? '').trim().slice(0, 20)}`);
    }
  }
  return { barH: Math.round(top.height), barBottom: Math.round(top.bottom), rows, horn: hb ? { x: Math.round(hb.left), y: Math.round(hb.top), w: Math.round(hb.width), h: Math.round(hb.height), inBar: horn.closest('#hmTop') !== null } : null, under, words: horn?.textContent ?? '' };
});

async function shot(page, name) {
  const png = `${OUT}/${name}.png`;
  await page.screenshot({ path: png });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').save('${png.replace(/\.png$/, '.webp')}', 'WEBP', quality=80)`]);
  unlinkSync(png);
}

for (const [w, h] of SIZES) {
  for (const big of [false, true]) {
    const { context, page, errors } = await openGame(browser, port, { width: w, height: h, scale: 2, save: save(big) });
    console.log(`\n${w}x${h}${big ? ' (11M crowns, 10992 stones)' : ''}`);
    for (const tab of TABS) {
      await page.evaluate((tab) => window.__game.home.show(tab), tab);
      await page.waitForTimeout(tab === 'castle' || tab === 'heroes' ? 1500 : 700);
      await closeAll(page);
      const l = await look(page);
      console.log(`  ${tab}: bar ${l.barH} px, ${l.rows} row(s); horn ${l.horn ? `${l.horn.inBar ? 'in the bar' : 'under it'} at ${l.horn.x},${l.horn.y} ${l.horn.w}x${l.horn.h} "${l.words}"` : 'not shown'}${l.under.length ? `; over: ${l.under.join(', ')}` : ''}`);
      if (TAG === 'after') {
        check(l.rows === 1, `${tab}: the top bar on one row`);
        check(!!l.horn && !l.horn.inBar && l.horn.y >= l.barBottom - 1 && l.horn.x < 24, `${tab}: the horn at the top left, under the bar`);
        check(l.under.length === 0, `${tab}: the horn covers none of the page's titles or controls`);
      }
      await shot(page, `${TAG}${big ? '-big' : ''}-${tab}-${w}`);
    }
    if (TAG === 'after' && !big) {
      // (its tap still opens the horn's card)
      await page.evaluate(() => window.__game.home.show('battle'));
      await page.waitForTimeout(500);
      await page.click('.ehCamp');
      await page.waitForTimeout(600);
      check(await page.evaluate(() => !!document.querySelector('.ehBox.camp')), 'a tap on the horn opens its card');
      await shot(page, `${TAG}-card-${w}`);
    }
    check(errors.length === 0, `no page errors${errors.length ? `: ${errors[0]}` : ''}`);
    await context.close();
  }
}
console.log(`\n${fails} checks failed`);
await browser.close();
server.close();
process.exit(fails ? 1 : 0);
