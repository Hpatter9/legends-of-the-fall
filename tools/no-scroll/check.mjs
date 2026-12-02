// NO-SCROLL: the check (docs/notes/no-scroll.md). After `npm run web`:
//   node tools/no-scroll/check.mjs [page ...]
// Opens each page (`PAGES` in lib.mjs: spells, roster) at 360x780, 393x852 and 412x915 on a mid-game save and fails if anything in
// view scrolls: the page itself, or any element whose overflow is auto or scroll with more inside than it shows.
import { launch, openGame, PAGES, scrollers, serve, SIZES } from './lib.mjs';
const only = process.argv.slice(2);
const PORT = Number(process.env.PORT ?? 8691);
const srv = serve(PORT);
const browser = await launch();
let bad = 0;
for (const [w, h] of Object.values(SIZES)) {
  const { ctx, page } = await openGame(browser, PORT, w, h);
  for (const [name, go] of Object.entries(PAGES)) {
    if (only.length && !only.includes(name)) continue;
    await go(page);
    const s = await scrollers(page);
    if (s.length) bad++;
    console.log(`${name} ${w}x${h}: ${s.length ? `SCROLLS: ${s.join('; ')}` : 'ok'}`);
  }
  await ctx.close();
}
await browser.close();
srv.close();
if (bad) { console.log(`${bad} page(s) scroll`); process.exit(1); }
console.log('nothing scrolls');
