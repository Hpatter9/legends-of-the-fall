// WAR-TABLE-RANKS: the war table's bases at the three upright phones (393x852, 360x780, 412x915), from a save with one army at each
// rank (the Orc Warband copper on 2 stars, the Undead silver on 4, the Beasts gold on 7, the Wildwood in the ghostly flame on 9, the
// fight for the last stretch, and the Labyrinth fallen, all 11 won); the five together, each close, and the rank-up moments (the Undead
// copper to silver, the Wildwood gold to the flame, the Labyrinth's topple: the table told it last showed them so), a frame at a time;
// with motion reduced, the flame still. Serves a built game (out/web) and writes
// <out>/<shot>-<width>.jpg and results.json (the table's frame rate at rest with the legend burning, each width).
//   node tools/war-table/ranks.mjs [--out docs/samples/war-table-ranks] [--widths 393] [--root out/web]
//   node tools/war-table/ranks.mjs --fallen               (every army defeated: each one's toppled painting, ART-WIRE-5)
//   node tools/war-table/ranks.mjs --clip <file.mp4>      (a short film for the owner at 393x852, two device px: the three moments, the
//   table gliding from one army to the next, then a pull back over the five)
import { createServer } from 'node:http';
import { existsSync, readFileSync, mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const out = arg('--out', 'docs/samples/war-table-ranks');
const clip = arg('--clip');
const widths = clip ? [393] : arg('--widths', '393,360,412').split(',').map(Number);
const SIZES = { 393: 852, 360: 780, 412: 915 };
mkdirSync(out, { recursive: true });
const port = Number(process.env.PORT || 8784);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', json: 'application/json', woff2: 'font/woff2', opus: 'audio/ogg' };
const server = createServer((q, r) => {
  const file = `${arg('--root', 'out/web')}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(file)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(file));
}).listen(port);

// (an army's record with `stars` won, tier by tier: Normal 3, Hard 3, Elite 3, Legendary 1, Mythic 1)
const TIER_STARS = [3, 3, 3, 1, 1];
const record = (stars) => {
  const met = {};
  TIER_STARS.forEach((n, t) => {
    const k = Math.max(0, Math.min(n, stars));
    stars -= k;
    if (k) met[String(t)] = (1 << k) - 1;
  });
  return { best: 20, won: 20, clears: 1, stars: {}, met };
};
// (--fallen, ART-WIRE-5: every army defeated, to see each one's toppled painting)
const ALL = ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'];
const fallenMode = process.argv.includes('--fallen');
const RANKS = fallenMode ? Object.fromEntries(ALL.map((id) => [id, 11])) : { orcs: 2, undead: 4, beasts: 7, wildwood: 9, labyrinth: 11 };
const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const save = {
  seed: 7, crowns: 9000, stones: 25, unlocked: party, party, starter: { packs: [], pick: 0 }, shards: {}, stars: {},
  xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armySeen: fallenMode ? ALL : ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'],
  armies: Object.fromEntries(Object.entries(RANKS).map(([id, n]) => [id, record(n)])), achievements: [], stash: [],
  opened: ['castle', 'tower', 'calamity', ...(fallenMode ? ALL : ['undead', 'beasts', 'wildwood', 'labyrinth', 'ogres'])],
  castle: { treasury: 3, barracks: 4, armoury: 3, mageTower: 2, stable: 2, library: 3, chapel: 2, smithy: 1 }, chapel: true,
};
const NOW = fallenMode ? Object.fromEntries(ALL.map((id) => [id, 'fallen'])) : { orcs: 'copper', undead: 'silver', beasts: 'gold', wildwood: 'legend', labyrinth: 'fallen' };
// (what the table last showed for the moments: the Undead copper, the Wildwood gold, the Labyrinth in its flame)
const BEFORE = { ...NOW, undead: 'copper', wildwood: 'gold', labyrinth: 'legend' };

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const results = [];
// (opens the war table on a fresh page; `shown`: the bases the table last showed (none: an old save's first look, no moment))
async function openTable(width, { shown, reduced = false, video } = {}) {
  const height = SIZES[width];
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: reduced ? 'reduce' : 'no-preference',
    ...(video ? { recordVideo: { dir: video, size: { width: width * 2, height: height * 2 } } } : {}),
  });
  const page = await context.newPage();
  const born = Date.now();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(([s, shown]) => {
    if (sessionStorage.getItem('wt-ranks')) return;
    sessionStorage.setItem('wt-ranks', '1');
    localStorage.setItem('legends.meta', JSON.stringify(s));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
    if (shown) localStorage.setItem('legends.tableRanks', JSON.stringify(shown));
    else localStorage.removeItem('legends.tableRanks');
  }, [save, shown]);
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  // (the War Room's first-visit tutorial cards, closed before the table is opened, so a moment waits for nothing)
  await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); window.__game.home.openArmies(); });
  await page.waitForSelector('.wtCanvas', { timeout: 20000 });
  for (let i = 0; i < 4; i++) {
    const got = page.locator('.omPrimary', { hasText: 'Got it' });
    if (!(await got.count())) break;
    await got.first().click();
    await page.waitForTimeout(300);
  }
  await page.waitForFunction(() => { const t = document.querySelector('.wtRoot').table; return t.frames > 2 && [...t.pics.values()].every(Boolean) && t.pics.size >= 12; }, null, { timeout: 60000 });
  const table = (fn, a) => page.evaluate(([fn, a]) => { const t = document.querySelector('.wtRoot').table; return new Function('t', 'a', fn)(t, a); }, [fn, a]);
  // (how far into the page's film the table was ready: the clip starts there)
  return { context, page, errors, table, ready: (Date.now() - born) / 1000 };
}
const camp = (table, id) => table("const i = t.camps.findIndex((_, n) => ['orcs','undead','beasts','wildwood','labyrinth','ogres','infernal','yokai','golems'][n] === a); return t.camps[i]", id);

try {
  if (fallenMode) {
    // (each defeated army's toppled painting close, and the whole table of them, at each width)
    for (const width of widths) {
      const { context, page, errors, table } = await openTable(width, { shown: NOW });
      await table("t.view('whole')");
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${out}/fallen-all-${width}.jpg`, type: 'jpeg', quality: 84 });
      for (const id of ALL) {
        const [x, y] = await camp(table, id);
        await table('t.view(a)', { x, y: y - 80, s: 1.35 });
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${out}/fallen-${id}-${width}.jpg`, type: 'jpeg', quality: 84 });
      }
      results.push({ width, errors, ranks: await table('return t.ranks') });
      console.log(JSON.stringify(results.at(-1)));
      await context.close();
    }
    writeFileSync(`${out}/fallen-results.json`, JSON.stringify(results, null, 1));
  } else if (clip) {
    // (the owner's film: the table opening on the Undead's silver rising, then the Wildwood catching its flame, a pan over the four)
    const dir = `${out}/.video`;
    rmSync(dir, { recursive: true, force: true });
    const { context, page, table, ready } = await openTable(393, { shown: BEFORE, video: dir });
    // (the three moments, one after another: the table glides to each army in turn)
    await page.waitForFunction(() => document.querySelector('.wtRoot').table.moments.length === 0, null, { timeout: 30000 });
    await page.waitForTimeout(1500);
    // (then a slow pull back over the five)
    const c = await table('return t.cam');
    for (let n = 0; n <= 45; n++) {
      const f = n / 45;
      const e = f * f * (3 - 2 * f);
      await table('t.view(a)', { x: c.x + (720 - c.x) * e, y: c.y + (1080 - c.y) * e, s: c.s + (0.5 - c.s) * e });
      await page.waitForTimeout(33);
    }
    await page.waitForTimeout(2000);
    await context.close();
    const webm = readdirSync(dir).find((f) => f.endsWith('.webm'));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.max(0, ready - 0.4)), '-i', `${dir}/${webm}`, '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-movflags', '+faststart', clip]);
    rmSync(dir, { recursive: true, force: true });
    console.log('clip', clip, Math.round(readFileSync(clip).length / 1024), 'KB');
  } else {
    for (const width of widths) {
      const r = { width };
      // (the four ranks, settled: the table has shown them before, so no moment plays)
      {
        const { context, page, errors, table } = await openTable(width, { shown: NOW });
        r.ranks = await table('return t.ranks');
        await table("t.view({ x: 720, y: 1080, s: 0.5 })");
        await page.waitForTimeout(700);
        await page.screenshot({ path: `${out}/five-${width}.jpg`, type: 'jpeg', quality: 84 });
        for (const id of Object.keys(NOW)) {
          const [x, y] = await camp(table, id);
          await table('t.view(a)', { x, y: y - 95, s: 1.35 });
          await page.waitForTimeout(500);
          await page.screenshot({ path: `${out}/${NOW[id]}-${width}.jpg`, type: 'jpeg', quality: 84 });
        }
        // (the frame rate at rest with the legend in view and burning)
        const [x, y] = await camp(table, 'wildwood');
        await table('t.view(a)', { x, y: y - 95, s: 1.0 });
        r.legendFps = await page.evaluate(async () => {
          const t = document.querySelector('.wtRoot').table;
          const f0 = t.frames;
          const t0 = performance.now();
          await new Promise((res) => setTimeout(res, 2500));
          return Math.round(((t.frames - f0) * 10000) / (performance.now() - t0)) / 10;
        });
        r.errors = errors;
        await context.close();
      }
      // (the rank-up moments: the table told it last showed the Undead copper, the Wildwood gold and the Labyrinth in its flame)
      {
        const { context, page, errors, table } = await openTable(width, { shown: BEFORE });
        r.moments = await table('return t.moments.map((o) => [o.i, o.from, o.to])');
        const t0 = Date.now();
        for (const ms of [150, 450, 900, 1500, 2600]) {
          await page.waitForTimeout(Math.max(0, ms - (Date.now() - t0)));
          await page.screenshot({ path: `${out}/rankup-silver-${ms}-${width}.jpg`, type: 'jpeg', quality: 84 });
        }
        // (the next moment, the Wildwood's: the table glides to it)
        await page.waitForFunction(() => { const t = document.querySelector('.wtRoot').table; return t.moments.length && t.moments[0].to === 'legend' && t.moments[0].t0 !== null; }, null, { timeout: 10000 });
        const t1 = Date.now();
        for (const ms of [250, 1300, 1700, 2400]) {
          await page.waitForTimeout(Math.max(0, ms - (Date.now() - t1)));
          await page.screenshot({ path: `${out}/rankup-legend-${ms}-${width}.jpg`, type: 'jpeg', quality: 84 });
        }
        // (the last, the Labyrinth's topple: the table glides to it)
        await page.waitForFunction(() => { const t = document.querySelector('.wtRoot').table; return t.moments.length && t.moments[0].to === 'fallen' && t.moments[0].t0 !== null; }, null, { timeout: 10000 });
        const t2 = Date.now();
        for (const ms of [200, 900, 1250, 1600, 2600]) {
          await page.waitForTimeout(Math.max(0, ms - (Date.now() - t2)));
          await page.screenshot({ path: `${out}/rankup-fallen-${ms}-${width}.jpg`, type: 'jpeg', quality: 84 });
        }
        r.shownAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('legends.tableRanks')));
        r.momentsLeft = await table('return t.moments.length');
        r.momentErrors = errors;
        await context.close();
      }
      // (once played, a moment does not play again)
      {
        const { context, table } = await openTable(width, { shown: { ...NOW } });
        r.again = await table('return t.moments.length');
        await context.close();
      }
      // (motion reduced: the legend's flame still, no sheen, no glints)
      {
        const { context, page, table } = await openTable(width, { shown: NOW, reduced: true });
        const [x, y] = await camp(table, 'wildwood');
        await table('t.view(a)', { x, y: y - 95, s: 1.35 });
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${out}/legend-reduced-${width}.jpg`, type: 'jpeg', quality: 84 });
        await context.close();
      }
      console.log(JSON.stringify(r));
      results.push(r);
    }
    writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1));
  }
} finally {
  await browser.close();
  server.close();
}
