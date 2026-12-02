// ART-WIRE-SMALL (docs/notes/art-wire-small.md): the wired art in place, for a before and after. Photographs a build (ROOT) at the three
// phone sizes: the tutorial's pointing hand, the Machine's sentry turrets, the Royal crown, the Broadside's ghost ship, a fire wall's
// burning ground and the stone golem. Writes <OUT>/<label>-<scene>-<w>.png (the whole screen) and <label>-<scene>-<w>-crop.png (round the
// piece). Fails on a page error. The temperaments, the Sort and Filter, the pull tab, the lands and Ilyra's guardian are photographed by
// their own tools (see the note).
//
//   npm run web && ROOT=out/web node tools/art-wire-small/shots.mjs after [scene ...]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');

const [label = 'after', ...only] = process.argv.slice(2);
const root = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'docs/samples/art-wire-small/raw';
const SIZES = (process.env.SIZES ?? '393x852,360x780,412x915').split(',').map((s) => s.split('x').map(Number));
mkdirSync(OUT, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json', ogg: 'audio/ogg', opus: 'audio/ogg', css: 'text/css', svg: 'image/svg+xml', jpg: 'image/jpeg' };
const srv = createServer((q, r) => {
  const p = `${root}/` + (decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html');
  if (!existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[p.split('.').pop()] ?? 'application/octet-stream' });
  r.end(readFileSync(p));
}).listen(0);
const base = `http://localhost:${srv.address().port}/`;
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
const HEROES = ['ilyra', 'knight', 'samurai', 'kunoichi', 'archer', 'wizard', 'rifleBot', 'arcBlade', 'siegeBot', 'juggernaut', 'buccaneer', 'kraken', 'corsairSurgeon', 'harpooner', 'lancer', 'dragoon', 'demonSwordsman', 'tyrant', 'cleric'];
const TUTORIALS = ['shop', 'recruit', 'pause', 'autoMerge', 'traitPerks', 'spellSlots', 'daily', 'eidolons', 'castle', 'autoRunes', 'nemesis', 'chapel', 'talents', 'secondSkill', 'duels', 'warHorn', 'ultimates', 'autoPlace', 'tavern', 'summoning', 'council', 'hunts', 'spare', 'tiers'];

async function open(w, h, save) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${label} ${w}: ${e.message}`));
  await page.addInitScript(([save]) => {
    try {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.clear();
      for (const [k, v] of Object.entries(save)) localStorage.setItem(k, v);
    } catch {}
  }, [save]);
  await page.goto(base);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 180000 });
  await page.waitForTimeout(2500);
  return { ctx, page };
}
const fullSave = () => ({
  'legends.meta': JSON.stringify({ seed: 7, crowns: 4000, stones: 0, unlocked: HEROES, party: HEROES.slice(0, 5), pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 5, barracks: 5, armoury: 5, mageTower: 4, stable: 5, library: 5 }, shards: {}, stars: {}, xp: Object.fromEntries(HEROES.map((k) => [k, 200000])), bestStage: 30, tower: 0, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], tutorials: TUTORIALS, scenes: ['opening'], satchel: { bandage: 4, draught: 2, stew: 1 }, satchelPick: { bandage: 2 }, duchessTaps: 5, duchessLucky: true, duchessHay: true, firstSteps: { done: [], ran: true, skipped: true } }),
  'lotf-tips-off': '1',
  'legends.settings': JSON.stringify({ cinematics: false, quips: false, music: 0, effects: 0 }),
});
async function clear(page) {
  for (let i = 0; i < 6; i++) {
    const b = page.locator('.omVeil:not([hidden]) .omPrimary, #tutorialCard .omPrimary').first();
    if (!(await b.isVisible().catch(() => false))) break;
    await b.click().catch(() => {});
    await page.waitForTimeout(300);
  }
}
/** A run against an army with this party, deployed. */
async function deploy(page, party, army = 'orcs', stage = 1) {
  await page.evaluate(([party, army, stage]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, [party, army, stage]);
  await page.waitForTimeout(1200);
  await clear(page);
}
const go = async (page) => {
  await page.evaluate(() => document.getElementById('fight').click());
  await clear(page);
};
/** The screen box round the units matching `pick`, padded. */
async function around(page, pick, pad, w, h) {
  const box = await page.evaluate((pick) => {
    const g = window.__game;
    const c = document.querySelector('canvas').getBoundingClientRect();
    const pts = g.b.units.filter((u) => u.alive && new Function('u', `return ${pick}`)(u)).map((u) => g.sprites.get(u.id)?.root?.getGlobalPosition()).filter(Boolean);
    if (!pts.length) return null;
    const xs = pts.map((p) => p.x + c.left), ys = pts.map((p) => p.y + c.top);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  }, pick);
  return box && clip(box, pad, w, h);
}
const clip = (b, pad, w, h) => {
  const x = Math.max(0, Math.floor(b.x0 - pad)), y = Math.max(0, Math.floor(b.y0 - pad * 1.6));
  return { x, y, width: Math.min(w - x, Math.ceil(b.x1 - b.x0 + pad * 2)), height: Math.min(h - y, Math.ceil(b.y1 - b.y0 + pad * 2.4)) };
};
async function snap(page, scene, w, crop) {
  await page.screenshot({ path: `${OUT}/${label}-${scene}-${w}.png` });
  if (crop && crop.width > 4 && crop.height > 4) await page.screenshot({ path: `${OUT}/${label}-${scene}-${w}-crop.png`, clip: crop });
  else console.log(`${label} ${scene} ${w}: nothing to crop round`);
}

const SCENES = {
  // the guided run's "A lone copy" mark: the ring on the bench's lone card, the hand pointing at it
  async hand(w, h) {
    const RUN_ORDER = [...readFileSync('src/firstStepsRules.ts', 'utf8').matchAll(/^    id: '(\w+)',\n    part: 'run',/gm)].map((m) => m[1]);
    const party = ['knight', 'archer', 'samurai'];
    const { ctx, page } = await open(w, h, {
      'legends.meta': JSON.stringify({ seed: 7, crowns: 300, stones: 0, unlocked: party, party, pulls: 0, dry: 0, dryMythic: 0, castle: { treasury: 0, barracks: 0, armoury: 0, mageTower: 0, stable: 0, library: 0 }, shards: {}, stars: {}, xp: { knight: 400, archer: 400, samurai: 400 }, bestStage: 3, tower: 0, daily: {}, bosses: [], achievements: [], claimed: [], armies: {}, armySeen: ['orcs'], stash: [], tutorials: [], firstSteps: { done: [...RUN_ORDER, 'campTrophy', 'campHeroes', 'campRecruit', 'campBattle', 'campDaily'], ran: true } }),
      'legends.tips': JSON.stringify(['home', 'deploy', 'fight', 'mana', 'skill', 'summon', 'retry', 'crowns', 'recycle', 'runes']),
    });
    await page.evaluate(() => {
      const g = window.__game;
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'orcs' }, stage: 3, over: false, cleared: false, gold: 20, event: undefined, roster: [{ id: 100, kind: 'knight', grade: 2, paid: 60 }, { id: 101, kind: 'archer', grade: 1, paid: 30 }, { id: 102, kind: 'knight', grade: 1, paid: 30 }], squad: [], nextId: 200 });
      document.getElementById('home').hidden = true;
      g.startRun(r);
      g.autoArrange(true);
    });
    await page.waitForFunction(() => !!document.querySelector('#coach .coHand'), null, { timeout: 30000 }).catch(() => errors.push(`${label} ${w}: no coach hand`));
    await page.evaluate(() => document.getElementById('coach')?.classList.add('still'));
    await page.waitForTimeout(700);
    const b = await page.evaluate(() => {
      const r = document.querySelector('#coach .coHand')?.getBoundingClientRect();
      const ring = document.querySelector('#coach .coRing')?.getBoundingClientRect();
      return r && ring && { x0: Math.min(r.left, ring.left), x1: Math.max(r.right, ring.right), y0: Math.min(r.top, ring.top), y1: Math.max(r.bottom, ring.bottom) };
    });
    await snap(page, 'hand', w, b && clip(b, 24, w, h));
    await ctx.close();
  },
  // the Machine's sentry turrets (four Machines), unfolded and firing
  async sentry(w, h) {
    const { ctx, page } = await open(w, h, fullSave());
    await deploy(page, ['rifleBot', 'arcBlade', 'siegeBot', 'juggernaut', 'knight']);
    await go(page);
    await page.waitForFunction(() => window.__game.b.units.some((u) => u.pk?.raised === 'sentry'), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(2200);
    await snap(page, 'sentry', w, await around(page, "u.pk?.raised === 'sentry'", 50, w, h));
    await ctx.close();
  },
  // the Royal crown over the strongest standing (Royal I: two Royals)
  async crown(w, h) {
    const { ctx, page } = await open(w, h, fullSave());
    await deploy(page, ['lancer', 'dragoon', 'demonSwordsman', 'tyrant', 'knight']);
    await go(page);
    await page.waitForFunction(() => window.__game.b.units.some((u) => u.pk?.crowned), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(600);
    await snap(page, 'crown', w, await around(page, 'u.pk?.crowned', 46, w, h));
    await ctx.close();
  },
  // the Pirates' Broadside (four Pirates): the ghost ship firing over the raked file
  async ship(w, h) {
    const { ctx, page } = await open(w, h, fullSave());
    await deploy(page, ['buccaneer', 'kraken', 'corsairSurgeon', 'harpooner', 'knight']);
    await page.evaluate(() => { const g = window.__game; const f = g.fx.showProp.bind(g.fx); window.__ship = 0; window.__shipAt = null; g.fx.showProp = (art, x, y, o) => { if (String(art).startsWith('pirate-ghost-ship')) { window.__ship = performance.now(); window.__shipAt = [x, y]; } return f(art, x, y, o); }; });
    await go(page);
    const ok = await page.waitForFunction(() => window.__ship > 0, null, { timeout: 30000 }).then(() => true, () => false);
    if (!ok) errors.push(`${label} ${w}: no broadside`);
    await page.waitForFunction(() => performance.now() - window.__ship > 900, null, { timeout: 5000 }).catch(() => {});
    const at = await page.evaluate(() => {
      const g = window.__game;
      const c = document.querySelector('canvas').getBoundingClientRect();
      const p = window.__shipAt && g.fx.root.toGlobal({ x: window.__shipAt[0], y: window.__shipAt[1] });
      return p && { x0: p.x + c.left - 90, x1: p.x + c.left + 90, y0: p.y + c.top - 70, y1: p.y + c.top + 40 };
    });
    await snap(page, 'ship', w, at && clip(at, 20, w, h));
    await ctx.close();
  },
  // a fire wall raised on the tiles the party stands on (as the Fire Wizard's Wall of Fire lays it): the fire and who stands in it
  async fire(w, h) {
    const { ctx, page } = await open(w, h, fullSave());
    await deploy(page, ['knight', 'samurai', 'archer', 'wizard', 'cleric']);
    // (mid-fight, as a wall is only ever raised: the effects step only while the fight runs)
    await go(page);
    await page.waitForTimeout(250);
    await page.evaluate(() => {
      const g = window.__game;
      const b = g.b;
      b.walls ??= [];
      const hs = b.units.filter((u) => u.side === 'hero' && u.alive).slice(0, 3);
      const evs = [];
      for (const u of hs) {
        for (const [du, dv] of [[0, 0], [1, 0]]) {
          const uu = u.u + du, vv = u.v + dv;
          if (uu >= b.board.w) continue;
          b.walls.push({ i: vv * b.board.w + uu, kind: 'fire', until: b.t + 600000, by: u.id });
          evs.push({ kind: 'terrain', what: 'fire', u: uu, v: vv, ms: 600000 });
        }
      }
      g.fx.show(b, evs);
    });
    await page.waitForTimeout(1500);
    // (round the burning tiles, wherever the fighters have gone)
    const tiles = await page.evaluate(() => {
      const g = window.__game;
      const c = document.querySelector('canvas').getBoundingClientRect();
      const pts = (g.b.walls ?? []).map((x) => g.fx.root.toGlobal({ x: g.fx.tilePos(g.b, x.i % g.b.board.w, Math.floor(x.i / g.b.board.w))[0], y: g.fx.tilePos(g.b, x.i % g.b.board.w, Math.floor(x.i / g.b.board.w))[1] }));
      return pts.length ? { x0: Math.min(...pts.map((p) => p.x)) + c.left, x1: Math.max(...pts.map((p) => p.x)) + c.left, y0: Math.min(...pts.map((p) => p.y)) + c.top, y1: Math.max(...pts.map((p) => p.y)) + c.top } : null;
    });
    await snap(page, 'fire', w, tiles && clip(tiles, 50, w, h));
    await ctx.close();
  },
  // Ilyra's Death Denied, fired by hand (her ultimate's charge filled, as tools/blender-fx/ult-shots.mjs does): the strike on her friends
  async ilyra(w, h) {
    const { ctx, page } = await open(w, h, fullSave());
    await deploy(page, ['ilyra', 'knight', 'samurai', 'archer', 'cleric']);
    await page.evaluate(() => { const fx = window.__game.fx; const f = fx.ultImpact.bind(fx); window.__hit = 0; fx.ultImpact = (...a) => { if (a[4] === 'ilyra') window.__hit ||= performance.now(); return f(...a); }; if (fx.guardianOver) { const g = fx.guardianOver.bind(fx); window.__guards = 0; fx.guardianOver = (...a) => { window.__guards++; return g(...a); }; } });
    await go(page);
    await page.waitForTimeout(1500);
    // (Death Denied answers a hurt ally, so two friends are put at half health; then her row is tapped, as a player fires it)
    await page.evaluate(() => {
      const hs = window.__game.b.units.filter((x) => x.side === 'hero' && x.owner === undefined);
      for (const f of hs.filter((x) => x.def !== 'ilyra').slice(0, 2)) f.hp = Math.round(f.maxHp * 0.5);
      const u = hs.find((x) => x.def === 'ilyra');
      if (!u) return;
      u.charge2 = 100;
      document.querySelector(`.fhRow[data-unit="${u.id}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    const hit = await page.waitForFunction(() => window.__hit > 0, null, { timeout: 30000 }).then(() => true, () => false);
    if (!hit) errors.push(`${label} ${w}: Death Denied never struck`);
    // (the guardian holds its catching pose from about 0.3 to 0.9 s after its light arrives)
    for (const ms of (process.env.ILYRA_MS ?? '1100').split(',').map(Number)) {
      await page.waitForFunction((ms) => performance.now() - window.__hit > ms, ms, { timeout: 8000 }).catch(() => {});
      // (the guardians on show: a 120 x 192 frame of the strip, and where they stand on the screen)
      const g = await page.evaluate(() => {
        const items = window.__game.fx.items.filter((i) => i.view?.texture?.frame?.width === 120 && i.view?.texture?.frame?.height === 192 && !i.view.destroyed);
        const c = document.querySelector('canvas').getBoundingClientRect();
        const pts = items.map((i) => i.view.getBounds()).map((r) => ({ x0: r.x + c.left, y0: r.y + c.top, x1: r.x + r.width + c.left, y1: r.y + r.height + c.top }));
        return { n: items.length, alpha: items.map((i) => +(i.view.groupAlpha ?? i.view.alpha).toFixed(2)), box: pts.length ? { x0: Math.min(...pts.map((p) => p.x0)), y0: Math.min(...pts.map((p) => p.y0)), x1: Math.max(...pts.map((p) => p.x1)), y1: Math.max(...pts.map((p) => p.y1)) } : null };
      });
      console.log(`${label} ${w} +${ms} ms: ${g.n} guardians on show, alpha ${g.alpha.join(' ')}`);
      const crop = g.box ? clip(g.box, 30, w, h) : await around(page, "u.side === 'hero' && u.def !== 'ilyra'", 50, w, h);
      await snap(page, `ilyra${process.env.ILYRA_MS ? '-' + ms : ''}`, w, crop);
    }
    console.log(`${label} ${w}: guardians ${await page.evaluate(() => window.__guards ?? 'n/a')}`);
    await ctx.close();
  },
  // the roster: its Sort and Filter, the advice cleared
  async roster(w, h) {
    const { ctx, page } = await open(w, h, fullSave());
    await page.evaluate(() => window.__game.home.openRoster());
    await page.waitForTimeout(1200);
    await clear(page);
    await page.waitForTimeout(400);
    const b = await page.evaluate(() => {
      const rs = [...document.querySelectorAll('.rosSortBtn, .rosFilterBtn')].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
      return rs.length ? { x0: Math.min(...rs.map((r) => r.left)), x1: Math.max(...rs.map((r) => r.right)), y0: Math.min(...rs.map((r) => r.top)), y1: Math.max(...rs.map((r) => r.bottom)) } : null;
    });
    await snap(page, 'roster', w, b && clip(b, 26, w, h));
    await ctx.close();
  },
  // the War Council (an army's party page) and its pull tab on the right edge
  async party(w, h) {
    const { ctx, page } = await open(w, h, fullSave());
    await page.evaluate(() => window.__game.home.hooks.onArmy('orcs', 0));
    // (the page slides in: it is waited for)
    await page.waitForTimeout(3500);
    await clear(page);
    await page.waitForTimeout(400);
    // (PARTY-LINE's rule that stands the page's pieces in its flow (`#party.pl > :not(...)`, partyLine.css) takes the tab with them, so
    // it lies below the page's foot, not on its right edge: it is scrolled to, and photographed where it is)
    await page.evaluate(() => document.getElementById('ptPackTab')?.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(400);
    const t = await page.evaluate(() => {
      const e = document.getElementById('ptPackTab');
      if (!e || e.hidden) return { why: 'no tab' };
      const r = e.getBoundingClientRect();
      return { pos: getComputedStyle(e).position, x0: r.left, x1: r.right, y0: r.top, y1: r.bottom };
    });
    console.log(`${label} party ${w}:`, JSON.stringify(t));
    await snap(page, 'party', w, t.x1 ? clip({ x0: t.x0, x1: t.x1 + 120, y0: t.y0, y1: t.y1 }, 16, w, h) : null);
    await ctx.close();
  },
  // the Golem Forge's first wave: the stone golems
  async golem(w, h) {
    const { ctx, page } = await open(w, h, fullSave());
    await deploy(page, ['knight', 'samurai', 'archer', 'wizard', 'cleric'], 'golems', 1);
    // (the wave's foes come on as the fight starts)
    await go(page);
    await page.waitForFunction(() => window.__game.b.units.some((u) => u.def === 'stoneGolem' && window.__game.sprites.get(u.id)), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(400);
    await snap(page, 'golem', w, await around(page, "u.side === 'foe' && u.def === 'stoneGolem'", 46, w, h));
    await ctx.close();
  },
};

for (const [w, h] of SIZES)
  for (const [name, f] of Object.entries(SCENES)) {
    if (only.length && !only.includes(name)) continue;
    await f(w, h).catch((e) => errors.push(`${label} ${name} ${w}: ${e.message}`));
  }
await browser.close();
srv.close();
console.log(errors.length ? `PAGE ERRORS:\n${errors.join('\n')}` : 'no page errors');
if (errors.length) process.exit(1);
