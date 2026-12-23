// SHADOW-SCENES: a film measuring the phone it plays on, in the built page (this machine is a slow one, so its films go over to stiller moves):
//   node tools/shadow-scenes/pace.mjs [web dir] [out dir]
// Plays two films by the real clock: the first is measured and changes over in the middle; the second begins as the first ended. Takes a still a
// second round the change, counts the frames drawn a second before and after, and prints what Settings, Diagnostics says.
import { mkdirSync } from 'node:fs';
import { begin, launch, open, serve, six } from './lib.mjs';
const [root = 'out/web', out = 'out/shadow-scenes/pace'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
mkdirSync(out, { recursive: true });
const films = six();
const srv = await serve(root, 8867);
const browser = await launch();
const page = await open(browser, 8867, 360);
let bad = 0;
for (const [n, id] of ['quest', 'talk'].entries()) {
  await begin(page, films[id].play, 'shadow', null);
  await page.waitForFunction(() => window.__game.scenes.run?.shadow?.wide > 0 && document.querySelector('.shStage'));
  const rows = [];
  for (let s = 0; s < 12; s++) {
    const r = await page.evaluate(async () => {
      const sh = window.__game.scenes.run?.shadow;
      if (!sh) return null;
      let drew = 0;
      const was = sh.draw;
      sh.draw = function (...a) { drew++; return was.apply(this, a); };
      await new Promise((ok) => setTimeout(ok, 1000));
      delete sh.draw;
      return { drew, stiller: sh.pace.stiller, fps: sh.pace.fps, w: sh.wide };
    });
    if (!r) break;
    rows.push(r);
    await page.screenshot({ path: `${out}/${id}-${String(s).padStart(2, '0')}.png` });
  }
  console.log(id, rows.map((r) => `${r.drew}${r.stiller ? 's' : ''}@${r.w}`).join(' '));
  if (n && !rows[0].stiller) bad++;
  await page.evaluate(() => document.querySelector('.csSkip')?.click());
  await page.waitForFunction(() => window.__over !== null);
}
console.log(await page.evaluate(() => localStorage.getItem('legends.films')));
console.log(page.faults.length ? page.faults : 'no faults', bad ? 'the second film did not begin in stiller moves' : '');
await browser.close();
srv.close();
process.exit(bad || page.faults.length ? 1 : 0);
