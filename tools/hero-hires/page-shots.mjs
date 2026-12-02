// HERO-HIRES-WIRE (docs/notes/hero-hires.md): the repainted awakened pictures on the hero page, at 393x852 at a device pixel ratio of 3.
// After `npm run web` (and, for the before, a build whose heroes/awakened-*.webp are the old ones in out/web-before):
//   node tools/hero-hires/page-shots.mjs
// Writes, in docs/samples/hero-hires-wire/:
//   page-<id>.webp        the Knight's, the Cleric's and the Samurai's portrait on their page, before and after side by side;
//   page-contact.webp     the portrait on the page of every one of the 45, as it is now.
// Fails on a page error, or a picture that did not load.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const OUT = 'docs/samples/hero-hires-wire';
const TMP = 'out/hhw-shots';
const KINDS = readdirSync('art-source/hero-hires/awakened').filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).sort();
const PAIRS = ['knight', 'cleric', 'samurai'];
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', opus: 'audio/ogg', css: 'text/css' };
const roots = [['after', 'out/web'], ...(existsSync('out/web-before') ? [['before', 'out/web-before']] : [])];
const servers = roots.map(([, root], i) => createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(9061 + i));
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
mkdirSync(OUT, { recursive: true });
let bad = 0;

async function open(port) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(180000);
  page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript((kinds) => {
    if (sessionStorage.getItem('hhw-set')) return;
    sessionStorage.setItem('hhw-set', '1');
    localStorage.clear();
    // (every one of the 45 owned and awakened, with the shards an awakening needs (`readAwakened` keeps no step a hero has not the
    //  shards for), so its page shows the awakened picture)
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: kinds, party: kinds.slice(0, 5), pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: Object.fromEntries(kinds.map((k) => [k, 9999])), stars: {}, xp: {}, awakened: Object.fromEntries(kinds.map((k) => [k, 1])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1 }));
  }, KINDS);
  await page.goto(`http://localhost:${port}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); window.__game.home.show('heroes'); });
  await page.waitForTimeout(600);
  return { ctx, page };
}

/** Every card a new moment tells (a tutorial: the tavern's) sent away. */
async function clear(page) {
  for (let i = 0; i < 6; i++) {
    const had = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Got it|Skip)/.test(x.textContent.trim()));
      b?.click();
      return !!b;
    });
    if (!had) break;
    await page.waitForTimeout(400);
  }
}

/** The portrait on a hero's page: opened, its picture loaded, shot to a file; returns the file. */
async function portrait(page, kind, name) {
  await clear(page);
  await page.evaluate((k) => window.__game.home.openSheet(k), kind);
  await clear(page);
  const ok = await page.waitForFunction(() => { const i = document.querySelector('.heroDetail .hpic img.heroAwakenedArt'); return i?.complete && i.naturalWidth > 0; }, null, { timeout: 15000 }).then(() => true, () => false);
  if (!ok) { bad++; console.log('FAIL', kind, name, ': the awakened picture did not load'); }
  await page.waitForTimeout(250);
  const path = `${TMP}/${kind}-${name}.png`;
  await page.locator('.heroDetail .hpic').screenshot({ path });
  // (back to the roster for the next)
  await page.keyboard.press('Escape').catch(() => {});
  return path;
}

const shots = {};
for (let i = 0; i < roots.length; i++) {
  const [name] = roots[i];
  const { ctx, page } = await open(9061 + i);
  for (const kind of name === 'after' ? KINDS : PAIRS) (shots[kind] ??= {})[name] = await portrait(page, kind, name);
  await ctx.close();
}
execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw
import json
shots = json.loads(${JSON.stringify(JSON.stringify(shots))})
pairs = ${JSON.stringify(PAIRS)}
for k in pairs:
    s = shots[k]
    if 'before' not in s: continue
    a, b = Image.open(s['before']).convert('RGB'), Image.open(s['after']).convert('RGB')
    out = Image.new('RGB', (a.width + b.width + 16, max(a.height, b.height) + 40), (18, 18, 22))
    d = ImageDraw.Draw(out)
    out.paste(a, (0, 40)); out.paste(b, (a.width + 16, 40))
    d.text((8, 12), 'before', fill=(240, 230, 200)); d.text((a.width + 24, 12), 'after', fill=(240, 230, 200))
    out.save('${OUT}/page-' + k + '.webp', quality=88)
kinds = sorted(shots)
tiles = [Image.open(shots[k]['after']).convert('RGB') for k in kinds]
tw = 300
th = round(tiles[0].height * tw / tiles[0].width)
cols = 9
sheet = Image.new('RGB', (cols * tw, -(-len(tiles) // cols) * (th + 22)), (18, 18, 22))
d = ImageDraw.Draw(sheet)
for i, (k, t) in enumerate(zip(kinds, tiles)):
    x, y = (i % cols) * tw, (i // cols) * (th + 22)
    sheet.paste(t.resize((tw, th), Image.LANCZOS), (x, y + 22))
    d.text((x + 6, y + 4), k, fill=(240, 230, 200))
sheet.save('${OUT}/page-contact.webp', quality=86)
print('wrote', len(kinds), 'portraits')
`], { stdio: 'inherit' });
console.log(bad ? `${bad} problems` : 'all pictures loaded, no page errors');
await browser.close();
for (const s of servers) s.close();
process.exit(bad ? 1 : 0);
