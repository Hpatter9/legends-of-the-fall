// CALM-IDLES (docs/notes/calm-idles.md): the Hero Field at rest at 393x852, filmed for six seconds with Kian (the Mercenary) and Itzel
// (the Beastmaster) owned and strongest, so the field opens on them; and a close-up of each, a frame every 100 ms for 3.6 s (one breath),
// laid side by side in a strip. Run after `npm run web` (ROOT=<dir> films another build, as main's for a before).
//   node tools/calm-idles/clip.mjs [DIR] [TAG]   -> DIR/field-TAG.webm, DIR/kian-TAG.png, DIR/itzel-TAG.png
import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, openGame, toField, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';
const dir = process.argv[2] || 'docs/samples/calm-idles';
const tag = process.argv[3] || 'after';
mkdirSync(`${dir}/.video`, { recursive: true });
const save = midSave();
save.unlocked = ['mercenary', 'beastmaster', ...save.unlocked];
save.party = save.unlocked.slice(0, 5);
save.xp = Object.fromEntries(save.unlocked.map((k, i) => [k, 30 * (30 - i) * (31 - i)]));
const server = serve();
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const { context, page, errors } = await openGame(browser, server.address().port, { width: 393, height: 852, video: `${dir}/.video`, save });
await toField(page);
await page.waitForTimeout(6000);
// (the close-ups: each hero's box about its feet, a frame a tenth of a second)
for (const [kind, name] of [['mercenary', 'kian'], ['beastmaster', 'itzel']]) {
  const at = await page.evaluate((k) => {
    const f = window.__game.home.tavern;
    const h = f.heroes.find((x) => x.kind === k);
    const feet = f.heroOnScreen(k);
    const box = document.querySelector('.hfCanvas').getBoundingClientRect();
    return feet && { x: box.x + feet[0], y: box.y + feet[1], fig: h.spot.fig * f.camNow().s };
  }, kind);
  if (!at) { console.log(`${name}: not on the field`); continue; }
  const w = Math.round(at.fig * 1.3), h = Math.round(at.fig * 1.2);
  const clip = { x: Math.max(0, Math.round(at.x - w / 2)), y: Math.max(0, Math.round(at.y - at.fig * 1.1)), width: w, height: h };
  const shots = [];
  for (let i = 0; i < 36; i++) {
    const p = `${dir}/.video/${name}-${i}.png`;
    await page.screenshot({ path: p, clip });
    shots.push(p);
    await page.waitForTimeout(100);
  }
  // (every third frame of the 36, twelve in a row: enough to see a weapon change hands or a pose swing)
  const pick = shots.filter((_, i) => i % 3 === 0);
  execFileSync('python3', ['-c', `
import sys
from PIL import Image
ims=[Image.open(p).convert('RGB') for p in sys.argv[2:]]
w,h=ims[0].size
out=Image.new('RGB',(w*len(ims),h))
for i,im in enumerate(ims): out.paste(im,(i*w,0))
out=out.resize((out.width*2,out.height*2),Image.NEAREST)
out.save(sys.argv[1])`, `${dir}/${name}-${tag}.png`, ...pick]);
}
const video = page.video();
await context.close();
renameSync(await video.path(), `${dir}/field-${tag}.webm`);
rmSync(`${dir}/.video`, { recursive: true, force: true });
await browser.close();
server.close();
console.log(errors.length ? `errors: ${errors.join('; ')}` : `${dir}/field-${tag}.webm, kian-${tag}.png, itzel-${tag}.png`);
