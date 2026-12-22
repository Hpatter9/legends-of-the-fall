// OWNER-LIST B (docs/notes/owner-list-b.md): the screens the two switches change, before (a build of main: ROOT=<it> TAG=before) and after,
// at 393 x 852, 360 x 780 and 412 x 915, for a save that has played the Nemesis War (its Council of three, a War Trophy or two):
//   camp-<w>       the Battle tab's camp: the Dark Council's plate over the Daily, and none with the War off
//   gameplay-<w>   Settings, Gameplay: the "Nemesis cut-ins" row, and none
//   tutorials-<w>  Settings, Tutorials, its "Around the keep" section: the Council's, the hunts' and spare or slay's, and none
// Writes docs/samples/owner-list-b/<TAG>-<shot>-<w>.png (the samples kept are turned to WebP). Fails on a page error, or, after, on any of
// the three still showing the War.
//
//   npm run web && node tools/owner-list-b/shots.mjs
import { mkdirSync } from 'node:fs';
import { serve, openGame, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';

const TAG = process.env.TAG ?? 'after';
const OUT = 'docs/samples/owner-list-b';
mkdirSync(OUT, { recursive: true });
const server = serve(process.env.ROOT || 'out/web');
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const member = (id, base, name, rank, might) => ({ id, base, army: 'undead', name, epithet: 'the Unburnt', rank, ...(rank === 'captain' ? { boss: true } : {}), loyalty: 60, might, scars: 0, traits: ['fireproof'], weak: ['dread:knight'], known: [], memory: [], met: 2, lost: 0, born: 0 });
const save = () => {
  const s = midSave();
  s.armies.undead = { waves: 15, best: 15, won: 15, clears: 1, stars: {} };
  s.war = { v: 1, turn: 3, members: [member(1, 'lichKing', 'Morrow', 'captain', 4), member(2, 'skeleton', 'Pell', 'lieutenant', 2), member(3, 'spearman', 'Grue', 'lieutenant', 2)], fallen: [], nextId: 4, news: [], musterSince: 0, trophies: 2 };
  s.tutorials = ['nemesis', 'council', 'hunts', 'spare', 'duels'];
  return s;
};
let bad = 0;
for (const [w, h] of [[393, 852], [360, 780], [412, 915]]) {
  const { context, page, errors } = await openGame(browser, port, { width: w, height: h, scale: 2, save: save() });
  await page.evaluate(() => window.__game.home.show('battle'));
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#resultCard, #recap)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await page.waitForTimeout(500);
  const council = await page.evaluate(() => { const e = document.getElementById('hmCouncil'); return !!e && !!e.offsetParent; });
  console.log(`${w}: the Council on the camp: ${council}`);
  await page.screenshot({ path: `${OUT}/${TAG}-camp-${w}.png` });
  await page.locator('#hmGear').click();
  await page.locator('.setMenu[data-page="gameplay"]').click();
  await page.waitForTimeout(400);
  const cut = await page.evaluate(() => [...document.querySelectorAll('#settingsBody .setting b')].some((b) => /Nemesis/.test(b.textContent)));
  console.log(`${w}: the Nemesis cut-ins row: ${cut}`);
  await page.screenshot({ path: `${OUT}/${TAG}-gameplay-${w}.png` });
  await page.locator('#settingsBody .setBack').click();
  await page.locator('.setMenu[data-page="tutorials"]').click();
  await page.waitForTimeout(600);
  const titles = await page.evaluate(() => [...document.querySelectorAll('#tutorials .omChoice b, #tutorials .omChoice strong, #tutorials .omChoice .omLine:first-child')].map((e) => e.textContent.trim()));
  const war = titles.filter((t) => /Nemesis|Council|Hunts|Spare|Duels/.test(t));
  console.log(`${w}: the War's tutorials listed: ${war.join(', ') || 'none'}`);
  // (the sheet's "Around the keep" section, scrolled into view)
  await page.evaluate(() => { const hs = [...document.querySelectorAll('#tutorials .omSectionHead')]; hs[hs.length - 1]?.scrollIntoView({ block: 'start' }); });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${TAG}-tutorials-${w}.png` });
  // (after: none of the three may show)
  if (TAG === 'after' && (council || cut || war.length)) { console.log(`FAIL ${w}: the War still shows`); bad++; }
  if (errors.length) { console.log(errors); bad++; }
  await context.close();
}
await browser.close();
server.close();
if (bad) process.exit(1);
