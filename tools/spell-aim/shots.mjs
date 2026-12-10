// SPELL-AIM (docs/notes/spell-aim.md): the aim of the king's spells on the board, as the page draws it with a spell chosen and the finger on a
// tile, and the cast's flash. After `npm run web`:
//   node tools/spell-aim/shots.mjs [--sizes 393,360,412] [--out docs/samples/spell-aim] [--perf]
// For a light land (the orcs' highlands) and a dark one (the golems' crystal caverns), a fight held still: Smite (one tile), the Light Lance
// (a column), Shatter (a cross), Poison Cloud (a 5x5) and Rally (the whole field, as its node is lit under a dragging finger), each aimed at
// the foes (Rally at the heroes) and shot round what it lights: aim-<land>-<spell>-<w>.webp; and a Poison Cloud cast through the page's own
// cast (the fan's `castAt`), shot a beat after: flash-<land>-<w>.webp. Checks, as it goes, that every fighter the page marks stands on a lit
// tile (or the spell goes over the whole field) and that something is marked.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const root = process.env.ROOT ?? 'out/web';
const PORT = Number(process.env.PORT ?? 9101);
const SIZES = opt('--sizes', '393,360,412').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const OUT = opt('--out', 'docs/samples/spell-aim');
const TMP = 'out/spell-aim-shots';
const PERF = args.includes('--perf');
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });
const LANDS = { light: ['orcs', 3], dark: ['golems', 1] };
const SPELLS = ['smite', 'lance', 'shatter', 'poison', 'rally'];
const OWNED = ['knight', 'cleric', 'wizard', 'archer', 'samurai'];
const TUTORIALS = ['pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers', 'hall', 'armyWeakness', 'weeklyTrial', 'shop', 'relics'];
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));

const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let bad = 0;
const check = (ok, what) => { if (!ok) { bad++; console.log(`FAIL ${what}`); } };
const toWebp = (src, dst) => execFileSync('python3', ['-c', `from PIL import Image; Image.open(${JSON.stringify(src)}).save(${JSON.stringify(dst)}, quality=84, method=6)`]);

/** In the page: aim `id` at (u, v) (or, for a spell over the whole field, light its node as a dragging finger would), and read back what is
 *  lit: the tiles' and the marked fighters' screen boxes. */
const aimAt = (page, id, u, v) => page.evaluate(([id, u, v]) => {
  const g = window.__game;
  const c = g.app.canvas.getBoundingClientRect();
  if (u < 0) {
    g.spell = null;
    g.hover = null;
    g.previewAll = id;
  } else {
    g.previewAll = null;
    g.spell = id;
    g.hover = [u, v];
  }
  g.markTiles();
  for (const [i, s] of g.sprites) s.aim = g.aimHits.get(i) ?? null;
  g.app.renderer.render(g.app.stage);
  const b = g.b.board;
  const lit = g.boardView.aimLit.map((m) => { const p = m.toGlobal({ x: 0, y: 0 }); return [p.x + c.left, p.y + c.top]; });
  const hits = [...g.aimHits.keys()].map((i) => { const x = g.b.units.find((y) => y.id === i); return x ? { u: x.u, v: x.v } : null; }).filter(Boolean);
  const litSet = new Set(g.boardView.aimLit.map((m) => g.boardView.marks.indexOf(m)));
  return { lit, hits: hits.length, offTile: hits.filter((h) => !litSet.has(h.v * b.w + h.u)).length, whole: u < 0, w: innerWidth, h: innerHeight, panel: document.getElementById('panel')?.getBoundingClientRect().top ?? innerHeight };
}, [id, u, v]);

/** A crop round the lit tiles (the battlefield above the panel for a spell over the whole field). */
const cropOf = (a) => {
  if (a.whole || !a.lit.length) return { x: 0, y: 60, width: a.w, height: Math.max(100, a.panel - 60) };
  const xs = a.lit.map((p) => p[0]);
  const ys = a.lit.map((p) => p[1]);
  const x0 = Math.max(0, Math.min(...xs) - 90);
  const x1 = Math.min(a.w, Math.max(...xs) + 90);
  const y0 = Math.max(0, Math.min(...ys) - 110);
  const y1 = Math.min(a.panel, Math.max(...ys) + 60);
  return { x: x0, y: y0, width: Math.max(60, x1 - x0), height: Math.max(60, y1 - y0) };
};

for (const [W, H] of SIZES) {
  for (const [land, [army, stage]] of Object.entries(LANDS)) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(120000);
    page.on('pageerror', (e) => { bad++; console.log(`PAGE ERROR ${e.message}`); });
    await page.addInitScript(([owned, xp, tutorials]) => {
      if (sessionStorage.getItem('sa-set')) return;
      sessionStorage.setItem('sa-set', '1');
      localStorage.clear();
      localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 999, unlocked: owned, party: owned, pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, chapel: true, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs', 'golems'], ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), tutorials, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'] }));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
    }, [OWNED, xpAt(30), TUTORIALS]);
    await page.goto(`http://localhost:${PORT}/`, { timeout: 300000 });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 300000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.getElementById('tipSkip')?.click());
    await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, #quip, .notice, .toast, #bossCard { display: none !important; }' });
    await page.evaluate(([party, army, stage]) => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      g.home.go(() => {});
      g.startRun(r);
      g.autoArrange(true);
    }, [OWNED, army, stage]);
    await page.waitForTimeout(2500);
    for (let k = 0; k < 6; k++) {
      await page.evaluate(() => { for (const b of document.querySelectorAll('button')) if (b.offsetParent && /^(Got it|Skip|Close|Continue|OK)/.test(b.textContent.trim())) b.click(); });
      await page.waitForTimeout(300);
    }
    await page.evaluate(() => document.getElementById('fight').click());
    // (the sides close: then held still)
    await page.waitForFunction(() => {
      const u = window.__game.b.units.filter((x) => x.alive);
      return u.some((h) => h.side === 'hero' && u.some((f) => f.side === 'foe' && Math.max(Math.abs(f.u - h.u), Math.abs(f.v - h.v)) <= 3));
    }, null, { timeout: 30000, polling: 250 }).catch(() => {});
    await page.evaluate(() => { const g = window.__game; g.sceneHold = 1; for (const u of g.b.units) u.hp = u.maxHp = 1e9; g.b.spells.mana = 10; });
    await page.waitForTimeout(500);
    // (aimed at the foe with the most foes round it; Rally over the whole field)
    const target = await page.evaluate(() => {
      const foes = window.__game.b.units.filter((x) => x.alive && x.side === 'foe');
      const near = (f) => foes.filter((g) => Math.max(Math.abs(g.u - f.u), Math.abs(g.v - f.v)) <= 2).length;
      const f = foes.sort((a, b) => near(b) - near(a) || a.id - b.id)[0];
      return f ? [f.u, f.v] : [3, 4];
    });
    for (const id of SPELLS) {
      const [u, v] = id === 'rally' ? [-1, -1] : target;
      const a = await aimAt(page, id, u, v);
      check(a.lit.length > 0, `${W} ${land} ${id}: tiles lit`);
      check(a.hits > 0, `${W} ${land} ${id}: fighters marked`);
      check(a.offTile === 0, `${W} ${land} ${id}: ${a.offTile} marked off the lit tiles`);
      await page.waitForTimeout(120);
      const p = `${TMP}/aim-${land}-${id}-${W}.png`;
      await page.screenshot({ path: p, clip: cropOf(a) });
      toWebp(p, `${OUT}/aim-${land}-${id}-${W}.webp`);
      console.log(`${W} ${land} ${id}: ${a.lit.length} tiles lit, ${a.hits} marked`);
    }
    // (--perf: the aim's own work on a phone's CPU (4x slower): a refresh of what it would strike, a frame's breath of its light, and a full
    // redraw as the finger moves to another tile, each timed over 200 runs, for a 5x5 and for the whole field)
    if (PERF && W === SIZES[0][0]) {
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      for (const [id, u, v] of [['poison', ...target], ['rally', -1, -1]]) {
        await aimAt(page, id, u, v);
        const ms = await page.evaluate(([u, v]) => {
          const g = window.__game;
          const time = (f) => { const t0 = performance.now(); for (let i = 0; i < 200; i++) f(i); return +((performance.now() - t0) / 200).toFixed(3); };
          return {
            refresh: time(() => g.refreshAim()),
            breath: time((i) => g.boardView.aimStep(i * 16, false)),
            move: time((i) => { if (u >= 0) g.hover = [u + (i % 2), v]; g.markTiles(); }),
          };
        }, [u, v]);
        console.log(`${W} ${land} ${id} at 4x CPU: a refresh ${ms.refresh} ms, a frame's breath ${ms.breath} ms, a move to another tile ${ms.move} ms`);
      }
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    }
    // (the cast: the page's own cast through the fan, on the same foes, then a beat)
    await page.evaluate(() => { const g = window.__game; g.previewAll = null; g.spell = null; g.hover = null; g.markTiles(); });
    const a = await aimAt(page, 'poison', ...target);
    await page.evaluate(() => { const g = window.__game; g.spell = null; g.hover = null; g.markTiles(); g.sceneHold = 0; g.b.spells.mana = 10; g.b.spells.ready.poison = 0; });
    const done = await page.evaluate(([u, v]) => {
      const g = window.__game;
      const m = g.boardView.marks[v * g.b.board.w + u];
      const c = g.app.canvas.getBoundingClientRect();
      const p = m.toGlobal({ x: 0, y: 0 });
      // (`castAt` reads the tile a little above the finger, as a dragging thumb is held: SPELL_LIFT, 24 px)
      return g.fan.host.castAt('poison', p.x + c.left, p.y + c.top + 24);
    }, target);
    check(done, `${W} ${land}: the poison cloud cast`);
    await page.waitForTimeout(110);
    const fp = `${TMP}/flash-${land}-${W}.png`;
    await page.screenshot({ path: fp, clip: cropOf(a) });
    toWebp(fp, `${OUT}/flash-${land}-${W}.webp`);
    await ctx.close();
  }
}
rmSync(TMP, { recursive: true, force: true });
console.log(bad ? `FAIL: ${bad}` : 'every aim lit its tiles and marked who stands on them');
await browser.close();
srv.close();
process.exit(bad ? 1 : 0);
