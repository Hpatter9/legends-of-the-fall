// AUTO-PLAY-CASTS (docs/notes/auto-play-casts.md): a clip at 393x852 of an auto-replay's wave, the king's spells, his Decree and the heroes'
// ultimates cast on their own, nothing tapped. The mid-game save's heroes raised to level 45 (ultimates open at 30), the Orc Warband
// cleared; Auto-fight x1 begun on its last wave, the Orc Warlord's (long enough for the ultimates to fill and the four casts). Counts what was cast in the wave (the page's own events, and its ultimates fired) and
// fails if no spell or no ultimate was. Writes docs/samples/auto-play-casts/auto-wave-393.mp4 from the fight on (the raw .webm without ffmpeg).
//   npm run web && node tools/auto-play-casts/clip.mjs
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, openGame, closeAll, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';
const dir = 'docs/samples/auto-play-casts';
const tmp = `${dir}/.video`;
mkdirSync(tmp, { recursive: true });
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const xpAt = (l) => Math.round(30 * (l - 1) * l * (l > 20 ? 4 : 1));
const save = midSave();
save.xp = Object.fromEntries(save.unlocked.map((k) => [k, xpAt(45)]));
save.ultAuto = false;
const tOpen = Date.now();
const { context, page, errors } = await openGame(browser, port, { width: 393, height: 852, scale: 1, save, video: tmp });
await closeAll(page);
// (the page's events, as the effects are shown them; and the ultimates it saw fired)
await page.evaluate(() => {
  const g = window.__game;
  window.__seen = [];
  const show = g.fx.show.bind(g.fx);
  g.fx.show = (b, ev) => { window.__seen.push(...ev.filter((e) => e.kind === 'spell' || e.kind === 'decree').map((e) => ({ kind: e.kind, id: e.id, t: b.t }))); return show(b, ev); };
  // (as the War Room's Auto-fight does: the army's run begun on wave 1, then the auto-replay over it)
  const r = JSON.parse(JSON.stringify(g.run));
  Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs', tier: 0 }, stage: 15, over: false, cleared: false, gold: 0, event: undefined, roster: g.meta.party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
  g.home.go(() => {});
  g.startRun(r);
  g.beginAuto({ army: 'orcs', tier: 0 }, 1);
});
await page.waitForFunction(() => window.__game.auto && window.__game.b.phase === 'fight', null, { timeout: 60000 }).catch(async () => {
  console.log('no fight:', JSON.stringify(await page.evaluate(() => ({ phase: window.__game.b.phase, homeUp: window.__game.homeUp, paused: window.__game.paused, wait: window.__game.autoWait, hidden: document.hidden, ticker: window.__game.app.ticker.started, veils: [...document.querySelectorAll('.omVeil:not(#resultCard, #recap)')].map((v) => v.id) }))), errors);
  process.exit(1);
});
const t0 = Date.now();
// (the clip starts a second before the fight: the page's loading is cut)
const from = Math.max(0, (t0 - tOpen) / 1000 - 1);
await page.evaluate(() => { window.__ults0 = window.__game.ultsFired.length; });
// (the wave plays out, up to 90 s)
await page.waitForFunction(() => window.__game.b.phase !== 'fight', null, { timeout: 90000, polling: 250 }).catch(() => {});
await page.waitForTimeout(1500);
const got = await page.evaluate(() => {
  const g = window.__game;
  return { auto: !!g.auto, spells: window.__seen.filter((e) => e.kind === 'spell').map((e) => e.id), decrees: window.__seen.filter((e) => e.kind === 'decree').map((e) => e.id), ults: g.ultsFired.length - window.__ults0, autoUlt: g.b.autoUlt, ultAutoSaved: !!g.meta.ultAuto };
});
console.log('wave played in', Math.round((Date.now() - t0) / 1000), 's:', JSON.stringify(got));
await context.close();
await browser.close();
server.close();
const vid = readdirSync(tmp).find((f) => f.endsWith('.webm'));
// (an MP4 from the fight on, at the phone's own size; the raw recording is dropped)
try {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', from.toFixed(1), '-i', `${tmp}/${vid}`, '-c:v', 'libx264', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${dir}/auto-wave-393.mp4`]);
} catch {
  console.log('(no ffmpeg: the raw webm kept)');
  renameSync(`${tmp}/${vid}`, `${dir}/auto-wave-393.webm`);
}
rmSync(tmp, { recursive: true, force: true });
const fails = [];
if (!got.spells.length) fails.push('no spell cast');
if (!got.ults) fails.push('no ultimate fired');
if (errors.length) fails.push(`page errors: ${errors.join('; ')}`);
console.log(fails.length ? `FAIL: ${fails.join(', ')}` : 'ok: the auto-replay cast spells and ultimates on its own');
process.exit(fails.length ? 1 : 0);
