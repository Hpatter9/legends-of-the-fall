// CINE-WIRE: the band check (the king builder's report: a white band across the top of a story film's wide shots on the lands with no
// painted panel). Plays one film set on each of the seventeen lands, every beat of it, in the painted player, with the lands' paintings
// and again with every land forced to its stand-in (`__game.scenes.standIns`, the fallback for a land without a painting), at each phone
// size, and fails on a band at the top of the picture: a row across the screen in its top third, under the Skip, that is flat (the same
// colour all across) and white, which a painting never is. A flat black row is noted, not failed: a land's night sky, blurred in its
// stand-in (the shrine's), is as dark and as even.
//   node tools/cine-painted/bands.mjs [web dir] [--sizes=393,360,412] [--modes=painted,stand] [--shots=dir]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const [root = 'out/web'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const arg = (k) => process.argv.filter((a) => a.startsWith(`--${k}=`)).map((a) => a.slice(k.length + 3))[0];
const sizes = (arg('sizes') ?? '393,360,412').split(',').map(Number);
const modes = (arg('modes') ?? 'painted,stand').split(',');
const shots = arg('shots');
if (shots) mkdirSync(shots, { recursive: true });
const FILMS = { highlands: 'firstLoss', volcano: 'mythicOpens', warcamp: 'intro:orcs', graveyard: 'intro:undead', plains: 'intro:beasts', forest: 'intro:wildwood', temple: 'intro:labyrinth', shrine: 'intro:yokai', forge: 'intro:golems', snow: 'awaken:kunoichi', desert: 'awaken:archer', dungeon: 'awaken:peasant', autumn: 'bond:wanderer|wizard:1', ruins: 'bond:beastmaster|minotaur:1', oasis: 'bond:buccaneer|kraken:1', crystal: 'bond:warlock|wizard:1', swamp: 'bond:satyr|shambler:1' };
const H = { 393: 852, 360: 780, 412: 915 };
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', css: 'text/css', opus: 'audio/ogg' };
const PORT = Number(process.env.PORT ?? 8874);
const srv = createServer((q, r) => { const p = `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'); if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' }); r.end(readFileSync(p)); }).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let problems = 0;
let frames = 0;
for (const w of sizes) {
  const page = await (await browser.newContext({ viewport: { width: w, height: H[w] ?? 852 }, deviceScaleFactor: 1 })).newPage();
  page.on('pageerror', (e) => (problems++, console.log('PAGE ERROR', e.message)));
  await page.goto(`http://localhost:${PORT}/?seed=7`);
  await page.evaluate(() => localStorage.setItem('lotf-tips-off', '1'));
  await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  for (const mode of modes)
    for (const [land, id] of Object.entries(FILMS)) {
      for (let k = 0; k < 20 && (await page.evaluate(() => !document.getElementById('cutscene')?.hidden)); k++) {
        await page.evaluate(() => document.querySelector('.csSkip')?.click());
        await page.waitForTimeout(300);
      }
      await page.evaluate((m) => { window.__game.scenes.style = 'painted'; window.__game.scenes.standIns = m === 'stand'; }, mode);
      const fr = await page.evaluate((id) => window.__game.sceneFrames(id), id);
      await page.evaluate((id) => void window.__game.playScene(id), id);
      await page.waitForTimeout(1200);
      let n = 0;
      for (const f of fr) {
        await page.evaluate((f) => window.__game.scenes.seek(...f), f);
        await page.waitForTimeout(450);
        const png = await page.screenshot();
        frames++;
        n++;
        if (shots && n === 1) await page.screenshot({ path: `${shots}/${mode}-${land}-${w}.png` });
        // (each row of the top third under the Skip's row: its mean and spread across the screen, in steps of 3 px)
        const band = await page.evaluate(async (b64) => {
          const im = new Image();
          im.src = `data:image/png;base64,${b64}`;
          await im.decode();
          const c = document.createElement('canvas');
          c.width = im.width;
          c.height = im.height;
          const g = c.getContext('2d');
          g.drawImage(im, 0, 0);
          for (let y = 64; y < im.height / 3; y += 3) {
            const d = g.getImageData(0, y, im.width, 1).data;
            let sum = 0;
            let lo = 765;
            let hi = 0;
            for (let x = 0; x < im.width; x += 3) {
              const v = d[x * 4] + d[x * 4 + 1] + d[x * 4 + 2];
              sum += v;
              lo = Math.min(lo, v);
              hi = Math.max(hi, v);
            }
            const mean = sum / Math.ceil(im.width / 3) / 3;
            if (hi - lo < 9 && (mean > 225 || mean < 4)) return { y, mean: Math.round(mean) };
          }
          return null;
        }, png.toString('base64'));
        if (band && band.mean < 128) console.log(`note ${w} ${mode} ${land} (${id}) beat ${n}: a flat black row at y ${band.y} (a night sky?)`);
        else if (band) {
          problems++;
          console.log(`BAND ${w} ${mode} ${land} (${id}) beat ${n}: a flat white row at y ${band.y}`);
          if (shots) await page.screenshot({ path: `${shots}/BAND-${mode}-${land}-${n}-${w}.png` });
        }
      }
    }
  await page.close();
}
await browser.close();
srv.close();
console.log(`${frames} frames; ${problems ? `${problems} problem(s)` : 'no band'}`);
process.exit(problems ? 1 : 0);
