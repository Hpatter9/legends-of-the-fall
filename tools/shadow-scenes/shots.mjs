// SHADOW-SCENES: stills of the six films, each beat at a moment of its own, laid out by film:
//   node tools/shadow-scenes/shots.mjs [web dir] [out dir] [--only=quest,march] [--w=360] [--calm] [--at=0.6] (how far into each beat)
import { mkdirSync } from 'node:fs';
import { arg, begin, has, launch, open, serve, six } from './lib.mjs';
const [root = 'out/web', out = 'out/shadow-scenes/shots'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const w = Number(arg('w', 360));
const port = Number(arg('port', 8861));
const films = six();
const only = arg('only', Object.keys(films).join(',')).split(',');
const srv = await serve(root, port);
const browser = await launch();
const page = await open(browser, port, w, { reducedMotion: has('calm') ? 'reduce' : 'no-preference' });
mkdirSync(out, { recursive: true });
let bad = 0;
for (const id of only) {
  await begin(page, films[id].play);
  await page.waitForFunction(() => document.querySelector('.pcRoot') && !(parseFloat(document.querySelector('.pcVeil')?.style.getPropertyValue('--black') || '0') >= 1 && !document.querySelector('.pcText')?.textContent), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(500);
  if (!(await page.evaluate(() => !!document.querySelector('.pcRoot.shadow canvas.shStage')))) { bad++; console.log(id, 'NOT THE SHADOW PLAY'); }
  const beats = films[id].shots.flatMap((s, i) => Array.from({ length: Math.max(1, s.lines?.length ?? 0) }, (_, b) => [i, b, s.lines?.[b], s.hold ?? 2.5]));
  let n = 0;
  for (const [i, b, line, hold] of beats) {
    const t = Number(arg('at', 0)) || (line ? Math.min(2.4, 0.6 + line.text.length / 38) : hold * 0.8);
    await page.evaluate((a) => window.__game.scenes.seek(...a), [i, b, t]);
    await page.waitForTimeout(450);
    await page.screenshot({ path: `${out}/${id}-${String(++n).padStart(2, '0')}-${w}${has('calm') ? '-calm' : ''}.png` });
  }
  console.log(id, n, 'stills');
}
for (const f of page.faults) console.log('FAULT', f);
await browser.close();
srv.close();
process.exit(bad || page.faults.length ? 1 : 0);
