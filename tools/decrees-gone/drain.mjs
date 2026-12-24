// NECRO-RISE (docs/notes/decrees-gone.md): Drain Life's card on the Gilded Necromancer's page at the three upright phones: nothing scrolls, nothing is cut.
//   npm run web && node tools/decrees-gone/drain.mjs
import { serve, openGame, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';
import { settled } from '../lib/settledSave.mjs';
const s = serve('out/web'); await new Promise((r) => s.once('listening', r));
const b = await playwright.chromium.launch({ executablePath: chromiumPath() });
let bad = 0;
for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  const m = midSave(), save = { ...m, ...settled(m), king: { xp: 90000, owned: ['iron_stag', 'gilded_necromancer'] } };
  const { page, context, errors } = await openGame(b, s.address().port, { width: w, height: h, scale: 2, save, setup: () => { const k = 'legends.settings'; localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), ruler: 'gilded_necromancer', rulerPicked: true })); } });
  await page.reload(); await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 60000 }); await page.waitForTimeout(1500);
  await page.evaluate(() => { document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.remove()); window.__game.home.show('spells'); });
  await page.waitForTimeout(1000);
  await page.evaluate(() => document.querySelector('.kgNode[data-spell="drain"]').click());
  await page.waitForTimeout(500);
  const at = await page.evaluate(() => { const e = document.querySelector('#kgNodeCard .omBody'), c = document.querySelector('#kgNodeCard .om').getBoundingClientRect(); return { over: e.scrollHeight - e.clientHeight, top: c.top, foot: innerHeight - c.bottom, text: /raises a fallen hero/.test(e.innerText), stat: /Raises with/.test(e.innerText) }; });
  const ok = at.over <= 1 && at.top >= 0 && at.foot >= 0 && at.text && at.stat && !errors.length;
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', w, JSON.stringify(at), errors.join());
  await page.screenshot({ path: `docs/samples/decrees-gone/drain-${w}.jpg`, quality: 85 });
  await context.close();
}
await b.close(); s.close(); process.exit(bad ? 1 : 0);
