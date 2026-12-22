// FIX-SPEED 2 (docs/notes/fix-speed.md): does the intro play for a new player on a slow phone with a fast line, who taps Begin a second and a
// half after the title is up? The fight's pictures are at hand then, and all their work can land on the film's first moments; the player gives
// a film up after four seconds with no frame. Several starts at each slowness of the CPU: how many played, and Begin to the film moving.
//   npm run web && node tools/fix-speed/begin.mjs [--cpus 4,8] [--runs 5]     ROOT=<another build>
import { serve, launch, phone, opt, root, mid } from './lib.mjs';
const srv = serve();
const browser = await launch();
let bad = 0;
for (const cpu of opt('--cpus', '4,8').split(',').map(Number)) {
  const took = [], worst = [];
  const runs = Number(opt('--runs', 5));
  for (let i = 0; i < runs; i++) {
    const { context, page, cdp } = await phone(browser, { withSave: false });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    await page.goto(`http://localhost:${srv.port()}/`, { waitUntil: 'commit', timeout: 120000 });
    await page.waitForSelector('#titleBeat .omPrimary', { timeout: 120000 });
    await page.waitForTimeout(1500);
    const got = await page.evaluate(() => new Promise((done) => {
      const t0 = performance.now();
      let last = t0, gap = 0;
      document.querySelector('#titleBeat .omPrimary').click();
      const tick = () => {
        const now = performance.now();
        const v = document.querySelector('#filmHost video');
        if (v) gap = Math.max(gap, now - last);
        last = now;
        if (v && v.currentTime > 0.05) return done({ ms: Math.round(now - t0), gap: Math.round(gap) });
        if (document.getElementById('kingPick') || now - t0 > 40000) return done(null);
        setTimeout(tick, 30);
      };
      tick();
    }));
    if (got) { took.push(got.ms); worst.push(got.gap); } else bad++;
    await context.close();
  }
  console.log(`${root} CPU x${cpu}: played ${took.length} of ${runs}; Begin to the film moving, middle ${mid(took)} ms, most ${Math.max(0, ...took)}; the page held at a stretch before it moved, most ${Math.max(0, ...worst)} ms`);
}
await browser.close();
process.exit(bad ? 1 : 0);
