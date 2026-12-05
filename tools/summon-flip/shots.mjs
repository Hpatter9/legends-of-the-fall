// SUMMON-FLIP (docs/notes/summon-flip.md): the summoning's cards face down at centre stage, at 393x852, 360x780 and 412x915 at a device
// pixel ratio of 3: a ten-stone draw face down, half turned (five taps), all turned ("Flip all"), then the screen back after the
// reveals; and a single stone's card face down and turned. Checks: nothing turns by itself, the stage hides the rest of the sanctum,
// "Flip all" turns every card, no reveal before the last turn, the screen back after the reveals, and no page errors.
//   npm run web && node tools/summon-flip/shots.mjs            (`--clip`: a clip at 393 of a ten-draw, face down to the reveals)
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { serve, openGame, closeAll, playwright, chromiumPath, midSave } from '../hero-field/lib.mjs';
const CLIP = process.argv.includes('--clip');
const dir = 'docs/samples/summon-flip';
mkdirSync(dir, { recursive: true });
const server = serve();
const port = server.address().port;
const browser = await playwright.chromium.launch({ executablePath: chromiumPath(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const failures = [];
const check = (name, ok, detail = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : detail); if (!ok) failures.push(name); };
const shot = async (page, name) => {
  const png = `${dir}/${name}.png`;
  await page.screenshot({ path: png });
  execFileSync('python3', ['-c', `from PIL import Image; import os; Image.open(${JSON.stringify(png)}).save(${JSON.stringify(png.replace('.png', '.webp'))}, quality=82, method=6); os.remove(${JSON.stringify(png)})`]);
};
/** The stage now: how many cards, how many turned, whether the rest of the sanctum shows, whether a reveal is up. */
const stage = (page) => page.evaluate(() => {
  const g = document.getElementById('gacha');
  const cards = [...document.querySelectorAll('#reveal .tarotResult')];
  const shown = (sel) => { const e = g.querySelector(sel); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none' && !e.hidden; };
  const r = cards[0]?.getBoundingClientRect();
  return {
    cards: cards.length, up: cards.filter((c) => c.classList.contains('up')).length, heroes: cards.filter((c) => c.classList.contains('hint-hero')).length,
    stage: g.classList.contains('flipStage'), others: ['header', '.gachaActions', '#pity', '#summonRules', '#collectionPanel', '#resultIntro'].filter(shown),
    flipAll: shown('#flipFoot'), reveal: !!document.querySelector('.tarotReveal'), cardW: r ? Math.round(r.width) : 0,
  };
});
/** Through every reveal to the end: a held one tapped, as a player would. */
const throughReveals = async (page, w, h) => {
  for (let i = 0; i < 400; i++) {
    const s = await stage(page);
    if (!s.reveal && !s.stage) return true;
    if (s.reveal && (await page.evaluate(() => document.querySelector('.tarotReveal')?.dataset.stage)) === '4') await page.mouse.click(w / 2, h / 2);
    await page.waitForTimeout(250);
  }
  return false;
};
const sizes = CLIP ? [[393, 852]] : [[393, 852], [360, 780], [412, 915]];
for (const [width, height] of sizes) {
  const save = { ...midSave(), stones: 40 };
  const tmp = `${dir}/.video`;
  const { context, page, errors } = await openGame(browser, port, { width, height, scale: CLIP ? 1 : 3, save, ...(CLIP ? { video: tmp } : {}) });
  await closeAll(page);
  await page.evaluate(() => window.__game.gacha.open());
  await page.waitForTimeout(800);
  // (an ordinary ten-stone draw; the clip goes straight to the lucky one)
  let s;
  if (!CLIP) {
  await page.evaluate(() => document.getElementById('pull10').click());
  await page.waitForTimeout(1500);
  s = await stage(page);
  // (two seconds on: still every card face down)
  await page.waitForTimeout(2000);
  const later = await stage(page);
  check(`ten cards face down, and none turns by itself ${width}`, s.cards === 10 && later.up === 0, JSON.stringify(later));
  check(`the cards hold the stage alone ${width}`, later.stage && later.others.length === 0 && later.flipAll, JSON.stringify(later));
  console.log(`  ${width}: ${later.heroes} new heroes; cards ${later.cardW} px wide`);
  if (!CLIP) await shot(page, `ten-down-${width}`);
  // (five taps)
  for (let i = 0; i < 5; i++) {
    await page.evaluate((i) => document.querySelectorAll('#reveal .tarotTurn')[i].click(), i);
    await page.waitForTimeout(CLIP ? 450 : 150);
  }
  await page.waitForTimeout(800);
  s = await stage(page);
  check(`five taps turn five cards, the rest still down and no reveal ${width}`, s.up === 5 && !s.reveal && s.stage, JSON.stringify(s));
  if (!CLIP) await shot(page, `ten-half-${width}`);
  // (Flip all: the rest)
  await page.evaluate(() => document.getElementById('revealAll').click());
  await page.waitForTimeout(700);
  s = await stage(page);
  check(`"Flip all" turns every card ${width}`, s.up === 10 && !s.flipAll, JSON.stringify(s));
  if (!CLIP) await shot(page, `ten-all-${width}`);
  const back = await throughReveals(page, width, height);
  s = await stage(page);
  check(`after the cards (and any reveals) the screen comes back ${width}`, back && !s.stage && s.others.includes('.gachaActions') && s.others.includes('header'), JSON.stringify(s));
  await shot(page, `ten-after-${width}`);
  }
  // (a second ten-stone draw, made lucky (the automation's own hook, \`__forceLucky\`) so it brings new heroes: their gold backs, their
  // sealed faces and their reveals, one after another, only once every card is turned)
  await page.evaluate(() => { window.__forceLucky = true; document.getElementById('pull10').click(); window.__forceLucky = false; });
  await page.waitForTimeout(1500);
  s = await stage(page);
  check(`a new hero's card glows on its back ${width}`, s.heroes > 0 && s.up === 0, JSON.stringify(s));
  if (!CLIP) await shot(page, `lucky-down-${width}`);
  if (CLIP) {
    // (the clip: two taps, a beat, then Flip all for the rest)
    for (let i = 0; i < 2; i++) { await page.evaluate((i) => document.querySelectorAll('#reveal .tarotTurn')[i].click(), i); await page.waitForTimeout(700); }
    await page.waitForTimeout(800);
    await page.evaluate(() => document.getElementById('revealAll').click());
  } else {
    await page.evaluate(() => { const t = document.querySelectorAll('#reveal .tarotTurn'); for (let i = 0; i < t.length - 1; i++) t[i].click(); });
    await page.waitForTimeout(1500);
    s = await stage(page);
    check(`no reveal while one card is still down ${width}`, s.up === s.cards - 1 && !s.reveal, JSON.stringify(s));
    await shot(page, `lucky-sealed-${width}`);
    await page.evaluate(() => [...document.querySelectorAll('#reveal .tarotTurn')].at(-1).click());
  }
  await page.waitForTimeout(2500);
  check(`the reveals begin after the last turn ${width}`, (await stage(page)).reveal);
  if (!CLIP) await shot(page, `lucky-reveal-${width}`);
  const done = await throughReveals(page, width, height);
  s = await stage(page);
  check(`after the reveals the screen comes back ${width}`, done && !s.stage && s.others.includes('.gachaActions') && s.others.includes('header'), JSON.stringify(s));
  if (!CLIP) await shot(page, `lucky-after-${width}`);
  if (!CLIP) {
    // (a single stone)
    await page.evaluate(() => document.getElementById('pull1').click());
    await page.waitForTimeout(2500);
    s = await stage(page);
    check(`a single card face down at centre, no Flip all ${width}`, s.cards === 1 && s.up === 0 && s.stage && !s.flipAll && s.others.length === 0, JSON.stringify(s));
    await shot(page, `single-down-${width}`);
    await page.evaluate(() => document.querySelector('#reveal .tarotTurn').click());
    await page.waitForTimeout(700);
    await shot(page, `single-up-${width}`);
    await throughReveals(page, width, height);
  }
  check(`no page errors ${width}`, !errors.length, errors.join('; '));
  await context.close();
  if (CLIP) {
    const vid = readdirSync(tmp).find((f) => f.endsWith('.webm'));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '4', '-i', `${tmp}/${vid}`, '-c:v', 'libx264', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${dir}/flip-393.mp4`]);
    rmSync(tmp, { recursive: true, force: true });
  }
}
await browser.close();
server.close();
console.log(failures.length ? `${failures.length} failed` : 'all checks passed');
process.exit(failures.length ? 1 : 0);
