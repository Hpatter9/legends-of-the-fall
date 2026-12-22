// IPHONE-MEMORY (docs/notes/iphone-memory.md): what the half-size spell atlases cost the eye. The same fight on two pages at 393 x 852 and
// 2 device pixels (COOL-RUN's cap): one as a desktop browser (the full atlases), one as an iPhone (a device short of memory: the half
// copies). The page's clock is stepped by hand, so each spell is cast and photographed at the same moment of the same fight on both.
// Writes docs/samples/iphone-memory/spells-full-vs-half.png (each spell's crop, full on the left, half on the right).
//
//   npm run web && node tools/iphone-memory/spells.mjs
import { execFileSync } from 'node:child_process';
import { serve, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';

const OUT = 'docs/samples/iphone-memory';
const SPELLS = (process.env.SPELLS ?? 'meteor,heal,iceShard,shield,smite').split(',');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const crops = {};
for (const [name, ua] of [['full', undefined], ['half', IPHONE]]) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block', ...(ua ? { userAgent: ua } : {}) });
  const page = await ctx.newPage();
  await page.addInitScript((s) => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', '1'); localStorage.clear(); localStorage.setItem('legends.meta', JSON.stringify(s)); localStorage.setItem('legends.homeTip', '1'); localStorage.setItem('lotf-tips-off', '1'); localStorage.setItem('legends.settings', JSON.stringify({ music: 0, effects: 0, cinematics: false, quips: false, shake: false, numbers: false })); }, midSave());
  // (the page's clock stepped by hand, 33 ms a frame, as the freeze-fix soak steps it, then drawn once)
  await page.addInitScript(() => { window.__run = (ms) => { const g = window.__game; for (let t = 0; t < ms; t += 33) g.frame(33, 33); g.app.renderer.render(g.app.stage); }; });
  await page.goto(`http://localhost:${port}/`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 180000 });
  await page.waitForTimeout(4000);
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await page.evaluate(async () => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 777, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: ['knight', 'cleric', 'archer', 'wizard', 'samurai'].map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    await new Promise((ok) => setTimeout(ok, 800));
    g.autoArrange(true);
  });
  // (the art loaded before the fight: the atlases come in behind the game)
  await page.waitForTimeout(8000);
  await page.evaluate(() => { document.getElementById('fight').click(); });
  for (let i = 0; i < 5; i++) await page.evaluate(() => { const c = document.getElementById('tutorialCard'); if (c && !c.hidden && c.offsetParent) [...c.querySelectorAll('button')].pop()?.click(); document.getElementById('bossCard')?.click(); });
  await page.evaluate(() => { document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))); window.__game.app.ticker.stop(); window.__run(1500); });
  await page.waitForTimeout(500);
  crops[name] = [];
  for (const id of SPELLS) {
    const box = await page.evaluate((id) => {
      const g = window.__game, b = g.b;
      b.spells.mana = 999;
      for (const k of Object.keys(b.spells.ready)) b.spells.ready[k] = 0;
      const foes = b.units.filter((u) => u.alive && u.side === 'foe');
      const heroes = b.units.filter((u) => u.alive && u.side === 'hero');
      const at = (['heal', 'shield'].includes(id) ? heroes : foes)[0];
      if (!at) return null;
      const shut = () => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose')));
      shut();
      const ok = window.__castSpell(b, id, at.u, at.v);
      window.__run(350);
      shut();
      g.app.renderer.render(g.app.stage);
      const s = g.sprites.get(at.id);
      const r = g.app.canvas.getBoundingClientRect();
      const k = r.width / g.app.screen.width;
      const bb = s?.root.getBounds();
      return ok && bb ? { x: r.left + ((bb.minX + bb.maxX) / 2) * k, y: r.top + ((bb.minY + bb.maxY) / 2) * k } : null;
    }, id);
    if (!box) { console.log(name, id, 'not cast'); continue; }
    await page.waitForTimeout(250);
    const file = `out/iphone-memory/spell-${name}-${id}.png`;
    await page.screenshot({ path: file, clip: { x: Math.max(0, box.x - 110), y: Math.max(0, box.y - 120), width: 220, height: 200 } });
    crops[name].push([id, file]);
    await page.evaluate(() => window.__run(2500));
  }
  await ctx.close();
}
await browser.close();
server.close();
const pairs = SPELLS.map((id) => [id, crops.full.find((c) => c[0] === id)?.[1], crops.half.find((c) => c[0] === id)?.[1]]).filter((p) => p[1] && p[2]);
execFileSync('python3', ['-c', `
import sys, json
from PIL import Image, ImageDraw
pairs = json.loads(sys.argv[1])
ims = [(i, Image.open(a), Image.open(b)) for i, a, b in pairs]
w, h = ims[0][1].size
out = Image.new('RGB', (w * 2 + 30, (h + 24) * len(ims)), (24, 26, 30))
d = ImageDraw.Draw(out)
for n, (i, a, b) in enumerate(ims):
    y = n * (h + 24)
    d.text((6, y + 5), i + ': full atlas (left), half atlas on a device short of memory (right)', fill=(230, 225, 200))
    out.paste(a.convert('RGB'), (0, y + 22)); out.paste(b.convert('RGB'), (w + 30, y + 22))
out.save('${OUT}/spells-full-vs-half.png')
`, JSON.stringify(pairs)]);
console.log('spells compared:', pairs.map((p) => p[0]).join(', '));
