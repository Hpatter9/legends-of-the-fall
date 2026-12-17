// RAVENS stage 3 (docs/notes/ravens-3.md, in place of tools/hero-row/): the Hero Field's horizon and a hero's walk-in, on the real page at
// 393x852, 360x780 and 412x915. Shots, into DIR (docs/samples/ravens-3 by default):
//   horizon    the far fires behind the rows, pinched in on the nearest (a few heroes some pleas have reached in front, the secrets farthest)
//   card       a tap on the first far hero: its card, with its pleas and its Letters
//   secret     a secret's circling raven over its fire, pinched in; and its card ("???", the hint, no button)
//   rise       a hero who has answered since the horizon was last shown, rising from its fire
//   walk       ... walking in along the road holding its letter
//   joined     ... standing in the rows
//   letters    an owned hero's sheet, scrolled to its Letters (all four)
// Checks: the far heroes stand behind the rows in their order, nearest to answering first (in the nearest row); the words say their pleas;
// the cards say what they should (a secret no name, no letters and no button); the arrival plays as the field opens, glides, rises, walks in,
// then is done, and opening the field again plays nothing (once); with motion reduced it fades; no page error. CLIP=1 also films the walk-in
// at 393 (`walk-in-393.mp4`). Run after `npm run web`.
//   node tools/ravens/horizon.mjs [DIR]
import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, openGame, toField, closeAll, playwright, chromiumPath, midSave, heroKinds } from '../hero-field/lib.mjs';
const dir = process.argv[2] || 'docs/samples/ravens-3';
mkdirSync(dir, { recursive: true });
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const all = heroKinds();
let bad = 0;
const check = (name, ok, detail = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : detail); if (!ok) bad++; };
/** The mid-game save, a few heroes some pleas have reached; with `joined`, that hero owned too. */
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
const horizon = (page) => page.evaluate(() => {
  const f = window.__game.home.tavern;
  const top = Math.min(...f.heroes.map((h) => h.spot.y - h.spot.fig));
  return { kinds: f.statues.map((s) => s.kind), names: f.statues.map((s) => s.words.name), plates: f.statues.map((s) => s.words.plate), past: f.statues.every((s) => s.spot.y < top), nearest: f.statues[0].spot.row === 0 };
});
/** Look at far hero `i` (the camera on it, pinched in), and tap it. */
const look = async (page, i, s = 2.2) => {
  // (a word of advice or other card that came up over the field is closed first, as a player would)
  await closeAll(page);
  await page.evaluate(([i, s]) => { const f = window.__game.home.tavern; const st = f.statues[i].spot; f.view({ x: st.x, y: st.y - st.fig, s }); }, [i, s]);
};
const tapFar = async (page, i) => {
  await look(page, i, 1.8);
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
  return m ? { title: m.querySelector('.omTitle')?.textContent, text: m.textContent, letters: m.querySelectorAll('.heroLetter').length, buttons: [...m.querySelectorAll('.omFoot button')].map((b) => b.textContent.trim()), fits: (() => { const r = m.querySelector('.omCard, .omPanel, section, div')?.getBoundingClientRect(); return !r || r.bottom <= innerHeight + 1; })() } : null;
});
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
const shot = async (page, name) => page.screenshot({ path: `${dir}/${name}.jpg`, type: 'jpeg', quality: 82 });
try {
  for (const [width, height] of [[393, 852], [360, 780], [412, 915]]) {
    // ---- the horizon, and its cards ----
    {
      const { context, page, errors } = await openGame(browser, port, { width, height, scale: 2, save: saveOf(null) });
      await toField(page);
      const h = await horizon(page);
      const begun = ['lightningMage', 'gorgon', 'mercenary', 'beastmaster'];
      check(`${width}: a far fire for each hero still to answer, behind the rows, nearest to answering first and in the nearest row`, h.kinds.length === all.length - 18 && h.past && h.nearest && h.kinds.slice(0, 4).join() === begun.join(), h.kinds.slice(0, 6).join());
      const firstSecret = h.names.indexOf('???');
      check(`${width}: the secrets last, together, as "???"`, firstSecret > 0 && h.names.slice(firstSecret).every((n) => n === '???'), h.names.join());
      check(`${width}: the words say the pleas`, /^Pleas 9\/\d+$/.test(h.plates[0]), h.plates[0]);
      await page.evaluate(() => window.__game.home.tavern.view('home'));
      await page.waitForTimeout(600);
      await shot(page, `field-${width}`);
      await look(page, 0, 1.9);
      await page.waitForTimeout(900);
      await shot(page, `horizon-${width}`);
      await tapFar(page, 0);
      let c = await card(page);
      check(`${width}: a far hero's card: its name, pleas, letters and the way to the Rookery`, !!c && c.title === h.names[0] && /Pleas received 9\/\d+/.test(c.text) && /Letters/.test(c.text) && c.letters >= 2 && c.buttons.some((b) => /Rookery/.test(b)), JSON.stringify(c));
      check(`${width}: the card fits the screen`, !!c?.fits);
      await shot(page, `card-${width}`);
      await closeAll(page);
      const last = h.kinds.length - 1;
      await look(page, last, 2.4);
      await page.waitForTimeout(900);
      await shot(page, `secret-${width}`);
      await tapFar(page, last);
      c = await card(page);
      check(`${width}: a secret's card: "???", its hint, no letters, no button but Close`, !!c && c.title === '???' && c.letters === 0 && c.buttons.length === 1 && /close/i.test(c.buttons[0]), JSON.stringify(c));
      await shot(page, `secret-card-${width}`);
      await closeAll(page);
      // ---- an owned hero's sheet: its Letters ----
      await closeAll(page);
      await page.evaluate(() => window.__game.home.tavern.view('home'));
      await page.waitForTimeout(400);
      const kind = await page.evaluate(() => window.__game.home.tavern.heroes[0].kind);
      const at = await page.evaluate((k) => { const f = window.__game.home.tavern; const p = f.heroOnScreen(k); const b = f.canvas.getBoundingClientRect(); const h = f.heroes.find((x) => x.kind === k); return [b.x + p[0], b.y + p[1] - h.spot.fig * f.camNow().s * 0.5]; }, kind);
      await page.mouse.click(at[0], at[1]);
      await page.waitForTimeout(900);
      const letters = await page.evaluate(() => {
        const box = document.querySelector('.heroLetters');
        if (!box) return null;
        box.scrollIntoView({ block: 'center' });
        return { n: box.querySelectorAll('.heroLetter').length, heads: [...box.querySelectorAll('figcaption')].map((x) => x.textContent) };
      });
      check(`${width}: an owned hero's sheet has its Letters, all four`, !!letters && letters.n === 4, JSON.stringify(letters));
      await page.waitForTimeout(400);
      await shot(page, `letters-${width}`);
      check(`${width}: no page errors`, !errors.length, errors.join('; '));
      await context.close();
    }
    // ---- a walk-in: the Lightning Mage answered since the horizon was last shown ----
    {
      const film = process.env.CLIP && width === 393;
      const vdir = `${dir}/.video`;
      if (film) mkdirSync(vdir, { recursive: true });
      const shown = saveOf(null);
      const waiting = all.filter((k) => !shown.unlocked.includes(k));
      const t0 = Date.now();
      const { context, page, errors } = await openGame(browser, port, {
        width, height, scale: film ? 1 : 2, save: saveOf(JOINED), ...(film ? { video: vdir } : {}),
        setup: `localStorage.setItem('legends.heroStatues', ${JSON.stringify(JSON.stringify([JOINED, ...waiting.filter((k) => k !== JOINED)]))}); window.__game.home.tavern.update(window.__game.meta)`,
      });
      await toField(page);
      const opened = (Date.now() - t0) / 1000;
      const first = await page.evaluate(() => window.__game.home.tavern.revealNow());
      check(`${width}: the walk-in plays as the field opens`, !!first && first.kind === JOINED, JSON.stringify(first));
      check(`${width}: the horizon noted as shown as it begins`, !(await shownKey(page)).includes(JOINED));
      const rise = await waitPhase(page, 'rise', 0.6);
      await shot(page, `rise-${width}`);
      check(`${width}: it rises from its fire`, !!rise);
      const walk = await waitPhase(page, 'walk', 0.35);
      await shot(page, `walk-${width}`);
      check(`${width}: then walks in along the road`, !!walk);
      check(`${width}: and the walk-in is done`, !!(await waitPhase(page, 'done')));
      await page.waitForTimeout(600);
      const after = await page.evaluate((k) => { const f = window.__game.home.tavern; const h = f.heroes.find((x) => x.kind === k); const c = f.camNow(); return { inRow: !!h, far: f.statues.some((s) => s.kind === k), onView: !!h && Math.abs(h.spot.x - c.x) < f.vw / 2 }; }, JOINED);
      check(`${width}: the hero stands in the rows, its fire gone, the camera on it`, after.inRow && !after.far && after.onView, JSON.stringify(after));
      await shot(page, `joined-${width}`);
      await page.evaluate(() => window.__game.home.show('battle'));
      await page.waitForTimeout(500);
      await toField(page);
      await page.waitForTimeout(300);
      check(`${width}: opened again, it does not play again`, !(await page.evaluate(() => window.__game.home.tavern.revealNow())));
      check(`${width}: no page errors through the walk-in`, !errors.length, errors.join('; '));
      const video = film ? page.video() : null;
      await context.close();
      if (video) {
        const raw = `${vdir}/raw.webm`;
        renameSync(await video.path(), raw);
        execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(Math.max(0, opened - 1.6)), '-t', '8', '-i', raw, '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', `${dir}/walk-in-393.mp4`]);
        rmSync(vdir, { recursive: true, force: true });
      }
    }
  }
  // ---- motion reduced: a fade ----
  {
    const shown = saveOf(null);
    const waiting = all.filter((k) => !shown.unlocked.includes(k));
    const { context, page, errors } = await openGame(browser, port, { width: 393, height: 852, reduced: true, save: saveOf(JOINED), setup: `localStorage.setItem('legends.heroStatues', ${JSON.stringify(JSON.stringify(waiting))}); window.__game.home.tavern.update(window.__game.meta)` });
    await toField(page);
    const fade = await page.evaluate(() => window.__game.home.tavern.revealNow());
    check('reduced motion: the walk-in is a fade', !!fade && fade.phase === 'fade', JSON.stringify(fade));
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
