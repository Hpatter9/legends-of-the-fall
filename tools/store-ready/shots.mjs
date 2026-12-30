// STORE-READY / STORE-KIT / PLAY-LISTING (docs/notes/play-listing.md): the Google Play listing's pictures from the built game, all of them in one
// go, so the set can be taken again whenever the game's look changes: phone screenshots at 1080x1920 (a 432x768 page at 2.5x: Play takes 9:16
// to 2:1, 320 to 3840 px, and asks 1080 px or more of a game's screenshots to show them large), with the version line hidden; the 1024x500
// feature graphic; and the 512x512 icon, checked. With no name given it takes the eight and the feature graphic (`--all`: the spares too);
// a scene is asked for by its name or the start of it (`combat`). Every frame goes to out/store-shots/ (never kept), with contact.jpg, all
// of them on one sheet, to choose by eye; with `--write` the eight chosen (`PICKS`) go to docs/store/ as phone-1-<scene>.jpg to
// phone-8-<scene>.jpg, the feature graphic beside them. Three scenes are taken at a time (`JOBS=1` for one). Fails on a page error or a
// scene that fails, and then writes nothing to docs/store/.
//
//   npm run web && node tools/store-ready/shots.mjs [--write] [--all] [scene ...]
//   node tools/store-ready/shots.mjs --write --last    (nothing taken again: the frames in hand, as a fight is not the same twice)
import * as esbuild from 'esbuild';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from '../audit/lib.mjs';
import { settled } from '../lib/settledSave.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const exe = ['/opt/pw-browsers/chromium'].find((p) => existsSync(p));
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
mkdirSync('out/shots', { recursive: true });
await esbuild.build({ entryPoints: ['tools/store-ready/saves.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'out/shots/storeSaves.mjs', logLevel: 'error', loader: { '.png': 'empty', '.webp': 'empty' } });
const S = await import('../../out/shots/storeSaves.mjs');

const listing = 'docs/store';
const dir = 'out/store-shots';
mkdirSync(dir, { recursive: true });
const srv = serve('out/web');
const base = `http://localhost:${srv.address().port}/`;
const errors = [];
const write = process.argv.includes('--write');
const all = process.argv.includes('--all');
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
/** The scenes, by name: each opens its own page, so they can be taken side by side. */
const SCENES = {};
/** The listing's eight, in order (the first two are what a store page shows before a swipe): the scene, and the frame of it chosen by eye. */
const PICKS = [
  ['combat', 'combat-f-08'],
  ['eidolon', 'eidolon-film-75'],
  ['heroes', 'heroes'],
  ['rookery', 'rookery-out'],
  ['ultimate', 'ultimate-0600'],
  ['camp', 'camp'],
  ['warroom', 'warroom'],
  ['keep', 'keep'],
];
/** The feature graphic's moment of the intro film (s), and how far down its 720x1280 picture the 500 px shown begin. */
const FEATURE = { at: 31.5, top: 455 };
/** A Wednesday morning in Denver (the Daily's and the week's clocks read it). */
const WEEK = new Date(Date.UTC(2026, 9, 21, 16, 0));

async function open({ party, eidolons } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.setFixedTime(WEEK);
  const m = S.meta();
  // (ART-TIDY: today's settled save over the collector's: a king chosen (a save with none waited on the king's pick behind the loading
  //  card, so the page never opened), the gates settled and every tutorial read)
  Object.assign(m, settled(m));
  if (party) m.party = party;
  if (eidolons) m.eidolons = eidolons;
  await page.addInitScript((m) => {
    // (the same pictures on every run: the page's own randomness from a fixed stream)
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('store-set')) return;
    sessionStorage.setItem('store-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify(m));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.tips', JSON.stringify(['home', 'deploy', 'fight', 'mana', 'skill', 'ult', 'summon', 'crowns', 'talents', 'castle', 'spellbook', 'stash', 'equipment', 'recycle', 'retry', 'autoReplay']));
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 1, quips: false, ruler: 'iron_stag' }));
  }, m);
  await page.goto(base);
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 120000 });
  // (the version line is the page's, not the game's: left out of the listing's pictures)
  await page.addStyleTag({ content: '#version { display: none !important; }' });
  await page.waitForTimeout(1500);
  await clear(page);
  return { ctx, page };
}
/** Every card a new moment tells (a tutorial, a tip, an unlock) sent away, so none stands over the picture. */
async function clear(page) {
  // (ART-TIDY: any card, closed by its Close if it has one, else its main button; until none comes for a second and a half: an old save
  //  is told several first-time notices one after another)
  for (let i = 0, quiet = 0; i < 24 && quiet < 3; i++) {
    const had = await page.evaluate(() => {
      if (document.getElementById('tipSkip')?.offsetParent) return document.getElementById('tipSkip').click(), true;
      const card = [...document.querySelectorAll('#tutorialCard, #gateSettled, .om')].find((e) => e.offsetParent || getComputedStyle(e).position === 'fixed');
      if (!card) return false;
      const btns = [...card.querySelectorAll('button')].filter((b) => b.offsetParent);
      const b = btns.find((x) => /^(Close|Got it|Skip)$/.test(x.textContent?.trim() ?? '')) ?? btns.find((x) => x.classList.contains('omPrimary'));
      b?.click();
      return !!b;
    });
    quiet = had ? 0 : quiet + 1;
    await page.waitForTimeout(500);
  }
}
const shot = async (page, name) => {
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${dir}/${name}.png` });
  console.log(`${dir}/${name}.png`);
};
/** The fight stepped by hand: the page's ticker stopped and each frame drawn by us, so a strike is caught at the same moment every run. */
const stepper = (page) =>
  page.evaluate(() => {
    const g = window.__game;
    const seen = new Map();
    window.__step = (ms) => {
      for (let t = 0; t < ms; t += 16) {
        g.frame(16, 16);
        for (const a of new Set([...seen.keys(), ...document.getAnimations()])) {
          if (!a.effect?.target?.isConnected || a.playState === 'idle') continue;
          if (a.effect.target.closest?.('.ecLayer.stop')) { if (a.playbackRate !== 0) a.playbackRate = 0; continue; }
          const at = seen.has(a) ? seen.get(a) + 16 : 0;
          seen.set(a, at);
          if (a.playbackRate !== 0) a.playbackRate = 0;
          a.currentTime = at;
        }
      }
      g.app.render();
    };
  });
/** Into a fight of an army's wave with a party at level 70. */
async function fightOf(page, army, stage, party, tier = 0) {
  await page.evaluate(([army, stage, party, tier]) => {
    const g = window.__game;
    const r = JSON.parse(JSON.stringify(g.run));
    Object.assign(r, { seed: 4242, mode: tier ? { kind: 'army', army, tier } : { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 3, paid: 30 })), squad: [], nextId: 200 });
    document.getElementById('home').hidden = true;
    g.startRun(r);
    g.autoArrange(true);
  }, [army, stage, party, tier]);
  await page.waitForTimeout(1200);
  await clear(page);
  await stepper(page);
  await page.evaluate(() => { document.getElementById('fight').click(); window.__game.watchLoop = () => {}; window.__game.app.ticker.stop(); });
  for (let i = 0; i < 4; i++) {
    await page.evaluate(() => window.__step(64));
    await page.waitForTimeout(200);
    await clear(page);
  }
}

// 1. An Eidolon's call: Askel's film, at six places through it, then his fire landing on the board. The film is set to the call's own clock and
// waited for, as `tools/askel-shadow-call/clip.mjs` does it, so each frame is the same on every run
SCENES.eidolon = async () => {
  const { ctx, page } = await open({ party: ['knight', 'archer', 'wizard', 'cleric'], eidolons: { horn: 1000, bound: ['askel'], chosen: 'askel', confirmed: true, seen: [] } });
  await fightOf(page, 'golems', 12, ['knight', 'archer', 'wizard', 'cleric'], 2);
  await page.evaluate(() => window.__step(3500));
  await page.evaluate(async () => { for (let i = 0; i < 80 && !(await window.__game.eid.warmShadow('askel')); i++) await new Promise((ok) => setTimeout(ok, 100)); });
  await page.evaluate(() => document.querySelector('.ehFight').click());
  for (let i = 0; i < 40; i++) {
    if (await page.evaluate(() => {
      const n = [...document.querySelectorAll('[data-eidolon], .hfNode, .ehNode')].find((x) => x.getClientRects().length);
      if (n && !window.__game.eid.playing) n.click();
      return window.__game.eid.playing;
    })) break;
    await page.waitForTimeout(100);
    await page.evaluate(() => window.__step(32));
  }
  const m = await page.evaluate(() => ({ ...window.__game.eid.p?.m }));
  if (!m.STRIKE) throw new Error('the horn was not answered');
  const span = m.STRIKE - m.EXIT;
  for (const [name, at] of [...[0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((k) => [`film-${Math.round(k * 100)}`, m.EXIT + span * k]), ['blow-300', m.STRIKE + 300], ['blow-700', m.STRIKE + 700]]) {
    await page.evaluate(async (at) => {
      const g = window.__game;
      while (g.eid.p && g.eid.p.t < at) {
        // (a busy machine: the film is given the time to load, which the call's own clock would not wait for before giving it up)
        for (let f = document.querySelector('.ecFilm:not([data-gone])'), i = 0; f && f.readyState < 2 && i < 800; i++) await new Promise((ok) => setTimeout(ok, 25));
        window.__step(32);
      }
      const v = document.querySelector('.ecFilm:not([data-gone])');
      const p = g.eid.p;
      if (at >= (p?.m.STRIKE ?? 0)) return;
      if (p.t >= p.m.STRIKE) throw new Error('the call gave its film up and went straight to the strike');
      if (!v) throw new Error('the film was let go before its end');
      v.pause();
      const done = new Promise((ok) => v.addEventListener('seeked', ok, { once: true }));
      v.currentTime = (p.t - p.m.EXIT) / 1000;
      await Promise.race([done, new Promise((ok) => setTimeout(ok, 3000))]);
      v.style.visibility = 'visible';
    }, at);
    await shot(page, `eidolon-${name}`);
  }
  await ctx.close();
};

// 1b. STORE-SHOT-1 (docs/notes/store-readiness.md, section 5): a real fight mid-wave, the first picture a stranger sees: four strong
// heroes and a full band of foes clashing in the middle of a lit, painted land, the health bars and the fight's HUD showing, and one
// flourish at most (the king's Chain Lightning arcing through the foes, or simply the heroes' blows and numbers). Each candidate is a
// land, a party and a moment: the fight is stepped until the two sides are locked together (enough heroes beside a foe), then on a
// little, the spell cast into the thickest knot of foes, and the frame taken a beat later. Written as combat-<n>.png.
const COMBAT = [
  // [name, army, stage, tier, party, chain lightning?, ms after the clash, ms after the cast] (Elite, a late wave: a full band of foes,
  // strong enough to stand while the sides meet)
  ['a', 'wildwood', 12, 2, ['knight', 'samurai', 'wizard', 'cleric'], true, 300, 260],
  ['b', 'wildwood', 12, 2, ['knight', 'samurai', 'wizard', 'cleric'], false, 700, 0],
  ['c', 'ogres', 12, 2, ['paladin', 'wizard', 'archer', 'priestess'], true, 300, 220],
  ['d', 'ogres', 12, 2, ['paladin', 'wizard', 'archer', 'priestess'], false, 700, 0],
  ['e', 'orcs', 12, 2, ['knight', 'samurai', 'archer', 'cleric'], true, 300, 260],
  ['f', 'beasts', 12, 2, ['knight', 'samurai', 'wizard', 'archer'], false, 500, 0],
];
for (const [name, army, stage, tier, party, chain, after, cast] of COMBAT) {
  SCENES[`combat-${name}`] = async () => {
    const { ctx, page } = await open({ party });
    await fightOf(page, army, stage, party, tier);
    // (on until the sides meet: two or more heroes beside a foe, or ten seconds of the fight)
    const met = await page.evaluate(() => {
      const g = window.__game;
      const close = () => {
        const us = g.b.units.filter((u) => u.alive && u.side === 'hero' && u.owner === undefined);
        const them = g.b.units.filter((u) => u.alive && u.side === 'foe');
        return us.filter((h) => them.some((f) => Math.max(Math.abs(f.u - h.u), Math.abs(f.v - h.v)) <= 1)).length;
      };
      for (let t = 0; t < 10000 && g.b.phase === 'fight'; t += 160) {
        if (close() >= 2) return t;
        window.__step(160);
      }
      return -1;
    });
    await page.evaluate((ms) => window.__step(ms), after);
    let cast_ = false;
    if (chain) {
      cast_ = await page.evaluate(() => {
        const g = window.__game;
        const b = g.b;
        const foes = b.units.filter((u) => u.alive && u.side === 'foe');
        const near = (f) => foes.filter((x) => Math.max(Math.abs(x.u - f.u), Math.abs(x.v - f.v)) <= 1).length;
        const f = foes.sort((a, c) => near(c) - near(a) || a.id - c.id)[0];
        if (!f) return false;
        b.spells.mana = Math.max(b.spells.mana, 10);
        b.spells.ready.chain = 0;
        return window.__castSpell(b, 'chain', f.u, f.v);
      });
      await page.evaluate((ms) => window.__step(ms), cast);
    }
    const state = await page.evaluate(() => ({ phase: window.__game.b.phase, heroes: window.__game.b.units.filter((u) => u.alive && u.side === 'hero').length, foes: window.__game.b.units.filter((u) => u.alive && u.side === 'foe').length }));
    console.log(`combat-${name}: ${army} ${stage}, met at ${met} ms, chain ${chain ? cast_ : 'none'}, ${JSON.stringify(state)}`);
    await page.waitForTimeout(250);
    await shot(page, `combat-${name}`);
    // (and on through the fight, a third of a second at a time: the blows, the spells and the falls, to choose from)
    for (let i = 1; i <= 12; i++) {
      if (await page.evaluate(() => (window.__step(320), window.__game.b.phase !== 'fight'))) break;
      await shot(page, `combat-${name}-${String(i).padStart(2, '0')}`);
    }
    await ctx.close();
  };
}

// 2. A hero's ultimate, mid-fight: the heroes' meters filled, the first one's ultimate fired by hand
SCENES.ultimate = async () => {
  const party = ['samurai', 'knight', 'wizard', 'priestess'];
  const { ctx, page } = await open({ party });
  await fightOf(page, 'golems', 12, party, 2);
  await page.evaluate(() => window.__step(3000));
  const fired = await page.evaluate(() => {
    const g = window.__game;
    const hs = g.b.units.filter((u) => u.side === 'hero' && u.owner === undefined && u.alive);
    for (const u of hs) u.charge2 = 0;
    const u = hs.find((h) => h.def === 'samurai') ?? hs[0];
    const tap = () => document.querySelector(`.fhRow[data-unit="${u.id}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    u.charge2 = 100;
    tap();
    for (let i = 0; i < 1600 && !g.ultm.queue.current && g.b.phase === 'fight'; i++) {
      window.__step(16);
      if (i % 200 === 199 && u.alive) { u.charge2 = 100; tap(); }
    }
    return { moment: !!g.ultm.queue.current, kind: u.def };
  });
  console.log('ultimate', JSON.stringify(fired));
  let at = 0;
  for (const t of [600, 1200, 1800, 2400, 3000, 3600]) {
    await page.evaluate((ms) => window.__step(ms), t - at);
    at = t;
    await page.waitForTimeout(150);
    await shot(page, `ultimate-${String(t).padStart(4, '0')}`);
  }
  await ctx.close();
};

// 3. The War Room: the campaign map on its table
SCENES.warroom = async () => {
  const { ctx, page } = await open();
  await page.evaluate(() => window.__game.home.openArmies());
  await page.waitForTimeout(1800);
  await clear(page);
  await shot(page, 'warroom');
  await ctx.close();
};

// 5. The Rookery: a ten-raven draw, held as the ravens come home with their replies
SCENES.rookery = async () => {
  const { ctx, page } = await open();
  await page.evaluate(() => window.__game.home.show('recruit'));
  await page.waitForTimeout(1500);
  await clear(page);
  await shot(page, 'rookery-rest');
  await page.getByText('Send 10 ravens').first().click();
  await page.waitForFunction(() => window.__rookery?.flight, null, { timeout: 20000 });
  const plan = await page.evaluate(() => window.__rookery.flight.plan.ravens.map((r) => ({ idx: r.idx, outAt: r.outAt, homeAt: r.homeAt })));
  const homes = plan.filter((r) => r.idx >= 0).map((r) => r.homeAt).sort((a, b) => a - b);
  for (const [name, at] of [['out', plan[4].outAt + 420], ['home', homes[3] + 500], ['late', homes[7] + 500]]) {
    await page.evaluate((ms) => window.__rookery.flight.hold(ms), at);
    await page.waitForTimeout(1100);
    await shot(page, `rookery-${name}`);
  }
  await ctx.close();
};

// 6. The Long Road's map, a run well up it
SCENES.road = async () => {
  const { ctx, page } = await open();
  await page.locator('#hmRoad').click();
  await page.waitForSelector('#roadPage .roadMap canvas', { timeout: 20000 });
  await page.waitForTimeout(2000);
  await shot(page, 'road');
  await ctx.close();
};

// 7. The keep: the Castle map
SCENES.keep = async () => {
  const { ctx, page } = await open();
  await page.evaluate(() => window.__game.home.show('castle'));
  await page.waitForTimeout(2500);
  await clear(page);
  await shot(page, 'keep');
  await ctx.close();
};

// 8. The Heroes tab
SCENES.heroes = async () => {
  const { ctx, page } = await open();
  await page.evaluate(() => window.__game.home.show('heroes'));
  await page.waitForTimeout(2500);
  await clear(page);
  await shot(page, 'heroes');
  await ctx.close();
};

// 9. A hero's page (a spare)
SCENES.hero = async () => {
  const { ctx, page } = await open();
  await page.evaluate(() => window.__game.home.show('heroes'));
  await page.waitForTimeout(1500);
  await clear(page);
  await page.evaluate(() => { const g = window.__game; g.home.openSheet(g.meta.unlocked[0]); });
  await page.waitForTimeout(1500);
  await clear(page);
  await shot(page, 'hero');
  await ctx.close();
};

// 10. The Battle Overlook, the party round its fire 
SCENES.camp = async () => {
  const { ctx, page } = await open();
  await shot(page, 'camp');
  await ctx.close();
};

// 11. The feature graphic, 1024x500: the legends before the rose window, from the game's own intro film at its own size, the name in the game's
// title letters on the dark beside it (a painted one can take its place: docs/notes/store-art-prompt.md)
SCENES.feature = async () => {
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  await page.goto(`${base}privacy.html`); // (any page of the game's own address, so its film and letters can be read)
  await page.setContent(`<style>
    @font-face { font-family: T; font-weight: 900; src: url(${base}fonts/cinzel-decorative-latin-900-normal.woff2) format('woff2'); }
    body { margin: 0; background: #000; overflow: hidden; }
    div.film { position: absolute; right: 0; top: 0; width: 720px; height: 500px; overflow: hidden; }
    video { position: absolute; left: 0; top: ${-FEATURE.top}px; width: 720px; }
    div.film::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, #000 0, #000a 14%, #0000 32%); }
    h1 { position: absolute; left: 44px; top: 50%; transform: translateY(-50%); margin: 0; font: 900 84px/1.02 T; color: #f3cf83; text-shadow: 0 2px 0 #7a4a18, 0 0 18px #000, 0 0 30px #000; }
    h1 small { display: block; font-size: 35px; margin-bottom: 6px; }
  </style><div class="film"><video muted></video></div><h1><small>Legends of the</small>Last<br>Keep</h1>`);
  await page.evaluate(async ([at, film]) => {
    const v = document.querySelector('video');
    // (whole in hand, so that it can be set to a moment: the tool's server sends no part of a file)
    v.src = URL.createObjectURL(await (await fetch(film)).blob());
    await new Promise((ok, no) => { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', () => no(new Error('the intro film did not load')), { once: true }); v.load(); });
    await new Promise((ok) => { v.addEventListener('seeked', ok, { once: true }); v.currentTime = at; });
    await document.fonts.load('900 84px T');
  }, [FEATURE.at, `${base}films/intro.mp4`]);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${dir}/feature.png` });
  console.log(`${dir}/feature.png`);
  await page.close();
};

// Every scene asked for, a few at a time; one that fails is told and does not stop the rest
const names = Object.keys(SCENES).filter((n) =>
  only.length ? only.some((o) => n === o || n.startsWith(`${o}-`)) : all || n === 'feature' || PICKS.some(([, from]) => from === n || from.startsWith(`${n}-`)),
);
if (!names.length) throw new Error(`No such scene. The scenes: ${Object.keys(SCENES).join(', ')}`);
if (!only.length && !process.argv.includes('--last')) for (const f of readdirSync(dir)) rmSync(`${dir}/${f}`);
const queue = process.argv.includes('--last') ? [] : [...names];
await Promise.all(Array.from({ length: Number(process.env.JOBS ?? 3) }, async () => {
  for (let n; (n = queue.shift()); ) await SCENES[n]().catch((e) => errors.push(`${n}: ${e.message}`));
}));

// All the frames on one sheet, named, to choose from
const frames = readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
const sheet = await browser.newPage({ viewport: { width: 1500, height: 800 } });
writeFileSync(`${dir}/contact.html`, `<body style="margin:12px;background:#15110d;color:#eee;font:14px sans-serif;display:flex;flex-wrap:wrap;gap:12px">${frames.map((f) => `<div><img width="234" src="${f}"><br>${f.slice(0, -4)}${PICKS.some(([, p]) => `${p}.png` === f) ? ' (picked)' : ''}</div>`).join('')}</body>`);
await sheet.goto(new URL(`../../${dir}/contact.html`, import.meta.url).href);
await sheet.screenshot({ path: `${dir}/contact.jpg`, quality: 80, fullPage: true });

// The icon: the 512x512 the listing takes, checked (its size, and that it is square and opaque, as Play asks: a 32-bit PNG, no alpha)
if (write) copyFileSync('src/art/icon-512.png', `${listing}/icon-512.png`);
const icon = await browser.newPage();
const info = await icon.evaluate(async (src) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  let clear = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 255) clear++;
  return { w: img.width, h: img.height, clear };
}, `data:image/png;base64,${readFileSync('src/art/icon-512.png').toString('base64')}`);
console.log(`icon-512.png: ${info.w}x${info.h}, ${info.clear} pixels not fully opaque${info.w === 512 && info.h === 512 && !info.clear ? ' (ready for Play)' : ' (Play asks for 512x512 with no transparency)'}`);

// The listing's eight, numbered, once every scene came out well (a pick not taken this time keeps its old picture)
if (write && !errors.length) {
  if (existsSync(`${dir}/feature.png`)) copyFileSync(`${dir}/feature.png`, `${listing}/feature-graphic.png`);
  await sheet.setViewportSize({ width: 1080, height: 1920 });
  for (const [i, [n, from]] of PICKS.entries()) {
    if (!existsSync(`${dir}/${from}.png`)) continue;
    for (const f of readdirSync(listing)) if (f.startsWith(`phone-${i + 1}-`)) rmSync(`${listing}/${f}`);
    // (a JPEG, which Play takes too: a fifth of the PNG's size in the repository)
    await sheet.setContent(`<body style="margin:0"><img width="1080" height="1920" style="display:block" src="data:image/png;base64,${readFileSync(`${dir}/${from}.png`).toString('base64')}">`);
    await sheet.screenshot({ path: `${listing}/phone-${i + 1}-${n}.jpg`, quality: 92 });
  }
}
await browser.close();
srv.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
