// QUEST-BOARD (docs/notes/quest-board.md): the board at the three upright phones, from a mid-game save from before the board (three quests
// under way, one done; offers waiting): the board as it opens (sealed papers, unread, pinned up beside open ones taken up, and a stamped
// one), the moment a sealed paper is taken up (unfolding, its seal cracking), that paper read, the stamped one read, and the empty place after
// its claim tore it down. With --clip, a clip at 393 of reading, claiming and the tear instead.
// Run after `npm run web`:  node tools/quest-board/shots.mjs [--clip] [--reduced]
import { mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, openGame, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = 'docs/samples/quest-board';
mkdirSync(OUT, { recursive: true });
const clip = process.argv.includes('--clip');
const reduced = process.argv.includes('--reduced');
const server = serve();
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const sizes = clip ? [[393, 852]] : [[393, 852], [360, 780], [412, 915]];
const problems = [];
for (const [width, height] of sizes) {
  const vdir = `${OUT}/.video`;
  const t0 = Date.now();
  const { context, page, errors } = await openGame(browser, server.address().port, { width, height, scale: clip ? 1 : 2, reduced, ...(clip ? { video: vdir } : {}) });
  const wait = (ms) => page.waitForTimeout(ms);
  const shot = async (name) => {
    if (clip) return;
    await page.screenshot({ path: `${OUT}/${reduced ? 'reduced-' : ''}${name}-${width}.jpg`, type: 'jpeg', quality: 84 });
    // (the board never scrolls: its body's content fits it)
    const fit = await page.evaluate(() => {
      const b = document.querySelector('#questBoard .omBody');
      const card = document.querySelector('#questBoard .om')?.getBoundingClientRect();
      return b ? { over: b.scrollHeight - b.clientHeight, onScreen: !!card && card.top >= 0 && card.bottom <= innerHeight + 1 } : null;
    });
    if (fit && (fit.over > 1 || !fit.onScreen)) problems.push(`${name}-${width}: ${JSON.stringify(fit)}`);
  };
  await page.evaluate(() => window.__game.home.show('battle'));
  await wait(clip ? 700 : 300);
  // (the clip starts here: the loading before it is cut off)
  const from = (Date.now() - t0) / 1000;
  await page.evaluate(() => window.__game.home.openQuests('board'));
  await wait(1200);
  await shot('board');
  // (a paper not yet read, opened: read now)
  await page.locator('.qbPaper.s-unread').first().click();
  // (the moment it is taken up: unfolding, its seal cracking, "Quest taken up")
  await wait(clip ? 1400 : 120);
  if (!reduced) await shot('taking-up');
  await wait(clip ? 0 : 700);
  await shot('reading');
  await page.locator('#questBoard .omBack').click();
  await wait(clip ? 700 : 400);
  // (the stamped one, opened: its reward and Claim)
  await page.locator('.qbPaper.s-complete').first().click();
  await wait(clip ? 1400 : 600);
  await shot('stamped');
  await page.locator('#questBoard .omPrimary').click();
  // (the tear, then the Quest complete card over the board; closed, the empty place with its pin and scrap)
  await wait(clip ? 2400 : 1300);
  await page.evaluate(() => document.querySelectorAll('.omVeil:not(#questBoard)').forEach((v) => v.dispatchEvent(new Event('omclose'))));
  await wait(clip ? 1500 : 400);
  await shot('torn');
  if (clip) {
    // (the board left and opened again: the pool's next paper is pinned up in the empty place)
    await page.locator('#questBoard .omBack').click();
    await wait(600);
    await page.evaluate(() => window.__game.home.openQuests('board'));
    await wait(1800);
  }
  if (errors.length) problems.push(`${width}: ${errors.join('; ')}`);
  const video = page.video();
  await context.close();
  if (clip && video) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', Math.max(0, from - 0.3).toFixed(2), '-i', await video.path(), '-c:v', 'libvpx-vp9', '-b:v', '900k', '-an', `${OUT}/read-claim-tear-393.webm`]);
    rmSync(await video.path(), { force: true });
  }
}
rmSync(`${OUT}/.video`, { recursive: true, force: true });
await browser.close();
server.close();
console.log(problems.length ? `problems:\n${problems.join('\n')}` : clip ? `clip: ${OUT}/read-claim-tear-393.webm` : `shots in ${OUT}`);
