// HERO-ROW (docs/notes/hero-row.md): the locked heroes' statues and a reveal, on the real page at 393x852, 360x780 and 412x915.
//   crowd      the statues behind the rows, pinched in on the nearest (a few begun by shards in front, the rest not, the secrets farthest)
//   card       a tap on the first statue: its card
//   secret     a tap on a secret's statue: its card ("???", the hint, no button)
//   crack      a hero who has joined since the statues were last shown: its statue cracking, mid-way
//   step       ... the hero stepping down off its plinth
// Checks: the statues stand behind the rows in their order, nearest to joining first (in the nearest row); the cards say what they should (a secret no name
// and no button); the reveal plays as the field opens, glides, cracks, steps down and walks in, then is done, and opening the field again
// plays nothing (once); with motion reduced it fades; no page error. CLIP=1 also films the reveal at 393 (`reveal-393.mp4`). Run after
// `npm run web`.
//   node tools/hero-row/statues.mjs [DIR]
import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, openGame, toField, closeAll, playwright, chromiumPath, midSave, heroKinds } from '../hero-field/lib.mjs';
const dir = process.argv[2] || 'docs/samples/hero-row';
mkdirSync(dir, { recursive: true });
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const all = heroKinds();
let bad = 0;
const check = (name, ok, detail = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : detail); if (!ok) bad++; };
/** The mid-game save, a few heroes begun by shards; with `joined`, that hero owned too (fresh, so it stands at the end of the rows). */
const saveOf = (joined) => {
  const s = midSave();
  s.unlock = { lightningMage: 9, gorgon: 4, mercenary: 4, beastmaster: 1 };
  if (joined) {
    s.unlocked = [...s.unlocked, joined];
    delete s.unlock[joined];
  }
  return s;
};
const JOINED = 'lightningMage';
/** The statues as the field has them. */
const statues = (page) => page.evaluate(() => {
  const f = window.__game.home.tavern;
  const top = Math.min(...f.heroes.map((h) => h.spot.y - h.spot.fig));
  return { kinds: f.statues.map((s) => s.kind), names: f.statues.map((s) => s.words.name), plinths: f.statues.map((s) => s.words.plinth), past: f.statues.every((s) => s.spot.y < top), nearest: f.statues[0].spot.row === 0 };
});
/** Look at statue `i` (the camera on it, pinched in a little), and tap it. */
const tapStatue = async (page, i) => {
  await page.evaluate((i) => { const f = window.__game.home.tavern; const st = f.statues[i].spot; f.view({ x: st.x, y: st.y - st.fig, s: 1.8 }); }, i);
  await page.waitForTimeout(500);
  const at = await page.evaluate((i) => {
    const f = window.__game.home.tavern;
    const c = f.camNow();
    const st = f.statues[i];
    const b = f.canvas.getBoundingClientRect();
    return [b.x + (st.spot.x - c.x) * c.s + f.vw / 2, b.y + (st.spot.y - st.spot.fig * 0.8 - c.y) * c.s + f.vh / 2];
  }, i);
  await page.mouse.click(at[0], at[1]);
  await page.waitForTimeout(500);
};
const card = (page) => page.evaluate(() => {
  const m = document.getElementById('hfStatue');
  return m ? { title: m.querySelector('.omTitle')?.textContent, text: m.textContent, buttons: [...m.querySelectorAll('.omFoot button')].map((b) => b.textContent.trim()) } : null;
});
/** Wait for the reveal to reach a phase (and at least `k` through it). */
const waitPhase = async (page, phase, k = 0, ms = 20000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const r = await page.evaluate(() => window.__game.home.tavern.revealNow());
    if (r && r.phase === phase && r.k >= k) return r;
    if (!r && phase === 'done') return { phase: 'done' };
    await page.waitForTimeout(40);
  }
  return null;
};
const shownKey = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('legends.heroStatues') ?? 'null'));
try {
  for (const [width, height] of [[393, 852], [360, 780], [412, 915]]) {
    // ---- the statues, and their cards ----
    {
      const { context, page, errors } = await openGame(browser, port, { width, height, scale: 2, save: saveOf(null) });
      await toField(page);
      const st = await statues(page);
      const begun = ['lightningMage', 'gorgon', 'mercenary', 'beastmaster'];
      check(`${width}: a statue for each locked hero, behind the rows, nearest to joining first and in the nearest row`, st.kinds.length === all.length - 18 && st.past && st.nearest && st.kinds.slice(0, 4).join() === begun.join(), st.kinds.slice(0, 6).join());
      const firstSecret = st.names.indexOf('???');
      check(`${width}: the secrets last, together, as "???"`, firstSecret > 0 && st.names.slice(firstSecret).every((n) => n === '???'), st.names.join());
      check(`${width}: plinths say their shards`, /^Shards 9\/\d+$/.test(st.plinths[0]), st.plinths[0]);
      // (the crowd, pinched in on its nearest statues over the back row's heads)
      await page.evaluate(() => { const f = window.__game.home.tavern; const st = f.statues[0].spot; f.view({ x: st.x, y: st.y, s: 1.9 }); });
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${dir}/crowd-${width}.jpg`, type: 'jpeg', quality: 82 });
      await tapStatue(page, 0);
      let c = await card(page);
      check(`${width}: a statue's card: its name, class, how it joins, its shards, and the way to the Recruit tab`, !!c && c.title === st.names[0] && /9 of \d+ shards/.test(c.text) && /Recruit tab/.test(c.text) && c.buttons.some((b) => /Recruit/.test(b)), JSON.stringify(c));
      await page.screenshot({ path: `${dir}/card-${width}.jpg`, type: 'jpeg', quality: 82 });
      await closeAll(page);
      await tapStatue(page, st.kinds.length - 1);
      c = await card(page);
      check(`${width}: a secret's card: "???", its hint, no button but Close`, !!c && c.title === '???' && c.buttons.length === 1 && /close/i.test(c.buttons[0]), JSON.stringify(c));
      await page.screenshot({ path: `${dir}/secret-${width}.jpg`, type: 'jpeg', quality: 82 });
      await closeAll(page);
      check(`${width}: no page errors`, !errors.length, errors.join('; '));
      await context.close();
    }
    // ---- a reveal: the Lightning Mage joined since the statues were last shown ----
    {
      const film = process.env.CLIP && width === 393;
      const vdir = `${dir}/.video`;
      if (film) mkdirSync(vdir, { recursive: true });
      const shown = saveOf(null);
      const locked = all.filter((k) => !shown.unlocked.includes(k));
      // (the film's clock starts as the page is made)
      const t0 = Date.now();
      const { context, page, errors } = await openGame(browser, port, {
        width, height, scale: film ? 1 : 2, save: saveOf(JOINED), ...(film ? { video: vdir } : {}),
        setup: `localStorage.setItem('legends.heroStatues', ${JSON.stringify(JSON.stringify([JOINED, ...locked.filter((k) => k !== JOINED)]))}); window.__game.home.tavern.update(window.__game.meta)`,
      });
      await toField(page);
      const opened = (Date.now() - t0) / 1000;
      const first = await page.evaluate(() => window.__game.home.tavern.revealNow());
      check(`${width}: the reveal plays as the field opens`, !!first && first.kind === 'lightningMage', JSON.stringify(first));
      const crack = await waitPhase(page, 'crack', 0.5);
      await page.screenshot({ path: `${dir}/crack-${width}.jpg`, type: 'jpeg', quality: 82 });
      check(`${width}: it cracks`, !!crack && crack.kind === JOINED, JSON.stringify(crack));
      // (written as it began: leaving now would not play it again)
      check(`${width}: the statues noted as shown as it begins`, !(await shownKey(page)).includes(JOINED));
      const step = await waitPhase(page, 'step', 0.4);
      await page.screenshot({ path: `${dir}/step-${width}.jpg`, type: 'jpeg', quality: 82 });
      check(`${width}: the hero steps down`, !!step);
      check(`${width}: then walks to its place`, !!(await waitPhase(page, 'walk')));
      check(`${width}: and the reveal is done`, !!(await waitPhase(page, 'done')));
      await page.waitForTimeout(600);
      const after = await page.evaluate((k) => { const f = window.__game.home.tavern; const h = f.heroes.find((x) => x.kind === k); const c = f.camNow(); return { inRow: !!h, statue: f.statues.some((s) => s.kind === k), onView: !!h && Math.abs(h.spot.x - c.x) < f.vw / 2 }; }, JOINED);
      check(`${width}: the hero stands in the row, its statue gone, the camera on it`, after.inRow && !after.statue && after.onView, JSON.stringify(after));
      await page.screenshot({ path: `${dir}/joined-${width}.jpg`, type: 'jpeg', quality: 82 });
      // (opened again: nothing plays)
      await page.evaluate(() => window.__game.home.show('battle'));
      await page.waitForTimeout(500);
      await toField(page);
      await page.waitForTimeout(300);
      check(`${width}: opened again, it does not play again`, !(await page.evaluate(() => window.__game.home.tavern.revealNow())));
      check(`${width}: no page errors through the reveal`, !errors.length, errors.join('; '));
      const video = film ? page.video() : null;
      await context.close();
      if (video) {
        const raw = `${vdir}/raw.webm`;
        renameSync(await video.path(), raw);
        // (the reveal from the field's opening, about eight seconds)
        execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(Math.max(0, opened - 1.6)), '-t', '8', '-i', raw, '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', `${dir}/reveal-393.mp4`]);
        rmSync(vdir, { recursive: true, force: true });
      }
    }
  }
  // ---- motion reduced: a fade ----
  {
    const shown = saveOf(null);
    const locked = all.filter((k) => !shown.unlocked.includes(k));
    const { context, page, errors } = await openGame(browser, port, { width: 393, height: 852, reduced: true, save: saveOf(JOINED), setup: `localStorage.setItem('legends.heroStatues', ${JSON.stringify(JSON.stringify(locked))}); window.__game.home.tavern.update(window.__game.meta)` });
    await toField(page);
    const fade = await page.evaluate(() => window.__game.home.tavern.revealNow());
    check('reduced motion: the reveal is a fade', !!fade, JSON.stringify(fade));
    check('reduced motion: and is done', !!(await waitPhase(page, 'done', 0, 5000)));
    check('reduced motion: no page errors', !errors.length, errors.join('; '));
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
