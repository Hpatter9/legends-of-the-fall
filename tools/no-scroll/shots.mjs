// NO-SCROLL: the shots (docs/notes/no-scroll.md). After `npm run web`:
//   node tools/no-scroll/shots.mjs <label> [scene ...]
// Writes docs/samples/no-scroll/<label>-<scene>-<w>.png at 360x780, 393x852 and 412x915 on the mid-game save, the whole screen.
import { mkdirSync } from 'node:fs';
import { home, launch, MANY_HEROES, openGame, PAGES, serve, SIZES, wait } from './lib.mjs';
const [label = 'after', ...only] = process.argv.slice(2);
const PORT = Number(process.env.PORT ?? 8692);
const OUT = 'docs/samples/no-scroll';
mkdirSync(OUT, { recursive: true });
const srv = serve(PORT);
const browser = await launch();
const tap = async (p, sel, ms = 600) => { await p.evaluate((s) => document.querySelector(s)?.click(), sel); await wait(p, ms); };
const SCENES = {
  spells: PAGES.spells,
  roster: PAGES.roster,
  'spell-card': async (p) => { await PAGES.spells(p); await tap(p, '.sbTile[data-spell="lance"]'); },
  'spells-page2': async (p) => { await PAGES.spells(p); await tap(p, '.sbFilter[data-sb-focus="filter-locked"]'); await tap(p, '.lbPanel .pgNext'); },
  'spells-locked': async (p) => { await PAGES.spells(p); await tap(p, '.sbFilter[data-sb-focus="filter-locked"]'); },
  'roster-page2': async (p) => { await PAGES.roster(p); await tap(p, '.heroRoster .pgNext'); },
  'roster-many': PAGES.roster,
  'roster-secrets': async (p) => { await PAGES.roster(p); await tap(p, '.rosSecretsLine'); },
  'roster-secrets2': async (p) => { await PAGES.roster(p); await tap(p, '.rosSecretsLine'); await tap(p, '#rosterSecrets .pgNext'); },
  'roster-search': async (p) => { await PAGES.roster(p); await p.evaluate(() => { const s = document.querySelector('.rosterSearch input'); s.value = 'sa'; s.dispatchEvent(new Event('input')); }); await wait(p, 400); },
};
// (the pages of a fuller company are shot on a save of 25 heroes; the rest on the mid-game save of 8)
const MANY = ['roster-page2', 'roster-many'];
for (const [w, h] of Object.values(SIZES)) for (const many of [false, true]) {
  const names = Object.keys(SCENES).filter((n) => MANY.includes(n) === many && (!only.length || only.includes(n)));
  if (!names.length) continue;
  const { ctx, page } = await openGame(browser, PORT, w, h, 1, many ? MANY_HEROES : undefined);
  for (const [name, go] of Object.entries(SCENES)) {
    if (!names.includes(name)) continue;
    try { await go(page); await page.screenshot({ path: `${OUT}/${label}-${name}-${w}.png` }); console.log(`${label}-${name}-${w}`); }
    catch (e) { console.log(`${name} ${w}: FAILED ${e.message.split('\n')[0]}`); }
  }
  await home(page);
  await ctx.close();
}
await browser.close();
srv.close();
