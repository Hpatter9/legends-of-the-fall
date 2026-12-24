// STAMINA shots and checks (docs/notes/stamina.md). After `npm run web`:   node tools/stamina/shots.mjs   (OUT=docs/samples/stamina, SIZES=393,360,412)
// At each size, on a real page: the top bar, the card, an army's War Council with its cost, Start with too little (the card, nothing begun), the
// Daily's and the road's costs, Hester's shelf; then a run begun, its waves charged once, a reload mid-fight, and a run carried on at none.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
const PORT = Number(process.env.PORT ?? 9071), root = process.env.ROOT ?? 'out/web', OUT = process.env.OUT ?? 'docs/samples/stamina';
const SIZES = (process.env.SIZES ?? '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', opus: 'audio/ogg', mp4: 'video/mp4' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const PARTY = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };
for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript((party) => {
    // (the cards the game raises by itself, an unlock's tutorial, are not what is looked at)
    setInterval(() => document.querySelectorAll('.omVeil:not([data-asked]):not(#autoSum)').forEach((v) => v.dispatchEvent(new Event('omclose'))), 150);
    if (sessionStorage.getItem('st-set')) return;
    sessionStorage.setItem('st-set', '1');
    localStorage.clear();
    const armies = {};
    for (const id of ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth']) armies[id] = { best: 15, won: 15, clears: 1, stars: {}, met: { 0: 7 } };
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 99999, stones: 1234, unlocked: party, party, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 1, stable: 0, library: 0 }, shards: {}, armies, achievements: [], daily: {} }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false }));
  }, PARTY);
  const load = async () => {
    await page.goto(`http://localhost:${PORT}/?stamina=1`);
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
    await page.waitForTimeout(2500);
    await page.addStyleTag({ content: '#tip, .tip, #tipBox, .say, [class*=bubble], [class*=Bubble], #quip, .toast { display: none !important; }' });
  };
  const clear = () => page.evaluate(async () => {
    for (let i = 0; i < 12; i++) {
      const c = [...document.querySelectorAll('.omVeil')].pop();
      if (!c) return;
      c.dispatchEvent(new Event('omclose'));
      await new Promise((r) => setTimeout(r, 250));
    }
  });
  const shot = (n) => page.screenshot({ path: `${OUT}/${n}-${w}.png` });
  const set = (n) => page.evaluate((n) => { const g = window.__game; Object.assign((g.meta.stamina ??= { king: 1 }), { n, at: Date.now() }); g.home.refresh(); }, n);
  const held = () => page.evaluate(() => window.__game.meta.stamina?.n);
  await load();
  await clear();
  await page.evaluate(() => window.__game.home.open());
  await page.waitForTimeout(800);
  await clear();
  check((await held()) === 120, `${w}: an old save starts full`);
  const bar = await page.evaluate(() => { const t = document.getElementById('hmTop'); const kids = [...t.children].filter((x) => x.offsetParent && x.id && x.id !== 'hmBest').map((x) => { const r = x.getBoundingClientRect(); return [x.id, Math.round(r.left), Math.round(r.right), Math.round(r.top + r.height / 2), Math.round(r.height)]; }); return kids; });
  const mids = bar.map((b) => b[3]);
  check(Math.max(...mids) - Math.min(...mids) < 12 && bar.every((b) => b[2] <= w), `${w}: the top bar on one row (${bar.map((b) => b.join(' ')).join(' | ')})`);
  await set(23);
  await shot('camp');
  await page.locator('#hmStamina').click();
  await page.waitForTimeout(500);
  await shot('card');
  await page.locator('[data-refill=crowns]').click();
  await page.waitForTimeout(300);
  check((await held()) === 143, `${w}: a refill for crowns, over the cap (${await held()})`);
  await shot('card-over');
  await clear();
  await set(9);
  await page.evaluate(() => window.__game.home.openArmies('orcs'));
  await page.waitForTimeout(1500);
  await page.locator('.asFight').first().click();
  await page.waitForTimeout(1800);
  await shot('council');
  await page.locator('#ptGo').click();
  await page.waitForTimeout(500);
  check(await page.evaluate(() => !!document.getElementById('staminaCard') && !document.getElementById('party').hidden), `${w}: March with 9 of 15 opens the card, the War Council still there`);
  const onTop = await page.evaluate(() => { const r = document.querySelector('#staminaCard .om').getBoundingClientRect(); return !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('#staminaCard'); });
  check(onTop, `${w}: the card lies over it`);
  await shot('short');
  await page.locator('[data-refill=stones]').click();
  await page.waitForTimeout(300);
  await clear();
  await page.locator('#ptGo').click();
  await page.waitForFunction(() => window.__game.run?.mode?.army === 'orcs' && window.__game.b?.phase === 'deploy');
  await page.waitForTimeout(2500);
  await clear();
  check((await held()) === 129, `${w}: a run begun takes nothing yet (${await held()})`);
  const fight = async () => {
    await page.evaluate(() => { const g = window.__game; g.run.roster = g.run.roster.length ? g.run.roster : g.meta.party.map((kind, i) => ({ id: 100 + i, kind, grade: 3 })); g.newBattle(); });
    await page.waitForTimeout(1500);
    await page.evaluate(() => { const g = window.__game; g.autoArrange(true); g.begin(); });
    await page.waitForFunction(() => window.__game.b?.phase !== 'deploy');
  };
  await fight();
  check((await held()) === 128, `${w}: the first wave takes 1 (${await held()})`);
  await load();
  await clear();
  await page.evaluate(() => window.__game.resume());
  await page.waitForTimeout(2500);
  await clear();
  await fight();
  check((await held()) === 128, `${w}: closed mid-fight and opened again, it is not paid twice (${await held()})`);
  await page.evaluate(() => { const g = window.__game; g.meta.stamina.n = 0; g.meta.stamina.at = Date.now(); g.run.stage = 2; g.newBattle(); });
  await page.waitForTimeout(1500);
  await fight();
  check((await held()) === 0 && (await page.evaluate(() => window.__game.b.phase)) === 'fight', `${w}: with none left the run fights on`);
  await page.evaluate(() => window.__game.home.open());
  await page.waitForTimeout(1200);
  await clear();
  await page.evaluate(() => { const g = window.__game; g.meta.stamina.n = 23; const d = new Date(); g.meta.daily[String(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate())] = { best: 4, plays: 1 }; g.home.hooks.onDaily(); });
  await page.waitForTimeout(900);
  check(await page.evaluate(() => !!document.getElementById('dailyCard') && !document.querySelector('#dailyCard .stCost')), `${w}: the Daily's practice names no cost`);
  await clear();
  await page.evaluate(() => window.__game.openRoad());
  await page.waitForTimeout(1500);
  await shot('road');
  await clear();
  await page.evaluate(() => { const g = window.__game; g.home.open(); g.home.openShop(); });
  await page.waitForTimeout(900);
  await page.evaluate(() => [...document.querySelectorAll('#stall button')].find((b) => /Chests/.test(b.textContent))?.click());
  await page.waitForTimeout(600);
  await page.evaluate(() => document.querySelector('#stall .stShop')?.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(300);
  await shot('stall');
  // (an auto-replay of three with enough for two: it ends at the camp, its own summary the one card, saying why)
  await page.evaluate(() => {
    const g = window.__game;
    document.querySelector('#stall .hsBack')?.click();
    g.home.open();
    const s = g.meta.stamina;
    s.n = 20; s.at = Date.now();
    g.run.over = true; // (the run left above is done with, so Auto asks nothing first)
    localStorage.removeItem('legends.run');
    g.home.openArmies('orcs');
  });
  await page.waitForTimeout(1200);
  // (the page opens on Hard, not yet cleared: Normal, the tier suggested, is the one Auto repeats)
  await page.locator('button.wrSuggest').click();
  await page.locator('.asAuto').click();
  await page.waitForTimeout(300);
  const go = page.locator('.asGo .asFight');
  await go.click();
  if ((await page.evaluate(() => document.getElementById('party').hidden)) && (await go.count())) await go.click();
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('ptGo').click());
  await page.waitForFunction(() => !!window.__game.auto);
  // (each of the run's fights is given to the heroes: only the replay's own steps are looked at)
  const seen = await page.evaluate(async () => {
    const g = window.__game;
    const cards = new Set();
    const watch = new MutationObserver(() => document.querySelectorAll('.omVeil').forEach((v) => cards.add(v.id)));
    watch.observe(document.body, { childList: true });
    const until = performance.now() + 400000;
    while (g.auto && performance.now() < until) {
      if (g.b.phase === 'fight') g.b.units.filter((u) => u.side === 'foe' && u.hp > 0).forEach((u) => (u.hp = Math.min(u.hp, 1)));
      await new Promise((r) => setTimeout(r, 60));
    }
    await new Promise((r) => setTimeout(r, 900));
    watch.disconnect();
    return { cards: [...cards], line: document.querySelector('#autoSum .omSub')?.textContent, button: document.getElementById('asumOk')?.textContent, cleared: !!g.run.cleared, n: g.meta.stamina.n };
  });
  await shot('auto-ends');
  check(/^Not enough stamina for the next run\. 1 of 3 runs/.test(seen.line ?? '') && seen.button === 'Home', `${w}: the auto-replay's summary says why (${JSON.stringify(seen)})`);
  check(!seen.cards.includes('staminaCard'), `${w}: no stamina card with it`);
  await page.locator('#asumOk').click();
  await page.waitForTimeout(1500);
  check(await page.evaluate(() => window.__game.home.isOpen && document.getElementById('autoSum') === null && !document.getElementById('staminaCard') && !/stopped you/.test(document.getElementById('home').textContent)), `${w}: and it goes to the camp, which says nothing of a loss`);
  await shot('auto-camp');
  // (and where the Shop's medallion stands in the row too: the held store's build, `?shop=fake`, only looked at)
  await page.goto(`http://localhost:${PORT}/?stamina=1&shop=fake`);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.evaluate(() => { window.__game.home.open(); window.__game.meta.crowns = 99999; window.__game.home.refresh(); });
  await page.waitForTimeout(1500);
  const wide = await page.evaluate(() => [...document.getElementById('hmTop').children].filter((x) => x.offsetParent && x.id && x.id !== 'hmBest').map((x) => { const r = x.getBoundingClientRect(); return [x.id, Math.round(r.left), Math.round(r.right), Math.round(r.top + r.height / 2)]; }));
  check(wide.some((b) => b[0] === 'hmShop') && Math.max(...wide.map((b) => b[3])) - Math.min(...wide.map((b) => b[3])) < 12, `${w}: one row with the Shop too (${wide.map((b) => b.join(' ')).join(' | ')})`);
  await page.screenshot({ path: `${OUT}/bar-shop-${w}.png`, clip: { x: 0, y: 0, width: w, height: 110 } });
  await ctx.close();
}
await browser.close();
srv.close();
console.log(bad ? `${bad} problem(s)` : 'all good');
process.exit(bad ? 1 : 0);
