// KING-FACES shots and checks (docs/notes/king-faces.md). After `npm run web`:
//   node tools/king-faces/shots.mjs [--tag before|after] [--sizes 393,360,412]
// A brand-new save at 393x852, 360x780 and 412x915: the king pick as it opens (`<tag>-pick-<w>`), and each king tapped
// (`<tag>-<king>-<w>`). Reports each choice's picture (its file and drawn size) and checks the pick still works: a tap lights the choice and
// readies the button, and the button chooses that king.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const TAG = opt('--tag', 'after');
const SIZES = opt('--sizes', '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const OUT = 'docs/samples/king-faces';
mkdirSync(OUT, { recursive: true });
const root = process.env.ROOT ?? 'out/web';
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(0);
await new Promise((ok) => srv.once('listening', ok));
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let fails = 0;
let errors = 0;
const check = (ok, what) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails++; };
const shot = async (page, name) => {
  const png = `${OUT}/${name}.png`;
  await page.screenshot({ path: png });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').save('${png.replace(/\.png$/, '.webp')}', 'WEBP', quality=82)`]);
  unlinkSync(png);
};

for (const [w, h] of SIZES) {
  console.log(`\n${w}x${h}`);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(() => { if (sessionStorage.getItem('kf')) return; sessionStorage.setItem('kf', '1'); localStorage.clear(); });
  await page.goto(`http://localhost:${srv.address().port}/`);
  await page.waitForSelector('#kingPick .kpKing', { timeout: 240000 });
  await page.waitForTimeout(1500);
  const cards = await page.evaluate(() => [...document.querySelectorAll('#kingPick .kpKing')].map((c) => {
    const img = c.querySelector('.kpFrame img');
    const r = img.getBoundingClientRect();
    return { king: c.dataset.king, src: img.currentSrc.split('/').pop().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), natural: `${img.naturalWidth}x${img.naturalHeight}`, loaded: img.complete && img.naturalWidth > 0 };
  }));
  for (const c of cards) console.log(`  ${c.king}: ${c.src} drawn ${c.w}x${c.h} (its picture ${c.natural})`);
  check(cards.length === 3 && cards.every((c) => c.loaded), 'three kings, every picture loaded');
  const fits = await page.evaluate(() => [...document.querySelectorAll('#kingPick, #kingPick *')].every((e) => e.scrollHeight <= e.clientHeight + 1 || getComputedStyle(e).overflowY === 'visible') && document.documentElement.scrollWidth <= innerWidth && (() => { const n = document.querySelector('#kingPick .omNote'); const r = n?.getBoundingClientRect(); return !!r && r.bottom <= innerHeight; })());
  // (at 360x780 the sheet runs just past the screen on main too, its last note under the button: the layout is unchanged, so it is
  //  reported, not failed)
  if (w === 360) console.log(`  ${fits ? 'fits' : 'runs past the screen, as on main'}`);
  else check(fits, 'the pick fits without scrolling');
  await shot(page, `${TAG}-pick-${w}`);
  for (const c of cards) {
    await page.click(`#kingPick .kpKing[data-king="${c.king}"]`);
    await page.waitForTimeout(300);
    const st = await page.evaluate((k) => ({ on: document.querySelector(`#kingPick .kpKing[data-king="${k}"]`).classList.contains('on'), go: document.querySelector('#kingPick .kpGo').textContent, ready: !document.querySelector('#kingPick .kpGo').disabled }), c.king);
    check(st.on && st.ready, `${c.king}: a tap lights it and readies "${st.go}"`);
    await shot(page, `${TAG}-${c.king}-${w}`);
  }
  await page.click('#kingPick .kpGo');
  await page.waitForTimeout(800);
  const ruler = await page.evaluate(() => JSON.parse(localStorage.getItem('legends.settings') || '{}').ruler);
  check(ruler === cards.at(-1).king, `the button chooses that king (${ruler})`);
  await ctx.close();
}
console.log(`\n${fails} checks failed, ${errors} page errors`);
await browser.close();
srv.close();
process.exit(fails || errors ? 1 : 0);
