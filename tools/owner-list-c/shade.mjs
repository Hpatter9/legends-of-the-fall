// OWNER-LIST C (docs/notes/owner-list-c.md): the owner's "weird shade blocks in different areas in the waves", hunted in real runs. After
// `npm run web`:
//   node tools/owner-list-c/shade.mjs [--waves 5] [--armies golems,undead,...] [--sizes 393,360,412] [--shots] [--out dir]
// Plays each army's run from its first wave, wave after wave (the march between them, so the sections lie turned as they do in play),
// with a strong party (and the foes worn down once the two sides meet, so a wave takes seconds). In every fight, once the sides meet, it
// checks what is laid over the whole board: the dark of a dark land and the sky's wash (`render/boardLife.ts`) must each cover every tile
// of the board on the screen, above the fight's panel (a layer short of it is a block of shade over part of the board, as the dark was on a section lying turned:
// `boardOutline`).
// Prints a line a wave (the land, the board's size, each layer and how far it falls short) and fails (exit 1) on any layer short of the
// board. With `--shots`, a picture of each fight at each size in `docs/samples/owner-list-c/` (`shade-<army>-<wave>-<w>.webp`).
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const root = process.env.ROOT ?? 'out/web';
const PORT = Number(process.env.PORT ?? 9061);
const WAVES = Number(opt('--waves', '5'));
const ARMIES = opt('--armies', 'golems,undead,infernal,yokai,labyrinth,beasts,orcs,wildwood,ogres').split(',');
const SIZES = opt('--sizes', '393').split(',').map((w) => ({ 393: [393, 852], 360: [360, 780], 412: [412, 915] })[w]);
const SHOTS = args.includes('--shots');
const OUT = opt('--out', 'docs/samples/owner-list-c');
const DPR = SHOTS ? 2 : 1;
/** How far (CSS px) a layer may fall short of the board's tiles before it counts: the shade block the owner saw fell short by hundreds. */
const TOL = 24;
const OWNED = ['knight', 'cleric', 'wizard', 'archer', 'samurai', 'paladin', 'kraken', 'lancer', 'reaper', 'druid'];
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
if (SHOTS) mkdirSync(OUT, { recursive: true });

/** In the page: what lies over the whole board, against the board's tiles on the screen. */
const look = () => {
  const g = window.__game;
  const tiles = g.boardView?.built?.tiles ?? [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const t of tiles) {
    if (!t || t.destroyed || !t.visible) continue;
    const b = t.getBounds();
    if (!b.width) continue;
    x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
  }
  // (only what can be seen counts: the battlefield above the fight's panel)
  const pt = document.getElementById('panel')?.getBoundingClientRect().top;
  const vy1 = pt && pt > 0 ? pt : innerHeight;
  x0 = Math.max(x0, 0); y0 = Math.max(y0, 0); x1 = Math.min(x1, innerWidth); y1 = Math.min(y1, vy1);
  const life = g.life;
  const layers = [['dark', life?.dark], ['wash', life?.wash?.sp]].filter(([, s]) => s && !s.destroyed && s.visible).map(([name, s]) => {
    const b = s.getBounds();
    // (how far short of the board's tiles the layer falls on each side, in CSS px; 0 where it covers)
    const short = [Math.max(0, b.x - x0), Math.max(0, b.y - y0), Math.max(0, x1 - (b.x + b.width)), Math.max(0, y1 - (b.y + b.height))].map(Math.round);
    return { name, box: [b.x, b.y, b.width, b.height].map(Math.round), short };
  });
  return { area: g.b.board.area, w: g.b.board.w, d: g.b.board.d, stage: g.run.stage, board: [x0, y0, x1 - x0, y1 - y0].map(Math.round), layers };
};

let faults = 0;
for (const [W, H] of SIZES) {
  for (const army of ARMIES) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(120000);
    page.on('pageerror', (e) => { faults++; console.log(`PAGE ERROR ${e.message}`); });
    await page.addInitScript(([owned, xp, tutorials]) => {
      if (sessionStorage.getItem('shade-set')) return;
      sessionStorage.setItem('shade-set', '1');
      localStorage.clear();
      localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 99999, unlocked: owned, party: owned.slice(0, 5), pulls: 0, castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 0, stable: 0, library: 0 }, chapel: true, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 30, tower: 9, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['orcs', 'undead', 'beasts', 'wildwood', 'labyrinth', 'ogres', 'infernal', 'yokai', 'golems'], ultAuto: true, ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), tutorials, featuresTold: ['autoMerge', 'autoRunes', 'autoPlace'] }));
      localStorage.setItem('lotf-tips-off', '1');
      localStorage.setItem('legends.homeTip', '1');
      localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 2, quips: false }));
    }, [OWNED, xpAt(45), TUTORIALS]);
    await page.goto(`http://localhost:${PORT}/`, { timeout: 300000 });
    await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 300000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.getElementById('tipSkip')?.click());
    await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, #quip, .notice, .toast { display: none !important; }' });
    await page.evaluate(([party, army]) => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, stage: 1, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
      document.getElementById('home').hidden = true;
      g.startRun(r);
    }, [OWNED.slice(0, 5), army]);
    await page.waitForTimeout(2500);
    for (let wave = 1; wave <= WAVES; wave++) {
      // (the cards between waves: leave a reward, go on)
      for (let k = 0; k < 20; k++) {
        const ph = await page.evaluate(() => { for (const el of document.querySelectorAll('button')) if (el.offsetParent !== null && /^(Leave|Continue|Got it|Skip|Close)/.test(el.textContent?.trim() ?? '')) el.click(); const g = window.__game; if (g.run.event) g.run.event = undefined; return g.b?.phase; });
        if (ph === 'deploy') break;
        await page.waitForTimeout(700);
      }
      await page.evaluate(() => window.__game.autoArrange(true));
      await page.waitForTimeout(900);
      await page.evaluate(() => { document.getElementById('bossCard')?.click(); if (window.__game.b.phase === 'deploy') document.getElementById('fight').click(); });
      // (the sides meet: then look, and shoot)
      await page.waitForFunction(() => {
        const u = window.__game.b.units.filter((x) => x.alive);
        return window.__game.b.phase !== 'fight' || u.some((h) => h.side === 'hero' && u.some((f) => f.side === 'foe' && Math.max(Math.abs(f.u - h.u), Math.abs(f.v - h.v)) <= 3));
      }, null, { timeout: 40000, polling: 250 }).catch(() => {});
      await page.waitForTimeout(800);
      const m = await page.evaluate(look);
      const bad = m.layers.filter((l) => Math.max(...l.short) > TOL);
      console.log(`${W} ${army} wave ${m.stage}: ${m.area} ${m.w}x${m.d}, the board ${m.board.join(',')}; ${m.layers.map((l) => `${l.name} ${l.box.join(',')} short ${l.short.join(',')}`).join('; ') || 'no layer over the board'}${bad.length ? '  <-- SHORT OF THE BOARD' : ''}`);
      faults += bad.length;
      if (SHOTS) {
        const p = `${OUT}/shade-${army}-${m.stage}-${W}.png`;
        await page.screenshot({ path: p });
        execFileSync('python3', ['-c', `from PIL import Image; import os; Image.open(${JSON.stringify(p)}).save(${JSON.stringify(p.replace('.png', '.webp'))}, quality=78, method=6); os.remove(${JSON.stringify(p)})`]);
      }
      // (the rest of the fight, quickly: the foes worn down; a tool's hand on the fight it watches, never a game's)
      await page.evaluate(() => { for (const u of window.__game.b.units) if (u.side === 'foe') u.hp = Math.min(u.hp, 1); });
      const end = await page.waitForFunction(() => window.__game.b.phase !== 'fight' && window.__game.b.phase !== 'deploy' ? window.__game.b.phase : false, null, { timeout: 90000, polling: 300 }).then((h) => h.jsonValue()).catch(() => 'stuck');
      if (end !== 'won') { console.log(`${W} ${army} wave ${wave}: the fight ended ${end}`); break; }
      await page.waitForTimeout(3000);
    }
    await ctx.close();
  }
}
console.log(faults ? `FAIL: ${faults} layer(s) short of the board or page errors` : 'every layer over the board covers it');
await browser.close();
srv.close();
process.exit(faults ? 1 : 0);
