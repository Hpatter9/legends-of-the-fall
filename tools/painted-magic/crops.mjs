// PAINTED-MAGIC merge (docs/notes/painted-magic-merge.md): close crops of each royal spell's painted effect, and the wizard's Meteor
// Swarm round its strike. Each spell in a fresh fight (nothing earlier still burning), the page at twice its pixels, the clock stepped by
// hand: a crop of the board round the target (no HUD rows) every 40 ms from the cast, and one before it. `pick.py` beside it keeps each
// one's brightest painted frame (the most changed from before the cast) and joins them.
//
//   npm run web && node tools/painted-magic/crops.mjs [--spells meteor,chain,frost,firewall,sunbeam,quake,gale,mirage] [--wizard]
//   python3 tools/painted-magic/pick.py out/pm-crops docs/samples/painted-magic-merge
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { chromiumPath } from '../lib/browser.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire(existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/' : import.meta.url)('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const PORT = Number(process.env.PORT ?? 8698);
const OUT = process.env.OUT ?? 'out/pm-crops';
const ROOT = process.env.ROOT ?? 'out/web';
const SPELLS = opt('--spells', 'meteor,chain,frost,firewall,sunbeam,quake,gale,mirage').split(',').filter(Boolean);
const WIZARD = !args.includes('--spells') || args.includes('--wizard');
const STEP = 40;
const SPAN = 1800;
const HALF = 110;

const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css' };
const srv = createServer((q, r) => {
  const p = `${ROOT}/` + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(PORT);
const PINNED = chromiumPath();
const browser = await chromium.launch({ ...(PINNED ? { executablePath: PINNED } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const xpAt = (level) => Math.round(30 * (level - 1) * level * (level > 20 ? 4 : 1));
const ALL = ['knight', 'cleric', 'wizard', 'archer', 'samurai', 'paladin'];
let errors = 0;

async function open() {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(([owned, xp, settledParts]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('pc-set')) return;
    sessionStorage.setItem('pc-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['beasts', 'castle'], ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), shards: {}, stars: {}, ...settledParts }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false }));
  }, [ALL, xpAt(32), settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 7, stable: 0, library: 0 } })]);
  await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '#tip, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, #coachCard, .toast { display: none !important; }' });
  await page.evaluate(() => {
    const g = window.__game;
    // (the page's CSS animations are stepped with the game, as ULT-CAMERA's tool does: the show's dim and its layer run on them)
    const seen = new Map();
    window.__step = (ms) => {
      for (let t = 0; t < ms; t += 16) {
        g.frame(16, 16);
        for (const a of document.getAnimations()) {
          const at = (seen.get(a) ?? 0) + 16;
          seen.set(a, at);
          if (a.playbackRate !== 0) a.playbackRate = 0;
          a.currentTime = at;
        }
      }
      g.app.render();
    };
  });
  return { ctx, page };
}

/** A fresh fight of the Wild Hunt, the two sides met, the ticker stopped. */
async function fight(page, party = ['knight', 'cleric', 'paladin', 'archer', 'samurai']) {
  await page.evaluate((party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, party);
  await page.waitForTimeout(700);
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForFunction(() => {
    const u = window.__game.b.units.filter((x) => x.alive);
    return u.some((h) => h.side === 'hero' && u.some((f) => f.side === 'foe' && Math.max(Math.abs(f.u - h.u), Math.abs(f.v - h.v)) <= 2));
  }, null, { timeout: 25000, polling: 200 }).catch(() => {});
  await page.evaluate(() => {
    const g = window.__game;
    g.app.ticker.stop();
    // (the foes kept standing through the cast, so the fight does not end under it)
    for (const u of g.b.units) if (u.side === 'foe' && u.alive) { u.maxHp = 1e6; u.hp = 1e6; }
  });
}

/** The crop round a fighter as it stands now (null once it is gone). */
const clipOn = async (page, id) => {
  const at = await page.evaluate((id) => { const s = window.__game.sprites.get(id); return s ? { x: s.x, y: s.y - s.tall * 0.4 } : null; }, id);
  return at ? clipAt(page, at.x, at.y) : null;
};

/** The crop round a place on the board, in page px, kept above the HUD's rows. */
const clipAt = (page, x, y) => page.evaluate(([x, y, half]) => {
  const g = window.__game;
  const p = g.toClient(x, y);
  const panel = document.getElementById('panel')?.getBoundingClientRect();
  const floor = panel ? panel.top : innerHeight;
  const top = Math.max(0, Math.min(p.y - half, floor - half * 2));
  const left = Math.max(0, Math.min(p.x - half, innerWidth - half * 2));
  return { x: Math.round(left), y: Math.round(top), width: half * 2, height: Math.round(Math.min(half * 2, floor - top)) };
}, [x, y, HALF]);

async function frames(page, name, clip, span = SPAN, follow) {
  mkdirSync(`${OUT}/${name}`, { recursive: true });
  for (let t = 0; t <= span; t += STEP) {
    // (a spell's crop follows its target, so the fight's own movement is not taken for the effect)
    const at = follow ? await clipOn(page, follow) : clip;
    await page.screenshot({ path: `${OUT}/${name}/${String(t).padStart(5, '0')}.png`, clip: at ?? clip });
    await page.evaluate((d) => window.__step(d), STEP);
  }
}

for (const id of SPELLS) {
  const { ctx, page } = await open();
  try {
    await fight(page);
    const at = await page.evaluate((id) => {
      const g = window.__game;
      const foes = g.b.units.filter((u) => u.side === 'foe' && u.alive);
      const heroes = g.b.units.filter((u) => u.side === 'hero' && u.alive);
      let to = (['mirage', 'gale'].includes(id) ? heroes : foes)[0];
      if (id === 'quake') {
        // (Earthquake strikes only foes on low ground: the lowest-standing foe, moved down to the lowest open tile near it should none
        //  stand low enough, so the crop has a seam to show)
        const h = (u, v) => g.b.board.tiles[v * g.b.board.w + u]?.h ?? 9;
        foes.sort((a, b) => h(a.u, a.v) - h(b.u, b.v));
        to = foes[0];
        if (h(to.u, to.v) > 1) {
          const open = [];
          for (let v = 0; v < g.b.board.d; v++) for (let u = 0; u < g.b.board.w; u++) if (!g.b.units.some((x) => x.alive && x.u === u && x.v === v)) open.push({ u, v, h: h(u, v), far: Math.abs(u - to.u) + Math.abs(v - to.v) });
          open.sort((a, b) => a.h - b.h || a.far - b.far);
          if (open[0]) { to.u = open[0].u; to.v = open[0].v; g.syncSprites?.(true); }
        }
      }
      const s = g.sprites.get(to.id);
      return { id: to.id, u: to.u, v: to.v, x: s.x, y: s.y - s.tall * 0.4 };
    }, id);
    const clip = await clipAt(page, at.x, at.y);
    await page.screenshot({ path: `${OUT}/${id}-before.png`, clip });
    const ok = await page.evaluate(([id, u, v]) => {
      const g = window.__game;
      g.b.spells.mana = 99;
      g.b.spells.ready[id] = 0;
      return window.__castSpell(g.b, id, u, v);
    }, [id, at.u, at.v]);
    if (!ok) throw new Error('not cast');
    // (the camera's glance is left out: the crop stays on the target)
    await frames(page, id, clip, SPAN, at.id);
    console.log('ok', id, JSON.stringify(clip));
  } catch (e) {
    console.log('FAILED', id, String(e.message).split('\n')[0]);
  }
  await ctx.close();
}

if (WIZARD) {
  const { ctx, page } = await open();
  try {
    await fight(page, ['wizard', 'knight', 'cleric', 'archer', 'samurai']);
    const st = await page.evaluate(() => {
      const g = window.__game;
      const hs = g.b.units.filter((u) => u.side === 'hero' && u.owner === undefined);
      for (const u of hs) u.charge2 = 0;
      const u = hs.find((h) => h.def === 'wizard');
      for (let i = 0; i < 400 && !g.ultm.queue.current; i++) {
        if (i % 12 === 0) {
          u.charge2 = 100;
          document.querySelector(`.fhRow[data-unit="${u.id}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        }
        window.__step(16);
      }
      const m = g.ultm.queue.current;
      const plan = m && g.ultm.cams.get(m)?.plan;
      return m && plan ? { blowAt: plan.blowAt, total: m.stages.total } : null;
    });
    if (!st) throw new Error('the ultimate never fired');
    // (from 900 ms before the blow to 900 ms after it, the whole board above the rows: the camera frames the strike, so the board is the crop)
    // (a show has a deadline on the real clock (FREEZE-FIX's `momentLimit`): so the frames round the blow are few, each taken quickly)
    await page.evaluate((d) => window.__step(d), Math.max(0, st.blowAt - 240));
    const clip = await page.evaluate(() => {
      const panel = document.getElementById('panel')?.getBoundingClientRect();
      return { x: 0, y: 60, width: innerWidth, height: Math.round((panel ? panel.top : innerHeight) - 60) };
    });
    mkdirSync(`${OUT}/wizard`, { recursive: true });
    for (let t = 0; t <= 720; t += 80) {
      await page.screenshot({ path: `${OUT}/wizard/${String(t).padStart(5, '0')}.png`, clip, type: 'png' });
      await page.evaluate((d) => window.__step(d), 80);
    }
    console.log('ok wizard', JSON.stringify(st), 'frames from', st.blowAt - 240, 'ms (the blow at 240)');
  } catch (e) {
    console.log('FAILED wizard', String(e.message).split('\n')[0]);
  }
  await ctx.close();
}

await browser.close();
srv.close();
console.log(errors ? `page errors: ${errors}` : 'no page errors');
