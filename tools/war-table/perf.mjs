// WAR-TABLE: what the war table costs on a throttled phone (Chrome's CPU throttled four times, 393x852 at two device pixels): frames a
// second, the longest gap between two frames and the time each frame's drawing takes (mean and p90), at rest and while a finger pans across the map (a drag back and forth for three
// seconds), and the time a frame takes to draw. Serves a built game (ROOT, default out/web) and prints JSON; --out writes it too.
//   node tools/war-table/perf.mjs [--root out/web] [--out file.json] [--throttle 4] [--ranks] [--saver]
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const root = arg('--root', 'out/web');
const throttle = Number(arg('--throttle', '4'));
const port = Number(process.env.PORT || 8783);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', opus: 'audio/ogg' };
const server = createServer((q, r) => {
  const file = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(file)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(file));
}).listen(port);

const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
// (--ranks: WAR-TABLE-RANKS's save, one army at each base: the Orc Warband copper on 2 stars, the Undead silver on 4, the Beasts gold
//  on 7, the Wildwood in its ghostly flame on 9, the Labyrinth fallen on all 11; the camera opened on the Wildwood, so its flame, the
//  sheens, glints and smoke are in view)
const ranks = process.argv.includes('--ranks');
// (--saver: the battery saver on, as the automatic cool mode sets it on a phone running hot)
const saver = process.argv.includes('--saver');
const record = (stars) => {
  const met = {};
  [3, 3, 3, 1, 1].forEach((n, t) => {
    const k = Math.max(0, Math.min(n, stars));
    stars -= k;
    if (k) met[String(t)] = (1 << k) - 1;
  });
  return { best: 20, won: 20, clears: 1, stars: {}, met };
};
const won = ranks ? null : { best: 20, won: 20, clears: 1, stars: {} };
const save = {
  seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {},
  xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armySeen: ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth'],
  armies: ranks ? { orcs: record(2), undead: record(4), beasts: record(7), wildwood: record(9), labyrinth: record(11) } : { orcs: won, undead: won, beasts: won }, achievements: [], stash: [], opened: ['castle', 'tower', 'calamity', 'undead', 'beasts', 'wildwood', 'labyrinth'],
  castle: { treasury: 3, barracks: 4, armoury: 3, mageTower: 2, stable: 2, library: 3, chapel: 2, smithy: 1 }, chapel: true,
};

const browser = await chromium.launch({ args: ['--no-sandbox'] });
let result;
try {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: false });
  const page = await context.newPage();
  await page.addInitScript(([s, saver]) => {
    if (sessionStorage.getItem('wt-perf')) return;
    sessionStorage.setItem('wt-perf', '1');
    localStorage.setItem('legends.meta', JSON.stringify(s));
    // (the bases as the table last showed them, so no rank-up moment plays while it is measured)
    localStorage.setItem('legends.tableRanks', JSON.stringify({ orcs: 'copper', undead: 'silver', beasts: 'gold', wildwood: 'legend', labyrinth: 'fallen' }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag', ...(saver ? { saver: true } : {}) }));
  }, [save, saver]);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); window.__game.home.openArmies(); });
  await page.waitForSelector('.wtCanvas');
  await page.waitForFunction(() => { const t = document.querySelector('.wtRoot').table; return t.frames > 2 && [...t.pics.values()].every(Boolean) && t.pics.size >= 6; }, null, { timeout: 60000 });
  for (let i = 0; i < 4; i++) {
    const got = page.locator('.omPrimary', { hasText: 'Got it' });
    if (!(await got.count())) break;
    await got.first().click();
    await page.waitForTimeout(300);
  }
  if (ranks) await page.evaluate(() => { const t = document.querySelector('.wtRoot').table; t.view({ x: t.camps[3][0], y: t.camps[3][1] - 120, s: 0.9 }); });
  await page.waitForTimeout(1500);
  // (a measure of one part's cost: PATCH is run on the table first, e.g. PATCH='t.candle = () => {}')
  if (process.env.PATCH) await page.evaluate((code) => { const t = document.querySelector('.wtRoot').table; new Function('t', code)(t); }, process.env.PATCH);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  // (frames the table draws, and the gaps between the page's own frames, over a stretch)
  const measure = (ms) => page.evaluate(async (ms) => {
    const t = document.querySelector('.wtRoot').table;
    const f0 = t.frames;
    const l0 = t.layerDraws ?? 0;
    // (the time each frame's drawing takes, on the throttled clock)
    const own = t.draw;
    const took = [];
    t.draw = function () { const a = performance.now(); own.call(this); took.push(performance.now() - a); };
    const t0 = performance.now();
    let last = t0;
    let gap = 0;
    await new Promise((res) => { const step = () => { const n = performance.now(); gap = Math.max(gap, n - last); last = n; if (n - t0 < ms) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
    delete t.draw;
    took.sort((p, q) => p - q);
    const mean = took.reduce((p, q) => p + q, 0) / Math.max(1, took.length);
    return { fps: Math.round(((t.frames - f0) * 1000 * 10) / (performance.now() - t0)) / 10, longestGapMs: Math.round(gap), drawMsMean: Math.round(mean * 100) / 100, drawMsP90: Math.round((took[Math.floor(took.length * 0.9)] ?? 0) * 100) / 100, layerDraws: (t.layerDraws ?? 0) - l0 };
  }, ms);
  const rest = await measure(3000);
  // (a finger dragging across the map and back, while the frames are counted)
  const box = await page.locator('.wtCanvas').boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  const panning = measure(3000);
  for (let i = 0; i < 60; i++) {
    const k = Math.sin((i / 60) * Math.PI * 4);
    await page.mouse.move(cx + k * 120, cy + Math.cos((i / 60) * Math.PI * 2) * 160, { steps: 2 });
    await page.waitForTimeout(25);
  }
  const pan = await panning;
  await page.mouse.up();
  const draw = await page.evaluate(() => {
    const t = document.querySelector('.wtRoot').table;
    const times = [];
    for (let i = 0; i < 40; i++) { const a = performance.now(); t.draw(); times.push(performance.now() - a); }
    times.sort((a, b) => a - b);
    return { drawMsMedian: Math.round(times[20] * 100) / 100, drawMsP90: Math.round(times[36] * 100) / 100, base: t.base ? [t.base.width, t.base.height] : null };
  });
  result = { root, throttle, ranks, saver, rest, pan, ...draw };
} finally {
  await browser.close();
  server.close();
}
console.log(JSON.stringify(result));
if (arg('--out')) writeFileSync(arg('--out'), JSON.stringify(result, null, 1));
