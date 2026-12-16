// PAINTED-MAGIC merge (docs/notes/painted-magic-merge.md): where a fight's graphics memory goes. The same auto fights, one after
// another, on a build (`ROOT`), the page's CPU throttled: every half second the textures the renderer holds are counted (MB at four bytes
// a pixel, as FREEZE-FIX's soak counts them), and at the peak they are listed by what they are (a picture's file, a canvas and its size,
// a render target), so two builds' lists can be set side by side.
//
//   npm run web && ROOT=out/web OUT=out/pm-memory node tools/painted-magic/memory.mjs [--fights 8] [--cpu 4] [--modes auto,spells]
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { chromiumPath } from '../lib/browser.mjs';
import { settled } from '../lib/settledSave.mjs';
const { chromium } = createRequire(existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/' : import.meta.url)('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const PORT = Number(process.env.PORT ?? 8699);
const ROOT = process.env.ROOT ?? 'out/web';
const OUT = process.env.OUT ?? 'out/pm-memory';
const FIGHTS = Number(opt('--fights', '8'));
const CPU = Number(opt('--cpu', '4'));
const MODES = opt('--modes', 'auto').split(',');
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
const HEROES = ['knight', 'cleric', 'wizard', 'archer', 'samurai', 'lightningMage', 'paladin', 'kraken', 'kunoichi', 'minotaur', 'beastmaster', 'barbarian', 'druid', 'ranger', 'wanderer', 'lancer', 'gorgon', 'werewolf', 'reaper', 'dragoon'];
const ARMIES = ['orcs', 'undead', 'beasts', 'wildwood', 'infernal', 'yokai'];
const results = {};

for (const mode of MODES) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  let errors = 0;
  page.on('pageerror', (e) => { errors++; console.log('PAGE ERROR', e.message); });
  await page.addInitScript(([owned, xp, auto, settledParts]) => {
    let z = 0x2545f491;
    Math.random = () => ((z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0) >>> 0) / 4294967296;
    if (sessionStorage.getItem('mem-set')) return;
    sessionStorage.setItem('mem-set', '1');
    localStorage.clear();
    localStorage.setItem('legends.meta', JSON.stringify({ seed: 7, crowns: 99999, unlocked: owned, party: owned.slice(0, 5), xp: Object.fromEntries(owned.map((k) => [k, xp])), bestStage: 30, daily: {}, bosses: [], achievements: [], armies: {}, armySeen: [], stash: [], opened: ['undead', 'beasts', 'wildwood', 'infernal', 'yokai', 'castle'], ultAuto: auto, spellAuto: auto, ultSeen: Object.fromEntries(owned.map((k) => [k, 1])), shards: {}, stars: {}, ...settledParts }));
    localStorage.setItem('lotf-tips-off', '1');
    localStorage.setItem('legends.settings', JSON.stringify({ cinematics: false, speed: 3, quips: false }));
  }, [HEROES, xpAt(34), true, settled({ castle: { treasury: 1, barracks: 1, armoury: 0, mageTower: 7, stable: 0, library: 0 } })]);
  await page.goto(`http://localhost:${PORT}/`, { timeout: 240000 });
  await page.waitForFunction(() => !!window.__game?.home, null, { timeout: 240000 });
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '#tip, .duchess, .say, [class*=bubble], [class*=Bubble], #quip, #coachCard, .toast { display: none !important; }' });
  await page.evaluate(() => {
    // (what each texture is: its picture's file, or a canvas, or a render target, with its size)
    window.__inventory = () => {
      const list = window.__game?.app?.renderer?.texture?.managedTextures ?? [];
      const by = new Map();
      let px = 0;
      for (const t of list) {
        if (!t) continue;
        const w = t.pixelWidth ?? t.width ?? 0;
        const h = t.pixelHeight ?? t.height ?? 0;
        px += w * h;
        const r = t.resource;
        let key;
        if (r && typeof r.src === 'string' && r.src) key = r.src.startsWith('data:') ? `data:${r.src.length}` : r.src.replace(/^https?:\/\/[^/]+\//, '');
        else if (r && (r instanceof HTMLCanvasElement || (typeof OffscreenCanvas !== 'undefined' && r instanceof OffscreenCanvas))) key = `canvas ${w}x${h}${t.label ? ` ${t.label}` : ''}`;
        else if (r && typeof ImageBitmap !== 'undefined' && r instanceof ImageBitmap) key = `bitmap ${w}x${h}`;
        else key = `${t.constructor?.name ?? 'source'} ${w}x${h}${t.label ? ` ${t.label}` : ''}`;
        const e = by.get(key) ?? { n: 0, mb: 0 };
        e.n++;
        e.mb += (w * h * 4) / 1e6;
        by.set(key, e);
      }
      return { textures: list.length, mb: Math.round((px * 4) / 1e6), by: [...by].map(([k, v]) => ({ k, n: v.n, mb: +v.mb.toFixed(2) })).sort((a, b) => b.mb - a.mb) };
    };
  });
  let peak = { mb: 0 };
  const samples = [];
  for (let f = 0; f < FIGHTS; f++) {
    const party = [0, 1, 2, 3, 4].map((i) => HEROES[(f * 3 + i * 4) % HEROES.length]);
    await page.evaluate(([party, army, stage, seed]) => {
      const g = window.__game;
      for (const el of document.querySelectorAll('.rvRow button:last-child')) el.click();
      g.closeResult?.();
      const r = JSON.parse(JSON.stringify(g.run));
      Object.assign(r, { seed, mode: { kind: 'army', army }, stage, over: false, cleared: false, gold: 0, event: undefined, duel: undefined, roster: party.map((kind, i) => ({ id: 100 + i, kind, grade: 2, paid: 30 })), squad: [], nextId: 200 });
      document.getElementById('home').hidden = true;
      g.startRun(r);
    }, [party, ARMIES[f % ARMIES.length], 6 + (f * 3) % 9, 1000 + f * 7919]);
    await page.waitForTimeout(900);
    await page.evaluate(() => { const g = window.__game; g.autoArrange(true); document.getElementById('bossCard')?.click(); document.getElementById('fight').click(); g.speed = 3; });
    for (let i = 0; i < 240; i++) {
      await page.waitForTimeout(500);
      const s = await page.evaluate(() => {
        document.getElementById('bossCard')?.click();
        const v = window.__inventory();
        return { phase: window.__game.b.phase, ...v };
      });
      samples.push({ fight: f, mb: s.mb, textures: s.textures });
      if (s.mb > peak.mb) peak = { ...s, fight: f };
      if (s.phase !== 'fight') break;
    }
    console.log(`${mode} fight ${f + 1}: now ${samples.at(-1).mb} MB, peak so far ${peak.mb} MB`);
  }
  const end = await page.evaluate(() => window.__inventory());
  results[mode] = { peak, end, samples, errors };
  console.log(`== ${mode}: peak ${peak.mb} MB (${peak.textures} textures, fight ${peak.fight + 1}); at the end ${end.mb} MB; page errors ${errors}`);
  for (const e of peak.by.slice(0, 25)) console.log(`   ${String(e.mb.toFixed(1)).padStart(6)} MB  ${String(e.n).padStart(4)} x  ${e.k}`);
  await ctx.close();
}
writeFileSync(`${OUT}/memory.json`, JSON.stringify(results, null, 1));
await browser.close();
srv.close();
