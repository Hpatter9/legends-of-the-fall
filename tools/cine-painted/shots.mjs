// CINE-PAINTED: every beat of the pilot films, the old pixel player against the new painted one, upright at three phone sizes:
//   node tools/cine-painted/shots.mjs [web dir] [out dir] [--only=intro:orcs,boss:orcs] [--sizes=393,360,412] [--calm]
// `--styles=auto` lets each film choose its player (painted only when every figure in it is painted), as the game does.
// Writes <out>/<id>-<pixel|painted>-<n>-<w>.png (named by the player that played it) (seeking the player to each line once typed, as tools/cinematics/cine-strips.mjs does);
// tools/cine-painted/sheet.py lays them out as a contact sheet. Checks as it goes: no page errors, nothing wider than the page, no
// pixel canvas on a painted film, a held finger skips it.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 8851);
const [root = 'out/web', out = 'docs/samples/cine-painted'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
mkdirSync(out, { recursive: true });
const arg = (k) => process.argv.filter((a) => a.startsWith(`--${k}=`)).map((a) => a.slice(k.length + 3))[0];
const sizes = (arg('sizes') ?? '393,360,412').split(',').map(Number);
const ids = (arg('only') ?? 'intro:orcs,boss:orcs').split(',');
const styles = (arg('styles') ?? 'pixel,painted').split(',');
const calm = process.argv.includes('--calm');
const H = { 393: 852, 360: 780, 412: 915 };
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const safe = (id) => id.replace(/[^\w-]/g, '_');
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let problems = 0;
const up = (page) => page.evaluate(() => !(document.getElementById('cutscene')?.hidden ?? true));
for (const w of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: H[w] ?? 852 }, deviceScaleFactor: 1, reducedMotion: calm ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => (problems++, console.log('PAGE ERROR', e.message)));
  await page.goto(`http://localhost:${PORT}/?seed=7`);
  await page.evaluate(() => localStorage.setItem('lotf-tips-off', '1'));
  await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  for (const style of styles) {
    for (const id of ids) {
      for (let k = 0; k < 20 && (await up(page)); k++) {
        await page.evaluate(() => document.querySelector('.csSkip')?.click());
        await page.waitForTimeout(400);
      }
      await page.evaluate((s) => (window.__game.scenes.style = s), style);
      const frames = await page.evaluate((id) => window.__game.sceneFrames(id), id);
      if (!frames.length) { console.log(w, id, 'NO FRAMES'); problems++; continue; }
      await page.evaluate((id) => void window.__game.playScene(id), id);
      await page.waitForTimeout(1800);
      const played = (await page.evaluate(() => document.getElementById('cutscene')?.classList.contains('painted'))) ? 'painted' : 'pixel';
      if (style !== 'auto' && played !== style) (problems++, console.log(w, id, `asked ${style}, played ${played}`));
      let n = 0;
      for (const [s, b, t] of frames) {
        await page.evaluate(([s, b, t]) => window.__game.scenes.seek(s, b, t), [s, b, t]);
        await page.waitForTimeout(played === 'painted' ? 700 : 450);
        if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) (problems++, console.log(w, id, style, 'WIDER THAN THE PAGE'));
        if (played === 'painted' && (await page.evaluate(() => !!document.querySelector('#cutscene canvas:not(.pcAir):not(.ambBase):not(.ambLight):not(.pcFig)'))))
          (problems++, console.log(w, id, 'A PIXEL CANVAS ON A PAINTED FILM'));
        await page.screenshot({ path: `${out}/${safe(id)}-${played}${calm ? '-calm' : ''}-${++n}-${w}.png` });
      }
      const box = await page.locator('#cutscene').boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
      await page.mouse.down();
      await page.waitForTimeout(900);
      await page.mouse.up();
      await page.waitForTimeout(300);
      if (await up(page)) {
        problems++;
        console.log(w, id, style, 'a held finger did not skip');
        await page.evaluate(() => document.querySelector('.csSkip')?.click());
        await page.waitForTimeout(300);
      }
      console.log(w, id, style, '->', played, n, 'frames');
    }
  }
  await ctx.close();
}
await browser.close();
srv.close();
console.log(problems ? `${problems} problem(s)` : 'no problems');
process.exit(problems ? 1 : 0);
