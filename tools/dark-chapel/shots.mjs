// THE DARK CHAPEL (docs/notes/dark-chapel.md): a brand-new save walked by touch through the title and the king to its first heroes, at the three
// phones: a window lit in each row, one changed for another in its row, one put out and lit again, then the three called and the save read.
// Checks that nothing scrolls, overlaps or is cut off. Fails on any step that did not do so. Needs `npm run web` first.
//
//   node tools/dark-chapel/shots.mjs [outDir] [393x852] [reduced]
import { mkdirSync } from 'node:fs';
import { serve, launch } from '../lib/shots.mjs';

const OUT = process.argv[2] ?? 'out/dark-chapel';
const SIZES = process.argv[3] ? [process.argv[3].split('x').map(Number)] : [[393, 852], [360, 780], [412, 915]];
const REDUCED = process.argv.includes('reduced');
mkdirSync(OUT, { recursive: true });
const server = serve('out/web', 8312);
const browser = await launch();
let bad = 0;
await Promise.all(
  SIZES.map(async ([w, h]) => {
    const check = (ok, what, more = '') => {
      if (!ok) bad++;
      console.log(`${w} ${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` ${JSON.stringify(more)}`}`);
    };
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: REDUCED ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => check(false, 'page error', e.message));
    await page.addInitScript(() => {
      if (sessionStorage.k) return;
      sessionStorage.k = 1;
      localStorage.clear();
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, music: 0, effects: 0 }));
    });
    const shot = (name) => page.screenshot({ path: `${OUT}/${name}-${w}.png` });
    const tap = async (sel) => {
      const b = await page.locator(sel).first().boundingBox();
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    };
    const win = (k) => `#starter .stWin[data-kind=${k}]`;
    const state = () => page.evaluate(() => ({ on: [...document.querySelectorAll('#starter .stWin.on')].map((e) => e.dataset.kind), go: document.querySelector('#starter .omPrimary').textContent, off: document.querySelector('#starter .omPrimary').disabled, says: document.querySelector('#starter .stSays').innerText }));
    await page.goto('http://localhost:8312/');
    const t0 = Date.now();
    while (!(await page.$('#starter')) && Date.now() - t0 < 120000) {
      for (const sel of ['#titleBeat .omPrimary', '#kingPick .omPrimary:not(:disabled)', '#kingPick .kpKing', '#filmHost .efSkip']) {
        if (await page.locator(sel).first().isVisible().catch(() => false)) {
          await tap(sel).catch(() => undefined);
          break;
        }
      }
      // (with motion reduced a card stands in the film's place: its Begin)
      const by = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getBoundingClientRect().width > 0 && /^(Skip|Begin)/.test(x.textContent.trim())); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      if (by) await page.touchscreen.tap(...by);
      await page.waitForTimeout(400);
    }
    await page.waitForSelector('#starter', { timeout: 1000 });
    await page.waitForTimeout(4000);
    await shot('1-dark');
    const box = await page.evaluate(() => {
      const R = (e) => e.getBoundingClientRect();
      const foot = R(document.querySelector('#starter .omFoot')).top;
      const wins = [...document.querySelectorAll('#starter .stWin')].map((e) => ({ k: e.dataset.kind, l: R(e).left, r: R(e).right, t: R(e).top, b: R(e).bottom, wide: [...e.querySelectorAll('b, small')].some((x) => x.scrollWidth > R(e).width) }));
      const heads = [...document.querySelectorAll('#starter .stRow')].map((e) => R(e));
      const all = [...document.querySelectorAll('#starter, #starter *')];
      const painted = [...document.querySelectorAll('#starter .stWin canvas')].filter((c) => c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3] > 0).length;
      return { foot, wins, heads: heads.map((x) => [x.top, x.bottom]), scrolls: all.filter((e) => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map((e) => e.className), go: R(document.querySelector('#starter .omPrimary')).bottom, headFoot: R(document.querySelector('#starter .omHead')).bottom, painted };
    });
    check(box.painted === 9, 'nine windows are drawn', box.painted);
    check(!box.scrolls.length, 'nothing scrolls', box.scrolls);
    check(box.wins.every((x) => x.l >= -0.5 && x.r <= w + 0.5 && x.b <= box.foot + 1 && !x.wide), 'every window and its words are on the screen', box);
    check(box.heads.every(([t, b], i) => t >= box.headFoot - 1 && box.wins.slice(i * 3, i * 3 + 3).every((x) => x.t >= b - 2) && (!i || box.wins.slice(i * 3 - 3, i * 3).every((x) => x.b <= t + 1))), 'the rows stand clear of each other', box);
    check(box.go <= h, 'the button is on the screen', box.go);
    let s = await state();
    check(!s.on.length && s.off && s.go === 'Three still to light', 'all dark to begin with', s);
    await tap(win('knight'));
    await page.waitForTimeout(REDUCED ? 100 : 420);
    await shot('2-lighting');
    await page.waitForTimeout(1500);
    await tap(win('mercenary'));
    await page.waitForTimeout(1800);
    s = await state();
    check(s.on.join() === 'knight,mercenary' && s.off && s.go === 'One still to light', 'two lit, one to go', s);
    await shot('3-two');
    await tap(win('paladin'));
    await page.waitForTimeout(1800);
    s = await state();
    check(s.on.join() === 'paladin,mercenary' && s.off, 'another in the row takes its light', s);
    await tap(win('mercenary'));
    await page.waitForTimeout(700);
    s = await state();
    check(s.on.join() === 'paladin' && s.go === 'Two still to light', 'a lit window tapped goes dark', s);
    await tap(win('mercenary'));
    await tap(win('ranger'));
    await page.waitForTimeout(2200);
    s = await state();
    check(s.on.join() === 'paladin,mercenary,ranger' && !s.off && s.go === 'Call these three', 'three lit: the call', s);
    await shot('4-three');
    await tap('#starter .omPrimary');
    await page.waitForFunction(() => !document.querySelector('#starter'), null, { timeout: 5000 });
    const m = await page.evaluate(() => JSON.parse(localStorage.getItem('legends.meta')));
    check(m.party.join() === 'paladin,mercenary,ranger' && m.unlocked.join() === m.party.join() && m.starter.pick === 3, 'the three are the party, and saved', m.starter);
    await page.waitForTimeout(6000);
    await shot('5-after');
    await ctx.close();
  }),
);
await browser.close();
server.close();
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
