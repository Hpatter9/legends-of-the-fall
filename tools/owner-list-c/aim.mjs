// OWNER-LIST C (docs/notes/owner-list-c.md): the aiming preview of each king's spell, as the page draws it with the spell chosen and the
// finger on a tile (`markTiles`: the tiles `spellTiles` gives, the spell's true shape, red where it harms). After `npm run web`:
//   node tools/owner-list-c/aim.mjs [--sizes 393,360,412] [--out docs/samples/owner-list-c] [spell ...]
// A fight held still (an orc wave), each spell's preview over a tile near the board's middle, the board cut from the screen: one picture a
// size, the spells in a grid, each named (`aim-<w>.webp`).
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const root = process.env.ROOT ?? 'out/web';
const PORT = Number(process.env.PORT ?? 9081);
const SIZES = opt('--sizes', '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const OUT = opt('--out', 'docs/samples/owner-list-c');
const named = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const SPELL_LIST = named.length ? named : ['meteor', 'poison', 'frost', 'hex', 'shatter', 'gale', 'snare', 'inferno', 'cinders', 'hail', 'staticShock', 'wilt', 'fallingStar', 'squall', 'smite', 'heal', 'lance', 'sunbeam'];
const TMP = 'out/olc-aim';
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });

const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const OWNED = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'relics'];
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
let errors = 0;

for (const [W, H] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { errors++; console.log(`PAGE ERROR ${e.message}`); });
  await page.addInitScript(([owned, xp, tutorials]) => {
    if (sessionStorage.getItem('aim-set')) return;
    sessionStorage.setItem('aim-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 999, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, chapel: true, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs'], ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), tutorials, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'] }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
  }, [OWNED, xpAt(30), TUTORIALS]);
  await page.goto(`http://localhost:${PORT}/`, { timeout: 300000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 300000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, #quip, .notice, .toast, #bossCard { display: none !important; }' });
  await page.evaluate((party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    g.home.go(() => {});
    g.startRun(r);
    g.autoArrange(true);
  }, OWNED);
  await page.waitForTimeout(2500);
  await page.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.offsetParent && /^(Got it|Skip|Close)/.test(b.textContent.trim())) b.click(); document.getElementById('fight').click(); });
  await page.waitForTimeout(2500);
  for (let k = 0; k < 6; k++) {
    await page.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.offsetParent && /^(Got it|Skip|Close|Continue|OK)/.test(b.textContent.trim())) b.click(); });
    await page.waitForTimeout(300);
  }
  // (held still: no step, no camera's drift)
  await page.evaluate(() => { const g = window.__game; g.sceneHold = 1; for (const u of g.b.units) u.hp = u.maxHp = 1e9; });
  await page.waitForTimeout(600);
  const shots = [];
  for (const id of SPELL_LIST) {
    const box = await page.evaluate((id) => {
      const g = window.__game;
      const b = g.b.board;
      g.spell = id;
      g.hover = [Math.floor(b.w / 2), Math.floor(b.d / 2)];
      g.markTiles();
      g.app.renderer.render(g.app.stage);
      // (round the tile under the finger: its column's box on the screen, the shape's reach either side)
      const t = g.boardView.built.tiles[g.hover[1] * b.w + g.hover[0]].getBounds();
      const cx = t.x + t.width / 2;
      const cy = t.y + t.height * 0.3;
      const [hw, hh] = [Math.min(innerWidth / 2, t.width * 3.4), t.width * 2.2];
      const x0 = Math.max(0, cx - hw);
      const y0 = Math.max(0, cy - hh);
      return [x0, y0, Math.min(innerWidth - x0, 2 * hw), Math.min(innerHeight - y0, 2 * hh)];
    }, id);
    await page.waitForTimeout(250);
    const p = `${TMP}/${id}-${W}.png`;
    await page.screenshot({ path: p, clip: { x: box[0], y: box[1], width: box[2], height: box[3] } });
    shots.push([id, p]);
  }
  await page.evaluate(() => { const g = window.__game; g.spell = null; g.hover = null; g.markTiles(); });
  // (the grid: three across, each named)
  execFileSync('python3', ['-c', `
import json
from PIL import Image, ImageDraw, ImageFont
shots = json.loads(${JSON.stringify(JSON.stringify(shots))})
ims = [(n, Image.open(p).convert('RGB')) for n, p in shots]
w, h = ims[0][1].size
s = 1.0
tw, th = int(w * s), int(h * s)
cols = 3
rows = (len(ims) + cols - 1) // cols
g = Image.new('RGB', (cols * tw, rows * (th + 34)), (20, 18, 16))
d = ImageDraw.Draw(g)
try:
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
except Exception:
    f = None
for k, (n, im) in enumerate(ims):
    x, y = (k % cols) * tw, (k // cols) * (th + 34)
    g.paste(im.resize((tw, th)), (x, y + 34))
    d.text((x + 8, y + 5), n, fill=(240, 210, 140), font=f)
g.save(${JSON.stringify(`${OUT}/aim-${W}.webp`)}, quality=82, method=6)`]);
  console.log(`${W}: ${shots.length} previews in ${OUT}/aim-${W}.webp`);
  await ctx.close();
}
rmSync(TMP, { recursive: true, force: true });
console.log(`page errors: ${errors}`);
await browser.close();
srv.close();
process.exit(errors ? 1 : 0);
