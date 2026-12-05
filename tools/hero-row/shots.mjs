// HERO-ROW (docs/notes/hero-row.md): the Hero Field with a small roster (6 owned) and a big one (every hero owned), at 393x852, 360x780 and
// 412x915: the opening view, and the big roster panned to the row's far end; then a short clip at 393 of a finger panning the big row
// (CLIP=1). Checks: one row, the strongest at its left end and on the opening view, the row in front of the crowd (every blob's box above
// the row's heads), a tap on a hero opens its page, and no page error. Run after `npm run web` (ROOT=<main's build> TAG=before takes
// the before shots; its checks are skipped).
//   node tools/hero-row/shots.mjs [DIR]
import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, openGame, toField, closeAll, playwright, chromiumPath, midSave, heroKinds } from '../hero-field/lib.mjs';
const dir = process.argv[2] || 'docs/samples/hero-row';
const TAG = process.env.TAG ?? 'after';
const CHECK = TAG !== 'before';
mkdirSync(dir, { recursive: true });
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const all = heroKinds();
let bad = 0;
const check = (name, ok, detail = '') => { if (!CHECK) return; console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : detail); if (!ok) bad++; };
/** A save owning `n` heroes (the mid-game save's first, then the game's order), each a level apart. */
const saveOf = (n) => {
  const s = midSave();
  s.unlocked = [...s.unlocked, ...all.filter((k) => !s.unlocked.includes(k))].slice(0, n);
  s.party = s.unlocked.slice(0, 5);
  s.xp = Object.fromEntries(s.unlocked.map((k, i) => [k, 30 * (n + 4 - i) * (n + 5 - i)]));
  return s;
};
const layOf = () => {
  const f = window.__game.home.tavern;
  const ys = f.heroes.map((h) => h.spot.y);
  const top = Math.min(...f.heroes.map((h) => h.spot.y - h.spot.fig));
  const behind = f.blobs.every((b) => b.y + b.size * 0.06 < top);
  const cam = f.camNow();
  const first = f.heroes[0];
  const sx = (first.spot.x - cam.x) * cam.s + f.vw / 2;
  return { owned: f.heroes.length, one: Math.max(...ys) - Math.min(...ys) <= 4, fig: first.spot.fig, w: f.w, vw: f.vw, behind, firstOnView: sx > 0 && sx < f.vw, leftmost: f.heroes.every((h) => h.spot.x >= first.spot.x) };
};
try {
  for (const n of [6, all.length]) {
    const tag = n === 6 ? 'small' : 'all';
    for (const [width, height] of [[393, 852], [360, 780], [412, 915]]) {
      const { context, page, errors } = await openGame(browser, port, { width, height, scale: 2, save: saveOf(n) });
      await toField(page);
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${dir}/${tag}-${TAG}-${width}.jpg`, type: 'jpeg', quality: 82 });
      if (CHECK) {
        const lay = await page.evaluate(layOf);
        check(`${tag} ${width}: one row of ${n}, the strongest at its left end and on the opening view, in front of the crowd`, lay.owned === n && lay.one && lay.leftmost && lay.firstOnView && lay.behind, JSON.stringify(lay));
        check(`${tag} ${width}: figures no smaller than before (62)`, lay.fig >= 62, String(lay.fig));
        // (a tap on the strongest hero opens its page)
        const at = await page.evaluate(() => { const f = window.__game.home.tavern; const h = f.heroes[0]; const p = f.heroOnScreen(h.kind); const b = f.canvas.getBoundingClientRect(); return [b.x + p[0], b.y + p[1] - h.spot.fig * 0.45]; });
        await page.mouse.click(at[0], at[1]);
        await page.waitForTimeout(500);
        check(`${tag} ${width}: a tap on a hero opens its page`, await page.evaluate(() => !document.getElementById('hmSheet')?.hidden));
        await page.evaluate(() => window.__game.home.closeSheet?.());
        await closeAll(page);
      }
      if (n > 6) {
        await page.evaluate(() => window.__game.home.tavern.view('right'));
        await page.waitForTimeout(700);
        await page.screenshot({ path: `${dir}/all-far-${TAG}-${width}.jpg`, type: 'jpeg', quality: 82 });
      }
      check(`${tag} ${width}: no page errors`, !errors.length, errors.join('; '));
      await context.close();
    }
  }
  // (a short clip at 393: a finger panning the big row three screens along, and back)
  if (process.env.CLIP) {
    const vdir = `${dir}/.video`;
    mkdirSync(vdir, { recursive: true });
    const { context, page } = await openGame(browser, port, { width: 393, height: 852, video: vdir, save: saveOf(all.length) });
    await toField(page);
    const cdp = await context.newCDPSession(page);
    const box = await page.locator('.hfCanvas').boundingBox();
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x: box.x + x, y: box.y + y, id })) });
    const pan = async (a, b, ms) => {
      await touch('touchStart', [a]);
      const k = Math.round(ms / 16);
      for (let i = 1; i <= k; i++) {
        await touch('touchMove', [[a[0] + ((b[0] - a[0]) * i) / k, a[1]]]);
        await page.waitForTimeout(16);
      }
      await touch('touchEnd', []);
    };
    const y = box.height * 0.8;
    await page.waitForTimeout(1500);
    for (let i = 0; i < 3; i++) await pan([box.width * 0.85, y], [box.width * 0.15, y], 900);
    await page.waitForTimeout(600);
    for (let i = 0; i < 3; i++) await pan([box.width * 0.15, y], [box.width * 0.85, y], 700);
    await page.waitForTimeout(800);
    const video = page.video();
    await context.close();
    const raw = `${vdir}/raw.webm`;
    renameSync(await video.path(), raw);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-sseof', '-9', '-i', raw, '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', `${dir}/pan-${TAG}-393.mp4`]);
    rmSync(vdir, { recursive: true, force: true });
  }
} finally {
  await browser.close();
  server.close();
}
console.log(CHECK ? (bad ? `${bad} failed` : 'all passed') : `before shots in ${dir}`);
process.exit(bad ? 1 : 0);
