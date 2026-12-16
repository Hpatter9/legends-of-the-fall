// PAINTED-MAGIC merge (docs/notes/painted-magic-merge.md): the painted ultimates and royal spells in real fights on the phone's screen,
// with the HUD and the camera as a player sees them (the PR's own tools draw an arena of their own, with no HUD and no camera). On a clock
// of our own (ULT-CAMERA's way: the Pixi ticker stopped, the page's frame and its CSS animations stepped by hand).
//
//   (DSF=2 takes them at twice the pixels)
//   npm run web && node tools/painted-magic/shots.mjs [--sizes 393x852,360x780,412x915] [--picks samurai,beastmaster,kraken,paladin,druid,wizard]
//                 [--spells meteor,chain,frost,firewall,sunbeam,quake,gale,mirage]
//
// For each size: each pick's ultimate fired in a fight (shots at its wind-up, its strike and its hold), each royal spell cast on a foe
// (shots as it strikes and as it stands), and then the fight run to its end, with a check that the painted moment and the show are
// over (the effects' other items left are reported: main leaves the same ones). Writes <OUT>/<what>-<W>-<beat>.png; `montage.py` beside it joins them.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { chromiumPath } from '../lib/browser.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire(existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/' : import.meta.url)('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const PORT = Number(process.env.PORT ?? 8697);
const OUT = process.env.OUT ?? 'out/painted-magic';
const ROOT = process.env.ROOT ?? 'out/web';
const SIZES = opt('--sizes', '393x852,360x780,412x915').split(',').map((s) => s.split('x').map(Number));
const PICKS = opt('--picks', 'samurai,beastmaster,kraken,paladin,druid,wizard').split(',').filter(Boolean);
/** `--dense wizard`: that pick's frames every 70 ms from 700 ms before its blow to 630 ms after, as well. */
const DENSE = opt('--dense', '').split(',').filter(Boolean);
const SPELLS = opt('--spells', 'meteor,chain,frost,firewall,sunbeam,quake,gale,mirage').split(',').filter(Boolean);
mkdirSync(OUT, { recursive: true });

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
const ALL = ['knight', 'cleric', 'wizard', 'archer', 'samurai', 'lightningMage', 'paladin', 'kraken', 'kunoichi', 'minotaur', 'beastmaster', 'barbarian', 'druid', 'ranger', 'wanderer', 'lancer'];
const PARTY_OF = (pick) => [pick, ...['knight', 'cleric', 'archer', 'wizard', 'samurai'].filter((k) => k !== pick)].slice(0, 5);
let errors = 0;
let bad = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; };

async function open(W, H) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(process.env.DSF ?? 1), hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(([owned, xp, settledParts]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('pm-set')) return;
    sessionStorage.setItem('pm-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 1200, unlocked: owned, party: owned.slice(0, 5), castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 7, stable: 0, library: 0 }, shards: {}, stars: {}, xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 14, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood', 'castle'], ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), ...settledParts }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 2, quips: false }));
  }, [ALL, xpAt(32), settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 7, stable: 0, library: 0 } })]);
  await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('tipSkip')?.click());
  await page.addStyleTag({ content: '#tip, .tip, #tipBox, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, #coachCard, .toast { display: none !important; }' });
  await page.evaluate(() => {
    const g = window.__game;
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

/** A run of the Wild Hunt begun, the party placed, Fight! tapped, and the fight run until the two sides meet. */
async function army(page, party) {
  await page.evaluate((party) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: { kind: 'army', army: 'beasts' }, stage: 3, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 1, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
    g.setSpeed(2);
  }, party);
  await page.waitForTimeout(700);
  await page.evaluate(() => document.getElementById('fight').click());
  await page.waitForFunction(() => {
    const u = window.__game.b.units.filter((x) => x.alive);
    return u.some((h) => h.side === 'hero' && u.some((f) => f.side === 'foe' && Math.max(Math.abs(f.u - h.u), Math.abs(f.v - h.v)) <= 2));
  }, null, { timeout: 25000, polling: 200 }).catch(() => {});
  await page.waitForTimeout(400);
  await page.evaluate(() => window.__game.app.ticker.stop());
}

/** The fight run to its end (the foes struck down, as a won wave), then a few seconds on: what is still playing. */
async function afterFight(page) {
  return page.evaluate(() => {
    const g = window.__game;
    for (const u of g.b.units) if (u.side === 'foe') u.hp = 0;
    for (let i = 0; i < 600 && g.b.phase === 'fight'; i++) window.__step(16);
    window.__step(4000);
    const fx = g.fx;
    return { phase: g.b.phase, items: fx.items.length, momentPaint: fx.momentPaint?.length ?? 0, show: !!g.ultm.queue.current };
  });
}

for (const [W, H] of SIZES) {
  for (const pick of PICKS) {
    const { ctx, page } = await open(W, H);
    try {
      await army(page, PARTY_OF(pick));
      const st = await page.evaluate((pick) => {
        const g = window.__game;
        const hs = g.b.units.filter((u) => u.side === 'hero' && u.owner === undefined);
        for (const u of hs) u.charge2 = 0;
        const u = hs.find((h) => h.def === pick);
        for (let i = 0; i < 400 && !g.ultm.queue.current; i++) {
          if (i % 12 === 0) {
            u.charge2 = 100;
            document.querySelector(`.fhRow[data-unit="${u.id}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          }
          window.__step(16);
        }
        const m = g.ultm.queue.current;
        const plan = m && g.ultm.cams.get(m)?.plan;
        return m && plan ? { total: m.stages.total, windup: m.stages.windup.ms, blowAt: plan.blowAt } : null;
      }, pick);
      if (!st) throw new Error('the ultimate never fired, or it has no camera plan');
      let t = 0;
      const dense = DENSE.includes(pick) ? Array.from({ length: 20 }, (_, i) => [`dense-${String(i * 70 - 700).replace('-', 'm')}`, st.blowAt - 700 + i * 70]) : [];
      for (const [name, at] of [['windup', Math.round(st.windup * 0.6)], ...dense, ['strike', st.blowAt + 330], ['hold', Math.round((st.blowAt + st.total) / 2) + 300]].sort((a, b) => a[1] - b[1])) {
        await page.evaluate((d) => window.__step(d), Math.max(16, at - t));
        t = Math.max(t + 16, at);
        await page.screenshot({ path: `${OUT}/${pick}-${W}-${name}.png` });
      }
      const end = await afterFight(page);
      // (the PR's own layer, the painted moment, is empty once the fight is over; the effects' other items left are main's own lasting ones,
      //  the same count on main's build, which the next board's clear takes away)
      check(end.momentPaint === 0 && !end.show, `${W}: ${pick}: the painted moment and the show are over once the fight is (${JSON.stringify(end)})`);
    } catch (e) {
      check(false, `${W}: ${pick}: ${String(e.message).split('\n')[0]}`);
    }
    await ctx.close();
  }
  {
    const { ctx, page } = await open(W, H);
    try {
      await army(page, PARTY_OF('knight'));
      for (const id of SPELLS) {
        const cast = await page.evaluate((id) => {
          const g = window.__game;
          g.b.spells.mana = 99;
          // (a spell not in the fight's loadout has no time of readiness: it is made ready, as the hook's own casts are)
          g.b.spells.ready[id] = 0;
          if (g.b.phase !== 'fight') return { phase: g.b.phase };
          // (the foes kept standing, so every spell has a fight to strike: a meteor alone wins the wave)
          for (const u of g.b.units) if (u.side === 'foe' && u.alive) { u.maxHp = 1e6; u.hp = 1e6; }
          const foes = g.b.units.filter((u) => u.side === 'foe' && u.alive);
          const heroes = g.b.units.filter((u) => u.side === 'hero' && u.alive);
          const to = (['mirage', 'gale'].includes(id) ? heroes : foes)[0] ?? foes[0];
          if (!to || !window.__castSpell(g.b, id, to.u, to.v)) return null;
          g.glanceAt?.(id, to.u, to.v);
          return { u: to.u, v: to.v };
        }, id);
        if (!cast || cast.phase) { check(false, `${W}: ${id} could not be cast${cast?.phase ? ` (the fight is ${cast.phase})` : ''}`); continue; }
        await page.evaluate(() => window.__step(420));
        await page.screenshot({ path: `${OUT}/spell-${id}-${W}-strike.png` });
        await page.evaluate(() => window.__step(900));
        await page.screenshot({ path: `${OUT}/spell-${id}-${W}-after.png` });
        await page.evaluate(() => window.__step(2400));
      }
      const end = await afterFight(page);
      check(end.momentPaint === 0, `${W}: the royal spells: the painted moment is over once the fight is (${JSON.stringify(end)})`);
    } catch (e) {
      check(false, `${W}: spells: ${String(e.message).split('\n')[0]}`);
    }
    await ctx.close();
  }
}

await browser.close();
srv.close();
check(errors === 0, `no page errors (${errors})`);
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exit(bad ? 1 : 0);
