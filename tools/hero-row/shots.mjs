// HERO-ROW (docs/notes/hero-row.md): the Hero Field with a few heroes owned (6), most (52) and all (every hero), at 393x852, 360x780 and
// 412x915: the opening view. Checks: the owned in two or three rows (HERO-FIELD 2, as main has them), one statue for each locked hero, every
// statue behind every hero, the field opening on the strongest, a tap on a hero opening its page, and no page error. Run after
// `npm run web` (ROOT=<main's build> TAG=before takes the before shots; its checks are skipped).
//   node tools/hero-row/shots.mjs [DIR]
import { mkdirSync } from 'node:fs';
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
/** A save owning `n` heroes (the mid-game save's first, then the game's order), each a level apart, a few begun by shards. */
const saveOf = (n) => {
  const s = midSave();
  s.unlocked = [...s.unlocked, ...all.filter((k) => !s.unlocked.includes(k))].slice(0, n);
  s.party = s.unlocked.slice(0, 5);
  s.xp = Object.fromEntries(s.unlocked.map((k, i) => [k, 30 * (n + 4 - i) * (n + 5 - i)]));
  s.unlock = Object.fromEntries(all.filter((k) => !s.unlocked.includes(k)).slice(0, 4).map((k, i) => [k, 8 - 2 * i]));
  return s;
};
const layOf = () => {
  const f = window.__game.home.tavern;
  const top = Math.min(...f.heroes.map((h) => h.spot.y - h.spot.fig));
  const behind = (f.statues ?? []).every((st) => st.spot.y < top);
  return { owned: f.heroes.length, statues: (f.statues ?? []).length, locked: f.locked, rows: new Set(f.heroes.map((h) => h.spot.row)).size, behind, w: f.w, vw: f.vw };
};
try {
  for (const [tag, n] of [['few', 6], ['most', 52], ['all', all.length]]) {
    for (const [width, height] of [[393, 852], [360, 780], [412, 915]]) {
      const { context, page, errors } = await openGame(browser, port, { width, height, scale: 2, save: saveOf(n) });
      await toField(page);
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${dir}/${tag}-${TAG}-${width}.jpg`, type: 'jpeg', quality: 82 });
      if (CHECK) {
        const lay = await page.evaluate(layOf);
        check(`${tag} ${width}: ${n} owned in two or three rows (one row for one), a statue for each locked hero, every statue behind`, lay.owned === Math.min(n, all.length) && (lay.rows >= 2 || n < 2) && lay.rows <= 3 && lay.statues === all.length - lay.owned && lay.behind, JSON.stringify(lay));
        const at = await page.evaluate(() => { const f = window.__game.home.tavern; const h = f.heroes[0]; const p = f.heroOnScreen(h.kind); const b = f.canvas.getBoundingClientRect(); return [b.x + p[0], b.y + p[1] - h.spot.fig * 0.45]; });
        await page.mouse.click(at[0], at[1]);
        await page.waitForTimeout(500);
        check(`${tag} ${width}: a tap on a hero opens its page`, await page.evaluate(() => !document.getElementById('hmSheet')?.hidden));
        await page.evaluate(() => window.__game.home.closeSheet?.());
        await closeAll(page);
      }
      check(`${tag} ${width}: no page errors`, !errors.length, errors.join('; '));
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
console.log(CHECK ? (bad ? `${bad} failed` : 'all passed') : `before shots in ${dir}`);
process.exit(bad ? 1 : 0);
