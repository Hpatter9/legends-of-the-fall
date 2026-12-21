// OWNER-LIST D (docs/notes/owner-list-d-2.md): the two screens whose words changed, at the three phones: the chest stash's Open all
// summary (its total of ravens, named as ravens) and Settings, Display and motion (the row that was "Screen shake").
//
//   npm run web && node tools/owner-list-d/shots.mjs      ->  docs/samples/owner-list-d/{chests,settings}-<w>x<h>.png
import { createRequire } from 'node:module';
import { settled } from '../lib/settledSave.mjs';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9184);
const root = process.env.ROOT ?? 'out/web';
const OUT = 'docs/samples/owner-list-d';
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const owned = ['knight', 'paladin', 'archer', 'wizard', 'cleric'];
const stash = [3, 3, 5, 10].map((at, i) => ({ army: 'orcs', at, tier: 0, seed: 900 + i }));
const save = { seed: 7, crowns: 1200, stones: 4, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: {}, bestStage: 14, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash, opened: ['orcs'] };
const said = [];
for (const [W, H] of [[393, 852], [360, 780], [412, 915]]) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  await page.addInitScript(([m]) => {
    if (sessionStorage.getItem('old-set')) return;
    sessionStorage.setItem('old-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, quips: false }));
  }, [{ ...save, ...settled(save) }]);
  await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  const dismiss = async () => { for (let i = 0; i < 8; i++) { const had = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Got it|Skip|Skip tutorial|Close)$/.test((x.textContent ?? '').trim()) && x.offsetParent); b?.click(); return !!b; }); if (!had) break; await page.waitForTimeout(400); } };
  await dismiss();
  // (Settings, Display and motion)
  await page.evaluate(() => document.getElementById('hmGear')?.click());
  await page.waitForTimeout(500);
  await page.evaluate(() => [...document.querySelectorAll('#settingsBody button, #settingsBody [role=button], #settingsBody *')].find((x) => /^Display and motion/.test((x.textContent ?? '').trim()) && x.children.length <= 3)?.click());
  await page.waitForTimeout(500);
  said.push(`${W}x${H} settings: ` + (await page.evaluate(() => [...document.querySelectorAll('#settingsBody *')].filter((x) => !x.children.length && /flash|shake/i.test(x.textContent ?? '')).map((x) => x.textContent.trim()).join(' | '))));
  await page.screenshot({ path: `${OUT}/settings-${W}x${H}.png` });
  await page.evaluate(() => document.getElementById('settingsClose')?.click());
  await page.waitForTimeout(300);
  await page.evaluate(() => document.getElementById('settingsClose')?.click());
  await page.waitForTimeout(400);
  // (the chest stash's Open all)
  const opened = await page.evaluate(() => { const b = document.querySelector('.csAll'); b?.click(); return !!b; });
  await page.waitForTimeout(4500);
  said.push(`${W}x${H} chests (Open all ${opened ? 'pressed' : 'NOT FOUND'}): ` + (await page.evaluate(() => [...document.querySelectorAll('.allTile')].map((x) => x.textContent.trim()).join(' | '))));
  await page.screenshot({ path: `${OUT}/chests-${W}x${H}.png` });
  await ctx.close();
}
console.log(said.join('\n'));
await browser.close();
srv.close();
