// KEEP-MAP: the Castle tab's map in the real game, at the three upright phones (393x852, 360x780, 412x915 with motion reduced).
// Loads an old save (a castle with no map), checks it is laid onto the map, takes the screenshots, opens the keep's card, taps a shut far
// plot (it says why), taps an open plot's "+" and raises a building from its list on that plot (KEEP-MAP 4: no tabs; the plot glides into
// the strip above the list, then the map to the works, and the wall moves out), upgrades it from a tap on it on the map, taps a hero, pans and pinches, and measures the map's cost (frames a second, the time a frame takes to draw, the canvas and the
// ground's size). Run after `npm run web`:  node tools/keep-map/check.mjs [--out dir]
import { createServer } from 'node:http';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
/** KEEP-MAP 5: close any card over the map (a notice, a word of advice) so the taps land on the map. */
async function clearCards(page) {
  for (let i = 0; i < 6; i++) {
    const b = page.locator('button:visible', { hasText: /^\s*(✕\s*)?(Got it|Close)\s*$/ }).first();
    if (!(await b.count())) return;
    await b.click({ timeout: 2000 }).catch(() => undefined);
    await page.waitForTimeout(400);
  }
}
const { chromium } = createRequire(import.meta.url)('playwright');
import { chromiumPath } from '../lib/browser.mjs';

const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'docs/samples/keep-map-2';
mkdirSync(out, { recursive: true });
const root = process.argv.includes('--root') ? process.argv[process.argv.indexOf('--root') + 1] : 'out/web';
const port = Number(process.env.PORT || 8761);
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', opus: 'audio/ogg', json: 'application/json', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const server = createServer((q, r) => {
  const file = `${root}/${decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html'}`;
  if (!existsSync(file)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
  r.end(readFileSync(file));
}).listen(port);

const party = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const heroes = [...party, 'paladin', 'druid', 'barbarian', 'ranger', 'warlock', 'illusionist', 'gunslinger', 'mercenary', 'buccaneer', 'lancer', 'reaper', 'sage', 'priestess', 'dragoon', 'peasant'];
/** An old save: a built castle, the builders at work, and no map at all (as every save from before KEEP-MAP). */
// (keepFilm: every stage of the keep's film already seen, so no film waits in front of the card this looks for)
const oldSave = {
  keepFilm: 5,
  seed: 7, crowns: 6000, stones: 25, unlocked: heroes, party, starter: { packs: [], pick: 0 },
  castle: { treasury: 3, barracks: 4, armoury: 2, mageTower: 1, stable: 0, library: 2, chapel: 2 }, chapel: true,
  works: { id: 'stable', level: 1, doneAt: Date.now() + 4 * 60_000 },
  shards: {}, stars: {}, xp: Object.fromEntries(party.map((k) => [k, 29760])), bestStage: 14, daily: {}, bosses: [], armies: {}, armySeen: [], achievements: [], stash: [], opened: ['castle'],
};
const freshSave = { ...oldSave, castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 0, stable: 0, library: 0 }, chapel: false, works: undefined, unlocked: party };

const browser = await chromium.launch({ executablePath: chromiumPath(), args: ['--no-sandbox'] });
const results = [];
try {
  for (const [width, height] of [[393, 852], [360, 780], [412, 915]]) {
    const reduced = width === 412;
    for (const [name, save] of [['fresh', freshSave], ['old', oldSave]]) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: reduced ? 'reduce' : 'no-preference' });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => { errors.push(e.message); if (process.env.DEBUG) console.log('pageerror', e.message, e.stack); });
      await page.addInitScript((s) => {
        if (sessionStorage.getItem('km-fixture')) return;
        sessionStorage.setItem('km-fixture', '1');
        localStorage.setItem('legends.meta', JSON.stringify(s));
        localStorage.setItem('lotf-tips-off', '1');
        localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, ruler: 'iron_stag' }));
      }, save);
      await page.goto(`http://localhost:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
      await page.evaluate(() => { document.getElementById('tipSkip')?.click(); window.__game.home.open(); window.__game.home.show('castle'); });
      await page.waitForFunction(() => { const m = window.__game.home.castle.map; return m.frames > 2 && m.walkers.length > 0 && m.walkers.every((w) => w.small); }, null, { timeout: 60000 });
      // (KEEP-MAP 2: the rendered castle in place of the stand-ins, once its pictures have loaded)
      // (the hours are pinned to day, whatever this machine's clock says; dusk is asked for below)
      await page.evaluate(() => { window.__game.home.castle.map.nightNow = () => false; });
      if (process.env.RENDERED !== '0') await page.waitForFunction(() => { const m = window.__game.home.castle.map; m.draw(); return !m.night && m.rendered && [...m.pics.values()].every(Boolean); }, null, { timeout: 60000 });
      await page.waitForTimeout(1500);
      const r = { width, save: name };
      // (the old castle carried over: every building that stands has a plot, the near ring first)
      const plots = await page.evaluate(() => window.__game.home.meta.keep.plots);
      if (name === 'old') {
        assert.deepEqual(Object.values(plots).sort(), ['armoury', 'barracks', 'chapel', 'library', 'mageTower', 'stable', 'treasury'], 'every standing building placed');
        assert.equal(plots.N2, 'mageTower');
        const castle = await page.evaluate(() => window.__game.home.meta.castle);
        assert.equal(castle.treasury, 3); assert.equal(castle.barracks, 4); assert.equal(castle.chapel, 2);
      } else assert.deepEqual(plots, {});
      r.plots = plots;
      // (the page does not scroll under the map; the map fills it to the tab bar)
      const box = await page.evaluate(() => {
        const wrap = document.querySelector('.kmWrap').getBoundingClientRect();
        const tabs = document.getElementById('hmTabs').getBoundingClientRect();
        const sc = document.querySelector('.crScroll');
        return { top: wrap.top, bottom: wrap.bottom, tabsTop: tabs.top, scrolls: sc.scrollHeight > sc.clientHeight + 1, pageW: document.documentElement.scrollWidth };
      });
      assert.ok(!box.scrolls, 'the page does not scroll in the map view');
      assert.ok(Math.abs(box.bottom - box.tabsTop) <= 2, `the map reaches the tab bar (${box.bottom} vs ${box.tabsTop})`);
      assert.ok(box.pageW <= width, 'no sideways scroll');
      r.mapBox = box;
      // (KEEP-MAP 5: a notice raised on load (CASTLE-GATES' "Each feature has its building") is closed first, or the taps below land on it)
      await clearCards(page);
      await page.screenshot({ path: `${out}/${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
      // (the cost: frames a second at rest, a frame's drawing time, the canvas and the ground)
      const cost = await page.evaluate(async () => {
        const m = window.__game.home.castle.map;
        const f0 = m.frames;
        const t0 = performance.now();
        await new Promise((res) => setTimeout(res, 3000));
        const fps = ((m.frames - f0) * 1000) / (performance.now() - t0);
        // (the longest gap between two of the page's frames over two seconds of the map running: a stall would show here)
        let last = performance.now();
        let gap = 0;
        await new Promise((res) => { const until = last + 2000; const step = () => { const n = performance.now(); gap = Math.max(gap, n - last); last = n; if (n < until) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
        const times = [];
        for (let i = 0; i < 40; i++) { const a = performance.now(); m.draw(); times.push(performance.now() - a); }
        times.sort((a, b) => a - b);
        const c = document.querySelector('.kmCanvas');
        return { fps: Math.round(fps * 10) / 10, drawMsMedian: Math.round(times[20] * 100) / 100, drawMsP90: Math.round(times[36] * 100) / 100, longestFrameGapMs: Math.round(gap), canvas: [c.width, c.height], res: m.res, groundBytes: m.textureBytes, walkers: m.walkers.length };
      });
      assert.ok(cost.fps <= 31.5, `at rest the map draws 30 a second at most (${cost.fps})`);
      assert.ok(cost.res <= 2, 'two device pixels at most');
      r.cost = cost;
      // (dusk and night: the dusk renders, lit windows and firelight; the Keep card's Daylight keeps it day)
      if (process.env.RENDERED !== '0') {
        await page.evaluate(() => { const m = window.__game.home.castle.map; m.nightNow = () => true; });
        await page.waitForFunction(() => { const m = window.__game.home.castle.map; m.draw(); return m.night && m.rendered && [...m.pics.values()].every(Boolean); }, null, { timeout: 60000 });
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${out}/${name}-night-${width}.jpg`, type: 'jpeg', quality: 80 });
        await page.evaluate(() => { const m = window.__game.home.castle.map; m.nightNow = () => false; m.draw(); });
        await page.waitForFunction(() => { const m = window.__game.home.castle.map; m.draw(); return !m.night && m.rendered && m.baseKey.endsWith('|d') && [...m.pics.values()].every(Boolean); }, null, { timeout: 60000 });
      }
      if (!reduced) {
        // (the heroes walk: two frames apart, the picture differs)
        const a = await page.locator('.kmCanvas').evaluate((c) => c.toDataURL());
        await page.waitForTimeout(600);
        const b = await page.locator('.kmCanvas').evaluate((c) => c.toDataURL());
        assert.ok(a !== b, 'the map moves');
      } else {
        await page.evaluate(() => window.__game.home.castle.map.draw());
        const a = await page.locator('.kmCanvas').evaluate((c) => c.toDataURL());
        await page.waitForTimeout(900);
        await page.evaluate(() => window.__game.home.castle.map.draw());
        const b = await page.locator('.kmCanvas').evaluate((c) => c.toDataURL());
        // (the builders' clock ticks on even with motion reduced, so stillness is checked on a castle with no works)
        if (name === 'fresh') assert.ok(a === b, 'reduced motion: the map stands still');
      }
      const canvas = await page.locator('.kmCanvas').boundingBox();
      const toScreen = (wx, wy) => page.evaluate(([x, y]) => { const m = window.__game.home.castle.map; const c = m.cam; return [(x - c.x) * c.s + m.vw / 2, (y - c.y) * c.s + m.vh / 2]; }, [wx, wy]);
      // (tap the keep: its card)
      const [kx, ky] = await toScreen(512, 772);
      // (Duchess and the heroes step aside a moment, so the taps below land on the keep and the plot, not on someone in front of them)
      const aside = () => page.evaluate(() => { const m = window.__game.home.castle.map; if (m.goat) { m.goat.px = 40; m.goat.py = 1500; m.goat.mode = 'graze'; m.goat.at = 1e12; } for (const w of m.walkers) w.alpha = 0; });
      await aside();
      // (the Castle's word of advice comes up a moment after the notice above is closed)
      await page.waitForTimeout(800);
      await clearCards(page);
      if (process.env.DEBUG) {
        page.on('console', (m) => console.log('page:', m.text()));
        await page.evaluate(() => { const m = window.__game.home.castle.map; const o = m.hooks; m.hooks = { ...o, keep: () => { console.log('KEEP'); o.keep(); }, hero: (k) => { console.log('HERO ' + k); o.hero(k); }, duchess: (...a) => { console.log('GOAT'); o.duchess(...a); }, site: (i) => { console.log('SITE ' + i); o.site(i); } }; });
        console.log('tap', kx, ky, canvas);
      }
      await page.mouse.click(canvas.x + kx, canvas.y + ky);
      await page.waitForSelector('#castleCourt', { timeout: 5000 });
      await page.screenshot({ path: `${out}/keep-card-${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
      if (await page.locator('#castleCourt').count()) await page.locator('#castleCourt .omBack').click();
      await page.waitForSelector('#castleCourt', { state: 'detached', timeout: 5000 });
      await page.waitForTimeout(300);
      // (KEEP-MAP 4: no tabs and no Build button; the recentre button back in its corner)
      const nav = await page.evaluate(() => {
        const wrap = document.querySelector('.kmWrap').getBoundingClientRect();
        const rc = document.querySelector('.kmRecentre').getBoundingClientRect();
        return { tabs: document.querySelectorAll('.crTabs, .crTab, #castleTab-buildings, .crLedger, .crBuilding, .kmBuild').length, recentre: { right: Math.round(wrap.right - rc.right), bottom: Math.round(wrap.bottom - rc.bottom) } };
      });
      assert.equal(nav.tabs, 0, 'the tabs and the Build button are gone');
      assert.ok(nav.recentre.right <= 12 && nav.recentre.bottom <= 14, `the recentre button in its corner (${JSON.stringify(nav.recentre)})`);
      r.recentre = nav.recentre;
      // (works in progress elsewhere: let them stand first so the builders are free)
      const hadWorks = await page.evaluate(() => { const m = window.__game.home.meta; if (m.works) m.works.doneAt = Date.now() - 1; return !!m.works; });
      if (hadWorks) {
        // (the builders finish: the "Built" card comes up, and is closed)
        await page.waitForSelector('#builtPop', { timeout: 5000 });
        await page.screenshot({ path: `${out}/finished-${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
        await page.locator('#builtPop .omBack').click();
        await page.waitForSelector('#builtPop', { state: 'detached', timeout: 5000 });
      }
      await page.locator('.kmRecentre').click();
      await page.waitForTimeout(400);
      await aside();
      const plotAt = (p) => page.evaluate((p) => window.__game.home.castle.map.plotOnScreen(p), p);
      const order = ['SE1', 'N1', 'NE1', 'SW1', 'NW1', 'N2', 'NE2', 'SW2', 'NW2', 'SE2'];
      const looks = await page.evaluate((order) => { const k = window.__game.home.meta.keep; return order.map((p) => [p, k.plots[p] ? 'built' : (p.endsWith('1') || k.plots[p.slice(0, -1) + '1']) ? 'open' : 'shut']); }, order);
      await page.screenshot({ path: `${out}/plots-${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
      // (a shut far plot: a tap says why, and opens nothing)
      const shut = looks.find(([, l]) => l === 'shut')?.[0];
      if (shut) {
        const [sx, sy] = await plotAt(shut);
        await page.mouse.click(canvas.x + sx, canvas.y + sy);
        await page.waitForTimeout(400);
        const said = await page.evaluate(() => { const q = document.getElementById('quip'); return q && getComputedStyle(q).opacity !== '0' ? q.textContent : ''; });
        assert.match(said, /near plot of the .* side first/, `a shut plot says why (${said})`);
        assert.equal(await page.locator('#castleBuild').count(), 0, 'a shut plot opens no list');
        await page.screenshot({ path: `${out}/plot-shut-${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
        r.shut = { plot: shut, said };
        await page.waitForTimeout(3400);
      }
      // (tap an open plot: the last open one round, so not where the game would put the building itself)
      const free = looks.filter(([, l]) => l === 'open').pop()[0];
      await aside();
      const [fx, fy] = await plotAt(free);
      await page.mouse.click(canvas.x + fx, canvas.y + fy);
      await page.waitForSelector('#castleBuild', { timeout: 5000 });
      await page.waitForTimeout(1100);
      const list = await page.evaluate(() => {
        const v = document.getElementById('castleBuild');
        const card = v.querySelector('.om').getBoundingClientRect();
        const body = v.querySelector('.omBody');
        const rows = [...v.querySelectorAll('[data-site]')].map((e) => ({ id: e.dataset.site, state: e.dataset.state, off: e.disabled, words: e.textContent }));
        const bg = getComputedStyle(v).backgroundImage;
        return { plot: v.dataset.plot, top: card.top, scrolls: body.scrollHeight > body.clientHeight + 1, rows, pager: v.querySelector('.omPrimary')?.textContent ?? '', seeThrough: /transparent|rgba/.test(bg) };
      });
      await page.screenshot({ path: `${out}/plot-list-${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
      assert.equal(list.plot, free, 'the list is the tapped plot\'s');
      assert.ok(!list.scrolls, 'the list does not scroll');
      assert.ok(list.top > height * 0.25, `the map stays in sight above the list (${list.top})`);
      assert.ok(list.seeThrough, 'the veil is see-through');
      assert.ok(list.rows.length > 0, 'buildings to raise');
      // (the tapped plot glided into the strip above the drawer)
      const [, gy] = await plotAt(free);
      const strip = list.top - canvas.y;
      assert.ok(gy > 0 && gy < strip, `the plot in sight above the list (${Math.round(gy)} of ${Math.round(strip)})`);
      for (const row of list.rows) {
        assert.ok(/crowns/.test(row.words), `${row.id} shows its price`);
        if (row.off) assert.ok(['busy', 'locked'].includes(row.state), `${row.id} greyed only with a reason`);
      }
      r.list = { plot: free, rows: list.rows.map((x) => `${x.id}:${x.state}`), pager: list.pager, top: Math.round(list.top), plotY: Math.round(gy) };
      if (list.pager) {
        // (a long list pages: the next page, then round to the first again)
        const [, n] = list.pager.match(/of (\d+)/);
        const seen = new Set(list.rows.map((x) => x.id));
        for (let i = 1; i < Number(n); i++) {
          await page.locator('#castleBuild .omPrimary').click();
          const more = await page.evaluate(() => [...document.querySelectorAll('#castleBuild [data-site]')].map((e) => e.dataset.site));
          for (const id of more) assert.ok(!seen.has(id), `${id} on one page only`), seen.add(id);
          assert.ok(await page.evaluate(() => { const b = document.querySelector('#castleBuild .omBody'); return b.scrollHeight <= b.clientHeight + 1; }), 'no page of it scrolls');
          if (i === 1) await page.screenshot({ path: `${out}/plot-list-page2-${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
        }
        await page.locator('#castleBuild .omPrimary').click();
        r.list.all = seen.size;
      }
      const pick = list.rows.find((x) => !x.off).id;
      const own = await page.evaluate((id) => ({ chapel: 'N1', library: 'NW1', treasury: 'NE1', armoury: 'SW1', barracks: 'SE1', mageTower: 'N2', stable: 'SE2', hall: 'NW2' })[id], pick);
      await page.locator(`#castleBuild [data-site="${pick}"]`).click();
      await page.waitForSelector('#castleCard', { timeout: 5000 });
      assert.equal(await page.locator('#castleCard [data-plot]').getAttribute('data-plot'), free, 'the card says it will stand on the tapped plot');
      await page.screenshot({ path: `${out}/build-card-${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
      const ringsBefore = await page.evaluate(() => ({ ...window.__game.home.castle.map.rings }));
      await page.locator('#castleCard .omPrimary').click();
      await page.waitForSelector('#castleCard', { state: 'detached', timeout: 5000 });
      // (the card goes, and the map glides to the plot, where the build plays)
      await page.waitForTimeout(1100);
      const landed = await page.evaluate((p) => { const h = window.__game.home; const m = h.castle.map; return { placed: h.meta.keep.plots[p], works: h.meta.works?.id, glide: !!m.glide, at: m.plotOnScreen(p), vw: m.vw, vh: m.vh }; }, free);
      assert.equal(landed.placed, pick, `${pick} raised on the tapped plot ${free}${own !== free ? ` (not its own, ${own})` : ''}`);
      assert.equal(landed.works, pick, 'the builders are at it');
      assert.ok(!landed.glide, 'the glide has ended');
      assert.ok(landed.at[0] > 0 && landed.at[0] < landed.vw && landed.at[1] > 0 && landed.at[1] < landed.vh, 'the plot in view');
      await page.screenshot({ path: `${out}/build-landed-${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
      const ringsAfter = await page.evaluate(() => ({ ...window.__game.home.castle.map.rings }));
      const side = free.slice(0, -1);
      assert.equal(ringsAfter[side], Number(free.slice(-1)), 'the wall moved out on that side');
      assert.ok(ringsAfter[side] >= ringsBefore[side]);
      r.raised = { plot: free, site: pick, own, before: ringsBefore[side], after: ringsAfter[side] };
      // (an upgrade from the building tapped on the map: the builders finish, then a tap on it opens its card with Upgrade)
      await page.evaluate(() => { window.__game.home.meta.works.doneAt = Date.now() - 1; });
      await page.waitForSelector('#builtPop', { timeout: 5000 });
      await page.locator('#builtPop .omBack').click();
      await page.waitForSelector('#builtPop', { state: 'detached', timeout: 5000 });
      await page.locator('.kmRecentre').click();
      await page.waitForTimeout(300);
      await aside();
      const [px, py] = await plotAt(free);
      await page.mouse.click(canvas.x + px, canvas.y + py);
      await page.waitForSelector('#castleCard', { timeout: 5000 });
      await page.screenshot({ path: `${out}/upgrade-card-${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
      const before = await page.evaluate((id) => { const m = window.__game.home.meta; return id === 'chapel' ? m.castle.chapel ?? 1 : m.castle[id]; }, pick);
      await page.locator('#castleCard .omPrimary').click();
      await page.waitForSelector('#castleCard', { state: 'detached', timeout: 5000 });
      await page.waitForTimeout(1100);
      const up = await page.evaluate(() => ({ ...window.__game.home.meta.works }));
      assert.equal(up.id, pick, 'the upgrade started from the tapped building');
      assert.equal(up.level, before + 1);
      await page.screenshot({ path: `${out}/upgrade-landed-${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
      r.upgraded = { site: pick, level: up.level };
      // (pinch in on the keep with two fingers is hard to script: zoom in with the wheel, pan with a drag, then back with the button)
      await page.mouse.move(canvas.x + kx, canvas.y + ky);
      for (let i = 0; i < 6; i++) await page.mouse.wheel(0, -120);
      await page.mouse.move(canvas.x + 200, canvas.y + 300);
      await page.mouse.down();
      await page.mouse.move(canvas.x + 150, canvas.y + 360, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(400);
      const cam = await page.evaluate(() => ({ ...window.__game.home.castle.map.cam }));
      assert.ok(cam.s > 0.7, 'zoomed in');
      await page.screenshot({ path: `${out}/zoomed-${name}-${width}.jpg`, type: 'jpeg', quality: 80 });
      // (a hero tapped opens its sheet)
      // (the heroes stepped aside for the taps above come back first)
      await page.evaluate(() => { for (const w of window.__game.home.castle.map.walkers) w.alpha = 1; });
      const hero = await page.evaluate(() => {
        const m = window.__game.home.castle.map;
        // (CASTLE-TAP 2: when the zoomed view holds no hero, it is centred on one, so the tap is tried at every phone, not skipped)
        const inView = (x) => { const c = m.cam; const sx = (x.x - c.x) * c.s + m.vw / 2; const sy = (x.y - c.y) * c.s + m.vh / 2; return x.alpha >= 1 && sx > 30 && sx < m.vw - 60 && sy > 60 && sy < m.vh - 70; };
        if (!m.walkers.some(inView)) {
          const w = m.walkers.find((x) => x.alpha >= 1);
          if (w) { m.cam = { ...m.cam, x: w.x, y: w.y - 18 }; m.draw(); }
        }
        const c = m.cam;
        const w = m.walkers.find((x) => { if (x.alpha < 1) return false; const sx = (x.x - c.x) * c.s + m.vw / 2; const sy = (x.y - c.y) * c.s + m.vh / 2; return sx > 30 && sx < m.vw - 60 && sy > 60 && sy < m.vh - 70; });
        return w ? { kind: w.kind, x: (w.x - c.x) * c.s + m.vw / 2, y: (w.y - 18 - c.y) * c.s + m.vh / 2 } : null;
      });
      assert.ok(hero, 'a hero to tap is in view');
      if (hero) {
        await page.evaluate(() => window.__game.home.castle.map.stop());
        await page.mouse.click(canvas.x + hero.x, canvas.y + hero.y);
        await page.waitForTimeout(700);
        r.heroTap = await page.evaluate(() => !document.getElementById('hmSheet').hidden);
        assert.ok(r.heroTap, `tapping ${hero.kind} opens its sheet`);
      }
      assert.deepEqual(errors, [], 'no page errors');
      results.push(r);
      console.log(JSON.stringify(r));
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
  writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1));
}
