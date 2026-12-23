// FIX-SPEED (docs/notes/fix-speed.md): what opening each screen costs on a throttled phone. With a mid-game save at the camp, the CPU slowed
// (4 times by default), each screen is opened twice (the first time, and again once it has been seen), and for each opening:
//   tap    the time the tap's own handler held the main thread (ms)
//   first  the time from the tap to the second frame after it (the screen is on the glass)
//   worst  the longest gap between two frames in the 2.5 s after the tap
//   long   the browser's long tasks (50 ms and over) in those 2.5 s: how many, and their sum
//   busy   once the screen has settled, the main thread's busy ms a second while it is simply shown (the browser's TaskDuration)
//   raf    animation-frame callbacks run a second while it is shown (every loop on the page, the hidden screens' too)
//
//   npm run web && node tools/fix-speed/tabs.mjs [--cpu 4] [--only castle,codex] [--json out.json]     ROOT=<another build> for the "before"
import { writeFileSync } from 'node:fs';
import { serve, launch, phone, opt } from './lib.mjs';
const CPU = Number(opt('--cpu', 4));
const ONLY = opt('--only', '');
const SCREENS = {
  overlook: () => window.__game.home.show('battle'),
  warRoom: () => window.__game.home.openArmies(),
  castle: () => window.__game.home.show('castle'),
  heroes: () => window.__game.home.show('heroes'),
  questBoard: () => window.__game.home.openQuests('board'),
  rookery: () => window.__game.home.show('recruit'),
  hall: () => window.__game.home.openHall(),
  king: () => window.__game.home.show('spells'),
  codex: () => window.__game.home.openCodex(),
  gallery: () => window.__game.home.openGallery(),
  settings: () => document.getElementById('hmGear').click(),
};
const srv = serve();
const browser = await launch();
const { context, page, cdp, errors } = await phone(browser, { extra: { eidolons: { horn: 1000, bound: ['askel', 'nivra', 'gorm', 'voltara', 'aurelan', 'vaelkhar', 'duchess'], chosen: 'askel', confirmed: true } } });
await page.addInitScript(() => {
  // (every animation-frame callback run on the page, counted)
  window.__raf = 0;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf((t) => { window.__raf++; f(t); });
});
await page.goto(`http://localhost:${srv.port()}/`, { timeout: 240000 });
await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); });
await page.waitForTimeout(2500);
const home = async () => {
  await page.evaluate(() => {
    const h = window.__game.home;
    for (let i = 0; i < 3; i++) document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose')));
    h.closeSub?.();
    h.closeSheet?.();
    h.show('battle');
  });
  await page.waitForTimeout(1800);
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await page.waitForTimeout(400);
};
await home();
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
await cdp.send('Performance.enable');
const busy = async () => {
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  const a = await m();
  const r0 = await page.evaluate(() => window.__raf);
  const t0 = Date.now();
  await page.waitForTimeout(3000);
  const b = await m();
  const r1 = await page.evaluate(() => window.__raf);
  const s = (Date.now() - t0) / 1000;
  return { busy: Math.round(((b.TaskDuration - a.TaskDuration) * 1000) / s), raf: Math.round((r1 - r0) / s) };
};
const out = {};
for (const [name, fn] of Object.entries(SCREENS)) {
  if (ONLY && !ONLY.split(',').includes(name)) continue;
  const takes = [];
  for (let i = 0; i < 2; i++) {
    // (from the camp each time, but the Overlook itself, which is opened from the Heroes tab)
    if (name === 'overlook') { await page.evaluate(() => window.__game.home.show('heroes')); await page.waitForTimeout(2000); }
    const got = await page.evaluate(async (src) => {
      const fn = new Function(`return (${src})()`);
      const gaps = [];
      const t0 = performance.now();
      fn();
      const tap = performance.now() - t0;
      let first = 0;
      await new Promise((done) => {
        let last = t0;
        let n = 0;
        const tick = () => {
          const now = performance.now();
          gaps.push(now - last);
          last = now;
          if (++n === 2) first = now - t0;
          if (now - t0 > 2500) return done();
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      await new Promise((r) => setTimeout(r, 100));
      const long = window.__long.filter((l) => l.at + l.ms >= t0 && l.at <= t0 + 2500);
      return { tap: Math.round(tap), first: Math.round(first), worst: Math.round(Math.max(...gaps)), longN: long.length, longSum: long.reduce((n, l) => n + l.ms, 0), longWorst: Math.max(0, ...long.map((l) => l.ms)) };
    }, fn.toString());
    await page.waitForTimeout(1500);
    Object.assign(got, await busy());
    takes.push(got);
    await home();
  }
  out[name] = { first: takes[0], again: takes[1] };
  console.log(name.padEnd(11), 'first', JSON.stringify(takes[0]), '\n'.padEnd(12), 'again', JSON.stringify(takes[1]));
}
out.camp = await busy();
console.log('camp at rest', JSON.stringify(out.camp), 'errors', errors.length, errors.slice(0, 3));
if (opt('--json', '')) writeFileSync(opt('--json', ''), JSON.stringify(out, null, 1));
await browser.close();
srv.server.close();
