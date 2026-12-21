// ROOKERY-TOWER (docs/notes/rookery-tower.md): two short clips of the raven tower at 393x852, as a player sees them, nothing held or
// skipped: the room at rest for a few seconds and then a draw played whole.
//   ten.mp4     a ten-raven draw: the seal, the ravens out through the window, the glints, each home to its perch with its reply
//   single.mp4  a single raven, its land named beside its glint (forced lucky by the tools' hook: its hero answers and arrives)
// Also, with --reduced, a still of a ten-raven draw with motion reduced (reduced-393.jpg): no flight, every reply in at once.
// Run after `npm run web`:  node tools/rookery-tower/clip.mjs [--reduced] [--only-reduced]   (OUT=<folder>)
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { serve, openGame, midSave, playwright, chromiumPath } from '../hero-field/lib.mjs';

const OUT = process.env.OUT ?? 'docs/samples/rookery-tower';
mkdirSync(OUT, { recursive: true });
const server = serve();
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath() });
const W = 393, H = 852;
const shut = async (page) => {
  for (let quiet = 0, i = 0; quiet < 3 && i < 30; i++) {
    await page.waitForTimeout(400);
    if (!(await page.evaluate(() => document.querySelectorAll('.omVeil').length))) quiet++;
    else {
      quiet = 0;
      await page.evaluate(() => document.querySelectorAll('.omVeil').forEach((v) => v.dispatchEvent(new Event('omclose'))));
      await page.evaluate(() => document.querySelectorAll('.omVeil').forEach((v) => v.remove()));
    }
  }
};
const told = (page) => page.waitForFunction(() => !document.getElementById('gacha').classList.contains('flipStage') && !document.querySelector('.earnedArrival'), {}, { timeout: 90000 });

async function film(name, send, before) {
  const dir = mkdtempSync(join(tmpdir(), 'rookery-'));
  const { context, page, errors } = await openGame(browser, port, { width: W, height: H, scale: 1, save: { ...midSave(), stones: 40, pulls: 12 }, video: dir });
  await page.addStyleTag({ content: '.toast { display: none !important; }' });
  await shut(page);
  await page.locator('.hmTab:has-text("Rookery")').click();
  await shut(page);
  const from = await page.evaluate(() => performance.now());
  const t0 = Date.now();
  // (the room at rest)
  await page.waitForTimeout(3500);
  if (before) await page.evaluate(before);
  await page.getByText(send).first().click();
  await page.waitForFunction(() => window.__rookery?.flight, {}, { timeout: 20000 });
  // (a hero who answers is let walk in, then tapped on: the arrival waits for a tap)
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(500);
    const state = await page.evaluate(() => ({ stage: document.getElementById('gacha').classList.contains('flipStage'), arrival: !!document.querySelector('.earnedArrival') }));
    if (!state.stage && !state.arrival) break;
    if (state.arrival && i % 12 === 11) await page.mouse.click(196, 420);
  }
  await told(page).catch(() => undefined);
  await page.waitForTimeout(1800);
  const secs = (Date.now() - t0) / 1000;
  void from;
  await context.close();
  const webm = readdirSync(dir).find((f) => f.endsWith('.webm'));
  const out = `${OUT}/${name}.mp4`;
  // (the clip from the Rookery's tab on: the loading before it cut off)
  const whole = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(dir, webm)]).toString());
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.max(0, whole - secs - 0.3)), '-i', join(dir, webm), '-vf', 'fps=30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-movflags', '+faststart', out]);
  rmSync(dir, { recursive: true, force: true });
  console.log(`${out}: ${secs.toFixed(1)} s, ${(statSync(out).size / 1e6).toFixed(2)} MB${errors.length ? `; page errors: ${errors.join(' | ')}` : ''}`);
  return errors;
}

const errors = [];
if (!process.argv.includes('--only-reduced')) {
  errors.push(...(await film('ten', 'Send 10 ravens', () => { window.__rookery.forceLost = 'swamp'; })));
  errors.push(...(await film('single', 'Send 1 raven', () => { window.__forceLucky = true; })));
}

if (process.argv.includes('--reduced') || process.argv.includes('--only-reduced')) {
  const { context, page, errors: errs } = await openGame(browser, port, { width: W, height: H, scale: 2, save: { ...midSave(), stones: 40, pulls: 12 }, reduced: true });
  await page.addStyleTag({ content: '.toast { display: none !important; }' });
  await shut(page);
  await page.locator('.hmTab:has-text("Rookery")').click();
  await shut(page);
  await page.screenshot({ path: `${OUT}/reduced-rest-393.jpg`, quality: 85 });
  await page.getByText('Send 10 ravens').first().click();
  await page.waitForFunction(() => window.__rookery?.flight, {}, { timeout: 20000 });
  await page.waitForTimeout(250);
  const birds = await page.evaluate(() => [...document.querySelectorAll('.rkRoomBox .rtBird')].map((b) => b.dataset.pose));
  if (birds.some((p) => p !== 'perch' && p !== 'home')) errs.push(`reduced motion: a raven in the air (${birds.join(',')})`);
  const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.rtRoom')).length);
  if (moving) errs.push(`reduced motion: ${moving} of the room's pieces still move`);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/reduced-393.jpg`, quality: 85 });
  errors.push(...errs);
  await context.close();
}
await browser.close();
server.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
