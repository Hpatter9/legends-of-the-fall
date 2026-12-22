// WAR-TABLE-NOTES (docs/notes/war-table-notes.md): the war table with a mid-game save's quests (one ready to hand in, one new, one under
// way), at 393x852, 360x780 and 412x915 at a device pixel ratio of 3: the whole table, and zoomed in on the keep where the quest board's
// bundle lies. Checks the bundle is drawn and a tap on it opens the quest board, and that no other quest note lies on the table.
//   npm run web && node tools/war-table-notes/shots.mjs [prefix]      (ROOT=<another build> for the "before")
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, openGame, closeAll, playwright, chromiumPath } from '../hero-field/lib.mjs';
const prefix = process.argv[2] ?? 'after';
const dir = 'docs/samples/war-table-notes';
mkdirSync(dir, { recursive: true });
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const failures = [];
const check = (name, ok, detail = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : detail); if (!ok) failures.push(name); };
const shot = async (page, name) => {
  const png = `${dir}/${prefix}-${name}.png`;
  await page.screenshot({ path: png });
  execFileSync('python3', ['-c', `from PIL import Image; import os; Image.open(${JSON.stringify(png)}).save(${JSON.stringify(png.replace('.png', '.webp'))}, quality=82, method=6); os.remove(${JSON.stringify(png)})`]);
};
for (const [width, height] of [[393, 852], [360, 780], [412, 915]]) {
  const { context, page, errors } = await openGame(browser, port, { width, height, scale: 3 });
  await page.evaluate(() => window.__game.home.openArmies());
  await page.waitForTimeout(1500);
  await closeAll(page);
  await page.waitForTimeout(600);
  await shot(page, `table-${width}`);
  const notes = await page.evaluate(() => document.querySelector('.wtRoot').table.notesOnScreen());
  const kinds = notes.map((n) => n.kind);
  console.log(width, 'on the table:', kinds.join(', '));
  if (prefix === 'after') check(`only the quest board's bundle lies on the table ${width}`, kinds.length === 1 && kinds[0] === 'board', kinds.join());
  // (zoomed in on the keep: the bundle beside it)
  await page.evaluate(() => { const t = document.querySelector('.wtRoot').table; const b = t.notesOnScreen().find((n) => n.kind === 'board'); const c = t.cam; t.view({ x: c.x + (b.at[0] - t.vw / 2) / c.s - 60, y: c.y + (b.at[1] - t.vh / 2) / c.s, s: 0.9 }); });
  await page.waitForTimeout(600);
  await shot(page, `keep-${width}`);
  const tbox = await page.locator('.wtCanvas').boundingBox();
  const board = (await page.evaluate(() => document.querySelector('.wtRoot').table.notesOnScreen())).find((n) => n.kind === 'board');
  await page.mouse.click(tbox.x + board.at[0], tbox.y + board.at[1]);
  await page.waitForTimeout(800);
  const up = await page.evaluate(() => [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].map((v) => v.id));
  check(`a tap on the bundle opens the quest board ${width}`, up.includes('questBoard'), up.join());
  await closeAll(page);
  check(`no page errors ${width}`, !errors.length, errors.join('; '));
  await context.close();
}
await browser.close();
server.close();
console.log(failures.length ? `${failures.length} failed` : 'all checks passed');
process.exit(failures.length ? 1 : 0);
