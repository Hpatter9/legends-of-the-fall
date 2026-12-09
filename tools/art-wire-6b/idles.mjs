// ART-WIRE-6b (docs/notes/art-wire-6b.md): Ayame (the Kunoichi) and Edmund (the Tyrant) idling on the Heroes tab with their painted calm
// idles, at 393x852, 360x780 and 412x915, both owned and strongest, so the field opens on them: the field (`idles-field-<w>.jpg`) and a
// strip of each one's breath, a frame every 300 ms for 3.6 s (`idle-<name>-<w>.jpg`). Fails on a page error or a hero not on the field.
//
//   npm run web && node tools/art-wire-6b/idles.mjs
import { mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, openGame, toField, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';

const OUT = process.env.OUT ?? 'docs/samples/art-wire-6b';
const TMP = `${OUT}/.idles`;
mkdirSync(TMP, { recursive: true });
const SIZES = [[393, 852], [360, 780], [412, 915]];
const HEROES = [['kunoichi', 'ayame'], ['tyrant', 'edmund']];
const save = midSave();
save.unlocked = [...new Set(['kunoichi', 'tyrant', ...save.unlocked])];
save.party = save.unlocked.slice(0, 5);
save.xp = Object.fromEntries(save.unlocked.map((k, i) => [k, 30 * (30 - i) * (31 - i)]));
const server = serve();
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
for (const [W, H] of SIZES) {
  const { context, page, errors } = await openGame(browser, server.address().port, { width: W, height: H, scale: 2, save });
  await toField(page);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/idles-field-${W}.jpg`, type: 'jpeg', quality: 85 });
  for (const [kind, name] of HEROES) {
    const at = await page.evaluate((k) => {
      const f = window.__game.home.tavern;
      const h = f.heroes.find((x) => x.kind === k);
      const feet = f.heroOnScreen(k);
      const box = document.querySelector('.hfCanvas').getBoundingClientRect();
      return feet && { x: box.x + feet[0], y: box.y + feet[1], fig: h.spot.fig * f.camNow().s };
    }, kind);
    if (!at) { console.log(`FAIL ${W}: ${name} is not on the field`); bad++; continue; }
    const w = Math.round(at.fig * 1.4), h = Math.round(at.fig * 1.25);
    const clip = { x: Math.max(0, Math.round(at.x - w / 2)), y: Math.max(0, Math.round(at.y - at.fig * 1.15)), width: Math.min(w, W), height: h };
    const shots = [];
    for (let i = 0; i < 12; i++) {
      const p = `${TMP}/${name}-${i}.png`;
      await page.screenshot({ path: p, clip });
      shots.push(p);
      await page.waitForTimeout(300);
    }
    execFileSync('python3', ['-c', `
import sys
from PIL import Image
ims=[Image.open(p).convert('RGB') for p in sys.argv[2:]]
w,h=ims[0].size
out=Image.new('RGB',(w*len(ims),h))
for i,im in enumerate(ims): out.paste(im,(i*w,0))
out.save(sys.argv[1], quality=85)`, `${OUT}/idle-${name}-${W}.jpg`, ...shots]);
    console.log(`ok   ${W}: ${name} idling`);
  }
  if (errors.length) { console.log(`FAIL ${W}: ${errors.join('; ')}`); bad++; }
  await context.close();
}
rmSync(TMP, { recursive: true, force: true });
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
