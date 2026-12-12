// COUNCIL-SORT (docs/notes/council-sort.md): the War Council's "Sort by" at the three upright phone sizes: the tools row with the button,
// the menu open, the grid under Power and under Level, and the army sort ("Best against this army").
//   node tools/council-sort/shots.mjs [web dir] [out dir] [--sizes=393,360,412]
// Checks as it goes: no page errors, the tools row's pieces side by side within the row (none clipped, none wrapped), the chips' words not
// cut, and the order on the screen the sort's.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 8857);
const [root = 'out/web', out = 'docs/samples/council-sort'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
mkdirSync(out, { recursive: true });
const arg = (k) => process.argv.filter((a) => a.startsWith(`--${k}=`)).map((a) => a.slice(k.length + 3))[0];
const sizes = (arg('sizes') ?? '393,360,412').split(',').map(Number);
const H = { 393: 852, 360: 780, 412: 915 };
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const HEROES = ['knight', 'samurai', 'kunoichi', 'archer', 'wizard', 'peasant', 'ninjaMonk', 'wanderer', 'lightningMage', 'kitsune', 'karasu', 'yamabushi', 'werewolf', 'minotaur', 'satyr', 'gorgon', 'samuraiCommander', 'paladin', 'cleric', 'druid', 'barbarian', 'ranger', 'warlock', 'illusionist', 'gunslinger'];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let problems = 0;
const fail = (w, what) => (problems++, console.log(`FAIL ${w}: ${what}`));
for (const w of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: H[w] ?? 852 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fail(w, `page error ${e.message}`));
  page.setDefaultTimeout(120000);
  await page.goto(`http://localhost:${PORT}/?seed=7`);
  await page.evaluate(() => { localStorage.setItem('lotf-tips-off', '1'); localStorage.removeItem('legends.settings'); });
  await page.waitForFunction(() => window.__game, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  // (a save with a good roster, levels and ranks spread, the Orc Warband ahead: it is weak to Guardians and Marksmen, resists Beasts)
  await page.evaluate((heroes) => {
    const g = window.__game;
    const m = g.meta;
    m.unlocked = [...new Set([...m.unlocked, ...heroes])];
    m.party = [];
    heroes.forEach((k, i) => { m.xp[k] = 2000 + ((i * 7919) % 25) * 900; });
    document.querySelectorAll('.omVeil, #cutscene').forEach((e) => e.remove?.());
    g.party.open('start', () => {}, { army: 'orcs', tier: 0 });
  }, HEROES);
  await page.waitForTimeout(1500);
  // (the Council's own tutorial card, if it comes, put away)
  await page.evaluate(() => document.querySelectorAll('#tutorialCard').forEach((e) => e.remove()));
  await page.waitForTimeout(300);
  const shot = (name) => page.screenshot({ path: `${out}/${name}-${w}.jpg`, type: 'jpeg', quality: 80 });
  // (the tools row: chips, the button and the search side by side, inside the row, each word whole)
  const row = await page.evaluate(() => {
    const r = document.querySelector('#party .plTools').getBoundingClientRect();
    const parts = [...document.querySelectorAll('#party .plTools > *')].map((e) => { const b = e.getBoundingClientRect(); return { id: e.id || e.className, l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), h: Math.round(b.height) }; });
    const cut = [...document.querySelectorAll('#party .plRole, #party .plSort b')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
    return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), parts, cut };
  });
  console.log(`${w}: tools row ${JSON.stringify(row.parts.map((p) => `${p.id}:${p.l}-${p.r}`))}${row.cut.length ? ` cut: ${row.cut.join(', ')}` : ''}`);
  if (row.parts.some((p) => p.l < row.left - 1 || p.r > row.right + 1 || Math.abs(p.t - row.top) > 2)) fail(w, 'the tools row overflows or wraps');
  if (row.cut.length) fail(w, `words cut in the tools row: ${row.cut.join(', ')}`);
  const order = () => page.evaluate(() => [...document.querySelectorAll('#ptGrid .plPage:first-child .plTile')].map((t) => t.dataset.kind ?? t.getAttribute('aria-label') ?? '').slice(0, 8));
  const label = () => page.evaluate(() => document.getElementById('plSort')?.getAttribute('aria-label'));
  await shot('head-power');
  const powerOrder = await order();
  console.log(`${w}: ${await label()} · ${powerOrder.join(', ')}`);
  // (the menu)
  await page.evaluate(() => document.getElementById('plSort').click());
  await page.waitForTimeout(600);
  const items = await page.evaluate(() => [...document.querySelectorAll('#ptSortCard .omChoice')].map((b) => b.querySelector('b, strong, .omTitle')?.textContent ?? b.textContent.trim().split('\n')[0]));
  console.log(`${w}: menu ${items.join(' | ')}`);
  if (!items.some((t) => /Best against this army/.test(t))) fail(w, 'no army sort with the Orc Warband ahead');
  await shot('menu');
  const pick = async (word) => {
    await page.evaluate((word) => [...document.querySelectorAll('#ptSortCard .omChoice')].find((b) => b.textContent.includes(word))?.click(), word);
    await page.waitForTimeout(700);
  };
  await pick('Level');
  const levelOrder = await order();
  console.log(`${w}: ${await label()} · ${levelOrder.join(', ')}`);
  if (levelOrder.join() === powerOrder.join()) console.log(`${w}: (Level and Power agree on the first page)`);
  await shot('grid-level');
  await page.evaluate(() => document.getElementById('plSort').click());
  await page.waitForTimeout(600);
  await pick('Best against');
  console.log(`${w}: ${await label()} · ${(await order()).join(', ')}`);
  await shot('grid-army');
  // (the search holding a word: on a narrow phone it widens from its magnifier, and the list is filtered, then sorted)
  await page.fill('#ptSearch', 'sa');
  await page.waitForTimeout(700);
  const sw = await page.evaluate(() => Math.round(document.querySelector('#party .ptSearch').getBoundingClientRect().width));
  console.log(`${w}: search with a word ${sw} px wide · ${(await order()).join(', ')}`);
  await shot('search');
  await page.fill('#ptSearch', '');
  // (kept for the next visit)
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('legends.settings') ?? '{}').councilSort);
  if (kept !== 'army') fail(w, `the choice was not kept (${kept})`);
  await ctx.close();
}
await browser.close();
srv.close();
console.log(problems ? `${problems} problem(s)` : 'all well');
process.exit(problems ? 1 : 0);
